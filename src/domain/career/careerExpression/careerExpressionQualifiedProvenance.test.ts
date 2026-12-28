import { describe, expect, it, vi } from 'vitest';
import type { CareerMechanism, CareerMechanismCandidate } from '../careerMechanism';
import type { CareerExpressionCanonicalCandidate, CareerExpressionCanonicalResult, CareerExpressionCanonicalProvenance } from './careerExpressionTypes';
import { defaultCareerExpressionResolver } from './defaultCareerExpressionResolver';
import type { CareerExpressionQualificationAuthority, CareerExpressionQualificationAssessment } from './careerExpressionQualificationAuthority';
import { buildCareerExpressionCanonicalResult, validateCareerExpressionCanonicalResult } from './careerExpressionCanonicalBuilder';

// Test-only authority exercises a branch that remains unreachable in production.
// Do not add a rule to the real frozen qualification registry.
vi.mock('./careerExpressionQualificationRules', () => ({
  CAREER_EXPRESSION_QUALIFICATION_RULES: Object.freeze({
    TEST_ONLY_RULE: Object.freeze({
      ruleId: 'TEST_ONLY_RULE', expressionType: 'RESEARCH_WORK',
      requiredMechanismTypes: Object.freeze(['RESEARCH']),
      direction: 'SUPPORTED', strength: 'STRONG', authorityReference: 'SYNTHETIC_TEST_ONLY',
      criteria: Object.freeze([
        { criterionId: 'SUPPORT', kind: 'REQUIRED_SUPPORT' },
        { criterionId: 'COUNTER_CLEAR', kind: 'COUNTER_EVIDENCE_CLEARANCE' }
      ])
    }),
    TEST_SERVICE_A: Object.freeze({
      ruleId: 'TEST_SERVICE_A', expressionType: 'SERVICE_WORK', requiredMechanismTypes: ['SERVICE_EMPLOYMENT'],
      direction: 'SUPPORTED', strength: 'WEAK', authorityReference: 'SYNTHETIC_TEST_ONLY', criteria: []
    }),
    TEST_SERVICE_B: Object.freeze({
      ruleId: 'TEST_SERVICE_B', expressionType: 'SERVICE_WORK', requiredMechanismTypes: ['SERVICE_EMPLOYMENT'],
      direction: 'NEUTRAL', strength: 'MODERATE', authorityReference: 'SYNTHETIC_TEST_ONLY', criteria: []
    }),
    TEST_INVALID_WRITING: Object.freeze({
      ruleId: 'TEST_INVALID_WRITING', expressionType: 'WRITING_WORK', requiredMechanismTypes: ['WRITING'],
      direction: 'SUPPORTED', strength: 'STRONG', authorityReference: 'SYNTHETIC_TEST_ONLY', criteria: []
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

const resolved: CareerMechanism = {
  mechanismId: provenance.mechanismId, patternId: mechanism.patternId,
  mechanismType: mechanism.mechanismType, pathway: mechanism.pathway,
  status: 'QUALIFIED', participants: [], coreParticipants: [], supportingParticipants: [],
  challengingParticipants: [], explanation: mechanism.explanation,
  evidence: mechanism.evidence, provenance: mechanism.provenance
};

const assessment: CareerExpressionQualificationAssessment = {
  expressionId: base.expressionId, ruleId: 'TEST_ONLY_RULE',
  authorityReference: 'SYNTHETIC_TEST_ONLY', identityKey: provenance.identityKey,
  criteria: ['SUPPORT', 'COUNTER_CLEAR'].map(criterionId => ({
    criterionId, result: 'SATISFIED' as const,
    evidence: [{ candidateId: mechanism.candidateId, evidenceId: 'TEST_EVIDENCE' }]
  }))
};
const authority: CareerExpressionQualificationAuthority = {
  resolvedMechanisms: [{ candidateId: mechanism.candidateId, mechanism: resolved }],
  assessments: [assessment]
};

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

describe('CF03C qualified provenance validation (mocked authority only)', () => {
  it('accepts matching shared provenance without stripping a supplied resolved identity or authorizing rule', () => {
    const checked = validateCareerExpressionCanonicalResult(input(), [mechanism], authority);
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
    { mechanismId: '   ' },
    { mechanismId: 'OTHER_NONBLANK_ID' },
    { identityKey: 'INVENTED_IDENTITY' }
  ])('rejects tampered qualified provenance: %j', overrides => {
    const checked = validateCareerExpressionCanonicalResult(input(overrides), [mechanism], authority);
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

function build(qualificationAuthority?: CareerExpressionQualificationAuthority) {
  return buildCareerExpressionCanonicalResult({
    expressionAnalysis: analysis, mechanismCandidates: [mechanism], qualificationAuthority
  });
}

describe('CF03C independent qualification authority (synthetic software contracts only)', () => {
  it('constructs and independently revalidates qualification with all proofs', () => {
    const result = build(authority);
    const row = result.expressions[0];
    expect(row.qualificationStatus).toBe('QUALIFIED');
    expect(row.direction).toBe('SUPPORTED');
    expect(row.strength).toBe('STRONG');
    expect(row.qualification.provenance).toEqual(provenance);
    expect(row.trace).toContain('C8_QUALIFICATION_AUTHORITY_VERIFIED');
    expect(result.intelligence?.qualificationAvailability).toBe('AVAILABLE');
    expect(result.intelligence?.groups[0].members[0].blockers).toEqual([]);
    expect(validateCareerExpressionCanonicalResult(result, [mechanism], authority).valid).toBe(true);
    expect(validateCareerExpressionCanonicalResult(result, [mechanism]).valid).toBe(false);
  });

  it('registered rule plus candidate evidence is not authority', () => {
    const row = build().expressions[0];
    expect(row.qualificationStatus).toBe('UNRESOLVED');
    expect(row.trace).toContain('C8_QUALIFICATION_AUTHORITY_MISSING');
    expect(row.direction).toBe('UNAVAILABLE');
    expect(row.strength).toBe('UNAVAILABLE');
    expect(row.qualification.ruleIds).toEqual([]);
    const rejected = validateCareerExpressionCanonicalResult(input(), [mechanism]);
    expect(rejected.diagnostics).toContain('C8_QUALIFICATION_AUTHORITY_MISSING');
  });

  it.each(['REFINED', 'CANDIDATE', 'INSUFFICIENT_DATA'] as const)(
    'never treats %s as independently resolved authority', status => {
      const result = build({ ...authority, resolvedMechanisms: [{ candidateId: mechanism.candidateId,
        mechanism: { ...resolved, status } }] });
      expect(result.expressions[0].trace).toContain('C8_QUALIFICATION_AUTHORITY_INVALID');
      expect(result.expressions[0].qualificationStatus).toBe('UNRESOLVED');
    });

  it.each([
    { mechanismId: mechanism.candidateId },
    { mechanismId: '' },
    { patternId: 'OTHER_PATTERN' },
    { evidence: [] },
    { provenance: { ...resolved.provenance, evidenceIds: [] } }
  ])('rejects invalid resolved source linkage: %j', override => {
    const row = build({ ...authority, resolvedMechanisms: [{ candidateId: mechanism.candidateId,
      mechanism: { ...resolved, ...override } }] }).expressions[0];
    expect(row.trace).toContain('C8_QUALIFICATION_AUTHORITY_INVALID');
    expect(row.qualificationStatus).toBe('UNRESOLVED');
  });

  it.each([
    ['SERVICE_EMPLOYMENT', 'C8_QUALIFICATION_RULE_CONFLICT'],
    ['WRITING', 'C8_QUALIFICATION_RULE_INVALID']
  ] as const)('fails closed for invalid or competing %s registry entries', (mechanismType, diagnostic) => {
    const source: CareerMechanismCandidate = {
      ...mechanism, mechanismType, evidence: mechanism.evidence.map(item => ({ ...item, mechanismType }))
    };
    const mapped = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: [source] });
    const result = buildCareerExpressionCanonicalResult({ expressionAnalysis: mapped, mechanismCandidates: [source] });
    expect(result.expressions[0].trace).toContain(diagnostic);
    expect(result.expressions[0].qualificationStatus).toBe('UNRESOLVED');
  });

  it('does not synthesize identity when the assessment omits it', () => {
    const result = build({ ...authority, assessments: [{ ...assessment, identityKey: undefined }] });
    expect(result.expressions[0].qualificationStatus).toBe('QUALIFIED');
    expect(result.expressions[0].qualification.provenance?.identityKey).toBeUndefined();
  });

  it('rejects duplicated or competing authority rather than choosing a winner', () => {
    const inputs: CareerExpressionQualificationAuthority[] = [
      { ...authority, assessments: [assessment, assessment] },
      { ...authority, assessments: [assessment, { ...assessment, authorityReference: 'OTHER' }] },
      { ...authority, resolvedMechanisms: [...authority.resolvedMechanisms, ...authority.resolvedMechanisms] },
      { ...authority, resolvedMechanisms: [...authority.resolvedMechanisms,
        { candidateId: 'OTHER_SOURCE', mechanism: resolved }] }
    ];
    for (const item of inputs) {
      const row = build(item).expressions[0];
      expect(row.qualificationStatus).toBe('UNRESOLVED');
      expect(row.trace).toContain('C8_QUALIFICATION_AUTHORITY_CONFLICT');
    }
  });

  it('requires the registered approval reference and expression-specific assessment', () => {
    const wrong = build({ ...authority, assessments: [{ ...assessment, authorityReference: 'OTHER' }] });
    expect(wrong.expressions[0].trace).toContain('C8_QUALIFICATION_AUTHORITY_INVALID');
    const absent = build({ ...authority, assessments: [{ ...assessment, expressionId: 'OTHER' }] });
    expect(absent.expressions[0].trace).toContain('C8_QUALIFICATION_AUTHORITY_MISSING');
  });

  it('requires every criterion, including explicit counter-evidence clearance', () => {
    const row = build({ ...authority, assessments: [{ ...assessment,
      criteria: assessment.criteria.slice(0, 1) }] }).expressions[0];
    expect(row.trace).toContain('C8_QUALIFICATION_CRITERIA_UNRESOLVED');
    expect(row.qualificationStatus).toBe('UNRESOLVED');
  });

  it.each(['UNRESOLVED', 'NOT_SATISFIED'] as const)('does not promote a %s counter criterion', result => {
    const row = build({ ...authority, assessments: [{ ...assessment, criteria: assessment.criteria.map(item =>
      item.criterionId === 'COUNTER_CLEAR' ? { ...item, result } : item) }] }).expressions[0];
    expect(row.qualificationStatus).toBe(result === 'UNRESOLVED' ? 'UNRESOLVED' : 'CANDIDATE');
    expect(row.trace).toContain(result === 'UNRESOLVED'
      ? 'C8_QUALIFICATION_CRITERIA_UNRESOLVED' : 'C8_QUALIFICATION_CRITERIA_NOT_MET');
    expect(row.direction).toBe('UNAVAILABLE');
    expect(row.strength).toBe('UNAVAILABLE');
  });

  it('rejects proof IDs outside the exact mapped source inventory', () => {
    const row = build({ ...authority, assessments: [{ ...assessment, criteria: assessment.criteria.map(item => ({
      ...item, evidence: [{ candidateId: mechanism.candidateId, evidenceId: 'FOREIGN' }]
    })) }] }).expressions[0];
    expect(row.trace).toContain('C8_QUALIFICATION_AUTHORITY_INVALID');
    expect(row.qualificationStatus).toBe('UNRESOLVED');
  });

  it('revalidates direction and strength against the approved rule', () => {
    for (const overrides of [{ direction: 'NEUTRAL' as const }, { strength: 'WEAK' as const }]) {
      const original = input();
      const checked = validateCareerExpressionCanonicalResult({
        ...original, expressions: [{ ...original.expressions[0], ...overrides }]
      }, [mechanism], authority);
      expect(checked.valid).toBe(false);
      expect(checked.diagnostics).toContain('C8_QUALIFICATION_MATRIX_INVALID');
      expect(checked.result.expressions[0].direction).toBe('UNAVAILABLE');
      expect(checked.result.expressions[0].strength).toBe('UNAVAILABLE');
    }
  });

  it('requires every declared candidate even when multiple sources map to one expression', () => {
    const other: CareerMechanismCandidate = {
      ...mechanism, candidateId: 'TEST_CANDIDATE_2',
      evidence: mechanism.evidence.map(item => ({ ...item, evidenceId: 'TEST_EVIDENCE_2' })),
      provenance: { ...mechanism.provenance, evidenceIds: ['TEST_EVIDENCE_2'] }
    };
    const allSources = [mechanism, other];
    const combined = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: allSources });
    const expression = combined.expressions.find(item => item.expressionType === 'RESEARCH_WORK')!;
    expect(expression.sourceMechanismIds).toHaveLength(2);
    const combinedAssessment = { ...assessment, expressionId: expression.expressionId };
    const incomplete = buildCareerExpressionCanonicalResult({
      expressionAnalysis: combined, mechanismCandidates: allSources,
      qualificationAuthority: { ...authority, assessments: [combinedAssessment] }
    });
    expect(incomplete.expressions[0].trace).toContain('C8_QUALIFICATION_AUTHORITY_MISSING');
    const otherResolved: CareerMechanism = { ...resolved, mechanismId: 'TEST_RESOLVED_MECHANISM_2',
      evidence: other.evidence, provenance: other.provenance };
    const complete = buildCareerExpressionCanonicalResult({
      expressionAnalysis: combined, mechanismCandidates: allSources,
      qualificationAuthority: { assessments: [combinedAssessment],
        resolvedMechanisms: [...authority.resolvedMechanisms, { candidateId: other.candidateId, mechanism: otherResolved }] }
    });
    expect(complete.expressions[0].qualificationStatus).toBe('QUALIFIED');
    const expectedAnchor = expression.sourceMechanismIds[0] === mechanism.candidateId
      ? resolved.mechanismId : otherResolved.mechanismId;
    expect(complete.expressions[0].qualification.provenance?.mechanismId).toBe(expectedAnchor);
  });

  it('does not change qualification with criterion input ordering', () => {
    const permuted = { ...authority, assessments: [{ ...assessment, criteria: [...assessment.criteria].reverse() }] };
    expect(build(permuted)).toEqual(build(authority));
  });
});
