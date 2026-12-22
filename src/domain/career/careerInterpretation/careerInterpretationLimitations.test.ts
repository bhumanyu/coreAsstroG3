import { describe, expect, it } from 'vitest';
import type { CareerInterpretationContext } from './careerInterpretationContext';
import type { InterpretationClaim, InterpretationSource } from './careerInterpretationTypes';
import { enforceCareerInterpretationLimitations as enforce } from './careerInterpretationLimitations';

function context(overrides: Partial<CareerInterpretationContext> = {}): CareerInterpretationContext {
  return {
    canonicalConclusion: {
      finalStatus: 'SUPPORTED', natalDirection: 'SUPPORT', natalStrength: 'STRONG',
      evidenceIds: ['N1'], evidenceIntegrity: { complete: true, resolvedIdentities: ['N1'],
        unresolvedIds: [], duplicateIds: [], malformedIds: [] }
    } as unknown as CareerInterpretationContext['canonicalConclusion'],
    foundation: { natalDirection: 'SUPPORT', natalStrength: 'STRONG' },
    expression: { status: 'COMPLETE', expressions: [] } as unknown as CareerInterpretationContext['expression'],
    activation: { semanticStatus: 'SUPPORTIVE', overallEffect: 'ACTIVATES' } as unknown as CareerInterpretationContext['activation'],
    d10: { availability: 'AVAILABLE', d10Effect: 'QUALIFIES' } as unknown as CareerInterpretationContext['d10'],
    transit: 'LOW', evidenceReferences: [{ identityKey: 'N1', sourceIds: ['O1'], occurrenceCount: 1 }],
    classificationConflicts: [],
    availability: { overall: 'AVAILABLE', foundation: 'AVAILABLE', expression: 'AVAILABLE',
      activation: 'AVAILABLE', d10: 'AVAILABLE', transit: 'AVAILABLE' },
    ...overrides
  };
}
function claim(id: string, source: InterpretationSource, overrides: Partial<InterpretationClaim> = {}): InterpretationClaim {
  return { id, kind: 'QUALIFICATION', status: 'ESTABLISHED', statementCode: 'RELATIONSHIP_QUALIFIES',
    canonicalSourceReferences: [{ source, field: 'status' }], evidenceIdentityKeys: [],
    occurrenceIds: [], relationshipIds: [], limitationCodes: [], parameters: {}, ...overrides };
}
const overall = claim('OVERALL_CONCLUSION', 'C11', { kind: 'OVERALL_CONCLUSION' });
describe('P4-04 limitation prevention', () => {
  it('does not emit limitations by default', () => {
    expect(enforce(context(), [], [overall]).limitations).toEqual([]);
  });
  it('distinguishes unavailable D10 from partial and insufficient D10', () => {
    const c = context();
    const d10 = claim('D10', 'C10');
    for (const state of ['UNAVAILABLE', 'PARTIAL', 'INSUFFICIENT'] as const) {
      const result = enforce(context({
        d10: state === 'UNAVAILABLE' ? null : { ...c.d10!, d10Effect: state === 'INSUFFICIENT' ? 'INSUFFICIENT_DATA' : 'QUALIFIES' },
        availability: { ...c.availability, d10: state }
      }), [], [overall, d10]);
      expect(result.limitations.map(l => l.code)).toEqual([state === 'UNAVAILABLE' ? 'D10_UNAVAILABLE' : 'D10_ASSESSMENT_PARTIAL']);
      expect(result.claims).toEqual([overall]);
      expect(result.suppressedClaimIds).toEqual(['D10']);
    }
  });
  it('preserves insufficient D10 even when binary availability is unavailable', () => {
    const c = context();
    const result = enforce(context({ d10: { ...c.d10!, availability: 'UNAVAILABLE', d10Effect: 'INSUFFICIENT_DATA' },
      availability: { ...c.availability, d10: 'UNAVAILABLE' } }), [], []);
    expect(result.limitations.map(l => l.code)).toEqual(['D10_ASSESSMENT_PARTIAL']);
  });
  it('reports missing and incomplete C9 without suppressing unrelated claims', () => {
    const c = context();
    for (const state of ['UNAVAILABLE', 'PARTIAL'] as const) {
      const result = enforce(context({ activation: state === 'UNAVAILABLE' ? null : c.activation,
        availability: { ...c.availability, activation: state } }), [],
      [overall, claim('C9', 'C9'), claim('C10', 'C10')]);
      expect(result.limitations.map(l => l.code)).toEqual(['DASHA_ACTIVATION_INCOMPLETE']);
      expect(result.claims.map(x => x.id)).toEqual(['OVERALL_CONCLUSION', 'C10']);
    }
  });
  it('reports partial C8 and missing transit independently', () => {
    const c = context();
    const result = enforce(context({ transit: null,
      availability: { ...c.availability, expression: 'PARTIAL', transit: 'UNAVAILABLE' } }), [],
    [overall, claim('C8', 'C8'), claim('TRANSIT', 'TRANSIT')]);
    expect(result.limitations.map(l => l.code)).toEqual(['EXPRESSION_ASSESSMENT_INCOMPLETE', 'TRANSIT_UNAVAILABLE']);
    expect(result.claims).toEqual([overall]);
  });
  it('preserves canonical conclusion despite incomplete C11 evidence', () => {
    const c = context();
    const result = enforce(context({ canonicalConclusion: { ...c.canonicalConclusion!,
      evidenceIntegrity: { ...c.canonicalConclusion!.evidenceIntegrity!, complete: false,
        resolvedIdentities: [], unresolvedIds: ['N1'] } } }), [],
    [overall, claim('BAD', 'C11', { evidenceIdentityKeys: ['N1'], occurrenceIds: ['O1'] })]);
    expect(result.limitations.map(l => l.code)).toEqual(['C11_EVIDENCE_INCOMPLETE']);
    expect(result.claims).toEqual([overall]);
  });
  it('scopes classification conflicts to affected identities', () => {
    const c = context();
    const bad = claim('BAD', 'C10', { evidenceIdentityKeys: ['N1'], occurrenceIds: ['O1'] });
    const good = claim('GOOD', 'C10', { evidenceIdentityKeys: ['N2'], occurrenceIds: ['O2'] });
    const result = enforce(context({ evidenceReferences: [...c.evidenceReferences,
      { identityKey: 'N2', sourceIds: ['O2'], occurrenceCount: 1 }],
      classificationConflicts: [{ identityKey: 'N1', field: 'direction',
        classifications: [{ occurrenceId: 'O1', value: 'SUPPORT' }, { occurrenceId: 'O3', value: 'CHALLENGE' }] }] }),
    [], [overall, bad, good]);
    expect(result.limitations.map(l => l.code)).toEqual(['EVIDENCE_CLASSIFICATION_CONFLICT']);
    expect(result.claims).toEqual([overall, good]);
  });
  it('rejects missing provenance and preserves partial claims as partial', () => {
    const bad = claim('BAD', 'C10', { evidenceIdentityKeys: ['UNKNOWN'], occurrenceIds: ['UNKNOWN-OCC'] });
    const partial = { ...bad, id: 'PARTIAL', status: 'PARTIAL' as const };
    const result = enforce(context(), [], [overall, bad, partial]);
    expect(result.limitations.map(l => l.code)).toEqual(['SOURCE_PROVENANCE_INCOMPLETE']);
    expect(result.claims).toEqual([overall, partial]);
    expect(result.limitations[0].preventsClaims).toEqual(['BAD']);
  });
  it('reports natal incompleteness without generating negative claims', () => {
    const c = context();
    const result = enforce(context({ availability: { ...c.availability, foundation: 'PARTIAL' } }), [],
      [overall, claim('FOUNDATION', 'C11', { kind: 'FOUNDATION' })]);
    expect(result.limitations.map(l => l.code)).toEqual(['NATAL_ASSESSMENT_PARTIAL']);
    expect(result.claims).toEqual([overall]);
  });
  it('is deterministic, immutable and does not mutate canonical inputs', () => {
    const c = context({ d10: null });
    const claims = [overall, claim('D10', 'C10')];
    const before = JSON.stringify({ c, claims });
    const first = enforce(c, [], claims);
    expect(enforce(c, [], claims)).toEqual(first);
    expect(JSON.stringify({ c, claims })).toBe(before);
    expect(Object.isFrozen(first.limitations)).toBe(true);
    expect(Object.isFrozen(first.limitations[0].preventsClaims)).toBe(true);
  });
});
