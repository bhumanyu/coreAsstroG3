import type { ConfidenceLevel } from '../../domain/interpretation/DomainInterpretationTypes';
import type { Planet } from '../../types';
import type {
  DomainId,
  DomainStrength,
  VargaRelationship,
  TimingActivationEffect,
  TransitTriggerEffect,
  DomainInterpretation
} from '../../domain/interpretation';
import type { DomainEvidence } from '../../domain/interpretation/DomainEvidence';
import type {
  LifeAnalysisStatus,
  SynthesisDomainStrength,
  CrossDomainConflictType,
  CrossDomainSeverity,
  LifeAnalysisConfidence,
  LifeAnalysis
} from '../../domain/synthesis';
import type {
  WealthDimensionInterpretation,
  WealthDimensionStatus
} from '../../domain/wealth/wealthTypes';
import type { CareerManifestationSynthesis } from '../../domain/career/manifestation/careerManifestationSynthesisTypes';
import type { WealthManifestationSynthesis } from '../../domain/wealth/manifestation/wealthManifestationTypes';
import type { CareerWealthFinalSynthesis } from '../../domain/careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes';
import type { CareerProfessionAnalysis } from '../../domain/career/careerProfession/careerProfessionTypes';
import type { CareerConclusionData } from '../../domain/career/careerTypes';
import type { WealthConclusionData } from '../../domain/wealth/wealthTypes';
import type { CareerC8ExpressionCoverage, CareerInternalArtifacts } from '../../domain/career/careerTypes';
import type { CareerPlanetaryConditionAssessment } from '../../domain/career/careerPlanetaryCondition';
import type {
  CareerDashaActivationDiagnosticCode,
  CareerDashaExpressionAnalysisStatus
} from '../../domain/career/careerDasha/careerDashaActivationTypes';
import type { ReasoningDirection } from '../../domain/reasoning/reasoningTypes';
import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalPeriod
} from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { DashaEvidenceTally } from '../analysis/productAnalysisTypes';
import type { AiExplanationResult } from '../../ai/browser';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import type { WhyExperienceViewModel } from './lifeAnalysisEvidenceTypes';
import type {
  DashaInterpretationProduct,
  DashaPlanetProduct,
  DashaPairProduct,
  DashaLevel,
  DashaInterpretationStatus
} from './dasha/dashaInterpretationProductTypes';
import type {
  DashaCareerHierarchySynthesis,
  DashaWealthHierarchySynthesis
} from './dashaHierarchyTypes';

export * from './lifeAnalysisEvidenceTypes';
export * from './dasha/dashaInterpretationProductTypes';
export * from './dashaHierarchyTypes';

export type {
  DomainId,
  DomainStrength,
  VargaRelationship,
  TimingActivationEffect,
  TransitTriggerEffect,
  ConfidenceLevel,
  DomainInterpretation
};
export type {
  LifeAnalysisStatus,
  SynthesisDomainStrength,
  CrossDomainConflictType,
  CrossDomainSeverity,
  LifeAnalysisConfidence,
  LifeAnalysis
};
export type { WealthDimensionStatus };

export type LifeAnalysisActiveDashaViewModel = DashaInterpretationProduct;

export type LifeAnalysisProductStatus = 'LOADING' | 'READY' | 'PARTIAL' | 'ERROR';

export type TimingAvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE';

/**
 * Domain-specific narrowing types for LifeAnalysisProductState.
 * These types provide typed access to conclusionData based on the domain field.
 */
export type CareerDomainInterpretation = DomainInterpretation & {
  readonly domain: 'CAREER';
  readonly conclusionData?: CareerConclusionData;
};

export type WealthDomainInterpretation = DomainInterpretation & {
  readonly domain: 'WEALTH';
  readonly conclusionData?: WealthConclusionData;
};

/**
 * Type guard to narrow DomainInterpretation to CareerDomainInterpretation.
 */
export function isCareerDomainInterpretation(
  interpretation: DomainInterpretation
): interpretation is CareerDomainInterpretation {
  return interpretation.domain === 'CAREER';
}

