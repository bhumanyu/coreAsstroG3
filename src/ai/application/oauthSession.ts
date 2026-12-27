import { APPLICATION_SCOPES } from './applicationContract';
import { isAccessToken,isTenant,readBoundedJson,record,RemoteApiError } from './remoteClient';
import type { RemoteConfig } from './remoteConfig';
const PENDING='coreastro.remote.pkce.v2';
const MAX_AGE=5*60*1000;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const base64url=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function beginAuthorization(config:RemoteConfig,tenant:string,host:Window=window) {
  if(!isTenant(tenant))throw new RemoteApiError('INVALID_TENANT');
  const state=random(),verifier=random();
  const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  // No token or birth/profile data is ever written to browser storage.
  host.sessionStorage.setItem(PENDING,JSON.stringify({state,verifier,tenant,created:Date.now(),redirectUri:config.redirectUri,
    issuer:config.issuer,clientId:config.clientId,apiOrigin:config.apiOrigin,tokenUrl:config.tokenUrl,
    authorizationUrl:config.authorizationUrl,audience:config.audience,resource:config.resource,returnHash:host.location.hash.startsWith('#/')?host.location.hash:'#/'}));
  const url=new URL(config.authorizationUrl);
  url.search=new URLSearchParams({response_type:'code',client_id:config.clientId,redirect_uri:config.redirectUri,
    scope:Object.values(APPLICATION_SCOPES).join(' '),state,code_challenge:challenge,code_challenge_method:'S256',...(config.audience?{audience:config.audience}:{}),...(config.resource?{resource:config.resource}:{})}).toString();
  return url.href;
}
export type AccessSession={token:string;tenant:string;expiresAtMs:number};
export function clearPending(host:Window=window){try{host.sessionStorage.removeItem(PENDING);}catch{/* storage unavailable */}}
/** One-shot OAuth callback. Never treat browser-parsed claims as authorization. */
export async function completeAuthorization(config:RemoteConfig,host:Window=window,fetcher:typeof fetch=fetch):Promise<AccessSession|null>{
  const location=new URL(host.location.href);
  if(!location.searchParams.has('code')&&!location.searchParams.has('error'))return null;
  if(location.origin+location.pathname!==config.redirectUri)return null;
  let raw:string|null=null;try{raw=host.sessionStorage.getItem(PENDING);}catch{/* fail closed after scrubbing */}
  clearPending(host);
  // Scrub code/error before any network await and preserve only an internal route.
  host.history.replaceState(null,'',location.pathname);
  let pending:unknown;try{pending=raw?JSON.parse(raw):null;}catch{pending=null;}
  if(!record(pending)||typeof pending.state!=='string'||!(/^[a-f0-9]{64}$/).test(pending.state)||typeof pending.verifier!=='string'||!(/^[a-f0-9]{64}$/).test(pending.verifier)||
    !isTenant(pending.tenant)||typeof pending.created!=='number'||!Number.isFinite(pending.created)||pending.created>Date.now()||Date.now()-pending.created>MAX_AGE||
    pending.redirectUri!==config.redirectUri||pending.issuer!==config.issuer||pending.clientId!==config.clientId||
    pending.apiOrigin!==config.apiOrigin||pending.tokenUrl!==config.tokenUrl||pending.authorizationUrl!==config.authorizationUrl||
    pending.audience!==config.audience||pending.resource!==config.resource||
    location.searchParams.getAll('state').length!==1||location.searchParams.get('state')!==pending.state||
    location.searchParams.has('error')||location.searchParams.getAll('code').length!==1||
    (location.searchParams.has('iss')&&(location.searchParams.getAll('iss').length!==1||location.searchParams.get('iss')!==config.issuer)))
    throw new RemoteApiError('UNAUTHENTICATED');
  const code=location.searchParams.get('code');
  if(!code||code.length>4096)throw new RemoteApiError('UNAUTHENTICATED');
  const hash=typeof pending.returnHash==='string'&&pending.returnHash.startsWith('#/')&&pending.returnHash.length<=256?pending.returnHash:'#/';
  host.history.replaceState(null,'',location.pathname+hash);
  host.dispatchEvent(new Event('hashchange'));
  const signal=AbortSignal.timeout(15000);
  const startedAt=Date.now();
  const response=await fetcher(config.tokenUrl,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},
    body:new URLSearchParams({grant_type:'authorization_code',client_id:config.clientId,redirect_uri:config.redirectUri,code,code_verifier:pending.verifier,
      ...(config.resource?{resource:config.resource}:{})}),signal,credentials:'omit',redirect:'error',cache:'no-store'});
  if(!response.ok){void response.body?.cancel().catch(()=>undefined);throw new RemoteApiError('UNAUTHENTICATED');}
  const data=await readBoundedJson(response,64*1024,signal);
  if(!record(data)||!isAccessToken(data.access_token)||typeof data.token_type!=='string'||data.token_type.toLowerCase()!=='bearer'||
    typeof data.expires_in!=='number'||!Number.isInteger(data.expires_in)||data.expires_in<=0||data.expires_in>900)
    throw new RemoteApiError('UNAUTHENTICATED');
  return {token:data.access_token,tenant:pending.tenant,expiresAtMs:startedAt+data.expires_in*1000};
}
