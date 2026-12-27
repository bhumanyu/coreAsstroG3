import { createApplicationClient,readBoundedJson,RemoteApiError,isAccessToken,isTenant } from '../../../src/ai/application/remoteClient';
import { APPLICATION_CONSENT_VERSION } from '../../../src/ai/application/applicationContract';
import type { RemoteConfig } from '../../../src/ai/application/remoteConfig';
import { AyanamsaType } from '../../../src/types';
import { AI05F_MODEL } from '../ai/providerContract';

export type StagingConfig={apiOrigin:string;webOrigin:string;revision:string;tokenA:string;tenantA:string;
  tokenB:string;tenantB:string;live:boolean;readCount:number;concurrency:number};
const invalid=()=>new Error('Invalid staging certification configuration');
function httpsOrigin(raw:string|undefined):string{
  try{const u=new URL(raw??'');if(u.protocol==='https:'&&u.origin===raw)return u.origin;}catch{/* sanitized */}
  throw invalid();
}
export function parseStagingConfig(env:NodeJS.ProcessEnv,mode:string):StagingConfig{
  if(env.COREASTRO_STAGING_ACK!=='isolated-synthetic-tenant' || !['--read-only','--live'].includes(mode))throw invalid();
  const live=mode==='--live';
  if(live&&env.COREASTRO_STAGING_LIVE_ACK!=='one-billable-explanation')throw invalid();
  const apiOrigin=httpsOrigin(env.COREASTRO_STAGING_API_ORIGIN),webOrigin=httpsOrigin(env.COREASTRO_STAGING_WEB_ORIGIN);
  const revision=env.COREASTRO_STAGING_BUILD_REVISION,tokenA=env.COREASTRO_STAGING_TOKEN_A,tokenB=env.COREASTRO_STAGING_TOKEN_B;
  const tenantA=env.COREASTRO_STAGING_TENANT_A,tenantB=env.COREASTRO_STAGING_TENANT_B;
  const readCount=Number(env.COREASTRO_STAGING_READ_COUNT??'10'),concurrency=Number(env.COREASTRO_STAGING_CONCURRENCY??'2');
  if(!revision||!/^[0-9a-f]{40}$/.test(revision)||!isAccessToken(tokenA)||!isAccessToken(tokenB)||tokenA===tokenB||
    !isTenant(tenantA)||!isTenant(tenantB)||tenantA===tenantB||!Number.isInteger(readCount)||readCount<1||readCount>100||
    !Number.isInteger(concurrency)||concurrency<1||concurrency>10||concurrency>readCount)throw invalid();
  return {apiOrigin,webOrigin,revision,tokenA,tokenB,tenantA,tenantB,live,readCount,concurrency};
}
const check=(value:unknown,message:string)=>{if(!value)throw new Error(message);};

/** Runs through the same browser response validator; only synthetic chart,
 * two pre-provisioned identities, no retries, no raw payloads printed. */
