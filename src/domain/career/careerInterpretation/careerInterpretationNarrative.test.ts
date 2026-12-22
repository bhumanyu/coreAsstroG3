import { describe, expect, it } from 'vitest';
import type { CareerInterpretationContext } from './careerInterpretationContext';
import type { InterpretationClaim, InterpretationRelationship } from './careerInterpretationTypes';
import { buildCareerInterpretationClaims } from './careerInterpretationClaims';
import { composeCareerIntegratedNarrative as compose } from './careerInterpretationNarrative';

function context(overrides: Partial<CareerInterpretationContext> = {}): CareerInterpretationContext {
  return {
    canonicalConclusion: { finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'STRONG',
      confidence: 'HIGH', natalDirection: 'MIXED', natalStrength: 'STRONG',
      timingStatus: 'NOT_ACTIVE', currentPressure: 'LOW', evidenceIds: ['E1'],
      evidenceIntegrity: { complete: true, resolvedIdentities: ['E1'], unresolvedIds: [], duplicateIds: [], malformedIds: [] }
    } as unknown as CareerInterpretationContext['canonicalConclusion'],
    foundation: { natalDirection: 'MIXED', natalStrength: 'STRONG' },
    expression: { status: 'COMPLETE', expressions: [] } as unknown as CareerInterpretationContext['expression'],
    activation: { semanticStatus: 'SUPPORTIVE', overallEffect: 'ACTIVATES', evidence: [] } as unknown as CareerInterpretationContext['activation'],
    d10: { availability: 'AVAILABLE', d10Effect: 'QUALIFIES', evidence: [{ identityKey: 'E1' }] } as unknown as CareerInterpretationContext['d10'],
    transit: 'LOW', evidenceReferences: [{ identityKey: 'E1', sourceIds: ['O1'], occurrenceCount: 1 }],
    classificationConflicts: [],
    availability: { overall: 'AVAILABLE', foundation: 'AVAILABLE', expression: 'AVAILABLE',
      activation: 'AVAILABLE', d10: 'AVAILABLE', transit: 'AVAILABLE' },
    ...overrides
  };
}
function relationship(id: string, source: InterpretationRelationship['sourceAssessment'],
  kind: InterpretationRelationship['kind']): InterpretationRelationship {
  return { id, kind, sourceAssessment: source, targetAssessment: 'C11',
    canonicalSourceReferences: [{ source: 'C11', field: 'natalDirection' }],
    evidenceIdentityKeys: ['E1'], occurrenceIds: ['O1'], limitations: [] };
}
function input(c = context(), relationships: readonly InterpretationRelationship[] = []) {
  return { context: c, relationships, claims: buildCareerInterpretationClaims(c, relationships).claims, limitations: [] };
}
describe('P4-05 deterministic narrative', () => {
  it.each(['SUPPORT', 'MIXED', 'CHALLENGE'] as const)('preserves strong %s natal direction and mixed overall', natalDirection => {
    const c = context();
    const result = compose(input(context({ canonicalConclusion: { ...c.canonicalConclusion!, natalDirection } }))).narrative;
    expect(result.headline).toContain('mixed');
    expect(result.sections.map(s => s.sectionId)).toEqual(['OVERALL', 'FOUNDATION']);
    expect(result.sections[1].paragraphs[0]).toContain(natalDirection === 'SUPPORT' ? 'supportive' : natalDirection === 'CHALLENGE' ? 'challenging' : 'mixed');
    expect(result.sections[1].paragraphs[0]).toContain('strong');
  });
  it('renders established D10 challenge only as execution qualification', () => {
    const c = context();
    const result = compose(input(c, [relationship('D10_NATAL', 'C10', 'CHALLENGES')])).narrative;
    expect(result.sections.find(s => s.sectionId === 'D10')?.paragraphs[0]).toContain('without reversing');
    expect(result.headline).toContain('mixed');
  });
  it('never turns missing D10, missing C9 or partial C8 into negative findings', () => {
    const c = context();
    const result = compose(input(context({ d10: null, activation: null,
      availability: { ...c.availability, d10: 'UNAVAILABLE', activation: 'UNAVAILABLE', expression: 'PARTIAL' } }))).narrative;
    expect(result.limitations).toEqual([
      'The Career expression assessment remains incomplete.',
      'The aggregate Career activation assessment remains incomplete.',
      'The D10 assessment is unavailable.'
    ]);
    expect(result.sections.at(-1)?.sectionId).toBe('LIMITATIONS');
    expect(result.sections.some(s => s.sectionId === 'D10' || s.sectionId === 'PERIOD')).toBe(false);
  });
  it('does not render a no-activation statement when aggregate C9 is incomplete', () => {
    const c = context();
    const transit = relationship('TRANSIT_CONTEXT', 'TRANSIT', 'QUALIFIES');
    const result = compose(input(context({ availability: { ...c.availability, activation: 'PARTIAL' } }), [transit])).narrative;
    expect(result.sections.find(s => s.sectionId === 'TRANSIT')?.paragraphs.join(' ')).not.toContain('not active');
    expect(result.limitations).toContain('The aggregate Career activation assessment remains incomplete.');
  });
  it('uses unavailable headline without C11', () => {
    const result = compose(input(context({ canonicalConclusion: null })));
    expect(result.narrative.headline).toContain('unavailable');
    expect(result.diagnostics).toContain('P4_C11_UNAVAILABLE');
  });
  it('rejects contradictory conclusion parameters and unknown prediction templates', () => {
    const original = input();
    const overall = original.claims.find(c => c.kind === 'OVERALL_CONCLUSION')!;
    const wrong: InterpretationClaim = { ...overall, parameters: { ...overall.parameters, finalStatus: 'SUPPORTED' } };
    const prediction: InterpretationClaim = { ...overall, id: 'PREDICTION', statementCode: 'PROMOTION_NEXT_MONTH' };
    const result = compose({ ...original, claims: [wrong, prediction] });
    expect(result.narrative.headline).not.toContain('supportive');
    expect(result.diagnostics).toContain('P4_NARRATIVE_CLAIM_REJECTED');
    expect(JSON.stringify(result.narrative)).not.toContain('PROMOTION');
  });
  it('suppresses claims affected by evidence conflicts and explicit preventsClaims', () => {
    const c = context();
    const rs = [relationship('D10_NATAL', 'C10', 'QUALIFIES')];
    const conflicted = context({ classificationConflicts: [{ identityKey: 'E1', field: 'direction',
      classifications: [{ occurrenceId: 'O1', value: 'SUPPORT' }, { occurrenceId: 'O2', value: 'CHALLENGE' }] }] });
    const result = compose(input(conflicted, rs));
    expect(result.narrative.sections.some(s => s.sectionId === 'D10')).toBe(false);
    expect(result.narrative.limitations.join(' ')).toContain('disagree');
    const explicit = compose({ ...input(c, rs), limitations: [{ code: 'D10_ASSESSMENT_PARTIAL',
      affectedAssessment: 'C10', explanationCode: 'D10_ASSESSMENT_PARTIAL',
      canonicalSourceReferences: [], evidenceIdentityKeys: [], preventsClaims: ['REL:D10_NATAL'] }] });
    expect(explicit.narrative.sections.some(s => s.sectionId === 'D10')).toBe(false);
  });
  it('deduplicates relationships and preserves stable section order without mutating inputs', () => {
    const original = input(context(), [relationship('D10_NATAL', 'C10', 'QUALIFIES'),
      relationship('TRANSIT_CONTEXT', 'TRANSIT', 'QUALIFIES')]);
    const before = JSON.stringify(original);
    const first = compose(original);
    expect(compose({ ...original, claims: [...original.claims].reverse() })).toEqual(first);
    expect(JSON.stringify(original)).toBe(before);
    expect(first.narrative.sections.map(s => s.sectionId)).toEqual(['OVERALL', 'FOUNDATION', 'D10', 'TRANSIT']);
    expect(first.narrative.sections.find(s => s.sectionId === 'TRANSIT')?.claimIds).toEqual(['TIMING']);
    expect(Object.isFrozen(first.narrative.sections)).toBe(true);
  });
});
