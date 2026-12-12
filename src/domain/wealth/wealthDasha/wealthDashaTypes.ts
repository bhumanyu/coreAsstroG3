import type { Planet } from '../../../types';
import type { CanonicalDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';

export type WealthDashaPeriodLevel = 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';
export type WealthDashaDimension = 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION';
export type WealthDashaAssessmentStatus = 'ASSESSED' | 'NOT_ASSESSED' | 'BLOCKED' | 'UNAVAILABLE';
export type WealthDashaLinkageStatus = 'LINKED' | 'NOT_LINKED' | 'NOT_ASSESSED';
export type WealthDashaLinkageCandidateType =
  | 'WEALTH_LORD'
  | 'WEALTH_HOUSE_OCCUPANT'
  | 'WEALTH_HOUSE_ASPECT'
  | 'WEALTH_LORD_ASPECT';
export type WealthDashaDirection = 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
export type WealthDashaActivationEffect =
  | 'ACTIVATES'
  | 'PARTIALLY_ACTIVATES'
  | 'CHALLENGES'
  | 'DOES_NOT_ACTIVATE'
  | 'UNKNOWN'
  | 'INSUFFICIENT_DATA';

export interface WealthDashaCanonicalPeriod {
  /**
   * Canonical producer period identity (DASHA:V1), supplied verbatim by the
   * Vimshottari producer — never generated here. Required.
   *
   * SCOPE: periodId is period-local to a single chart/dasha calculation. It
   * is only comparable to executions/evidence produced within the same
   * evaluation scope (one DashaInterpretationReport / analysis run). Callers
   * persisting or correlating these references across runs must attach a
   * stable chart/analysis identity themselves; DASHA:V1 deliberately does
   * not embed one (pending chart-identity contract decision).
   *
   * The branded CanonicalDashaPeriodId type admits only DASHA:V1 producer
   * identities; legacy resolver IDs are rejected at compile time and again
   * at runtime by the evaluator.
   */
  readonly periodId: CanonicalDashaPeriodId;
  /** Containing canonical period identity (AD->MD, PD->AD), when supplied. */
  readonly parentPeriodId?: CanonicalDashaPeriodId;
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
  /**
   * Canonical period identity supplied by the period producer. A nonempty
   * canonical period identity is required for satisfaction: an execution
   * counts as an implementation match only when this equals the assessed
   * period's `periodId` and both are nonempty. Executions without canonical
   * period identity are invalid provenance — they never match any period,
   * never satisfy a family, and emit WEALTH_DASHA_PERIOD_IDENTITY_MISSING.
   * Executions for different periods never satisfy each other. Optional only
   * until the producer contract lands; it becomes required once that
   * contract is implemented. The branded type admits only canonical
   * DASHA:V1 identities — legacy resolver IDs are never valid provenance.
   */
  readonly periodId?: CanonicalDashaPeriodId;
  readonly producedEvidenceFamilies: readonly string[];
  /**
   * Traceable evidence record IDs produced by the execution. An execution
   * with an empty array contributes no evidence families.
   */
  readonly evidenceIds: readonly string[];
}

/**
 * Minimal shape of a Wealth evidence record used to verify execution
 * evidenceIds. Structurally compatible with DomainEvidence; period level may
 * be recorded canonically or as the legacy MD/AD/PD alias.
 */
export interface WealthDashaEvidenceRecord {
  readonly id: string;
  readonly domain?: string;
  readonly ruleId?: string;
  readonly evidenceFamily?: string;
  readonly planet?: Planet;
  readonly periodLevel?: string;
  /**
   * Canonical period identity this evidence was produced for. A nonempty
   * canonical period identity is required for satisfaction: matching counts
   * only when this equals the execution's `periodId` and both are nonempty.
   * Absent-matches-absent is retained only as a rejection rule — an absent
   * or empty record periodId never satisfies an execution, and an absent or
   * empty execution periodId never satisfies a record. Only canonical
   * DASHA:V1 identities are admissible provenance.
   */
  readonly periodId?: CanonicalDashaPeriodId;
  readonly timing?: {
    readonly level?: string;
    readonly period?: string;
    readonly planet?: Planet;
    /**
     * Canonical period identity fallback used when `periodId` is absent.
     * The same nonempty-identity rule applies: absent or empty values never
     * satisfy a family.
     */
    readonly periodId?: CanonicalDashaPeriodId;
  };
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
  /** Existing emitted evidence ID, when supplied by the adapter. Never generated here. */
  readonly sourceEvidenceId?: string;
  readonly timing: WealthDashaTimingEvidence;
}

export interface WealthDashaLinkageCandidate {
  readonly sourceRuleId: 'WEALTH_DASHA_TIMING_001';
  readonly sourceEvidenceId?: string;
  readonly relevanceType: WealthDashaLinkageCandidateType;
  readonly houses: readonly number[];
  readonly relevanceReason: string;
}

export interface WealthDashaLinkageAssessment {
  readonly status: WealthDashaLinkageStatus;
  readonly candidates: readonly WealthDashaLinkageCandidate[];
  readonly diagnostics: readonly string[];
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
  readonly linkageAssessment: WealthDashaLinkageAssessment;
  readonly dimensions: Readonly<Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>>;
  readonly legacyTimingEvidence: readonly WealthDashaLegacyEvidence[];
  readonly diagnostics: readonly string[];
}
