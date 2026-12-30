import { Planet, Sign, NatalGrahaDrishti } from '../../types';
import type { DashaYogaReference } from '../../engine/dashaInterpretation/dashaInterpretationTypes';
import type { TimingActivationEffect } from '../../domain/interpretation/DomainInterpretationTypes';
import type { TimingActivationEffect as DashaHierarchyEffect } from '../../domain/reasoning/reasoningTypes';
import type { WealthSubthemeKey } from '../../engine/themeInterpretation/wealthThemeInterpretationTypes';
import type {
  CareerDashaCanonicalEffect,
  CareerDashaCanonicalLevel
} from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerPlanetaryConditionAssessment } from '../../domain/career/careerPlanetaryCondition';
import type {
  CareerDashaActivationDiagnosticCode,
  CareerDashaExpressionAnalysisStatus
} from '../../domain/career/careerDasha/careerDashaActivationTypes';
import type {
  ConcurrentChallenge,
  DashaHierarchyResolutionStatus,
  DomainStrength,
  ReasoningDirection,
  SubordinateRefinement,
  TimingLevel
} from '../../domain/reasoning/reasoningTypes';
import type { DashaLordRelationshipAssessment } from '../../domain/reasoning/dashaRelationshipAssessment';
import type { TimingEffect, TimingSourceCategory } from '../../domain/timing/careerWealthTiming/careerWealthTimingTypes';
import type { CareerManifestationMode } from '../../domain/career/manifestation/careerManifestationSynthesisTypes';
import type { CareerConfidenceCoverage, CareerConfidenceReason } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { ReasoningTraceCompleteness } from '../../domain/careerWealth/reasoningTrace/reasoningTraceCompleteness';
import type { WealthManifestationDimension } from '../../domain/wealth/manifestation/wealthManifestationTypes';
import type { WealthDimension } from '../../domain/wealth/wealthTypes';
import type {
  FinalDomainStatus,
  FinalDomainConfidence,
  SynthesisAxisStatus,
  FinalSynthesisActivationHierarchy
} from '../../domain/careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes';
import type { VargaRelationship } from '../../domain/interpretation/DomainInterpretationTypes';
import type {
  SelectedPeriodSynthesisValue
} from '../../domain/synthesis/selectedPeriodSynthesis';
import {
  AiAvailability,
  AiConfidence,
  AiContextSchemaVersion,
  AiEvidenceEffect
} from './aiTypes';
import type { DomainInterpretationAiProjection } from '../../domain/interpretation';
import type { LifeAnalysisAiProjection } from '../../domain/synthesis';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type {
  CareerProfessionAnalysis,
  CareerProfessionCandidate,
  CareerProfessionEvidence,
  CareerProfessionD10Status
} from '../../domain/career/careerProfession/careerProfessionTypes';

export type { DomainInterpretationAiProjection, LifeAnalysisAiProjection, TimingActivationEffect, WealthSubthemeKey, TimingSourceCategory };

export type AiLifeAnalysisProjection = Omit<
  LifeAnalysisAiProjection,
  'confidence' | 'domainSummaries'
> & {
  readonly confidence: AiConfidence;
  readonly domainSummaries: readonly (
    Omit<LifeAnalysisAiProjection['domainSummaries'][number], 'confidence'> & {
      readonly confidence: AiConfidence;
    }
  )[];
};

export type AiDomainInterpretationProjection = Omit<
  DomainInterpretationAiProjection,
  'conclusion' | 'vargaConfirmations' | 'manifestations'
> & {
  readonly conclusion: Omit<
    DomainInterpretationAiProjection['conclusion'],
    'confidence'
  > & {
    readonly confidence: AiConfidence;
  };
  readonly vargaConfirmations: readonly (
    Omit<
      DomainInterpretationAiProjection['vargaConfirmations'][number],
      'confidence'
    > & {
      readonly confidence?: AiConfidence;
    }
  )[];
  readonly manifestations: readonly (
    Omit<
      DomainInterpretationAiProjection['manifestations'][number],
      'confidence'
    > & {
      readonly confidence: AiConfidence;
    }
  )[];
};

export type CareerNatalPromise =
  | 'STRONG'
  | 'SUPPORTED'
  | 'MIXED'
  | 'ADVERSE'
  | 'UNAVAILABLE';

export type CareerD10Relationship =
  | 'CONFIRMS'
  | 'PARTIALLY_CONFIRMS'
  | 'MODIFIES'
  | 'CONFLICTS'
  | 'UNAVAILABLE';

export type AiEvidencePriority =
  | 'PRIMARY'
  | 'SECONDARY'
  | 'CONFIRMATORY'
  | 'TIMING';

export type AiEvidenceDimension =
  | 'NATAL_STRUCTURE'
  | 'MODIFIER'
  | 'CONFIRMATION'
  | 'TIMING';

export type AiEvidenceSource =
  | 'PLANET'
  | 'HOUSE'
  | 'YOGA'
  | 'FUNCTIONAL_ROLE'
  | 'STRENGTH'
  | 'DASHA'
  | 'D9'
  | 'D10'
  | 'CAREER'
  | 'WEALTH'
  | 'LIFE_THEME'
  | 'ASPECT'
  | 'D2'
  | 'TRANSIT'
  | 'UNKNOWN';

