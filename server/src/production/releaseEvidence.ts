import {z} from 'zod';
import {createHash} from 'node:crypto';
import {open} from 'node:fs/promises';
import {AI05F_MODEL,AI05F_PRICING_VERSION} from '../ai/providerContract';
import {estimatedCost,MAX_ESTIMATED_COST,MAX_INPUT_TOKENS,MAX_PROVIDER_TOKEN_COUNT} from '../ai/openAiResponses';
import {RELEASE_SCHEMA,revisionPattern,digestPattern,requestPattern,labelPattern,principalPairFingerprint,type ReleaseProbeConfig} from './liveReleaseProbe';
const sha=z.string().regex(/^[0-9a-f]{64}$/);
const iso=z.string().refine(v=>{try{return new Date(v).toISOString()===v;}catch{return false;}});
const day=z.string().refine(v=>{try{return /^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v).toISOString().slice(0,10)===v;}catch{return false;}});
const origin=z.string().max(512).refine(v=>{try{const u=new URL(v);return u.protocol==='https:'&&u.origin===v;}catch{return false;}});
const n=(max:number)=>z.number().int().min(0).max(max);
const common=z.object({schemaVersion:z.literal(RELEASE_SCHEMA),environment:z.string().regex(labelPattern),
  revision:z.string().regex(revisionPattern),imageDigest:z.string().regex(digestPattern),apiOrigin:origin,webOrigin:origin,
  policyFingerprint:sha,principalPairFingerprint:sha,reservationMicrousd:z.number().int().min(MAX_ESTIMATED_COST).max(1_000_000_000),
  reads:z.number().int().min(1).max(100),concurrency:z.number().int().min(1).max(10),p95Ms:n(15000),
  maxP95Ms:z.number().int().min(1).max(15000),createdAt:iso,day});
const readSchema=common.extend({mode:z.literal('read-only'),remoteDisabled:z.literal(true)}).strict();
const liveSchema=common.extend({mode:z.literal('live'),priorReadSha256:sha,requestId:z.string().regex(requestPattern),model:z.literal(AI05F_MODEL),
  pricingVersion:z.literal(AI05F_PRICING_VERSION),chargedMicrousd:z.string().regex(/^\d{1,10}$/),
  estimatedMicrousd:z.string().regex(/^\d{1,10}$/),countTokens:z.number().int().min(1).max(MAX_INPUT_TOKENS),
  inputTokens:n(MAX_PROVIDER_TOKEN_COUNT),outputTokens:n(MAX_PROVIDER_TOKEN_COUNT),
  claimStatus:z.enum(['SUCCESS','PARTIAL']),acceptedClaims:z.number().int().min(1).max(24),catalogOmitted:n(1_000_000),
  auditVerified:z.literal(true)}).strict();
export type ReadEvidence=z.infer<typeof readSchema>;
export type LiveEvidence=z.infer<typeof liveSchema>;
type Evidence=ReadEvidence|LiveEvidence;
const DAY=86400000;
function validateCommon(e:Evidence,now:number){
  const t=Date.parse(e.createdAt);
  if(t>now+30000||t<now-7*DAY||e.day!==e.createdAt.slice(0,10)&&
    !(e.mode==='read-only'&&e.day===new Date(t-DAY).toISOString().slice(0,10))||
    e.reads<e.concurrency||e.p95Ms>e.maxP95Ms||e.apiOrigin===e.webOrigin)throw new Error('Invalid or stale evidence');
}
export function parseReadEvidence(value:unknown,now=Date.now()){
  const e=readSchema.parse(value);validateCommon(e,now);return e;
}
export function parseLiveEvidence(value:unknown,now=Date.now()){
  const e=liveSchema.parse(value);validateCommon(e,now);
  if(e.inputTokens+e.outputTokens>MAX_PROVIDER_TOKEN_COUNT||
    BigInt(e.chargedMicrousd)!==BigInt(e.reservationMicrousd)||
    BigInt(e.estimatedMicrousd)!==BigInt(estimatedCost(e.countTokens+e.inputTokens,e.outputTokens))||
    BigInt(e.estimatedMicrousd)>BigInt(e.chargedMicrousd))throw new Error('Invalid accounting evidence');
  return e;
}
const identityKeys=['environment','revision','imageDigest','apiOrigin','webOrigin','policyFingerprint','principalPairFingerprint','reservationMicrousd',
  'maxP95Ms','reads','concurrency'] as const;
