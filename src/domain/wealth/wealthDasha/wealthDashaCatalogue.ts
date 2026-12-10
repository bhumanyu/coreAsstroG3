import type { WealthDashaCatalogueEntry } from './wealthDashaTypes';

export const WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION = '0.1.0';

/**
 * Deliberately empty. Existing Wealth evidence is candidate/timing evidence,
 * not an owner-approved per-planet role or activation catalogue.
 */
export const WEALTH_PER_PLANET_DASHA_CATALOGUE: readonly WealthDashaCatalogueEntry[] =
  Object.freeze([]);

export interface WealthDashaCatalogueApproval {
  readonly version: string;
  readonly approvedRuleIds: readonly string[];
  readonly approvalReference: string;
  readonly ownerId: string;
  readonly status: 'APPROVED';
  readonly scope: string;
}

export const WEALTH_PER_PLANET_DASHA_APPROVAL_REGISTRY:
  readonly WealthDashaCatalogueApproval[] = Object.freeze([]);

function hasRecordedValue(value: string | undefined): value is string {
  return value !== undefined &&
    value.trim().length > 0 &&
    value.trim() !== 'NOT_RECORDED';
}

function getNormalizedRuleIds(ruleIds: readonly string[]): readonly string[] | undefined {
  const normalized = ruleIds.map(ruleId => ruleId.trim());
  if (
    normalized.length === 0 ||
    normalized.some(ruleId => !hasRecordedValue(ruleId)) ||
    new Set(normalized).size !== normalized.length
  ) {
    return undefined;
  }
  return normalized;
}

export function resolveWealthDashaCatalogueApproval(
  candidate: WealthDashaCatalogueEntry,
  registry: readonly WealthDashaCatalogueApproval[] =
    WEALTH_PER_PLANET_DASHA_APPROVAL_REGISTRY
): WealthDashaCatalogueApproval | undefined {
  const candidateRuleIds = getNormalizedRuleIds(candidate.ruleIds);
  if (
    candidate.approvalStatus !== 'APPROVED' ||
    candidate.version !== WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION ||
    candidateRuleIds === undefined ||
    candidate.requiredEvidenceFamilies.length === 0 ||
    !candidate.requiredEvidenceFamilies.every(hasRecordedValue) ||
    !hasRecordedValue(candidate.approvalReference)
  ) {
    return undefined;
  }

  const expectedScope =
    `WEALTH-PER-PLANET-DASHA:${candidate.dimension}:${candidate.version}`;

  return registry.find(approval => {
    const approvedRuleIds = getNormalizedRuleIds(approval.approvedRuleIds);
    return approval.status === 'APPROVED' &&
      approval.version === candidate.version &&
      approval.approvalReference === candidate.approvalReference &&
      hasRecordedValue(approval.ownerId) &&
      hasRecordedValue(approval.approvalReference) &&
      approval.scope === expectedScope &&
      approvedRuleIds !== undefined &&
      candidateRuleIds.length === approvedRuleIds.length &&
      candidateRuleIds.every(ruleId => approvedRuleIds.includes(ruleId));
  });
}

export function isWealthDashaCatalogueEntryOperative(
  entry: WealthDashaCatalogueEntry,
  registry: readonly WealthDashaCatalogueApproval[] =
    WEALTH_PER_PLANET_DASHA_APPROVAL_REGISTRY
): boolean {
  return resolveWealthDashaCatalogueApproval(entry, registry) !== undefined;
}
