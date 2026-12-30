import type {
  ReasoningDirection,
  DomainStrength,
  DashaHierarchyResolutionStatus,
  ConcurrentChallenge,
  SubordinateRefinement
} from '../../reasoning/reasoningTypes';
import type { DashaLordRelationshipAssessment } from '../../reasoning/dashaRelationshipAssessment';

import type {
  CareerDashaActivationHierarchy,
  CareerDashaActivationEvidence,
  CareerDashaEvidenceRole,
  CareerDashaActivationDiagnosticCode,
  CareerDashaEvidenceBasis,
  CareerDashaTiming,
  CareerDashaExpressionQualificationProvenance
} from './careerDashaActivationTypes';
import type { CareerPlanetaryConditionAssessment } from '../careerPlanetaryCondition';
import type { CareerDashaExpressionAnalysisStatus } from './careerDashaActivationTypes';
import type { CareerDashaPeriodReason } from './careerDashaPeriodStatement';
import type { CareerDashaPeriodAssessment } from './careerDashaPeriodAssessment';
import type { DashaReportIdentityValidation } from '../../../engine/dashaInterpretation/dashaReportIdentity';
import type {
  CanonicalDashaPeriodId,
  DashaPeriodIdentityState
} from '../../../engine/dasha/dashaPeriodIdentity';

import {
  Planet
} from '../../../types';

/**
 * Canonical effect type for C9 Dasha activation.
 * Maps to the reasoning domain effect types.
 */
export type CareerDashaSemanticStatus =
  | 'SUPPORTIVE'
  | 'CHALLENGING'
  | 'NEUTRAL'
  | 'MIXED'
  | 'PARTIAL'
  | 'UNAVAILABLE'
  | 'INSUFFICIENT';

/**
 * Canonical effect type for C9 Dasha activation.
 */
export type CareerDashaCanonicalEffect =
  | 'ACTIVATES'
  | 'PARTIALLY_ACTIVATES'
  | 'CHALLENGES'
  | 'DOES_NOT_ACTIVATE'
  | 'UNKNOWN'
  | 'INSUFFICIENT_DATA';

/**
 * Canonical effect values for validation.
 * Use satisfies to ensure exhaustiveness at compile time.
 */
export const CAREER_DASHA_CANONICAL_EFFECTS = [
  'ACTIVATES',
  'PARTIALLY_ACTIVATES',
  'CHALLENGES',
  'DOES_NOT_ACTIVATE',
  'UNKNOWN',
  'INSUFFICIENT_DATA'
] as const satisfies readonly CareerDashaCanonicalEffect[];

/**
 * Canonical period level for Dasha activation.
 */
export type CareerDashaCanonicalLevel =
  | 'MD'
  | 'AD'
  | 'PD';

/**
 * Canonical role for Dasha period in the activation hierarchy.
 */
export type CareerDashaCanonicalRole =
  | 'PRIMARY_DRIVER'
  | 'MODIFIER'
  | 'REFINEMENT'
  | 'TRIGGER';

/**
 * Canonical role values for validation.
 * Use satisfies to ensure exhaustiveness at compile time.
 */
export const CAREER_DASHA_CANONICAL_ROLES = [
  'PRIMARY_DRIVER',
  'MODIFIER',
  'REFINEMENT',
  'TRIGGER'
] as const satisfies readonly CareerDashaCanonicalRole[];

export type CareerDashaEvidencePeriodIdentityScope =
  | 'CANONICAL'
  | 'UNSCOPED';

export type CareerDashaCanonicalEvidenceDiagnosticCode =
  | CareerDashaActivationDiagnosticCode
  | 'CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID';

/**
 * Canonical evidence for C9 Dasha activation.
 * Provides provenance traceability with identityKey, sourceIds, and rootEvidenceIds.
 */
