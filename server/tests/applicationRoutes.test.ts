import { describe,it,expect,vi } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createApp } from '../src/app';
import { parseServerConfig } from '../src/config/serverConfig';
import { createAuthService,type AuthService } from '../src/auth/authService';
import type { IdentityRepository } from '../src/auth/identityRepository';
import type { VerifyToken } from '../src/auth/tokenVerifier';
import type { ApplicationServices } from '../src/application/applicationRoutes';
import { APPLICATION_CONSENT_VERSION,APPLICATION_SCOPES,OLLAMA_APPLICATION_CONSENT_VERSION,type ApplicationConsentVersion } from '../../src/ai/application/applicationContract';
import { CANONICAL_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';

const config=parseServerConfig({DATABASE_URL:'postgresql://localhost/unused',ALLOWED_ORIGINS:'https://app.example.invalid',
  COREASTRO_APPLICATION_AI_ENABLED:'true',COREASTRO_BUILD_REVISION:'a'.repeat(40)});
const origin=config.ALLOWED_ORIGINS[0],headers={origin,authorization:'Bearer a.b.c','x-coreastro-tenant':'tenant-a','content-type':'application/json'};
const receipt={analysisId:randomUUID(),revisionId:randomUUID(),snapshotHash:'b'.repeat(64),asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+86400000).toISOString()};
const principal={subject:'user-a',tenantId:'tenant-a',expiresAtMs:Date.now()+60000,scopes:Object.values(APPLICATION_SCOPES)};
const usage={windowStart:new Date().toISOString(),windowEnd:new Date(Date.now()+86400000).toISOString(),chargedRequests:1,
  chargedCostMicrousd:'50000',activeLeases:0,limits:{dailyRequests:20,dailyCostMicrousd:250000,concurrent:1},halted:false};
