import React,{createContext,useContext,useEffect,useMemo,useRef,useState,useCallback} from 'react';
import { browserRemoteConfig,type RemoteConfig } from './remoteConfig';
import { beginAuthorization,clearPending,completeAuthorization,type AccessSession } from './oauthSession';
import { createApplicationClient,type ApplicationClient,RemoteApiError } from './remoteClient';
import type { ApplicationCapabilities } from './applicationContract';

export type RemoteSession={client:ApplicationClient;userId:string;tenantId:string;expiresAtMs:number;capabilities:ApplicationCapabilities};
type ContextValue={configured:boolean;session:RemoteSession|null;busy:boolean;error:string|null;signIn:(tenant:string)=>Promise<void>;signOut:()=>void};
const disabled:ContextValue={configured:false,session:null,busy:false,error:null,signIn:async()=>{},signOut:()=>{}};
const Context=createContext<ContextValue>(disabled);
export const useRemoteAssistant=()=>useContext(Context);
// StrictMode replays effects: the single callback exchange is shared only while
// pending. The resulting credential is not retained in a module cache.
let callback:Promise<AccessSession|null>|null=null;
function consume(config:RemoteConfig){
  if(callback)return callback;
  const pending=completeAuthorization(config);
  callback=pending;
  void pending.then(()=>{if(callback===pending)callback=null;},()=>{if(callback===pending)callback=null;});
  return pending;
}
export function RemoteAssistantProvider({children}:{children:React.ReactNode}){
  const config=useMemo(browserRemoteConfig,[]);
  const [session,setSession]=useState<RemoteSession|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState<string|null>(null);
  const controller=useRef<AbortController|null>(null),generation=useRef(0);
  const signOut=useCallback(()=>{
    generation.current++;controller.current?.abort();controller.current=null;
    clearPending();setSession(null);setBusy(false);setError(null);
  },[]);
  useEffect(()=>{
    if(!config)return;
    const stamp=++generation.current;
    let active=true;
    const c=new AbortController();controller.current=c;
    if(new URL(window.location.href).searchParams.has('code')||new URL(window.location.href).searchParams.has('error'))setBusy(true);
    void consume(config).then(async access=>{
      if(!access||!active||generation.current!==stamp)return;
      const client=createApplicationClient(config,access.token,access.tenant,c.signal);
      const identity=await client.me(c.signal);
      const capabilities=await client.capabilities(c.signal);
      if(active&&generation.current===stamp&&access.expiresAtMs>Date.now())
        setSession({client,...identity,capabilities,expiresAtMs:access.expiresAtMs});
    }).catch((e:unknown)=>{
      if(!active||generation.current!==stamp)return;
      c.abort();
      setError(e instanceof RemoteApiError&&e.status===403?'FORBIDDEN':
        e instanceof RemoteApiError&&e.status===503?'IDENTITY_UNAVAILABLE':'UNAUTHENTICATED');
    })
      .finally(()=>{if(active&&generation.current===stamp)setBusy(false);});
    return()=>{active=false;c.abort();};
  },[config]);
  useEffect(()=>{
    if(!session)return;
    const expire=()=>{
      if(session.expiresAtMs<=Date.now()){signOut();setError('EXPIRED');}
    };
    const timer=window.setTimeout(expire,Math.max(0,session.expiresAtMs-Date.now()));
    window.addEventListener('pageshow',expire);
    document.addEventListener('visibilitychange',expire);
    return()=>{window.clearTimeout(timer);window.removeEventListener('pageshow',expire);document.removeEventListener('visibilitychange',expire);};
  },[session,signOut]);
  const signIn=useCallback(async(tenant:string)=>{
    if(!config)return;
    const stamp=++generation.current;
    controller.current?.abort();controller.current=null;
    setSession(null);setError(null);setBusy(true);
    try {
      const url=await beginAuthorization(config,tenant);
      if(generation.current===stamp)window.location.assign(url);
    } catch(e){if(generation.current===stamp){setBusy(false);setError(e instanceof RemoteApiError?e.code:'FAILED');}}
  },[config]);
  const value=useMemo<ContextValue>(()=>({configured:!!config,session,busy,error,signIn,signOut}),[config,session,busy,error,signIn,signOut]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
