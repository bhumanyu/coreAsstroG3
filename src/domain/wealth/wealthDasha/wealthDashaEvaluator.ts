import type {
  WealthDashaCanonicalPeriod,
  WealthDashaDimension,
  WealthDashaEvidenceRecord,
  WealthDashaLegacyEvidence,
  WealthDashaCatalogueEntry,
  WealthDashaPeriodLevel,
  WealthDashaRuleExecution,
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
  readonly ruleExecutions?: readonly WealthDashaRuleExecution[];
  /**
   * Wealth evidence records used to verify execution evidenceIds. A claimed
   * evidence family counts only if at least one evidenceId resolves to
   * exactly one record matching the execution's ruleId, evidenceFamily,
   * period level, planet, and periodId. When omitted, no claimed family can
   * be verified: the dimension resolves to NOT_ASSESSED with
   * WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING and
   * WEALTH_DASHA_EVIDENCE_RECORDS_UNAVAILABLE. Unverified IDs never satisfy
   * a family; that boundary is documented in CW-01-DECISION-RECORD.md.
   */
  readonly evidenceRecords?: readonly WealthDashaEvidenceRecord[];
}

interface WealthDashaEntryEvaluation {
  readonly implemented: boolean;
  readonly evidenceSatisfied: boolean;
  readonly duplicateExecution: boolean;
  readonly duplicateEvidenceId: boolean;
}

interface RuleExecutionLookup {
  readonly execution?: WealthDashaRuleExecution;
  readonly duplicate: boolean;
}

const PERIOD_LEVEL_ALIASES: Readonly<Record<string, WealthDashaPeriodLevel>> =
  Object.freeze({
    MD: 'MAHADASHA',
    AD: 'ANTARDASHA',
    PD: 'PRATYANTARDASHA',
    MAHADASHA: 'MAHADASHA',
    ANTARDASHA: 'ANTARDASHA',
    PRATYANTARDASHA: 'PRATYANTARDASHA'
  });

function recordPeriodLevel(
  record: WealthDashaEvidenceRecord
): WealthDashaPeriodLevel | undefined {
  const raw = record.periodLevel ?? record.timing?.level ?? record.timing?.period;
  return raw === undefined ? undefined : PERIOD_LEVEL_ALIASES[raw];
}

function recordPeriodId(record: WealthDashaEvidenceRecord): string | undefined {
  return record.periodId ?? record.timing?.periodId;
}

function evidenceRecordSatisfiesFamily(
  execution: WealthDashaRuleExecution,
  family: string,
  record: WealthDashaEvidenceRecord
): boolean {
  if (record.domain !== undefined && record.domain !== 'WEALTH') return false;
  const recordPlanet = record.planet ?? record.timing?.planet;
  return record.ruleId === execution.ruleId &&
    record.evidenceFamily === family &&
    recordPeriodLevel(record) === execution.periodLevel &&
    recordPlanet === execution.planet &&
    recordPeriodId(record) === execution.periodId;
}

interface FamilyContribution {
  readonly satisfied: boolean;
  readonly duplicateEvidenceId: boolean;
}

function executionContributesFamily(
  execution: WealthDashaRuleExecution,
  family: string,
  evidenceRecords: readonly WealthDashaEvidenceRecord[] | undefined
): FamilyContribution {
  if (execution.evidenceIds.length === 0 || evidenceRecords === undefined) {
    return Object.freeze({ satisfied: false, duplicateEvidenceId: false });
  }
  let satisfied = false;
  let duplicateEvidenceId = false;
  for (const evidenceId of execution.evidenceIds) {
    const matches = evidenceRecords.filter(
      candidate => candidate.id === evidenceId
    );
    if (matches.length > 1) {
      duplicateEvidenceId = true;
      continue;
    }
    if (matches.length === 1 &&
        evidenceRecordSatisfiesFamily(execution, family, matches[0])) {
      satisfied = true;
    }
  }
  return Object.freeze({ satisfied, duplicateEvidenceId });
}

function findRuleExecution(
  ruleId: string,
  period: WealthDashaCanonicalPeriod,
  ruleExecutions: readonly WealthDashaRuleExecution[]
): RuleExecutionLookup {
  const matches = ruleExecutions.filter(execution =>
    execution.ruleId === ruleId &&
    execution.periodLevel === period.level &&
    execution.planet === period.planet &&
    execution.periodId === period.periodId
  );
  return Object.freeze({
    execution: matches.length === 1 ? matches[0] : undefined,
    duplicate: matches.length > 1
  });
}

