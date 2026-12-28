import {parseReleaseProbe,runReleaseProbe,ReleaseProbeFailure} from './liveReleaseProbe';
import {parseReadEvidence,parseLiveEvidence,readEvidenceFile,requireReadBeforeLive,prepareReview,reviewRelease} from './releaseEvidence';
import {parseServerConfig} from '../config/serverConfig';
import {createDatabasePool} from '../database/pool';
import {auditReport} from '../activation/auditReport';
let stage='configuration';
async function main(){
  const [mode,...files]=process.argv.slice(2),env=process.env;
  if(mode==='--prepare-review'||mode==='--review'){
    if(files.length!==(mode==='--review'?3:2))throw new Error('Invalid args');
    stage='evidence';
    const read=await readEvidenceFile(files[0]),live=await readEvidenceFile(files[1]);
    const a={...read,value:parseReadEvidence(read.value)},b={...live,value:parseLiveEvidence(live.value)};
    console.log(JSON.stringify(mode==='--review'?reviewRelease(a,b,(await readEvidenceFile(files[2])).value):prepareReview(a,b),null,2));
    return;
  }
  if(!['--read-only','--live'].includes(mode)||files.length!==(mode==='--live'?1:0))
    throw new Error('Invalid args');
  const c=parseReleaseProbe(env,mode);
  let priorReadSha256:string|undefined;
  if(c.live){
    stage='prior_evidence';
    const read=await readEvidenceFile(files[0]);
    requireReadBeforeLive(parseReadEvidence(read.value),c);priorReadSha256=read.sha256;
  }
  stage='audit_configuration';
  // This CLI only consumes the separate audit connection. Never use runtime or migration credentials.
  if(env.DB_TLS_REQUIRED!=='true'||!env.COREASTRO_AUDIT_DATABASE_NAME||
    env.COREASTRO_AUDIT_TENANT_ID!==c.tenantA||env.COREASTRO_AUDIT_USER_ID!==c.userA)
    throw new Error('Audit configuration mismatch');
  const config=parseServerConfig({NODE_ENV:'production',DATABASE_URL:env.COREASTRO_AUDIT_DATABASE_URL,
    DB_TLS_REQUIRED:'true',ALLOWED_ORIGINS:c.webOrigin});
  const pool=createDatabasePool(config);
  try{
    stage='probe';
    const result=await runReleaseProbe(c,selection=>auditReport(pool,{tenant:c.tenantA,user:c.userA},
      selection,env.COREASTRO_AUDIT_DATABASE_NAME!,true));
    // Validate our own emitted contract. Never log unvalidated response payloads.
    const evidence=result.mode==='live'?parseLiveEvidence({...result,priorReadSha256}):parseReadEvidence(result);
    console.log(JSON.stringify(evidence,null,2));
  }finally{await pool.end();}
}
main().catch((e:unknown)=>{
  console.error(JSON.stringify({event:'live_release_failed',stage:e instanceof ReleaseProbeFailure?e.stage:stage,
    ...(e instanceof ReleaseProbeFailure&&e.requestId?{requestId:e.requestId}:{})}));
  process.exitCode=1;
});
