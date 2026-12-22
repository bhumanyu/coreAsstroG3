import { describe, expect, it } from 'vitest';
import { resolveCareerDashaSemanticStatus, type ResolveCareerDashaSemanticStatusInput } from './careerDashaSemanticStatus';
import type { CareerDashaSemanticStatus } from './careerDashaCanonicalTypes';

const base: ResolveCareerDashaSemanticStatusInput = {
  effect: 'ACTIVATES' as const,
  direction: 'SUPPORT' as const,
  completeness: 'FULL' as const,
  resolutionStatus: 'RESOLVED' as const,
  expressionAnalysisStatus: 'EXECUTED' as const
};

describe('resolveCareerDashaSemanticStatus', () => {
  const cases: readonly (readonly [ResolveCareerDashaSemanticStatusInput, CareerDashaSemanticStatus])[] = [
    [{ ...base, effect: null }, 'UNAVAILABLE'],
    [{ ...base, resolutionStatus: 'UNAVAILABLE' }, 'UNAVAILABLE'],
    [{ ...base, completeness: 'UNAVAILABLE' }, 'UNAVAILABLE'],
    [{ ...base, completeness: 'PARTIAL' }, 'PARTIAL'],
    [{ ...base, expressionAnalysisStatus: 'PARTIAL' }, 'PARTIAL'],
    [{ ...base, expressionAnalysisStatus: 'FAILED' }, 'PARTIAL'],
    [{ ...base, expressionAnalysisStatus: 'UNAVAILABLE' }, 'PARTIAL'],
    [{ ...base, effect: 'UNKNOWN' }, 'INSUFFICIENT'],
    [{ ...base, effect: 'INSUFFICIENT_DATA' }, 'INSUFFICIENT'],
    [{ ...base, resolutionStatus: 'NOT_ASSESSED' }, 'INSUFFICIENT'],
    [{ ...base, direction: 'UNAVAILABLE' }, 'INSUFFICIENT'],
    [{ ...base, effect: 'PARTIALLY_ACTIVATES', direction: 'MIXED' }, 'MIXED'],
    [{ ...base, effect: 'ACTIVATES', direction: 'SUPPORT' }, 'SUPPORTIVE'],
    [{ ...base, effect: 'CHALLENGES', direction: 'CHALLENGE' }, 'CHALLENGING'],
    [{ ...base, effect: 'DOES_NOT_ACTIVATE', direction: 'NEUTRAL' }, 'NEUTRAL']
  ];

  it.each(cases)('maps canonical state to %s', (input, expected) => {
    expect(resolveCareerDashaSemanticStatus(input)).toBe(expected);
  });

  it('does not treat executed expression analysis with zero expressions as unavailable', () => {
    expect(resolveCareerDashaSemanticStatus(base)).toBe('SUPPORTIVE');
  });
});
