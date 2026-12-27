import { describe,it,expect,vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { beginAuthorization,completeAuthorization } from './oauthSession';
import type { RemoteConfig } from './remoteConfig';
const config:RemoteConfig={apiOrigin:'http://127.0.0.1:8081',issuer:'https://id.example.invalid/',authorizationUrl:'https://id.example.invalid/authorize',
  tokenUrl:'https://id.example.invalid/token',clientId:'coreastro-web',redirectUri:'http://localhost:3000/'};
function host(){
  const values=new Map<string,string>();
  const sessionStorage={setItem:(k:string,v:string)=>values.set(k,v),getItem:(k:string)=>values.get(k)??null,removeItem:(k:string)=>values.delete(k)};
  const location={href:config.redirectUri+'#/career',hash:'#/career'};
  const history={replaceState:vi.fn()};
  return {values,location,history,sessionStorage,dispatchEvent:vi.fn()} as unknown as Window & {values:Map<string,string>;location:{href:string;hash:string}};
}
describe('AI-05G OAuth PKCE callback',()=>{
  it('creates unique state and S256 challenge, exchanges once, never stores access token',async()=>{
    vi.stubGlobal('crypto',webcrypto);
    try{
      const h=host();
      const url=new URL(await beginAuthorization(config,'tenant-a',h));
      expect(url.searchParams.get('code_challenge_method')).toBe('S256');
      expect(url.searchParams.get('state')).toMatch(/^[a-f0-9]{64}$/);
      expect(url.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9_-]{43}$/);
      const state=url.searchParams.get('state')!;
      h.location.href=config.redirectUri+'?code=one-time-code&state='+state;
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(new Response(JSON.stringify({access_token:'a.b.c',token_type:'Bearer',expires_in:600}),{headers:{'content-type':'application/json'}}));
      const access=await completeAuthorization(config,h,fetcher);
      expect(access).toMatchObject({token:'a.b.c',tenant:'tenant-a'});
      expect(h.values.size).toBe(0);
      expect(fetcher.mock.calls[0][0]).toBe(config.tokenUrl);
      expect(String(fetcher.mock.calls[0][1]?.body)).toContain('code_verifier=');
      expect(fetcher.mock.calls[0][1]).toMatchObject({redirect:'error',credentials:'omit',cache:'no-store'});
      await expect(completeAuthorization(config,h,fetcher)).rejects.toMatchObject({code:'UNAUTHENTICATED'});
      expect(fetcher).toHaveBeenCalledTimes(1);
    }finally{vi.unstubAllGlobals();}
  });
  it('binds the callback to the requested audience and API',async()=>{
    vi.stubGlobal('crypto',webcrypto);
    try{
      const cfg={...config,audience:'https://api.example.org'};
      for(const change of [{audience:'other'},{apiOrigin:'https://other.example.org'}]){
        const h=host();
        const url=new URL(await beginAuthorization(cfg,'tenant-a',h));
        expect(url.searchParams.get('audience')).toBe(cfg.audience);
        expect(url.searchParams.has('resource')).toBe(false);
        h.location.href=config.redirectUri+'?code=one&state='+url.searchParams.get('state');
        const exchange=vi.fn<typeof fetch>();
        await expect(completeAuthorization({...cfg,...change},h,exchange)).rejects.toMatchObject({code:'UNAUTHENTICATED'});
        expect(exchange).not.toHaveBeenCalled();
        expect(h.values.size).toBe(0);
      }
    }finally{vi.unstubAllGlobals();}
  });
  it('rejects wrong state before exchange and consumes pending transaction',async()=>{
    vi.stubGlobal('crypto',webcrypto);
    try{
      const h=host();await beginAuthorization(config,'tenant-a',h);
      h.location.href=config.redirectUri+'?code=code&state=wrong';
      const fetcher=vi.fn<typeof fetch>();
      await expect(completeAuthorization(config,h,fetcher)).rejects.toMatchObject({code:'UNAUTHENTICATED'});
      expect(fetcher).not.toHaveBeenCalled();expect(h.values.size).toBe(0);
    }finally{vi.unstubAllGlobals();}
  });
});
