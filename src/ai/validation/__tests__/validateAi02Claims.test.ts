import { describe, it, expect } from 'vitest';
import type { ExplanationContext, ExplanationFinding, ExplanationRelationship } from '../../types/explanationContextTypes';
import { deepFreeze } from '../../context/deepFreeze';
import { AI02_MAX_CLAIMS, AI02_MAX_OUTPUT_LENGTH, type Ai02Claim } from '../ai02ClaimTypes';
import { validateAi02Claims, relationshipTargetId } from '../validateAi02Claims';
import { buildLocalAi02Claims } from '../../providers/local/buildLocalAi02Claims';

const evidence: ExplanationFinding = { id: 'finding:evidence:e1', kind: 'EVIDENCE', owner: 'CAREER', evidence: { id: 'e1', source: 'CAREER', effect: 'SUPPORT', strength: 'STRONG', statement: 'Engine evidence', ruleId: 'R1' } };
const assessment: ExplanationFinding = { id: 'finding:assessment:CAREER:domain', kind: 'ASSESSMENT', owner: 'CAREER', assessmentStatus: 'EVALUATED', statement: 'Engine assessment' };
const edge: ExplanationRelationship = { sourceFindingId: 'finding:evidence:e1', targetFindingId: 'finding:assessment:CAREER:domain', type: 'SUPPORTS', evidenceId: 'e1' };
const context = deepFreeze<ExplanationContext>({
  schemaVersion: 'AI-01-v1', task: 'CAREER_ANALYSIS', ruleVersion: 'TEST_RULESET', interpretationPolicyVersion: 'TEST_POLICY',
  canonicalConclusion: null, findings: [evidence, assessment], relationships: [edge],
  rules: [{ ruleId: 'R1', findingIds: [evidence.id] }], diagnostics: [],
  constraints: { authoritative: true, allowProviderAddedFindings: false, allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false }
});
const claim = (kind: Ai02Claim['kind'], targetId: string, claimId = 'c1'): Ai02Claim => ({ kind, targetId, claimId });
const submit = (...claims: unknown[]) => ({ schemaVersion: 'AI-02-v1', claims });
const validate = (claims: unknown[], ctx = context) => validateAi02Claims(submit(...claims), ctx, ctx.task);