/**
 * Type guard to narrow DomainInterpretation to WealthDomainInterpretation.
 */
export function isWealthDomainInterpretation(
  interpretation: DomainInterpretation
): interpretation is WealthDomainInterpretation {
  return interpretation.domain === 'WEALTH';
}

export interface LifeAnalysisQualification {
  readonly type: string;
  readonly severity: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly description: string;
}

export type TraceabilityStatus = 'RESOLVED' | 'DEGRADED';

export interface CareerPeriodTimingProduct {
  /** Producer period identity, scoped to this analysis run. Never inferred. */
  readonly periodId?: string;
  readonly parentPeriodId?: string;
  readonly period?: 'MD' | 'AD' | 'PD';
  readonly planet?: Planet;
  readonly effect: TimingActivationEffect;
  readonly direction?: ReasoningDirection;
  /** Canonical attributes, optional only for historical product snapshots. */
  readonly strength?: CareerDashaCanonicalPeriod['strength'];
  readonly role?: CareerDashaCanonicalPeriod['role'];
  readonly semanticStatus?: CareerDashaCanonicalPeriod['semanticStatus'];
  readonly assessment?: CareerDashaCanonicalPeriod['assessment'];
  readonly expressionEvidenceCount?: CareerDashaCanonicalPeriod['expressionEvidenceCount'];
  readonly evidenceBasis?: CareerDashaCanonicalPeriod['evidenceBasis'];
  /** C9 output-record IDs, not DomainEvidence occurrence IDs or upstream source IDs. */
  readonly canonicalEvidenceIds?: readonly string[];
  /** Actual emitted DomainEvidence occurrence IDs, never generated substitutes. */
  readonly evidenceIds: readonly string[];
  readonly traceability?: TraceabilityStatus;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly statement?: string;
  readonly start?: string;
  readonly end?: string;
  readonly evidenceTally?: DashaEvidenceTally;
  readonly reason?: import('../../domain/career/careerDasha/careerDashaPeriodStatement').CareerDashaPeriodReason;
}

export interface CareerTimingProduct {
  readonly status?: TimingAvailabilityStatus;
  /** Direct C9 aggregate direction; old snapshots without it are unassessed. */
  readonly canonicalOverallDirection?: CareerDashaCanonicalAnalysis['overallDirection'];
  readonly canonicalOverallEffect?: CareerDashaCanonicalAnalysis['overallEffect'];
  readonly canonicalSemanticStatus?: CareerDashaCanonicalAnalysis['semanticStatus'];
  readonly canonicalResolutionStatus?: CareerDashaCanonicalAnalysis['resolutionStatus'];
  readonly asOf?: string;
  readonly mahadasha?: CareerPeriodTimingProduct;
  readonly antardasha?: CareerPeriodTimingProduct;
  readonly pratyantardasha?: CareerPeriodTimingProduct;
  /** Omitted optional PD: preserve the C9 status and diagnostics, not a fake node. */
  readonly missingPratyantardasha?: Readonly<Pick<CareerDashaCanonicalPeriod,
    'semanticStatus' | 'assessment' | 'diagnostics' | 'reason'>>;
  readonly currentActivation?: string;
  readonly currentPressure?: string;
  readonly transitEffect?: TransitTriggerEffect;
  readonly transitStatement?: string;
}

export type CareerDashaProductProjectionScope = 'CURRENT' | 'SELECTED';

/** Internal projection carrier, not a new canonical model or serialized AI/snapshot contract. */
export interface CareerDashaProductProjection {
  /** Descriptive metadata only. Never used to select a period or calculate a verdict. */
  readonly scope: CareerDashaProductProjectionScope;
  readonly canonical: CareerDashaCanonicalAnalysis;
  /** Separate C11 conclusion reference; never used to fill an unresolved C9 value. */
  readonly finalSynthesis?: CareerFinalSynthesisResult;
  readonly timing: CareerTimingProduct;
}

