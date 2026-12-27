import { describe,it,expect,vi } from 'vitest';
import { createApplicationClient } from './remoteClient';
import { parseRemoteConfig } from './remoteConfig';
import { APPLICATION_CONSENT_VERSION } from './applicationContract';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';

const env={VITE_COREASTRO_APPLICATION_AI_ENABLED:'true',VITE_COREASTRO_API_ORIGIN:'http://127.0.0.1:8081',
  VITE_COREASTRO_AUTH_ISSUER:'https://id.example.invalid/',VITE_COREASTRO_AUTH_AUTHORIZE_URL:'https://id.example.invalid/authorize',
  VITE_COREASTRO_AUTH_TOKEN_URL:'https://id.example.invalid/token',VITE_COREASTRO_AUTH_CLIENT_ID:'coreastro-web',
  VITE_COREASTRO_AUTH_REDIRECT_URI:'http://localhost:3000/'};
const config=parseRemoteConfig(env,'http://localhost:3000')!;
const receipt={analysisId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',revisionId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',snapshotHash:'c'.repeat(64),
  asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString()};
const requestId='dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const result={kind:'SUCCESS',requestId,task:'CAREER_ANALYSIS',status:'SUCCESS',conclusion:'Engine evidence',supportingEvidence:[],challengingEvidence:[],
  warnings:[],unresolvedQuestions:[],triggeredRuleIds:[],providerKind:'REMOTE_LLM',routingMode:'REMOTE_ONLY',fallbackUsed:false,
  providerId:'openai',providerName:'OpenAI',model:'test-model',promptVersion:'v1',selectionReason:'PREFERRED_PROVIDER',generatedAt:receipt.asOf,
  providerExecutionOutcome:'SUCCESS',evidenceResolutionOutcome:'SUCCESS',unresolvedEvidenceCount:0,claimValidation:{mode:'ENFORCE',outcome:'PASS',acceptedCount:1,rejectedCount:0,diagnostics:[]}};
const answer={ok:true,result,provenance:{analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,asOf:receipt.asOf,buildRevision:'a'.repeat(40),catalogOmitted:0}};
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json','x-request-id':requestId}});
describe('AI-05G browser wire contract',()=>{
  it('rejects ambiguous OAuth targets',()=>{
    const audience={...env,VITE_COREASTRO_AUTH_AUDIENCE:'coreastro'};
    expect(parseRemoteConfig(audience,'http://localhost:3000')?.audience).toBe('coreastro');
    expect(parseRemoteConfig({...audience,VITE_COREASTRO_AUTH_RESOURCE:'https://api.example.org'},'http://localhost:3000')).toBeNull();
  });
  it('validates the remote model, build and amount before showing terms',async()=>{
    const terms={model:'model',buildRevision:'a'.repeat(40),reservationMicrousd:50000,pricingVersion:'v1'};
    const caps={remoteEnabled:true,canCreate:true,canExplain:true,consentVersion:APPLICATION_CONSENT_VERSION,terms};
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json(caps));
    const client=createApplicationClient(config,'a.b.c','tenant-a',new AbortController().signal,fetcher);
    expect(await client.capabilities()).toEqual(caps);
    for(const bad of [{model:''},{reservationMicrousd:-1},{buildRevision:'unknown'},{pricingVersion:null}]){
      fetcher.mockResolvedValueOnce(json({...caps,terms:{...terms,...bad}}));
      await expect(client.capabilities()).rejects.toMatchObject({code:'INVALID_RESPONSE'});
    }
  });
  it('defaults disabled, refuses insecure origins and cross-issuer token endpoints',()=>{
    expect(parseRemoteConfig({},'http://localhost:3000')).toBeNull();
    expect(config).not.toBeNull();
    for(const override of [{VITE_COREASTRO_API_ORIGIN:'http://evil.invalid'},{VITE_COREASTRO_AUTH_TOKEN_URL:'https://evil.invalid/token'},
      {VITE_COREASTRO_AUTH_REDIRECT_URI:'https://evil.invalid/'},{VITE_COREASTRO_API_ORIGIN:'https://api.invalid/path'}])
      expect(parseRemoteConfig({...env,...override},'http://localhost:3000')).toBeNull();
  });
  it('sends only birth fields and consent, attaches bearer and tenant, binds returned provenance',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json(receipt,201)).mockResolvedValueOnce(json(answer));
    const client=createApplicationClient(config,'a.b.c','tenant-a',new AbortController().signal,fetcher);
    const created=await client.create({...CANONICAL_BIRTH_DETAILS,name:'private-name',placeOfBirth:'private-place'},APPLICATION_CONSENT_VERSION);
    expect(created).toEqual(receipt);
    const [url,init]=fetcher.mock.calls[0];
    expect(url).toBe(config.apiOrigin+'/v1/analyses');
    expect(init).toMatchObject({redirect:'error',credentials:'omit',cache:'no-store',headers:{Authorization:'Bearer a.b.c','x-coreastro-tenant':'tenant-a'}});
    expect(JSON.parse(String(init?.body))).toEqual({birth:CANONICAL_BIRTH_DETAILS,consentVersion:APPLICATION_CONSENT_VERSION});
    expect(await client.explain(created,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION)).toEqual(answer);
    expect(JSON.parse(String(fetcher.mock.calls[1][1]?.body))).toEqual({analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,task:'CAREER_ANALYSIS',consentVersion:APPLICATION_CONSENT_VERSION});
  });
  it('rejects mismatched snapshot, claim validation or request identity; never retries',async()=>{
    for(const invalid of [{...answer,provenance:{...answer.provenance,snapshotHash:'d'.repeat(64)}},
      {...answer,result:{...result,requestId:receipt.analysisId}},{...answer,result:{...result,claimValidation:{...result.claimValidation,rejectedCount:1}}}]){
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json(invalid));
      const client=createApplicationClient(config,'a.b.c','tenant-a',new AbortController().signal,fetcher);
      await expect(client.explain(receipt,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION)).rejects.toMatchObject({code:'INVALID_RESPONSE'});
      expect(fetcher).toHaveBeenCalledTimes(1);
    }
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({error:'LIMIT'},429));
    const client=createApplicationClient(config,'a.b.c','tenant-a',new AbortController().signal,fetcher);
    await expect(client.explain(receipt,'CAREER_ANALYSIS',APPLICATION_CONSENT_VERSION)).rejects.toMatchObject({code:'LIMIT',status:429});
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('does not dispatch after session cancellation',async()=>{
    const controller=new AbortController();controller.abort();
    const fetcher=vi.fn<typeof fetch>();
    const client=createApplicationClient(config,'a.b.c','tenant-a',controller.signal,fetcher);
    await expect(client.usage()).rejects.toMatchObject({code:'CANCELLED'});expect(fetcher).not.toHaveBeenCalled();
  });
});