const same=(a:Evidence,b:Evidence)=>identityKeys.every(key=>a[key]===b[key]);
export function requireReadBeforeLive(read:ReadEvidence,c:ReleaseProbeConfig,now=Date.now()){
  const expected={environment:c.environment,revision:c.revision,imageDigest:c.imageDigest,apiOrigin:c.apiOrigin,
    webOrigin:c.webOrigin,policyFingerprint:c.policyFingerprint,principalPairFingerprint:principalPairFingerprint(c),reservationMicrousd:c.policy.explanationCostMicrousd,
    maxP95Ms:c.maxP95Ms,reads:c.readCount,concurrency:c.concurrency};
  if(!identityKeys.every(key=>read[key]===expected[key])||Date.parse(read.createdAt)>now||Date.parse(read.createdAt)<now-DAY)
    throw new Error('Read-only evidence must match this run and be less than 24 hours old');
}
export function evidencePair(read:ReadEvidence,live:LiveEvidence){
  if(!same(read,live)||Date.parse(live.createdAt)<Date.parse(read.createdAt)||
    Date.parse(live.createdAt)-Date.parse(read.createdAt)>DAY)throw new Error('Evidence pair mismatch');
}
export const REVIEW_GATES=['automatedCi','artifactSignatureAndScan','securityAndTls','migrationAndRestore','browserAndIsolation',
  'providerPrivacyAndBilling','claimCoverageAndC11','capacityAndResilience','retentionAndLegalHold','monitoringAndIncidentDrill',
  'productionActivationAndRollback'] as const;
const ref=z.string().min(1).max(240).refine(v=>v.trim()===v&&!/[\x00-\x1f\x7f]/.test(v));
const gateSchema=z.object({passed:z.literal(true),evidenceRef:ref}).strict();
const gates=z.object(Object.fromEntries(REVIEW_GATES.map(k=>[k,gateSchema])) as
  unknown as Record<typeof REVIEW_GATES[number],typeof gateSchema>).strict();
const reviewSchema=z.object({schemaVersion:z.literal(RELEASE_SCHEMA),environment:z.string().regex(labelPattern),
  productionTarget:z.string().regex(labelPattern),revision:z.string().regex(revisionPattern),imageDigest:z.string().regex(digestPattern),
  readSha256:sha,liveSha256:sha,reviewedAt:iso,reviewer:z.string().regex(labelPattern),decision:z.literal('APPROVE'),gates}).strict();
export type EvidenceFile<T>={value:T;sha256:string};
export async function readEvidenceFile(path:string):Promise<EvidenceFile<unknown>>{
  const file=await open(path,'r');try{
    const cap=65536;
    const stat=await file.stat();if(!stat.isFile()||stat.size<1||stat.size>cap)throw new Error('Invalid evidence size');
    const buf=Buffer.alloc(cap+1);let total=0;
    while(total<buf.length){const {bytesRead}=await file.read(buf,total,buf.length-total,total);if(!bytesRead)break;total+=bytesRead;}
    if(total>cap||total!==stat.size)throw new Error('Evidence size changed');
    const bytes=buf.subarray(0,total);
    return {value:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,'')),
      sha256:createHash('sha256').update(bytes).digest('hex')};
  }finally{await file.close();}
}
export function prepareReview(readFile:EvidenceFile<ReadEvidence>,liveFile:EvidenceFile<LiveEvidence>){
  const read=readFile.value,live=liveFile.value;evidencePair(read,live);
  if(live.priorReadSha256!==readFile.sha256)throw new Error('Read evidence digest mismatch');
  return {schemaVersion:RELEASE_SCHEMA,environment:live.environment,productionTarget:'REPLACE_ME',
    revision:live.revision,imageDigest:live.imageDigest,readSha256:readFile.sha256,liveSha256:liveFile.sha256,
    reviewedAt:null,reviewer:'REPLACE_ME',decision:'PENDING',
    gates:Object.fromEntries(REVIEW_GATES.map(k=>[k,{passed:false,evidenceRef:''}]))};
}
/** Operator-authored evidence references are not cryptographic attestation.
 * This command never sets the runtime approval flag or deploys an artifact. */
export function reviewRelease(readFile:EvidenceFile<ReadEvidence>,liveFile:EvidenceFile<LiveEvidence>,value:unknown,now=Date.now()){
  const read=readFile.value,live=liveFile.value;evidencePair(read,live);
  if(live.priorReadSha256!==readFile.sha256)throw new Error('Read evidence digest mismatch');
  const r=reviewSchema.parse(value),at=Date.parse(r.reviewedAt);
  if(r.environment!==live.environment||r.productionTarget===r.environment||r.productionTarget==='REPLACE_ME'||
    r.reviewer==='REPLACE_ME'||r.revision!==live.revision||r.imageDigest!==live.imageDigest||
    r.readSha256!==readFile.sha256||r.liveSha256!==liveFile.sha256||at<Date.parse(live.createdAt)||at>now||
    at<now-DAY)throw new Error('Review does not match evidence');
  return {schemaVersion:RELEASE_SCHEMA,status:'REVIEW_RECORDED',revision:r.revision,imageDigest:r.imageDigest,
    environment:r.environment,productionTarget:r.productionTarget,reviewedAt:r.reviewedAt,
    readSha256:r.readSha256,liveSha256:r.liveSha256,gatesReviewed:REVIEW_GATES.length,
    // Explicitly separate validation of evidence shape from a deployment decision.
    deploymentPerformed:false};
}
