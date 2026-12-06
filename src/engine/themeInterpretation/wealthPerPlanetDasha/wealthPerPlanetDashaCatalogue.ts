import type { WealthDashaCatalogueEntry } from './wealthPerPlanetDashaTypes';

export const WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION = '0.1.0';

/**
 * Deliberately empty. Existing Wealth evidence is candidate/timing evidence,
 * not an owner-approved per-planet role or activation catalogue.
 */
export const WEALTH_PER_PLANET_DASHA_CATALOGUE: readonly WealthDashaCatalogueEntry[] =
  Object.freeze([]);

export function isWealthDashaCatalogueEntryOperative(
  entry: WealthDashaCatalogueEntry
): boolean {
  return entry.approvalStatus === 'APPROVED' &&
    entry.ruleIds.length > 0 &&
    entry.ruleIds.every(ruleId => ruleId.trim().length > 0) &&
    entry.approvalReference !== undefined &&
    entry.approvalReference.trim().length > 0 &&
    entry.approvalReference !== 'NOT_RECORDED';
}
