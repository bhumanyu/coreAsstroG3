import { describe, expect, it } from 'vitest';
import type {
  CareerExpressionCanonicalCandidate,
  CareerExpressionCanonicalResult
} from './careerExpressionTypes';
import type { CareerMechanismCandidate } from '../careerMechanism';
import { defaultCareerExpressionResolver } from './defaultCareerExpressionResolver';
import {
  buildCareerExpressionCanonicalResult,
  validateCareerExpressionCanonicalResult
} from './careerExpressionCanonicalBuilder';
import { CAREER_EXPRESSION_QUALIFICATION_RULES, getCareerExpressionQualificationRule } from './careerExpressionQualificationRules';

function mechanism(
  candidateId = 'MECH_CANDIDATE_1',
  evidenceIds: readonly string[] = ['MECH_EVIDENCE_1']
): CareerMechanismCandidate {
  const evidence = Object.freeze(evidenceIds.map(evidenceId => Object.freeze({
    evidenceId,
    mechanismType: 'RESEARCH' as const,
    source: 'PATTERN' as const,
    role: 'ESTABLISHING' as const,
    participantIds: Object.freeze([]),
    relationshipIds: Object.freeze([]),
    patternId: 'PATTERN_1',
    explanation: 'fixture'
  })));
  return Object.freeze({
    candidateId,
    patternId: 'PATTERN_1',
    mechanismType: 'RESEARCH',
    pathway: 'PATTERN',
    evidence,
    provenance: Object.freeze({
      patternIds: Object.freeze(['PATTERN_1']),
      relationshipIds: Object.freeze([]),
      houseIds: Object.freeze([10]),
      participantIds: Object.freeze([]),
      evidenceIds: Object.freeze([...evidenceIds]),
      sourceStages: Object.freeze(['PATTERN'] as const)
    }),
    explanation: 'fixture'
  });
}

function legacyAnalysis(mechanisms: readonly CareerMechanismCandidate[]) {
  return defaultCareerExpressionResolver.resolve({
    careerMechanismCandidates: mechanisms
  });
}

function built(mechanisms: readonly CareerMechanismCandidate[] = [mechanism()]) {
  return buildCareerExpressionCanonicalResult({
    expressionAnalysis: legacyAnalysis(mechanisms),
    mechanismCandidates: mechanisms
  });
}

function resultWith(
  base: CareerExpressionCanonicalResult,
  expressions: readonly CareerExpressionCanonicalCandidate[]
): CareerExpressionCanonicalResult {
  return Object.freeze({ ...base, expressions: Object.freeze([...expressions]) });
}

function qualifiedFixture(
  base: CareerExpressionCanonicalCandidate,
  ruleIds: readonly string[] = ['UNKNOWN_QUALIFICATION_RULE']
): CareerExpressionCanonicalCandidate {
  const provenance = Object.freeze({
    candidateId: base.sourceMechanismIds[0] ?? 'MECH_CANDIDATE_1',
    mechanismId: 'RESOLVED_MECHANISM_1',
    sourceMechanismIds: Object.freeze([...base.sourceMechanismIds]),
    ruleIds: Object.freeze([...ruleIds]),
    sourceEvidenceIds: Object.freeze(base.evidence.flatMap(item => item.sourceEvidenceIds)),
    participantIds: Object.freeze([])
  });
  return Object.freeze({
    ...base,
    qualificationStatus: 'QUALIFIED',
    direction: 'SUPPORTED',
    strength: 'STRONG',
    qualification: Object.freeze({
      qualificationStatus: 'QUALIFIED',
      ruleIds: Object.freeze([...ruleIds]),
      provenance
    }),
    trace: Object.freeze([...base.trace, 'TEST_QUALIFIED'])
  });
}

