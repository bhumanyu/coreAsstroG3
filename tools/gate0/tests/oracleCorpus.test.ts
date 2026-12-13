import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  calculateIndependentOracleTimeline,
  ORACLE_SEQUENCE,
  validateOracleCorpusCoverage
} from '../oracles/vimshottariOracle.ts';
import { GATE0_ROOT } from '../lib/util.ts';

describe('independent Vimshottari oracle', () => {
  it('derives all nine starting lords from Moon nakshatra indices', () => {
    const span = 360 / 27;
    for (let index = 0; index < 9; index++) {
      const timeline = calculateIndependentOracleTimeline(
        '2000-01-01T00:00:00Z',
        '2001-01-01T00:00:00Z',
        index * span
      );
      expect(timeline.startLord).toBe(ORACLE_SEQUENCE[index]);
    }
  });

  it('rejects missing rotation and cutoff combinations', () => {
    const issues = validateOracleCorpusCoverage([
      {
        caseId: 'one',
        birthDateTime: '2000-01-01T00:00:00Z',
        until: '2001-01-01T00:00:00Z',
        moonSiderealLongitude: 0,
        startLord: 'KETU',
        birthBalanceFraction: 1,
        nakshatraBoundaryCase: true,
        timeline: { startLord: 'KETU', birthBalanceFraction: 1, periods: [] }
      }
    ]);
    expect(issues.some(issue => issue.startsWith('ORACLE_ROTATION_MISSING'))).toBe(true);
    expect(issues.some(issue => issue.startsWith('ORACLE_CUTOFF_MISSING'))).toBe(true);
  });

  it('covers all 27 nakshatra boundary triplets and hierarchy sequence', () => {
    const artifact = JSON.parse(readFileSync(
      join(GATE0_ROOT, 'captures/boundary-vectors.v1.json'),
      'utf8'
    ));
    const nakshatra = artifact.boundaryVectors.filter(
      (item: { boundaryKind: string }) => item.boundaryKind === 'NAKSHATRA'
    );
    expect(new Set(nakshatra.map((item: { boundaryId: string }) => item.boundaryId)).size).toBe(27);
    for (const item of nakshatra) {
      expect(Object.keys(item.positions).sort()).toEqual([
        'EPSILON_AFTER',
        'EPSILON_BEFORE',
        'EXACT'
      ]);
    }
  });

  it('preserves MD to AD to PD parent linkage and sequence order', () => {
    const timeline = calculateIndependentOracleTimeline(
      '2000-01-01T00:00:00Z',
      '2010-01-01T00:00:00Z',
      0
    );
    const byId = new Map(timeline.periods.map(period => [period.id, period]));
    for (const period of timeline.periods) {
      if (period.ancestorPath.length === 2) {
        expect(period.parentId).toBeTruthy();
        expect(byId.get(period.parentId!)?.ancestorPath).toEqual([period.ancestorPath[0]]);
      }
      if (period.ancestorPath.length === 3) {
        expect(period.parentId).toBeTruthy();
        expect(byId.get(period.parentId!)?.ancestorPath)
          .toEqual(period.ancestorPath.slice(0, 2));
      }
      if (period.ancestorPath.length > 1) {
        expect(Date.parse(period.end)).toBeGreaterThan(Date.parse(period.start));
      }
    }
  });
});
