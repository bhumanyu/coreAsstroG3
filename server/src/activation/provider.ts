import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { z } from 'zod';
import type { AuthConfig } from '../auth/authConfig';
import { createTokenVerifier } from '../auth/tokenVerifier';
import { APPLICATION_SCOPES } from '../../../src/ai/application/applicationContract';
import { readBoundedJson, isAccessToken } from '../../../src/ai/application/remoteClient';

export const callback = 'http://127.0.0.1:8765/callback';
const metadata = z.object({
  issuer:z.string(), authorization_endpoint:z.string(), token_endpoint:z.string(), jwks_uri:z.string(),
  response_types_supported:z.array(z.string()),
  code_challenge_methods_supported:z.array(z.string()).optional()
});
type Provider = z.infer<typeof metadata>;
function trustedEndpoint(value:string,issuer:string) {
  const u=new URL(value);
  if(u.protocol!=='https:' || u.origin!==new URL(issuer).origin || u.username || u.password ||
    u.search || u.hash || u.href!==value) throw new Error('Untrusted endpoint');
}
export async function discover(auth:AuthConfig,fetcher:typeof fetch=fetch):Promise<Provider>{
  const issuer=new URL(auth.issuer);
  if(issuer.hostname.endsWith('.invalid')||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')
    throw new Error('Invalid issuer or TLS configuration');
  trustedEndpoint(auth.jwksUrl,auth.issuer);
  async function read(url:string){
    const signal=AbortSignal.timeout(10000);
    const r=await fetcher(url,{signal,credentials:'omit',redirect:'error',cache:'no-store'});
    if(!r.ok){await r.body?.cancel();throw new Error('Provider unavailable');}
    if(url===auth.jwksUrl&&/^application\/jwk-set\+json(?:;|$)/i.test(r.headers.get('content-type')??''))
      return readBoundedJson(new Response(r.body,{headers:{'content-type':'application/json'}}),256*1024,signal);
    return readBoundedJson(r,256*1024,signal);
  }
  const p=metadata.parse(await read(auth.issuer.replace(/\/$/,'')+'/.well-known/openid-configuration'));
  if(p.issuer!==auth.issuer||p.jwks_uri!==auth.jwksUrl||!p.response_types_supported.includes('code')||
    (p.code_challenge_methods_supported&&!p.code_challenge_methods_supported.includes('S256')))
    throw new Error('Provider metadata mismatch');
  trustedEndpoint(p.authorization_endpoint,auth.issuer);
  trustedEndpoint(p.token_endpoint,auth.issuer);
  const jwks=z.object({keys:z.array(z.object({kty:z.string(),kid:z.string().optional(),alg:z.string().optional(),
    use:z.string().optional(),n:z.string().optional(),e:z.string().optional()}))}).parse(await read(auth.jwksUrl));
  if(!jwks.keys.some(k=>k.kty==='RSA'&&k.kid&&k.n&&k.e&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig')))
    throw new Error('No compatible signing key');
  return p;
}
export function authorization(auth:AuthConfig,p:Provider,parameter:'audience'|'resource'|'none'){
  const state=randomBytes(32).toString('base64url'), verifier=randomBytes(48).toString('base64url');
  const url=new URL(p.authorization_endpoint);
  const params=new URLSearchParams({response_type:'code',client_id:auth.clientId,redirect_uri:callback,state,
    scope:Object.values(APPLICATION_SCOPES).join(' '),code_challenge_method:'S256',
    code_challenge:createHash('sha256').update(verifier).digest('base64url')});
  if(parameter!=='none')params.set(parameter,auth.audience);
  url.search=params.toString();
  return {state,verifier,url:url.href};
}
export function parseCallback(target:string,state:string,issuer:string){
  const url=new URL(target,callback), q=url.searchParams;
  if(url.origin+url.pathname!==callback||url.hash||q.has('error')||q.getAll('state').length!==1||
     q.get('state')!==state||q.getAll('code').length!==1||
     (q.has('iss')&&(q.getAll('iss').length!==1||q.get('iss')!==issuer)))return null;
  const code=q.get('code');
  return code&&code.length<=4096?code:null;
}
async function receive(url:string,state:string,issuer:string):Promise<string>{
  return new Promise((resolve,reject)=>{
    let consumed=false;
    const server=createServer({maxHeaderSize:8192},(req,res)=>{
      res.setHeader('Cache-Control','no-store');
      res.setHeader('Referrer-Policy','no-referrer');
      res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
      res.setHeader('Content-Type','text/plain; charset=utf-8');
      const code=req.method==='GET'&&req.headers.host==='127.0.0.1:8765'&&req.url?.startsWith('/callback?')
        ?parseCallback(req.url,state,issuer):null;
      if(consumed||!code){res.writeHead(400);res.end('Invalid callback. Check the operator terminal.');return;}
      consumed=true;
      res.end('Authorization received. Close this tab and check the terminal.');
      clearTimeout(timer);server.close();resolve(code);
    });
    const timer=setTimeout(()=>{server.close();server.closeAllConnections();reject(new Error('Login timed out'));},180000);
    server.once('error',error=>{clearTimeout(timer);reject(error);});
    server.listen(8765,'127.0.0.1',()=>process.stderr.write('Open this one-time sign-in URL in a local browser:\n'+url+'\n'));
  });
}
export async function login(auth:AuthConfig,p:Provider,parameter:'audience'|'resource'|'none',expectedSubject:string){
  const challenge=authorization(auth,p,parameter);
  const code=await receive(challenge.url,challenge.state,auth.issuer);
  const body=new URLSearchParams({grant_type:'authorization_code',client_id:auth.clientId,redirect_uri:callback,
    code,code_verifier:challenge.verifier});
  if(parameter==='resource')body.set('resource',auth.audience);
  const signal=AbortSignal.timeout(15000);
  const r=await fetch(p.token_endpoint,{method:'POST',body,signal,redirect:'error',credentials:'omit',cache:'no-store'});
  if(!r.ok){await r.body?.cancel();throw new Error('Exchange failed');}
  const token=z.object({access_token:z.string().refine(isAccessToken),token_type:z.string().regex(/^bearer$/i),
    expires_in:z.number().int().positive().max(900)}).parse(await readBoundedJson(r,65536,signal));
  const result=await createTokenVerifier(auth)(token.access_token,signal);
  if(!result.ok||result.identity.externalSubject!==expectedSubject)throw new Error('Signed identity mismatch');
  return {token:token.access_token,scopes:result.identity.scopes??[]};
}
