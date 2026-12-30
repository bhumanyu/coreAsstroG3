import type { CareerActiveChainDiagnostic } from './careerDashaActiveChain';
import type {
  CareerPlanetRelevance,
  CareerPlanetRole,
  CareerHouseAspectDetail,
  CareerAspectFeedAvailability
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryCondition,
  CareerPlanetaryConditionAssessment,
  CareerPlanetaryCombustion
} from '../careerPlanetaryCondition';
import type { CombustionAssessment } from '../../../types';

import type {
  CareerExpression,
  CareerExpressionDirection
} from '../careerExpression';
import type {
  CareerExpressionQualificationStatus
} from '../careerExpression/careerExpressionTypes';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import {
  Planet
} from '../../../types';
import type {
  ConcurrentChallenge,
  DashaHierarchyResolutionStatus,
  SubordinateRefinement
} from '../../reasoning/reasoningTypes';
import type { DashaLordRelationshipAssessment } from '../../reasoning/dashaRelationshipAssessment';
import type { CareerDashaLinkageAssessment } from './careerDashaLinkageTypes';
import type { CareerDashaConvergenceResult } from './careerDashaLinkage';
import type { CanonicalDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';

export type CareerDashaActivationLevel =
  | 'MD'
  | 'AD'
  | 'PD';

export type CareerDashaActivationEffect =
  | 'ACTIVATES'
  | 'PARTIALLY_ACTIVATES'
  | 'CHALLENGES'
  | 'DOES_NOT_ACTIVATE'
  | 'UNKNOWN'
  | 'INSUFFICIENT_DATA';

export type CareerDashaActivationDirection =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL'
  | 'UNAVAILABLE';

export type CareerDashaActivationStrength =
  | 'VERY_STRONG'
  | 'STRONG'
  | 'MODERATE'
  | 'WEAK'
  | 'VERY_WEAK'
  | 'UNDETERMINED';

export type CareerDashaActivationRole =
  | 'PRIMARY_DRIVER'
  | 'MODIFIER'
  | 'REFINEMENT'
  | 'TRIGGER';

export type CareerDashaEvidenceBasis =
  | 'CONDITION_AND_RELEVANCE'
  | 'CONDITION_RELEVANCE_AND_C8_EXPRESSION'
  | 'UNAVAILABLE';

export type CareerDashaActivationDiagnosticCode =
  | CareerActiveChainDiagnostic
  | 'C9_TEMPORAL_LEGACY_FALLBACK'
  | 'C9_TEMPORAL_UNAVAILABLE'
  | 'C9_TEMPORAL_INVALID'
  | 'C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT'
  | 'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
  | 'C9_EXPRESSION_CANDIDATE_ONLY'
  | 'C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK'
  | 'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE'
  | 'C9_SEMANTIC_PARTIAL_COVERAGE'
  | 'C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE'
  | 'CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE';

export interface CareerDashaExpressionQualificationProvenance {
  readonly expressionId: string;
  readonly qualificationStatus: CareerExpressionQualificationStatus;
}

export type CareerDashaExpressionAnalysisStatus =
  | 'EXECUTED'
  | 'PARTIAL'
  | 'FAILED'
  | 'UNAVAILABLE';

/**
 * CW-05D C9: eligibility marker on the activation result. The effect
 * vocabulary is unchanged — conditional eligibility is carried as a marker
 * so downstream consumers (including Wealth's TimingActivationEffect paths)
 * require no union changes.
 *
 *   DIRECT             — activation eligibility resolved through the standard
 *                        relevance/condition/expression path.
 *   CONDITIONAL_ASPECT — a SUPPORTING planet became eligible through the
 *                        qualified career-house aspect fallback (empty
 *                        expression list after successful C8 analysis).
 *   NONE               — no activation eligibility (does not activate,
 *                        unavailable, or insufficient data).
 */
export type CareerDashaActivationEligibility =
  | 'DIRECT'
  | 'CONDITIONAL_ASPECT'
  | 'NONE';

export type CareerDashaEvidenceRole =
  | 'STRUCTURAL'
  | 'PLANETARY_RELEVANCE'
  | 'PLANETARY_CONDITION'
  | 'EXPRESSION'
  | 'TIMING'
  | 'ACTIVATION';

export interface CareerDashaPlanetContext {
  readonly planet: Planet;
  readonly relevance: CareerPlanetRelevance;
  readonly roles: readonly CareerPlanetRole[];
  readonly condition: CareerPlanetaryCondition;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly combustion?: CareerPlanetaryCombustion;
  readonly combustionAssessment?: CombustionAssessment;
  readonly expressionAnalysisStatus: CareerDashaExpressionAnalysisStatus;
  readonly expressions: readonly CareerExpression[];
  readonly expressionQualificationStatuses?: readonly CareerDashaExpressionQualificationProvenance[];
  readonly relatedHouses: readonly number[];
  readonly relatedPlanets: readonly Planet[];
  /**
   * CW-05D C9: qualified career-house aspect detail carried from C5 so the
   * activation rules can evaluate conditional eligibility without
   * re-deriving drishti. Absent means no qualified-aspect evidence — never
   * negative evidence.
   */
  readonly careerHouseAspects?: readonly CareerHouseAspectDetail[];
  /**
   * CW-05D C9: availability of the C5 aspect feed that produced
   * careerHouseAspects. Only 'AVAILABLE' permits qualified-aspect
   * eligibility; 'PARTIAL', 'UNAVAILABLE', or absent is missing evidence —
   * never negative evidence.
   */
  readonly careerAspectFeedAvailability?: CareerAspectFeedAvailability;
  readonly relevanceEvidenceIds?: readonly string[];
  readonly conditionEvidenceIds?: readonly string[];
  readonly mechanismSourceEvidenceIds?: readonly string[];
  readonly mechanismRuleIds?: readonly string[];
}

export interface CareerDashaActivationEvidence {
  readonly id: string;
  readonly role: CareerDashaEvidenceRole;
  readonly statement: string;
  readonly planet?: Planet;
  readonly direction?: CareerDashaActivationDirection;
  readonly strength?: CareerDashaActivationStrength;
  readonly level: CareerDashaActivationLevel;
  readonly relatedPlanetIds: readonly string[];
  readonly relevanceEvidenceIds: readonly string[];
  readonly conditionEvidenceIds: readonly string[];
  readonly expressionEvidenceIds: readonly string[];
  readonly mechanismSourceEvidenceIds?: readonly string[];
  readonly activationRuleIds: readonly string[];
  readonly sourceIds: readonly string[];
}

export interface CareerDashaActivation {
  readonly level: CareerDashaActivationLevel;
  readonly periodId?: CanonicalDashaPeriodId;
  readonly parentPeriodId?: CanonicalDashaPeriodId;
  readonly planet?: Planet;
  readonly role: CareerDashaActivationRole;
  readonly effect: CareerDashaActivationEffect;
  readonly direction: CareerDashaActivationDirection;
  readonly strength: CareerDashaActivationStrength;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly expressionEvidenceCount?: number;
  readonly evidenceBasis?: CareerDashaEvidenceBasis;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly activationEligibility?: CareerDashaActivationEligibility;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly expressionQualificationStatuses?: readonly CareerDashaExpressionQualificationProvenance[];
  readonly evidence: readonly CareerDashaActivationEvidence[];
  readonly statement: string;
  readonly start?: string;
  readonly end?: string;
  readonly active: boolean;
  readonly activatedPromiseEvidenceIds: readonly string[];
  readonly challengedPromiseEvidenceIds: readonly string[];
  readonly expressionEvidenceIds: readonly string[];
}

export interface CareerDashaActivationHierarchy {
  readonly md: CareerDashaActivation;
  readonly ad: CareerDashaActivation;
  readonly pd: CareerDashaActivation;
  readonly overallEffect: CareerDashaActivationEffect | null;
  readonly overallDirection: CareerDashaActivationDirection;
  readonly overallStrength: CareerDashaActivationStrength;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly dominantLevel: 'MD' | 'AD' | 'PD' | 'NONE';
  readonly governingLevel?: 'MD';
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements?: readonly SubordinateRefinement[];
  readonly diagnosticCodes?: readonly string[];
  readonly rationale?: string;
  readonly linkageAssessments?: readonly CareerDashaLinkageAssessment[];
  readonly linkageConvergence?: readonly CareerDashaConvergenceResult[];
  readonly statement: string;
  readonly diagnosticTrace?: CareerDashaActivationDiagnosticTrace;
}

export interface CareerDashaActivationDiagnosticTrace {
  readonly structuralPrimarySupport: number;
  readonly expressionTrace?: CareerDashaExpressionDiagnosticTrace;
  readonly planetContextResolution: readonly {
    readonly level: CareerDashaActivationLevel;
    readonly planet?: Planet;
    readonly resolved: boolean;
  }[];
  readonly levels: readonly {
    readonly level: CareerDashaActivationLevel;
    readonly planet?: Planet;
    readonly contextResolved: boolean;
    readonly relevance?: CareerPlanetRelevance;
    readonly condition?: CareerPlanetaryCondition;
    readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
    readonly afflictionAssessed?: boolean;
    readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
    readonly expressionCount?: number;
    readonly expressionEvidenceCount?: number;
    readonly evidenceBasis?: CareerDashaEvidenceBasis;
    readonly activationEligibility?: CareerDashaActivationEligibility;
    readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
    readonly hasCareerPromise?: boolean;
    readonly planetActivates?: boolean;
    readonly planetChallenges?: boolean;
    readonly isRelevant?: boolean;
    readonly direction: CareerDashaActivationDirection;
    readonly effect: CareerDashaActivationEffect;
  }[];
}

/**
 * Expression input channel that contributed to a C9 expression diagnostic
 * trace. `source` remains the planet-resolution descriptor; `inputComposition`
 * records which input channels were combined.
 */
export type CareerDashaExpressionInputChannel =
  | 'CANONICAL_EXPRESSION'
  | 'LEGACY_EXPRESSION'
  | 'MECHANISM_AWARE_INPUT';

export interface CareerDashaExpressionDiagnosticTrace {
  readonly source:
    | 'EXPRESSION_EVIDENCE_PLANETS'
    | 'CANONICAL_EXPRESSION_MECHANISMS'
    | 'MECHANISM_AWARE_PARTICIPANTS';
  /**
   * Present only when more than one expression input channel contributed
   * (e.g. canonicalExpression together with mechanismAwareInput), so the
   * combined input is visible without overloading `source`.
   */
  readonly inputComposition?: readonly CareerDashaExpressionInputChannel[];
  readonly analysisStatus: CareerDashaExpressionAnalysisStatus;
  readonly expressionCount: number;
  readonly evidenceCount: number;
  readonly evidenceWithPlanetAttributions: number;
  readonly traceEntries?: readonly string[];
  readonly planetAttributionCounts: readonly {
    readonly planet: Planet;
    readonly count: number;
  }[];
}

export interface CareerDashaTiming {
  readonly periodId?: CanonicalDashaPeriodId;
  readonly parentPeriodId?: CanonicalDashaPeriodId;
  readonly planet?: Planet;
  readonly start?: string;
  readonly end?: string;
}

export interface CareerDashaActivationContext {
  readonly structuralDirection: CareerStructuralDirection;
  readonly structuralStrength: CareerStructuralStrength;
  readonly structuralPrimarySupport: number;
  readonly structuralPrimaryChallenge: number;
  readonly planetContexts: readonly CareerDashaPlanetContext[];
  readonly expressionTrace?: CareerDashaExpressionDiagnosticTrace;
  readonly mdTiming: CareerDashaTiming;
  readonly adTiming: CareerDashaTiming;
  readonly pdTiming: CareerDashaTiming;
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly linkageAssessments?: readonly CareerDashaLinkageAssessment[];
  readonly linkageConvergence?: readonly CareerDashaConvergenceResult[];
}
