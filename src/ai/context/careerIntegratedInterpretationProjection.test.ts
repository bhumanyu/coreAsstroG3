import { describe, expect, it } from 'vitest';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { CareerIntegratedInterpretationResult } from '../../domain/career/careerInterpretation/careerInterpretationTypes';
import {
  classifyCareerIntegratedInterpretationEvidence,
  projectCareerIntegratedInterpretation
} from './careerIntelligenceProjection';

function integrated(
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
      canonicalSourceReferences: Object.freeze([Object.freeze({ source: 'C8' as const, field: 'expressions' })]),
      evidenceIdentityKeys: Object.freeze(['EVIDENCE:1', 'EVIDENCE:2']),
      occurrenceIds: Object.freeze(['OCC:1']),
      relationshipIds: Object.freeze(['REL:1']),
      limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const]),
      parameters: Object.freeze({ qualificationStatus: 'CANDIDATE', count: 1, available: true })
    })]),
    evidenceReferences: Object.freeze([]),
    limitations: Object.freeze([Object.freeze({
      code: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
      affectedAssessment: 'C8' as const,
      explanationCode: 'EXPRESSION_ASSESSMENT_INCOMPLETE' as const,
      canonicalSourceReferences: Object.freeze([Object.freeze({ source: 'C8' as const, field: 'expressions' })]),
      evidenceIdentityKeys: Object.freeze(['EVIDENCE:1']),
      preventsClaims: Object.freeze(['CLAIM_1'])
    })]),
    narrative: Object.freeze({
      headline: 'Integrated Career interpretation',
      summary: 'Expression qualification remains partial.',
      sections: Object.freeze([Object.freeze({
        sectionId: 'expression',
        title: 'Career Expression',
        status: 'PARTIAL' as const,
        paragraphs: Object.freeze(['Candidate expression only.']),
        claimIds: Object.freeze(['CLAIM_1']),
        limitationCodes: Object.freeze(['EXPRESSION_ASSESSMENT_INCOMPLETE' as const])
      })]),
      overallExplanation: 'C11 remains authoritative.',
      limitations: Object.freeze(['Expression qualification is incomplete.'])
    }),
    diagnostics: Object.freeze(['P4_EXPRESSION_INCOMPLETE' as const]),
    ...overrides
  });
}

function interpretation(
  result?: CareerIntegratedInterpretationResult,
  extras: Record<string, unknown> = {}
): DomainInterpretation {
  return {
    domain: 'CAREER',
    conclusionData: {
      ...(result ? { careerIntegratedInterpretation: result } : {}),
      ...extras
    }
  } as unknown as DomainInterpretation;
}