export type AiEvidenceStrength = 'STRONG' | 'MODERATE' | 'WEAK' | 'UNKNOWN';

export interface AscendantFact {
  readonly sign: Sign;
  readonly lord: Planet;
  readonly lordHouse?: number;
  readonly lordSign?: Sign;
}

export interface PlanetFactSummary {
  readonly planet: Planet;
  readonly sign: Sign;
  readonly house: number;
  readonly dignity?: string;
  readonly state?: string;
  readonly functionalRoles: readonly string[];
  readonly ownedHouses: readonly number[];
  readonly strengthStatus?: string;
  readonly nakshatra?: string;
  readonly nakshatraPada?: number;
}

export interface HouseFactSummary {
  readonly house: number;
  readonly sign: Sign;
  readonly lord: Planet;
  readonly occupants: readonly Planet[];
  readonly aspectingPlanets: readonly Planet[];
}

export interface YogaFactSummary {
  readonly type: string;
  readonly category: string;
  readonly status:
  | 'PRESENT'
  | 'WEAKENED'
  | 'STRONG'
  | 'CANCELLED'
  | 'UNKNOWN';
  readonly strength?: string;
  readonly planets: readonly Planet[];
  readonly houses: readonly number[];
}

export interface DashaPeriodFact {
  readonly planet: Planet;
  readonly level: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
  readonly start: string;
  readonly end: string;
}

export interface ActiveDashaFact {
  readonly mahadasha: Planet;
  readonly antardasha?: Planet;
  readonly pratyantardasha?: Planet;
}

export interface DashaPeriodStrengthFacts {
  readonly availability: string;
  readonly totalRupa?: number;
  readonly totalShastiamsa?: number;
  readonly percentageOfMinimum?: number;
  readonly meetsMinimum?: boolean;
  readonly shadbalaStatus?: string;
}

/**
 * Planetary-level directional synthesis only. `effect` here means the planet's overall directional tendency, NOT a domain outcome (Career/Wealth/etc.). Domain direction is a separate contract.
 */
export interface DashaPeriodSynthesisFacts {
  readonly effect: string;
  readonly confidence: number;
  readonly supportingEvidenceIds: readonly string[];
  readonly challengingEvidenceIds: readonly string[];
  readonly neutralEvidenceIds: readonly string[];
  readonly summary: string;
}

export interface DashaDomainSynthesisFacts {
  readonly domain: string;
  readonly effect: string;
  readonly confidence: number;
  readonly supportingEvidenceIds: readonly string[];
  readonly challengingEvidenceIds: readonly string[];
  readonly neutralEvidenceIds: readonly string[];
  readonly activatedHouses: readonly number[];
  readonly summary: string;
}

export interface CanonicalCareerActivationFacts {
  readonly level: CareerDashaCanonicalLevel;
  readonly planet?: Planet;
  readonly effect: CareerDashaCanonicalEffect;
  readonly direction: ReasoningDirection;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly afflictionAssessed?: boolean;
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly expressionEvidenceCount?: number;
  readonly evidenceIds: readonly string[];
  readonly sourceIds: readonly string[];
  readonly ruleIds: readonly string[];
  readonly statement: string;
}

export interface DashaPeriodFacts {
  readonly level: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly placement: {
    readonly house: number;
    readonly sign: string;
  };
  readonly ownedHouses: readonly number[];
  readonly functionalRoles: readonly string[];
  readonly functionalNature?: string;
  readonly dignity?: string;
  readonly state?: string;
  readonly strength?: DashaPeriodStrengthFacts;
  readonly castAspects?: readonly NatalGrahaDrishti[];
  readonly receivedAspects?: readonly NatalGrahaDrishti[];
  readonly yogaParticipation?: readonly DashaYogaReference[];
  readonly evidenceIds: readonly string[];
  readonly confidence?: AiConfidence;
  readonly planetarySynthesis?: DashaPeriodSynthesisFacts;
  readonly canonicalCareerActivation?: CanonicalCareerActivationFacts;
  readonly domainSynthesis?: readonly DashaDomainSynthesisFacts[];
}

export interface DashaPairFacts {
  readonly mahadashaLord: Planet;
  readonly antardashaLord: Planet;
  readonly sharedHouses: readonly number[];
  readonly combinedHouseSet: readonly number[];
  readonly relationshipEvidenceIds: readonly string[];
}

export interface DashaInterpretationFacts {
  readonly status: 'AVAILABLE' | 'UNAVAILABLE';
  readonly mahadasha?: DashaPeriodFacts;
  readonly antardasha?: DashaPeriodFacts;
  readonly pratyantardasha?: DashaPeriodFacts;
  readonly pair?: DashaPairFacts;
  readonly evidenceIds: readonly string[];
  readonly confidence?: AiConfidence;
  readonly asOf?: string;
}

export interface DashaFacts {
  readonly system: 'VIMSHOTTARI';
  readonly periods: readonly DashaPeriodFact[];
  readonly active?: ActiveDashaFact;
  readonly asOf?: string;
  readonly interpretation?: DashaInterpretationFacts;
}

