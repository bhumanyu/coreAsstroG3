import {describe,it,expect,vi,beforeEach,afterEach} from 'vitest';
import {parseReleaseProbe,runReleaseProbe} from '../src/production/liveReleaseProbe';
import {parseReadEvidence,parseLiveEvidence,requireReadBeforeLive,prepareReview,reviewRelease,REVIEW_GATES} from '../src/production/releaseEvidence';
import {DEFAULT_GOVERNANCE_POLICY} from '../src/governance/governancePolicy';
import {AI05F_MODEL,AI05F_PRICING_VERSION} from '../src/ai/providerContract';
import type {AuditSelection} from '../src/activation/auditReport';
const revision='a'.repeat(40),imageDigest='sha256:'+'b'.repeat(64),id='33333333-3333-4333-8333-333333333333';
const day='2026-12-28',windowStart=day+'T00:00:00.000Z',windowEnd='2026-12-29T00:00:00.000Z';
const env={COREASTRO_STAGING_ACK:'isolated-synthetic-tenant',COREASTRO_STAGING_LIVE_ACK:'one-billable-explanation',
  COREASTRO_STAGING_API_ORIGIN:'https://api.stage.example.invalid',COREASTRO_STAGING_WEB_ORIGIN:'https://app.stage.example.invalid',
  COREASTRO_STAGING_BUILD_REVISION:revision,COREASTRO_STAGING_TOKEN_A:'a.b.c',COREASTRO_STAGING_TOKEN_B:'d.e.f',
  COREASTRO_STAGING_TENANT_A:'tenant-a',COREASTRO_STAGING_TENANT_B:'tenant-b',
  COREASTRO_STAGING_READ_COUNT:'2',COREASTRO_STAGING_CONCURRENCY:'1',COREASTRO_RELEASE_ACK:'isolated-staging-evidence',
  COREASTRO_RELEASE_ENVIRONMENT:'staging',COREASTRO_RELEASE_IMAGE_DIGEST:imageDigest,COREASTRO_RELEASE_USER_A:'user-a',
  COREASTRO_RELEASE_USER_B:'user-b',COREASTRO_RELEASE_MAX_P95_MS:'15000',
  COREASTRO_RELEASE_POLICY_JSON:JSON.stringify(DEFAULT_GOVERNANCE_POLICY)};
