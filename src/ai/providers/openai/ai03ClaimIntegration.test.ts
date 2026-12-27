import { describe, it, expect } from 'vitest';
import { OpenAiRequestMapper } from './OpenAiRequestMapper';
import { OpenAiResponseMapper } from './OpenAiResponseMapper';
import { buildAi03Input } from './ai03Prompt';
import type { AiRequest } from '../../types/aiRequestTypes';
import type { ExplanationContext } from '../../types/explanationContextTypes';
import type { RemoteAiProviderConfig } from '../remote/remoteAiTypes';
const context: ExplanationContext = {
  schemaVersion: 'AI-01-v1', task: 'CAREER_ANALYSIS', ruleVersion: 'TEST_RULES', interpretationPolicyVersion: 'TEST_POLICY', canonicalConclusion: null,
  findings: [{ id: 'finding:evidence:a', kind: 'EVIDENCE', owner: 'CAREER', evidence: { id: 'a', source: 'CAREER', effect: 'SUPPORT', strength: 'STRONG', statement: 'Engine statement' } }],
  relationships: [], rules: [], diagnostics: [],
  constraints: { authoritative: true, allowProviderAddedFindings: false, allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false }
};
const request = { requestId: 'r', schemaVersion: '1.1.0', task: 'CAREER_ANALYSIS', responseFormat: 'STRUCTURED', claimProtocol: 'AI-02-v1', explanationContext: context, instructions: ['PRIVATE_INSTRUCTIONS'], context: { userQuestion: 'PRIVATE_QUESTION', horoscope: 'PRIVATE_HOROSCOPE', birthDetails: 'PRIVATE_BIRTH', secret: 'PRIVATE_SECRET' } } as unknown as AiRequest;
const config: RemoteAiProviderConfig = { identity: { id: 'openai', name: 'OpenAI', kind: 'REMOTE_LLM' }, capabilities: ['CAREER','STRUCTURED_OUTPUT'], endpoint: 'https://api.openai.com/v1/responses', apiKey: 'TEST_ONLY_FAKE_CREDENTIAL_NOT_REAL' };
const mapper = new OpenAiResponseMapper('gpt-5-mini');
const envelope = (text: string) => ({ status: 'completed', id: 'resp_test', model: 'gpt-5-mini', usage: { input_tokens: 5, output_tokens: 3, total_tokens: 8 }, output: [{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text}]}] });
const valid = {schemaVersion:'AI-02-v1',claims:[{kind:'FINDING',claimId:'c1',targetId:'finding:evidence:a'}]};
const map = (body: unknown) => mapper.map(request,{status:200,headers:{},body});
describe('AI-03 claims integration', () => {
  it('sends only a minimal bounded catalog', () => {
    const result = new OpenAiRequestMapper({apiKey:config.apiKey!}).map(request,config);
    const body = result.body as Record<string,unknown>;
    expect(body).toMatchObject({store:false,max_output_tokens:2048,text:{format:{strict:true,schema:{additionalProperties:false}}}});
    expect(body).not.toHaveProperty('tools'); expect(body).not.toHaveProperty('tool_choice');
    expect(JSON.stringify(body)).not.toMatch(/PRIVATE_|TEST_ONLY_FAKE_CREDENTIAL|birthDetails|horoscope|userQuestion/);
    expect(JSON.parse(String(body.input)).findings[0]).toEqual({id:'finding:evidence:a',kind:'EVIDENCE',owner:'CAREER',effect:'SUPPORT',statement:'Engine statement'});
    expect(()=>buildAi03Input({...context, findings:[{id:'finding:assessment:CAREER:large',kind:'ASSESSMENT',owner:'CAREER',assessmentStatus:'EVALUATED',statement:'é'.repeat(40000)}]})).toThrow();
  });
  it('parses exactly one structured output and preserves safe metadata', () => {
    expect(map(envelope(JSON.stringify(valid)))).toMatchObject({content:'',structuredOutput:valid,metadata:{provider:'openai',responseId:'resp_test',model:'gpt-5-mini',tokensUsed:{prompt:5,completion:3,total:8}}});
  });
  it('rejects incomplete, refusal, duplicates, extra fields, malformed JSON and multiple messages', () => {
    const good = envelope(JSON.stringify(valid));
    const refusal = {...good,output:[{type:'message',role:'assistant',status:'completed',content:[{type:'refusal',refusal:'private'}]}]};
    for (const body of [{...good,status:'incomplete'},refusal,{...good,output:[...good.output,...good.output]},envelope('not json'),envelope(JSON.stringify({...valid,prose:'bad'})),envelope(JSON.stringify({...valid,claims:[...valid.claims,...valid.claims]})),envelope('x'.repeat(256*1024))]) expect(()=>map(body)).toThrow();
  });
  it('requires matching structured context and denies remote period/query tasks', () => {
    const m = new OpenAiRequestMapper({apiKey:config.apiKey!});
    expect(()=>m.map({...request,responseFormat:'NARRATIVE'},config)).toThrow();
    expect(()=>m.map({...request,explanationContext:undefined},config)).toThrow();
    expect(()=>buildAi03Input({...context,task:'GENERAL_QUERY'})).toThrow();
    expect(()=>buildAi03Input({...context,task:'SELECTED_PERIOD_ANALYSIS'})).toThrow();
  });
});
