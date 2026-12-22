import { describe, expect, it } from 'vitest';
import type { CareerIntegratedInterpretationResult } from '../../domain/career/careerInterpretation/careerInterpretationTypes';
import { projectCareerIntegratedInterpretation } from './careerIntegratedInterpretationViewModel';

function source(
  overrides: Partial<CareerIntegratedInterpretationResult> = {}
): CareerIntegratedInterpretationResult {
  return Object.freeze({
    schemaVersion: 'CAREER_INTERPRETATION_V1',
    interpretationVersion: 'P4-INTERPRETATION-V1',
    availability: 'PARTIAL',
    canonicalConclusion: null,
    foundation: null,
    expression: null,
    activation: null,
    d10: null,
    transit: null,
    relationships: Object.freeze([]),
    claims: Object.freeze([Object.freeze({
      id: 'CLAIM_1',
      kind: 'EXPRESSION' as const,
      status: 'PARTIAL' as const,
      statementCode: 'EXPRESSION_PARTIAL',
      canonicalSourceReferences: Object.freeze([
        Object.freeze({ source: 'C8' as const, field: 'expressions' })
      ]),
      evidenceIdentityKeys: Object.freeze(['EVIDENCE:1']),
      occurrenceIds: Object.freeze(['OCC:1']),
      relationshipIds: Object.freeze(['REL:1']),
      limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const]),
      parameters: Object.freeze({ qualificationStatus: 'CANDIDATE' })
    })]),
    evidenceReferences: Object.freeze([]),
    limitations: Object.freeze([Object.freeze({
      code: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
      affectedAssessment: 'C8' as const,
      explanationCode: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
      canonicalSourceReferences: Object.freeze([
        Object.freeze({ source: 'C8' as const, field: 'expressions' })
      ]),
      evidenceIdentityKeys: Object.freeze(['EVIDENCE:1']),
      preventsClaims: Object.freeze(['CLAIM_1'])
    })]),
    narrative: Object.freeze({
      headline: 'Integrated headline',
      summary: 'Integrated summary',
      sections: Object.freeze([Object.freeze({
        sectionId: 'expression',
        title: 'Career Expression',
        status: 'PARTIAL' as const,
        paragraphs: Object.freeze(['Candidate expression.']),
        claimIds: Object.freeze(['CLAIM_1']),
        limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const])
      })]),
      overallExplanation: 'Integrated explanation',
      limitations: Object.freeze(['Expression incomplete.'])
    }),
    diagnostics: Object.freeze(['P4_EXPRESSION_INCOMPLETE' as const]),
    ...overrides
  });
}

describe('projectCareerIntegratedInterpretation', () => {
  it('returns undefined rather than inventing a fallback when P4 is absent', () => {
    expect(projectCareerIntegratedInterpretation(undefined)).toBeUndefined();
  });

  it('projects narrative, claims and limitations without changing status semantics', () => {
    const result = projectCareerIntegratedInterpretation(source())!;
    expect(result.availability).toBe('PARTIAL');
    expect(result.sections[0].status).toBe('PARTIAL');
    expect(result.claims[0].status).toBe('PARTIAL');
    expect(result.limitations[0].code).toBe('EXPRESSION_ASSESSMENT_INCOMPLETE');
  });

  it('derives source presence only from P4 canonical source presence', () => {
    const result = projectCareerIntegratedInterpretation(source())!;
    expect(result.sourcePresent).toEqual({
      c11: false,
      c8: false,
      c9: false,
      c10: false,
      transit: false
    });
  });

  it('projects canonical source status separately from presence', () => {
    const result = projectCareerIntegratedInterpretation(source())!;
    expect(result.sourceStatus).toEqual({
      c11: null,
      c8: null,
      c9: null,
      c10: null,
      transit: null
    });
  });

  it('passes claim traceability fields through as frozen copies, not counts', () => {
    const result = projectCareerIntegratedInterpretation(source())!;
    const claim = result.claims[0];
    expect(claim.evidenceIdentityKeys).toEqual(['EVIDENCE:1']);
    expect(claim.occurrenceIds).toEqual(['OCC:1']);
    expect(claim.relationshipIds).toEqual(['REL:1']);
    expect(claim.canonicalSourceReferences).toEqual([
      { source: 'C8', field: 'expressions' }
    ]);
    expect(claim.evidenceReferenceCount).toBe(1);
    expect(claim.relationshipCount).toBe(1);
    expect(Object.isFrozen(claim.evidenceIdentityKeys)).toBe(true);
    expect(Object.isFrozen(claim.occurrenceIds)).toBe(true);
    expect(Object.isFrozen(claim.relationshipIds)).toBe(true);
    expect(Object.isFrozen(claim.canonicalSourceReferences)).toBe(true);
    expect(Object.isFrozen(claim.canonicalSourceReferences[0])).toBe(true);
  });

  it('returns frozen deterministic product data without mutating the domain source', () => {
    const input = source();
    const before = JSON.stringify(input);
    const a = projectCareerIntegratedInterpretation(input)!;
    const b = projectCareerIntegratedInterpretation(input)!;
    expect(a).toEqual(b);
    expect(Object.isFrozen(a)).toBe(true);
    expect(Object.isFrozen(a.sections)).toBe(true);
    expect(Object.isFrozen(a.claims)).toBe(true);
    expect(JSON.stringify(input)).toBe(before);
  });
});
