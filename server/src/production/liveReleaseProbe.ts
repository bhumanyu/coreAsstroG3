import {createHash} from 'node:crypto';
import {createApplicationClient,readBoundedJson,RemoteApiError,record,isTenant} from '../../../src/ai/application/remoteClient';
import {APPLICATION_CONSENT_VERSION,type ApplicationCapabilities,type ApplicationUsage} from '../../../src/ai/application/applicationContract';
import {AyanamsaType} from '../../../src/types';
import {AI05F_MODEL,AI05F_PRICING_VERSION} from '../ai/providerContract';
import {estimatedCost,MAX_ESTIMATED_COST,MAX_INPUT_TOKENS,isProviderTokenCount} from '../ai/openAiResponses';
import {validateGovernancePolicy,type GovernancePolicy} from '../governance/governancePolicy';
import {parseStagingConfig,type StagingConfig} from './stagingCertification';
import type {AuditSelection} from '../activation/auditReport';

export const RELEASE_SCHEMA='LA-08-v1' as const;
export const revisionPattern=/^[0-9a-f]{40}$/;
export const digestPattern=/^sha256:[0-9a-f]{64}$/;
export const requestPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export const labelPattern=/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
export type ReleaseProbeConfig=StagingConfig & {environment:string;imageDigest:string;userA:string;userB:string;
  maxP95Ms:number;policy:GovernancePolicy;policyFingerprint:string};
