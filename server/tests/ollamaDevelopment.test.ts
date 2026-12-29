import {describe,expect,it,vi} from 'vitest';
import {createOllamaDevelopmentProvider} from '../src/ai/ollamaDevelopment';
import {ProviderFailure} from '../src/ai/openAiResponses';
import {mapAi03ClaimResponse} from '../../src/ai/providers/openai/mapAi03ClaimResponse';
import type {AiRequest} from '../../src/ai/types/aiRequestTypes';

const model='qwen2.5:3b';
const valid={schemaVersion:'AI-02-v1',claims:[{kind:'CANONICAL',claimId:'a1',targetId:'c1'}]};
const native=(overrides:Record<string,unknown>={})=>({
  model,done:true,message:{role:'assistant',content:JSON.stringify(valid)},prompt_eval_count:125,eval_count:50,...overrides,
});
const response=(value:unknown)=>new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
const fixture=JSON.stringify({task:'CAREER_ANALYSIS',choices:[{id:'c1',kind:'CANONICAL',statement:'Synthetic validation fixture'}]});
describe('Ollama local-only development adapter',()=>{
  it.each([
    ['connection failure after dispatch', async()=>{ throw new Error('connection failed'); }],
    ['JSON parse failure', async()=>new Response('{',{status:200,headers:{'Content-Type':'application/json'}})],
    ['body-read failure', async()=>new Response(new ReadableStream({
      start(controller){controller.error(new Error('body failed'));},
    }),{status:200,headers:{'Content-Type':'application/json'}})],
  ])('marks %s as uncertain',async(_name,fetcher)=>{
    const beforeDispatch=vi.fn(async()=>{});
    const fetcherSpy=vi.fn(fetcher);
    const p=createOllamaDevelopmentProvider(model,5000,fetcherSpy as unknown as typeof fetch);
    const error=await p.select(fixture,beforeDispatch,new AbortController().signal).catch((value:unknown)=>value);
    expect(error).toBeInstanceOf(ProviderFailure);
    expect((error as ProviderFailure).uncertain).toBe(true);
    expect(beforeDispatch).toHaveBeenCalledTimes(1);
    expect(fetcherSpy).toHaveBeenCalledTimes(1);
    expect(beforeDispatch.mock.invocationCallOrder[0]).toBeLessThan(fetcherSpy.mock.invocationCallOrder[0]);
  });
  it.each([
    [400,false],
    [404,false],
    [429,true],
    [500,true],
    [503,true],
  ])('classifies HTTP %i as uncertain=%s',async(status,uncertain)=>{
    const beforeDispatch=vi.fn(async()=>{});
    const fetcher=vi.fn(async()=>new Response('{}',{status,headers:{'Content-Type':'application/json'}}));
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    const error=await p.select(fixture,beforeDispatch,new AbortController().signal).catch((value:unknown)=>value);
    expect(error).toBeInstanceOf(ProviderFailure);
    expect((error as ProviderFailure).uncertain).toBe(uncertain);
    expect(beforeDispatch).toHaveBeenCalledTimes(1);
  });
  it('marks provider timeout as uncertain after dispatch',async()=>{
    const beforeDispatch=vi.fn(async()=>{});
    const fetcher=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
      await new Promise<never>((_resolve,reject)=>{
        init?.signal?.addEventListener('abort',()=>reject(init.signal?.reason),{once:true});
      });
    });
    const p=createOllamaDevelopmentProvider(model,1000,fetcher as unknown as typeof fetch);
    const error=await p.select(fixture,beforeDispatch,new AbortController().signal).catch((value:unknown)=>value);
    expect(error).toBeInstanceOf(ProviderFailure);
    expect((error as ProviderFailure).uncertain).toBe(true);
    expect(beforeDispatch).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('marks outer-signal cancellation after dispatch as uncertain',async()=>{
    const controller=new AbortController();
    const beforeDispatch=vi.fn(async()=>{});
    const fetcher=vi.fn(async(_input:RequestInfo|URL,init?:RequestInit)=>{
      await new Promise<never>((_resolve,reject)=>{
        init?.signal?.addEventListener('abort',()=>reject(init.signal?.reason),{once:true});
      });
    });
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    const pending=p.select(fixture,beforeDispatch,controller.signal);
    await vi.waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(1));
    controller.abort();
    const error=await pending.catch((value:unknown)=>value);
    expect(error).toBeInstanceOf(ProviderFailure);
    expect((error as ProviderFailure).uncertain).toBe(true);
    expect(beforeDispatch).toHaveBeenCalledTimes(1);
  });
  it('does not dispatch oversized requests and marks them certain',async()=>{
    const beforeDispatch=vi.fn(async()=>{});
    const fetcher=vi.fn();
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    const error=await p.select('x'.repeat(17*1024),beforeDispatch,new AbortController().signal).catch((value:unknown)=>value);
    expect(error).toBeInstanceOf(ProviderFailure);
    expect((error as ProviderFailure).uncertain).toBe(false);
    expect(beforeDispatch).not.toHaveBeenCalled();
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('does not fetch when the outer signal is cancelled before dispatch',async()=>{
    const controller=new AbortController();
    controller.abort();
    const beforeDispatch=vi.fn(async()=>{});
    const fetcher=vi.fn();
    const p=createOllamaDevelopmentProvider(model,5000,fetcher as unknown as typeof fetch);
    await expect(p.select(fixture,beforeDispatch,controller.signal)).rejects.toThrow();
    expect(beforeDispatch).toHaveBeenCalledTimes(1);
    expect(fetcher).not.toHaveBeenCalled();
  });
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
  it('rejects native forged JSON fields through the unchanged AI-03 parser',async()=>{
    const p=createOllamaDevelopmentProvider(model,5000,async()=>response(native({
      message:{role:'assistant',content:JSON.stringify({schemaVersion:'AI-02-v1',
        claims:[{kind:'FINDING',claimId:'x',targetId:'c1',prose:'invented'}]})}
    })));
    const result=await p.select(fixture,async()=>{},new AbortController().signal);
    const request={claimProtocol:'AI-02-v1',responseFormat:'STRUCTURED',requestId:'test'} as unknown as AiRequest;
    expect(()=>mapAi03ClaimResponse(request,{status:200,headers:{},body:result.body},model)).toThrow('Invalid AI-03 response');
  });
});
