import { readFile } from 'node:fs/promises';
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
import { resolveReleaseConfig } from './production/releaseConfig';
import { assertRuntimeRole } from './production/runtimeRole';
import { AI05F_MODEL,AI05F_PRICING_VERSION } from './ai/providerContract';
import { createAi05fComposition, createOllamaDevComposition } from './ai/realExplanationService';
import { APPLICATION_CONSENT_VERSION, OLLAMA_APPLICATION_CONSENT_VERSION } from '../../src/ai/application/applicationContract';
let startupStage='configuration';
async function main() {
  const config=parseServerConfig(process.env);
  const authConfig=parseAuthConfig(process.env);
  if(config.COREASTRO_APPLICATION_AI_ENABLED && !authConfig) throw new Error('Application AI requires authentication');
  const release=resolveReleaseConfig(config,process.env);
  startupStage='build_provenance';
  if(release.productionApplication) {
    const baked=await readFile(new URL('./build-revision.txt',import.meta.url),'utf8');
    if(baked!==config.COREASTRO_BUILD_REVISION)throw new Error('Producing build revision mismatch');
  }
  startupStage='database';
  const migrations=await readMigrations(new URL('../migrations/',import.meta.url));
  const pool=createDatabasePool(config);
  const auth=authConfig ? createAuthService(createTokenVerifier(authConfig),createIdentityRepository(pool)) : undefined;
  let application;
  try {
    if(release.productionApplication) {
      if(!await migrationsReady(pool,migrations))throw new Error('Production migrations not ready');
      startupStage='runtime_role';
      await assertRuntimeRole(pool);
      startupStage='database_tls_policy';
      const tls=await pool.query<{ssl:boolean}>('SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()');
      if(tls.rows[0]?.ssl!==true)throw new Error('Verified database TLS required');
      await pool.query('INSERT INTO ai_governance_policy(singleton,fingerprint) VALUES(true,$1) ON CONFLICT DO NOTHING',[release.fingerprint]);
      const state=await pool.query<{fingerprint:string}>('SELECT fingerprint FROM ai_governance_policy WHERE singleton=true');
      if(state.rows[0]?.fingerprint!==release.fingerprint)throw new Error('Governance policy mismatch');
    }
    startupStage='application_composition';
    if(config.COREASTRO_APPLICATION_AI_ENABLED) {
      const trusted=createTrustedAnalysisService(pool,config.COREASTRO_BUILD_REVISION!);
      const governance=createGovernanceService(pool,release.policy);
      application={trusted,governance,
        consentVersion:config.COREASTRO_DEV_OLLAMA_ENABLED ? OLLAMA_APPLICATION_CONSENT_VERSION : APPLICATION_CONSENT_VERSION,
        terms:{model:config.COREASTRO_DEV_OLLAMA_ENABLED ? config.COREASTRO_DEV_OLLAMA_MODEL : AI05F_MODEL,
          pricingVersion:config.COREASTRO_DEV_OLLAMA_ENABLED ? 'OLLAMA-local-development-no-api-charge-v1' : AI05F_PRICING_VERSION,
          buildRevision:config.COREASTRO_BUILD_REVISION!,
          reservationMicrousd:release.policy.explanationCostMicrousd},
        analysis:createGovernedAnalysisService(governance,trusted),
        explanation:config.COREASTRO_DEV_OLLAMA_ENABLED
          ? createOllamaDevComposition(config,pool,config.COREASTRO_BUILD_REVISION!,release.policy)
          : createAi05fComposition(config,pool,config.COREASTRO_BUILD_REVISION!,release.policy)};
    }
  } catch(e) {await pool.end();throw e;}
  const ready=async(signal:AbortSignal)=>{
    if(!await migrationsReady(pool,migrations,signal))return false;
    if(!release.productionApplication)return true;
    signal.throwIfAborted();
    const state=await pool.query<{fingerprint:string}>('SELECT fingerprint FROM ai_governance_policy WHERE singleton=true');
    signal.throwIfAborted();
    // A halt is enforced by admission; read-only usage stays available. A
    // policy mismatch is a deployment drift and must fail readiness.
    return state.rows[0]?.fingerprint===release.fingerprint;
  };
  const app=createApp(config,{application,ready,close:()=>pool.end(),auth});
  startupStage='listen';
  try { await app.listen({host:config.HOST,port:config.PORT}); } catch(error) { await app.close();throw error; }
  // Periodic aggregate-only telemetry; no chart/user/token/path/body labels.
  const report=setInterval(()=>process.stdout.write(JSON.stringify({
    event:'server_metrics',...app.productionLifecycle.snapshot(),dbTotal:pool.totalCount,
    dbIdle:pool.idleCount,dbWaiting:pool.waitingCount
  })+'\n'),60000);
  report.unref();
  let stopping=false;
  const stop=()=>{
    if(stopping)return;
    stopping=true;clearInterval(report);app.productionLifecycle.beginDrain();
    process.stdout.write('{"event":"shutdown_started"}\n');
    // Last resort for hung work; supervisor restarts a failed process. Existing
    // reservations remain charged and expire, never claim a successful shutdown.
    const watchdog=setTimeout(()=>{process.stderr.write('{"event":"shutdown_deadline"}\n');process.exit(1);},config.SHUTDOWN_TIMEOUT_MS);
    void app.close().then(()=>{clearTimeout(watchdog);process.stdout.write('{"event":"shutdown_complete"}\n');},
      ()=>{clearTimeout(watchdog);process.stderr.write('{"event":"shutdown_failed"}\n');process.exit(1);});
  };
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
main().catch(()=>{process.stderr.write(JSON.stringify({event:'startup_failed',stage:startupStage})+'\n');process.exitCode=1;});
