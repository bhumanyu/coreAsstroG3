import type { CareerHouseAspectDetail } from '../careerPlanetaryRelevance';
import type { Planet } from '../../../types';
import type { CareerDashaActivationLevel } from './careerDashaActivationTypes';

export type CareerLinkageStatus =
  | 'LINKED'
  | 'NOT_LINKED'
  | 'NOT_ASSESSED';

export type CareerLinkageEvidenceKind =
  | 'LORDSHIP'
  | 'OCCUPANCY'
  | 'ASPECT'
  | 'RELATIONSHIP'
  | 'YOGA'
  | 'NATURAL_KARAKA'
  | 'EXPRESSION_CONTEXT';

export type CareerLinkageClassification =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'CONDITIONAL'
  | 'CONTEXT_ONLY';

export type CareerLinkageAssessmentState =
  | 'FULL'
  | 'PARTIAL'
  | 'UNAVAILABLE';

export type CareerLinkageEvidenceFamily =
  | 'C5_LORDSHIP'
  | 'C5_OCCUPANCY'
  | 'C5_QUALIFIED_ASPECT'
  | 'C4_CAREER_RELATIONSHIP'
  | 'C7_LORD_RELATIONSHIP'
  | 'C5_YOGA'
  | 'C5_NATURAL_KARAKA'
  | 'C8_EXPRESSION_CONTEXT';

/**
 * INCONSISTENT marks present-but-conflicting source evidence (for example a
 * C4/C5 relationship mismatch); UNAVAILABLE marks absent or incomplete data.
 * Both block FULL assessment coverage.
 */
export type CareerLinkageFamilyAssessmentStatus =
  | 'ASSESSED'
  | 'INCONSISTENT'
  | 'UNAVAILABLE';

export interface CareerLinkageFamilyCoverage {
  readonly family: CareerLinkageEvidenceFamily;
  readonly status: CareerLinkageFamilyAssessmentStatus;
}

/**
 * C4 relationship candidates are emitted as context-only; no C4 rule is
 * currently approved to establish linkage.
 */
export type CareerLinkageEvidenceSource =
  | 'C4'
  | 'C5'
  | 'C7'
  | 'C8';

export interface CareerLinkageEvidence {
  readonly kind: CareerLinkageEvidenceKind;
  readonly source: CareerLinkageEvidenceSource;
  readonly classification: CareerLinkageClassification;
  readonly sourceOccurrenceId?: string;
  readonly ruleIds: readonly string[];
  readonly requiredEvidenceFamilies: readonly CareerLinkageEvidenceFamily[];
  readonly supportingEvidenceFamilies: readonly CareerLinkageEvidenceFamily[];
  readonly ruleCatalogueVersion?: string;
  readonly approvalReference?: string;
  readonly house?: number;
  readonly aspect?: CareerHouseAspectDetail;
  readonly relatedPlanet?: Planet;
  readonly relationshipHouses?: readonly [number, number];
}

export interface CareerLinkageContextEvidence extends CareerLinkageEvidence {
  readonly kind: 'EXPRESSION_CONTEXT';
  readonly source: 'C8';
  readonly classification: 'CONTEXT_ONLY';
}

interface CareerDashaLinkageAssessmentBase {
  readonly level: CareerDashaActivationLevel;
  readonly planet?: Planet;
  readonly evidence: readonly CareerLinkageEvidence[];
  readonly supportingEvidence: readonly CareerLinkageEvidence[];
  readonly challengingEvidence: readonly CareerLinkageEvidence[];
  readonly contextEvidence: readonly CareerLinkageContextEvidence[];
  readonly familyCoverage: readonly CareerLinkageFamilyCoverage[];
  readonly diagnostics: readonly CareerDashaLinkageDiagnosticCode[];
}

export type CareerDashaLinkageAssessment =
  | (CareerDashaLinkageAssessmentBase & {
      readonly status: 'LINKED';
      readonly assessmentState: 'FULL' | 'PARTIAL';
    })
  | (CareerDashaLinkageAssessmentBase & {
      readonly status: 'NOT_LINKED';
      readonly assessmentState: 'FULL';
    })
  | (CareerDashaLinkageAssessmentBase & {
      readonly status: 'NOT_ASSESSED';
      readonly assessmentState: 'FULL' | 'PARTIAL' | 'UNAVAILABLE';
    });

export type CareerDashaLinkageDiagnosticCode =
  | 'CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE'
  | 'CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE'
  | 'CAREER_LINKAGE_C4_DERIVATION_UNVERIFIED'
  | 'CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH'
  | 'CAREER_LINKAGE_C8_SOURCE_UNAVAILABLE'
  | 'CAREER_LINKAGE_C7_SOURCE_UNAVAILABLE'
  | 'CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE'
  | 'CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE'
  | 'CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE'
  | 'CAREER_LINKAGE_SOURCE_RULE_IDS_UNAVAILABLE'
  | 'CAREER_LINKAGE_RULE_NOT_IN_CATALOGUE'
  | 'CAREER_LINKAGE_RULE_APPROVAL_PENDING'
  | 'CAREER_LINKAGE_UNRESOLVED_PERIOD_PLANET';

export type CareerLinkageSourceAvailability =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'UNAVAILABLE';

export interface CareerLinkageC5FamilyAvailability {
  readonly lordship: CareerLinkageSourceAvailability;
  readonly occupancy: CareerLinkageSourceAvailability;
  readonly qualifiedAspect: CareerLinkageSourceAvailability;
  readonly yoga: CareerLinkageSourceAvailability;
  readonly naturalKaraka: CareerLinkageSourceAvailability;
}