export interface WealthPeriodTimingProduct {
  readonly period?: 'MD' | 'AD' | 'PD';
  readonly planet?: Planet;
  readonly effect?: TimingActivationEffect;
  readonly dimensions: {
    readonly accumulation: TimingActivationEffect;
    readonly gains: TimingActivationEffect;
    readonly fortune: TimingActivationEffect;
    readonly speculation: TimingActivationEffect;
  };
  readonly evidenceIds: readonly string[];
  readonly traceability?: TraceabilityStatus;
  readonly statement?: string;
}

export interface WealthTimingProduct {
  readonly status?: TimingAvailabilityStatus;
  readonly asOf?: string;
  readonly mahadasha?: WealthPeriodTimingProduct;
  readonly antardasha?: WealthPeriodTimingProduct;
  readonly pratyantardasha?: WealthPeriodTimingProduct;
  readonly currentActivation?: string;
  readonly transitEffect?: TransitTriggerEffect;
  readonly transitStatement?: string;
}

export interface LifeAnalysisOverallViewModel {
  readonly status: LifeAnalysisStatus;
  readonly statement: string;
  readonly headline?: string;
  readonly strongestDomainIds?: readonly DomainId[];
  readonly challengedDomainIds?: readonly DomainId[];
  /** @deprecated Legacy snapshots only; use strongestDomainIds. */
  readonly strongestDomainNames?: readonly string[];
  /** @deprecated Legacy snapshots only; use challengedDomainIds. */
  readonly challengedDomainNames?: readonly string[];
}

export interface LifeAnalysisDomainSummaryViewModel {
  readonly domain: 'CAREER' | 'WEALTH' | DomainId;
  readonly displayName: string;
  readonly status: LifeAnalysisStatus;
  readonly strength: SynthesisDomainStrength;
  readonly confidence: ConfidenceLevel;
  readonly conclusion: string;
  readonly headline?: string;
  readonly statement?: string;
  readonly supportingEvidenceCount: number;
  readonly challengingEvidenceCount: number;
}

export interface LifeAnalysisCareerDetailViewModel {
  readonly careerNarrativeProjection?: import('../../domain/career/careerFinalSynthesis/careerNarrativeProjection').CareerNarrativeProjection;
  readonly integratedInterpretation?: import('../analysis/careerIntegratedInterpretationViewModel').ProductCareerIntegratedInterpretation;
  /** FIX-11E: source-only planetary findings, never additional C11 evidence. */
  readonly planetaryQualifications?: readonly import('../../domain/career/planetaryQualification/planetStrengthQualificationIntegration').PlanetaryQualificationProjection[];
  readonly natalFoundation?: import('../../domain/career/natalFoundation/careerNatalFoundationTypes').CareerNatalFoundation;
  readonly canonicalFinalSynthesis?: import('../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes').CareerFinalSynthesisResult;
  readonly canonicalExpressionAnalysis?: import('../../domain/career/careerExpression/careerExpressionTypes').CareerExpressionCanonicalResult;
  readonly c8ExpressionCoverage?: CareerC8ExpressionCoverage;
  readonly careerOrchestrationQuarantineRecords?: readonly import('../../domain/career/orchestration/canonicalCareerContracts').OrchestrationQuarantineRecord[];
  readonly analyticalAxes?: import('../../domain/career/careerFinalSynthesis/careerAnalyticalAxes').CareerAnalyticalAxes;
  readonly careerOutcomeAnalysis?: import('../../domain/career/careerOutcomeQualification/careerOutcomeTypes').CareerOutcomeAnalysis;
  readonly careerNatalPathwayAssessment?: import('../../domain/career/careerPathway/careerNatalPathwayTypes').CareerNatalPathwayAssessment;
  readonly careerEventTimeline?: import('../../domain/career/careerEventTimeline/careerEventTimelineTypes').CareerEventTimelineAnalysis;
  readonly confidenceCoverage?: import('../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes').CareerConfidenceCoverage;
  readonly confidenceReasons?: readonly import('../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes').CareerConfidenceReason[];
  readonly traceCompleteness?: import('../../domain/careerWealth/reasoningTrace/reasoningTraceCompleteness').ReasoningTraceCompleteness;
  readonly natalPromise: DomainStrength | 'UNAVAILABLE';
  readonly d10Relationship: VargaRelationship;
  readonly currentDashaEffect?: TimingActivationEffect | 'UNAVAILABLE' | string;
  readonly currentTransitEffect?: TransitTriggerEffect | 'UNAVAILABLE' | string;
  readonly currentActivation?: string;
  readonly currentPressure?: string;
  readonly dominantManifestations?: readonly string[];
  readonly manifestations?: readonly string[];
  readonly headline?: string;
  readonly statement?: string;
  readonly promiseHeadline?: string;
  readonly promiseStatement?: string;
  readonly status?: DomainStrength | 'UNAVAILABLE';
  readonly capacityLevel?: string;
  readonly actionableTakeaways?: readonly string[];
  readonly d10Statement?: string;
  readonly qualifications?: readonly LifeAnalysisQualification[];
  readonly timing?: CareerTimingProduct;
  readonly currentTimingEffect?: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
  /** Canonical C9 hierarchy and E-04B period projection. Absent if C9 is absent. */
  readonly canonicalDashaProjection?: CareerDashaProductProjection;
  /** @deprecated Historical DTO only. New Life Analysis mapping never synthesizes it. */
  readonly dashaHierarchy?: DashaCareerHierarchySynthesis;
  readonly manifestationSynthesis?: readonly CareerManifestationSynthesis[];
  /** Legacy compatibility projection only; use canonicalFinalSynthesis for Career conclusions. */
  readonly finalSynthesis?: CareerWealthFinalSynthesis;
  readonly profession?: CareerProfessionAnalysis;
  readonly diagnostics?: DomainInterpretation['diagnostics'];
}

