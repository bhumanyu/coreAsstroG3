import type { BirthDetails } from '../../types';
import type { Ai03Task } from '../types/ai03Task';
import {
  APPLICATION_CONSENT_VERSION, OLLAMA_APPLICATION_CONSENT_VERSION, type AnalysisReceipt,type ApplicationCapabilities,type ApplicationConsentVersion,type ApplicationExplanation,type ApplicationUsage
} from './applicationContract';
import type { RemoteConfig } from './remoteConfig';
export class RemoteApiError extends Error {
  constructor(readonly code:string,readonly status:number=0,readonly requestId?:string){super('Remote application request failed');}
}
export const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const sha=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const date=(v:unknown):v is string=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const natural=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==='string');
export const isTenant=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
const jwt=(v:unknown):v is string=>typeof v==='string'&&v.length<=8192&&/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(v);
export const isAccessToken=jwt;
export async function readBoundedJson(response:Response,max=1024*1024,signal?:AbortSignal):Promise<unknown> {
  if(!/^application\/json\b/i.test(response.headers.get('content-type')??'')||!response.body){
    void response.body?.cancel().catch(()=>undefined);throw new RemoteApiError('INVALID_RESPONSE');
  }
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,body='',done=false;
  const abort=()=>{void reader.cancel().catch(()=>undefined);};
  signal?.addEventListener('abort',abort,{once:true});
  try {
    signal?.throwIfAborted();
    while(true){const chunk=await reader.read();signal?.throwIfAborted();if(chunk.done){done=true;break;}
      bytes+=chunk.value.byteLength;if(bytes>max)throw new RemoteApiError('INVALID_RESPONSE');
      body+=decoder.decode(chunk.value,{stream:true});}
    return JSON.parse(body+decoder.decode()) as unknown;
  } finally {signal?.removeEventListener('abort',abort);if(!done)abort();reader.releaseLock();}
}
const receipt=(v:unknown):AnalysisReceipt=>{
  if(!record(v)||!uuid(v.analysisId)||!uuid(v.revisionId)||!sha(v.snapshotHash)||!date(v.asOf)||!date(v.expiresAt)||
    Date.parse(v.expiresAt)<=Date.parse(v.asOf)||Date.parse(v.expiresAt)<=Date.now())throw new RemoteApiError('INVALID_RESPONSE');
  return {analysisId:v.analysisId,revisionId:v.revisionId,snapshotHash:v.snapshotHash,asOf:v.asOf,expiresAt:v.expiresAt};
};
const evidence=(v:unknown,role:string)=>Array.isArray(v)&&v.every(x=>record(x)&&x.role===role&&typeof x.referenceId==='string'&&
  typeof x.referenceNamespace==='string'&&strings(x.ownerDomains)&&record(x.evidence)&&
  ['id','statement','source','effect','strength'].every(k=>typeof (x.evidence as Record<string,unknown>)[k]==='string'));