beforeEach(()=>{vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(new Date(day+'T12:00:00Z'));});
afterEach(()=>vi.useRealTimers());
function fixture(live:boolean,options:{badTerms?:boolean;badAudit?:boolean;badBaseline?:boolean;badHeader?:boolean;leak?:boolean}={}){
  const c=parseReleaseProbe(env,live?'--live':'--read-only');let creates=0,explanations=0;
  const receipt={analysisId:'11111111-1111-4111-8111-111111111111',revisionId:'22222222-2222-4222-8222-222222222222',
    snapshotHash:'c'.repeat(64),asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+600000).toISOString()};
  const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
    const path=new URL(String(input)).pathname,h=new Headers(init?.headers),origin=h.get('origin');
    const headers=new Headers({'content-type':'application/json','x-request-id':id,'cache-control':'no-store',
      'x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY',
      'strict-transport-security':options.badHeader?'max-age=0':'max-age=31536000'});
    if(origin===c.webOrigin){headers.set('access-control-allow-origin',origin);headers.set('vary','Origin, Access-Control-Request-Method');
      headers.set('access-control-expose-headers','x-request-id');}
    const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
    if(init?.method==='OPTIONS'){
      if(origin!==c.webOrigin)return json({error:'ORIGIN_DENIED'},403);
      headers.set('access-control-allow-methods','POST');headers.set('access-control-allow-headers','authorization,x-coreastro-tenant,content-type');
      return new Response(null,{status:204,headers});
    }
    if(path.startsWith('/health/'))return json({status:path.endsWith('/live')?'live':'ready'});
    if(!h.has('authorization'))return json({error:'UNAUTHENTICATED'},401);
    const isA=h.get('authorization')==='Bearer '+c.tokenA,tenant=h.get('x-coreastro-tenant');
    if(tenant!==(isA?c.tenantA:c.tenantB))return json({error:'FORBIDDEN'},403);
    if(path==='/v1/auth/me')return json({userId:isA?c.userA:c.userB,tenantId:tenant});
    if(path==='/v1/ai/capabilities')return json({remoteEnabled:live,canCreate:true,canExplain:true,consentVersion:'AI-05G-v1',
      ...(live?{terms:{model:options.badTerms?'wrong':AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,buildRevision:revision,reservationMicrousd:50000}}:{})});
    if(path==='/v1/ai/usage')return json({windowStart,windowEnd,chargedRequests:creates+explanations,
      chargedCostMicrousd:explanations?'50000':'0',activeLeases:0,limits:c.policy.principal,halted:false});
    if(path==='/v1/analyses'&&init?.method==='POST'){creates++;return json(receipt,201);}
    if(path.startsWith('/v1/analyses/'))return isA||options.leak?json(receipt):json({error:'UNAVAILABLE'},404);
    if(path==='/v1/ai/explanations'&&init?.method==='POST'){
      explanations++;
      return json({ok:true,provenance:{analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,
        asOf:receipt.asOf,buildRevision:revision,catalogOmitted:0},result:{requestId:id,task:'CAREER_ANALYSIS',
        kind:'SUCCESS',status:'SUCCESS',providerKind:'REMOTE_LLM',routingMode:'REMOTE_ONLY',fallbackUsed:false,
        providerExecutionOutcome:'SUCCESS',evidenceResolutionOutcome:'SUCCESS',unresolvedEvidenceCount:0,
        claimValidation:{mode:'ENFORCE',outcome:'PASS',acceptedCount:1,rejectedCount:0,diagnostics:[]},
        conclusion:'Synthetic fixture',warnings:[],unresolvedQuestions:[],triggeredRuleIds:[],supportingEvidence:[],challengingEvidence:[],
        providerId:'openai',providerName:'OpenAI',model:AI05F_MODEL,promptVersion:'version',selectionReason:'PREFERRED_PROVIDER',generatedAt:receipt.asOf}});
    }
    return json({},404);
  });
  const audit=vi.fn(async(selection:AuditSelection)=>{
    const base={schemaVersion:'LA-07-v1',policyFingerprint:c.policyFingerprint,policyHalted:false};
    if(selection.kind==='request')return {...base,status:'VERIFIED',requestId:options.badAudit?'different':id,
      kind:'EXPLANATION',task:'CAREER_ANALYSIS',consentVersion:'AI-05G-v1',selectedProvider:'openai',
      costEvidence:'OPENAI_TELEMETRY',telemetryModel:AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,outcome:'SUCCEEDED',
      state:'SETTLED',auditConsistent:true,expiryObserved:false,windowStart:new Date(windowStart),reservedMicrousd:'50000',chargedMicrousd:'50000',
      countTokens:100,inputTokens:100,outputTokens:20,reportedCostMicrousd:'78'};
    return {...base,status:'RECONCILED',day,quotaMatches:!options.badBaseline,chargedRequests:String(creates+explanations),
      chargedMicrousd:explanations?'50000':'0',active:'0',held:'0',unsettledExpired:'0',auditAnomalies:'0',
      missingConsent:'0',unverifiedProviderCosts:'0'};
  });
  return {c,fetcher,audit,counts:()=>[creates,explanations]};
}
describe('LA-08 release probes (no network)',()=>{
  it('requires explicit isolated environment, real digest and live acknowledgement',()=>{
    for(const change of [{COREASTRO_RELEASE_IMAGE_DIGEST:'tag:latest'},{COREASTRO_RELEASE_USER_B:'user-a'},
      {COREASTRO_STAGING_LIVE_ACK:''},{COREASTRO_RELEASE_ACK:''},{NODE_TLS_REJECT_UNAUTHORIZED:'0'}])
      expect(()=>parseReleaseProbe({...env,...change},'--live')).toThrow();
  });
  it('never posts in read-only mode, correlates audit and emits bounded evidence',async()=>{
    const f=fixture(false);const result=parseReadEvidence(await runReleaseProbe(f.c,f.audit,f.fetcher));
    expect(result).toMatchObject({mode:'read-only',remoteDisabled:true,revision,imageDigest});
    expect(f.fetcher.mock.calls.some(([,init])=>init?.method==='POST')).toBe(false);
    expect(JSON.stringify(result)).not.toContain(env.COREASTRO_STAGING_TOKEN_A);
  });
  it('rejects drift or baseline anomalies before creating a chart',async()=>{
    for(const options of [{badTerms:true},{badBaseline:true},{badHeader:true}]){
      const f=fixture(true,options);
      await expect(runReleaseProbe(f.c,f.audit,f.fetcher)).rejects.toThrow('LA-08 probe failed');
      expect(f.counts()).toEqual([0,0]);
    }
  });
  it('blocks generation after cross-tenant leak',async()=>{
    const f=fixture(true,{leak:true});
    await expect(runReleaseProbe(f.c,f.audit,f.fetcher)).rejects.toMatchObject({stage:'isolation'});
    expect(f.counts()).toEqual([1,0]);
  });
  it('generates once and requires matching audit telemetry before success',async()=>{
    for(const badAudit of [false,true]){
      const f=fixture(true,{badAudit});
      const run=runReleaseProbe(f.c,f.audit,f.fetcher);
      if(badAudit)await expect(run).rejects.toMatchObject({stage:'audit_request',requestId:id});
      else expect(parseLiveEvidence({...await run,priorReadSha256:'1'.repeat(64)})).toMatchObject({auditVerified:true,estimatedMicrousd:'78',chargedMicrousd:'50000',requestId:id});
      expect(f.counts()).toEqual([1,1]);
    }
  });
});
describe('LA-08 evidence review',()=>{
  it('requires matching recent evidence, exact bytes and every human gate',async()=>{
    const off=fixture(false),on=fixture(true);
    const read=parseReadEvidence(await runReleaseProbe(off.c,off.audit,off.fetcher));
    const live=parseLiveEvidence({...await runReleaseProbe(on.c,on.audit,on.fetcher),priorReadSha256:'1'.repeat(64)});
    requireReadBeforeLive(read,on.c);
    expect(()=>requireReadBeforeLive({...read,imageDigest:'sha256:'+'d'.repeat(64)},on.c)).toThrow();
    expect(()=>requireReadBeforeLive(read,on.c,Date.now()+86400001)).toThrow();
    expect(()=>parseLiveEvidence({...live,estimatedMicrousd:'79'})).toThrow();
    const a={value:read,sha256:'1'.repeat(64)},b={value:live,sha256:'2'.repeat(64)};
    const pending=prepareReview(a,b);
    expect(()=>reviewRelease(a,b,pending)).toThrow();
    const review={...pending,productionTarget:'prod',reviewer:'operator',reviewedAt:new Date().toISOString(),decision:'APPROVE',
      gates:Object.fromEntries(REVIEW_GATES.map(g=>[g,{passed:true,evidenceRef:'private-evidence/'+g}]))};
    expect(reviewRelease(a,b,review)).toMatchObject({status:'REVIEW_RECORDED',deploymentPerformed:false});
    expect(()=>reviewRelease({...a,sha256:'3'.repeat(64)},b,review)).toThrow();
    expect(()=>reviewRelease(a,b,{...review,gates:{...review.gates,automatedCi:{passed:false,evidenceRef:'ci'}}})).toThrow();
  });
});