export class StagingCertificationFailure extends Error {
  constructor(readonly stage:'health'|'cors'|'auth'|'load'|'create'|'isolation'|'explain'|'settlement'){super('Staging certification failed');}
}
export async function certifyStaging(c:StagingConfig,fetcher:typeof fetch=fetch){
  const controller=new AbortController();
  const wire:RemoteConfig={apiOrigin:c.apiOrigin,issuer:c.webOrigin,authorizationUrl:c.webOrigin,
    tokenUrl:c.webOrigin,clientId:'staging-probe',redirectUri:c.webOrigin};
  const withOrigin:typeof fetch=async(input,init)=>{
    const headers=new Headers(init?.headers);headers.set('Origin',c.webOrigin);
    const r=await fetcher(input,{...init,headers,redirect:'error',credentials:'omit',cache:'no-store'});
    if(r.headers.get('access-control-allow-origin')!==c.webOrigin||r.headers.has('access-control-allow-credentials')){
      void r.body?.cancel().catch(()=>undefined);throw new Error('CORS response mismatch');
    }
    return r;
  };
  const a=createApplicationClient(wire,c.tokenA,c.tenantA,controller.signal,withOrigin);
  const b=createApplicationClient(wire,c.tokenB,c.tenantB,controller.signal,withOrigin);
  const probe=async(path:string,init:RequestInit={})=>fetcher(c.apiOrigin+path,{...init,signal:AbortSignal.timeout(15000),
    redirect:'error',credentials:'omit',cache:'no-store'});
  let stage:StagingCertificationFailure['stage']='health';
  try{
    for(const [path,status] of [['/health/live','live'],['/health/ready','ready']] as const){
      const r=await probe(path);check(r.status===200,'Health failed');
      const body=await readBoundedJson(r,4096) as {status?:string};check(body.status===status,'Health contract failed');
    }
    stage='cors';
    const preflight=await probe('/v1/ai/explanations',{method:'OPTIONS',headers:{Origin:c.webOrigin,
      'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,x-coreastro-tenant,content-type'}});
    check(preflight.status===204&&preflight.headers.get('access-control-allow-origin')===c.webOrigin&&
      !preflight.headers.has('access-control-allow-credentials'),'Preflight failed');
    stage='auth';
    const unauthorized=await probe('/v1/ai/usage',{headers:{Origin:c.webOrigin,'x-coreastro-tenant':c.tenantA}});
    check(unauthorized.status===401,'Unauthenticated endpoint exposed');void unauthorized.body?.cancel().catch(()=>undefined);
    const [meA,meB,before,capabilities]=await Promise.all([a.me(),b.me(),a.usage(),a.capabilities()]);
    check(meA.userId!==meB.userId&&meA.tenantId!==meB.tenantId,'Require distinct synthetic identities');
    check(!before.halted,'Governance halted');
    stage='load';
    let next=0;const durations:number[]=[];
    const workers=Array.from({length:c.concurrency},async()=>{
      while(next<c.readCount){next++;const start=performance.now();await a.usage();durations.push(performance.now()-start);}
    });
    const readResults=await Promise.allSettled(workers);
    check(readResults.every(r=>r.status==='fulfilled')&&durations.length===c.readCount,'Read load failed');
    durations.sort((x,y)=>x-y);
    const summary={reads:durations.length,concurrency:c.concurrency,p95Ms:Math.ceil(durations[Math.ceil(durations.length*.95)-1])};
    if(!c.live)return {...summary,mode:'read-only',liveExplanation:false};
    stage='create';
    check(before.activeLeases===0,'Existing work in synthetic tenant');
    check(capabilities.remoteEnabled&&capabilities.canCreate&&capabilities.canExplain,'Required remote scopes/flags absent');
    const receipt=await a.create({latitude:0,longitude:0,timeZone:'Etc/UTC',dateTimeStr:'2000-01-01T12:00:00+00:00',ayanamsa:AyanamsaType.LAHIRI},APPLICATION_CONSENT_VERSION);
    const loaded=await a.get(receipt.analysisId,receipt.revisionId);
    check(loaded.snapshotHash===receipt.snapshotHash&&loaded.asOf===receipt.asOf,'Owner receipt drift');
    stage='isolation';
    let denied=false;
    try{await b.get(receipt.analysisId,receipt.revisionId);}catch(e){denied=e instanceof RemoteApiError&&e.status===404&&e.code==='UNAVAILABLE';}
    check(denied,'Cross-tenant receipt not denied');
    stage='explain';
    const answer=await a.explain(receipt,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION);
    check(answer.provenance.buildRevision===c.revision&&answer.result.model===AI05F_MODEL,'Build or provider drift');
    stage='settlement';
    const after=await a.usage();
    check(after.windowStart===before.windowStart&&after.chargedRequests===before.chargedRequests+2&&
      BigInt(after.chargedCostMicrousd)>BigInt(before.chargedCostMicrousd)&&after.activeLeases===0&&!after.halted,'Quota settlement mismatch');
    return {...summary,mode:'live',liveExplanation:true,buildRevision:c.revision,model:AI05F_MODEL,
      costChargedMicrousd:(BigInt(after.chargedCostMicrousd)-BigInt(before.chargedCostMicrousd)).toString()};
  }catch{throw new StagingCertificationFailure(stage);}finally{controller.abort();}
}