describe('P4-07 AI integrated Career projection', () => {
  it('P4AI-001 projects the integrated result when present', () => {
    expect(projectCareerIntegratedInterpretation(interpretation(integrated()))?.headline)
      .toBe('Integrated Career interpretation');
  });

  it('P4AI-002 omits the projection when P4 is missing', () => {
    expect(projectCareerIntegratedInterpretation(interpretation())).toBeUndefined();
  });

  it('P4AI-003 does not merge or manufacture canonical C11 fields', () => {
    const result = projectCareerIntegratedInterpretation(interpretation(integrated()));
    expect(result).not.toHaveProperty('canonicalC11');
    expect(result).not.toHaveProperty('finalStatus');
  });

  it('P4AI-004 preserves claim status exactly', () => {
    expect(projectCareerIntegratedInterpretation(interpretation(integrated()))?.claims[0].status)
      .toBe('PARTIAL');
  });

  it('P4AI-005 preserves limitation codes', () => {
    expect(projectCareerIntegratedInterpretation(interpretation(integrated()))?.limitations[0].code)
      .toBe('EXPRESSION_ASSESSMENT_INCOMPLETE');
  });

  it('P4AI-006 preserves candidate qualification as a parameter instead of upgrading it', () => {
    expect(projectCareerIntegratedInterpretation(interpretation(integrated()))?.claims[0].parameters)
      .toMatchObject({ qualificationStatus: 'CANDIDATE' });
  });

  it('P4AI-007 never upgrades a PARTIAL claim to ESTABLISHED', () => {
    const claim = projectCareerIntegratedInterpretation(interpretation(integrated()))?.claims[0];
    expect(claim?.status).toBe('PARTIAL');
    expect(claim?.status).not.toBe('ESTABLISHED');
  });

  it('P4AI-008 preserves UNAVAILABLE rather than translating it to challenge', () => {
    const source = integrated({
      claims: Object.freeze([Object.freeze({
        ...integrated().claims[0],
        status: 'UNAVAILABLE' as const
      })])
    });
    expect(projectCareerIntegratedInterpretation(interpretation(source))?.claims[0].status)
      .toBe('UNAVAILABLE');
  });

  it('P4AI-009 preserves canonical evidence, occurrence and relationship references', () => {
    const claim = projectCareerIntegratedInterpretation(interpretation(integrated()))!.claims[0];
    expect(claim.evidenceIdentityKeys).toEqual(['EVIDENCE:1', 'EVIDENCE:2']);
    expect(claim.occurrenceIds).toEqual(['OCC:1']);
    expect(claim.relationshipIds).toEqual(['REL:1']);
  });

  it('P4AI-010 explicitly classifies unresolved evidence without fabrication', () => {
    const projected = projectCareerIntegratedInterpretation(interpretation(integrated()))!;
    const classified = classifyCareerIntegratedInterpretationEvidence(
      projected,
      new Map<string, unknown>([['EVIDENCE:1', {}]])
    );
    expect(classified.claims[0].aiContextReferenceResolution).toBe('PARTIAL');
    expect(classified.claims[0].unresolvedEvidenceIdentityKeys).toEqual(['EVIDENCE:2']);
  });

  it('P4AI-017 keeps claim identity keys absent from the AI evidence map in unresolvedEvidenceIdentityKeys', () => {
    const projected = projectCareerIntegratedInterpretation(interpretation(integrated()))!;
    const classified = classifyCareerIntegratedInterpretationEvidence(
      projected,
      new Map<string, unknown>()
    );
    expect(classified.claims[0].aiContextReferenceResolution).toBe('UNRESOLVED');
    expect(classified.claims[0].unresolvedEvidenceIdentityKeys)
      .toEqual(['EVIDENCE:1', 'EVIDENCE:2']);
  });

  it('P4AI-011 is deterministic across repeated projection', () => {
    const source = interpretation(integrated());
    expect(projectCareerIntegratedInterpretation(source))
      .toEqual(projectCareerIntegratedInterpretation(source));
  });

  it('P4AI-012 returns a deeply frozen DTO', () => {
    const result = projectCareerIntegratedInterpretation(interpretation(integrated()))!;
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.claims)).toBe(true);
    expect(Object.isFrozen(result.claims[0].parameters)).toBe(true);
  });

  it('P4AI-013 ignores contradictory legacy synthesis data', () => {
    const result = projectCareerIntegratedInterpretation(
      interpretation(integrated(), { careerFinalSynthesis: { status: 'CHALLENGED' } })
    );
    expect(result?.headline).toBe('Integrated Career interpretation');
    expect(result).not.toHaveProperty('careerFinalSynthesis');
  });

  it('P4AI-014 preserves diagnostic codes as data', () => {
    expect(projectCareerIntegratedInterpretation(interpretation(integrated()))?.diagnostics)
      .toEqual(['P4_EXPRESSION_INCOMPLETE']);
  });

  it('P4AI-015 does not merge profession analysis into the P4 DTO', () => {
    const result = projectCareerIntegratedInterpretation(
      interpretation(integrated(), { careerProfessionAnalysis: { status: 'COMPLETE' } })
    );
    expect(result).not.toHaveProperty('profession');
  });

  it('P4AI-016 does not project a wealth interpretation', () => {
    const wealth = {
      domain: 'WEALTH',
      conclusionData: { careerIntegratedInterpretation: integrated() }
    } as unknown as DomainInterpretation;
    expect(projectCareerIntegratedInterpretation(wealth)).toBeUndefined();
  });
});