export interface DivisionalFact {
  readonly varga: 'D9' | 'D10' | 'D2';
  readonly status: AiAvailability;
  readonly ascendantSign?: Sign;
  readonly confidence?: AiConfidence;
  readonly reason?: string;
}

export interface DivisionalFacts {
  readonly d9: DivisionalFact;
  readonly d10: DivisionalFact;
  readonly d2?: DivisionalFact;
}

export interface DashaHierarchyLevelFact {
  readonly level: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
  readonly role: 'PRIMARY' | 'MODIFIER' | 'TRIGGER';
  readonly planet?: Planet;
  readonly effect: TimingActivationEffect;
  readonly conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE';
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly start?: string;
  readonly end?: string;
}

export interface CareerHierarchyFact {
  readonly primary: DashaHierarchyLevelFact;
  readonly modifier: DashaHierarchyLevelFact;
  readonly trigger: DashaHierarchyLevelFact;
  readonly overallEffect: DashaHierarchyEffect | null;
  readonly resolutionStatus?: DashaHierarchyResolutionStatus;
  readonly governingLevel?: 'MD';
  readonly dominantLevel?: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements?: readonly SubordinateRefinement[];
  readonly diagnosticCodes?: readonly string[];
  readonly evidenceIds?: readonly string[];
  readonly traceability?: 'RESOLVED' | 'DEGRADED';
  readonly summary?: string;
}

export interface CareerPeriodTimingFact {
  readonly period: 'MD' | 'AD' | 'PD';
  readonly planet?: Planet;
  readonly effect: TimingActivationEffect;
  readonly direction?: ReasoningDirection;
  readonly conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE';
  readonly expressionAnalysisStatus?: CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly evidenceIds: readonly string[];
  readonly traceability?: 'RESOLVED' | 'DEGRADED';
  readonly statement?: string;
  readonly start?: string;
  readonly end?: string;
}

export interface CareerTimingFactorFact {
  readonly id: string;
  readonly planet: Planet;
  readonly category: TimingSourceCategory;
  readonly direction: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly weight: number;
  readonly statement: string;
  readonly houses?: readonly number[];
  readonly natalEvidenceIds?: readonly string[];
  readonly dashaEvidenceIds?: readonly string[];
  readonly transitingPlanet?: Planet;
  readonly targetPlanet?: Planet;
  readonly dashaPlanet?: Planet;
}

export interface CareerTimingSynthesisFact {
  readonly reasoningVersion: 'CW-03';
  readonly natalPromise: DomainStrength;
  /** @deprecated Historical compatibility only. */
  readonly dashaEffect?: string;
  readonly transitEffect: string;
  /** @deprecated Historical compatibility only. */
  readonly overallEffect?: TimingEffect;
  /** @deprecated Historical compatibility only. */
  readonly confidence?: number;
  readonly factors: readonly CareerTimingFactorFact[];
  readonly summary: string;
}

export interface CareerTimingFact {
  readonly status: 'AVAILABLE' | 'UNAVAILABLE';
  readonly asOf?: string;
  readonly mahadasha?: CareerPeriodTimingFact;
  readonly antardasha?: CareerPeriodTimingFact;
  readonly pratyantardasha?: CareerPeriodTimingFact;
  readonly hierarchy?: CareerHierarchyFact;
  readonly timingSynthesis?: CareerTimingSynthesisFact;
}

export interface CareerManifestationFactorFact {
  readonly id: string;
  readonly mode: CareerManifestationMode;
  readonly direction: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly weight: number;
  readonly source: 'NATAL' | 'DASHA' | 'TRANSIT' | 'D10';
  readonly statement: string;
  readonly evidenceIds?: readonly string[];
  readonly dashaEvidenceIds?: readonly string[];
  readonly transitEvidenceIds?: readonly string[];
}

export interface CareerManifestationSynthesisFact {
  readonly reasoningVersion: 'CW-04';
  readonly mode: CareerManifestationMode;
  readonly status:
  | 'STRONGLY_SUPPORTED'
  | 'SUPPORTED'
  | 'MIXED'
  | 'CHALLENGED'
  | 'INSUFFICIENT_DATA';
  readonly confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly natalSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly dashaSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly transitSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly d10Support: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly factors: readonly CareerManifestationFactorFact[];
  readonly summary: string;
}

export interface ManifestationSummaryFact {
  readonly mode: string;
  readonly status: string;
  readonly confidence: AiConfidence;
}

export interface WealthDimensionFinalSynthesisFact {
  readonly status: FinalDomainStatus;
  readonly finalStatus?: FinalDomainStatus;
  readonly promiseStatus?: FinalDomainStatus;
  readonly activationStatus?: SynthesisAxisStatus;
  readonly activationConfidence?: FinalDomainConfidence;
  readonly activationStrength?: number;
  readonly activationSummary?: string;
  readonly activationHierarchy?: FinalSynthesisActivationHierarchy;
  readonly timingStatus?: SynthesisAxisStatus;
  readonly divisionalStatus?: VargaRelationship;
  readonly manifestationStatus?: FinalDomainStatus;
  readonly confidence: FinalDomainConfidence;
  readonly primaryPromise: DomainStrength;
  readonly dashaEffect: string;
  readonly timingEffect: string;
  readonly divisionalEffect: string;
  readonly summary: string;
  readonly ruleIds?: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly natalEvidenceIds?: readonly string[];
  readonly natalRuleIds?: readonly string[];
}

