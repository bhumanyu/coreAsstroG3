import type { Planet } from '../../../types';
import type { DomainStrength } from '../../interpretation/DomainInterpretationTypes';
import type { CareerDashaEffect } from '../../career/careerDasha/careerDashaSynthesisTypes';
import type { WealthDimension } from '../../wealth/wealthTypes';

export type TimingDirection = 'SUPPORT' | 'CHALLENGE' | 'NEUTRAL';

export type TimingRole =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'TRIGGER'
  | 'MODIFIER';

export type TimingEffect =
  | 'ACTIVATES'
  | 'MODIFIES'
  | 'CHALLENGES'
  | 'DOES_NOT_ACTIVATE'
  | 'INSUFFICIENT_DATA';

export type TimingSourceCategory =
  | 'CAREER_HOUSE_TRANSIT'
  | 'CAREER_LORD_TRANSIT'
  | 'DASHA_LORD_TRANSIT'
  | 'CAREER_KARAKA_TRANSIT'
  | 'WEALTH_HOUSE_TRANSIT'
  | 'WEALTH_LORD_TRANSIT'
  | 'WEALTH_KARAKA_TRANSIT';

export interface CareerTransitFactor {
  readonly id: string;
  /**
   * Primary subject planet of the factor, strictly enforcing category invariants:
   * - CAREER_HOUSE_TRANSIT: `planet === transitingPlanet`
   * - CAREER_LORD_TRANSIT: `planet === transitingPlanet`
   * - CAREER_KARAKA_TRANSIT: `planet === transitingPlanet`
   * - DASHA_LORD_TRANSIT: `planet === dashaPlanet` (the activated Dasha lord)
   */
  readonly planet: Planet;
  readonly category: TimingSourceCategory;
  readonly direction: TimingDirection;
  readonly weight: number;
  readonly statement: string;
  readonly houses?: readonly number[];
  readonly natalEvidenceIds?: readonly string[];
  readonly transitingPlanet?: Planet;
  readonly targetPlanet?: Planet;
  readonly dashaPlanet?: Planet;
}

/** Historical CW-09-linked factor references, for reading old snapshots only. */
export interface LegacyCareerTransitLink {
  /** @deprecated Not canonical transit evidence; never emitted by the transit producer. */
  readonly dashaEvidenceIds?: readonly string[];
}
export type CareerTimingFactor = CareerTransitFactor & LegacyCareerTransitLink;
export type WealthTimingFactor = WealthTransitFactor;
export type WealthDimensionTimingSynthesis = WealthTransitDimensionSynthesis;

export interface CareerTransitSynthesis {
  readonly transitEffect: 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA';
  readonly confidence: number;
  readonly factors: readonly CareerTransitFactor[];
  readonly summary: string;
}

/** Historical CW-03 combined output, not a canonical activation or confidence assessment. */
export interface LegacyCareerTimingFields {
  /** @deprecated Historical snapshots only. C9 owns Dasha effect. */
  readonly dashaEffect?: CareerDashaEffect;
  /** @deprecated Historical snapshots only. C11 owns the final conclusion. */
  readonly overallEffect?: TimingEffect;
  /** @deprecated Historical snapshots only; not canonical confidence. */
  readonly confidence?: number;
}

export interface CareerTimingSynthesis extends LegacyCareerTimingFields {
  readonly natalPromise: DomainStrength;
  readonly transitEffect: CareerTransitSynthesis['transitEffect'];
  readonly factors: readonly CareerTimingFactor[];
  readonly summary: string;
}

export interface WealthTransitFactor {
  readonly id: string;
  /**
   * Primary subject planet of the factor, strictly enforcing category invariants:
   * - WEALTH_HOUSE_TRANSIT: `planet === transitingPlanet`
   * - WEALTH_LORD_TRANSIT: `planet === transitingPlanet`
   * - WEALTH_KARAKA_TRANSIT: `planet === transitingPlanet`
   * - DASHA_LORD_TRANSIT: `planet === dashaPlanet` (the activated Dasha lord)
   */
  readonly planet: Planet;
  readonly category: TimingSourceCategory;
  readonly direction: TimingDirection;
  readonly weight: number;
  readonly statement: string;
  readonly dimension: WealthDimension;
  readonly houses?: readonly number[];
  readonly natalEvidenceIds?: readonly string[];
  readonly dashaEvidenceIds?: readonly string[];
  readonly transitingPlanet?: Planet;
  readonly targetPlanet?: Planet;
  readonly dashaPlanet?: Planet;
}

export interface WealthTransitDimensionSynthesis {
  readonly dimension: WealthDimension;
  readonly natalPromise: DomainStrength;
  readonly dashaEffect: 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA';
  readonly transitEffect: 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA';
  readonly overallEffect: TimingEffect;
  readonly confidence: number;
  readonly factors: readonly WealthTransitFactor[];
  readonly summary: string;
}

export interface WealthTimingSynthesis {
  readonly dimensions: Record<WealthDimension, WealthTransitDimensionSynthesis>;
  readonly overallSummary: string;
}