function evaluateCatalogueEntry(
  entry: WealthDashaCatalogueEntry,
  period: WealthDashaCanonicalPeriod,
  ruleExecutions: readonly WealthDashaRuleExecution[],
  evidenceRecords: readonly WealthDashaEvidenceRecord[] | undefined
): WealthDashaEntryEvaluation {
  const lookups = entry.ruleIds.map(ruleId =>
    findRuleExecution(ruleId.trim(), period, ruleExecutions)
  );
  const implemented = lookups.every(lookup => lookup.execution !== undefined);
  const duplicateExecution = lookups.some(lookup => lookup.duplicate);
  const producedFamilies = new Set<string>();
  let duplicateEvidenceId = false;
  for (const lookup of lookups) {
    const execution = lookup.execution;
    if (execution === undefined) continue;
    for (const family of execution.producedEvidenceFamilies) {
      const contribution = executionContributesFamily(
        execution, family, evidenceRecords
      );
      duplicateEvidenceId = duplicateEvidenceId || contribution.duplicateEvidenceId;
      if (contribution.satisfied) {
        producedFamilies.add(family);
      }
    }
  }
  return Object.freeze({
    implemented,
    evidenceSatisfied: entry.requiredEvidenceFamilies.every(family =>
      producedFamilies.has(family)
    ),
    duplicateExecution,
    duplicateEvidenceId
  });
}

function assessDimension(
  dimension: WealthDashaDimension,
  period: WealthDashaCanonicalPeriod,
  evidence: readonly WealthDashaLegacyEvidence[],
  entries: readonly WealthDashaCatalogueEntry[],
  approvalRegistry: readonly WealthDashaCatalogueApproval[],
  ruleExecutions: readonly WealthDashaRuleExecution[],
  evidenceRecords: readonly WealthDashaEvidenceRecord[] | undefined
): WealthPerPlanetDashaDimensionAssessment {
  const approvedEntries = entries.filter(entry =>
    resolveWealthDashaCatalogueApproval(entry, approvalRegistry) !== undefined
  );
  const entryEvaluations = approvedEntries.map(entry =>
    evaluateCatalogueEntry(entry, period, ruleExecutions, evidenceRecords)
  );
  const hasUnimplementedEntry = entryEvaluations.some(
    evaluation => !evaluation.implemented
  );
  const hasDuplicateExecution = entryEvaluations.some(
    evaluation => evaluation.duplicateExecution
  );
  const hasDuplicateEvidenceId = entryEvaluations.some(
    evaluation => evaluation.duplicateEvidenceId
  );
  const allEntriesSatisfied = entryEvaluations.every(
    evaluation => evaluation.implemented && evaluation.evidenceSatisfied
  );
  const status = approvedEntries.length === 0
    ? 'NOT_ASSESSED'
    : hasUnimplementedEntry
      ? 'BLOCKED'
      : allEntriesSatisfied
        ? 'ASSESSED'
        : 'NOT_ASSESSED';

  return Object.freeze({
    dimension,
    status,
    linkageStatus: 'NOT_ASSESSED',
    roleStatus: 'NOT_ASSESSED',
    conditionStatus: 'NOT_ASSESSED',
    direction: 'UNAVAILABLE',
    activationEffect: null,
    evidence: Object.freeze([...evidence]),
    diagnostics: Object.freeze([
      ...(approvedEntries.length === 0
        ? ['WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING', 'WEALTH_DASHA_ROLE_APPROVAL_PENDING']
        : hasUnimplementedEntry
          ? [
              'WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED',
              ...(hasDuplicateExecution ? ['WEALTH_DASHA_DUPLICATE_EXECUTION'] : [])
            ]
          : allEntriesSatisfied
            ? []
            : [
                'WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING',
                ...(evidenceRecords === undefined
                  ? ['WEALTH_DASHA_EVIDENCE_RECORDS_UNAVAILABLE']
                  : [])
              ]),
      ...(hasDuplicateEvidenceId ? ['WEALTH_DASHA_DUPLICATE_EVIDENCE_ID'] : []),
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
 * An approved entry is IMPLEMENTED only when exactly one WealthDashaRuleExecution
 * record matches each of its rule IDs for this exact period identity (level,
 * planet, and periodId), and its required evidence families are covered by the
 * families those executions produced. A family counts only when the execution
 * carries nonempty evidenceIds and `evidenceRecords` are supplied; each ID
 * must then resolve to exactly one Wealth record matching the execution's
 * rule ID, family, period level, planet, and periodId. An evidence ID shared
 * by more than one record is ambiguous, satisfies nothing, and emits
 * WEALTH_DASHA_DUPLICATE_EVIDENCE_ID. Unverified or ambiguous IDs never
 * satisfy a family. Duplicate executions for the same
 * ruleId/level/planet/periodId key are rejected as unimplemented with a
 * WEALTH_DASHA_DUPLICATE_EXECUTION diagnostic. A declaration without a
 * matching execution record is BLOCKED, and missing produced evidence is
 * NOT_ASSESSED. roleStatus remains NOT_ASSESSED
 * because no Wealth role/linkage evaluation exists yet; ASSESSED here means
 * verified execution coverage only, not proven Wealth activation.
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
          period,
          evidenceForPeriod,
          catalogue.filter(entry => entry.dimension === dimension),
          approvalRegistry,
          options.ruleExecutions ?? [],
          options.evidenceRecords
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
