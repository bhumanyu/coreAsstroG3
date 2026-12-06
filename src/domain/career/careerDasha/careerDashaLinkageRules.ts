import type {
  CareerLinkageEvidenceFamily,
  CareerLinkageEvidenceKind,
  CareerLinkageClassification,
  CareerLinkageEvidenceSource
} from './careerDashaLinkageTypes';

export const CAREER_DASHA_LINKAGE_CATALOGUE_VERSION = '0.1.0';

export interface CareerDashaLinkageRule {
  readonly source: CareerLinkageEvidenceSource;
  readonly evidenceKind: CareerLinkageEvidenceKind;
  readonly house?: number;
  readonly ruleIds: readonly string[];
  readonly requiredEvidenceFamilies: readonly CareerLinkageEvidenceFamily[];
  readonly supportingEvidenceFamilies: readonly CareerLinkageEvidenceFamily[];
  readonly classification: CareerLinkageClassification;
  readonly approvalStatus: 'PROPOSED' | 'APPROVED';
  readonly approvalReference?: string;
  readonly version: string;
}

export interface CareerDashaLinkageApproval {
  readonly version: string;
  readonly approvedRuleIds: readonly string[];
  readonly approvalReference: string;
  readonly ownerId: string;
  readonly status: 'APPROVED';
  readonly scope: string;
}

const version = CAREER_DASHA_LINKAGE_CATALOGUE_VERSION;

function rule(
  source: CareerLinkageEvidenceSource,
  evidenceKind: CareerLinkageEvidenceKind,
  classification: CareerLinkageClassification,
  requiredEvidenceFamilies: readonly CareerLinkageEvidenceFamily[],
  ruleIds: readonly string[],
  house?: number
): CareerDashaLinkageRule {
  return Object.freeze({
    source,
    evidenceKind,
    ...(house !== undefined ? { house } : {}),
    ruleIds: Object.freeze([...ruleIds]),
    requiredEvidenceFamilies: Object.freeze([...requiredEvidenceFamilies]),
    supportingEvidenceFamilies: Object.freeze([]),
    classification,
    approvalStatus: 'PROPOSED',
    version
  });
}

const lordshipRules: readonly CareerDashaLinkageRule[] = Object.freeze([
  rule('C5', 'LORDSHIP', 'PRIMARY', ['C5_LORDSHIP'], ['CAREER_DASHA_REL_OWNS_10'], 10),
  rule('C5', 'LORDSHIP', 'SUPPORTING', ['C5_LORDSHIP'], ['CAREER_DASHA_REL_OWNS_H2'], 2),
  rule('C5', 'LORDSHIP', 'SUPPORTING', ['C5_LORDSHIP'], ['CAREER_DASHA_REL_OWNS_H6'], 6),
  rule('C5', 'LORDSHIP', 'SUPPORTING', ['C5_LORDSHIP'], ['CAREER_DASHA_REL_OWNS_H11'], 11),
  rule('C5', 'LORDSHIP', 'CHALLENGING', ['C5_LORDSHIP'], [], 8),
  rule('C5', 'LORDSHIP', 'CHALLENGING', ['C5_LORDSHIP'], [], 12)
]);

const occupancyRules: readonly CareerDashaLinkageRule[] = Object.freeze([
  rule('C5', 'OCCUPANCY', 'PRIMARY', ['C5_OCCUPANCY'], ['CAREER_DASHA_REL_OCCUPIES_10'], 10),
  rule('C5', 'OCCUPANCY', 'SUPPORTING', ['C5_OCCUPANCY'], ['CAREER_DASHA_REL_OCCUPIES_H2'], 2),
  rule('C5', 'OCCUPANCY', 'SUPPORTING', ['C5_OCCUPANCY'], ['CAREER_DASHA_REL_OCCUPIES_H6'], 6),
  rule('C5', 'OCCUPANCY', 'SUPPORTING', ['C5_OCCUPANCY'], ['CAREER_DASHA_REL_OCCUPIES_H11'], 11),
  rule('C5', 'OCCUPANCY', 'CHALLENGING', ['C5_OCCUPANCY'], [], 8),
  rule('C5', 'OCCUPANCY', 'CHALLENGING', ['C5_OCCUPANCY'], [], 12)
]);

const aspectRules: readonly CareerDashaLinkageRule[] = Object.freeze([
  rule('C5', 'ASPECT', 'CONDITIONAL', ['C5_QUALIFIED_ASPECT'], ['CAREER_DASHA_REL_ASPECT_10'], 10)
]);

const proposedRules: readonly CareerDashaLinkageRule[] = Object.freeze([
  rule('C4', 'RELATIONSHIP', 'CONTEXT_ONLY', ['C4_CAREER_RELATIONSHIP'], []),
  rule('C5', 'RELATIONSHIP', 'CONTEXT_ONLY', ['C4_CAREER_RELATIONSHIP'], []),
  rule('C7', 'RELATIONSHIP', 'CONTEXT_ONLY', ['C7_LORD_RELATIONSHIP'], []),
  rule('C5', 'YOGA', 'CONTEXT_ONLY', ['C5_YOGA'], []),
  rule('C5', 'NATURAL_KARAKA', 'CONTEXT_ONLY', ['C5_NATURAL_KARAKA'], [])
]);

export const CAREER_DASHA_LINKAGE_RULE_CATALOGUE: readonly CareerDashaLinkageRule[] =
  Object.freeze([
    ...lordshipRules,
    ...occupancyRules,
    ...aspectRules,
    ...proposedRules
  ]);

export const CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY: readonly CareerDashaLinkageApproval[] =
  Object.freeze([]);

function hasRecordedValue(value: string | undefined): value is string {
  return value !== undefined &&
    value.trim().length > 0 &&
    value.trim() !== 'NOT_RECORDED';
}

export function resolveCareerDashaLinkageApproval(
  candidate: CareerDashaLinkageRule,
  registry: readonly CareerDashaLinkageApproval[] = CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY
): CareerDashaLinkageApproval | undefined {
  if (
    candidate.approvalStatus !== 'APPROVED' ||
    candidate.ruleIds.length === 0 ||
    !hasRecordedValue(candidate.approvalReference)
  ) {
    return undefined;
  }

  return registry.find(approval =>
    approval.status === 'APPROVED' &&
    approval.version === candidate.version &&
    approval.approvalReference === candidate.approvalReference &&
    hasRecordedValue(approval.ownerId) &&
    hasRecordedValue(approval.approvalReference) &&
    approval.approvedRuleIds.includes(candidate.ruleIds[0]) &&
    approval.scope === `CAREER-DASHA-LINKAGE:${candidate.version}` &&
    candidate.ruleIds.every(ruleId => approval.approvedRuleIds.includes(ruleId))
  );
}

export function findCareerDashaLinkageRule(
  source: CareerLinkageEvidenceSource,
  evidenceKind: CareerLinkageEvidenceKind,
  house?: number,
  catalogue: readonly CareerDashaLinkageRule[] = CAREER_DASHA_LINKAGE_RULE_CATALOGUE
): CareerDashaLinkageRule | undefined {
  return catalogue.find(candidate =>
    candidate.source === source &&
    candidate.evidenceKind === evidenceKind &&
    candidate.house === house
  );
}