export interface CareerWealthFinalSynthesisFact {
  readonly reasoningVersion: 'CW-05';
  readonly domain: 'CAREER' | 'WEALTH';
  readonly status: FinalDomainStatus;
  readonly finalStatus?: FinalDomainStatus;
  readonly promiseStatus?: FinalDomainStatus;
  readonly activationStatus?: SynthesisAxisStatus;
  readonly activationConfidence?: FinalDomainConfidence;
  readonly activationStrength?: number;
  readonly activationSummary?: string;
  readonly activationHierarchy?: FinalSynthesisActivationHierarchy;
  readonly timingStatus?: SynthesisAxisStatus;
  readonly divisionalStatus?: VargaRelationship;
  readonly d2AvailabilityReason?: string;
  readonly manifestationStatus?: FinalDomainStatus;
  readonly confidence: FinalDomainConfidence;
  readonly primaryPromise: DomainStrength | string;
  readonly primaryStrength?: DomainStrength;
  readonly secondaryStrengths?: readonly WealthDimension[];
  readonly manifestationSummary: readonly ManifestationSummaryFact[];
  readonly strongestAreas: readonly string[];
  readonly challengedAreas: readonly string[];
  readonly dashaEffect: string;
  readonly timingEffect: string;
  readonly divisionalEffect: string;
  readonly keySupport: readonly string[];
  readonly keyChallenges: readonly string[];
  readonly summary: string;
  readonly ruleIds: readonly string[];
  readonly evidenceIds: readonly string[];
  readonly natalEvidenceIds?: readonly string[];
  readonly natalRuleIds?: readonly string[];
  readonly dimensions?: Partial<Record<WealthDimension, WealthDimensionFinalSynthesisFact>>;
  readonly speculativePropensity?: 'VERY_STRONG' | 'STRONG' | 'MODERATE' | 'MIXED' | 'CHALLENGED' | 'INSUFFICIENT_DATA';
}

/**
 * P2-10B AI DTO: Career canonical expression fact.
 * Projects a C11 expression into AI context.
 */
export interface AiCareerCanonicalExpressionFact {
  readonly mode: string;
  readonly direction: string;
  readonly strength: string;
  readonly statement: string;
}

/**
 * P2-10B AI DTO: Career canonical conflict fact.
 * Projects a C11 conflict into AI context.
 */
export interface AiCareerCanonicalConflictFact {
  readonly layers: readonly string[];
  readonly description: string;
}

/**
 * P2-10B AI DTO: Career canonical evidence trace.
 * Mirrors CareerFinalSynthesisResult.evidenceTrace.
 */
export interface AiCareerCanonicalEvidenceTrace {
  readonly evidenceIds: readonly string[];
  readonly sourceIds: readonly string[];
  readonly ruleIds: readonly string[];
}

export interface AiCareerD10DimensionCoverageFact {
  readonly expressionId: string;
  readonly mode: string;
  readonly resolvedIndicatorCount: number;
  readonly configuredIndicatorCount: number;
}

/**
 * P2-10B AI DTO: Career canonical C11 fact.
 * Projects the authoritative C11 result into AI context.
 */
export interface AiCareerCanonicalC11Fact {
  readonly reasoningVersion: 'C11';
  readonly finalStatus: string;
  readonly finalDirection: string;
  readonly finalStrength: string;
  readonly confidence: AiConfidence;
  readonly confidenceCoverage: CareerConfidenceCoverage;
  readonly confidenceReasons: readonly CareerConfidenceReason[];
  readonly traceCompleteness?: ReasoningTraceCompleteness;
  readonly natalDirection: string;
  readonly natalStrength: string;
  readonly expressionStatus: string;
  readonly d10Direction: string;
  readonly d10Effect: string;
  readonly dashaEffect: string;
  readonly dashaDirection: string;
  readonly timingStatus: string;
  readonly transitDirection: string;
  readonly currentPressure: string;
  readonly expressions: readonly AiCareerCanonicalExpressionFact[];
  readonly d10DimensionCoverage?: readonly AiCareerD10DimensionCoverageFact[];
  readonly strongestExpressions: readonly string[];
  readonly challengedExpressions: readonly string[];
  readonly conflicts: readonly AiCareerCanonicalConflictFact[];
  readonly statement: string;
  // Canonical provenance fields (distinct identity namespace from AI evidence)
  readonly canonicalEvidenceIds: readonly string[];
  readonly canonicalSourceIds: readonly string[];
  readonly canonicalRuleIds: readonly string[];
  readonly canonicalEvidenceTrace: AiCareerCanonicalEvidenceTrace;
}

/**
 * P2-10B AI DTO: Career profession evidence fact.
 * Projects profession evidence into AI context.
 */
