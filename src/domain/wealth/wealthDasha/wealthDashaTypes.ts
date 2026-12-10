import type { Planet } from '../../../types';

export type WealthDashaPeriodLevel = 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
export type WealthDashaDimension = 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION';
export type WealthDashaAssessmentStatus = 'ASSESSED' | 'NOT_ASSESSED' | 'BLOCKED' | 'UNAVAILABLE';
export type WealthDashaLinkageStatus = 'LINKED' | 'NOT_LINKED' | 'NOT_ASSESSED';
export type WealthDashaDirection = 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
export type WealthDashaActivationEffect =
  | 'ACTIVATES'
  | 'PARTIALLY_ACTIVATES'
  | 'CHALLENGES'
  | 'DOES_NOT_ACTIVATE'
  | 'UNKNOWN'
  | 'INSUFFICIENT_DATA';

export interface WealthDashaCanonicalPeriod {
  /** Identity is supplied by the canonical Vimshottari producer; never generated here. */
  readonly periodId?: string;
  readonly level: WealthDashaPeriodLevel;
  readonly planet: Planet;
  /** Canonical interval strings are passed through verbatim. */
  readonly start?: string;
  readonly end?: string;
}

export interface WealthDashaCatalogueEntry {
  readonly dimension: WealthDashaDimension;
  readonly role: string;
  readonly ruleIds: readonly string[];
  readonly requiredEvidenceFamilies: readonly string[];
  readonly supportingEvidenceFamilies: readonly string[];
  readonly approvalStatus: 'PROPOSED' | 'APPROVED';
  readonly approvalReference?: string;
  readonly version: string;
}

/**
 * Domain-owned record that a catalogue rule actually executed for a specific
 * canonical period level and planet and produced evidence. Callers cannot
 * declare implementation; they can only supply execution records that the
 * evaluator verifies against the period under assessment.
 */
export interface WealthDashaRuleExecution {
  readonly ruleId: string;
  readonly periodLevel: WealthDashaPeriodLevel;
  readonly planet: Planet;
  readonly producedEvidenceFamilies: readonly string[];
  readonly evidenceIds: readonly string[];
}

export interface WealthDashaTimingEvidence {
  readonly dashaLevel: WealthDashaPeriodLevel;
  readonly planet: Planet;
  readonly relevanceReason: string;
  readonly houses: readonly number[];
  readonly relevanceType?: string;
}

export interface WealthDashaLegacyEvidence {
  readonly sourceRuleId: 'WEALTH_DASHA_TIMING_001';
  readonly timing: WealthDashaTimingEvidence;
}

export interface WealthPerPlanetDashaDimensionAssessment {
  readonly dimension: WealthDashaDimension;
  readonly status: WealthDashaAssessmentStatus;
  readonly linkageStatus: WealthDashaLinkageStatus;
  readonly roleStatus: WealthDashaAssessmentStatus;
  readonly conditionStatus: WealthDashaAssessmentStatus;
  readonly direction: WealthDashaDirection;
  readonly activationEffect: WealthDashaActivationEffect | null;
  readonly evidence: readonly WealthDashaLegacyEvidence[];
  readonly diagnostics: readonly string[];
}

export interface WealthPerPlanetDashaAssessment {
  readonly domain: 'WEALTH';
  readonly catalogueVersion: string;
  readonly period: WealthDashaCanonicalPeriod;
  readonly status: WealthDashaAssessmentStatus;
  readonly dimensions: Readonly<Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>>;
  readonly legacyTimingEvidence: readonly WealthDashaLegacyEvidence[];
  readonly diagnostics: readonly string[];
}
