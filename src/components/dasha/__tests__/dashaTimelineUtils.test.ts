import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { isCurrentPeriod, periodRelation, type TimelinePeriod } from '../dashaTimelineUtils';

const asOf = '2025-06-01';
const md: TimelinePeriod = { planet: Planet.JUPITER, start: '2020-01-01', end: '2036-01-01' };
const mdIdentity = { planet: Planet.JUPITER, start: '2020-01-01', end: '2036-01-01' };
const adCurrent: TimelinePeriod = { planet: Planet.SATURN, start: '2024-01-01', end: '2026-01-01', temporalRelation: 'CURRENT' };
const adIdentity = { planet: Planet.SATURN, start: '2024-01-01', end: '2026-01-01' };

describe('periodRelation / isCurrentPeriod matrix', () => {
  it('reports CURRENT and active when the interval contains asOf and identity matches', () => {
    expect(periodRelation(md, 'MD', asOf)).toBe('CURRENT');
    expect(isCurrentPeriod(md, mdIdentity, asOf)).toBe(true);
    expect(periodRelation(adCurrent, 'AD', asOf)).toBe('CURRENT');
    expect(isCurrentPeriod(adCurrent, adIdentity, asOf)).toBe(true);
  });

  it('reports CURRENT relation without active state when identity does not match', () => {
    expect(periodRelation(md, 'MD', asOf)).toBe('CURRENT');
    expect(isCurrentPeriod(md, { planet: Planet.MARS, start: md.start, end: md.end }, asOf)).toBe(false);
    expect(isCurrentPeriod(md, undefined, asOf)).toBe(false);
    expect(periodRelation(adCurrent, 'AD', asOf)).toBe('CURRENT');
    expect(isCurrentPeriod(adCurrent, { planet: Planet.SUN, start: adCurrent.start, end: adCurrent.end }, asOf)).toBe(false);
  });

  it('treats supplied CURRENT at the exclusive end boundary as not Current', () => {
    expect(periodRelation(adCurrent, 'AD', adCurrent.end)).toBeUndefined();
    expect(isCurrentPeriod(adCurrent, adIdentity, adCurrent.end)).toBe(false);
    expect(periodRelation(md, 'MD', md.end)).toBe('PAST');
    expect(isCurrentPeriod(md, mdIdentity, md.end)).toBe(false);
  });

  it('lets the supplied sub-period relation win even when asOf sits inside the interval', () => {
    // The product builder derives temporalRelation from the same asOf, so a
    // contradictory supplied FUTURE only comes from non-builder producers; the
    // presentation layer preserves the supplied relation rather than recomputing.
    const suppliedFuture: TimelinePeriod = { ...adCurrent, temporalRelation: 'FUTURE' };
    expect(periodRelation(suppliedFuture, 'AD', asOf)).toBe('FUTURE');
    expect(isCurrentPeriod(suppliedFuture, adIdentity, asOf)).toBe(true);
  });

  it('makes no active or relation assertion for invalid asOf values', () => {
    expect(isCurrentPeriod(md, mdIdentity, 'not-a-date')).toBe(false);
    expect(isCurrentPeriod(md, mdIdentity, undefined)).toBe(false);
    expect(periodRelation(md, 'MD', 'not-a-date')).toBeUndefined();
    expect(periodRelation(adCurrent, 'AD', '2025-02-30')).toBeUndefined();
  });
});
