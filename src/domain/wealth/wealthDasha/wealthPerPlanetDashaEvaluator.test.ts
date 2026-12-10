import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { evaluateWealthPerPlanetDasha } from './wealthDashaEvaluator';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaCatalogueEntry,
  WealthDashaLegacyEvidence
} from './wealthDashaTypes';
import type { WealthDashaCatalogueApproval } from './wealthDashaCatalogue';
import {
  WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
  isWealthDashaCatalogueEntryOperative,
  resolveWealthDashaCatalogueApproval
} from './wealthDashaCatalogue';

describe('evaluateWealthPerPlanetDasha', () => {
  const periods: readonly WealthDashaCanonicalPeriod[] = [
    { periodId: 'canonical-md', level: 'MAHADASHA', planet: Planet.JUPITER, start: '2026-01-01', end: '2042-01-01' },
    { periodId: 'canonical-ad', level: 'ANTARDASHA', planet: Planet.SATURN, start: '2026-01-01', end: '2028-07-01' },
    { periodId: 'canonical-pd', level: 'PRATYANTARDASHA', planet: Planet.MERCURY, start: '2026-01-01', end: '2026-05-01' }
  ];

  function approvedEntry(
    dimension: WealthDashaCatalogueEntry['dimension'] = 'GAINS'
  ): WealthDashaCatalogueEntry {
    return Object.freeze({
      dimension,
      role: 'TEST_ROLE',
      ruleIds: Object.freeze(['TEST_WEALTH_DASHA_RULE']),
      requiredEvidenceFamilies: Object.freeze(['TEST_EVIDENCE_FAMILY']),
      supportingEvidenceFamilies: Object.freeze([]),
      approvalStatus: 'APPROVED',
      approvalReference: 'TEST_OWNER_APPROVAL',
      version: WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION
    });
  }

  function approvalFor(
    entry: WealthDashaCatalogueEntry,
    overrides: Partial<WealthDashaCatalogueApproval> = {}
  ): WealthDashaCatalogueApproval {
    return Object.freeze({
      version: entry.version,
      approvedRuleIds: entry.ruleIds,
      approvalReference: entry.approvalReference ?? '',
      ownerId: 'WEALTH_DOMAIN_OWNER',
      status: 'APPROVED',
      scope: `WEALTH-PER-PLANET-DASHA:${entry.dimension}:${entry.version}`,
      ...overrides
    });
  }

  it('emits one independent assessment per canonical period and preserves period identity', () => {
    const result = evaluateWealthPerPlanetDasha(periods);
    expect(result.map(item => item.period.periodId)).toEqual([
      'canonical-md', 'canonical-ad', 'canonical-pd'
    ]);
    expect(result.map(item => item.period.level)).toEqual([
      'MAHADASHA', 'ANTARDASHA', 'PRATYANTARDASHA'
    ]);
  });

  it('keeps every dimension not assessed when the production approval registry is empty', () => {
    const result = evaluateWealthPerPlanetDasha(periods);
    for (const period of result) {
      expect(period.status).toBe('NOT_ASSESSED');
      expect(period.diagnostics).toContain('WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING');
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

  it('blocks only an operative dimension and emits the unimplemented diagnostic', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    expect(resolveWealthDashaCatalogueApproval(entry, [approval])).toEqual(approval);
    expect(isWealthDashaCatalogueEntryOperative(entry, [approval])).toBe(true);

    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval]
    });

    expect(result.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics).toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(result.dimensions.GAINS.diagnostics).not.toContain('WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING');
    expect(result.dimensions.ACCUMULATION.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.FORTUNE.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.SPECULATION.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.ACCUMULATION.diagnostics).toContain('WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING');
    expect(Object.values(result.dimensions).every(
      dimension => dimension.activationEffect === null
    )).toBe(true);
  });

  it('assesses an approved implemented entry only when its required evidence is available', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [withoutEvidence] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      implementedRuleIds: entry.ruleIds
    });

    expect(withoutEvidence.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(withoutEvidence.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');

    const [withEvidence] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      implementedRuleIds: entry.ruleIds,
      availableEvidenceFamilies: entry.requiredEvidenceFamilies
    });

    expect(withEvidence.dimensions.GAINS.status).toBe('ASSESSED');
    expect(withEvidence.dimensions.GAINS.roleStatus).toBe('ASSESSED');
    expect(withEvidence.dimensions.GAINS.activationEffect).toBeNull();
    expect(withEvidence.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
  });

  it('fails closed when owner, scope, version, or rule approval does not match', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const invalidApprovals = [
      { ...approval, ownerId: 'NOT_RECORDED' },
      { ...approval, scope: 'WEALTH-PER-PLANET-DASHA:GAINS:0.0.0' },
      { ...approval, version: '0.0.0' },
      { ...approval, approvedRuleIds: ['OTHER_RULE'] },
      { ...approval, approvedRuleIds: [...entry.ruleIds, 'EXTRA_RULE'] },
      { ...approval, approvedRuleIds: [...entry.ruleIds, ...entry.ruleIds] }
    ];

    for (const invalid of invalidApprovals) {
      expect(resolveWealthDashaCatalogueApproval(entry, [invalid])).toBeUndefined();
    }
    expect(resolveWealthDashaCatalogueApproval(
      { ...entry, ruleIds: [...entry.ruleIds, ...entry.ruleIds] },
      [approval]
    )).toBeUndefined();
    expect(resolveWealthDashaCatalogueApproval(
      { ...entry, version: '0.0.0' },
      [approval]
    )).toBeUndefined();
  });

  it('does not apply proposed entries even if a registry row exists', () => {
    const proposedEntry = { ...approvedEntry(), approvalStatus: 'PROPOSED' as const };
    const approval = approvalFor(proposedEntry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [proposedEntry],
      approvalRegistry: [approval]
    });

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.diagnostics).toContain('WEALTH_DASHA_CATALOGUE_APPROVAL_PENDING');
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
    expect(result[0].diagnostics).not.toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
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
