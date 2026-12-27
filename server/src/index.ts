import { parseServerConfig } from './config/serverConfig';
import { createDatabasePool } from './database/pool';
import { readMigrations, migrationsReady } from './database/migrate';
import { createApp } from './app';
import { parseAuthConfig } from './auth/authConfig';
import { createTokenVerifier } from './auth/tokenVerifier';
import { createIdentityRepository } from './auth/identityRepository';
import { createAuthService } from './auth/authService';
import { createTrustedAnalysisService } from './analysis/trustedAnalysisService';
import { createGovernanceService } from './governance/governanceService';
import { createGovernedAnalysisService } from './governance/governedAnalysisService';
import { DEFAULT_GOVERNANCE_POLICY } from './governance/governancePolicy';
import { createAi05fComposition } from './ai/realExplanationService';
async function main() {
  const config=parseServerConfig(process.env);
  const authConfig=parseAuthConfig(process.env);
  if(config.COREASTRO_APPLICATION_AI_ENABLED && !authConfig) throw new Error('Application AI requires authentication');
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const pool=createDatabasePool(config);
  const auth=authConfig ? createAuthService(createTokenVerifier(authConfig),createIdentityRepository(pool)) : undefined;
  let application;
  try {
    if(config.COREASTRO_APPLICATION_AI_ENABLED) {
      const trusted=createTrustedAnalysisService(pool,config.COREASTRO_BUILD_REVISION!);
      const governance=createGovernanceService(pool,DEFAULT_GOVERNANCE_POLICY);
      application={trusted,governance,analysis:createGovernedAnalysisService(governance,trusted),
        explanation:createAi05fComposition(config,pool,config.COREASTRO_BUILD_REVISION!,DEFAULT_GOVERNANCE_POLICY)};
    }
  } catch(e) {await pool.end();throw e;}
  const app=createApp(config,{application,ready:signal=>migrationsReady(pool,migrations,signal),close:()=>pool.end(),auth});
  try { await app.listen({host:config.HOST,port:config.PORT}); } catch(error) { await app.close();throw error; }
  const stop=()=>{void app.close().catch(()=>{process.exitCode=1;});};
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
main().catch(()=>{process.stderr.write('Server startup failed\n');process.exitCode=1;});