export function principalPairFingerprint(c:ReleaseProbeConfig){
  return createHash('sha256').update(JSON.stringify([c.environment,c.tenantA,c.userA,c.tenantB,c.userB])).digest('hex');
}
export type AuditReader=(selection:AuditSelection)=>Promise<unknown>;
const requireCheck=(ok:unknown)=>{if(!ok)throw new Error('Release check failed');};
export function parseReleaseProbe(env:NodeJS.ProcessEnv,mode:string):ReleaseProbeConfig{
  const c=parseStagingConfig(env,mode);
  const {COREASTRO_RELEASE_ENVIRONMENT:environment,COREASTRO_RELEASE_IMAGE_DIGEST:imageDigest,
    COREASTRO_RELEASE_USER_A:userA,COREASTRO_RELEASE_USER_B:userB}=env;
  const maxP95Ms=Number(env.COREASTRO_RELEASE_MAX_P95_MS);
  requireCheck(env.COREASTRO_RELEASE_ACK==='isolated-staging-evidence'&&env.NODE_TLS_REJECT_UNAUTHORIZED!=='0');
  if(!environment||!labelPattern.test(environment)||!imageDigest||!digestPattern.test(imageDigest)||
    !isTenant(userA)||!isTenant(userB)||userA===userB||!Number.isInteger(maxP95Ms)||maxP95Ms<1||maxP95Ms>15000||
    c.apiOrigin===c.webOrigin||!env.COREASTRO_RELEASE_POLICY_JSON)throw new Error('Invalid release configuration');
  const {policy,fingerprint}=validateGovernancePolicy(JSON.parse(env.COREASTRO_RELEASE_POLICY_JSON));
  requireCheck(policy.explanationCostMicrousd>=MAX_ESTIMATED_COST&&policy.leaseMs>30000);
  return {...c,environment,imageDigest,userA,userB,maxP95Ms,policy,policyFingerprint:fingerprint};
}
const headerList=(r:Response,key:string)=>(r.headers.get(key)??'').toLowerCase().split(',').map(v=>v.trim());
function headersOk(r:Response){
  const maxAge=/(?:^|;)\s*max-age=(\d+)(?:;|$)/i.exec(r.headers.get('strict-transport-security')??'');
  return requestPattern.test(r.headers.get('x-request-id')??'')&&headerList(r,'cache-control').includes('no-store')&&
    r.headers.get('x-content-type-options')?.toLowerCase()==='nosniff'&&
    r.headers.get('x-frame-options')?.toUpperCase()==='DENY'&&r.headers.get('referrer-policy')==='no-referrer'&&
    !!maxAge&&Number(maxAge[1])>=31536000;
}
function corsOk(r:Response,origin:string){
  return r.headers.get('access-control-allow-origin')===origin&&!r.headers.has('access-control-allow-credentials')&&
    headerList(r,'vary').includes('origin')&&headerList(r,'access-control-expose-headers').includes('x-request-id');
}
export function checkTerms(c:ReleaseProbeConfig,caps:ApplicationCapabilities){
  requireCheck(caps.canCreate&&caps.canExplain&&caps.consentVersion===APPLICATION_CONSENT_VERSION&&
    caps.remoteEnabled===c.live);
  if(c.live)requireCheck(caps.terms?.model===AI05F_MODEL&&caps.terms.pricingVersion===AI05F_PRICING_VERSION&&
    caps.terms.buildRevision===c.revision&&caps.terms.reservationMicrousd===c.policy.explanationCostMicrousd);
}
function checkUsage(c:ReleaseProbeConfig,u:ApplicationUsage){
  const start=Date.parse(u.windowStart),end=Date.parse(u.windowEnd),now=Date.now();
  requireCheck(start<=now&&now<end&&start%86400000===0&&end-start===86400000&&!u.halted&&u.activeLeases===0&&
    u.limits.dailyRequests===c.policy.principal.dailyRequests&&u.limits.dailyCostMicrousd===c.policy.principal.dailyCostMicrousd&&
    u.limits.concurrent===c.policy.principal.concurrent);
}
export function checkDay(c:ReleaseProbeConfig,u:ApplicationUsage,value:unknown){
  if(!record(value))throw new Error('Invalid audit day');
  requireCheck(value.schemaVersion==='LA-07-v1'&&value.status==='RECONCILED'&&value.policyHalted===false&&
    value.policyFingerprint===c.policyFingerprint&&value.day===new Date(u.windowStart).toISOString().slice(0,10)&&
    value.quotaMatches===true&&value.chargedRequests===String(u.chargedRequests)&&
    value.chargedMicrousd===u.chargedCostMicrousd&&value.active==='0'&&value.held==='0'&&value.unsettledExpired==='0'&&
    value.auditAnomalies==='0'&&value.missingConsent==='0'&&value.unverifiedProviderCosts==='0');
}
export function checkRequest(c:ReleaseProbeConfig,id:string,day:string,value:unknown){
  if(!record(value))throw new Error('Invalid audit request');
  requireCheck(value.schemaVersion==='LA-07-v1'&&value.status==='VERIFIED'&&value.policyHalted===false&&
    value.policyFingerprint===c.policyFingerprint&&value.requestId===id&&value.kind==='EXPLANATION'&&
    value.task==='CAREER_ANALYSIS'&&value.consentVersion===APPLICATION_CONSENT_VERSION&&
    value.selectedProvider==='openai'&&value.costEvidence==='OPENAI_TELEMETRY'&&value.telemetryModel===AI05F_MODEL&&
    value.pricingVersion===AI05F_PRICING_VERSION&&value.outcome==='SUCCEEDED'&&value.state==='SETTLED'&&
    value.auditConsistent===true&&value.expiryObserved===false&&
    (value.windowStart instanceof Date||typeof value.windowStart==='string')&&
    new Date(value.windowStart instanceof Date?value.windowStart.getTime():value.windowStart).toISOString().slice(0,10)===day&&
    value.reservedMicrousd===String(c.policy.explanationCostMicrousd)&&value.chargedMicrousd===value.reservedMicrousd);
  const {countTokens,inputTokens,outputTokens,reportedCostMicrousd}=value;
  if(!isProviderTokenCount(countTokens)||countTokens<1||countTokens>MAX_INPUT_TOKENS||
    !isProviderTokenCount(inputTokens)||!isProviderTokenCount(outputTokens)||
    !isProviderTokenCount(inputTokens+outputTokens))throw new Error('Invalid cost evidence');
  const cost=estimatedCost(countTokens+inputTokens,outputTokens);
  requireCheck(reportedCostMicrousd===String(cost)&&cost<=c.policy.explanationCostMicrousd);
  return {estimatedMicrousd:String(cost),countTokens,inputTokens,outputTokens};
}
export class ReleaseProbeFailure extends Error{
  constructor(readonly stage:string,readonly requestId?:string){super('LA-08 probe failed');}
}
/** One deliberately bounded staging probe. No automatic retries. A failure
 * after the write stage may already have charged quota or provider usage. */
