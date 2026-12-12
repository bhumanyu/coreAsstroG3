import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { evaluateWealthPerPlanetDasha } from './wealthDashaEvaluator';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaCatalogueEntry,
  WealthDashaEvidenceRecord,
  WealthDashaLegacyEvidence,
  WealthDashaRuleExecution
} from './wealthDashaTypes';
import type { WealthDashaCatalogueApproval } from './wealthDashaCatalogue';
import {
  WEALTH_PER_PLANET_DASHA_CATALOGUE_VERSION,
  isWealthDashaCatalogueEntryOperative,
  resolveWealthDashaCatalogueApproval
} from './wealthDashaCatalogue';
import { buildDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';
import type { CanonicalDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';

const CANONICAL_MD = buildDashaPeriodId(
  'MAHADASHA', Planet.JUPITER, '2026-01-01T00:00:00.000Z', '2042-01-01T00:00:00.000Z'
);
const CANONICAL_AD = buildDashaPeriodId(
  'ANTARDASHA', Planet.SATURN, '2026-01-01T00:00:00.000Z', '2028-07-01T00:00:00.000Z'
);
const CANONICAL_PD = buildDashaPeriodId(
  'PRATYANTARDASHA', Planet.MERCURY, '2026-01-01T00:00:00.000Z', '2026-05-01T00:00:00.000Z'
);
const CANONICAL_MD_SIBLING = buildDashaPeriodId(
  'MAHADASHA', Planet.JUPITER, '2026-01-01T00:00:00.000Z', '2043-01-01T00:00:00.000Z'
);
const LEGACY_RESOLVER_ID = 'v2|VIMSHOTTARI|md|JUPITER|2026-01-01T00:00:00.000Z|2042-01-01T00:00:00.000Z' as unknown as CanonicalDashaPeriodId;

describe('evaluateWealthPerPlanetDasha', () => {
  const periods: readonly WealthDashaCanonicalPeriod[] = [
    { periodId: CANONICAL_MD, level: 'MAHADASHA', planet: Planet.JUPITER, start: '2026-01-01', end: '2042-01-01' },
    { periodId: CANONICAL_AD, level: 'ANTARDASHA', planet: Planet.SATURN, start: '2026-01-01', end: '2028-07-01' },
    { periodId: CANONICAL_PD, level: 'PRATYANTARDASHA', planet: Planet.MERCURY, start: '2026-01-01', end: '2026-05-01' }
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

  function executionFor(
    ruleId: string,
    period: WealthDashaCanonicalPeriod = periods[0],
    overrides: Partial<WealthDashaRuleExecution> = {}
  ): WealthDashaRuleExecution {
    return Object.freeze({
      ruleId,
      periodLevel: period.level,
      planet: period.planet,
      periodId: period.periodId,
      producedEvidenceFamilies: Object.freeze(['TEST_EVIDENCE_FAMILY']),
      evidenceIds: Object.freeze(['TEST_EVIDENCE_ID']),
      ...overrides
    });
  }

  function recordFor(
    execution: WealthDashaRuleExecution,
    overrides: Partial<WealthDashaEvidenceRecord> = {}
  ): WealthDashaEvidenceRecord {
    return Object.freeze({
      id: execution.evidenceIds[0],
      domain: 'WEALTH',
      ruleId: execution.ruleId,
      evidenceFamily: 'TEST_EVIDENCE_FAMILY',
      planet: execution.planet,
      periodLevel: execution.periodLevel,
      periodId: execution.periodId,
      ...overrides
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
      CANONICAL_MD, CANONICAL_AD, CANONICAL_PD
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

  it('assesses an approved entry only when executions for this period and planet produce required evidence', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [withoutEvidence] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [executionFor(entry.ruleIds[0], periods[0], {
        producedEvidenceFamilies: []
      })]
    });

    expect(withoutEvidence.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(withoutEvidence.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');

    const execution = executionFor(entry.ruleIds[0]);
    const [withEvidence] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [recordFor(execution)]
    });

    expect(withEvidence.dimensions.GAINS.status).toBe('ASSESSED');
    expect(withEvidence.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(withEvidence.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');
  });

  it('does not satisfy a claimed family when the execution has empty evidenceIds', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [executionFor(entry.ruleIds[0], periods[0], {
        evidenceIds: []
      })]
    });

    expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');
    expect(result.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_DUPLICATE_EXECUTION');
  });

  it('rejects duplicate executions for the same rule, level, planet, and periodId', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [
        executionFor(entry.ruleIds[0]),
        executionFor(entry.ruleIds[0], periods[0], {
          producedEvidenceFamilies: ['OTHER_FAMILY']
        })
      ]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_DUPLICATE_EXECUTION');
  });

  it('does not match executions recorded for a different periodId at the same level and planet', () => {
    const otherPeriod: WealthDashaCanonicalPeriod = Object.freeze({
      periodId: CANONICAL_MD_SIBLING,
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    });
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0], periods[0]);
    const results = evaluateWealthPerPlanetDasha([periods[0], otherPeriod], [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [recordFor(execution)]
    });

    expect(results[0].dimensions.GAINS.status).toBe('ASSESSED');
    expect(results[1].dimensions.GAINS.status).toBe('BLOCKED');
    expect(results[1].dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
  });

  it('verifies evidenceIds against supplied Wealth evidence records when provided', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0]);
    const matchingRecord: WealthDashaEvidenceRecord = Object.freeze({
      id: 'TEST_EVIDENCE_ID',
      domain: 'WEALTH',
      ruleId: entry.ruleIds[0],
      evidenceFamily: 'TEST_EVIDENCE_FAMILY',
      planet: Planet.JUPITER,
      periodLevel: 'MAHADASHA',
      periodId: CANONICAL_MD
    });

    const [verified] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [matchingRecord]
    });
    expect(verified.dimensions.GAINS.status).toBe('ASSESSED');

    const mismatchedRecords: readonly WealthDashaEvidenceRecord[] = [
      Object.freeze({ ...matchingRecord, ruleId: 'OTHER_RULE' }),
      Object.freeze({ ...matchingRecord, evidenceFamily: 'OTHER_FAMILY' }),
      Object.freeze({ ...matchingRecord, planet: Planet.SATURN }),
      Object.freeze({ ...matchingRecord, periodLevel: 'ANTARDASHA' }),
      Object.freeze({ ...matchingRecord, periodId: CANONICAL_AD }),
      Object.freeze({ ...matchingRecord, periodId: undefined }),
      Object.freeze({ id: 'UNRELATED_RECORD' })
    ];
    for (const record of mismatchedRecords) {
      const [result] = evaluateWealthPerPlanetDasha(periods, [], {
        catalogue: [entry],
        approvalRegistry: [approval],
        ruleExecutions: [execution],
        evidenceRecords: [record]
      });
      expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
      expect(result.dimensions.GAINS.diagnostics)
        .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');
    }

    const [unresolvable] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: []
    });
    expect(unresolvable.dimensions.GAINS.status).toBe('NOT_ASSESSED');
  });

  it('cannot assess when evidenceRecords are omitted even with nonempty evidenceIds', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [executionFor(entry.ruleIds[0])]
    });

    expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_EVIDENCE_RECORDS_UNAVAILABLE');
    expect(result.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_DUPLICATE_EVIDENCE_ID');
  });

  it('rejects an evidence record scoped to a sibling period of the same planet', () => {
    const siblingPeriod: WealthDashaCanonicalPeriod = Object.freeze({
      periodId: CANONICAL_MD_SIBLING,
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    });
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0], periods[0]);
    const siblingRecord = recordFor(execution, {
      periodId: siblingPeriod.periodId
    });

    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [siblingRecord]
    });

    expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');

    const timingScopedRecord: WealthDashaEvidenceRecord = Object.freeze({
      id: 'TEST_EVIDENCE_ID',
      domain: 'WEALTH',
      ruleId: entry.ruleIds[0],
      evidenceFamily: 'TEST_EVIDENCE_FAMILY',
      planet: Planet.JUPITER,
      periodLevel: 'MAHADASHA',
      timing: { periodId: CANONICAL_MD_SIBLING }
    });
    const [timingResult] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [timingScopedRecord]
    });
    expect(timingResult.dimensions.GAINS.status).toBe('NOT_ASSESSED');
  });

  it('rejects satisfaction when execution and record both lack canonical period identity', () => {
    const identifiedPeriod: WealthDashaCanonicalPeriod = Object.freeze({
      periodId: CANONICAL_MD,
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    });
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0], identifiedPeriod, { periodId: undefined });
    const record = recordFor(execution, { periodId: undefined });

    const [result] = evaluateWealthPerPlanetDasha([identifiedPeriod], [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [record]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');
    expect(result.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_DUPLICATE_EVIDENCE_ID');
  });

  it('classifies an unidentified execution against an identified period as invalid provenance', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0], periods[0], {
      periodId: undefined
    });

    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [recordFor(execution, { periodId: undefined })]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');
    expect(result.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_DUPLICATE_EXECUTION');
  });

  it('rejects a concrete execution whose evidence record lacks canonical period identity', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0]);

    for (const record of [
      recordFor(execution, { periodId: undefined }),
      recordFor(execution, { periodId: '' as CanonicalDashaPeriodId })
    ]) {
      const [result] = evaluateWealthPerPlanetDasha(periods, [], {
        catalogue: [entry],
        approvalRegistry: [approval],
        ruleExecutions: [execution],
        evidenceRecords: [record]
      });
      expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
      expect(result.dimensions.GAINS.diagnostics)
        .toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');
    }
  });

  it('assesses only when execution and record share a concrete matching periodId', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0]);
    const record = recordFor(execution);

    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [record]
    });

    expect(result.dimensions.GAINS.status).toBe('ASSESSED');
    expect(result.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');
  });

  it('rejects ambiguous evidence IDs shared by multiple records regardless of order', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0]);
    const first = recordFor(execution);
    const second = recordFor(execution, { ruleId: 'OTHER_RULE' });

    for (const evidenceRecords of [
      [first, second],
      [second, first]
    ]) {
      const [result] = evaluateWealthPerPlanetDasha(periods, [], {
        catalogue: [entry],
        approvalRegistry: [approval],
        ruleExecutions: [execution],
        evidenceRecords
      });
      expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
      expect(result.dimensions.GAINS.diagnostics)
        .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');
      expect(result.dimensions.GAINS.diagnostics)
        .toContain('WEALTH_DASHA_DUPLICATE_EVIDENCE_ID');
    }

    const [unique] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [first, recordFor(execution, { id: 'OTHER_EVIDENCE_ID' })]
    });
    expect(unique.dimensions.GAINS.status).toBe('ASSESSED');
    expect(unique.dimensions.GAINS.diagnostics)
      .not.toContain('WEALTH_DASHA_DUPLICATE_EVIDENCE_ID');
  });

  it('does not let catalogue recognition alone change role, linkage, condition, or activation fields', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0]);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [recordFor(execution)]
    });

    const gains = result.dimensions.GAINS;
    expect(gains.status).toBe('ASSESSED');
    expect(gains.roleStatus).toBe('NOT_ASSESSED');
    expect(gains.linkageStatus).toBe('NOT_ASSESSED');
    expect(gains.conditionStatus).toBe('NOT_ASSESSED');
    expect(gains.direction).toBe('UNAVAILABLE');
    expect(gains.activationEffect).toBeNull();
  });

  it('does not accept executions recorded for a different planet or period level', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [
        executionFor(entry.ruleIds[0], periods[0], { planet: Planet.SATURN }),
        executionFor(entry.ruleIds[0], periods[0], { periodLevel: 'ANTARDASHA' })
      ]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
  });

  it('scopes executions per period so evidence from another period cannot satisfy this one', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const execution = executionFor(entry.ruleIds[0], periods[1]);
    const results = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [execution],
      evidenceRecords: [recordFor(execution)]
    });

    expect(results[0].dimensions.GAINS.status).toBe('BLOCKED');
    expect(results[1].dimensions.GAINS.status).toBe('ASSESSED');
    expect(results[2].dimensions.GAINS.status).toBe('BLOCKED');
  });

  it('blocks an approved entry when any of its rule IDs lacks an execution record', () => {
    const entry: WealthDashaCatalogueEntry = Object.freeze({
      ...approvedEntry(),
      ruleIds: Object.freeze(['TEST_WEALTH_DASHA_RULE', 'TEST_WEALTH_DASHA_RULE_2'])
    });
    const approval = approvalFor(entry);
    const [result] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [executionFor('TEST_WEALTH_DASHA_RULE')]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
  });

  it('does not assess a dimension until every approved entry is implemented and evidence-satisfied', () => {
    const satisfiedEntry = approvedEntry('GAINS');
    const pendingEntry: WealthDashaCatalogueEntry = Object.freeze({
      ...approvedEntry('GAINS'),
      role: 'TEST_ROLE_PENDING',
      ruleIds: Object.freeze(['TEST_WEALTH_DASHA_RULE_PENDING']),
      requiredEvidenceFamilies: Object.freeze(['TEST_EVIDENCE_FAMILY_PENDING']),
      approvalReference: 'TEST_OWNER_APPROVAL_PENDING'
    });
    const satisfiedApproval = approvalFor(satisfiedEntry);
    const pendingApproval = approvalFor(pendingEntry);
    const satisfiedExecution = executionFor(satisfiedEntry.ruleIds[0]);
    const pendingExecution = executionFor(pendingEntry.ruleIds[0], periods[0], {
      producedEvidenceFamilies: []
    });
    const options = {
      catalogue: [satisfiedEntry, pendingEntry],
      approvalRegistry: [satisfiedApproval, pendingApproval],
      ruleExecutions: [satisfiedExecution, pendingExecution],
      evidenceRecords: [recordFor(satisfiedExecution)]
    };

    const [result] = evaluateWealthPerPlanetDasha(periods, [], options);
    expect(result.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING');

    const [blocked] = evaluateWealthPerPlanetDasha(periods, [], {
      ...options,
      ruleExecutions: [executionFor(satisfiedEntry.ruleIds[0])]
    });
    expect(blocked.dimensions.GAINS.status).toBe('BLOCKED');
    expect(blocked.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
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
      sourceEvidenceId: 'WEALTH_TIMING_OCCURRENCE_1',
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
    expect(result[0].linkageAssessment.status).toBe('LINKED');
    expect(result[0].linkageAssessment.candidates).toEqual([{
      sourceRuleId: 'WEALTH_DASHA_TIMING_001',
      sourceEvidenceId: 'WEALTH_TIMING_OCCURRENCE_1',
      relevanceType: 'WEALTH_LORD',
      houses: [2],
      relevanceReason: 'Existing bounded linkage observation'
    }]);
    expect(result[0].dimensions.ACCUMULATION.linkageStatus).toBe('LINKED');
    expect(result[0].dimensions.ACCUMULATION.evidence).toEqual([legacy]);
    expect(result[0].dimensions.ACCUMULATION.activationEffect).toBeNull();
    expect(result[0].dimensions.GAINS.linkageStatus).toBe('NOT_ASSESSED');
    expect(Object.isFrozen(result[0].linkageAssessment.candidates)).toBe(true);
    expect(result[1].legacyTimingEvidence).toHaveLength(0);
    expect(Object.isFrozen(result[0].legacyTimingEvidence[0])).toBe(true);
    expect(Object.isFrozen(result[0].legacyTimingEvidence[0].timing)).toBe(true);
    expect(Object.isFrozen(result[0].legacyTimingEvidence[0].timing.houses)).toBe(true);
  });

  it('isolates linkage observations and source provenance across Wealth dimensions', () => {
    const dimensions = [
      { dimension: 'ACCUMULATION', house: 2 },
      { dimension: 'GAINS', house: 11 },
      { dimension: 'FORTUNE', house: 9 },
      { dimension: 'SPECULATION', house: 5 }
    ] as const;
    const evidence: readonly WealthDashaLegacyEvidence[] = dimensions.map(
      ({ dimension, house }): WealthDashaLegacyEvidence => ({
        sourceRuleId: 'WEALTH_DASHA_TIMING_001',
        sourceEvidenceId: `WEALTH_TIMING_${dimension}`,
        timing: {
          dashaLevel: 'MAHADASHA' as const,
          planet: Planet.JUPITER,
          relevanceReason: `${dimension} linkage candidate`,
          houses: [house],
          relevanceType: 'WEALTH_HOUSE_ASPECT'
        }
      })
    );
    const [result] = evaluateWealthPerPlanetDasha([periods[0]], evidence);

    expect(result.linkageAssessment.status).toBe('LINKED');
    expect(result.linkageAssessment.candidates.map(candidate => candidate.sourceEvidenceId)).toEqual([
      'WEALTH_TIMING_ACCUMULATION',
      'WEALTH_TIMING_GAINS',
      'WEALTH_TIMING_FORTUNE',
      'WEALTH_TIMING_SPECULATION'
    ]);
    for (const { dimension, house } of dimensions) {
      const dimensionAssessment = result.dimensions[dimension];
      expect(dimensionAssessment.linkageStatus).toBe('LINKED');
      expect(dimensionAssessment.evidence.map(item => item.sourceEvidenceId))
        .toEqual([`WEALTH_TIMING_${dimension}`]);
      expect(dimensionAssessment.evidence[0].timing.houses).toEqual([house]);
      for (const otherDimension of dimensions.map(item => item.dimension)) {
        if (otherDimension === dimension) continue;
        expect(result.dimensions[otherDimension].evidence)
          .not.toContainEqual(expect.objectContaining({ sourceEvidenceId: `WEALTH_TIMING_${dimension}` }));
      }
    }
    expect(Object.isFrozen(result.dimensions.ACCUMULATION.evidence)).toBe(true);
  });

  it('does not infer NOT_LINKED when no completeness signal or candidate exists', () => {
    const [result] = evaluateWealthPerPlanetDasha([periods[0]]);

    expect(result.linkageAssessment.status).toBe('NOT_ASSESSED');
    expect(result.linkageAssessment.diagnostics)
      .toContain('WEALTH_DASHA_LINKAGE_SOURCE_COMPLETENESS_UNAVAILABLE');
    expect(result.linkageAssessment.status).not.toBe('NOT_LINKED');
    for (const dimension of Object.values(result.dimensions)) {
      expect(dimension.linkageStatus).toBe('NOT_ASSESSED');
      expect(dimension.linkageStatus).not.toBe('NOT_LINKED');
    }
  });

  it.each([
    ['WEALTH_LORD', [2], 'ACCUMULATION'],
    ['WEALTH_HOUSE_OCCUPANT', [11], 'GAINS'],
    ['WEALTH_HOUSE_ASPECT', [9], 'FORTUNE'],
    ['WEALTH_LORD_ASPECT', [], undefined]
  ] as const)(
    'retains the %s candidate without inventing dimension attribution',
    (relevanceType, houses, dimension) => {
      const evidence: WealthDashaLegacyEvidence = {
        sourceRuleId: 'WEALTH_DASHA_TIMING_001',
        sourceEvidenceId: `SOURCE_${relevanceType}`,
        timing: {
          dashaLevel: 'MAHADASHA',
          planet: Planet.JUPITER,
          relevanceReason: 'Producer candidate',
          houses,
          relevanceType
        }
      };
      const [result] = evaluateWealthPerPlanetDasha([periods[0]], [evidence]);

      expect(result.linkageAssessment.status).toBe('LINKED');
      expect(result.linkageAssessment.candidates[0].relevanceType).toBe(relevanceType);
      for (const [dimensionKey, assessment] of Object.entries(result.dimensions)) {
        expect(assessment.linkageStatus).toBe(
          dimensionKey === dimension ? 'LINKED' : 'NOT_ASSESSED'
        );
      }
    }
  );

  it('allows overall LINKED while a dimension remains NOT_ASSESSED', () => {
    const lordAspectWithoutTargetHouse: WealthDashaLegacyEvidence = {
      sourceRuleId: 'WEALTH_DASHA_TIMING_001',
      sourceEvidenceId: 'SOURCE_LORD_ASPECT_NO_TARGET',
      timing: {
        dashaLevel: 'MAHADASHA',
        planet: Planet.JUPITER,
        relevanceReason: 'Lord-aspect candidate has no target-house attribution',
        houses: [],
        relevanceType: 'WEALTH_LORD_ASPECT'
      }
    };
    const [result] = evaluateWealthPerPlanetDasha(
      [periods[0]],
      [lordAspectWithoutTargetHouse]
    );

    expect(result.linkageAssessment.status).toBe('LINKED');
    expect(result.dimensions.ACCUMULATION.linkageStatus).toBe('NOT_ASSESSED');
    expect(result.dimensions.GAINS.linkageStatus).toBe('NOT_ASSESSED');
    expect(result.dimensions.FORTUNE.linkageStatus).toBe('NOT_ASSESSED');
    expect(result.dimensions.SPECULATION.linkageStatus).toBe('NOT_ASSESSED');
  });

  it('does not synthesize missing intervals', () => {
    const period: WealthDashaCanonicalPeriod = {
      periodId: CANONICAL_MD,
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    };
    const [result] = evaluateWealthPerPlanetDasha([period]);
    expect(result.period).toEqual(period);
    expect(result.period.periodId).toBe(CANONICAL_MD);
    expect(result.period.start).toBeUndefined();
    expect(result.period.end).toBeUndefined();
  });

  it('never accepts legacy resolver IDs as canonical evidence provenance', () => {
    const entry = approvedEntry();
    const approval = approvalFor(entry);
    const legacyPeriod: WealthDashaCanonicalPeriod = Object.freeze({
      periodId: LEGACY_RESOLVER_ID,
      level: 'MAHADASHA',
      planet: Planet.JUPITER
    });
    const legacyExecution = executionFor(entry.ruleIds[0], periods[0], {
      periodId: LEGACY_RESOLVER_ID
    });
    const legacyRecord = recordFor(legacyExecution, { periodId: LEGACY_RESOLVER_ID });

    const [result] = evaluateWealthPerPlanetDasha([legacyPeriod], [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [legacyExecution],
      evidenceRecords: [legacyRecord]
    });

    expect(result.dimensions.GAINS.status).toBe('BLOCKED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED');
    expect(result.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');

    // A canonical execution/record pair cannot be satisfied by a legacy-ID record.
    const canonicalExecution = executionFor(entry.ruleIds[0]);
    const [mixed] = evaluateWealthPerPlanetDasha(periods, [], {
      catalogue: [entry],
      approvalRegistry: [approval],
      ruleExecutions: [canonicalExecution],
      evidenceRecords: [recordFor(canonicalExecution, { periodId: LEGACY_RESOLVER_ID })]
    });
    expect(mixed.dimensions.GAINS.status).toBe('NOT_ASSESSED');
    expect(mixed.dimensions.GAINS.diagnostics)
      .toContain('WEALTH_DASHA_PERIOD_IDENTITY_MISSING');
  });
});
