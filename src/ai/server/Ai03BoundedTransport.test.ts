import { describe, it, expect, vi } from 'vitest';
import { Ai03BoundedTransport, AI03_ENDPOINT, AI03_MAX_RESPONSE_BYTES } from './Ai03BoundedTransport';
const request = {url:AI03_ENDPOINT,method:'POST' as const,headers:{authorization:'Bearer TEST_SECRET'},body:{store:false}};
describe('AI-03 bounded transport',()=>{
  it('rejects non-allowlisted endpoints before network',async()=>{
    const fetcher=vi.fn();
    const t=new Ai03BoundedTransport(fetcher as unknown as typeof fetch);
    await expect(t.send({...request,url:AI03_ENDPOINT+'?x=1'},1000)).rejects.toMatchObject({code:'INVALID_ENDPOINT'});
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects redirects and never follows them',async()=>{
    const fetcher=vi.fn(async()=>new Response(null,{status:302,headers:{location:'https://other.invalid'}}));
    await expect(new Ai03BoundedTransport(fetcher as unknown as typeof fetch).send(request,1000)).rejects.toMatchObject({code:'INVALID_ENDPOINT'});
    expect(fetcher).toHaveBeenCalledWith(AI03_ENDPOINT,expect.objectContaining({redirect:'error'}));
  });
  it('counts streaming bytes rather than trusting content-length',async()=>{
    const body=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(AI03_MAX_RESPONSE_BYTES));c.enqueue(new Uint8Array(1));c.close();}});
    const fetcher=vi.fn(async()=>new Response(body,{headers:{'content-type':'application/json'}}));
    await expect(new Ai03BoundedTransport(fetcher as unknown as typeof fetch).send(request,1000)).rejects.toMatchObject({code:'INVALID_RESPONSE'});
  });
  it('distinguishes mid-stream network failure from malformed JSON',async()=>{
    const encoder = new TextEncoder();
    let reads = 0;
    const body = new ReadableStream<Uint8Array>({ pull(c) { if (reads++ === 0) c.enqueue(encoder.encode('{')); else c.error(new Error('PRIVATE_STREAM_ERROR')); } });
    const broken = vi.fn(async()=>new Response(body,{headers:{'content-type':'application/json'}}));
    await expect(new Ai03BoundedTransport(broken as unknown as typeof fetch).send(request,1000)).rejects.toMatchObject({code:'NETWORK_ERROR',message:'AI-03 transport failed.'});
    const malformed = vi.fn(async()=>new Response('{',{headers:{'content-type':'application/json'}}));
    await expect(new Ai03BoundedTransport(malformed as unknown as typeof fetch).send(request,1000)).rejects.toMatchObject({code:'INVALID_RESPONSE',message:'AI-03 transport failed.'});
  });
  it('does not expose provider error bodies',async()=>{
    for(const status of [429,500,503]){
      const fetcher=vi.fn(async()=>new Response('PRIVATE_ERROR_BODY',{status}));
      await expect(new Ai03BoundedTransport(fetcher as unknown as typeof fetch).send(request,1000)).rejects.toMatchObject({code:'HTTP_ERROR',statusCode:status,message:'AI-03 transport failed.'});
    }
  });
  it('aborts a stalled request and honors external cancellation',async()=>{
    const fetcher=vi.fn(()=>new Promise<Response>(()=>{}));
    const t=new Ai03BoundedTransport(fetcher as unknown as typeof fetch);
    await expect(t.send(request,5)).rejects.toMatchObject({code:'TIMEOUT'});
    const c=new AbortController();const pending=t.send(request,1000,c.signal);c.abort();
    await expect(pending).rejects.toMatchObject({code:'TIMEOUT'});
  });
});
