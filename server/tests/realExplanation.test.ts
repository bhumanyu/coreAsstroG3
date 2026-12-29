import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi, beforeAll } from 'vitest';
import { createOpenAiResponses, AI05F_MODEL, AI05F_PRICING_VERSION, estimatedCost, MAX_ESTIMATED_COST, MAX_PROVIDER_TOKEN_COUNT, MAX_INPUT_TOKENS, isProviderTokenCount } from '../src/ai/openAiResponses';
import { createRealExplanationService } from '../src/ai/realExplanationService';
import { calculateTrustedSnapshot, type SnapshotRecord } from '../src/analysis/trustedSnapshot';
import { CANONICAL_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';
import { buildClaimCatalog } from '../src/ai/claimCatalog';
import { buildProductAiContext } from '../../src/ai/context/aiContextFactory';
import * as explanationContextModule from '../../src/ai/context/buildExplanationContext';
import * as contextFactoryModule from '../../src/ai/context/aiContextFactory';
import * as selectionModule from '../../src/ai/selection/buildSelectedExplanationContext';
import { getSelectionPolicy } from '../../src/ai/selection/selectionPolicy';
import { syntheticAiContext } from './helpers/syntheticAiContext';
import * as catalogModule from '../src/ai/claimCatalog';
import type { ExplanationContext } from '../../src/ai/types/explanationContextTypes';
import { APPLICATION_CONSENT_VERSION, OLLAMA_APPLICATION_CONSENT_VERSION } from '../../src/ai/application/applicationContract';
import { createOllamaDevelopmentProvider } from '../src/ai/ollamaDevelopment';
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
  it('shares telemetry bounds but allows aggregate preflight plus generation input', async()=>{
    const max=MAX_PROVIDER_TOKEN_COUNT;
    expect(isProviderTokenCount(max)).toBe(true);
    for(const invalid of [max+1,-1,NaN,Infinity,1.5,'1']) expect(isProviderTokenCount(invalid)).toBe(false);
    expect(estimatedCost(max+MAX_INPUT_TOKENS,max)).toBe(Math.ceil(((max+MAX_INPUT_TOKENS)*300+max*900)/1000));
    expect(()=>estimatedCost(max+MAX_INPUT_TOKENS+1,0)).toThrow('Invalid provider usage');
    expect(()=>estimatedCost(0,max+1)).toThrow('Invalid provider usage');
    for(const tokens of [max+1,1.5,-1]) {
      const fetcher=vi.fn<typeof fetch>().mockResolvedValueOnce(json({input_tokens:100}))
        .mockResolvedValueOnce(json(envelope([],{usage:{input_tokens:tokens,output_tokens:0,total_tokens:tokens}})));
      await expect(createOpenAiResponses('key',1000,fetcher).select(input,async()=>{},signal())).rejects.toMatchObject({contractViolation:true});
    }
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
  let chart:SnapshotRecord, graph:ExplanationContext;
  const principal={subject:'f-user',tenantId:'f-tenant',expiresAtMs:Date.now()+300000};
  beforeAll(async()=>{
    chart=await calculateTrustedSnapshot(principal,CANONICAL_BIRTH_DETAILS,new Date('2026-12-27T00:00:00Z'),'a'.repeat(40));
    const d=chart.snapshot.data;
    graph=explanationContextModule.buildExplanationContext(buildProductAiContext(d.horoscope,{domainInterpretations:d.domainInterpretations,
      lifeAnalysis:d.lifeAnalysis,temporalState:d.temporalState}),'CAREER_ANALYSIS',{ruleVersion:d.ruleVersion,interpretationPolicyVersion:d.interpretationPolicyVersion});
  },30000);
  function canonicalGraph(statement:string):ExplanationContext {
    const canonical=graph.canonicalConclusion;
    if(canonical?.sourceModule!=='C11') throw new Error('Golden fixture must contain C11');
    return {...graph,canonicalConclusion:{...canonical,statement},findings:[
      {id:'finding:assessment:CAREER:good',kind:'ASSESSMENT',owner:'CAREER',assessmentStatus:'EVALUATED',statement:'Valid career assessment'},
      {id:'finding:assessment:CAREER:bad',kind:'ASSESSMENT',owner:'CAREER',assessmentStatus:'UNAVAILABLE',statement:'Unavailable assessment'},
    ],relationships:[],rules:[{ruleId:'missing-rule',findingIds:['finding:evidence:missing']}]};
  }
  it('counts validation and dependent omissions, enforces canonical even after projection failure',()=>{
    const base=canonicalGraph('Canonical statement');
    const catalog=buildClaimCatalog(base);
    expect(catalog.size).toBe(2);
    expect(catalog.omitted).toBe(2);
    expect(catalog.canonicalOmitted).toBe(false);
    const onlyFinding={schemaVersion:'AI-02-v1' as const,claims:[{kind:'FINDING' as const,claimId:'f',targetId:'c2'}]};
    expect(()=>catalog.translate(onlyFinding)).toThrow('Missing canonical conclusion');
    for(const candidate of [canonicalGraph(''),canonicalGraph('é'.repeat(1025)),
      {...base,task:'WEALTH_ANALYSIS' as const,findings:[{id:'finding:assessment:WEALTH:good' as const,kind:'ASSESSMENT' as const,
        owner:'WEALTH' as const,assessmentStatus:'EVALUATED' as const,statement:'Valid wealth finding'}],rules:[]}]) {
      const dropped=buildClaimCatalog(candidate);
      expect(dropped.canonicalOmitted).toBe(true);
      expect(dropped.omitted).toBe(1+candidate.findings.length+candidate.rules.length-dropped.size);
      expect(dropped.size).toBe(1);
      expect(()=>dropped.translate({...onlyFinding,claims:[{...onlyFinding.claims[0],targetId:'c1'}]})).toThrow('Missing canonical conclusion');
    }
    const without=buildClaimCatalog({...base,canonicalConclusion:null});
    expect(without.canonicalOmitted).toBe(false);
    expect(without.completeness).toBe('INSUFFICIENT');
    expect(() => without.translate({...onlyFinding,claims:[{...onlyFinding.claims[0],targetId:'c1'}]})).toThrow('Missing canonical conclusion');
    const real=buildClaimCatalog(graph);
    expect(real.omitted+real.size).toBe(Number(!!graph.canonicalConclusion)+graph.findings.length+graph.relationships.length+graph.rules.length);
  });
  it('rejects dropped canonical before provider dispatch, and marks noncanonical omissions partial',async()=>{
    const dropped=setup(), partial=setup();
    const spy=vi.spyOn(selectionModule,'buildSelectedExplanationContext');
    const ready = (explanationContext: ExplanationContext): ReturnType<typeof selectionModule.buildSelectedExplanationContext> => ({
      outcome: 'READY', explanationContext,
      selection: {
        outcome: 'COMPLETE',
        policyVersion: getSelectionPolicy('CAREER_ANALYSIS').policyVersion,
        selectedIds: [], omissions: [], diagnostics: [],
      },
      adapterDiagnostics: [],
    });
    try {
      spy.mockReturnValueOnce(ready(canonicalGraph('x'.repeat(2049))));
      expect(await dropped.service.execute(principal,dropped.input)).toEqual({ok:false,reason:'REJECTED'});
      expect(dropped.fetcher).not.toHaveBeenCalled();
      expect(dropped.governance.finish).toHaveBeenCalledExactlyOnceWith(expect.anything(),'REJECTED',undefined,undefined);
      spy.mockReturnValueOnce(ready({...canonicalGraph('Canonical statement'),rules:[]}));
      const result=await partial.service.execute(principal,partial.input);
      expect(result).toMatchObject({ok:true,result:{status:'PARTIAL'},provenance:{catalogOmitted:1}});
      expect(partial.fetcher).toHaveBeenCalledTimes(2);
      expect(partial.governance.finish).toHaveBeenCalledExactlyOnceWith(
        expect.anything(), 'SUCCEEDED', expect.any(Number), expect.anything(),
      );
      if (result.ok) expect(result.result.warnings.length).toBeGreaterThan(0);
    } finally {spy.mockRestore();}
  });
  it('rejects catalog INSUFFICIENT before provider and settles exactly once', async () => {
    const s = setup();
    const spy = vi.spyOn(selectionModule, 'buildSelectedExplanationContext');
    const malformed = canonicalGraph('Synthetic canonical');
    const graphWithMissingRequiredRule = {
      ...malformed, rules: [{ ruleId: 'R-MISSING', findingIds: ['finding:evidence:ABSENT'] }],
    } as ExplanationContext;
    spy.mockReturnValueOnce({
      outcome: 'READY', explanationContext: graphWithMissingRequiredRule,
      selection: { outcome: 'COMPLETE', policyVersion: 'synthetic', selectedIds: [],
        omissions: [], diagnostics: [] }, adapterDiagnostics: [],
    });
    try {
      const catalog = buildClaimCatalog(graphWithMissingRequiredRule);
      expect(catalog.completeness).toBe('INSUFFICIENT');
      expect(catalog.canonicalOmitted).toBe(false);
      expect(await s.service.execute(principal, s.input)).toEqual({ ok: false, reason: 'REJECTED' });
      expect(s.fetcher).not.toHaveBeenCalled();
      expect(s.governance.finish).toHaveBeenCalledExactlyOnceWith(
        expect.anything(), 'REJECTED', undefined, undefined,
      );
    } finally { spy.mockRestore(); }
  });
  function setup(mode:'valid'|'invented'|'unknown'|'http'='valid') {
    const requestId=randomUUID(), input={requestId,analysisId:chart.snapshot.metadata.analysisId,revisionId:chart.snapshot.metadata.revisionId,snapshotHash:chart.hash,task:'CAREER_ANALYSIS',consentVersion:APPLICATION_CONSENT_VERSION};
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
  it('settles reserved lease once on real INSUFFICIENT synthetic producer context, with no catalog or provider', async () => {
    const s = setup();
    const provider = createOpenAiResponses('test', 10000, s.fetcher);
    const providerSelect = vi.spyOn(provider, 'select');
    const service = createRealExplanationService(s.trusted, s.governance, provider);
    const producer = vi.spyOn(contextFactoryModule, 'buildProductAiContext').mockReturnValue(syntheticAiContext());
    const catalog = vi.spyOn(catalogModule, 'buildClaimCatalog');
    try {
      expect(await service.execute(principal, s.input)).toEqual({ ok: false, reason: 'REJECTED' });
      expect(providerSelect).not.toHaveBeenCalled();
      expect(s.fetcher).not.toHaveBeenCalled();
      expect(catalog).not.toHaveBeenCalled();
      expect(s.governance.finish).toHaveBeenCalledTimes(1);
      expect(s.governance.finish).toHaveBeenCalledWith(
        expect.anything(), 'REJECTED', undefined, undefined,
      );
    } finally {
      producer.mockRestore();
      catalog.mockRestore();
      providerSelect.mockRestore();
    }
  });
  // Privacy scope: ONLY explanation_selection_completed. The separate
  // ollama_catalog_ready observability event retains its own requestId contract.
  const selectionCodes = new Set([
    'DUPLICATE_CANDIDATE_ID', 'CANONICAL_NOT_DEFINED_FOR_TASK',
    'MISSING_REQUIRED_CANONICAL', 'MULTIPLE_CANONICAL_CANDIDATES',
    'SELECTED_PERIOD_REFERENCE_MISMATCH', 'BYTE_BUDGET_NOT_MEASURED',
    'EVALUATION_BUDGET_EXTENDED', 'EVALUATION_BUDGET_EXCEEDED',
    'SELF_DEPENDENCY', 'CYCLIC_DEPENDENCY', 'CAPACITY_EXCEEDED',
    'DEPENDENCY_UNSATISFIED', 'UNKNOWN_DEPENDENCY',
  ]);
  const adapterCodes = new Set([
    ...selectionCodes, 'DUPLICATE_EVIDENCE_CONFLICT', 'OWNER_MISSING',
    'OWNER_AMBIGUOUS', 'TASK_SCOPE_MISMATCH',
    'SELECTED_PERIOD_REFERENCE_ABSENT', 'SELECTED_PERIOD_REFERENCE_MULTIPLE',
    'SELECTED_PERIOD_REFERENCE_RULE_KIND',
    'SELECTED_PERIOD_REFERENCE_CLASSIFICATION_UNRESOLVED',
  ]);
  const omissionReasons = new Set([
    'INELIGIBLE', 'IRRELEVANT', 'DEPENDENCY_UNSATISFIED',
    'CYCLIC_DEPENDENCY', 'CAPACITY', 'DUPLICATE_CONFLICT',
    'UNKNOWN_DEPENDENCY',
  ]);
  async function assertSelectionTelemetryPrivacy(
    provider: 'openai' | 'ollama',
    s: ReturnType<typeof setup> | ReturnType<typeof ollamaSetup>,
  ) {
    const output: string[] = [];
    const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(chunk => {
      output.push(String(chunk));
      return true;
    });
    try {
      const result = await s.service.execute(principal, s.input);
      expect(result.ok).toBe(true);
    } finally {
      stdout.mockRestore();
    }
    const events = output.flatMap(line => line.split('\\n'))
      .filter(line => line.includes('explanation_selection_completed'))
      .map(line => JSON.parse(line) as Record<string, unknown>);
    expect(events, provider).toHaveLength(1);
    for (const event of events) {
      expect(Object.keys(event).sort()).toEqual([
        'adapterDiagnosticCodes', 'event', 'omissionReasons', 'outcome',
        'selectionDiagnosticCodes',
      ].sort());
      expect(event.event).toBe('explanation_selection_completed');
      expect(['COMPLETE', 'PARTIAL', 'INSUFFICIENT']).toContain(event.outcome);
      for (const [field, allowed] of [
        ['selectionDiagnosticCodes', selectionCodes],
        ['adapterDiagnosticCodes', adapterCodes],
      ] as const) {
        expect(Array.isArray(event[field])).toBe(true);
        for (const code of event[field] as unknown[]) {
          expect(typeof code).toBe('string');
          expect(allowed.has(code as string)).toBe(true);
        }
      }
      const counts = event.omissionReasons;
      expect(counts && typeof counts === 'object' && !Array.isArray(counts)).toBe(true);
      for (const [reason, count] of Object.entries(counts as Record<string, unknown>)) {
        expect(omissionReasons.has(reason)).toBe(true);
        expect(Number.isSafeInteger(count)).toBe(true);
        expect(count as number).toBeGreaterThanOrEqual(0);
      }
      const serialized = JSON.stringify(event);
      for (const marker of [
        s.input.requestId, chart.hash, CANONICAL_BIRTH_DETAILS.dateTimeStr,
        'untrusted-claim-id', 'Synthetic career canonical',
      ]) expect(serialized).not.toContain(marker);
    }
  }
  it('allowlists every selection telemetry value on OpenAI', async () => {
    await assertSelectionTelemetryPrivacy('openai', setup());
  });
  it('allowlists every selection telemetry value on Ollama', async () => {
    await assertSelectionTelemetryPrivacy('ollama', ollamaSetup());
  });

  it('renders validated engine statements, binds immutable revision, and settles measured usage',async()=>{
    const s=setup();
    const result=await s.service.execute(principal,{...s.input,consentVersion:APPLICATION_CONSENT_VERSION});
    expect(s.governance.reserve).toHaveBeenCalledExactlyOnceWith(principal,{
      kind:'EXPLANATION',analysisId:s.input.analysisId,revisionId:s.input.revisionId,
      snapshotHash:s.input.snapshotHash,task:s.input.task,consentVersion:'AI-05G-v1',providerTarget:'openai'
    },s.input.requestId,undefined);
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
  function ollamaSetup(httpStatus?:number) {
    const requestId=randomUUID(), input={requestId,analysisId:chart.snapshot.metadata.analysisId,revisionId:chart.snapshot.metadata.revisionId,
      snapshotHash:chart.hash,task:'CAREER_ANALYSIS',consentVersion:OLLAMA_APPLICATION_CONSENT_VERSION};
    const trusted={loadAuthorized:vi.fn(async()=>chart),recheckAuthorization:vi.fn(async()=>true)};
    const governance={reserve:vi.fn<GovernanceService['reserve']>().mockResolvedValue({ok:true,lease:{leaseId:randomUUID(),requestId,expiresAtMs:Date.now()+60000,reservedCostMicrousd:50000}}),
      isActive:vi.fn<GovernanceService['isActive']>().mockResolvedValue(true),finish:vi.fn<GovernanceService['finish']>().mockImplementation(async(_l,outcome)=>({outcome,newlySettled:true}))};
    const fetcher=vi.fn<typeof fetch>().mockImplementation(async(url,init)=>{
      expect(String(url)).toBe('http://127.0.0.1:11434/api/chat');
      const body=JSON.parse(String(init?.body));
      const choices=JSON.parse(body.messages[1].content).choices as {id:string;kind:string}[];
      const canonical=choices.find(c=>c.kind==='CANONICAL')??choices[0];
      if(httpStatus!==undefined) return new Response('error',{status:httpStatus,headers:{'Content-Type':'application/json'}});
      return json({model:'qwen2.5:3b',done:true,message:{role:'assistant',
        content:JSON.stringify({schemaVersion:'AI-02-v1',claims:[{kind:canonical.kind,claimId:'untrusted-claim-id',targetId:canonical.id}]})},
        prompt_eval_count:100,eval_count:20});
    });
    return {input,trusted,governance,fetcher,
      service:createRealExplanationService(trusted,governance,createOllamaDevelopmentProvider('qwen2.5:3b',5000,fetcher))};
  }
  it('rejects an unknown consent version before reserving or calling the provider',async()=>{
    const s=setup();
    expect(await s.service.execute(principal,{...s.input,consentVersion:'AI-05G-unknown'})).toEqual({ok:false,reason:'INVALID_REQUEST'});
    expect(s.governance.reserve).not.toHaveBeenCalled();
    expect(s.fetcher).not.toHaveBeenCalled();
  });
  it('rejects Ollama consent on the OpenAI provider before reserving or calling out',async()=>{
    const s=setup();
    expect(await s.service.execute(principal,{...s.input,consentVersion:OLLAMA_APPLICATION_CONSENT_VERSION})).toEqual({ok:false,reason:'INVALID_REQUEST'});
    expect(s.governance.reserve).not.toHaveBeenCalled();
    expect(s.fetcher).not.toHaveBeenCalled();
  });
  it('rejects OpenAI consent on the real Ollama provider before reserving',async()=>{
    const s=ollamaSetup();
    expect(await s.service.execute(principal,{...s.input,consentVersion:APPLICATION_CONSENT_VERSION})).toEqual({ok:false,reason:'INVALID_REQUEST'});
    expect(s.governance.reserve).not.toHaveBeenCalled();
    expect(s.fetcher).not.toHaveBeenCalled();
  });
  it('runs the Ollama path with Ollama consent, loopback-only fetch and no OpenAI fallback',async()=>{
    const s=ollamaSetup();
    const result=await s.service.execute(principal,s.input);
    expect(s.governance.reserve).toHaveBeenCalledExactlyOnceWith(principal,expect.objectContaining({
      kind:'EXPLANATION',consentVersion:'AI-05G-OLLAMA-v1',providerTarget:'ollama-dev'}),s.input.requestId,undefined);
    expect(s.fetcher).toHaveBeenCalledTimes(1);
    expect(String(s.fetcher.mock.calls[0][0])).toBe('http://127.0.0.1:11434/api/chat');
    expect(result.ok).toBe(true);
    if(result.ok) expect(result.result.providerId).toBe('ollama-dev');
    expect(s.governance.finish).toHaveBeenCalledWith(expect.anything(),'SUCCEEDED',0,expect.anything());
  });
  it.each([
    [503,true],
    [400,false],
  ])('settles Ollama HTTP %i with holdUntilExpiry=%s',async(status,holdUntilExpiry)=>{
    const s=ollamaSetup(status);
    expect(await s.service.execute(principal,s.input)).toEqual({ok:false,reason:'FAILED'});
    expect(s.governance.finish).toHaveBeenCalledWith(expect.anything(),'FAILED',undefined,
      expect.objectContaining({holdUntilExpiry}));
  });
  it('does not label a cost-only overrun as a provider contract violation',async()=>{
    const s=setup();
    const provider=createOpenAiResponses('test',10000,s.fetcher);
    const select=vi.spyOn(provider,'select');
    // Simulate a future pricing change/adapter mismatch without a telemetry violation.
    const cost=50001;
    select.mockResolvedValueOnce({body:envelope([]),usage:{model:AI05F_MODEL,pricingVersion:AI05F_PRICING_VERSION,
      countTokens:100,inputTokens:100,outputTokens:20},cost,contractViolation:false});
    s.governance.finish.mockResolvedValueOnce({outcome:'COST_OVERRUN',newlySettled:true});
    const service=createRealExplanationService(s.trusted,s.governance,provider);
    expect(await service.execute(principal,s.input)).toEqual({ok:false,reason:'HALTED'});
    expect(s.governance.finish).toHaveBeenCalledExactlyOnceWith(expect.anything(),'FAILED',cost,
      expect.objectContaining({contractViolation:false,holdUntilExpiry:false}));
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
