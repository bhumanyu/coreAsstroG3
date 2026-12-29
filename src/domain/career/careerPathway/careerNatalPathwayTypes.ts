import type { CareerMechanismType } from '../careerMechanism/careerMechanismTypes';
import type { CareerPatternQualificationStatus } from '../careerPatternQualification/careerPatternQualificationTypes';
import type { CanonicalCareerFoundation } from '../orchestration/canonicalCareerContracts';

export const CAREER_NATAL_PATHWAY_MODES = [
  'EMPLOYMENT_SERVICE', 'CORPORATE_EMPLOYMENT', 'INSTITUTIONAL_WORK',
  'INDEPENDENT_PRACTICE', 'CONSULTING', 'PARTNERSHIP', 'BUSINESS_ACTIVITY',
  'BUSINESS_OWNERSHIP', 'HYBRID'
] as const;

export type CareerNatalPathwayMode = typeof CAREER_NATAL_PATHWAY_MODES[number];
export type CareerNatalPathwayStatus = 'HYPOTHESIS_IDENTIFIED' | 'CONTEXT_ONLY' | 'NOT_IDENTIFIED' | 'NOT_ASSESSED';
/** Per-mode linkage, independent of evidence role and arrangement qualification. */
export type CareerNatalPathwaySourceLinkageStatus = 'RESOLVED' | 'PARTIAL' | 'UNRESOLVED' | 'NOT_ASSESSED';

export type CareerNatalPathwayReason =
  | 'NATAL_INDICATOR_ONLY'
  | 'WORK_CONTEXT_NOT_ARRANGEMENT'
  | 'NO_INDICATOR_IN_AVAILABLE_SOURCES'
  | 'NATAL_SOURCE_UNAVAILABLE'
  | 'NATAL_SOURCE_INCOMPLETE'
  | 'SOURCE_LINKAGE_UNRESOLVED'
  | 'METHODOLOGY_NOT_APPROVED';

export type CareerNatalPathwayDiagnosticCode =
  | 'NATAL_PATHWAY_FOUNDATION_UNAVAILABLE'
  | 'NATAL_PATHWAY_FOUNDATION_INVALID'
  | 'NATAL_PATHWAY_FOUNDATION_PARTIAL'
  | 'NATAL_PATHWAY_SOURCE_DUPLICATE_CONFLICT'
  | 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID'
  | 'NATAL_PATHWAY_SOURCE_LINK_INVALID'
  | 'NATAL_PATHWAY_SOURCE_QUARANTINED'
  | 'NATAL_PATHWAY_SOURCE_PATTERN_UNQUALIFIED'
  | 'NATAL_PATHWAY_QUALIFICATION_METHOD_NOT_APPROVED'
  | 'NATAL_PATHWAY_OUTCOME_LINK_NOT_ASSESSED';

/** Expected methodology limitations, not source failures. */
export const CAREER_NATAL_PATHWAY_BOUNDARY_DIAGNOSTICS: ReadonlySet<CareerNatalPathwayDiagnosticCode> = new Set([
  'NATAL_PATHWAY_QUALIFICATION_METHOD_NOT_APPROVED',
  'NATAL_PATHWAY_OUTCOME_LINK_NOT_ASSESSED'
]);

export interface CareerNatalPathwayEvidence {
  /** C7 candidate ID; not an outcome ID, profession ID or global evidence occurrence ID. */
  readonly mechanismCandidateId: string;
  readonly mechanismType: CareerMechanismType;
  readonly patternId: string;
  readonly patternIdentityKey: string;
  readonly patternQualificationStatus: CareerPatternQualificationStatus;
  readonly role: 'HYPOTHESIS_CONTEXT' | 'WORK_CONTEXT_ONLY';
  /** Only the C7 producer's tier-scoped houses; never inferred from the enclosing pattern. */
  readonly scopedHouseIds: readonly number[];
  readonly patternHouseIds: readonly number[];
  /** Exactly the explicitly accepted supplied IDs after C7 continuity validation. */
  readonly establishingEvidenceIds: readonly string[];
  /** Other continuity-validated, deterministic candidate-scoped structural IDs; disjoint from accepted IDs.
   * Older persisted records may lack this field and have an unsplit establishing trace. */
  readonly structuralEvidenceIds: readonly string[];
  readonly establishingRelationshipIds: readonly string[];
  readonly patternClassificationEvidenceIds: readonly string[];
  readonly patternClassificationRuleIds: readonly string[];
  readonly participantIds: readonly string[];
}

export interface CareerNatalPathwayModeAssessment {
  readonly mode: CareerNatalPathwayMode;
  readonly status: CareerNatalPathwayStatus;
  readonly reason: CareerNatalPathwayReason;
  /** PARTIAL retains established evidence while explicitly recording rejected/unresolved siblings. */
  readonly sourceLinkageStatus: CareerNatalPathwaySourceLinkageStatus;
  /** An identified indication is still unqualified. No arrangement-authority rule exists. */
  readonly qualification: 'NOT_ASSESSED';
  readonly confidence: 'NOT_ASSESSED';
  readonly evidence: readonly CareerNatalPathwayEvidence[];
}

export interface CareerNatalPathwayAssessment {
  readonly methodVersion: 'CAREER-FIX-07-NATAL-PATHWAY-v1';
  readonly scope: 'NATAL_INDICATORS_ONLY';
  /** Coverage of the supplied C4/C7 source inventory, not methodology completeness. */
  readonly sourceCoverage: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE';
  readonly qualificationStatus: 'NOT_ASSESSED';
  readonly confidence: { readonly status: 'NOT_ASSESSED'; readonly reason: 'METHODOLOGY_NOT_APPROVED' };
  readonly modes: readonly CareerNatalPathwayModeAssessment[];
  /** Coexisting hypotheses are not a hybrid arrangement or a comparative verdict. */
  readonly employmentAndIndependentHypothesesPresent: boolean;
  readonly timingOutcomeCorroboration: {
    readonly status: 'NOT_ASSESSED';
    readonly reason: 'NO_APPROVED_SAME_PATHWAY_LINK';
  };
  readonly practicalAssessment: {
    readonly skillsAndExperience: 'NOT_ASSESSED';
    readonly financialReadiness: 'NOT_ASSESSED';
    readonly personalPreference: 'NOT_ASSESSED';
    readonly marketAndOpportunity: 'NOT_ASSESSED';
  };
  readonly suitabilityAvailable: false;
  readonly comparativeWinnerAvailable: false;
  readonly guaranteedOutcomeAvailable: false;
  readonly numericProbabilityAvailable: false;
  readonly diagnostics: readonly {
    readonly code: CareerNatalPathwayDiagnosticCode;
    readonly sourceId?: string;
    /** Original C8 normalization diagnostic code; technical trace only. */
    readonly normalizationCode?: string;
    /** Original C8 evidence identity that triggered normalization; technical trace only. */
    readonly normalizationEvidenceId?: string;
  }[];
}

export type CareerNatalPathwaySource = Pick<CanonicalCareerFoundation,
  'patternCandidates' | 'patternQualifications' | 'resolvedMechanisms' |
  'quarantineRecords' | 'metadata' | 'c8StageDiagnostics'>;

export interface CareerNatalPathwayInput {
  /** Raw, unrefined canonical C4/C7 foundation. No B02/B04, timing, D10 or legacy expression input. */
  readonly foundation?: CareerNatalPathwaySource;
}
