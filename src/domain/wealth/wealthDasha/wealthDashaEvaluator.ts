import { isCanonicalDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaDimension,
  WealthDashaEvidenceRecord,
  WealthDashaLinkageAssessment,
  WealthDashaLinkageCandidate,
  WealthDashaLinkageCandidateType,
  WealthDashaLegacyEvidence,
  WealthDashaCatalogueEntry,
  WealthDashaPeriodLevel,
  WealthDashaRuleExecution,
  WealthPerPlanetDashaAssessment,
  WealthPerPlanetDashaDimensionAssessment
} from './wealthDashaTypes';
import { WEALTH_DIMENSION_HOUSES } from '../wealthTypes';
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
const LINKAGE_CANDIDATE_TYPES: ReadonlySet<string> = new Set([
  'WEALTH_LORD',
  'WEALTH_HOUSE_OCCUPANT',
  'WEALTH_HOUSE_ASPECT',
  'WEALTH_LORD_ASPECT'
]);

function isLinkageCandidateType(
  value: string | undefined
): value is WealthDashaLinkageCandidateType {
  return value !== undefined && LINKAGE_CANDIDATE_TYPES.has(value);
}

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
   * Satisfaction additionally requires a nonempty canonical periodId on both
   * the execution and the evidence record; absent or empty identity never
   * satisfies and emits WEALTH_DASHA_PERIOD_IDENTITY_MISSING.
   */
  readonly evidenceRecords?: readonly WealthDashaEvidenceRecord[];
}

interface WealthDashaEntryEvaluation {
  readonly implemented: boolean;
  readonly evidenceSatisfied: boolean;
  readonly duplicateExecution: boolean;
  readonly duplicateEvidenceId: boolean;
  readonly periodIdentityMissing: boolean;
}

interface RuleExecutionLookup {
  readonly execution?: WealthDashaRuleExecution;
  readonly duplicate: boolean;
  readonly periodIdentityMissing: boolean;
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

function hasCanonicalPeriodId(periodId: string | undefined): periodId is string {
  // Runtime boundary guard: only canonical DASHA:V1 producer identities are
  // admissible provenance. Legacy resolver IDs and consumer-invented strings
  // never satisfy, even if they reach this layer through an unsafe cast.
  return isCanonicalDashaPeriodId(periodId);
}

function evidenceRecordSatisfiesFamily(
  execution: WealthDashaRuleExecution,
  family: string,
  record: WealthDashaEvidenceRecord
): boolean {
  if (record.domain !== undefined && record.domain !== 'WEALTH') return false;
  const recordPlanet = record.planet ?? record.timing?.planet;
  const recordPeriod = recordPeriodId(record);
  return record.ruleId === execution.ruleId &&
    record.evidenceFamily === family &&
    recordPeriodLevel(record) === execution.periodLevel &&
    recordPlanet === execution.planet &&
    hasCanonicalPeriodId(execution.periodId) &&
    hasCanonicalPeriodId(recordPeriod) &&
    recordPeriod === execution.periodId;
}

interface FamilyContribution {
  readonly satisfied: boolean;
  readonly duplicateEvidenceId: boolean;
  readonly periodIdentityMissing: boolean;
}

function executionContributesFamily(
  execution: WealthDashaRuleExecution,
  family: string,
  evidenceRecords: readonly WealthDashaEvidenceRecord[] | undefined
): FamilyContribution {
  if (execution.evidenceIds.length === 0 || evidenceRecords === undefined) {
    return Object.freeze({
      satisfied: false,
      duplicateEvidenceId: false,
      periodIdentityMissing: false
    });
  }
  let satisfied = false;
  let duplicateEvidenceId = false;
  let periodIdentityMissing = false;
  for (const evidenceId of execution.evidenceIds) {
    const matches = evidenceRecords.filter(
      candidate => candidate.id === evidenceId
    );
    if (matches.length > 1) {
      duplicateEvidenceId = true;
      continue;
    }
    if (matches.length === 1) {
      const candidate = matches[0];
      periodIdentityMissing = periodIdentityMissing ||
        !hasCanonicalPeriodId(execution.periodId) ||
        !hasCanonicalPeriodId(recordPeriodId(candidate));
      if (evidenceRecordSatisfiesFamily(execution, family, candidate)) {
        satisfied = true;
      }
    }
  }
  return Object.freeze({ satisfied, duplicateEvidenceId, periodIdentityMissing });
}

function findRuleExecution(
  ruleId: string,
  period: WealthDashaCanonicalPeriod,
  ruleExecutions: readonly WealthDashaRuleExecution[]
): RuleExecutionLookup {
  const keyMatches = ruleExecutions.filter(execution =>
    execution.ruleId === ruleId &&
    execution.periodLevel === period.level &&
    execution.planet === period.planet
  );
  const matches = keyMatches.filter(execution =>
    hasCanonicalPeriodId(execution.periodId) &&
    hasCanonicalPeriodId(period.periodId) &&
    execution.periodId === period.periodId
  );
  const execution = matches.length === 1 ? matches[0] : undefined;
  return Object.freeze({
    execution,
    duplicate: matches.length > 1,
    periodIdentityMissing: keyMatches.some(candidate =>
      !hasCanonicalPeriodId(candidate.periodId) ||
      !hasCanonicalPeriodId(period.periodId)
    )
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
  let periodIdentityMissing = lookups.some(lookup => lookup.periodIdentityMissing);
  for (const lookup of lookups) {
    const execution = lookup.execution;
    if (execution === undefined) continue;
    for (const family of execution.producedEvidenceFamilies) {
      const contribution = executionContributesFamily(
        execution, family, evidenceRecords
      );
      duplicateEvidenceId = duplicateEvidenceId || contribution.duplicateEvidenceId;
      periodIdentityMissing =
        periodIdentityMissing || contribution.periodIdentityMissing;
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
    duplicateEvidenceId,
    periodIdentityMissing
  });
}

function assessDimension(
  dimension: WealthDashaDimension,
  period: WealthDashaCanonicalPeriod,
  evidence: readonly WealthDashaLegacyEvidence[],
  linkageStatus: 'LINKED' | 'NOT_ASSESSED',
  linkageDiagnostics: readonly string[],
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
  const hasPeriodIdentityMissing = entryEvaluations.some(
    evaluation => evaluation.periodIdentityMissing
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
    linkageStatus,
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
      ...(hasPeriodIdentityMissing ? ['WEALTH_DASHA_PERIOD_IDENTITY_MISSING'] : []),
      ...linkageDiagnostics,
      'WEALTH_DASHA_CONDITION_RULES_NOT_DEFINED',
      'WEALTH_DASHA_ACTIVATION_RULES_NOT_DEFINED'
    ])
  });
}

