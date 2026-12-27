import {describe,it,expect,vi} from 'vitest';
import type {Pool} from 'pg';
import {parseServerConfig} from '../src/config/serverConfig';
import {resolveReleaseConfig} from '../src/production/releaseConfig';
import {DEFAULT_GOVERNANCE_POLICY} from '../src/governance/governancePolicy';
import {AI05F_MODEL} from '../src/ai/providerContract';
import {assertRuntimeRole} from '../src/production/runtimeRole';
import {parseStagingConfig,certifyStaging} from '../src/production/stagingCertification';
import {createApp} from '../src/app';

const revision='a'.repeat(40);
const base={DATABASE_URL:'postgresql://localhost/coreastro',ALLOWED_ORIGINS:'https://app.example.invalid'};
const env={...base,COREASTRO_APPLICATION_AI_ENABLED:'true',COREASTRO_BUILD_REVISION:revision,DB_TLS_REQUIRED:'true',
  COREASTRO_REMOTE_AI_ENABLED:'true',OPENAI_API_KEY:'fake-not-a-key',OPENAI_MODEL:AI05F_MODEL,
  COREASTRO_GOVERNANCE_POLICY_JSON:JSON.stringify(DEFAULT_GOVERNANCE_POLICY),COREASTRO_REMOTE_APPROVED_REVISION:revision};
describe('AI-05H production release boundary',()=>{
  it('preserves default-off health and local development',()=>{
    expect(resolveReleaseConfig(parseServerConfig(base),base).productionApplication).toBe(false);
    const local={...env,NODE_ENV:'development',DB_TLS_REQUIRED:'false',ALLOWED_ORIGINS:'http://localhost:3000',
      COREASTRO_REMOTE_APPROVED_REVISION:undefined,COREASTRO_GOVERNANCE_POLICY_JSON:undefined};
    expect(resolveReleaseConfig(parseServerConfig(local),local).productionApplication).toBe(false);
  });
  it('requires explicit policy, TLS, HTTPS, lease duration, certified provider and revision approval',()=>{
    expect(resolveReleaseConfig(parseServerConfig(env),env).productionApplication).toBe(true);
    for(const change of [
      {DB_TLS_REQUIRED:'false'},{ALLOWED_ORIGINS:'http://localhost'},
      {COREASTRO_GOVERNANCE_POLICY_JSON:undefined},{COREASTRO_GOVERNANCE_POLICY_JSON:'private-invalid-json'},
      {COREASTRO_REMOTE_APPROVED_REVISION:'b'.repeat(40)},{OPENAI_MODEL:'gpt-5-mini'},
      {COREASTRO_GOVERNANCE_POLICY_JSON:JSON.stringify({...DEFAULT_GOVERNANCE_POLICY,leaseMs:1000})}
    ]){
      const input={...env,...change};
      expect(()=>resolveReleaseConfig(parseServerConfig(input),input)).toThrow();
    }
    expect(()=>parseServerConfig({...env,DATABASE_URL:base.DATABASE_URL+'?sslmode=disable'})).toThrow('DATABASE_URL');
  });
  it('fails closed on invalid database role and query failure',async()=>{
    const query=vi.fn().mockResolvedValueOnce({rows:[{ok:false}]}).mockResolvedValueOnce({rows:[]})
      .mockRejectedValueOnce(new Error('unavailable')).mockResolvedValueOnce({rows:[{ok:true}]});
    const pool={query} as unknown as Pool;
    await expect(assertRuntimeRole(pool)).rejects.toThrow('least privilege');
    await expect(assertRuntimeRole(pool)).rejects.toThrow('least privilege');
    await expect(assertRuntimeRole(pool)).rejects.toThrow();
    await expect(assertRuntimeRole(pool)).resolves.toBeUndefined();
  });
  it('drains before pool close even after response deadline, and denies new requests',async()=>{
    let settle!:(x:boolean)=>void;
    const close=vi.fn(async()=>{});
    const app=createApp({...parseServerConfig(base),REQUEST_DEADLINE_MS:25},{ready:()=>new Promise(r=>{settle=r;}),close});
    try{
      const timeout=await app.inject('/health/ready');
      expect(timeout.statusCode).toBe(408);
      expect(app.productionLifecycle.snapshot()).toMatchObject({active:1,deadlines:1});
      app.productionLifecycle.beginDrain();
      const denied=await app.inject('/health/live');
      expect(denied.statusCode).toBe(503);expect(denied.json()).toEqual({error:'DRAINING'});
      expect(denied.headers['cache-control']).toBe('no-store');
      const closing=app.close();
      await new Promise(r=>setTimeout(r,20));
      expect(close).not.toHaveBeenCalled();
      settle(false);await closing;expect(close).toHaveBeenCalledOnce();
    }finally{settle?.(false);await app.close();}
  });
});

