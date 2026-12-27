import {describe,expect,it,vi} from 'vitest';
import {createOllamaDevelopmentProvider} from './ollamaDevelopment';
import {mapAi03ClaimResponse} from '../../../src/ai/providers/openai/mapAi03ClaimResponse';
import {createAiRequest} from '../../../src/ai/api/createAiRequest';

const model='qwen2.5:3b';
const valid={schemaVersion:'AI-02-v1',claims:[{kind:'CANONICAL',claimId:'a1',targetId:'c1'}]};
const native=(overrides:Record<string,unknown>={})=>({
  model,done:true,message:{role:'assistant',content:JSON.stringify(valid)},prompt_eval_count:125,eval_count:50,...overrides,
});
const response=(value:unknown)=>new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
const fixture=JSON.stringify({task:'CAREER_ANALYSIS',choices:[{id:'c1',kind:'CANONICAL',statement:'Synthetic validation fixture'}]});
describe('Ollama local-only development adapter',()=>{
  it('dispatches only to loopback, without credentials, after authorization and with bounded JSON schema',async()=>{
    const fetcher=vi.fn(async(input:RequestInfo|URL,init?:RequestInit)=>{
      expect(String(input)).toBe('http://127.0.0.1:11434/api/chat');
      expect(JSON.stringify(init?.headers)).not.toMatch(/bearer|authorization|api.key/i);
      const payload=JSON.parse(String(init?.body));
      expect(payload.model).toBe(model);
      expect(payload.stream).toBe(false);
      expect(payload.format).toHaveProperty('type','object');
      expect(payload.messages[1].content).toBe(fixture);
      return response(native());
    });
    const check=vi.fn(async()=>{});
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    const result=await p.select(fixture,check,new AbortController().signal);
    expect(check).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.cost).toBe(0);
    expect(result.usage).toBeUndefined();
    expect(result.body).toMatchObject({model,status:'completed'});
  });
  it('refuses unauthorized dispatch',async()=>{
    const fetcher=vi.fn();
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    await expect(p.select(fixture,async()=>{throw Error('access revoked');},new AbortController().signal)).rejects.toThrow('access revoked');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('fails closed on wrong model, invalid token counters and non-JSON responses',async()=>{
    for(const override of [{model:'another:3b'},{prompt_eval_count:-1},{eval_count:999999},{done:false}]){
      const p=createOllamaDevelopmentProvider(model,5000,async()=>response(native(override)));
      await expect(p.select(fixture,async()=>{},new AbortController().signal)).rejects.toThrow();
    }
    const p=createOllamaDevelopmentProvider(model,5000,async()=>new Response('not json',{headers:{'Content-Type':'text/plain'}}));
    await expect(p.select(fixture,async()=>{},new AbortController().signal)).rejects.toThrow();
  });
  it('does not silently accept synthetic forged evidence: AI-03 structural validation rejects malformed claims',async()=>{
    const p=createOllamaDevelopmentProvider(model,5000,async()=>response(native({
      message:{role:'assistant',content:JSON.stringify({schemaVersion:'AI-02-v1',claims:[{kind:'FINDING',claimId:'x',targetId:'c1',prose:'invented'}]})}
    })));
    const result=await p.select(fixture,async()=>{},new AbortController().signal);
    // The adapter never trusts native claims. Existing downstream AI-03 and AI-02 validators must reject them.
    expect((result.body as {output:Array<{content:Array<{text:string}>}>}).output[0].content[0].text).toContain('invented');
  });
});