function setup(remote=true,actualAuth?:AuthService,consentVersion:ApplicationConsentVersion=APPLICATION_CONSENT_VERSION){
  const authenticate=vi.fn<AuthService['authenticate']>().mockResolvedValue({ok:true,principal});
  const canAccessAnalysis=vi.fn<AuthService['canAccessAnalysis']>().mockResolvedValue(true);
  const auth=actualAuth??{authenticate,canAccessAnalysis};
  const analysis={create:vi.fn<ApplicationServices['analysis']['create']>().mockResolvedValue(receipt)};
  const trusted={readReceipt:vi.fn<ApplicationServices['trusted']['readReceipt']>().mockResolvedValue(receipt),
    recheckAuthorization:vi.fn<ApplicationServices['trusted']['recheckAuthorization']>().mockResolvedValue(true)};
  const governance={readOwnUsage:vi.fn<ApplicationServices['governance']['readOwnUsage']>().mockResolvedValue(usage)};
  const explanation={execute:vi.fn<NonNullable<ApplicationServices['explanation']>['execute']>().mockResolvedValue({ok:false,reason:'REJECTED'})};
  const ready=vi.fn(async()=>true);
  const app=createApp(config,{ready,auth,application:{analysis,trusted,governance,consentVersion,explanation:remote?explanation:null}});
  const create=(payload:unknown={birth:CANONICAL_BIRTH_DETAILS,consentVersion:APPLICATION_CONSENT_VERSION})=>
    app.inject({url:'/v1/analyses',method:'POST',headers,payload:JSON.stringify(payload)});
  const explain=(payload:unknown={analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,task:'CAREER_ANALYSIS',consentVersion:APPLICATION_CONSENT_VERSION})=>
    app.inject({url:'/v1/ai/explanations',method:'POST',headers,payload:JSON.stringify(payload)});
  return {app,authenticate,canAccessAnalysis,analysis,trusted,governance,explanation,ready,create,explain};
}
describe('AI-05G authenticated application boundary',()=>{
  it('keeps endpoints unmounted without explicit configuration',async()=>{
    const app=createApp({...config,COREASTRO_APPLICATION_AI_ENABLED:false},{ready:async()=>true});
    try{expect((await app.inject('/v1/ai/usage')).statusCode).toBe(404);}finally{await app.close();}
  });
  it('permits exact-origin preflight only, without credential cookies or auth work',async()=>{
    const s=setup();
    try{
      const response=await s.app.inject({url:'/v1/ai/explanations',method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'authorization,x-coreastro-tenant,content-type'}});
      expect(response.statusCode).toBe(204);expect(response.headers['access-control-allow-origin']).toBe(origin);
      expect(response.headers['access-control-allow-credentials']).toBeUndefined();expect(s.authenticate).not.toHaveBeenCalled();
      for(const override of [{origin:'https://evil.invalid'},{'access-control-request-method':'DELETE'},{'access-control-request-headers':'x-secret'}]){
        const denied=await s.app.inject({url:'/v1/ai/explanations',method:'OPTIONS',headers:{origin,'access-control-request-method':'POST',...override}});
        expect(denied.statusCode).toBe(403);
      }
    }finally{await s.app.close();}
  });
  it('supports preflight and GET for the AI-05C access probe',async()=>{
    const s=setup();
    try{
      const url='/v1/analyses/'+receipt.analysisId+'/access';
      const preflight=await s.app.inject({url,method:'OPTIONS',headers:{origin,'access-control-request-method':'GET','access-control-request-headers':'authorization,x-coreastro-tenant'}});
      expect(preflight.statusCode).toBe(204);
      expect(preflight.headers['access-control-allow-methods']).toBe('GET');
      expect(preflight.headers['access-control-allow-origin']).toBe(origin);
      expect(s.authenticate).not.toHaveBeenCalled();
      const allowed=await s.app.inject({url,headers});
      expect(allowed.statusCode).toBe(200);
      expect(allowed.headers['access-control-allow-origin']).toBe(origin);
      expect(allowed.json()).toEqual({authorized:true});
      s.canAccessAnalysis.mockResolvedValueOnce(false);
      expect((await s.app.inject({url,headers})).statusCode).toBe(404);
    }finally{await s.app.close();}
  });
  it('verifies once per HTTP request while rechecking membership before delivery',async()=>{
    const fresh={...principal,expiresAtMs:Date.now()+60000};
    const verify=vi.fn<VerifyToken>().mockResolvedValue({ok:true,identity:{
      issuer:'https://issuer.example.invalid/',externalSubject:'external-a',expiresAtMs:fresh.expiresAtMs,scopes:fresh.scopes}});
    const resolve=vi.fn<IdentityRepository['resolve']>().mockResolvedValue(fresh);
    const s=setup(true,createAuthService(verify,{resolve,canAccessAnalysis:vi.fn(async()=>true)}));
    try{
      const url='/v1/ai/usage';
      const result=await s.app.inject({url,headers});
      expect(result.statusCode).toBe(200);
      expect(result.json()).toEqual(usage);
      expect(verify).toHaveBeenCalledTimes(1);
      expect(resolve).toHaveBeenCalledTimes(2);
      resolve.mockResolvedValueOnce(fresh).mockResolvedValueOnce(null);
      const revoked=await s.app.inject({url,headers});
      expect(revoked.statusCode).toBe(403);
      expect(revoked.json()).toEqual({error:'FORBIDDEN'});
      expect(verify).toHaveBeenCalledTimes(2);
      expect(resolve).toHaveBeenCalledTimes(4);
    }finally{await s.app.close();}
  });
  it('requires verified write scopes, consent and sanitized strict input before work',async()=>{
    const s=setup();
    try{
      s.authenticate.mockResolvedValueOnce({ok:false,reason:'UNAUTHENTICATED'});
      expect((await s.create()).statusCode).toBe(401);
      s.authenticate.mockResolvedValueOnce({ok:true,principal:{...principal,scopes:[APPLICATION_SCOPES.read]}});
      expect((await s.create()).statusCode).toBe(403);
      expect((await s.create({birth:CANONICAL_BIRTH_DETAILS})).statusCode).toBe(400);
      expect((await s.create({birth:{...CANONICAL_BIRTH_DETAILS,ownerUserId:'forged'},consentVersion:APPLICATION_CONSENT_VERSION})).statusCode).toBe(400);
      expect((await s.create({birth:CANONICAL_BIRTH_DETAILS,consentVersion:APPLICATION_CONSENT_VERSION,requestId:randomUUID()})).statusCode).toBe(400);
      expect(s.analysis.create).not.toHaveBeenCalled();
      s.ready.mockResolvedValueOnce(false);expect((await s.create()).statusCode).toBe(503);expect(s.analysis.create).not.toHaveBeenCalled();
      const created=await s.create();
      expect(created.statusCode).toBe(201);expect(created.json()).toEqual(receipt);
      expect(s.analysis.create).toHaveBeenCalledWith(principal,CANONICAL_BIRTH_DETAILS,created.headers['x-request-id'],expect.any(AbortSignal),APPLICATION_CONSENT_VERSION);
      expect(s.trusted.recheckAuthorization).toHaveBeenCalledWith(principal,receipt.analysisId,receipt.revisionId,receipt.snapshotHash,expect.any(AbortSignal));
    }finally{await s.app.close();}
  });
  it('advertises the configured provider consent version in capabilities',async()=>{
    const ollama=setup(true,undefined,OLLAMA_APPLICATION_CONSENT_VERSION),openai=setup();
    try{
      const caps=await ollama.app.inject({url:'/v1/ai/capabilities',headers});
      expect(caps.statusCode).toBe(200);
      expect(caps.json().consentVersion).toBe('AI-05G-OLLAMA-v1');
      const capsOpenAi=await openai.app.inject({url:'/v1/ai/capabilities',headers});
      expect(capsOpenAi.json().consentVersion).toBe('AI-05G-v1');
    }finally{await ollama.app.close();await openai.app.close();}
  });
  it('rejects consent mismatched with the configured provider before any work',async()=>{
    const ollama=setup(true,undefined,OLLAMA_APPLICATION_CONSENT_VERSION),openai=setup();
    const explainPayload={analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,task:'CAREER_ANALYSIS'};
    try{
      expect((await ollama.create({birth:CANONICAL_BIRTH_DETAILS,consentVersion:APPLICATION_CONSENT_VERSION})).statusCode).toBe(400);
      expect(ollama.analysis.create).not.toHaveBeenCalled();
      expect((await ollama.explain({...explainPayload,consentVersion:APPLICATION_CONSENT_VERSION})).statusCode).toBe(400);
      expect(ollama.explanation.execute).not.toHaveBeenCalled();
      expect((await openai.create({birth:CANONICAL_BIRTH_DETAILS,consentVersion:OLLAMA_APPLICATION_CONSENT_VERSION})).statusCode).toBe(400);
      expect(openai.analysis.create).not.toHaveBeenCalled();
      expect((await openai.explain({...explainPayload,consentVersion:OLLAMA_APPLICATION_CONSENT_VERSION})).statusCode).toBe(400);
      expect(openai.explanation.execute).not.toHaveBeenCalled();
      expect((await ollama.create({birth:CANONICAL_BIRTH_DETAILS,consentVersion:OLLAMA_APPLICATION_CONSENT_VERSION})).statusCode).toBe(201);
      expect(ollama.analysis.create).toHaveBeenCalledWith(principal,CANONICAL_BIRTH_DETAILS,expect.any(String),expect.any(AbortSignal),OLLAMA_APPLICATION_CONSENT_VERSION);
    }finally{await ollama.app.close();await openai.app.close();}
  });
  it('returns owner usage/receipt and rechecks exact ownership, never trusted snapshot data',async()=>{
    const s=setup();
    try{
      const response=await s.app.inject({url:'/v1/ai/usage',headers});expect(response.json()).toEqual(usage);
      const url='/v1/analyses/'+receipt.analysisId+'/revisions/'+receipt.revisionId;
      expect((await s.app.inject({url,headers})).json()).toEqual(receipt);
      s.trusted.recheckAuthorization.mockResolvedValueOnce(false);
      expect((await s.app.inject({url,headers})).statusCode).toBe(404);
      s.trusted.readReceipt.mockResolvedValueOnce(null);
      expect((await s.app.inject({url,headers})).statusCode).toBe(404);
    }finally{await s.app.close();}
  });
  it('does not deliver a receipt if the token expires during final revision authorization',async()=>{
    const s=setup();
    const fresh={...principal,expiresAtMs:Date.now()+60000};
    s.authenticate.mockResolvedValue({ok:true,principal:fresh});
    const clock=vi.spyOn(Date,'now');
    try{
      s.trusted.recheckAuthorization.mockImplementationOnce(async()=>{
        clock.mockReturnValue(fresh.expiresAtMs);
        return true;
      });
      const response=await s.app.inject({url:'/v1/analyses/'+receipt.analysisId+'/revisions/'+receipt.revisionId,headers});
      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({error:'UNAUTHENTICATED'});
    }finally{clock.mockRestore();await s.app.close();}
  });
  it('never dispatches when remote disabled or arbitrary chart/question/task supplied; maps governance outcomes',async()=>{
    const s=setup(),off=setup(false);
    try{
      const disabled=await off.explain();
      expect(disabled.statusCode).toBe(503);expect(disabled.json()).toEqual({error:'REMOTE_DISABLED'});
      expect(off.explanation.execute).not.toHaveBeenCalled();
      const base={analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,task:'CAREER_ANALYSIS',consentVersion:APPLICATION_CONSENT_VERSION};
      expect((await s.explain({...base,consentVersion:undefined})).statusCode).toBe(400);
      for(const extra of [{consentVersion:'AI-05G-unknown'},{question:'arbitrary text'},{tenantId:'other'},{task:'GENERAL_QUERY'},{snapshotHash:'bad'}])
        expect((await s.explain({...base,...extra})).statusCode).toBe(400);
      expect(s.explanation.execute).not.toHaveBeenCalled();
      for(const [reason,status] of [['LIMIT',429],['UNAVAILABLE',404],['REJECTED',422],['HALTED',503]] as const){
        s.explanation.execute.mockResolvedValueOnce({ok:false,reason});
        const r=await s.explain();expect(r.statusCode).toBe(status);
        expect(s.explanation.execute).toHaveBeenLastCalledWith(principal,{...base,requestId:r.headers['x-request-id']},expect.any(AbortSignal));
      }
    }finally{await s.app.close();await off.app.close();}
  });
});
