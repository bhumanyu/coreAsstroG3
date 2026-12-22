import type {
  CareerIntegratedInterpretationResult,
  ClaimKind,
  ClaimStatus,
  InterpretationAvailability,
  InterpretationReference,
  InterpretationSource,
  LimitationCode
} from '../../domain/career/careerInterpretation/careerInterpretationTypes';
import type { CareerConfidenceCoverage } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerExpressionCanonicalResult } from '../../domain/career/careerExpression/careerExpressionTypes';
import type { CareerD10CanonicalAvailability } from '../../domain/career/careerD10/careerD10CanonicalTypes';
import type { DashaHierarchyResolutionStatus } from '../../domain/reasoning/reasoningTypes';

/**
 * Presence of each canonical P4 source, derived only from whether the
 * canonical object exists. Presence is not a quality or validity verdict.
 */
export interface ProductCareerInterpretationSourcePresence {
  readonly c11: boolean;
  readonly c8: boolean;
  readonly c9: boolean;
  readonly c10: boolean;
  readonly transit: boolean;
}

/**
 * Canonical status/coverage each source exposes on its own result object.
 * `null` means the source is absent OR the canonical object exposes no
 * availability/coverage field (transit is projected as the currentPressure
 * scalar only, so it has no separate status).
 */
export interface ProductCareerInterpretationSourceStatus {
  readonly c11: CareerConfidenceCoverage['status'] | null;
  readonly c8: CareerExpressionCanonicalResult['status'] | null;
  readonly c9: DashaHierarchyResolutionStatus | null;
  readonly c10: CareerD10CanonicalAvailability | null;
  readonly transit: null;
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
  readonly canonicalSourceReferences: readonly InterpretationReference[];
  readonly evidenceIdentityKeys: readonly string[];
  readonly occurrenceIds: readonly string[];
  readonly relationshipIds: readonly string[];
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
  readonly sourcePresent: ProductCareerInterpretationSourcePresence;
  readonly sourceStatus: ProductCareerInterpretationSourceStatus;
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
      canonicalSourceReferences: Object.freeze(
        claim.canonicalSourceReferences.map(reference => Object.freeze({ ...reference }))
      ),
      sourceAssessments: sortedSources(claim.canonicalSourceReferences),
      evidenceIdentityKeys: Object.freeze([...claim.evidenceIdentityKeys]),
      occurrenceIds: Object.freeze([...claim.occurrenceIds]),
      relationshipIds: Object.freeze([...claim.relationshipIds]),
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
    sourcePresent: Object.freeze({
      c11: source.canonicalConclusion !== null,
      c8: source.expression !== null,
      c9: source.activation !== null,
      c10: source.d10 !== null,
      transit: source.transit !== null
    }),
    sourceStatus: Object.freeze({
      c11: source.canonicalConclusion?.confidenceCoverage.status ?? null,
      c8: source.expression?.status ?? null,
      c9: source.activation?.resolutionStatus ?? null,
      c10: source.d10?.availability ?? null,
      transit: null
    })
  });
}
