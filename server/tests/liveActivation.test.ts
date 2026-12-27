import {describe,expect,it,vi} from 'vitest';
import {parseAuthConfig} from '../src/auth/authConfig';
import {AI05F_MODEL} from '../src/ai/providerContract';
import {browserSettings} from '../src/activation/browserSettings';
import {providerCheck} from '../src/activation/providerCheck';
import {firstLive,liveApproval} from '../src/activation/firstLive';
import type {ApplicationClient} from '../../src/ai/application/remoteClient';
import {APPLICATION_CONSENT_VERSION} from '../../src/ai/application/applicationContract';

const revision='a'.repeat(40);
const env={
  NODE_ENV:'development',DATABASE_URL:'postgresql://localhost/unused',ALLOWED_ORIGINS:'http://localhost:3000',
  COREASTRO_AUTH_ENABLED:'true',COREASTRO_AUTH_ISSUER:'https://id.example.invalid/',
  COREASTRO_AUTH_JWKS_URL:'https://id.example.invalid/keys',COREASTRO_AUTH_AUDIENCE:'https://api.example.org',
  COREASTRO_AUTH_CLIENT_ID:'spa',COREASTRO_APPLICATION_AI_ENABLED:'true',COREASTRO_BUILD_REVISION:revision,
  OPENAI_MODEL:AI05F_MODEL,OPENAI_API_KEY:'fake-test-only',COREASTRO_PROBE_API_ORIGIN:'http://127.0.0.1:8081',
  COREASTRO_PROBE_WEB_ORIGIN:'http://localhost:3000',COREASTRO_OAUTH_TARGET_PARAMETER:'audience',
  COREASTRO_REMOTE_AI_ENABLED:'false'
};
const json=(data:unknown)=>new Response(JSON.stringify(data),{headers:{'content-type':'application/json'}});
describe('LA-04 browser configuration',()=>{
  it('emits only public fields and rejects environment interpolation',()=>{
    const endpoints={authorization_endpoint:'https://id.example.invalid/authorize',token_endpoint:'https://id.example.invalid/token'};
    const auth=parseAuthConfig(env)!;
    const output=browserSettings(auth,endpoints,env);
    expect(output.split('\n').every(line=>line.startsWith('VITE_COREASTRO_'))).toBe(true);
    expect(output).toContain('VITE_COREASTRO_AUTH_AUDIENCE=https://api.example.org');
    expect(output).toContain('VITE_COREASTRO_AUTH_REDIRECT_URI=http://localhost:3000/');
    expect(output).not.toContain(env.OPENAI_API_KEY);
    expect(output).not.toContain(env.DATABASE_URL);
    expect(()=>browserSettings({...auth,clientId:'$SECRET'},endpoints,env)).toThrow();
  });
});
describe('LA-05 provider preflight',()=>{
  it('validates intended settings offline and leaves activation disabled',async()=>{
    const fetcher=vi.fn<typeof fetch>();
    expect(await providerCheck(env,'offline',fetcher)).toMatchObject({network:false,model:AI05F_MODEL,reservationMicrousd:50000});
    await expect(providerCheck({...env,OPENAI_API_KEY:''},'offline',fetcher)).rejects.toThrow();
    await expect(providerCheck({...env,OPENAI_MODEL:'gpt-5-mini'},'offline',fetcher)).rejects.toThrow();
    expect(fetcher).not.toHaveBeenCalled();
    expect(env.COREASTRO_REMOTE_AI_ENABLED).toBe('false');
  });
  it('only inspects model metadata and counts a synthetic request',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({object:'model',id:AI05F_MODEL}))
      .mockResolvedValueOnce(json({input_tokens:123}));
    const summary=await providerCheck(env,'network',fetcher);
    expect(summary).toMatchObject({network:true,syntheticInputTokens:123});
    expect(JSON.stringify(summary)).not.toContain(env.OPENAI_API_KEY);
    expect(fetcher.mock.calls.map(c=>c[0])).toEqual(['https://api.openai.com/v1/models/'+AI05F_MODEL,
      'https://api.openai.com/v1/responses/input_tokens']);
    expect(fetcher.mock.calls[1][1]).toMatchObject({redirect:'error',method:'POST'});
    expect(String(fetcher.mock.calls[1][1]?.body)).toContain('Synthetic validation fixture');
  });
  it('stops on model denial without returning upstream details',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('private',{status:403}));
    await expect(providerCheck(env,'network',fetcher)).rejects.toMatchObject({stage:'model',status:403,message:'Provider check failed'});
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
const before={windowStart:new Date().toISOString(),windowEnd:new Date(Date.now()+3600000).toISOString(),
  chargedRequests:0,chargedCostMicrousd:'0',activeLeases:0,halted:false,limits:{dailyRequests:5,dailyCostMicrousd:50000,concurrent:1}};