const staging={COREASTRO_STAGING_ACK:'isolated-synthetic-tenant',COREASTRO_STAGING_API_ORIGIN:'https://api.example.invalid',
  COREASTRO_STAGING_WEB_ORIGIN:'https://web.example.invalid',COREASTRO_STAGING_BUILD_REVISION:revision,
  COREASTRO_STAGING_TOKEN_A:'a.b.c',COREASTRO_STAGING_TOKEN_B:'d.e.f',COREASTRO_STAGING_TENANT_A:'tenant-a',
  COREASTRO_STAGING_TENANT_B:'tenant-b',COREASTRO_STAGING_READ_COUNT:'4',COREASTRO_STAGING_CONCURRENCY:'2'};
describe('AI-05H staging runner (no network)',()=>{
  it('requires separate identities, HTTPS endpoints, bounded load and separate live approval',()=>{
    expect(()=>parseStagingConfig(staging,'--live')).toThrow();
    expect(parseStagingConfig({...staging,COREASTRO_STAGING_LIVE_ACK:'one-billable-explanation'},'--live').live).toBe(true);
    for(const change of [{COREASTRO_STAGING_TOKEN_B:'a.b.c'},{COREASTRO_STAGING_TENANT_B:'tenant-a'},
      {COREASTRO_STAGING_API_ORIGIN:'http://localhost'},{COREASTRO_STAGING_READ_COUNT:'101'},{COREASTRO_STAGING_CONCURRENCY:'11'}])
      expect(()=>parseStagingConfig({...staging,...change},'--read-only')).toThrow();
  });
  it('runs read-only bounded acceptance and never posts, even if remote is enabled',async()=>{
    const origin=staging.COREASTRO_STAGING_WEB_ORIGIN;
    const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
      const path=new URL(String(input)).pathname,h=new Headers(init?.headers);
      const headers={'content-type':'application/json','access-control-allow-origin':origin};
      if(init?.method==='OPTIONS')return new Response(null,{status:204,headers});
      if(path.startsWith('/health/'))return new Response(JSON.stringify({status:path.endsWith('/live')?'live':'ready'}),{headers});
      if(!h.has('authorization'))return new Response('{}',{headers,status:401});
      const data=path==='/v1/auth/me'?{userId:'user-'+h.get('x-coreastro-tenant'),tenantId:h.get('x-coreastro-tenant')}:
        path==='/v1/ai/capabilities'?{remoteEnabled:true,canCreate:true,canExplain:true,consentVersion:'AI-05G-v1'}:
          {windowStart:'2026-01-01T00:00:00Z',windowEnd:'2026-01-02T00:00:00Z',chargedRequests:0,chargedCostMicrousd:'0',
            activeLeases:0,limits:{dailyRequests:20,dailyCostMicrousd:1000,concurrent:1},halted:false};
      return new Response(JSON.stringify(data),{headers});
    });
    const r=await certifyStaging(parseStagingConfig(staging,'--read-only'),fetcher);
    expect(r).toMatchObject({reads:4,concurrency:2,liveExplanation:false});
    expect(fetcher.mock.calls.some(([,init])=>init?.method==='POST')).toBe(false);
  });
  it('live probe creates once, enforces cross-tenant denial, and generates once with settlement checks',async()=>{
    const config=parseStagingConfig({...staging,COREASTRO_STAGING_LIVE_ACK:'one-billable-explanation'},'--live');
    const analysisId='11111111-1111-4111-8111-111111111111',revisionId='22222222-2222-4222-8222-222222222222',
      requestId='33333333-3333-4333-8333-333333333333';
    const receipt={analysisId,revisionId,snapshotHash:'b'.repeat(64),asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString()};
    const usage={windowStart:'2026-01-01T00:00:00Z',windowEnd:'2026-01-02T00:00:00Z',chargedRequests:0,chargedCostMicrousd:'0',
      activeLeases:0,limits:{dailyRequests:20,dailyCostMicrousd:250000,concurrent:1},halted:false};
    for(const leak of [false,true]){
      let creates=0,explanations=0;
      const fetcher=vi.fn<typeof fetch>(async(input,init)=>{
        const path=new URL(String(input)).pathname,h=new Headers(init?.headers);
        const headers={'content-type':'application/json','access-control-allow-origin':config.webOrigin,'x-request-id':requestId};
        const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
        if(init?.method==='OPTIONS')return new Response(null,{status:204,headers});
        if(path.startsWith('/health/'))return json({status:path.endsWith('/live')?'live':'ready'});
        if(!h.has('authorization'))return json({error:'UNAUTHENTICATED'},401);
        if(path==='/v1/auth/me')return json({userId:'user-'+h.get('x-coreastro-tenant'),tenantId:h.get('x-coreastro-tenant')});
        if(path==='/v1/ai/capabilities')return json({remoteEnabled:true,canCreate:true,canExplain:true,consentVersion:'AI-05G-v1'});
        if(path==='/v1/ai/usage')return json({...usage,chargedRequests:creates+explanations,chargedCostMicrousd:explanations?'50000':'0'});
        if(path==='/v1/analyses'&&init?.method==='POST'){
          creates++;
          expect(JSON.parse(String(init.body))).toMatchObject({birth:{latitude:0,longitude:0},consentVersion:'AI-05G-v1'});
          return json(receipt,201);
        }
        if(path.startsWith('/v1/analyses/'))return h.get('x-coreastro-tenant')===config.tenantB&&!leak?json({error:'UNAVAILABLE'},404):json(receipt);
        if(path==='/v1/ai/explanations'&&init?.method==='POST'){
          explanations++;
          return json({ok:true,provenance:{analysisId,revisionId,snapshotHash:receipt.snapshotHash,asOf:receipt.asOf,buildRevision:revision,catalogOmitted:0},
            result:{requestId,task:'CAREER_ANALYSIS',kind:'SUCCESS',status:'SUCCESS',providerKind:'REMOTE_LLM',routingMode:'REMOTE_ONLY',
              fallbackUsed:false,providerExecutionOutcome:'SUCCESS',evidenceResolutionOutcome:'SUCCESS',unresolvedEvidenceCount:0,
              claimValidation:{mode:'ENFORCE',outcome:'PASS',acceptedCount:1,rejectedCount:0,diagnostics:[]},
              conclusion:'Grounded fixture',warnings:[],unresolvedQuestions:[],triggeredRuleIds:[],supportingEvidence:[],challengingEvidence:[],
              providerId:'openai',providerName:'OpenAI',model:AI05F_MODEL,promptVersion:'version',selectionReason:'PREFERRED_PROVIDER',generatedAt:receipt.asOf}});
        }
        return json({},404);
      });
      if(leak){
        await expect(certifyStaging(config,fetcher)).rejects.toMatchObject({stage:'isolation'});
        expect(explanations).toBe(0);
      }else{
        await expect(certifyStaging(config,fetcher)).resolves.toMatchObject({liveExplanation:true,costChargedMicrousd:'50000'});
        expect(explanations).toBe(1);
      }
      expect(creates).toBe(1);
    }
  });

});
