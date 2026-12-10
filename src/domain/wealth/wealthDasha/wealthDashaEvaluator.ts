import type {
  WealthDashaCanonicalPeriod,
  WealthDashaDimension,
  WealthDashaLegacyEvidence,
  WealthDashaCatalogueEntry,
  WealthPerPlanetDashaAssessment,
  WealthPerPlanetDashaDimensionAssessment
} from './wealthDashaTypes';
import type { WealthDashaCatalogueApproval } from './wealthDashaCatalogue';
import {
  WEALTH_PER_PLANET_DASHA_CATALOGUE,
  WEALTH_PER_PLANET_DASHA_APPROVAL_REGISTRY,
  WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
  resolveWealthDashaCatalogueApproval
} from './wealthDashaCatalogue';

const DIMENSIONS: readonly WealthDashaDimension[] = Object.freeze([
  'ACCUMULATION',
  'GAINS',
  'FORTUNE',
  'SPECULATION'
]);

export interface WealthPerPlanetDashaEvaluationOptions {
  readonly catalogue?: readonly WealthDashaCatalogueEntry[];
  readonly approvalRegistry?: readonly WealthDashaCatalogueApproval[];
  readonly implementedRuleIds?: readonly string[];
  readonly availableEvidenceFamilies?: readonly string[];
}

function assessDimension(
  dimension: WealthDashaDimension,
  evidence: readonly WealthDashaLegacyEvidence[],
  entries: readonly WealthDashaCatalogueEntry[],
  approvalRegistry: readonly WealthDashaCatalogueApproval[],
  implementedRuleIds: readonly string[],
  availableEvidenceFamilies: readonly string[]
): WealthPerPlanetDashaDimensionAssessment {
  const approvedEntries = entries.filter(entry =>
    resolveWealthDashaCatalogueApproval(entry, approvalRegistry) !== undefined
  );
  const hasUnimplementedEntry = approvedEntries.some(entry =>
    !entry.ruleIds.every(ruleId => implementedRuleIds.includes(ruleId.trim()))
  );
  const hasEntryWithRequiredEvidence = approvedEntries.some(entry =>
    entry.ruleIds.every(ruleId => implementedRuleIds.includes(ruleId.trim())) &&
    entry.requiredEvidenceFamilies.every(family =>
      availableEvidenceFamilies.includes(family)
    )
  );
  const status = approvedEntries.length === 0
    ? 'NOT_ASSESSED'
    : hasUnimplementedEntry
      ? 'BLOCKED'
      : hasEntryWithRequiredEvidence
        ? 'ASSESSED'
        : 'NOT_ASSESSED';

  return Object.freeze({
    dimension,
    status,
    linkageStatus: 'NOT_ASSESSED',
    roleStatus: status === 'ASSESSED' ? 'ASSESSED' : 'NOT_ASSESSED',
    conditionStatus: 'NOT_ASSESSED',
    direction: 'UNAVAILABLE',
    activationEffect: null,
    evidence: Object.freeze([...evidence]),
    diagnostics: Object.freeze([
      ...(approvedEntries.length === 0
        ? ['WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING', 'WEALTH_DASHA_ROLE_APPROVAL_PENDING']
        : hasUnimplementedEntry
          ? ['WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED']
          : hasEntryWithRequiredEvidence
            ? []
            : ['WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING']),
      'WEALTH_DASHA_CONDITION_RULES_NOT_DEFINED',
      'WEALTH_DASHA_ACTIVATION_RULES_NOT_DEFINED'
    ])
  });
}

function resolveOverallStatus(
  dimensions: Readonly<Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>>
): WealthPerPlanetDashaAssessment['status'] {
  const statuses = Object.values(dimensions).map(dimension => dimension.status);
  if (statuses.includes('BLOCKED')) return 'BLOCKED';
  if (statuses.includes('UNAVAILABLE')) return 'UNAVAILABLE';
  if (statuses.includes('NOT_ASSESSED')) return 'NOT_ASSESSED';
  return 'ASSESSED';
}

/**
 * Deterministic Wealth-only CW-01 per-planet evaluator.
 *
 * This layer consumes canonical periods and the existing bounded Wealth
 * timing observations. It does not calculate periods, infer roles, infer
 * condition/direction, or create activation effects. The production catalogue
 * and approval registry are empty, so its dimensions remain NOT_ASSESSED.
 * An approved entry blocks only when its rule IDs are not declared implemented.
 */
export function evaluateWealthPerPlanetDasha(
  periods: readonly WealthDashaCanonicalPeriod[],
  legacyEvidence: readonly WealthDashaLegacyEvidence[] = [],
  options: WealthPerPlanetDashaEvaluationOptions = {}
): readonly WealthPerPlanetDashaAssessment[] {
  const catalogue = options.catalogue ?? WEALTH_PER_PLANET_DASHA_CATALOGUE;
  const approvalRegistry =
    options.approvalRegistry ?? WEALTH_PER_PLANET_DASHA_APPROVAL_REGISTRY;
  const results = periods.map(period => {
    const evidenceForPeriod = legacyEvidence.filter(item =>
      item.timing.dashaLevel === period.level &&
      item.timing.planet === period.planet
    );
    const dimensions = Object.fromEntries(
      DIMENSIONS.map(dimension => [
        dimension,
        assessDimension(
          dimension,
          evidenceForPeriod,
          catalogue.filter(entry => entry.dimension === dimension),
          approvalRegistry,
          (options.implementedRuleIds ?? []).map(ruleId => ruleId.trim()),
          options.availableEvidenceFamilies ?? []
        )
      ])
    ) as Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>;
    const diagnostics = Array.from(new Set([
      ...Object.values(dimensions).flatMap(dimension => dimension.diagnostics),
      ...(evidenceForPeriod.length > 0
        ? ['LEGACY_WEALTH_TIMING_EVIDENCE_IS_NOT_ACTIVATION']
        : ['NO_WEALTH_DASHA_LINKAGE_EVIDENCE'])
    ]));

    return Object.freeze({
      domain: 'WEALTH' as const,
      catalogueVersion: WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
      period: Object.freeze({ ...period }),
      status: resolveOverallStatus(dimensions),
      dimensions: Object.freeze(dimensions),
      legacyTimingEvidence: Object.freeze([...evidenceForPeriod]),
      diagnostics: Object.freeze(diagnostics)
    });
  });

  return Object.freeze(results);
}