export interface LifeAnalysisWealthDetailViewModel {
  readonly traceCompleteness?: import('../../domain/careerWealth/reasoningTrace/reasoningTraceCompleteness').ReasoningTraceCompleteness;
  readonly natalPromise: DomainStrength | 'UNAVAILABLE';
  readonly d2Relationship: VargaRelationship;
  readonly d2AvailabilityReason?: string;
  readonly currentDashaEffect?: TimingActivationEffect | 'UNAVAILABLE' | string;
  readonly currentTransitEffect?: TransitTriggerEffect | 'UNAVAILABLE' | string;
  readonly overallStatus: WealthDimensionStatus | 'UNAVAILABLE';
  readonly accumulationStatus: WealthDimensionStatus | 'UNAVAILABLE';
  readonly gainsStatus: WealthDimensionStatus | 'UNAVAILABLE';
  readonly fortuneStatus: WealthDimensionStatus | 'UNAVAILABLE';
  readonly speculationStatus: WealthDimensionStatus | 'UNAVAILABLE';
  readonly dimensions?: readonly WealthDimensionInterpretation[];
  readonly dominantManifestations?: readonly string[];
  readonly headline?: string;
  readonly statement?: string;
  readonly promiseHeadline?: string;
  readonly promiseStatement?: string;
  readonly status?: DomainStrength | 'UNAVAILABLE';
  readonly accumulation?: { readonly status?: WealthDimensionStatus | 'UNAVAILABLE'; readonly statement?: string };
  readonly gains?: { readonly status?: WealthDimensionStatus | 'UNAVAILABLE'; readonly statement?: string };
  readonly fortune?: { readonly status?: WealthDimensionStatus | 'UNAVAILABLE'; readonly statement?: string };
  readonly speculation?: { readonly status?: WealthDimensionStatus | 'UNAVAILABLE'; readonly statement?: string };
  readonly d2Statement?: string;
  readonly qualifications?: readonly LifeAnalysisQualification[];
  readonly timing?: WealthTimingProduct;
  readonly dimensionTiming?: {
    readonly accumulation: TimingActivationEffect | 'UNAVAILABLE';
    readonly gains: TimingActivationEffect | 'UNAVAILABLE';
    readonly fortune: TimingActivationEffect | 'UNAVAILABLE';
    readonly speculation: TimingActivationEffect | 'UNAVAILABLE';
  };
  readonly currentTimingEffect?: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
  readonly dashaHierarchy?: DashaWealthHierarchySynthesis;
  readonly manifestationSynthesis?: WealthManifestationSynthesis;
  readonly finalSynthesis?: CareerWealthFinalSynthesis;
  readonly diagnostics?: DomainInterpretation['diagnostics'];
  readonly evidenceProduction?: 'PARTIAL' | 'INSUFFICIENT';
}

