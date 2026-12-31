import type { CareerDashaCanonicalEvidence } from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { Horoscope, Planet } from '../../types';
import type {
  DashaInterpretationProduct,
  DashaPlanetProduct,
  DashaPairProduct
} from '../life-analysis/dasha/dashaInterpretationProductTypes';
import type {
  CareerDashaProductProjection,
  CareerTimingProduct,
  WealthTimingProduct,
  TimingAvailabilityStatus,
  DashaCareerHierarchySynthesis,
  DashaWealthHierarchySynthesis
} from '../life-analysis/lifeAnalysisTypes';

export type CareerDashaProjectionState =
  | 'INVALID'
  | 'MISSING'
  | 'UNAVAILABLE'
  | 'UNASSESSED'
  | 'PARTIALLY_RESOLVED'
  | 'ASSESSED_EMPTY'
  | 'ASSESSED_AVAILABLE';

export interface CareerDashaTimingProjectionState {
  readonly state: CareerDashaProjectionState;
  readonly diagnostics: readonly string[];
}

export type DashaTimingStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'PARTIAL';

export interface DashaBirthAnchorProduct {
  readonly nakshatra: string;
  readonly nakshatraLord: Planet;
  readonly nakshatraProgress?: number;
  readonly remainingFraction?: number;
  readonly balanceYears?: number;
  readonly balanceMonths?: number;
  readonly balanceDays?: number;
}

export interface DashaTimelineSubPeriodProduct {
  readonly id?: string;
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly durationYears?: number;
  readonly temporalRelation?: 'PAST' | 'CURRENT' | 'FUTURE';
  readonly pratyantardashas?: readonly DashaTimelineSubPeriodProduct[];
  readonly sookshmadashas?: readonly DashaTimelineSubPeriodProduct[];
  readonly pranadashas?: readonly DashaTimelineSubPeriodProduct[];
}

export interface DashaTimelinePeriodProduct {
  readonly id?: string;
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly durationYears?: number;
  readonly index?: number;
  readonly antardashas?: readonly DashaTimelineSubPeriodProduct[];
}

export interface DashaTimelineSubPeriodComputer {
  readonly computeSookshmas: (
    planet: Planet,
    start: string,
    end: string
  ) => readonly DashaTimelineSubPeriodProduct[];
  readonly computePranas: (
    planet: Planet,
    start: string,
    end: string
  ) => readonly DashaTimelineSubPeriodProduct[];
}

export interface DashaTimelineCompleteness {
  readonly status: 'UNREQUESTED' | 'COMPLETE' | 'TRUNCATED' | 'INVALID_HORIZON' | 'INVALID_TIMELINE';
  readonly requestedHorizon?: string;
}

export interface DashaTimelineProduct {
  readonly availability: TimingAvailabilityStatus | DashaTimingStatus;
  readonly birthAnchor?: DashaBirthAnchorProduct;
  readonly periods: readonly DashaTimelinePeriodProduct[];
  readonly completeness?: DashaTimelineCompleteness;
  readonly subPeriodComputer?: DashaTimelineSubPeriodComputer;
}

export interface DashaCurrentPeriodProduct {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly placement?: {
    readonly sign: string;
    readonly house: number;
  };
  readonly ownedHouses?: readonly number[];
  readonly functionalRoles?: readonly string[];
  readonly functionalNature?: string;
  readonly dignity?: string;
  readonly state?: string;
  readonly confidence?: string;
}

export interface DashaCurrentPeriodsProduct {
  readonly mahadasha?: DashaCurrentPeriodProduct;
  readonly antardasha?: DashaCurrentPeriodProduct;
  readonly pratyantardasha?: DashaCurrentPeriodProduct;
  readonly pair?: DashaPairProduct;
}

export interface DashaTimingEvidenceProduct {
  readonly id: string;
  readonly ruleId?: string;
  readonly statement?: string;
  readonly effect?: string;
  readonly level?: string;
  readonly source?: string;
  readonly strength?: string;
  readonly domain?: string;
}

/** Canonical C9 trace rows, distinct from emitted occurrence and producer namespaces. */
export interface CareerTimingEvidenceProvenance {
  readonly record: CareerDashaCanonicalEvidence;
  readonly occurrences: readonly DashaTimingEvidenceProduct[];
  readonly unresolvedOccurrence: boolean;
  readonly unresolvedRule: boolean;
}

/** Inputs are retained producer projections; timeline remains temporal-state owned. */
export interface BuildDashaTimingViewModelInput {
  readonly temporalState: AnalysisTemporalState;
  readonly horoscope?: Horoscope;
  readonly canonicalCareerDasha?: CareerDashaProductProjection;
  readonly careerTiming?: CareerTimingProduct | DomainInterpretation;
  readonly wealthTiming?: WealthTimingProduct | DomainInterpretation;
  readonly requestedHorizon?: string;
  readonly subPeriodComputer?: DashaTimelineSubPeriodComputer;
}

export interface DashaTimingViewModel {
  readonly availability: DashaTimingStatus;
  readonly asOf?: string;
  readonly timeline: DashaTimelineProduct;
  readonly current?: DashaCurrentPeriodsProduct;
  readonly interpretation?: DashaInterpretationProduct;
  readonly career?: CareerTimingProduct;
  readonly wealth?: WealthTimingProduct;
  readonly canonicalCareerDasha?: CareerDashaProductProjection;
  readonly careerDashaState?: CareerDashaTimingProjectionState;
  readonly careerEvidenceProvenance?: readonly CareerTimingEvidenceProvenance[];
  /** @deprecated Historical snapshot compatibility only. Never recomputed. */
  readonly careerHierarchy?: DashaCareerHierarchySynthesis;
  readonly wealthHierarchy?: DashaWealthHierarchySynthesis;
  readonly evidence: readonly DashaTimingEvidenceProduct[];
  readonly unresolvedEvidenceIds?: readonly string[];
}

export type {
  CareerDashaProductProjection,
  DashaInterpretationProduct,
  DashaPlanetProduct,
  DashaPairProduct,
  CareerTimingProduct,
  WealthTimingProduct,
  TimingAvailabilityStatus,
  DashaCareerHierarchySynthesis,
  DashaWealthHierarchySynthesis
};