export interface AiCareerProfessionEvidenceFact {
  readonly evidenceId: string;
  readonly basis: string;
  readonly sourceIds: readonly string[];
  readonly ruleId: string;
  readonly statement: string;
  readonly linkage?: 'COMPLETE' | 'PARTIAL';
  readonly resolvedMechanismIds?: readonly string[];
  readonly unresolvedMechanismIds?: readonly string[];
}

/**
 * P2-10B AI DTO: Career profession candidate fact.
 * Projects a profession candidate into AI context.
 */
export interface AiCareerProfessionCandidateFact {
  readonly candidateId: string;
  readonly domain: string;
  readonly family: string;
  readonly basis: string;
  readonly expressionTypes: readonly string[];
  readonly mechanismTypes: readonly string[];
  readonly patternIds: readonly string[];
  readonly d10Status: CareerProfessionD10Status;
  readonly evidence: readonly AiCareerProfessionEvidenceFact[];
  readonly domainEvidenceIds: readonly string[];
  readonly relatedEvidenceIds: readonly string[];
  readonly ruleId: string;
}

/**
 * P2-10B AI DTO: Career profession status.
 * Status of profession analysis in AI context.
 */
export type AiCareerProfessionStatus = 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA';

/**
 * P2-10B AI DTO: Career profession fact.
 * Projects the precomputed P2-10A CareerProfessionAnalysis into AI context.
 */
export interface AiCareerProfessionFact {
  readonly availability: AiAvailability;
  readonly status: AiCareerProfessionStatus;
  readonly candidates: readonly AiCareerProfessionCandidateFact[];
  readonly unresolvedExpressionTypes: readonly string[];
  readonly mappedTypes: readonly string[];
  readonly missingInputs: readonly string[];
  readonly d10Status: CareerProfessionD10Status;
}

export interface AiCareerIntegratedInterpretationSection {
  readonly sectionId: string;
  readonly title: string;
  readonly status: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
  readonly headline?: string;
  readonly paragraphs: readonly string[];
  readonly claimIds: readonly string[];
  readonly limitationCodes: readonly string[];
}

/**
 * Resolution of a claim's evidenceIdentityKeys against the AI context
 * evidence lookup map only. This classifies lookup hit/miss for prompt
 * traceability; it is NOT a canonical validity verdict — canonical claim
 * validity is owned by Phase 3 evidence accounting.
 */
export type AiCareerClaimContextReferenceResolution =
  | 'UNASSESSED'
  | 'RESOLVED'
  | 'PARTIAL'
  | 'UNRESOLVED';

export interface AiCareerIntegratedInterpretationClaim {
  readonly id: string;
  readonly kind: string;
  readonly status: string;
  readonly statementCode: string;
  readonly canonicalSources: readonly string[];
  readonly evidenceIdentityKeys: readonly string[];
  readonly occurrenceIds: readonly string[];
  readonly relationshipIds: readonly string[];
  readonly limitationCodes: readonly string[];
  readonly parameters: Readonly<Record<string, string | number | boolean>>;
  /**
   * AI-context reference resolution only: whether each evidenceIdentityKey
   * was found in the AI evidence lookup map. Canonical claim validity is
   * owned by Phase 3 evidence accounting, not by this field.
   */
  readonly aiContextReferenceResolution: AiCareerClaimContextReferenceResolution;
  readonly unresolvedEvidenceIdentityKeys: readonly string[];
}

export interface AiCareerIntegratedInterpretationLimitation {
  readonly code: string;
  readonly affectedAssessment: string;
  readonly preventsClaims: readonly string[];
}

export interface AiCareerIntegratedInterpretationFact {
  readonly availability: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
  readonly headline: string;
  readonly summary: string;
  readonly overallExplanation: string;
  readonly sections: readonly AiCareerIntegratedInterpretationSection[];
  readonly claims: readonly AiCareerIntegratedInterpretationClaim[];
  readonly limitations: readonly AiCareerIntegratedInterpretationLimitation[];
  readonly diagnostics: readonly string[];
}

export interface CareerFact {
  readonly status:
  | 'STRONGLY_SUPPORTED'
  | 'SUPPORTED'
  | 'NEUTRAL'
  | 'MIXED'
  | 'CHALLENGED'
  | 'LIMITED_EVIDENCE';
  readonly confidence?: AiConfidence;
  readonly natalPromise: CareerNatalPromise;
  readonly d10Relationship: CareerD10Relationship;
  readonly supportingFactors: readonly string[];
  readonly challengingFactors: readonly string[];
  readonly conditionalFactors?: readonly string[];
  readonly timing?: CareerTimingFact;
  readonly manifestationSynthesis?: readonly CareerManifestationSynthesisFact[];
  /** Compatibility shape only; canonical Career conclusions are exposed through canonicalC11. */
  readonly finalSynthesis?: CareerWealthFinalSynthesisFact;
  readonly canonicalC11?: AiCareerCanonicalC11Fact;
  readonly integratedInterpretation?: AiCareerIntegratedInterpretationFact;
  readonly profession: AiCareerProfessionFact;
}