export interface CareerDashaCanonicalEvidence {
  readonly identityKey: string;
  readonly id: string;
  readonly level: CareerDashaCanonicalLevel;
  /** Period-identity scope resolved by the builder; required so hand-built inputs cannot omit the invariant merge enforces. */
  readonly periodIdentityScope: CareerDashaEvidencePeriodIdentityScope;
  readonly periodId?: CanonicalDashaPeriodId;
  readonly parentPeriodId?: CanonicalDashaPeriodId;
  readonly planet?: Planet;
  readonly role: CareerDashaCanonicalRole;
  readonly effect: CareerDashaCanonicalEffect;
  readonly direction: ReasoningDirection;
  readonly strength: DomainStrength;
  readonly statement: string;
  /**
   * Aggregate producer/source occurrence IDs: the union of the role and
   * category projections below, so no identified source is dropped.
   * Not row-level attribution.
   */
  readonly sourceIds: readonly string[];
  /**
   * Source occurrence IDs grouped by the activation evidence role that
   * claimed them via its sourceIds. A category source ID (see
   * sourceIdsByCategory) that appears in no role projection has no role
   * attribution and surfaces CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE.
   */
  readonly sourceIdsByEvidenceRole?: Readonly<
    Partial<Record<CareerDashaEvidenceRole, readonly string[]>>
  >;
  /**
   * Producer/source occurrence IDs grouped by the evidence category they
   * support (relevance, condition, expression, mechanism). Category IDs
   * are the union across all activation evidence rows; the intended
   * relationship to sourceIdsByEvidenceRole is that every category ID
   * claimed by a role-bearing evidence item must appear in a role
   * projection. Category IDs with no role projection are preserved here
   * and in the flat sourceIds union, and diagnosed via
   * CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE.
   */
  readonly sourceIdsByCategory?: Readonly<{
    relevance: readonly string[];
    condition: readonly string[];
    expression: readonly string[];
    mechanism: readonly string[];
  }>;
  readonly provenance: CareerDashaCanonicalProvenance;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly expressionEvidenceCount?: number;
  readonly evidenceBasis?: CareerDashaEvidenceBasis;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaCanonicalEvidenceDiagnosticCode[];
}

/**
 * Provenance information for canonical Dasha evidence.
 */
export interface CareerDashaCanonicalProvenance {
  readonly source: 'C9_DASHA';
  readonly activationLevel: CareerDashaCanonicalLevel;
  readonly ruleIds?: readonly string[];
  readonly expressionQualificationStatuses?: readonly CareerDashaExpressionQualificationProvenance[];
  /** Canonical natal identityKey values; never occurrence IDs or producer source IDs. */
  readonly natalRootIds: readonly string[];
  /** Trace-only source ownership and coverage detail; never an activation result. */
  readonly diagnostics?: readonly string[];
}

/**
 * Canonical period representation for a Dasha level (MD/AD/PD).
 */
export interface CareerDashaCanonicalPeriod {
  readonly level: CareerDashaCanonicalLevel;
  /** Per-level evidence-source completeness; distinct from hierarchy resolution status. */
  readonly assessment: CareerDashaPeriodAssessment;
  /** Domain-resolved user-facing meaning; never recomputed by product consumers. */
  readonly semanticStatus: CareerDashaSemanticStatus;
  readonly periodId?: CanonicalDashaPeriodId;
  readonly parentPeriodId?: CanonicalDashaPeriodId;
  readonly planet?: Planet; // Optional to represent unavailable periods
  readonly role: CareerDashaCanonicalRole;
  readonly effect: CareerDashaCanonicalEffect;
  readonly direction: ReasoningDirection;
  readonly strength: DomainStrength;
  readonly start?: string;
  readonly end?: string;
  readonly statement: string;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly expressionEvidenceCount?: number;
  readonly evidenceBasis?: CareerDashaEvidenceBasis;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  /**
   * Deterministic presentation reason resolved from the C9 diagnostic trace
   * fields (relevance, condition, expression status, promise/activation
   * flags). Derived only — never recomputes eligibility or verdicts.
   */
  readonly reason?: CareerDashaPeriodReason;
}

/**
 * Canonical analysis result for C9 Dasha activation.
 * Aggregates MD/AD/PD periods and evidence into a frozen immutable result.
 */
export interface CareerDashaCanonicalAnalysis {
  /**
   * Selected-node identity verdict only; it is not the full-report validator
   * result. Current-path analyses expose the report verdict separately below.
   */
  readonly periodIdentityState?: DashaPeriodIdentityState;
  /** Full-report identity/completeness verdict; absent for selected-node analyses. */
  readonly reportIdentityValidation?: DashaReportIdentityValidation;
  /** Hierarchy resolution is independent of report identity and per-level assessment. */
  readonly overallEffect: CareerDashaCanonicalEffect | null;
  /** Canonical semantic classification derived from C9 effect and coverage. */
  readonly semanticStatus: CareerDashaSemanticStatus;
  readonly overallDirection: ReasoningDirection;
  readonly overallStrength: DomainStrength;
  readonly dominantLevel: 'MD' | 'AD' | 'PD' | 'NONE';
  readonly governingLevel?: 'MD';
  /** Aggregate hierarchy resolution, independent of report identity and per-level assessment. */
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements?: readonly SubordinateRefinement[];
  readonly diagnosticCodes?: readonly string[];
  readonly md: CareerDashaCanonicalPeriod;
  readonly ad: CareerDashaCanonicalPeriod;
  readonly pd: CareerDashaCanonicalPeriod;
  readonly evidence: readonly CareerDashaCanonicalEvidence[];
  /** Aggregate canonical natal identityKey references; never occurrence or producer IDs. */
  readonly rootEvidenceIds: readonly string[];
  readonly statement: string;
  readonly hierarchy?: CareerDashaActivationHierarchy;
}
