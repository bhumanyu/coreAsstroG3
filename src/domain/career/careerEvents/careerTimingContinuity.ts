import type { CareerDashaCanonicalEvidence, CareerDashaCanonicalPeriod } from '../careerDasha/careerDashaCanonicalTypes';

/** UTC calendar round-trip: no local timezone, normalization, or inferred dates. */
export function isValidCareerSourceDate(value: string | undefined): value is string {
  if (!value) return false;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const secondsOnly = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value);
  if (!dateOnly && !secondsOnly && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return false;
  const expected = dateOnly ? value + 'T00:00:00.000Z' : secondsOnly ? value.slice(0, -1) + '.000Z' : value;
  return parsed.toISOString() === expected;
}

export function hasOrderedCareerSourceDates(start?: string, end?: string): boolean {
  return isValidCareerSourceDate(start) && isValidCareerSourceDate(end) &&
    Date.parse(start) <= Date.parse(end);
}

/** Legacy unscoped evidence matches only an unscoped selected period; never borrow scoped evidence. */
export function matchesCareerActivationPeriod(
  evidence: CareerDashaCanonicalEvidence,
  period: CareerDashaCanonicalPeriod
): boolean {
  return !!period.planet && evidence.level === period.level && evidence.planet === period.planet &&
    evidence.effect === period.effect && evidence.direction === period.direction &&
    evidence.role === period.role &&
    evidence.provenance.source === 'C9_DASHA' && evidence.provenance.activationLevel === period.level &&
    (period.periodId || evidence.periodId || period.parentPeriodId || evidence.parentPeriodId
      ? evidence.periodIdentityScope === 'CANONICAL' && !!period.periodId &&
        evidence.periodId === period.periodId && evidence.parentPeriodId === period.parentPeriodId
      : evidence.periodIdentityScope === 'UNSCOPED');
}
