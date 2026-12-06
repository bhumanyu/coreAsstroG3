import type {
  WealthDashaCanonicalPeriod,
  WealthDashaDimension,
  WealthDashaLegacyEvidence,
  WealthDashaCatalogueEntry,
  WealthPerPlanetDashaAssessment,
  WealthPerPlanetDashaDimensionAssessment
} from './wealthPerPlanetDashaTypes';
import {
  WEALTH_PER_PLANET_DASHA_CATALOGUE,
  WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
  isWealthDashaCatalogueEntryOperative
} from './wealthPerPlanetDashaCatalogue';

const DIMENSIONS: readonly WealthDashaDimension[] = Object.freeze([
  'ACCUMULATION',
  'GAINS',
  'FORTUNE',
  'SPECULATION'
]);

export interface WealthPerPlanetDashaEvaluationOptions {
  readonly catalogue?: readonly WealthDashaCatalogueEntry[];
}

function notAssessedDimension(
  dimension: WealthDashaDimension,
  evidence: readonly WealthDashaLegacyEvidence[]
): WealthPerPlanetDashaDimensionAssessment {
  return Object.freeze({
    dimension,
    status: 'NOT_ASSESSED',
    linkageStatus: 'NOT_ASSESSED',
    roleStatus: 'NOT_ASSESSED',
    conditionStatus: 'NOT_ASSESSED',
    direction: 'UNAVAILABLE',
    activationEffect: null,
    evidence: Object.freeze([...evidence]),
    diagnostics: Object.freeze([
      'WEALTH_DASHA_ROLE_APPROVAL_PENDING',
      'WEALTH_DASHA_CONDITION_RULES_NOT_DEFINED',
      'WEALTH_DASHA_ACTIVATION_RULES_NOT_DEFINED'
    ])
  });
}

/**
 * Deterministic Wealth-only CW-01 per-planet evaluator.
 *
 * This layer consumes canonical periods and the existing bounded Wealth
 * timing observations. It does not calculate periods, infer roles, infer
 * condition/direction, or create activation effects. Until a Wealth owner
 * approval entry exists, each dimension remains NOT_ASSESSED.
 */
export function evaluateWealthPerPlanetDasha(
  periods: readonly WealthDashaCanonicalPeriod[],
  legacyEvidence: readonly WealthDashaLegacyEvidence[] = [],
  options: WealthPerPlanetDashaEvaluationOptions = {}
): readonly WealthPerPlanetDashaAssessment[] {
  const catalogue = options.catalogue ?? WEALTH_PER_PLANET_DASHA_CATALOGUE;
  const results = periods.map(period => {
    const evidenceForPeriod = legacyEvidence.filter(item =>
      item.timing.dashaLevel === period.level &&
      item.timing.planet === period.planet
    );
    const dimensions = Object.fromEntries(
      DIMENSIONS.map(dimension => [
        dimension,
        notAssessedDimension(dimension, evidenceForPeriod)
      ])
    ) as Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>;

    // A catalogue entry is intentionally not applied by this first contract-safe
    // implementation. A future approved entry must also supply domain-owned
    // evidence and a validated adapter before it can be applied.
    const hasOperativeEntry = catalogue.some(isWealthDashaCatalogueEntryOperative);

    return Object.freeze({
      domain: 'WEALTH' as const,
      catalogueVersion: WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
      period: Object.freeze({ ...period }),
      status: hasOperativeEntry ? 'BLOCKED' as const : 'NOT_ASSESSED' as const,
      dimensions: Object.freeze(dimensions),
      legacyTimingEvidence: Object.freeze([...evidenceForPeriod]),
      diagnostics: Object.freeze([
        'WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING',
        ...(evidenceForPeriod.length > 0
          ? ['LEGACY_WEALTH_TIMING_EVIDENCE_IS_NOT_ACTIVATION']
          : ['NO_WEALTH_DASHA_LINKAGE_EVIDENCE'])
      ])
    });
  });

  return Object.freeze(results);
}
