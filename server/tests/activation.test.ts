import {describe,it,expect,vi} from 'vitest';
import {discover,authorization,parseCallback} from '../src/activation/provider';
import {checkApi,exactOrigin} from '../src/activation/probe';
import {createApp} from '../src/app';
import {parseServerConfig} from '../src/config/serverConfig';
import {APPLICATION_CONSENT_VERSION,APPLICATION_SCOPES} from '../../src/ai/application/applicationContract';
import {createAuthService} from '../src/auth/authService';
import {createTokenVerifier} from '../src/auth/tokenVerifier';
import {createLocalJWKSet,generateKeyPair,exportJWK,SignJWT} from 'jose';

const issuer='https://id.example.org/',auth={issuer,audience:'https://api.example.org',clientId:'web',jwksUrl:issuer+'keys'};
const metadata={issuer,authorization_endpoint:issuer+'authorize',token_endpoint:issuer+'token',jwks_uri:auth.jwksUrl,
  response_types_supported:['code'],code_challenge_methods_supported:['S256']};
const target={issuer,subject:'id|one',userId:'internal-one',tenantId:'tenant-a'};
describe('LA-01 to LA-03',()=>{
  it('checks pinned metadata and builds S256 public-client requests',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(metadata))
      .mockResolvedValueOnce(Response.json({keys:[{kid:'key',kty:'RSA',n:'n',e:'AQAB'}]},{headers:{'content-type':'application/jwk-set+json'}}));
    const p=await discover(auth,fetcher);
    expect(fetcher.mock.calls.map(([url])=>url)).toEqual([issuer+'.well-known/openid-configuration',auth.jwksUrl]);
    for(const parameter of ['audience','resource','none'] as const){
      const challenge=authorization(auth,p,parameter),url=new URL(challenge.url);
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      expect(url.searchParams.get(parameter)).toBe(parameter==='none'?null:auth.audience);
      expect(challenge.url).not.toContain(challenge.verifier);
      expect(url.searchParams.get('scope')).toBe(Object.values(APPLICATION_SCOPES).join(' '));
    }
  });
  it('rejects issuer, endpoint, JWKS and PKCE drift before following links',async()=>{
    for(const change of [{issuer:'https://other.example.org/'},{token_endpoint:'https://other.example.org/token'},
      {jwks_uri:issuer+'other'},{code_challenge_methods_supported:['plain']}]){
      const f=vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({...metadata,...change}));
      await expect(discover(auth,f)).rejects.toThrow();expect(f).toHaveBeenCalledOnce();
    }
  });
  it('rejects duplicate OAuth parameters, errors, invalid state, issuer or callback',()=>{
    const path='/callback?state=x&code=y';
    expect(parseCallback(path,'x',issuer)).toBe('y');
    for(const bad of [path+'&state=x',path+'&code=y',path+'&iss=wrong',path+'&error=denied','/wrong?state=x&code=y'])
      expect(parseCallback(bad,'x',issuer)).toBeNull();
    expect(parseCallback(path,'other',issuer)).toBeNull();
    for(const origin of ['http://untrusted.example.org','https://api.example.org/path','https://u:p@api.example.org'])
      expect(()=>exactOrigin(origin)).toThrow();
  });
  it('probes real Fastify routes with signed access token, tenant denial and remote disabled',async()=>{
    const keys=await generateKeyPair('RS256');
    const verify=createTokenVerifier(auth,createLocalJWKSet({keys:[{...await exportJWK(keys.publicKey),kid:'key',alg:'RS256'}]}));
    const token=await new SignJWT({client_id:auth.clientId,scope:Object.values(APPLICATION_SCOPES).join(' ')})
      .setProtectedHeader({alg:'RS256',typ:'at+jwt',kid:'key'}).setIssuedAt().setExpirationTime('5m')
      .setIssuer(issuer).setAudience(auth.audience).setJti('one').setSubject(target.subject).sign(keys.privateKey);
    const service=createAuthService(verify,{resolve:async(identity,tenant)=>tenant===target.tenantId&&identity.externalSubject===target.subject?
      {subject:target.userId,tenantId:tenant,expiresAtMs:identity.expiresAtMs}:null,canAccessAnalysis:async()=>false});
    const web='http://localhost:3000';
    const cfg=parseServerConfig({NODE_ENV:'test',ALLOWED_ORIGINS:web,DATABASE_URL:'postgresql://localhost/unused',
      COREASTRO_APPLICATION_AI_ENABLED:'true',COREASTRO_BUILD_REVISION:'a'.repeat(40)});
    const receipt={analysisId:'11111111-1111-4111-8111-111111111111',revisionId:'22222222-2222-4222-8222-222222222222',
      snapshotHash:'a'.repeat(64),asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+60000).toISOString()};
    let creates=0;
    const app=createApp(cfg,{auth:service,ready:async()=>true,application:{
      analysis:{create:async()=>{creates++;return receipt;}},trusted:{readReceipt:async()=>receipt,recheckAuthorization:async()=>true},
      governance:{readOwnUsage:async()=>({windowStart:'2026-01-01T00:00:00Z',windowEnd:'2026-01-02T00:00:00Z',chargedRequests:creates,
        chargedCostMicrousd:'0',activeLeases:0,limits:{dailyRequests:10,dailyCostMicrousd:100000,concurrent:1},halted:false})},consentVersion:APPLICATION_CONSENT_VERSION,explanation:null}});
    const transport:typeof fetch=async(input,init)=>{
      const result=await app.inject({method:(init?.method??'GET') as 'OPTIONS'|'GET'|'POST',url:new URL(String(input)).pathname,
        headers:Object.fromEntries(new Headers(init?.headers)),payload:typeof init?.body==='string'?init.body:undefined});
      const headers=new Headers();
      for(const [k,v] of Object.entries(result.headers))if(v!==undefined)headers.set(k,String(v));
      return new Response(result.statusCode===204?null:result.body,{status:result.statusCode,headers});
    };
    try{
      for(const chart of [false,true]){
        expect(await checkApi(auth.audience,web,token,target,'tenant-b',chart,transport)).toMatchObject({nonmemberDenied:true,remoteDisabled:true,syntheticChart:chart});
        expect(creates).toBe(chart?1:0);
      }
    }finally{await app.close();}
  },15000);
});