const approval={revision,reservation:50000};
function fixture(){
  const receipt={analysisId:'analysis',revisionId:'revision',snapshotHash:'hash',asOf:'now',expiresAt:'later'};
  const answer={result:{requestId:'request',status:'SUCCESS',model:AI05F_MODEL,providerId:'openai',conclusion:'private text',
    claimValidation:{outcome:'PASS',acceptedCount:1,rejectedCount:0}},provenance:{buildRevision:revision,catalogOmitted:0}};
  const create=vi.fn().mockResolvedValue(receipt),get=vi.fn().mockResolvedValue(receipt);
  const explain=vi.fn().mockResolvedValue(answer);
  const usage=vi.fn().mockResolvedValue({...before,chargedRequests:2,chargedCostMicrousd:'50000'});
  return {create,get,explain,usage,receipt,answer,client:{create,get,explain,usage} as unknown as ApplicationClient};
}
describe('LA-06 first live operation with doubles',()=>{
  it('requires explicit approval and expected revision and amount',()=>{
    const flags=['--approve-one-billable-explanation'];
    const enabled={...env,COREASTRO_REMOTE_AI_ENABLED:'true',COREASTRO_PROBE_BUILD_REVISION:revision,COREASTRO_PROBE_RESERVATION_MICROUSD:'50000'};
    expect(liveApproval(enabled,flags)).toEqual(approval);
    expect(()=>liveApproval(enabled,[])).toThrow();
    expect(()=>liveApproval(env,flags)).toThrow();
    expect(()=>liveApproval({...enabled,COREASTRO_PROBE_RESERVATION_MICROUSD:'0'},flags)).toThrow();
  });
  it('does not dispatch when halted, busy, over budget or on receipt drift',async()=>{
    const f=fixture();
    for(const change of [{halted:true},{activeLeases:1},{chargedRequests:4},{chargedCostMicrousd:'1'}])
      await expect(firstLive(f.client,{...before,...change},approval)).rejects.toMatchObject({stage:'quota'});
    expect(f.create).not.toHaveBeenCalled();
    f.get.mockResolvedValueOnce({...f.receipt,snapshotHash:'changed'});
    await expect(firstLive(f.client,before,approval)).rejects.toMatchObject({stage:'receipt'});
    expect(f.explain).not.toHaveBeenCalled();
  });
  it('binds consent and returns only safe metadata after settlement',async()=>{
    const f=fixture();
    const summary=await firstLive(f.client,before,approval);
    expect(f.explain).toHaveBeenCalledWith(f.receipt,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION);
    expect(f.explain).toHaveBeenCalledTimes(1);
    expect(summary).toMatchObject({liveExplanation:true,acceptedClaims:1,chargedMicrousd:'50000'});
    expect(JSON.stringify(summary)).not.toContain('private text');
  });
  it.each(['generate','provenance','settlement'])('never retries after failure at %s',async stage=>{
    const f=fixture();
    if(stage==='generate')f.explain.mockRejectedValueOnce(new Error('private'));
    if(stage==='provenance')f.answer.provenance.buildRevision='b'.repeat(40);
    if(stage==='settlement')f.usage.mockResolvedValueOnce(before);
    await expect(firstLive(f.client,before,approval)).rejects.toMatchObject({stage,message:'First live check failed'});
    expect(f.explain).toHaveBeenCalledTimes(1);
  });
});