export async function runReleaseProbe(c:ReleaseProbeConfig,audit:AuditReader,fetcher:typeof fetch=fetch){
  const controller=new AbortController();
  let stage='health',requestId:string|undefined;
  const raw:typeof fetch=async(input,init)=>{
    const r=await fetcher(input,{...init,redirect:'error',credentials:'omit',cache:'no-store',
      signal:AbortSignal.any([controller.signal,AbortSignal.timeout(35000),...(init?.signal?[init.signal]:[])])});
    if(stage==='explain'){
      const id=r.headers.get('x-request-id');
      if(id&&requestPattern.test(id))requestId=id;
    }
    if(!headersOk(r)){void r.body?.cancel().catch(()=>undefined);throw new Error('Response headers');}
    return r;
  };
  const probe=(path:string,init?:RequestInit)=>raw(c.apiOrigin+path,init);
  const transport:typeof fetch=async(input,init)=>{
    const headers=new Headers(init?.headers);headers.set('origin',c.webOrigin);
    const r=await raw(input,{...init,headers});
    if(!corsOk(r,c.webOrigin)){void r.body?.cancel().catch(()=>undefined);throw new Error('CORS');}
    return r;
  };
  const wire={apiOrigin:c.apiOrigin,issuer:c.webOrigin,authorizationUrl:c.webOrigin,tokenUrl:c.webOrigin,
    clientId:'la08-probe',redirectUri:c.webOrigin};
  const a=createApplicationClient(wire,c.tokenA,c.tenantA,controller.signal,transport);
  const b=createApplicationClient(wire,c.tokenB,c.tenantB,controller.signal,transport);
  const wrong=createApplicationClient(wire,c.tokenA,c.tenantB,controller.signal,transport);
  const dayOf=(usage:ApplicationUsage)=>new Date(usage.windowStart).toISOString().slice(0,10);
  try{
    for(const key of ['live','ready']){
      const r=await probe('/health/'+key);
      requireCheck(r.status===200);
      const json=await readBoundedJson(r,4096);
      requireCheck(record(json)&&json.status===key);
    }
    stage='cors';
    const pf=(origin:string)=>probe('/v1/ai/explanations',{method:'OPTIONS',headers:{Origin:origin,
      'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,x-coreastro-tenant,content-type'}});
    const allowed=await pf(c.webOrigin);
    requireCheck(allowed.status===204&&corsOk(allowed,c.webOrigin)&&headerList(allowed,'access-control-allow-methods').includes('post')&&
      ['authorization','x-coreastro-tenant','content-type'].every(h=>headerList(allowed,'access-control-allow-headers').includes(h)));
    const blocked=await pf('null');
    requireCheck(blocked.status===403&&!blocked.headers.has('access-control-allow-origin'));
    await blocked.body?.cancel();
    stage='auth';
    const anonymous=await probe('/v1/ai/usage',{headers:{Origin:c.webOrigin,'x-coreastro-tenant':c.tenantA}});
    requireCheck(anonymous.status===401&&corsOk(anonymous,c.webOrigin));
    await anonymous.body?.cancel();
    const [ma,mb,caps]=await Promise.all([a.me(),b.me(),a.capabilities()]);
    requireCheck(ma.userId===c.userA&&mb.userId===c.userB);
    let denied=false;
    try{await wrong.me();}catch(e){denied=e instanceof RemoteApiError&&e.status===403&&e.code==='FORBIDDEN';}
    requireCheck(denied);
    stage='terms';
    checkTerms(c,caps);
    stage='load';
    let next=0;const durations:number[]=[];
    const workers=Array.from({length:c.concurrency},async()=>{
      while(next<c.readCount){next++;const start=performance.now();await a.usage();durations.push(performance.now()-start);}
    });
    const settled=await Promise.allSettled(workers);
    requireCheck(settled.every(r=>r.status==='fulfilled')&&durations.length===c.readCount);
    durations.sort((x,y)=>x-y);
    const p95Ms=Math.ceil(durations[Math.ceil(durations.length*.95)-1]);
    requireCheck(p95Ms<=c.maxP95Ms);
    stage='audit_baseline';
    const before=await a.usage();checkUsage(c,before);
    const day=dayOf(before);
    checkDay(c,before,await audit({kind:'day',day}));
    const common={schemaVersion:RELEASE_SCHEMA,environment:c.environment,revision:c.revision,imageDigest:c.imageDigest,
      apiOrigin:c.apiOrigin,webOrigin:c.webOrigin,policyFingerprint:c.policyFingerprint,principalPairFingerprint:principalPairFingerprint(c),reservationMicrousd:c.policy.explanationCostMicrousd,
      reads:c.readCount,concurrency:c.concurrency,p95Ms,maxP95Ms:c.maxP95Ms,day};
    if(!c.live)return {...common,mode:'read-only' as const,remoteDisabled:true as const,createdAt:new Date().toISOString()};
    stage='admission';
    const reservation=c.policy.explanationCostMicrousd;
    requireCheck(Date.parse(before.windowEnd)>Date.now()+180000&&before.chargedRequests+2<=before.limits.dailyRequests&&
      BigInt(before.chargedCostMicrousd)+BigInt(reservation)<=BigInt(before.limits.dailyCostMicrousd));
    checkTerms(c,await a.capabilities());
    stage='create';
    const receipt=await a.create({latitude:0,longitude:0,timeZone:'Etc/UTC',dateTimeStr:'2000-01-01T12:00:00+00:00',
      ayanamsa:AyanamsaType.LAHIRI},APPLICATION_CONSENT_VERSION);
    const loaded=await a.get(receipt.analysisId,receipt.revisionId);
    requireCheck(loaded.snapshotHash===receipt.snapshotHash&&loaded.asOf===receipt.asOf&&loaded.expiresAt===receipt.expiresAt);
    stage='isolation';
    denied=false;
    try{await b.get(receipt.analysisId,receipt.revisionId);}catch(e){denied=e instanceof RemoteApiError&&e.status===404&&e.code==='UNAVAILABLE';}
    requireCheck(denied);
    stage='before_explain';
    const intermediate=await a.usage();checkUsage(c,intermediate);
    requireCheck(intermediate.windowStart===before.windowStart&&intermediate.chargedRequests===before.chargedRequests+1&&
      intermediate.chargedCostMicrousd===before.chargedCostMicrousd&&Date.parse(intermediate.windowEnd)>Date.now()+90000);
    checkTerms(c,await a.capabilities());
    stage='explain';
    const answer=await a.explain(loaded,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION);
    requestId=answer.result.requestId;
    requireCheck(answer.provenance.buildRevision===c.revision&&answer.result.model===AI05F_MODEL&&answer.result.providerId==='openai'&&
      answer.result.claimValidation?.outcome==='PASS'&&answer.result.claimValidation.acceptedCount>0&&
      answer.result.claimValidation.rejectedCount===0);
    stage='settlement';
    const after=await a.usage();checkUsage(c,after);
    requireCheck(after.windowStart===before.windowStart&&after.chargedRequests===before.chargedRequests+2&&
      BigInt(after.chargedCostMicrousd)-BigInt(before.chargedCostMicrousd)===BigInt(reservation));
    stage='audit_request';
    const telemetry=checkRequest(c,requestId,day,await audit({kind:'request',id:requestId}));
    stage='audit_day';
    checkDay(c,after,await audit({kind:'day',day}));
    return {...common,mode:'live' as const,createdAt:new Date().toISOString(),requestId,model:AI05F_MODEL,
      pricingVersion:AI05F_PRICING_VERSION,chargedMicrousd:String(reservation),...telemetry,
      claimStatus:answer.result.status,acceptedClaims:answer.result.claimValidation!.acceptedCount,
      catalogOmitted:answer.provenance.catalogOmitted,auditVerified:true as const};
  }catch{throw new ReleaseProbeFailure(stage,requestId&&requestPattern.test(requestId)?requestId:undefined);}
  finally{controller.abort();}
}