export interface LifeAnalysisTimingDomainEffect {
  readonly domain: DomainId | string;
  readonly effect: string;
}

export interface LifeAnalysisTimingViewModel {
  readonly source: 'DASHA' | 'TRANSIT';
  readonly level?: string;
  readonly planet?: string;
  readonly title: string;
  readonly period?: string;
  readonly domains: readonly LifeAnalysisTimingDomainEffect[];
  readonly statement: string;
  readonly evidenceCount: number;
  readonly isConflict: boolean;
}

export interface LifeAnalysisConflictViewModel {
  readonly type: CrossDomainConflictType;
  readonly severity: CrossDomainSeverity;
  readonly domains: readonly string[];
  readonly statement: string;
  readonly evidenceCount: number;
}

export interface LifeAnalysisEvidenceViewModel {
  readonly id: string;
  readonly role: 'SUPPORTING' | 'CHALLENGING' | 'CONFLICTING' | 'NEUTRAL';
  readonly statement: string;
  readonly source: string;
  readonly domain?: string;
}

export interface LifeAnalysisCompletenessViewModel {
  readonly overall: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA';
  readonly label: string;
}

export interface LifeAnalysisViewModel {
  readonly status: 'READY' | 'PARTIAL' | 'INSUFFICIENT_DATA';
  readonly overall: LifeAnalysisOverallViewModel;
  readonly strongestDomains: readonly LifeAnalysisDomainSummaryViewModel[];
  readonly domains: readonly LifeAnalysisDomainSummaryViewModel[];
  readonly sharedTiming: readonly LifeAnalysisTimingViewModel[];
  readonly conflicts: readonly LifeAnalysisConflictViewModel[];
  readonly confidence: LifeAnalysisConfidence;
  readonly completeness: LifeAnalysisCompletenessViewModel;
  readonly evidence: readonly LifeAnalysisEvidenceViewModel[];
  readonly why: WhyExperienceViewModel;
  readonly careerWhy?: WhyExperienceViewModel;
  readonly wealthWhy?: WhyExperienceViewModel;
  readonly careerDetail?: LifeAnalysisCareerDetailViewModel;
  readonly wealthDetail?: LifeAnalysisWealthDetailViewModel;
  readonly activeDasha?: LifeAnalysisActiveDashaViewModel;
}

export interface LifeAnalysisProductState {
  readonly status: LifeAnalysisProductStatus;
  readonly analysis?: LifeAnalysisViewModel;
  readonly aiExplanation?: AiExplanationResult;
  readonly errorMessage?: string;
  readonly temporalState?: AnalysisTemporalState;
  readonly career?: DomainInterpretation;
  readonly wealth?: DomainInterpretation;
  readonly lifeAnalysis?: LifeAnalysis;
  /**
   * PBA-07: Internal career artifacts for selected-period synthesis.
   * Internal-only field for passing already-computed canonical artifacts to the selected-period builder.
   * Never mapped into ProductAnalysis directly - used only for projection into ProductSelectedPeriodSynthesis.
   */
  readonly careerArtifacts?: CareerInternalArtifacts;
  /**
   * PBA-09: Domain interpretations for AI explanation.
   * Internal-only field for passing domain interpretations to AI context.
   */
  readonly domainInterpretations?: readonly DomainInterpretation[];
}
