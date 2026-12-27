import { describe,it,expect,vi } from 'vitest';
import { executeAi03Explanation, type Ai03StoredAnalysis, type Ai03ExecutionDependencies } from './ai03Execution';
import { createAi03ServerComposition } from './createAi03ServerComposition';
import { handleAi03Http, AI03_INBOUND_BODY_TIMEOUT_MS } from './ai03HttpHandler';
import type { Ai03Task } from '../types/ai03Task';
import type { AiRouter } from '../routing/AiRouter';
vi.mock('../product/aiExplanationService',()=>({runAi03ExplanationFromServer:vi.fn()}));
import { runAi03ExplanationFromServer } from '../product/aiExplanationService';
const principal={subject:'user'};
function setup(){
  const analysis={ruleVersion:'recorded-rules',interpretationPolicyVersion:'recorded-policy'} as Ai03StoredAnalysis;
  const loadAuthorized=vi.fn(async()=>analysis as Ai03StoredAnalysis|null);
  const reserve=vi.fn(async()=> 'reservation' as string|null);
  const release=vi.fn(async()=>{});
  const deps:Ai03ExecutionDependencies={analysisLoader:{loadAuthorized},quota:{reserve,release},composition:{aiRouter:{} as AiRouter,preferredProviderId:'openai',timeoutMs:1000}};
  return {deps,analysis,loadAuthorized,reserve,release};
}
describe('AI-03 trusted execution',()=>{
  it('rejects unauthenticated and disallowed tasks before loading',async()=>{
    const {deps,loadAuthorized}=setup();
    expect(await executeAi03Explanation(null,'a','CAREER_ANALYSIS',deps)).toEqual({ok:false,reason:'UNAUTHENTICATED'});
    expect(await executeAi03Explanation(principal,'a','GENERAL_QUERY' as Ai03Task,deps)).toEqual({ok:false,reason:'INVALID_REQUEST'});
    expect(loadAuthorized).not.toHaveBeenCalled();
  });
  it('rejects unauthorized, missing metadata and quota exhausted',async()=>{
    const {deps,analysis,loadAuthorized,reserve}=setup();
    loadAuthorized.mockResolvedValueOnce(null);
    expect(await executeAi03Explanation(principal,'a','CAREER_ANALYSIS',deps)).toEqual({ok:false,reason:'NOT_FOUND'});
    loadAuthorized.mockResolvedValueOnce({...analysis,ruleVersion:''});
    expect(await executeAi03Explanation(principal,'a','CAREER_ANALYSIS',deps)).toEqual({ok:false,reason:'VERSION_PROVENANCE_REQUIRED'});
    reserve.mockResolvedValueOnce(null);
    expect(await executeAi03Explanation(principal,'a','CAREER_ANALYSIS',deps)).toEqual({ok:false,reason:'QUOTA_EXCEEDED'});
  });
  it('charges rejected attempts and releases concurrency',async()=>{
    const {deps,reserve,release}=setup();
    vi.mocked(runAi03ExplanationFromServer).mockResolvedValueOnce({kind:'ERROR'} as Awaited<ReturnType<typeof runAi03ExplanationFromServer>>);
    await executeAi03Explanation(principal,'a','CAREER_ANALYSIS',deps);
    expect(reserve).toHaveBeenCalledOnce();expect(release).toHaveBeenCalledWith('reservation');
    expect(runAi03ExplanationFromServer).toHaveBeenLastCalledWith(expect.objectContaining({
      routingMode:'REMOTE_ONLY',
      requestedMode:'ENFORCE',
      analysisProvenance:{ruleVersion:'recorded-rules',interpretationPolicyVersion:'recorded-policy'}
    }));
  });
  it('requires explicit server configuration',()=>{
    expect(()=>createAi03ServerComposition({})).toThrow();
    expect(()=>createAi03ServerComposition({COREASTRO_REMOTE_AI_ENABLED:'true',OPENAI_API_KEY:'fake',OPENAI_MODEL:'not-allowed',OPENAI_TIMEOUT_MS:'1000'})).toThrow();
  });
  it('terminates a stalled inbound body before authorization loading or quota reservation',async()=>{
    vi.useFakeTimers();
    try {
      const {deps,loadAuthorized,reserve}=setup();
      const cancel=vi.fn();
      const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new TextEncoder().encode('{'));},cancel});
      const init: RequestInit & {duplex:'half'}={method:'POST',headers:{origin:'https://host.test','content-type':'application/json'},body:stream,duplex:'half'};
      const request=new Request('https://host.test/v1/ai/explanations',init);
      const pending=handleAi03Http(request,{...deps,auth:{authenticate:async()=>principal},allowedOrigins:['https://host.test']});
      await vi.advanceTimersByTimeAsync(AI03_INBOUND_BODY_TIMEOUT_MS);
      const response=await pending;
      expect(response.status).toBe(408);
      expect(cancel).toHaveBeenCalled();
      expect(loadAuthorized).not.toHaveBeenCalled();
      expect(reserve).not.toHaveBeenCalled();
    } finally { vi.useRealTimers(); }
  });
  it('never returns HTTP 200 for rejected execution',async()=>{
    const {deps}=setup();
    vi.mocked(runAi03ExplanationFromServer).mockResolvedValueOnce({kind:'ERROR'} as Awaited<ReturnType<typeof runAi03ExplanationFromServer>>);
    const r=await handleAi03Http(new Request('https://host.test/v1/ai/explanations',{method:'POST',headers:{origin:'https://host.test','content-type':'application/json'},body:JSON.stringify({analysisId:'a',task:'CAREER_ANALYSIS'})}),{...deps,auth:{authenticate:async()=>principal},allowedOrigins:['https://host.test']});
    expect(r.status).toBe(502);
  });
});
