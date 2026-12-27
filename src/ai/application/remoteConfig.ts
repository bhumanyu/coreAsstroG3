export type RemoteConfig = Readonly<{apiOrigin:string;issuer:string;authorizationUrl:string;tokenUrl:string;clientId:string;redirectUri:string;resource?:string;audience?:string}>;
const secure=(u:URL)=>u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname));
function url(value:unknown,allowLoopback=false):URL {
  if(typeof value!=='string'||!value)throw new Error('Invalid remote configuration');
  const u=new URL(value);
  if(!(allowLoopback?secure(u):u.protocol==='https:')||u.username||u.password||u.hash||u.search)throw new Error('Invalid remote URL');
  return u;
}
export function parseRemoteConfig(env:Record<string,unknown>,origin:string):RemoteConfig|null {
  if(env.VITE_COREASTRO_APPLICATION_AI_ENABLED!=='true')return null;
  try {
    const api=url(env.VITE_COREASTRO_API_ORIGIN,true);
    const issuer=url(env.VITE_COREASTRO_AUTH_ISSUER);
    const authorize=url(env.VITE_COREASTRO_AUTH_AUTHORIZE_URL),token=url(env.VITE_COREASTRO_AUTH_TOKEN_URL);
    const redirect=url(env.VITE_COREASTRO_AUTH_REDIRECT_URI,true);
    const id=env.VITE_COREASTRO_AUTH_CLIENT_ID;
    if(api.origin!==env.VITE_COREASTRO_API_ORIGIN||redirect.origin!==origin||typeof id!=='string'||!id.trim()||id.length>256||id.trim()!==id)
      return null;
    // The deployment explicitly pins both endpoints to the configured issuer's origin.
    if(authorize.origin!==issuer.origin||token.origin!==issuer.origin)return null;
    const resource=env.VITE_COREASTRO_AUTH_RESOURCE;
    if(resource!==undefined&&resource!==''&&(typeof resource!=='string'||!url(resource,true)))return null;
    const audience=env.VITE_COREASTRO_AUTH_AUDIENCE;
    if(audience!==undefined&&audience!==''&&(typeof audience!=='string'||audience.length>256||
      /[\s\x00-\x1f\x7f]/.test(audience)||!!resource))return null;
    return Object.freeze({apiOrigin:api.origin,issuer:String(env.VITE_COREASTRO_AUTH_ISSUER),authorizationUrl:authorize.href,
      tokenUrl:token.href,redirectUri:redirect.href,clientId:id,...(typeof audience==='string'&&audience?{audience}:{}),...(typeof resource==='string'&&resource?{resource}:{})});
  } catch {return null;}
}
export function browserRemoteConfig():RemoteConfig|null {
  return typeof window==='undefined'?null:parseRemoteConfig(import.meta.env,window.location.origin);
}
