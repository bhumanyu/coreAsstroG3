import { parseServerConfig } from '../config/serverConfig';
import { createDatabasePool } from '../database/pool';
import { readMigrations,migrationsReady } from '../database/migrate';
import { createGovernanceService } from '../governance/governanceService';
import { validateGovernancePolicy } from '../governance/governancePolicy';
import { assertRuntimeRole } from './runtimeRole';

async function main(){
  if(process.argv.length!==2||!process.env.COREASTRO_GOVERNANCE_POLICY_JSON)throw new Error('Explicit policy required');
  const config=parseServerConfig(process.env);
  const {policy}=validateGovernancePolicy(JSON.parse(process.env.COREASTRO_GOVERNANCE_POLICY_JSON));
  const batch=Number(process.env.COREASTRO_EXPIRY_BATCH??'100');
  if(!Number.isInteger(batch)||batch<1||batch>1000)throw new Error('Invalid batch');
  if(config.NODE_ENV==='production'&&!config.DB_TLS_REQUIRED)throw new Error('Verified DB TLS required');
  const pool=createDatabasePool(config);
  try{
    if(!await migrationsReady(pool,await readMigrations(new URL('../migrations/',import.meta.url))))throw new Error('Migration mismatch');
    if(config.NODE_ENV==='production')await assertRuntimeRole(pool);
    const count=await createGovernanceService(pool,policy).recordExpired(batch);
    console.log(JSON.stringify({event:'expiry_audit_result',count}));
  }finally{await pool.end();}
}
main().catch(()=>{process.stderr.write('Expiry audit failed\n');process.exitCode=1;});
