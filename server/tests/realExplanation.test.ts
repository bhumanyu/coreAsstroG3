import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi, beforeAll } from 'vitest';
import { createOpenAiResponses, AI05F_MODEL, AI05F_PRICING_VERSION, estimatedCost, MAX_ESTIMATED_COST } from '../src/ai/openAiResponses';
import { createRealExplanationService } from '../src/ai/realExplanationService';
import { calculateTrustedSnapshot, type SnapshotRecord } from '../src/analysis/trustedSnapshot';
import { CANONICAL_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';
import type { GovernanceService } from '../src/governance/governanceService';

const json=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'content-type':'application/json'}});
const usage={input_tokens:100,output_tokens:20,total_tokens:120};
const envelope=(claims:unknown,overrides:Record<string,unknown>={})=>({
  id:'resp_fake',model:AI05F_MODEL,service_tier:'default',status:'completed',error:null,incomplete_details:null,
  usage,output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text:JSON.stringify({schemaVersion:'AI-02-v1',claims})}]}],...overrides
});
const input='{"task":"CAREER_ANALYSIS","choices":[]}';
const signal=()=>new AbortController().signal;

describe('AI-05F Responses transport (no network)',()=>{
  it('counts before generation, uses matching schema, disables storage and computes integer cost',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:100})).mockResolvedValueOnce(json(envelope([])));
    const check=vi.fn(async()=>{});
    const result=await createOpenAiResponses('test-key',1000,fetcher).select(input,check,signal());
    expect(check).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls.map(c=>c[0])).toEqual(['https://api.openai.com/v1/responses/input_tokens','https://api.openai.com/v1/responses']);
    const first=JSON.parse(String(fetcher.mock.calls[0][1]?.body)), second=JSON.parse(String(fetcher.mock.calls[1][1]?.body));
    expect(second).toMatchObject({...first,store:false,stream:false,background:false,tools:[],max_output_tokens:2048,service_tier:'default'});
    expect(fetcher.mock.calls[1][1]).toMatchObject({redirect:'error',credentials:'omit',cache:'no-store'});
    expect(result.cost).toBe(estimatedCost(200,20));
    expect(result.usage).toEqual({model:AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,countTokens:100,inputTokens:100,outputTokens:20});
    expect(MAX_ESTIMATED_COST).toBeLessThan(50000);
  });
  it('never generates after excess input count or revocation',async()=>{
    const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:24001}));
    await expect(createOpenAiResponses('key',1000,fetcher).select(input,async()=>{},signal())).rejects.toMatchObject({contractViolation:true});
    expect(fetcher).toHaveBeenCalledTimes(1);
    fetcher.mockReset().mockResolvedValueOnce(json({input_tokens:100}));
    const check=vi.fn<()=>Promise<void>>().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('revoked'));
    await expect(createOpenAiResponses('key',1000,fetcher).select(input,check,signal())).rejects.toThrow('revoked');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it('fails closed on model drift, malformed telemetry, HTTP error, and output overrun',async()=>{
    for(const body of [envelope([],{model:'wrong'}),envelope([],{usage:{input_tokens:100,output_tokens:20,total_tokens:1}})]) {
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:100})).mockResolvedValueOnce(json(body));
      await expect(createOpenAiResponses('key',1000,fetcher).select(input,async()=>{},signal())).rejects.toMatchObject({contractViolation:true,uncertain:true});
    }
    const http=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:100})).mockResolvedValueOnce(new Response('error',{status:429}));
    await expect(createOpenAiResponses('key',1000,http).select(input,async()=>{},signal())).rejects.toMatchObject({uncertain:true});
    const overrun=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:100})).mockResolvedValueOnce(json(envelope([],{usage:{input_tokens:101,output_tokens:20,total_tokens:121}})));
    expect((await createOpenAiResponses('key',1000,overrun).select(input,async()=>{},signal())).contractViolation).toBe(true);
  });
});