describe('P4-06-FIX-02 canonical C8 qualification matrix', () => {
  it('C8Q-001 — no unaudited authority is shipped as a qualified rule', () => {
    expect(Object.isFrozen(CAREER_EXPRESSION_QUALIFICATION_RULES)).toBe(true);
    expect(Object.keys(CAREER_EXPRESSION_QUALIFICATION_RULES)).toEqual([]);
    expect(getCareerExpressionQualificationRule('toString')).toBeUndefined();
    expect(built().expressions[0]?.qualificationStatus).toBe('CANDIDATE');
  });

  it('CF03C — supplying an authority inventory cannot bypass the empty production registry', () => {
    const source = mechanism();
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: legacyAnalysis([source]), mechanismCandidates: [source],
      qualificationAuthority: { resolvedMechanisms: [], assessments: [] }
    });
    expect(result).toEqual(built([source]));
    expect(result.expressions[0].trace).toContain('C8_QUALIFICATION_RULE_UNAVAILABLE');
  });

  it('C8Q-002 — mechanism mapping alone remains CANDIDATE', () => {
    const candidate = built().expressions[0];
    expect(candidate.qualificationStatus).toBe('CANDIDATE');
    expect(candidate.qualification.ruleIds).toEqual([]);
  });

  it('C8Q-003 — missing source mechanism resolves to UNRESOLVED', () => {
    const source = mechanism();
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: legacyAnalysis([source]),
      mechanismCandidates: []
    });
    expect(result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(result.expressions[0]?.trace).toContain('C8_SOURCE_MECHANISM_UNRESOLVED');
  });

  it('CF03B-R1 — missing declared source with nonempty evidence returns a diagnostic in both paths', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const missing = mechanism('MECH_B', ['EVIDENCE_B']);
    const analysis = legacyAnalysis([first, missing]);
    expect(analysis.expressions[0].evidence.length).toBeGreaterThan(0);
    expect(analysis.expressions[0].sourceMechanismIds).toContain(missing.candidateId);

    const rebuilt = buildCareerExpressionCanonicalResult({
      expressionAnalysis: analysis, mechanismCandidates: [first]
    });
    expect(rebuilt.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(rebuilt.expressions[0]?.trace).toContain('C8_SOURCE_MECHANISM_UNRESOLVED');

    const valid = built([first, missing]);
    const checked = validateCareerExpressionCanonicalResult(valid, [first]);
    expect(checked.valid).toBe(false);
    expect(checked.diagnostics).toContain('C8_SOURCE_MECHANISM_UNRESOLVED');
    expect(checked.result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(checked.rejectedExpressionIds).toEqual([valid.expressions[0].expressionId]);
  });

  it('C8Q-004 — missing source evidence resolves to UNRESOLVED', () => {
    const source = mechanism('MECH_CANDIDATE_1', []);
    const result = built([source]);
    expect(result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(result.expressions[0]?.trace).toContain('C8_SOURCE_EVIDENCE_MISSING');
  });

  it('C8Q-005 — an explicitly NOT_APPLICABLE canonical record obeys the frozen matrix', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate = base.expressions[0]!;
    const notApplicable: CareerExpressionCanonicalCandidate = Object.freeze({
      ...candidate,
      qualificationStatus: 'NOT_APPLICABLE',
      direction: 'UNAVAILABLE',
      strength: 'UNAVAILABLE',
      qualification: Object.freeze({
        qualificationStatus: 'NOT_APPLICABLE',
        ruleIds: Object.freeze([])
      }),
      trace: Object.freeze([...candidate.trace, 'TEST_NOT_APPLICABLE'])
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [notApplicable]), [source]);
    expect(checked.valid).toBe(true);
    expect(checked.result.expressions[0].qualificationStatus).toBe('NOT_APPLICABLE');
  });

  it('C8Q-006 — competing unauthorised qualification claims cannot become qualified', () => {
    const source = mechanism();
    const base = built([source]);
    const checked = validateCareerExpressionCanonicalResult(
      resultWith(base, [qualifiedFixture(base.expressions[0]!, ['UNKNOWN_A', 'UNKNOWN_B'])]),
      [source]
    );
    expect(checked.valid).toBe(false);
    expect(checked.result.expressions[0].qualificationStatus).toBe('CANDIDATE');
  });

  it('CF03B-R3 — inherited object properties are not registered qualification authority', () => {
    const source = mechanism();
    const base = built([source]);
    for (const id of ['toString', '__proto__', 'constructor']) {
      const checked = validateCareerExpressionCanonicalResult(
        resultWith(base, [qualifiedFixture(base.expressions[0], [id])]), [source]
      );
      expect(checked.diagnostics).toContain('C8_QUALIFICATION_RULE_UNKNOWN');
      expect(checked.result.expressions[0].qualificationStatus).toBe('CANDIDATE');
    }
  });

  it('C8Q-007 — unknown qualification rule is rejected', () => {
    const source = mechanism();
    const base = built([source]);
    const checked = validateCareerExpressionCanonicalResult(
      resultWith(base, [qualifiedFixture(base.expressions[0]!)]),
      [source]
    );
    expect(checked.diagnostics).toContain('C8_QUALIFICATION_RULE_UNKNOWN');
  });

  it('C8Q-008 — QUALIFIED with no rule IDs is reconstructed fresh', () => {
    const source = mechanism();
    const base = built([source]);
    const malformed = qualifiedFixture(base.expressions[0]!, []);
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [malformed]), [source]);
    const repaired = checked.result.expressions[0];
    expect(repaired.qualificationStatus).toBe('CANDIDATE');
    expect(repaired.qualification.ruleIds).toEqual([]);
    expect(repaired.direction).toBe('UNAVAILABLE');
    expect(repaired.strength).toBe('UNAVAILABLE');
  });

  it('C8Q-009 — rejected QUALIFIED never retains a stale resolved mechanism rule payload', () => {
    const source = mechanism();
    const base = built([source]);
    const checked = validateCareerExpressionCanonicalResult(
      resultWith(base, [qualifiedFixture(base.expressions[0]!)]),
      [source]
    );
    expect(checked.result.expressions[0].qualification.qualificationStatus).toBe('CANDIDATE');
    expect(checked.result.expressions[0].qualification.ruleIds).toEqual([]);
  });

  it('C8Q-010 — fabricated source evidence identity is unresolved', () => {
    const source = mechanism();
    const analysis = legacyAnalysis([source]);
    const expression = analysis.expressions[0]!;
    const tamperedAnalysis = Object.freeze({
      ...analysis,
      expressions: Object.freeze([
        Object.freeze({
          ...expression,
          evidence: Object.freeze(expression.evidence.map(item => Object.freeze({
            ...item,
            sourceEvidenceIds: Object.freeze(['FABRICATED_EVIDENCE'])
          })))
        })
      ])
    });
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: tamperedAnalysis,
      mechanismCandidates: [source]
    });
    expect(result.expressions[0].qualificationStatus).toBe('UNRESOLVED');
    expect(result.expressions[0].trace).toContain('C8_SOURCE_EVIDENCE_INVALID');
  });

  it('C8Q-011 — CANDIDATE with directional assessment is rejected', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate = base.expressions[0]!;
    const malformed: CareerExpressionCanonicalCandidate = Object.freeze({
      ...candidate,
      direction: 'SUPPORTED'
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [malformed]), [source]);
    expect(checked.diagnostics).toContain('C8_QUALIFICATION_MATRIX_INVALID');
    expect(checked.result.expressions[0].direction).toBe('UNAVAILABLE');
  });

  it('C8Q-012 — CANDIDATE with strength is rejected', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate = base.expressions[0]!;
    const malformed: CareerExpressionCanonicalCandidate = Object.freeze({
      ...candidate,
      strength: 'STRONG'
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [malformed]), [source]);
    expect(checked.result.expressions[0].strength).toBe('UNAVAILABLE');
  });

  it('C8Q-013 — QUALIFIED with unavailable strength is rejected', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate: CareerExpressionCanonicalCandidate = Object.freeze({
      ...qualifiedFixture(base.expressions[0]!),
      strength: 'UNAVAILABLE'
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [candidate]), [source]);
    expect(checked.diagnostics).toContain('C8_QUALIFICATION_MATRIX_INVALID');
  });

  it('C8Q-014 — QUALIFIED with unavailable direction is rejected', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate: CareerExpressionCanonicalCandidate = Object.freeze({
      ...qualifiedFixture(base.expressions[0]!),
      direction: 'UNAVAILABLE'
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [candidate]), [source]);
    expect(checked.diagnostics).toContain('C8_QUALIFICATION_MATRIX_INVALID');
  });

  it('C8Q-015 — duplicate expression identity is diagnosed', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate = base.expressions[0]!;
    const checked = validateCareerExpressionCanonicalResult(
      resultWith(base, [candidate, candidate]),
      [source]
    );
    expect(checked.valid).toBe(true);
    expect(checked.rejectedExpressionIds).toEqual([]);
    expect(checked.result.intelligence?.rejectedExpressionIds).toEqual([]);
    expect(checked.diagnostics).toContain('C8_DUPLICATE_EXPRESSION_ID');
    expect(checked.result.expressions).toEqual([candidate]);
  });

  it('C8Q-016 — multiple source mechanisms preserve source provenance', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const second = mechanism('MECH_B', ['EVIDENCE_B']);
    const result = built([first, second]);
    const research = result.expressions.find(item => item.expressionType === 'RESEARCH_WORK')!;
    expect(research.sourceMechanismIds).toEqual(['MECH_A', 'MECH_B']);
    expect(research.qualification.provenance?.sourceEvidenceIds).toEqual(['EVIDENCE_A', 'EVIDENCE_B']);
  });

  it('C8Q-017 — one invalid expression does not discard valid siblings', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const second = mechanism('MECH_B', ['EVIDENCE_B']);
    const analysis = legacyAnalysis([first, second]);
    const expression = analysis.expressions[0]!;
    const splitAnalysis = Object.freeze({
      ...analysis,
      expressions: Object.freeze([
        Object.freeze({ ...legacyAnalysis([first]).expressions[0]!, expressionId: 'VALID' }),
        Object.freeze({ ...expression, expressionId: 'INVALID', sourceMechanismIds: Object.freeze(['MISSING']) })
      ])
    });
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: splitAnalysis,
      mechanismCandidates: [first, second]
    });
    expect(result.expressions.find(item => item.expressionId === 'VALID')?.qualificationStatus).toBe('CANDIDATE');
    expect(result.expressions.find(item => item.expressionId === 'INVALID')?.qualificationStatus).toBe('UNRESOLVED');
  });

  it('C8Q-018 — absent semantic identityKey stays absent', () => {
    const provenance = built().expressions[0]?.qualification.provenance;
    expect(provenance && Object.prototype.hasOwnProperty.call(provenance, 'identityKey')).toBe(false);
  });

  it('C8Q-019 — repeated evidence cannot inflate unavailable candidate strength', () => {
    const source = mechanism('MECH_CANDIDATE_1', ['E1', 'E1']);
    const result = built([source]);
    expect(result.expressions[0].strength).toBe('UNAVAILABLE');
    expect(result.expressions[0].qualificationStatus).not.toBe('QUALIFIED');
  });

  it('C8Q-020 — conflicting/untrusted source material does not create directional qualification', () => {
    const result = built([mechanism()]);
    expect(result.expressions[0].direction).toBe('UNAVAILABLE');
    expect(result.expressions[0].strength).toBe('UNAVAILABLE');
  });

  it('C8Q-021 — composite expression retains every source mechanism type without auto-qualification', () => {
    const research = mechanism('RESEARCH_1', ['E_RESEARCH']);
    const specialized: CareerMechanismCandidate = Object.freeze({
      ...mechanism('KNOWLEDGE_1', ['E_KNOWLEDGE']),
      mechanismType: 'SPECIALIZED_KNOWLEDGE',
      evidence: Object.freeze([Object.freeze({
        evidenceId: 'E_KNOWLEDGE',
        mechanismType: 'SPECIALIZED_KNOWLEDGE',
        source: 'PATTERN',
        role: 'ESTABLISHING',
        participantIds: Object.freeze([]),
        relationshipIds: Object.freeze([]),
        patternId: 'PATTERN_1',
        explanation: 'fixture'
      })])
    });
    const result = built([research, specialized]);
    const composite = result.expressions.find(item => item.expressionType === 'ANALYTICAL_SPECIALIZED_WORK')!;
    expect(composite.mechanismTypes).toEqual(['RESEARCH', 'SPECIALIZED_KNOWLEDGE']);
    expect(composite.qualificationStatus).toBe('CANDIDATE');
  });

  it('C8Q-022 — missing optional 10H/10L refinement is not negative qualification evidence', () => {
    const result = built();
    expect(result.status).toBe('PARTIAL');
    expect(result.expressions[0].qualificationStatus).toBe('CANDIDATE');
  });

  it('C8Q-023 — empty analysis preserves explicit insufficient coverage', () => {
    const result = built([]);
    expect(result.status).toBe('INSUFFICIENT_DATA');
    expect(result.expressions).toEqual([]);
  });

  it('C8Q-024 — repeated execution is deterministic', () => {
    const source = mechanism();
    const analysis = legacyAnalysis([source]);
    const a = buildCareerExpressionCanonicalResult({ expressionAnalysis: analysis, mechanismCandidates: [source] });
    const b = buildCareerExpressionCanonicalResult({ expressionAnalysis: analysis, mechanismCandidates: [source] });
    expect(b).toEqual(a);
  });

  it('CF03A-001 — evidence from an existing but undeclared mechanism is unresolved', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const second = mechanism('MECH_B', ['EVIDENCE_B']);
    const analysis = legacyAnalysis([first, second]);
    const expression = analysis.expressions[0]!;
    const altered = Object.freeze({
      ...analysis,
      expressions: Object.freeze([Object.freeze({
        ...expression,
        sourceMechanismIds: Object.freeze(['MECH_A'])
      })])
    });
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: altered,
      mechanismCandidates: [first, second]
    });
    expect(result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(result.expressions[0]?.trace).toContain('C8_SOURCE_MECHANISM_UNRESOLVED');
    expect(result.expressions[0]?.direction).toBe('UNAVAILABLE');
    expect(result.expressions[0]?.strength).toBe('UNAVAILABLE');
  });

  it('CF03A-002 — every declared source must have its own linked evidence', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const second = mechanism('MECH_B', ['EVIDENCE_B']);
    const analysis = legacyAnalysis([first, second]);
    const expression = analysis.expressions[0]!;
    const altered = Object.freeze({
      ...analysis,
      expressions: Object.freeze([Object.freeze({
        ...expression,
        evidence: Object.freeze(expression.evidence.filter(item => item.sourceMechanismId === 'MECH_A'))
      })])
    });
    const result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: altered,
      mechanismCandidates: [first, second]
    });
    expect(result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(result.expressions[0]?.trace).toContain('C8_SOURCE_EVIDENCE_MISSING');
    expect(result.expressions[0]?.qualification.ruleIds).toEqual([]);
  });

  it('CF03A-003 — direct canonical validation rejects dangling source evidence even with a valid matrix', () => {
    const source = mechanism();
    const base = built([source]);
    const candidate = base.expressions[0]!;
    const tampered = Object.freeze({
      ...candidate,
      evidence: Object.freeze(candidate.evidence.map(item => Object.freeze({
        ...item,
        sourceEvidenceIds: Object.freeze(['DANGLING_EVIDENCE'])
      })))
    });
    const checked = validateCareerExpressionCanonicalResult(resultWith(base, [tampered]), [source]);
    expect(checked.valid).toBe(false);
    expect(checked.rejectedExpressionIds).toEqual([candidate.expressionId]);
    expect(checked.diagnostics).toContain('C8_SOURCE_EVIDENCE_INVALID');
    expect(checked.result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
    expect(checked.result.expressions[0]?.qualification.ruleIds).toEqual([]);
  });

  it('CF03A-004 — direct canonical validation requires all declared mechanisms to resolve', () => {
    const source = mechanism();
    const base = built([source]);
    const checked = validateCareerExpressionCanonicalResult(base, []);
    expect(checked.valid).toBe(false);
    expect(checked.diagnostics).toContain('C8_SOURCE_MECHANISM_UNRESOLVED');
    expect(checked.result.expressions[0]?.qualificationStatus).toBe('UNRESOLVED');
  });

  it('CF03A-005 — valid multi-source candidate is unchanged by repeated validation', () => {
    const first = mechanism('MECH_A', ['EVIDENCE_A']);
    const second = mechanism('MECH_B', ['EVIDENCE_B']);
    const base = built([first, second]);
    const checked = validateCareerExpressionCanonicalResult(base, [second, first]);
    expect(checked.valid).toBe(true);
    expect(checked.result).toEqual(base);
    expect(checked.result.expressions[0]?.qualificationStatus).toBe('CANDIDATE');
    expect(checked.result.expressions[0]?.qualification.ruleIds).toEqual([]);
  });

  it('C8Q-025 — producer does not mutate its inputs', () => {
    const source = mechanism();
    const analysis = legacyAnalysis([source]);
    const before = JSON.stringify({ source, analysis });
    buildCareerExpressionCanonicalResult({ expressionAnalysis: analysis, mechanismCandidates: [source] });
    expect(JSON.stringify({ source, analysis })).toBe(before);
  });
});
