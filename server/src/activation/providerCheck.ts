import {parseServerConfig} from '../config/serverConfig';
import {parseAuthConfig} from '../auth/authConfig';
import {resolveReleaseConfig} from '../production/releaseConfig';
import {AI05F_MODEL,AI05F_PRICING_VERSION,MAX_INPUT_TOKENS,MAX_ESTIMATED_COST,isProviderTokenCount,selectionPayload} from '../ai/openAiResponses';
import {readBoundedJson,record} from '../../../src/ai/application/remoteClient';

export class CheckFailure extends Error {
  constructor(readonly stage:'model'|'count',readonly status?:number){super('Provider check failed');}
}
export async function providerCheck(env:NodeJS.ProcessEnv,mode:string,fetcher:typeof fetch=fetch){
  if(!['offline','network'].includes(mode)||env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw new Error('Configuration');
  // Validate the intended enabled configuration without activating the HTTP server.
  const cfg=parseServerConfig({...env,COREASTRO_REMOTE_AI_ENABLED:'true'});
  if(!cfg.COREASTRO_APPLICATION_AI_ENABLED||!parseAuthConfig(env)||!cfg.OPENAI_API_KEY||
    cfg.OPENAI_TIMEOUT_MS>=cfg.REQUEST_DEADLINE_MS)throw new Error('Configuration');
  const {policy}=resolveReleaseConfig(cfg,env);
  const summary={model:AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,build:cfg.COREASTRO_BUILD_REVISION,
    reservationMicrousd:policy.explanationCostMicrousd,maxEstimatedMicrousd:MAX_ESTIMATED_COST};
  if(mode==='offline')return {...summary,network:false};
  const request=async(stage:'model'|'count')=>{
    const signal=AbortSignal.timeout(cfg.OPENAI_TIMEOUT_MS);
    try{
      const count=stage==='count';
      const url=count?'https://api.openai.com/v1/responses/input_tokens':'https://api.openai.com/v1/models/'+AI05F_MODEL;
      const input=JSON.stringify({task:'CAREER_ANALYSIS',choices:[{id:'c1',kind:'CANONICAL',statement:'Synthetic validation fixture'}]});
      const r=await fetcher(url,{method:count?'POST':'GET',headers:{Authorization:'Bearer '+cfg.OPENAI_API_KEY,
        'Content-Type':'application/json',Accept:'application/json'},signal,redirect:'error',credentials:'omit',cache:'no-store',
        ...(count?{body:JSON.stringify(selectionPayload(input))}:{})});
      if(!r.ok){void r.body?.cancel().catch(()=>undefined);throw new CheckFailure(stage,r.status);}
      return await readBoundedJson(r,65536,signal);
    }catch(e){if(e instanceof CheckFailure)throw e;throw new CheckFailure(stage);}
  };
  const model=await request('model');
  if(!record(model)||model.id!==AI05F_MODEL||model.object!=='model')throw new CheckFailure('model');
  const count=await request('count');
  if(!record(count)||!isProviderTokenCount(count.input_tokens)||count.input_tokens<1||count.input_tokens>MAX_INPUT_TOKENS)
    throw new CheckFailure('count');
  return {...summary,network:true,syntheticInputTokens:count.input_tokens};
}