describe('AI-05F trusted chart -> real adapter -> AI-02 renderer (mock OpenAI)',()=>{
  let chart:SnapshotRecord;
  const principal={subject:'f-user',tenantId:'f-tenant',expiresAtMs:Date.now()+300000};
  beforeAll(async()=>{chart=await calculateTrustedSnapshot(principal,CANONICAL_BIRTH_DETAILS,new Date('2026-12-27T00:00:00Z'),'a'.repeat(40));},30000);
  function setup(mode:'valid'|'invented'|'unknown'|'http'='valid') {
    const requestId=randomUUID(), input={requestId,analysisId:chart.snapshot.metadata.analysisId,revisionId:chart.snapshot.metadata.revisionId,snapshotHash:chart.hash,task:'CAREER_ANALYSIS'};
    const trusted={loadAuthorized:vi.fn(async()=>chart),recheckAuthorization:vi.fn(async()=>true)};
    const governance={reserve:vi.fn<GovernanceService['reserve']>().mockResolvedValue({ok:true,lease:{leaseId:randomUUID(),requestId,expiresAtMs:Date.now()+60000,reservedCostMicrousd:50000}}),
      isActive:vi.fn<GovernanceService['isActive']>().mockResolvedValue(true),finish:vi.fn<GovernanceService['finish']>().mockImplementation(async(_l,outcome)=>({outcome,newlySettled:true}))};
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async(url,init)=>{
      const body=JSON.parse(String(init?.body));
      expect(body.input).not.toContain(principal.subject);
      expect(body.input).not.toContain(chart.hash);
      expect(body.input).not.toContain(CANONICAL_BIRTH_DETAILS.dateTimeStr);
      if(String(url).endsWith('/input_tokens')) return json({input_tokens:100});
      if(mode==='http') return new Response('',{status:502});
      const choices=JSON.parse(body.input).choices as {id:string;kind:string}[];
      const canonical=choices.find(c=>c.kind==='CANONICAL')??choices[0];
      return json(envelope([{kind:canonical.kind,claimId:'untrusted-claim-id',targetId:mode==='invented'?'invented':canonical.id}],
        mode==='unknown'?{model:'unexpected'}:{}));
    });
    return {input,trusted,governance,fetcher,service:createRealExplanationService(trusted,governance,createOpenAiResponses('test',10000,fetcher))};
  }
  it('renders validated engine statements, binds immutable revision, and settles measured usage',async()=>{
    const s=setup();
    const result=await s.service.execute(principal,s.input);
    expect(result.ok).toBe(true);
    if(!result.ok) return;
    expect(result.result).toMatchObject({providerKind:'REMOTE_LLM',model:AI05F_MODEL,fallbackUsed:false,claimValidation:{outcome:'PASS',rejectedCount:0}});
    expect(result.provenance.snapshotHash).toBe(chart.hash);
    expect(result.result.conclusion).not.toContain('untrusted-claim-id');
    expect(s.governance.finish).toHaveBeenCalledWith(expect.anything(),'SUCCEEDED',estimatedCost(200,20),expect.objectContaining({usage:expect.objectContaining({inputTokens:100})}));
  });
  it('denies before provider on wrong hash, admission denial, or invalid request',async()=>{
    const s=setup();
    expect(await s.service.execute(principal,{...s.input,snapshotHash:'b'.repeat(64)})).toEqual({ok:false,reason:'UNAVAILABLE'});
    s.governance.reserve.mockResolvedValueOnce({ok:false,reason:'LIMIT'});
    expect(await s.service.execute(principal,s.input)).toEqual({ok:false,reason:'LIMIT'});
    expect(await s.service.execute(principal,{...s.input,question:'override'})).toEqual({ok:false,reason:'INVALID_REQUEST'});
    expect(s.fetcher).not.toHaveBeenCalled();
  });
  it('rejects invented claims, retains ambiguous leases, and never publishes after settlement failure',async()=>{
    const bad=setup('invented');
    expect(await bad.service.execute(principal,bad.input)).toEqual({ok:false,reason:'REJECTED'});
    expect(bad.governance.finish).toHaveBeenCalledWith(expect.anything(),'REJECTED',expect.any(Number),expect.anything());
    const http=setup('http');
    expect(await http.service.execute(principal,http.input)).toEqual({ok:false,reason:'FAILED'});
    expect(http.governance.finish).toHaveBeenCalledWith(expect.anything(),'FAILED',undefined,expect.objectContaining({holdUntilExpiry:true}));
    const wrong=setup('unknown');
    await wrong.service.execute(principal,wrong.input);
    expect(wrong.governance.finish).toHaveBeenCalledWith(expect.anything(),'FAILED',undefined,expect.objectContaining({contractViolation:true}));
    const fail=setup();
    fail.governance.finish.mockRejectedValueOnce(new Error('database failed'));
    expect(await fail.service.execute(principal,fail.input)).toEqual({ok:false,reason:'FAILED'});
  });
});