export interface WealthDimensionHierarchyFact {
  readonly dimension: WealthSubthemeKey;
  readonly primary: DashaHierarchyEffect;
  readonly modifier: DashaHierarchyEffect;
  readonly trigger: DashaHierarchyEffect;
  readonly overallEffect: DashaHierarchyEffect | null;
  readonly resolutionStatus?: DashaHierarchyResolutionStatus;
  readonly governingLevel?: 'MD';
  readonly dominantLevel?: TimingLevel | 'NONE';
  readonly relationshipAssessment?: DashaLordRelationshipAssessment;
  readonly concurrentChallenge?: ConcurrentChallenge;
  readonly subordinateRefinements?: readonly SubordinateRefinement[];
  readonly diagnosticCodes?: readonly string[];
}

export interface WealthHierarchyFact {
  readonly primary: DashaHierarchyLevelFact;
  readonly modifier: DashaHierarchyLevelFact;
  readonly trigger: DashaHierarchyLevelFact;
  readonly dimensions: readonly WealthDimensionHierarchyFact[];
  readonly evidenceIds?: readonly string[];
  readonly traceability?: 'RESOLVED' | 'DEGRADED';
  readonly summary?: string;
}

export interface WealthPeriodTimingFact {
  readonly period: 'MD' | 'AD' | 'PD';
  readonly planet?: Planet;
  readonly effect?: string;
  readonly dimensions: {
    readonly accumulation: string;
    readonly gains: string;
    readonly fortune: string;
    readonly speculation: string;
  };
  readonly evidenceIds: readonly string[];
  readonly statement?: string;
}

export interface WealthTimingFactorFact {
  readonly id: string;
  readonly planet: Planet;
  readonly category: TimingSourceCategory;
  readonly direction: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly weight: number;
  readonly statement: string;
  readonly dimension: WealthDimension | string;
  readonly houses?: readonly number[];
  readonly natalEvidenceIds?: readonly string[];
  readonly dashaEvidenceIds?: readonly string[];
  readonly transitingPlanet?: Planet;
  readonly targetPlanet?: Planet;
  readonly dashaPlanet?: Planet;
}

export interface WealthTimingSynthesisFact {
  readonly reasoningVersion: 'CW-03';
  readonly dimensions: Record<WealthDimension | string, {
    readonly dimension: WealthDimension | string;
    readonly natalPromise: DomainStrength;
    readonly dashaEffect: string;
    readonly transitEffect: string;
    readonly overallEffect: TimingEffect;
    readonly confidence: number;
    readonly factors: readonly WealthTimingFactorFact[];
    readonly summary: string;
  }>;
  readonly overallSummary: string;
}

export interface WealthTimingFact {
  readonly status: 'AVAILABLE' | 'UNAVAILABLE';
  readonly asOf?: string;
  readonly mahadasha?: WealthPeriodTimingFact;
  readonly antardasha?: WealthPeriodTimingFact;
  readonly pratyantardasha?: WealthPeriodTimingFact;
  readonly hierarchy?: WealthHierarchyFact;
  readonly timingSynthesis?: WealthTimingSynthesisFact;
}

export interface WealthSubthemeFact {
  readonly subtheme: 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION';
  readonly house: number;
  readonly status:
  | 'STRONGLY_SUPPORTED'
  | 'SUPPORTED'
  | 'NEUTRAL'
  | 'MIXED'
  | 'CHALLENGED'
  | 'LIMITED_EVIDENCE';
  readonly primaryFamily: string;
  readonly supportingCount: number;
  readonly challengingCount: number;
  readonly summary: string;
}

export interface WealthManifestationFactorFact {
  readonly id: string;
  readonly dimension: WealthManifestationDimension;
  readonly direction: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly weight: number;
  readonly source: 'NATAL' | 'DASHA' | 'TRANSIT' | 'D2';
  readonly statement: string;
  readonly evidenceIds?: readonly string[];
  readonly dashaEvidenceIds?: readonly string[];
  readonly transitEvidenceIds?: readonly string[];
}

export interface WealthDimensionManifestationSynthesisFact {
  readonly reasoningVersion: 'CW-04';
  readonly dimension: WealthManifestationDimension;
  readonly status:
  | 'STRONGLY_SUPPORTED'
  | 'SUPPORTED'
  | 'MIXED'
  | 'CHALLENGED'
  | 'INSUFFICIENT_DATA';
  readonly confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly natalSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly dashaSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly transitSupport: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';
  readonly d2Support: 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL' | 'UNAVAILABLE';
  readonly factors: readonly WealthManifestationFactorFact[];
  readonly summary: string;
}

export interface WealthManifestationSynthesisFact {
  readonly reasoningVersion: 'CW-04';
  readonly dimensions: Partial<
    Record<
      WealthManifestationDimension,
      WealthDimensionManifestationSynthesisFact
    >
  >;
  readonly summary: string;
}

