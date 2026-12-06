import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { evaluateWealthPerPlanetDasha } from './wealthPerPlanetDashaEvaluator';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaCatalogueEntry,
  WealthDashaLegacyEvidence
} from './wealthPerPlanetDashaTypes';
import {
  WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
  isWealthDashaCatalogueEntryOperative
} from './wealthPerPlanetDashaCatalogue';

describe('evaluateWealthPerPlanetDasha', () => {
  const periods: readonly WealthDashaCanonicalPeriod[] = [
    { periodId: 'canonical-md', level: 'MAHADASHA', planet: Planet.JUPITER, start: '2026-01-01', end: '2042-01-01' },
    { periodId: 'canonical-ad', level: 'ANTARDASHA', planet: Planet.SATURN, start: '2026-01-01', end: '2028-07-01' },
    { periodId: 'canonical-pd', level: 'PRATYANTARDASHA', planet: Planet.MERCURY, start: '2026-01-01', end: '2026-05-01' }
  ];

  it('emits one independent assessment per canonical period and preserves period identity', () => {
    const result = evaluateWealthPerPlanetDasha(periods);
    expect(result.map(item => item.period.periodId)).toEqual([
      'canonical-md', 'canonical-ad', 'canonical-pd'
    ]);
    expect(result.map(item => item.period.level)).toEqual([
      'MAHADASHA', 'ANTARDASHA', 'PRATYANTARDASHA'
    ]);
  });

  it('keeps every dimension non-operative when no owner-approved catalogue exists', () => {
    const result = evaluateWealthPerPlanetDasha(periods);
    for (const period of result) {
      expect(period.status).toBe('NOT_ASSESSED');
      for (const dimension of Object.values(period.dimensions)) {
        expect(dimension.status).toBe('NOT_ASSESSED');
        expect(dimension.linkageStatus).toBe('NOT_ASSESSED');
        expect(dimension.roleStatus).toBe('NOT_ASSESSED');
        expect(dimension.conditionStatus).toBe('NOT_ASSESSED');
        expect(dimension.direction).toBe('UNAVAILABLE');
        expect(dimension.activationEffect).toBeNull();
      }
    }
  });

  it('blocks an operative catalogue entry when no application adapter is available', () => {
    const operativeEntry: WealthDashaCatalogueEntry = Object.freeze({
      dimension: 'GAINS',
      role: 'TEST_ROLE',
      ruleIds: Object.freeze(['TEST_WEALTH_DASHA_RULE']),
      requiredEvidenceFamilies: Object.freeze(['TEST_EVIDENCE_FAMILY']),
      supportingEvidenceFamilies: Object.freeze([]),
      approvalStatus: 'APPROVED',
      approvalReference: 'TEST_OWNER_APPROVAL',
      version: WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION
    });
    expect(isWealthDashaCatalogueEntryOperative(operativeEntry)).toBe(true);

    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [operativeEntry]
    });

    expect(result.status).toBe('BLOCKED');
    expect(Object.values(result.dimensions).every(
      dimension => dimension.status === 'NOT_ASSESSED'
    )).toBe(true);
    expect(Object.values(result.dimensions).every(
      dimension => dimension.activationEffect === null
    )).toBe(true);
  });

  it('retains bounded legacy timing evidence without promoting it to activation', () => {
    const legacy: WealthDashaLegacyEvidence = {
      sourceRuleId: 'WEALTH_DASHA_TIMING_001',
      timing: {
        dashaLevel: 'MAHADASHA',
        planet: Planet.JUPITER,
        relevanceReason: 'Existing bounded linkage observation',
        houses: [2],
        relevanceType: 'WEALTH_LORD'
      }
    };
    const result = evaluateWealthPerPlanetDasha(periods, [legacy]);
    expect(result[0].legacyTimingEvidence).toEqual([legacy]);
    expect(result[0].diagnostics).toContain('LEGACY_WEALTH_TIMING_EVIDENCE_IS_NOT_ACTIVATION');
    expect(result[0].dimensions.ACCUMULATION.activationEffect).toBeNull();
    expect(result[1].legacyTimingEvidence).toHaveLength(0);
  });

  it('does not synthesize missing period identifiers or intervals', () => {
    const period: WealthDashaCanonicalPeriod = {
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    };
    const [result] = evaluateWealthPerPlanetDasha([period]);
    expect(result.period).toEqual(period);
    expect(result.period.periodId).toBeUndefined();
    expect(result.period.start).toBeUndefined();
    expect(result.period.end).toBeUndefined();
  });
});
