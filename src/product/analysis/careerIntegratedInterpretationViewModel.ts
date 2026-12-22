import type {
  CareerIntegratedInterpretationResult,
  ClaimKind,
  ClaimStatus,
  InterpretationAvailability,
  InterpretationSource,
  LimitationCode
} from '../../domain/career/careerInterpretation/careerInterpretationTypes';

export interface ProductCareerInterpretationSourceAvailability {
  readonly c11: boolean;
  readonly c8: boolean;
  readonly c9: boolean;
  readonly c10: boolean;
  readonly transit: boolean;
}

export interface ProductCareerInterpretationSection {
  readonly id: string;
  readonly title: string;
  readonly status: InterpretationAvailability;
  readonly headline?: string;
  readonly paragraphs: readonly string[];
  readonly claimIds: readonly string[];
  readonly limitationCodes: readonly LimitationCode[];
}

export interface ProductCareerInterpretationClaim {
  readonly id: string;
  readonly kind: ClaimKind;
  readonly status: ClaimStatus;
  readonly statementCode: string;
  readonly sourceAssessments: readonly InterpretationSource[];
  readonly limitationCodes: readonly LimitationCode[];
  readonly evidenceReferenceCount: number;
  readonly relationshipCount: number;
}

export interface ProductCareerInterpretationLimitation {
  readonly code: LimitationCode;
  readonly affectedAssessment: InterpretationSource;
  readonly explanationCode: LimitationCode;
  readonly preventsClaims: readonly string[];
}

export interface ProductCareerIntegratedInterpretation {
  readonly availability: InterpretationAvailability;
  readonly headline: string;
  readonly summary: string;
  readonly overallExplanation: string;
  readonly sections: readonly ProductCareerInterpretationSection[];
  readonly claims: readonly ProductCareerInterpretationClaim[];
  readonly limitations: readonly ProductCareerInterpretationLimitation[];
  readonly diagnostics: readonly string[];
  readonly sourceAvailability: ProductCareerInterpretationSourceAvailability;
}

function sortedSources(
  references: CareerIntegratedInterpretationResult['claims'][number]['canonicalSourceReferences']
): readonly InterpretationSource[] {
  return Object.freeze(
    [...new Set(references.map(reference => reference.source))].sort()
  );
}

/**
 * P4-07 product boundary. Pure projection only: no scoring, inference,
 * qualification upgrade, fallback, or reconstruction of canonical reasoning.
 */
export function projectCareerIntegratedInterpretation(
  source?: CareerIntegratedInterpretationResult
): ProductCareerIntegratedInterpretation | undefined {
  if (!source) return undefined;

  return Object.freeze({
    availability: source.availability,
    headline: source.narrative.headline,
    summary: source.narrative.summary,
    overallExplanation: source.narrative.overallExplanation,
    sections: Object.freeze(source.narrative.sections.map(section => Object.freeze({
      id: section.sectionId,
      title: section.title,
      status: section.status,
      ...(section.headline ? { headline: section.headline } : {}),
      paragraphs: Object.freeze([...section.paragraphs]),
      claimIds: Object.freeze([...section.claimIds]),
      limitationCodes: Object.freeze([...section.limitationCodes])
    }))),
    claims: Object.freeze(source.claims.map(claim => Object.freeze({
      id: claim.id,
      kind: claim.kind,
      status: claim.status,
      statementCode: claim.statementCode,
      sourceAssessments: sortedSources(claim.canonicalSourceReferences),
      limitationCodes: Object.freeze([...claim.limitationCodes]),
      evidenceReferenceCount: claim.evidenceIdentityKeys.length,
      relationshipCount: claim.relationshipIds.length
    }))),
    limitations: Object.freeze(source.limitations.map(limitation => Object.freeze({
      code: limitation.code,
      affectedAssessment: limitation.affectedAssessment,
      explanationCode: limitation.explanationCode,
      preventsClaims: Object.freeze([...limitation.preventsClaims])
    }))),
    diagnostics: Object.freeze([...source.diagnostics]),
    sourceAvailability: Object.freeze({
      c11: source.canonicalConclusion !== null,
      c8: source.expression !== null,
      c9: source.activation !== null,
      c10: source.d10 !== null,
      transit: source.transit !== null
    })
  });
}
