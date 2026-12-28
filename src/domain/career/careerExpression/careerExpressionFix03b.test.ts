import { describe, expect, it } from 'vitest';
import type { CareerMechanismCandidate, CareerMechanismEvidence, CareerMechanismType } from '../careerMechanism';
import { defaultCareerExpressionResolver } from './defaultCareerExpressionResolver';
import { buildCareerExpressionCanonicalResult, validateCareerExpressionCanonicalResult } from './careerExpressionCanonicalBuilder';
import { normalizeCareerExpressionSources, isConsumableCareerExpression } from './careerExpressionSourceIntegrity';
import { CAREER_EXPRESSION_QUALIFICATION_RULES } from './careerExpressionQualificationRules';
import { resolveExpressionIdentityConflicts } from './careerExpressionUtils';

function mechanism(candidateId: string, type: CareerMechanismType = 'RESEARCH', root = 'ROOT'): CareerMechanismCandidate {
  const patternId = 'PATTERN';
  const evidence: CareerMechanismEvidence = Object.freeze({
    evidenceId: candidateId + ':EST', mechanismType: type, source: 'PATTERN',
    role: 'ESTABLISHING', patternId, participantIds: Object.freeze([]),
    relationshipIds: Object.freeze([root]), explanation: 'synthetic source'
  });
  return Object.freeze({
    candidateId, patternId, mechanismType: type, pathway: 'PATTERN',
    evidence: Object.freeze([evidence]), explanation: 'synthetic source',
    provenance: Object.freeze({
      patternIds: Object.freeze([patternId]), relationshipIds: Object.freeze([root]),
      participantIds: Object.freeze([]), evidenceIds: Object.freeze([evidence.evidenceId]),
      sourceStages: Object.freeze(['PATTERN'] as const)
    }),
    acceptedEstablishingEvidenceIds: Object.freeze([evidence.evidenceId])
  });
}
function build(base: readonly CareerMechanismCandidate[], refinements: readonly CareerMechanismCandidate[] = []) {
  const resolved = defaultCareerExpressionResolver.resolveWithSources({
    careerMechanismCandidates: base, careerMechanismRefinements: refinements
  });
  return {
    ...resolved, canonical: buildCareerExpressionCanonicalResult({
      expressionAnalysis: resolved.analysis, mechanismCandidates: resolved.mechanisms
    })
  };
}
describe('CAREER-FIX-03B expression source integrity', () => {
  it('equivalent repeated mechanism records collapse, including reordered provenance', () => {
    const a = mechanism('A');
    const repeat = { ...a, provenance: { ...a.provenance, relationshipIds: ['ROOT', 'ROOT'] } };
    const first = build([a, repeat]);
    const reversed = build([repeat, a]);
    expect(first).toEqual(reversed);
    expect(first.mechanisms).toHaveLength(1);
    expect(first.canonical.expressions[0].sourceMechanismIds).toEqual(['A']);
    expect(first.analysis.sourceDiagnostics).toContainEqual(expect.objectContaining({ code: 'C8_DUPLICATE_MECHANISM_ID' }));
  });
  it('conflicting mechanism identity excludes all variants and preserves siblings independent of order', () => {
    const a = mechanism('A');
    const conflict = mechanism('A', 'CRISIS_MANAGEMENT');
    const b = mechanism('B', 'SERVICE_EMPLOYMENT');
    const first = build([a, conflict, b]);
    expect(first).toEqual(build([b, conflict, a]));
    expect(first.mechanisms.map(item => item.candidateId)).toEqual(['B']);
    expect(first.canonical.expressions.map(item => item.expressionType)).toEqual(['SERVICE_WORK']);
    expect(first.analysis.sourceDiagnostics).toContainEqual(expect.objectContaining({ code: 'C8_CONFLICTING_MECHANISM_ID' }));
  });
  it('duplicate evidence collapses, conflicting evidence under a scoped ID rejects its mechanism', () => {
    const a = mechanism('A');
    const same = { ...a, evidence: [a.evidence[0], { ...a.evidence[0] }] };
    expect(build([same]).mechanisms[0].evidence).toHaveLength(1);
    const bad = { ...a, evidence: [a.evidence[0], { ...a.evidence[0], role: 'REFINING' as const }] };
    expect(build([bad]).mechanisms).toEqual([]);
    expect(build([bad]).analysis.sourceDiagnostics).toContainEqual(expect.objectContaining({ code: 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID' }));
    expect(build([{ ...bad, evidence: [...bad.evidence].reverse() }])).toEqual(build([bad]));
  });
  it('refine-only augmentation preserves the base ID and establishes continuity with the effective inventory', () => {
    const a = mechanism('A');
    const refining: CareerMechanismEvidence = { ...a.evidence[0], evidenceId: 'A:REF', source: 'DISPOSITOR', role: 'REFINING' };
    const ref: CareerMechanismCandidate = { ...a, pathway: 'DISPOSITOR', evidence: [...a.evidence, refining],
      provenance: { ...a.provenance, evidenceIds: ['A:EST', 'A:REF'], sourceStages: ['PATTERN', 'DISPOSITOR'] } };
    const result = build([a], [ref]);
    expect(result.mechanisms[0].candidateId).toBe(a.candidateId);
    expect(result.canonical.expressions[0].qualificationStatus).toBe('CANDIDATE');
    expect(result.canonical.expressions[0].qualification.provenance?.sourceEvidenceIds).toEqual(['A:EST', 'A:REF']);
    const member = result.canonical.intelligence!.groups[0].members[0];
    expect(member.sources[0].establishingEvidenceIds).toEqual(['A:EST']);
    expect(member.sources[0].refiningEvidenceIds).toEqual(['A:REF']);
    expect(member.blockers).toContain('C8_QUALIFICATION_RULE_UNAVAILABLE');
    expect(result.canonical.intelligence!.qualificationAvailability).toBe('UNAVAILABLE');
  });
  it('bad or orphan refinement does not replace a valid base or establish a new candidate', () => {
    const a = mechanism('A');
    const bad = { ...a, evidence: [] };
    const orphan = mechanism('Z', 'CRISIS_MANAGEMENT');
    const result = build([a], [bad, orphan]);
    expect(result.mechanisms).toEqual([a]);
    expect(result.analysis.sourceDiagnostics?.map(item => item.code)).toEqual(['C8_REFINEMENT_CONFLICT', 'C8_REFINEMENT_SOURCE_MISSING']);
    expect(result.canonical.expressions[0].expressionType).toBe('RESEARCH_WORK');
  });
  it('refinement-only or expressly rejected evidence cannot establish a consumable expression', () => {
    const a = mechanism('A');
    const refOnly: CareerMechanismCandidate = { ...a, evidence: [{ ...a.evidence[0], role: 'REFINING', source: 'DISPOSITOR' }] };
    for (const bad of [refOnly, { ...a, rejectedEstablishingEvidenceIds: [a.evidence[0].evidenceId] }]) {
      const result = build([bad]);
      expect(result.canonical.expressions[0].qualificationStatus).toBe('UNRESOLVED');
      expect(isConsumableCareerExpression(result.canonical.expressions[0])).toBe(false);
      expect(result.canonical.intelligence!.groups[0].members[0].sources).toEqual([]);
    }
  });
  it('retains distinct occurrence identities in one semantic group without counting correlated roots as independent', () => {
    const a = mechanism('A', 'RESEARCH', 'ROOT_SHARED');
    const b = mechanism('B', 'RESEARCH', 'ROOT_SHARED');
    const first = build([a]).canonical;
    const second = build([b]).canonical;
    const checked = validateCareerExpressionCanonicalResult({ ...first, expressions: [...first.expressions, ...second.expressions] }, [a, b]);
    expect(checked.result.intelligence!.groups).toHaveLength(1);
    expect(checked.result.intelligence!.groups[0].expressionIds).toHaveLength(2);
    expect(checked.result.intelligence!.groups[0].members.flatMap(item =>
      item.sources.flatMap(source => source.establishingRelationshipIds))).toEqual(['ROOT_SHARED', 'ROOT_SHARED']);
    expect(checked.result.intelligence!.qualificationAvailability).toBe('UNAVAILABLE');
    expect(Object.keys(CAREER_EXPRESSION_QUALIFICATION_RULES)).toEqual([]);
  });
  it('equivalent repeated expression identities collapse; conflicting variants are rejected independent of order', () => {
    const a = mechanism('A');
    const canonical = build([a]).canonical;
    const row = canonical.expressions[0];
    const duplicate = validateCareerExpressionCanonicalResult({ ...canonical, expressions: [row, row] }, [a]);
    expect(duplicate.result.expressions).toHaveLength(1);
    expect(duplicate.valid).toBe(true);
    expect(duplicate.rejectedExpressionIds).toEqual([]);
    expect(duplicate.result.intelligence?.rejectedExpressionIds).toEqual([]);
    expect(duplicate.diagnostics).toContain('C8_DUPLICATE_EXPRESSION_ID');
    const conflict = { ...row, direction: 'SUPPORTED' as const };
    const first = validateCareerExpressionCanonicalResult({ ...canonical, expressions: [row, conflict] }, [a]);
    const reversed = validateCareerExpressionCanonicalResult({ ...canonical, expressions: [conflict, row] }, [a]);
    expect(first).toEqual(reversed);
    expect(first.result.expressions).toEqual([]);
    expect(first.rejectedExpressionIds).toEqual([row.expressionId]);
    expect(resolveExpressionIdentityConflicts([row, conflict]).candidates).toEqual([]);
  });
  it('strict evidence-ID collisions include pre-existing diagnostic rows, without invalidating unrelated siblings', () => {
    const a = mechanism('A');
    const sibling = mechanism('B', 'SERVICE_EMPLOYMENT');
    const original = build([a, sibling]).canonical;
    const valid = original.expressions.find(row => row.expressionType === 'RESEARCH_WORK')!;
    const diagnostic = { ...valid, expressionId: 'DIAGNOSTIC_CONFLICT',
      qualificationStatus: 'UNRESOLVED' as const, direction: 'UNAVAILABLE' as const,
      strength: 'UNAVAILABLE' as const, qualification: { qualificationStatus: 'UNRESOLVED' as const, ruleIds: [] },
      evidence: valid.evidence.map(item => ({ ...item, role: 'REFINING' as const }))
    };
    const rows = [...original.expressions, diagnostic];
    const checked = validateCareerExpressionCanonicalResult({ ...original, expressions: rows }, [a, sibling]);
    expect(checked.result.expressions.find(row => row.expressionId === valid.expressionId)?.qualificationStatus).toBe('UNRESOLVED');
    expect(checked.result.expressions.find(row => row.expressionId === diagnostic.expressionId)?.qualificationStatus).toBe('UNRESOLVED');
    expect(checked.result.expressions.find(row => row.expressionType === 'SERVICE_WORK')?.qualificationStatus).toBe('CANDIDATE');
    expect(checked.rejectedExpressionIds).toEqual([valid.expressionId, diagnostic.expressionId].sort());
    expect(checked.diagnostics).toContain('C8_CONFLICTING_EXPRESSION_EVIDENCE_ID');
    expect(checked).toEqual(validateCareerExpressionCanonicalResult({ ...original, expressions: [...rows].reverse() }, [sibling, a]));
  });

  it('rejects a fabricated mapping rule or a pattern provenance mismatch', () => {
    const a = mechanism('A');
    const result = build([a]);
    const row = result.analysis.expressions[0];
    for (const tampered of [
      { ...row, evidence: [{ ...row.evidence[0], ruleId: 'FAKE_MAPPING' }] },
      { ...row, provenance: { ...row.provenance, patternIds: ['FAKE_PATTERN'] } }
    ]) {
      const parsed = buildCareerExpressionCanonicalResult({
        expressionAnalysis: { ...result.analysis, expressions: [tampered] }, mechanismCandidates: [a]
      });
      expect(parsed.expressions[0].qualificationStatus).toBe('UNRESOLVED');
      expect(parsed.expressions[0].qualification.ruleIds).toEqual([]);
    }
  });
  it('keeps normalization immutable and accepts independent valid roots in deterministic order', () => {
    const a = mechanism('A', 'RESEARCH', 'ROOT_A');
    const b = mechanism('B', 'RESEARCH', 'ROOT_B');
    const before = JSON.stringify([a,b]);
    const result = build([b,a]);
    expect(result).toEqual(build([a,b]));
    expect(result.canonical.intelligence!.groups[0].members[0].sources.flatMap(item => item.establishingRelationshipIds)).toEqual(['ROOT_A', 'ROOT_B']);
    expect(JSON.stringify([a,b])).toBe(before);
    expect(Object.isFrozen(normalizeCareerExpressionSources([a,b]).candidates)).toBe(true);
  });
});