export interface WealthFact {
  readonly status:
  | 'STRONGLY_SUPPORTED'
  | 'SUPPORTED'
  | 'NEUTRAL'
  | 'MIXED'
  | 'CHALLENGED'
  | 'LIMITED_EVIDENCE';
  readonly confidence: AiConfidence;
  readonly subthemes?: readonly WealthSubthemeFact[];
  readonly supportingFactors: readonly string[];
  readonly challengingFactors: readonly string[];
  readonly conditionalFactors?: readonly string[];
  readonly timing?: WealthTimingFact;
  readonly manifestationSynthesis?: WealthManifestationSynthesisFact;
  readonly finalSynthesis?: CareerWealthFinalSynthesisFact;
}

export interface LifeThemeFact {
  readonly theme: string;
  readonly effect: AiEvidenceEffect;
  readonly confidence?: AiConfidence;
  readonly evidenceCount: number;
}

export interface AiEvidence {
  readonly id: string;
  readonly source: AiEvidenceSource;
  readonly effect: AiEvidenceEffect;
  readonly strength: AiEvidenceStrength;
  readonly statement: string;
  readonly planets?: readonly Planet[];
  readonly houses?: readonly number[];
  readonly ruleId?: string;
  readonly identityKey?: string;
  readonly priority?: AiEvidencePriority;
  readonly dimension?: AiEvidenceDimension;
  readonly conditional?: boolean;
  readonly varga?: 'D9' | 'D10';
  readonly dashaLevel?: 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
  readonly timingPlanet?: Planet;
  readonly vargaRelationship?:
  | 'CONFIRMS'
  | 'PARTIALLY_CONFIRMS'
  | 'MODIFIES'
  | 'CONFLICTS'
  | 'UNAVAILABLE';
  readonly timingHouses?: readonly number[];
  readonly timingReason?: string;
  readonly timingRelevanceType?: string;
  readonly derivedFromIds?: readonly string[];
}

export interface AiContextSource {
  readonly engine: 'CORE_ASTRO';
  readonly deterministic: true;
  readonly astrologySystem: 'VEDIC';
}

export interface AiContextMethodology {
  readonly zodiac: 'SIDEREAL';
  readonly ayanamsa: 'LAHIRI';
  readonly houseSystem: 'WHOLE_SIGN';
  readonly dashaSystem: 'VIMSHOTTARI';
  readonly aspectSystem: 'PARASHARI';
}

/**
 * PBA-09 AI DTO: Selected-period synthesis context.
 *
 * Projects the canonical SelectedPeriodSynthesisValue into AI context.
 * This is a pure additive projection - no recalculation, no second synthesis invocation.
 *
 * Evidence boundary: Selected-period evidence IDs are scoped to this projection only.
 * They are NOT added to the unified context.evidence map unless they genuinely belong
 * to that namespace. Evidence-parity invariant is scoped to the projection's ID lists,
 * not the global evidence array.
 *
 * Two-namespace contract:
 * - Primary namespace: context.evidence (unified DomainInterpretation evidence)
 * - Selected-period namespace: selectedPeriod.availableEvidence (canonical bridge)
 *
 * Evidence resolution for SELECTED_PERIOD_ANALYSIS must first check
 * selectedPeriod.availableEvidence, then fall back to context.evidence.
 * IDs with no object in either namespace are unresolved (never synthesize placeholders).
 */
