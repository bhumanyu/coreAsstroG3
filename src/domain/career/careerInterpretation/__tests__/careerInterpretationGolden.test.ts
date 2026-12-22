import { describe, expect, it } from 'vitest';
import { buildCareerIntegratedInterpretation, buildSafePartialInterpretation } from '../careerIntegratedInterpretation';
import { buildCareerInterpretationContext } from '../careerInterpretationContext';
import { validateCareerIntegratedInterpretation } from '../careerInterpretationValidator';
import type { CareerInterpretationInput } from '../careerInterpretationTypes';

type C11 = NonNullable<CareerInterpretationInput['canonicalC11']>;
type C8 = NonNullable<CareerInterpretationInput['canonicalC8']>;
type C9 = NonNullable<CareerInterpretationInput['canonicalC9']>;
type C10 = NonNullable<CareerInterpretationInput['canonicalD10']>;
function fixture(status: C11['finalStatus'], natal: C11['natalDirection'],
  expression: 'COMPLETE' | 'PARTIAL' | 'CANDIDATE' | 'MISSING',
  d10: 'SUPPORT' | 'CHALLENGE' | 'PARTIAL' | 'MISSING',
  activation: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'PARTIAL'): CareerInterpretationInput {
  const direction = status === 'SUPPORTED' ? 'SUPPORT' : status === 'CHALLENGED' ? 'CHALLENGE' : 'MIXED';
  const c11 = { finalStatus: status, finalDirection: direction, finalStrength: 'STRONG', confidence: 'HIGH',
    natalDirection: natal, natalStrength: 'STRONG', confidenceCoverage: { status: 'COMPLETE' },
    timingStatus: 'ACTIVE', currentPressure: 'LOW', evidenceIds: ['D10:E1'],
    evidenceIntegrity: { complete: true, resolvedIdentities: ['D10:E1'], unresolvedIds: [], duplicateIds: [], malformedIds: [] }
  } as unknown as C11;
  const c8 = expression === 'MISSING' ? null : { status: expression === 'PARTIAL' ? 'PARTIAL' : 'COMPLETE',
    expressions: [{ expressionId: 'EX1', qualificationStatus: expression === 'CANDIDATE' ? 'CANDIDATE' : 'QUALIFIED',
      sourceMechanismIds: ['M1'], evidence: [{ evidenceId: 'C8:E1' }] }] } as unknown as C8;
  const period = { assessment: { completeness: activation === 'PARTIAL' ? 'PARTIAL' : 'FULL' } };
  const c9 = { semanticStatus: activation === 'SUPPORT' ? 'SUPPORTIVE' : activation === 'CHALLENGE' ? 'CHALLENGING' : activation,
    overallEffect: activation === 'SUPPORT' ? 'ACTIVATES' : activation === 'CHALLENGE' ? 'CHALLENGES' : 'PARTIALLY_ACTIVATES',
    md: period, ad: period, pd: period, resolutionStatus: 'RESOLVED', dominantLevel: 'MD', evidence: []
  } as unknown as C9;
  const c10 = d10 === 'MISSING' ? null : { availability: 'AVAILABLE',
    d10Effect: d10 === 'PARTIAL' ? 'INSUFFICIENT_DATA' : d10 === 'CHALLENGE' ? 'WEAKENS' : 'REINFORCES',
    relationship: d10 === 'CHALLENGE' ? 'MODIFIES' : 'REINFORCES', natalPromisePreserved: true,
    natalDirection: natal, natalStrength: 'STRONG', expressionQualifications: [], evidence: [{ identityKey: 'D10:E1' }]
  } as unknown as C10;
  return { canonicalC11: c11, canonicalC8: c8, canonicalC9: c9, canonicalD10: c10,
    accounting: [{ identityKey: 'D10:E1', sourceIds: ['O1'], occurrenceCount: 1 }] };
}
const scenarios = [
  { id: 'P4-001', input: fixture('SUPPORTED', 'SUPPORT', 'COMPLETE', 'SUPPORT', 'SUPPORT'), headline: 'supportive' },
  { id: 'P4-002', input: fixture('MIXED', 'SUPPORT', 'PARTIAL', 'CHALLENGE', 'PARTIAL'), headline: 'mixed' },
  { id: 'P4-003', input: fixture('MIXED', 'MIXED', 'PARTIAL', 'SUPPORT', 'MIXED'), headline: 'mixed' },
  { id: 'P4-004', input: fixture('CHALLENGED', 'CHALLENGE', 'PARTIAL', 'SUPPORT', 'CHALLENGE'), headline: 'challenging' },
  { id: 'P4-005', input: fixture('SUPPORTED', 'SUPPORT', 'MISSING', 'MISSING', 'SUPPORT'), headline: 'supportive' },
  { id: 'P4-006', input: fixture('MIXED', 'MIXED', 'CANDIDATE', 'PARTIAL', 'PARTIAL'), headline: 'mixed' },
  { id: 'P4-007', input: { ...fixture('SUPPORTED', 'SUPPORT', 'COMPLETE', 'SUPPORT', 'SUPPORT'), canonicalC11: null }, headline: 'unavailable' },
  { id: 'P4-008', input: fixture('MIXED', 'SUPPORT', 'COMPLETE', 'CHALLENGE', 'CHALLENGE'), headline: 'mixed' }
];
describe('P4-06 golden interpretation scenarios (projection contract fixtures)', () => {
  it.each(scenarios)('$id preserves canonical authority and deterministic narrative', ({ input, headline }) => {
    const before = JSON.stringify(input);
    const result = buildCareerIntegratedInterpretation(input);
    expect(result.diagnostics).not.toContain('P4_DETERMINISTIC_FALLBACK_USED');
    expect(result.canonicalConclusion).toBe(input.canonicalC11);
    expect(result.expression).toBe(input.canonicalC8);
    expect(result.activation).toBe(input.canonicalC9);
    expect(result.d10).toBe(input.canonicalD10);
    expect(result.narrative.headline).toContain(headline);
    expect(result.narrative.sections[0].sectionId).toBe('OVERALL');
    expect(validateCareerIntegratedInterpretation(buildCareerInterpretationContext(input), result).valid).toBe(true);
    if (input.canonicalC11) {
      const overall = result.claims.find(c => c.kind === 'OVERALL_CONCLUSION');
      expect(overall?.parameters.finalStatus).toBe(input.canonicalC11.finalStatus);
      expect(overall?.parameters.finalDirection).toBe(input.canonicalC11.finalDirection);
      expect(overall?.parameters.finalStrength).toBe(input.canonicalC11.finalStrength);
      expect(result.foundation?.natalStrength).toBe(input.canonicalC11.natalStrength);
    } else expect(result.claims).toEqual([]);
    if (!input.canonicalD10) expect(result.limitations.map(l => l.code)).toContain('D10_UNAVAILABLE');
    if (input.canonicalC9?.semanticStatus === 'PARTIAL') expect(result.limitations.map(l => l.code)).toContain('DASHA_ACTIVATION_INCOMPLETE');
    expect(buildCareerIntegratedInterpretation(input)).toEqual(result);
    expect(JSON.stringify(input)).toBe(before);
  });
  it('rejects a tampered narrative and preserves C11 in safe fallback', () => {
    const input = scenarios[0].input;
    const result = buildCareerIntegratedInterpretation(input);
    const checked = validateCareerIntegratedInterpretation(buildCareerInterpretationContext(input),
      { ...result, narrative: { ...result.narrative, headline: 'Guaranteed promotion' } });
    expect(checked.valid).toBe(false);
    expect(checked.diagnostics).toContain('P4_NARRATIVE_CONTRADICTION');
    const safe = buildSafePartialInterpretation(input, checked.diagnostics);
    expect(safe.canonicalConclusion).toBe(input.canonicalC11);
    expect(safe.claims).toEqual([]);
    expect(safe.diagnostics).toContain('P4_DETERMINISTIC_FALLBACK_USED');
  });
});
