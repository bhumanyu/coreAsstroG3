import { describe, expect, it } from 'vitest';
import type { AiContext } from '../../types/aiContextTypes';
import { buildSelectedExplanationContext } from '../buildSelectedExplanationContext';
import { buildExplanationContext, InsufficientExplanationSelectionError } from '../../context/buildExplanationContext';

const empty = {
  evidence: [], domainInterpretations: [], lifeThemes: [], dasha: { interpretation: null },
} as unknown as AiContext;
const versions = { ruleVersion: 'synthetic-rule', interpretationPolicyVersion: 'synthetic-policy' };

describe('DES-02C2 orchestration and facade', () => {
  it('returns INSUFFICIENT without a graph when a required canonical source is absent', () => {
    const result = buildSelectedExplanationContext(empty, 'CAREER_ANALYSIS', versions);
    expect(result.outcome).toBe('INSUFFICIENT');
    expect('explanationContext' in result).toBe(false);
    expect(result.selection.outcome).toBe('INSUFFICIENT');
  });

  it('throws a typed compatibility error rather than returning an insufficient graph', () => {
    expect(() => buildExplanationContext(empty, 'CAREER_ANALYSIS', versions))
      .toThrow(InsufficientExplanationSelectionError);
  });

  it('does not convert deprecated 60-finding cap into selector capacity', () => {
    const a = buildSelectedExplanationContext(empty, 'GENERAL_QUERY', versions);
    const b = buildExplanationContext(empty, 'GENERAL_QUERY', {
      ...versions, maxSupplementalEvidence: 0,
    });
    expect(a.outcome).toBe('READY');
    if (a.outcome === 'READY') {
      expect(b.findings).toEqual(a.explanationContext.findings);
    }
  });
});