export interface AiSelectedPeriodContext {
  readonly selectedPeriodId: string;
  readonly mahadashaId: string;
  readonly mahadashaPlanet: string;
  readonly antardashaId: string;
  readonly antardashaPlanet: string;
  readonly interval: { readonly start: string; readonly end: string };
  readonly analysisAsOf: string;
  readonly temporalRelation: 'PAST' | 'CURRENT' | 'FUTURE' | 'UNKNOWN';
  readonly confidence: { readonly status: 'NOT_ASSESSED' };
  readonly limitations: readonly {
    readonly domain: 'CAREER' | 'WEALTH';
    readonly code: string;
    readonly detail: string;
  }[];
  readonly strongestSupportingFactors: readonly AiEvidence[];
  readonly strongestChallenges: readonly AiEvidence[];
  readonly career: {
    readonly qualificationBasis: 'CANONICAL_STATUS' | 'PROXY_DIRECTION' | 'UNAVAILABLE';
    readonly expressions: readonly {
      readonly expressionRefKey: string;
      readonly status: TimingActivationEffect;
      readonly linkedLevels: readonly ('MD' | 'AD' | 'PD')[];
      readonly qualificationBasis: 'CANONICAL_STATUS' | 'PROXY_DIRECTION' | 'UNAVAILABLE';
      readonly diagnostics: readonly { readonly code: string; readonly message: string }[];
      readonly expressionEvidenceIds: readonly string[];
      readonly qualifiedEvidenceIds: readonly string[];
      readonly unqualifiedEvidenceIds: readonly string[];
      readonly mdDashaEvidenceIds: readonly string[];
      readonly adDashaEvidenceIds: readonly string[];
    }[];
  };
  readonly wealth: {
    readonly dimensions: Readonly<Record<WealthDimension, {
      readonly dimension: WealthDimension;
      readonly effect: TimingActivationEffect | null;
      readonly linkageStatus?: 'NOT_ASSESSED' | 'NOT_LINKED' | 'LINKED';
      readonly finalEffect?: string | null;
      readonly resolutionStatus?: string;
      readonly governingLevel?: 'MD';
      readonly dominantLevel?: 'MD' | 'AD' | 'PD' | 'NONE';
      readonly relationshipAssessment?: {
        readonly positionalClass: string;
        readonly completeness: string;
      };
      readonly concurrentChallenge?: {
        readonly level: 'MD';
        readonly effect: string;
        readonly evidenceIds: readonly string[];
        readonly relationshipClass: string;
        readonly explanationCode: string;
      };
      readonly subordinateRefinements?: readonly {
        readonly level: 'AD' | 'PD';
        readonly effect: string;
        readonly disposition: string;
        readonly evidenceIds: readonly string[];
        readonly explanationCode: string;
      }[];
      readonly diagnosticCodes?: readonly string[];
      readonly dataStatus: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA';
      readonly linkedLevels: readonly ('MD' | 'AD' | 'PD')[];
      readonly diagnostics: readonly { readonly code: string; readonly message: string }[];
      readonly promiseEvidenceIds: readonly string[];
      readonly dashaRuleReferences: readonly {
        readonly ruleId: string;
        readonly source: string;
        readonly level: 'MD' | 'AD' | 'PD';
      }[];
    }>>;
  };
  readonly evidence: readonly {
    readonly classification?: 'SUPPORTING' | 'CHALLENGING' | 'NEUTRAL' | 'MIXED' | 'UNRESOLVED';
    readonly evidenceId?: string;
    readonly identityKey?: string;
    readonly dimension?: WealthDimension;
    readonly polarity?: 'SUPPORTING' | 'CHALLENGING' | 'NEUTRAL';
    readonly source?: string;
    readonly ruleId?: string;
    readonly level?: 'MD' | 'AD' | 'PD';
    readonly stage: 'CAREER' | 'WEALTH';
    readonly provenanceStage?: 'CAREER_EXPRESSION' | 'CAREER_QUALIFICATION' | 'CAREER_ACTIVATION' | 'WEALTH_NATAL_PROMISE' | 'WEALTH_DASHA_RULE';
    readonly referenceKind?: 'EVIDENCE' | 'RULE';
  }[];
  readonly supportingEvidenceIds: readonly string[];
  readonly challengingEvidenceIds: readonly string[];
  readonly missingInputs: readonly {
    readonly domain: 'CAREER' | 'WEALTH';
    readonly code: string;
    readonly description: string;
  }[];
  readonly diagnostics: readonly {
    readonly code: string;
    readonly message: string;
  }[];
  readonly provenance: {
    readonly career: {
      readonly status: 'PRESENT' | 'PARTIAL' | 'MISSING';
      readonly version?: string;
      readonly qualificationBasis?: 'CANONICAL_STATUS' | 'PROXY_DIRECTION' | 'UNAVAILABLE';
    };
    readonly wealth: {
      readonly status: 'PRESENT' | 'PARTIAL' | 'MISSING';
      readonly version?: string;
    };
  };
  readonly synthesisVersion: 'PBA-06-v1';
  /**
   * Canonical evidence bridge for selected-period-only evidence IDs.
   *
   * This array contains AiEvidence-shaped records projected from the canonical
   * DomainEvidence collections (careerEvidence, careerDashaEvidence, wealthEvidence)
   * that were used to build the synthesis. These IDs may not exist in context.evidence.
   *
   * Resolution contract: For SELECTED_PERIOD_ANALYSIS, evidence resolution must
   * first check this array, then fall back to context.evidence. IDs with no object
   * in either namespace are unresolved.
   */
  readonly availableEvidence: readonly AiEvidence[];
}

export interface AiContext {
  readonly schemaVersion: AiContextSchemaVersion;
  readonly language?: 'en' | 'hi';
  readonly source: AiContextSource;
  readonly ascendant: AscendantFact;
  readonly planets: readonly PlanetFactSummary[];
  readonly houses: readonly HouseFactSummary[];
  readonly yogas: readonly YogaFactSummary[];
  readonly dasha: DashaFacts;
  readonly divisional: DivisionalFacts;
  readonly career?: CareerFact;
  readonly wealth?: WealthFact;
  readonly lifeThemes: readonly LifeThemeFact[];
  readonly evidence: readonly AiEvidence[];
  readonly methodology: AiContextMethodology;
  readonly domainInterpretations?: readonly AiDomainInterpretationProjection[];
  readonly lifeAnalysis?: AiLifeAnalysisProjection;
  /**
   * Optional selected-period synthesis context (PBA-09).
   * When present, contains the canonical selected-period synthesis result.
   * This is an optional additive field - no schema version bump required.
   *
   * Evidence boundary: Selected-period evidence IDs are scoped to this projection only.
   * They are NOT added to the unified context.evidence map.
   */
  readonly selectedPeriod?: AiSelectedPeriodContext;
  /**
   * Optional free-text question asked by the user (Ask Your Chart).
   * Additive field — deterministic evidence remains authoritative; providers
   * may use it only to condition phrasing, never to alter facts.
   */
  readonly userQuestion?: string;
}
