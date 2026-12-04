import { describe, expect, it } from 'vitest';
import {
  calculateIndependentOracleTimeline,
  ORACLE_SEQUENCE,
  validateOracleCorpusCoverage
} from '../oracles/vimshottariOracle.ts';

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
});