function explanation(v:unknown,expected:AnalysisReceipt,task:Ai03Task,requestId:string|undefined):ApplicationExplanation{
  if(!record(v)||v.ok!==true||!record(v.result)||!record(v.provenance))throw new RemoteApiError('INVALID_RESPONSE');
  const r=v.result,p=v.provenance,c=r.claimValidation;
  if(p.analysisId!==expected.analysisId||p.revisionId!==expected.revisionId||p.snapshotHash!==expected.snapshotHash||p.asOf!==expected.asOf||
      typeof p.buildRevision!=='string'||!/^[a-f0-9]{40}$/.test(p.buildRevision)||!natural(p.catalogOmitted)||
      !uuid(requestId)||r.requestId!==requestId||r.task!==task||r.kind!=='SUCCESS'||!['SUCCESS','PARTIAL'].includes(String(r.status))||
      r.providerKind!=='REMOTE_LLM'||r.routingMode!=='REMOTE_ONLY'||r.fallbackUsed!==false||r.providerExecutionOutcome!=='SUCCESS'||
      !['SUCCESS','PARTIAL'].includes(String(r.evidenceResolutionOutcome))||!natural(r.unresolvedEvidenceCount)||
      !record(c)||c.mode!=='ENFORCE'||c.outcome!=='PASS'||!natural(c.acceptedCount)||c.acceptedCount<1||c.rejectedCount!==0||!Array.isArray(c.diagnostics)||!c.diagnostics.every(x=>record(x)&&typeof x.reason==='string')||
      (r.evidenceDiagnostics!==undefined&&(!Array.isArray(r.evidenceDiagnostics)||!r.evidenceDiagnostics.every(x=>record(x)&&typeof x.failureReason==='string')))||
      typeof r.conclusion!=='string'||!r.conclusion.trim()||!strings(r.warnings)||!strings(r.unresolvedQuestions)||!strings(r.triggeredRuleIds)||
      !evidence(r.supportingEvidence,'SUPPORTING')||!evidence(r.challengingEvidence,'CHALLENGING')||
      !['providerId','providerName','model','promptVersion','selectionReason','generatedAt'].every(k=>typeof r[k]==='string')||
      (r.supportingReasons!==undefined&&(!Array.isArray(r.supportingReasons)||!r.supportingReasons.every(x=>record(x)&&typeof x.text==='string'&&strings(x.evidenceIds)&&evidence(x.evidenceReferences,'SUPPORTING')))))
    throw new RemoteApiError('INVALID_RESPONSE',0,requestId);
  return v as unknown as ApplicationExplanation;
}
const knownErrors=new Set(['UNAUTHENTICATED','FORBIDDEN','INVALID_TENANT','IDENTITY_UNAVAILABLE','INVALID_REQUEST','UNAVAILABLE','LIMIT','HALTED','DUPLICATE','REJECTED','FAILED','CANCELLED','LEASE_LOST','REMOTE_DISABLED','REQUEST_DEADLINE','INGRESS_LIMIT','ORIGIN_DENIED','BODY_TOO_LARGE','NOT_FOUND']);
export function createApplicationClient(config:RemoteConfig,token:string,tenant:string,sessionSignal:AbortSignal,fetcher:typeof fetch=fetch){
  if(!jwt(token)||!isTenant(tenant))throw new RemoteApiError('UNAUTHENTICATED');
  const request=async(path:string,body?:unknown,signal?:AbortSignal)=>{
    const effective=AbortSignal.any([sessionSignal,AbortSignal.timeout(35000),...(signal?[signal]:[])]);
    try{
      effective.throwIfAborted();
      const response=await fetcher(config.apiOrigin+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,
        'x-coreastro-tenant':tenant,Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{})},
        ...(body!==undefined?{body:JSON.stringify(body)}:{}),signal:effective,redirect:'error',credentials:'omit',cache:'no-store'});
      const requestId=response.headers.get('x-request-id')??undefined;
      let data:unknown;
      try{data=await readBoundedJson(response,1024*1024,effective);}catch{if(!response.ok)throw new RemoteApiError(response.status===401?'UNAUTHENTICATED':'FAILED',response.status,requestId);throw new RemoteApiError('INVALID_RESPONSE',response.status,requestId);}
      if(!response.ok)throw new RemoteApiError(record(data)&&typeof data.error==='string'&&knownErrors.has(data.error)?data.error:'FAILED',response.status,requestId);
      return {data,requestId};
    }catch(e){if(e instanceof RemoteApiError)throw e;throw new RemoteApiError(effective.aborted?'CANCELLED':'FAILED');}
  };
  return {
    async me(signal?:AbortSignal){const {data}=await request('/v1/auth/me',undefined,signal);
      if(!record(data)||!isTenant(data.userId)||data.tenantId!==tenant)throw new RemoteApiError('INVALID_RESPONSE');return {userId:data.userId,tenantId:tenant};},
    async capabilities(signal?:AbortSignal):Promise<ApplicationCapabilities>{const {data}=await request('/v1/ai/capabilities',undefined,signal);
      if(!record(data)||typeof data.remoteEnabled!=='boolean'||typeof data.canCreate!=='boolean'||typeof data.canExplain!=='boolean'||
        (data.consentVersion!==APPLICATION_CONSENT_VERSION&&data.consentVersion!==OLLAMA_APPLICATION_CONSENT_VERSION))throw new RemoteApiError('INVALID_RESPONSE');
      const consentVersion=data.consentVersion as ApplicationConsentVersion;
      const terms=data.terms;
      if(terms!==undefined){
        if(!data.remoteEnabled||!record(terms)||typeof terms.model!=='string'||!terms.model.trim()||terms.model.length>128||
          typeof terms.pricingVersion!=='string'||!terms.pricingVersion.trim()||terms.pricingVersion.length>128||
          typeof terms.buildRevision!=='string'||!/^[0-9a-f]{40}$/.test(terms.buildRevision)||
          !natural(terms.reservationMicrousd)||terms.reservationMicrousd<1||terms.reservationMicrousd>1_000_000_000)
          throw new RemoteApiError('INVALID_RESPONSE');
        return {remoteEnabled:true,canCreate:data.canCreate,canExplain:data.canExplain,consentVersion,
          terms:{model:terms.model,buildRevision:terms.buildRevision,pricingVersion:terms.pricingVersion,reservationMicrousd:terms.reservationMicrousd}};
      }
      return {remoteEnabled:data.remoteEnabled,canCreate:data.canCreate,canExplain:data.canExplain,consentVersion};},
    async usage(signal?:AbortSignal):Promise<ApplicationUsage>{const {data}=await request('/v1/ai/usage',undefined,signal);
      if(!record(data)||!date(data.windowStart)||!date(data.windowEnd)||!natural(data.chargedRequests)||typeof data.chargedCostMicrousd!=='string'||!/^\d{1,30}$/.test(data.chargedCostMicrousd)||
        !natural(data.activeLeases)||typeof data.halted!=='boolean'||!record(data.limits)||!natural(data.limits.dailyRequests)||!natural(data.limits.dailyCostMicrousd)||!natural(data.limits.concurrent))throw new RemoteApiError('INVALID_RESPONSE');
      return data as unknown as ApplicationUsage;},
    async create(birth:BirthDetails,consentVersion:ApplicationConsentVersion,signal?:AbortSignal):Promise<AnalysisReceipt>{
      // Never send profile name/place label, browser calculations, or identity in JSON.
      const {latitude,longitude,dateTimeStr,ayanamsa,timeZone}=birth;
      const {data}=await request('/v1/analyses',{birth:{latitude,longitude,dateTimeStr,ayanamsa,timeZone},consentVersion},signal);
      return receipt(data);},
    async get(analysisId:string,revisionId:string,signal?:AbortSignal):Promise<AnalysisReceipt>{
      if(!uuid(analysisId)||!uuid(revisionId))throw new RemoteApiError('INVALID_REQUEST');
      const result=receipt((await request('/v1/analyses/'+analysisId+'/revisions/'+revisionId,undefined,signal)).data);
      if(result.analysisId!==analysisId||result.revisionId!==revisionId)throw new RemoteApiError('INVALID_RESPONSE');return result;},
    async explain(revision:AnalysisReceipt,task:Ai03Task,consentVersion:ApplicationConsentVersion,signal?:AbortSignal){
      const {analysisId,revisionId,snapshotHash}=revision;
      const {data,requestId}=await request('/v1/ai/explanations',{analysisId,revisionId,snapshotHash,task,consentVersion},signal);
      return explanation(data,revision,task,requestId);}
  };
}
export type ApplicationClient=ReturnType<typeof createApplicationClient>;
