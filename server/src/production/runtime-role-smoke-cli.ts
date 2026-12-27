import { randomUUID } from 'node:crypto';
import { parseServerConfig } from '../config/serverConfig';
import { createDatabasePool } from '../database/pool';
import { readMigrations,migrationsReady } from '../database/migrate';
import { createGovernanceService } from '../governance/governanceService';
import { DEFAULT_GOVERNANCE_POLICY } from '../governance/governancePolicy';
import { isOpaqueId } from '../auth/identityRepository';
import { assertRuntimeRole } from './runtimeRole';

async function main(){
  const config=parseServerConfig(process.env);
  const tenantId=process.env.COREASTRO_RUNTIME_SMOKE_TENANT;
  const subject=process.env.COREASTRO_RUNTIME_SMOKE_USER;
  if(!isOpaqueId(tenantId)||!isOpaqueId(subject))throw new Error('Runtime smoke principal is missing');
  const pool=createDatabasePool(config);
  try{
    if(!await migrationsReady(pool,await readMigrations(new URL('../migrations/',import.meta.url))))
      throw new Error('Migration mismatch');
    await assertRuntimeRole(pool);
    const governance=createGovernanceService(pool,DEFAULT_GOVERNANCE_POLICY);
    const principal={tenantId,subject,expiresAtMs:Date.now()+300_000};
    const reservation=await governance.reserve(principal,{kind:'ANALYSIS_CREATE'},randomUUID());
    if(!reservation.ok)throw new Error(`Runtime reservation denied: ${reservation.reason}`);
    const usage=await governance.readOwnUsage(principal);
    if(!usage||usage.halted||usage.chargedRequests!==1||usage.activeLeases!==1)
      throw new Error('Runtime policy read or reservation accounting failed');
    const settlement=await governance.finish(reservation.lease,'CANCELLED');
    if(!settlement.newlySettled)throw new Error('Runtime reservation settlement failed');
    console.log('Runtime reservation, policy read, and settlement smoke passed');
  }finally{await pool.end();}
}
main().catch(()=>{process.stderr.write('Runtime reservation and policy read smoke failed\n');process.exitCode=1;});
