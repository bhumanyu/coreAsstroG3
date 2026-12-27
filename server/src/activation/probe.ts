import {createApplicationClient,RemoteApiError,isTenant,readBoundedJson} from '../../../src/ai/application/remoteClient';
import {APPLICATION_CONSENT_VERSION} from '../../../src/ai/application/applicationContract';
import {AyanamsaType} from '../../../src/types';
import {AI05F_MODEL,AI05F_PRICING_VERSION} from '../ai/providerContract';
import {firstLive,type LiveApproval} from './firstLive';
import type {MembershipTarget} from './membership';

export function exactOrigin(value:string|undefined){
  const u=new URL(value??'');
  if(value!==u.origin||!(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))))
    throw new Error('Invalid API or web origin');
  return u.origin;
}
export async function checkApi(api:string,web:string,token:string,t:MembershipTarget,other:string,chart:boolean,fetcher:typeof fetch=fetch,live?:LiveApproval){
  const apiOrigin=exactOrigin(api),origin=exactOrigin(web);
  if(!isTenant(other)||other===t.tenantId)throw new Error('Distinct nonmember tenant required');
  const transport:typeof fetch=async(input,init)=>{
    const headers=new Headers(init?.headers);headers.set('origin',origin);
    const r=await fetcher(input,{...init,headers,redirect:'error',credentials:'omit',cache:'no-store'});
    if(r.headers.get('access-control-allow-origin')!==origin||r.headers.has('access-control-allow-credentials')||
      !r.headers.get('cache-control')?.includes('no-store')){
      await r.body?.cancel();throw new Error('CORS or caching');
    }
    return r;
  };
  // Authorization and token URLs are unused because this probe already holds the access token.
  const client=(tenant:string)=>createApplicationClient({apiOrigin,issuer:t.issuer,clientId:'probe',
    authorizationUrl:t.issuer,tokenUrl:t.issuer,redirectUri:origin+'/'},token,tenant,new AbortController().signal,transport);
  const a=client(t.tenantId);
  const pre=await transport(apiOrigin+'/v1/analyses',{method:'OPTIONS',signal:AbortSignal.timeout(10000),
    headers:{'access-control-request-method':'POST','access-control-request-headers':'authorization,x-coreastro-tenant,content-type'}});
  if(pre.status!==204||pre.headers.get('access-control-allow-methods')!=='POST')throw new Error('Preflight');
  const anonymous=await transport(apiOrigin+'/v1/ai/usage',{signal:AbortSignal.timeout(10000)});
  await anonymous.body?.cancel();
  if(anonymous.status!==401)throw new Error('Anonymous access');
  const me=await a.me();
  if(me.userId!==t.userId||me.tenantId!==t.tenantId)throw new Error('Account mismatch');
  let denied=false;
  try{await client(other).me();}catch(e){denied=e instanceof RemoteApiError&&e.status===403&&e.code==='FORBIDDEN';}
  if(!denied)throw new Error('Tenant isolation');
  const caps=await a.capabilities(),before=await a.usage();
  if(live){
    if(!caps.remoteEnabled||!caps.canCreate||!caps.canExplain||before.halted)throw new Error('Flags, scopes or halt');
    if(caps.terms?.model!==AI05F_MODEL||caps.terms.pricingVersion!==AI05F_PRICING_VERSION||
      caps.terms.buildRevision!==live.revision||caps.terms.reservationMicrousd!==live.reservation)
      throw new Error('Remote activation mismatch');
    return firstLive(a,before,live);
  }
  if(caps.remoteEnabled||!caps.canCreate||!caps.canExplain||before.halted)throw new Error('Flags, scopes or halt');
  // Invalid body cannot dispatch a generation, even if the switch changes mid-probe.
  const off=await transport(apiOrigin+'/v1/ai/explanations',{method:'POST',body:'{}',signal:AbortSignal.timeout(10000),
    headers:{authorization:'Bearer '+token,'x-coreastro-tenant':t.tenantId,'content-type':'application/json'}});
  const failure=await readBoundedJson(off,4096) as {error?:string};
  if(off.status!==503||failure.error!=='REMOTE_DISABLED')throw new Error('Remote activation mismatch');
  if(chart){
    const receipt=await a.create({latitude:0,longitude:0,timeZone:'Etc/UTC',dateTimeStr:'2000-01-01T12:00:00+00:00',
      ayanamsa:AyanamsaType.LAHIRI},APPLICATION_CONSENT_VERSION);
    const loaded=await a.get(receipt.analysisId,receipt.revisionId),after=await a.usage();
    if(loaded.snapshotHash!==receipt.snapshotHash||loaded.asOf!==receipt.asOf||loaded.expiresAt!==receipt.expiresAt||
      before.windowStart!==after.windowStart||after.chargedRequests!==before.chargedRequests+1||
      after.chargedCostMicrousd!==before.chargedCostMicrousd||after.halted)throw new Error('Receipt or accounting mismatch');
  }
  return {identity:true,nonmemberDenied:true,remoteDisabled:true,syntheticChart:chart};
}
