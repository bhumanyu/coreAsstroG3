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

export function accountInventory(
  requiredIds: readonly string[],
  discoveredIds: readonly string[],
  results: readonly {
    readonly fixtureId: string;
    readonly status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  }[]
): InventoryAccounting {
  const requiredSet = new Set(requiredIds);
  const discoveredSet = new Set(discoveredIds);
  const duplicateIds = requiredIds.filter((id, index) => requiredIds.indexOf(id) !== index);
  const discoveredDuplicates = discoveredIds.filter((id, index) => discoveredIds.indexOf(id) !== index);
  const missingIds = requiredIds.filter(id => !discoveredSet.has(id));
  const unexpectedIds = discoveredIds.filter(id => !requiredSet.has(id));
  const counts = { passed: 0, failed: 0, incomplete: 0, blocked: 0, notRun: 0 };
  for (const result of results) {
    if (result.status === 'PASS') counts.passed++;
    else if (result.status === 'FAIL') counts.failed++;
    else if (result.status === 'INCOMPLETE') counts.incomplete++;
    else if (result.status === 'BLOCKED') counts.blocked++;
    else counts.notRun++;
  }
  const accounted = counts.passed + counts.failed + counts.incomplete + counts.blocked + counts.notRun;
  const unaccounted = requiredIds.filter(id =>
    !results.some(result => result.fixtureId === id)
  );
  counts.notRun = unaccounted.length;
  return {
    required: requiredIds.length,
    discovered: discoveredIds.length,
    executed: results.filter(result => result.status !== 'NOT_RUN').length,
    ...counts,
    unaccounted,
    duplicateIds: [...new Set([...duplicateIds, ...discoveredDuplicates])],
    unexpectedIds: [...new Set(unexpectedIds)],
    missingIds: [...new Set(missingIds)]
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