describe('AI-02 reference-only claim validator', () => {
  it('accepts existing finding, relationship and rule references without mutating context', () => {
    const before = JSON.stringify(context);
    const result = validate([claim('FINDING', evidence.id), claim('RELATIONSHIP', relationshipTargetId(edge), 'c2'), claim('RULE', 'R1', 'c3')]);
    expect(result.outcome).toBe('PASS');
    expect(result.acceptedClaims).toHaveLength(3);
    expect(JSON.stringify(context)).toBe(before);
    expect(Object.isFrozen(result.acceptedClaims)).toBe(true);
  });
  it('rejects invented targets, unknown canonical sources, duplicate IDs and extra properties', () => {
    const result = validate([claim('FINDING', 'invented', 'a'), claim('CANONICAL', 'conclusion:C11', 'b'), claim('FINDING', evidence.id, 'duplicate'), claim('RULE', 'R1', 'duplicate'), { ...claim('RULE','R1','extra'), text: 'unsupported' }, 'prose']);
    expect(result.outcome).toBe('REJECT');
    expect(result.rejectedClaims.map(c => c.reason)).toEqual(['INVENTED_ID','CANONICAL_SOURCE_MISMATCH','DUPLICATE_CLAIM_ID','DUPLICATE_CLAIM_ID','ADDITIONAL_PROPERTIES','UNSUPPORTED_PROSE']);
  });
  it('accepts only valid claims in a mixed submission', () => {
    const good = claim('FINDING', evidence.id);
    const result = validate([good, claim('RULE','unknown','c2')]);
    expect(result.outcome).toBe('PARTIAL');
    expect(result.acceptedClaims).toEqual([good]);
  });
  it('rejects mismatched task, owner and unavailable assessment', () => {
    expect(validateAi02Claims(submit(claim('FINDING', evidence.id)),context,'WEALTH_ANALYSIS').diagnostics).toEqual([{ reason: 'TASK_MISMATCH' }]);
    const wrongOwner: ExplanationFinding = { ...evidence, owner: 'WEALTH' };
    expect(validate([claim('FINDING',evidence.id)],{ ...context, findings:[wrongOwner,assessment] }).diagnostics[0].reason).toBe('OWNER_VIOLATION');
    if (assessment.kind !== 'ASSESSMENT') throw new Error('fixture');
    const unavailable: ExplanationFinding = { ...assessment, assessmentStatus:'UNAVAILABLE' };
    const result = validate([claim('FINDING',assessment.id),claim('RELATIONSHIP',relationshipTargetId(edge),'c2')],{ ...context,findings:[evidence,unavailable] });
    expect(result.diagnostics.map(d=>d.reason)).toEqual(['UNAVAILABLE_TARGET','UNAVAILABLE_TARGET']);
  });
  it('rejects inverted relationship references and graph polarity violations', () => {
    const reversed = { ...edge, sourceFindingId: edge.targetFindingId, targetFindingId: edge.sourceFindingId } as unknown as ExplanationRelationship;
    expect(validate([claim('RELATIONSHIP',relationshipTargetId(reversed))]).diagnostics[0].reason).toBe('INVENTED_ID');
    expect(validate([claim('RELATIONSHIP',relationshipTargetId(reversed))],{...context,relationships:[reversed]}).diagnostics[0].reason).toBe('RELATIONSHIP_DIRECTION_MISMATCH');
    const wrong: ExplanationRelationship = {...edge,type:'CHALLENGES'};
    expect(validate([claim('RELATIONSHIP',relationshipTargetId(wrong))],{...context,relationships:[wrong]}).diagnostics[0].reason).toBe('POLARITY_MISMATCH');
  });
  it('rejects rule associations with no explicit matching evidence', () => {
    expect(validate([claim('RULE','R1')],{...context,rules:[{ruleId:'R1',findingIds:[assessment.id]}]}).diagnostics[0].reason).toBe('RULE_ASSOCIATION_INVALID');
  });
  it('requires explicit selected-period reference and honors period polarity', () => {
    const selected: ExplanationContext = {...context,task:'SELECTED_PERIOD_ANALYSIS'};
    expect(validate([claim('FINDING',evidence.id)],selected).diagnostics[0].reason).toBe('SELECTED_PERIOD_REFERENCE_REQUIRED');
    const period: ExplanationContext = {...selected,selectedPeriodReferences:[{evidenceId:'e1',effect:'CHALLENGE'}]};
    expect(validate([claim('FINDING',evidence.id)],period).outcome).toBe('PASS');
    const neutral: ExplanationContext = {...selected,selectedPeriodReferences:[{evidenceId:'e1',effect:'NEUTRAL'}]};
    expect(validate([claim('FINDING',evidence.id)],neutral)).toMatchObject({outcome:'REJECT',diagnostics:[{claimIndex:0,reason:'POLARITY_MISMATCH'}]});
    expect(validate([claim('RULE','R1')],neutral).outcome).toBe('REJECT');
    expect(validate([claim('RELATIONSHIP',relationshipTargetId(edge))],period).diagnostics[0].reason).toBe('POLARITY_MISMATCH');
  });
  it('rejects period claims when the reference bridged only via identityKey', () => {
    // AI-01 emits no selectedPeriodReferences entry for e1 when the period
    // reference's evidenceId differs from the retained occurrence id, even if
    // identityKey matches; a reference recorded under the other id must not
    // authorize claims on e1.
    const selected: ExplanationContext = {...context,task:'SELECTED_PERIOD_ANALYSIS',selectedPeriodReferences:[{evidenceId:'period-ref-other-occurrence',effect:'SUPPORT'}]};
    expect(validate([claim('FINDING',evidence.id)],selected).diagnostics[0].reason).toBe('SELECTED_PERIOD_REFERENCE_REQUIRED');
    expect(validate([claim('RELATIONSHIP',relationshipTargetId(edge))],selected).diagnostics[0].reason).toBe('SELECTED_PERIOD_REFERENCE_REQUIRED');
  });
  it('rejects unsupported protocol, additional envelope fields and size limits', () => {
    expect(validateAi02Claims({schemaVersion:'legacy',claims:[]},context,context.task).diagnostics[0].reason).toBe('PROVIDER_PROTOCOL_UNSUPPORTED');
    expect(validateAi02Claims({...submit(),prose:'x'},context,context.task).diagnostics[0].reason).toBe('ADDITIONAL_PROPERTIES');
    expect(validate(Array.from({length:AI02_MAX_CLAIMS+1},(_,i)=>claim('FINDING',evidence.id,String(i)))).diagnostics[0].reason).toBe('LIMIT_EXCEEDED');
    expect(validate([claim('FINDING','x'.repeat(AI02_MAX_OUTPUT_LENGTH))]).diagnostics[0].reason).toBe('LIMIT_EXCEEDED');
  });
  it('selects local relationship claims, evidence fallback and an empty submission when insufficient', () => {
    expect(buildLocalAi02Claims(context).claims.map(c=>c.kind)).toEqual(['RELATIONSHIP']);
    expect(buildLocalAi02Claims({...context,relationships:[]}).claims.map(c=>c.kind)).toEqual(['FINDING']);
    const insufficient = {...context,relationships:[],findings:[],rules:[]};
    const empty = buildLocalAi02Claims(insufficient);
    expect(empty.claims).toEqual([]);
    expect(validateAi02Claims(empty,insufficient,insufficient.task)).toMatchObject({outcome:'REJECT',diagnostics:[{reason:'INSUFFICIENT_CLAIMS'}]});
    expect(validate([])).toMatchObject({outcome:'REJECT',acceptedClaims:[],diagnostics:[{reason:'INSUFFICIENT_CLAIMS'}]});
  });
});
