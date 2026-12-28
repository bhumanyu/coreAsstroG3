import { describe, expect, it, vi } from 'vitest';
import type { CareerMechanismCandidate } from '../careerMechanism';
import type { CareerExpressionCanonicalCandidate, CareerExpressionCanonicalResult, CareerExpressionCanonicalProvenance } from './careerExpressionTypes';
import { defaultCareerExpressionResolver } from './defaultCareerExpressionResolver';
import { validateCareerExpressionCanonicalResult } from './careerExpressionCanonicalBuilder';

// Test-only authority exercises a branch that remains unreachable in production.
// Do not add a rule to the real frozen qualification registry.
vi.mock('./careerExpressionQualificationRules', () => ({
  CAREER_EXPRESSION_QUALIFICATION_RULES: Object.freeze({
    TEST_ONLY_RULE: Object.freeze({
      ruleId: 'TEST_ONLY_RULE', expressionType: 'RESEARCH_WORK',
      requiredMechanismTypes: Object.freeze(['RESEARCH']),
      direction: 'SUPPORTED', strength: 'STRONG', authorityReference: 'SYNTHETIC_TEST_ONLY'
    })
  })
}));

const mechanism: CareerMechanismCandidate = Object.freeze({
  candidateId: 'TEST_CANDIDATE', patternId: 'TEST_PATTERN', mechanismType: 'RESEARCH', pathway: 'PATTERN',
  explanation: 'synthetic source',
  evidence: Object.freeze([Object.freeze({
    evidenceId: 'TEST_EVIDENCE', mechanismType: 'RESEARCH', source: 'PATTERN', role: 'ESTABLISHING',
    patternId: 'TEST_PATTERN', participantIds: Object.freeze([]), relationshipIds: Object.freeze([]),
    explanation: 'synthetic source'
  } as const)]),
  provenance: Object.freeze({
    patternIds: Object.freeze(['TEST_PATTERN']), relationshipIds: Object.freeze([]),
    participantIds: Object.freeze([]), evidenceIds: Object.freeze(['TEST_EVIDENCE']),
    sourceStages: Object.freeze(['PATTERN'] as const)
  })
});

const analysis = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: [mechanism] });
const base = analysis.expressions[0]!;
const provenance = Object.freeze({
  candidateId: mechanism.candidateId,
  mechanismId: 'TEST_RESOLVED_MECHANISM', sourceMechanismIds: base.sourceMechanismIds,
  ruleIds: Object.freeze(['TEST_ONLY_RULE']), sourceEvidenceIds: Object.freeze(['TEST_EVIDENCE']),
  participantIds: Object.freeze([]), identityKey: 'TEST_OPTIONAL_IDENTITY'
});

function input(provenanceOverrides: Partial<CareerExpressionCanonicalProvenance> = {}): CareerExpressionCanonicalResult {
  const qualified: CareerExpressionCanonicalCandidate = {
    ...base, qualificationStatus: 'QUALIFIED', direction: 'SUPPORTED', strength: 'STRONG',
    qualification: {
      qualificationStatus: 'QUALIFIED', ruleIds: ['TEST_ONLY_RULE'],
      provenance: { ...provenance, ...provenanceOverrides, mechanismId: provenanceOverrides.mechanismId ?? provenance.mechanismId }
    },
    trace: ['TEST_ONLY']
  };
  return { ...analysis, expressions: [qualified] };
}

describe('CF03B-R3 qualified provenance validation (mocked authority only)', () => {
  it('accepts matching shared provenance without stripping a supplied resolved identity or authorizing rule', () => {
    const checked = validateCareerExpressionCanonicalResult(input(), [mechanism]);
    expect(checked.valid).toBe(true);
    expect(checked.result.expressions[0].qualificationStatus).toBe('QUALIFIED');
    expect(checked.result.expressions[0].qualification.provenance).toEqual(provenance);
  });

  it.each([
    { candidateId: 'FOREIGN_CANDIDATE' },
    { sourceMechanismIds: ['FOREIGN_MECHANISM'] },
    { sourceEvidenceIds: ['FOREIGN_EVIDENCE'] },
    { participantIds: ['FOREIGN_PARTICIPANT'] },
    { ruleIds: ['FOREIGN_RULE'] },
    { mechanismId: '   ' }
  ])('rejects tampered qualified provenance: %j', overrides => {
    const checked = validateCareerExpressionCanonicalResult(input(overrides), [mechanism]);
    expect(checked.valid).toBe(false);
    expect(checked.diagnostics).toContain('C8_SOURCE_PROVENANCE_INVALID');
    const repaired = checked.result.expressions[0];
    expect(repaired.qualificationStatus).toBe('CANDIDATE');
    expect(repaired.qualification.ruleIds).toEqual([]);
    expect(repaired.direction).toBe('UNAVAILABLE');
    expect(repaired.strength).toBe('UNAVAILABLE');
    expect(repaired.qualification.provenance?.mechanismId).toBeUndefined();
  });
});
