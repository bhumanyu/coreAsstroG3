import { createHash } from 'node:crypto';
export type CertificationStatus = 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';

export interface InventoryAccounting {
  readonly required: number;
  readonly discovered: number;
  readonly executed: number;
  readonly passed: number;
  readonly failed: number;
  readonly incomplete: number;
  readonly blocked: number;
  readonly notRun: number;
  readonly unaccounted: readonly string[];
  readonly duplicateIds: readonly string[];
  readonly unexpectedIds: readonly string[];
  readonly missingIds: readonly string[];
}

export interface FixtureResult {
  readonly fixtureId: string;
  readonly status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
}

const RESULT_STATUS_PRECEDENCE: Readonly<Record<FixtureResult['status'], number>> = {
  FAIL: 0,
  INCOMPLETE: 1,
  BLOCKED: 2,
  NOT_RUN: 3,
  PASS: 4
};

function duplicateValues(ids: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates].sort();
}

/**
 * Aggregate per-fixture results. A fixture may legitimately be measured on
 * several tracks, so results are reconciled per `fixtureId`: the fixture
 * status is the worst status across its measurements. Any `fixtureId`
 * appearing more than once in the raw `results` list is recorded in
 * `duplicateIds` so callers can reject the report outright.
 */
export function accountInventory(
  requiredIds: readonly string[],
  discoveredIds: readonly string[],
  results: readonly FixtureResult[]
): InventoryAccounting {
  const requiredSet = new Set(requiredIds);
  const discoveredSet = new Set(discoveredIds);
  const resultIds = results.map(result => result.fixtureId);
  const resultIdSet = new Set(resultIds);

  const aggregateStatus = new Map<string, FixtureResult['status']>();
  for (const result of results) {
    const previous = aggregateStatus.get(result.fixtureId);
    if (previous === undefined
      || RESULT_STATUS_PRECEDENCE[result.status] < RESULT_STATUS_PRECEDENCE[previous]) {
      aggregateStatus.set(result.fixtureId, result.status);
    }
  }

  const counts = { passed: 0, failed: 0, incomplete: 0, blocked: 0, notRun: 0 };
  for (const status of aggregateStatus.values()) {
    if (status === 'PASS') counts.passed++;
    else if (status === 'FAIL') counts.failed++;
    else if (status === 'INCOMPLETE') counts.incomplete++;
    else if (status === 'BLOCKED') counts.blocked++;
    else counts.notRun++;
  }

  const unaccounted = requiredIds.filter(id => !resultIdSet.has(id));
  const executed = [...aggregateStatus.values()].filter(status => status !== 'NOT_RUN').length;

  return {
    required: requiredIds.length,
    discovered: discoveredIds.length,
    executed,
    ...counts,
    notRun: counts.notRun + unaccounted.length,
    unaccounted: [...new Set(unaccounted)],
    duplicateIds: [...new Set([
      ...duplicateValues(requiredIds),
      ...duplicateValues(discoveredIds),
      ...duplicateValues(resultIds)
    ])].sort(),
    unexpectedIds: [...new Set([
      ...discoveredIds.filter(id => !requiredSet.has(id)),
      ...resultIds.filter(id => !requiredSet.has(id))
    ])].sort(),
    missingIds: [...new Set(requiredIds.filter(id => !discoveredSet.has(id)))].sort()
  };
}

export function aggregateCertificationStatus(
  statuses: readonly CertificationStatus[]
): CertificationStatus {
  if (statuses.includes('FAIL')) return 'FAIL';
  if (statuses.includes('INCOMPLETE')) return 'INCOMPLETE';
  if (statuses.includes('BLOCKED')) return 'BLOCKED';
  if (statuses.includes('NOT_RUN')) return 'NOT_RUN';
  return 'PASS';
}

export function certificationReportSha256(report: unknown): string {
  const copy = { ...(report as Record<string, unknown>) };
  delete copy.reportSha256;
  return createHash('sha256').update(JSON.stringify(copy)).digest('hex');
}