function getLinkageCandidates(
  evidence: readonly WealthDashaLegacyEvidence[]
): readonly WealthDashaLinkageCandidate[] {
  return Object.freeze(
    evidence.flatMap(item => {
      const { relevanceType } = item.timing;
      if (!isLinkageCandidateType(relevanceType)) return [];
      return [
        Object.freeze({
          sourceRuleId: item.sourceRuleId,
          ...(item.sourceEvidenceId !== undefined
            ? { sourceEvidenceId: item.sourceEvidenceId }
            : {}),
          relevanceType,
          houses: Object.freeze([...item.timing.houses]),
          relevanceReason: item.timing.relevanceReason
        })
      ];
    })
  );
}

function freezeLegacyEvidence(
  evidence: WealthDashaLegacyEvidence
): WealthDashaLegacyEvidence {
  return Object.freeze({
    sourceRuleId: evidence.sourceRuleId,
    ...(evidence.sourceEvidenceId !== undefined
      ? { sourceEvidenceId: evidence.sourceEvidenceId }
      : {}),
    timing: Object.freeze({
      ...evidence.timing,
      houses: Object.freeze([...evidence.timing.houses])
    })
  });
}

function getDimensionEvidence(
  dimension: WealthDashaDimension,
  evidence: readonly WealthDashaLegacyEvidence[]
): readonly WealthDashaLegacyEvidence[] {
  const dimensionHouse = WEALTH_DIMENSION_HOUSES[dimension];
  return Object.freeze(
    evidence.filter(item =>
      isLinkageCandidateType(item.timing.relevanceType) &&
      item.timing.houses.includes(dimensionHouse)
    )
  );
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
 * condition/direction, or create activation effects. Linkage is positive-only:
 * explicit producer candidates are retained, while absence is NOT_ASSESSED
 * because the producer does not report source completeness. The production catalogue
 * and approval registry are empty, so its dimensions remain NOT_ASSESSED.
 * An approved entry is IMPLEMENTED only when exactly one WealthDashaRuleExecution
 * record matches each of its rule IDs for this exact period identity (level,
 * planet, and periodId), and its required evidence families are covered by the
 * families those executions produced. An execution counts as a match only when
 * both the execution and the assessed period carry a nonempty canonical
 * periodId and the values are equal; an execution that matches on
 * ruleId/periodLevel/planet but lacks canonical period identity is invalid
 * provenance — it is never an implementation match, leaves the entry BLOCKED
 * with WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED, and emits
 * WEALTH_DASHA_PERIOD_IDENTITY_MISSING. A family counts only when the execution
 * carries nonempty evidenceIds and `evidenceRecords` are supplied; each ID
 * must then resolve to exactly one Wealth record matching the execution's
 * rule ID, family, period level, planet, and periodId, with a nonempty
 * canonical periodId on both the execution and the record. An evidence ID
 * shared by more than one record is ambiguous, satisfies nothing, and emits
 * WEALTH_DASHA_DUPLICATE_EVIDENCE_ID. Executions or records lacking canonical
 * period identity never satisfy a family and never count as implementation
 * matches; they emit WEALTH_DASHA_PERIOD_IDENTITY_MISSING. Unverified or ambiguous IDs never
 * satisfy a family. Duplicate executions for the same
 * ruleId/level/planet/periodId key are rejected as unimplemented with a
 * WEALTH_DASHA_DUPLICATE_EXECUTION diagnostic. A declaration without a
 * matching execution record is BLOCKED, and missing produced evidence is
 * NOT_ASSESSED. roleStatus remains NOT_ASSESSED because no Wealth role
 * evaluation exists yet; ASSESSED here means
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
  const immutableLegacyEvidence = legacyEvidence.map(freezeLegacyEvidence);
  const results = periods.map(period => {
    const evidenceForPeriod = immutableLegacyEvidence.filter(item =>
      item.timing.dashaLevel === period.level &&
      item.timing.planet === period.planet
    );
    const linkageCandidates = getLinkageCandidates(evidenceForPeriod);
    const linkageDiagnostics = Object.freeze(
      linkageCandidates.length === 0
        ? ['WEALTH_DASHA_LINKAGE_SOURCE_COMPLETENESS_UNAVAILABLE']
        : []
    );
    const linkageAssessment: WealthDashaLinkageAssessment = Object.freeze({
      status: linkageCandidates.length > 0 ? 'LINKED' : 'NOT_ASSESSED',
      candidates: linkageCandidates,
      diagnostics: linkageDiagnostics
    });
    const dimensions = Object.fromEntries(
      DIMENSIONS.map(dimension => {
        const dimensionEvidence = getDimensionEvidence(dimension, evidenceForPeriod);
        const dimensionLinkageDiagnostics = Object.freeze(
          dimensionEvidence.length === 0
            ? ['WEALTH_DASHA_LINKAGE_SOURCE_COMPLETENESS_UNAVAILABLE']
            : []
        );
        return [
          dimension,
          assessDimension(
            dimension,
            period,
            dimensionEvidence,
            dimensionEvidence.length > 0 ? 'LINKED' : 'NOT_ASSESSED',
            dimensionLinkageDiagnostics,
            catalogue.filter(entry => entry.dimension === dimension),
            approvalRegistry,
            options.ruleExecutions ?? [],
            options.evidenceRecords
          )
        ];
      })
    ) as Record<WealthDashaDimension, WealthPerPlanetDashaDimensionAssessment>;
    const diagnostics = Array.from(new Set([
      ...Object.values(dimensions).flatMap(dimension => dimension.diagnostics),
      ...(linkageCandidates.length > 0
        ? ['LEGACY_WEALTH_TIMING_EVIDENCE_IS_NOT_ACTIVATION']
        : ['NO_WEALTH_DASHA_LINKAGE_EVIDENCE'])
    ]));

    return Object.freeze({
      domain: 'WEALTH' as const,
      catalogueVersion: WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
      period: Object.freeze({ ...period }),
      status: resolveOverallStatus(dimensions),
      linkageAssessment,
      dimensions: Object.freeze(dimensions),
      legacyTimingEvidence: Object.freeze([...evidenceForPeriod]),
      diagnostics: Object.freeze(diagnostics)
    });
  });

  return Object.freeze(results);
}
