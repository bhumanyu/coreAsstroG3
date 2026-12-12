import { describe, expect, it } from 'vitest';
import { buildDashaPeriodId } from '../dasha/dashaPeriodIdentity';
import type { CanonicalDashaPeriodId } from '../dasha/dashaPeriodIdentity';
import {
  resolveDashaReportIdentityState,
  validateDashaReportPeriodIdentity
} from './dashaReportIdentity';
import type {
  DashaAntardashaInterpretation,
  DashaInterpretationReport,
  DashaMahadashaInterpretation,
  DashaPratyantardashaInterpretation
} from './dashaInterpretationTypes';
import { Planet, DashaSystem } from '../../types';

const MD_ID = buildDashaPeriodId('MAHADASHA', Planet.JUPITER, '2020-01-01T00:00:00.000Z', '2036-01-01T00:00:00.000Z');
const AD_ID = buildDashaPeriodId('ANTARDASHA', Planet.VENUS, '2020-01-01T00:00:00.000Z', '2022-01-01T00:00:00.000Z');
const PD_ID = buildDashaPeriodId('PRATYANTARDASHA', Planet.MERCURY, '2020-01-01T00:00:00.000Z', '2020-07-01T00:00:00.000Z');

function pdNode(periodId: string = PD_ID, parentPeriodId: string = AD_ID): DashaPratyantardashaInterpretation {
  return { periodId, parentPeriodId } as unknown as DashaPratyantardashaInterpretation;
}

function adNode(
  periodId: string = AD_ID,
  parentPeriodId: string = MD_ID,
  pratyantardashas: readonly DashaPratyantardashaInterpretation[] = [pdNode()]
): DashaAntardashaInterpretation {
  return { periodId, parentPeriodId, pratyantardashas } as unknown as DashaAntardashaInterpretation;
}

function mdNode(
  periodId: string = MD_ID,
  antardashas: readonly DashaAntardashaInterpretation[] = [adNode()]
): DashaMahadashaInterpretation {
  return { periodId, antardashas } as unknown as DashaMahadashaInterpretation;
}

function reportWith(overrides: Partial<DashaInterpretationReport> = {}): DashaInterpretationReport {
  return {
    system: DashaSystem.VIMSHOTTARI,
    mahadashas: [mdNode()],
    ...overrides
  } as unknown as DashaInterpretationReport;
}

describe('validateDashaReportPeriodIdentity', () => {
  it('reports CANONICAL for a complete consistent tree', () => {
    const validation = validateDashaReportPeriodIdentity(reportWith());
    expect(validation.state).toBe('CANONICAL');
    expect(validation.diagnostics).toEqual([]);
    expect(resolveDashaReportIdentityState(reportWith())).toBe('CANONICAL');
  });

  it('reports LEGACY when no node carries canonical identity', () => {
    const legacy = reportWith({
      mahadashas: [
        { antardashas: [{ pratyantardashas: [{}] }] } as unknown as DashaMahadashaInterpretation
      ]
    });
    const validation = validateDashaReportPeriodIdentity(legacy);
    expect(validation.state).toBe('LEGACY');
    expect(validation.diagnostics).toEqual([]);
  });

  it('reports INVALID when only some nodes carry identity', () => {
    const adWithoutId = {
      parentPeriodId: MD_ID,
      pratyantardashas: []
    } as unknown as DashaAntardashaInterpretation;
    const mixed = reportWith({
      mahadashas: [mdNode(MD_ID, [adWithoutId])]
    });
    expect(validateDashaReportPeriodIdentity(mixed).state).toBe('INVALID');
  });

  it('reports INVALID on unresolved parent chains and collisions', () => {
    const broken = reportWith({
      mahadashas: [mdNode(MD_ID, [adNode(AD_ID, 'DASHA:V1:MAHADASHA:OTHER:2020-01-01T00:00:00.000Z:2030-01-01T00:00:00.000Z')])]
    });
    const validation = validateDashaReportPeriodIdentity(broken);
    expect(validation.state).toBe('INVALID');
    expect(validation.diagnostics.some(d => d.code === 'DASHA_PARENT_ID_MISMATCH')).toBe(true);
  });

  it('reports INVALID for an unexpectedly incomplete hierarchy', () => {
    const incomplete = reportWith({
      mahadashas: [mdNode(MD_ID, [adNode(AD_ID, MD_ID, [])])]
    });
    const validation = validateDashaReportPeriodIdentity(incomplete);
    expect(validation.state).toBe('INVALID');
    expect(validation.diagnostics).toContainEqual({
      code: 'DASHA_HIERARCHY_INCOMPLETE',
      scope: 'MAHADASHA_TREE',
      missingLevel: 'PRATYANTARDASHA',
      occurrences: 1
    });
  });

  it('accepts an explicitly declared partial hierarchy', () => {
    const partial = reportWith({
      periodIdentityScope: 'PARTIAL',
      mahadashas: [mdNode(MD_ID, [adNode(AD_ID, MD_ID, [])])]
    });
    const validation = validateDashaReportPeriodIdentity(partial);
    expect(validation.state).toBe('CANONICAL');
    expect(validation.diagnostics).toEqual([]);
  });

  it('still rejects a declared partial report with broken identity', () => {
    const partial = reportWith({
      periodIdentityScope: 'PARTIAL',
      mahadashas: [mdNode(MD_ID, [adNode(AD_ID, 'not-a-parent')])]
    });
    expect(validateDashaReportPeriodIdentity(partial).state).toBe('INVALID');
  });

  it('validates the active-chain projection as its own scope', () => {
    const pd = pdNode();
    const ad = { ...adNode(), pratyantardashas: [pd] } as DashaAntardashaInterpretation;
    const md = { ...mdNode(), antardashas: [ad] } as DashaMahadashaInterpretation;
    const active = {
      mahadasha: md,
      antardasha: ad,
      pratyantardasha: pd
    } as unknown as NonNullable<DashaInterpretationReport['current']>;

    const report = reportWith({ current: active });
    expect(validateDashaReportPeriodIdentity(report).state).toBe('CANONICAL');

    // A malformed active chain (PD level absent) is INVALID even when the
    // tree scope is clean — unless the report declares a partial hierarchy.
    const malformedActive = {
      mahadasha: { periodId: MD_ID, antardashas: [] } as unknown as DashaMahadashaInterpretation,
      antardasha: adNode(AD_ID, MD_ID, []),
      pratyantardasha: undefined
    } as unknown as NonNullable<DashaInterpretationReport['current']>;
    const malformed = reportWith({ current: malformedActive });
    const malformedValidation = validateDashaReportPeriodIdentity(malformed);
    expect(malformedValidation.state).toBe('INVALID');
    expect(malformedValidation.diagnostics).toContainEqual({
      code: 'DASHA_HIERARCHY_INCOMPLETE',
      scope: 'ACTIVE_CURRENT',
      missingLevel: 'PRATYANTARDASHA',
      occurrences: 1
    });

    const declared = reportWith({
      periodIdentityScope: 'PARTIAL',
      current: malformedActive
    });
    expect(validateDashaReportPeriodIdentity(declared).state).toBe('CANONICAL');
  });

  it('honors producer-reported diagnostics verbatim', () => {
    const report = reportWith({
      periodIdDiagnostics: [{
        code: 'DASHA_ID_COLLISION',
        periodId: MD_ID as CanonicalDashaPeriodId,
        level: 'MAHADASHA',
        occurrences: 2
      }]
    });
    const validation = validateDashaReportPeriodIdentity(report);
    expect(validation.state).toBe('INVALID');
    expect(validation.diagnostics).toContainEqual(expect.objectContaining({
      code: 'DASHA_ID_COLLISION'
    }));
  });

  describe('reportCompleteness (independent of identity state)', () => {
    it('marks an absent report INCOMPLETE while identity state stays LEGACY', () => {
      for (const report of [null, undefined, {} as DashaInterpretationReport]) {
        const validation = validateDashaReportPeriodIdentity(report);
        expect(validation.state).toBe('LEGACY');
        expect(validation.reportCompleteness).toBe('INCOMPLETE');
      }
    });

    it('marks an empty mahadashas array INCOMPLETE', () => {
      const validation = validateDashaReportPeriodIdentity(reportWith({ mahadashas: [] }));
      expect(validation.state).toBe('LEGACY');
      expect(validation.reportCompleteness).toBe('INCOMPLETE');
    });

    it('marks a report whose hierarchy is absent INCOMPLETE', () => {
      const validation = validateDashaReportPeriodIdentity(
        { system: DashaSystem.VIMSHOTTARI } as unknown as DashaInterpretationReport
      );
      expect(validation.state).toBe('LEGACY');
      expect(validation.reportCompleteness).toBe('INCOMPLETE');
    });

    it('marks a complete legacy hierarchy without an active chain COMPLETE', () => {
      const legacy = reportWith({
        mahadashas: [
          { antardashas: [{ pratyantardashas: [{}] }] } as unknown as DashaMahadashaInterpretation
        ]
      });
      const validation = validateDashaReportPeriodIdentity(legacy);
      expect(validation.state).toBe('LEGACY');
      expect(validation.reportCompleteness).toBe('COMPLETE');
    });

    it('marks a canonical report COMPLETE', () => {
      const validation = validateDashaReportPeriodIdentity(reportWith());
      expect(validation.state).toBe('CANONICAL');
      expect(validation.reportCompleteness).toBe('COMPLETE');
    });

    it('marks a legacy report missing required levels INCOMPLETE', () => {
      const missingAntardasha = reportWith({
        mahadashas: [{ antardashas: [] } as unknown as DashaMahadashaInterpretation]
      });
      expect(validateDashaReportPeriodIdentity(missingAntardasha)).toMatchObject({
        state: 'LEGACY',
        reportCompleteness: 'INCOMPLETE'
      });

      const missingPratyantardasha = reportWith({
        mahadashas: [
          { antardashas: [{ pratyantardashas: [] }] } as unknown as DashaMahadashaInterpretation
        ]
      });
      expect(validateDashaReportPeriodIdentity(missingPratyantardasha)).toMatchObject({
        state: 'LEGACY',
        reportCompleteness: 'INCOMPLETE'
      });
    });

    it('marks a declared-partial report COMPLETE when its node set is present', () => {
      const partial = reportWith({
        periodIdentityScope: 'PARTIAL',
        mahadashas: [mdNode(MD_ID, [adNode(AD_ID, MD_ID, [])])]
      });
      const validation = validateDashaReportPeriodIdentity(partial);
      expect(validation.state).toBe('CANONICAL');
      expect(validation.reportCompleteness).toBe('COMPLETE');
    });

    it('marks a declared-partial report INCOMPLETE when a nested AD is a non-object', () => {
      const partial = reportWith({
        periodIdentityScope: 'PARTIAL',
        mahadashas: [
          {
            antardashas: [{ pratyantardashas: [{}] }, 'not-a-node']
          } as unknown as DashaMahadashaInterpretation
        ]
      });
      const validation = validateDashaReportPeriodIdentity(partial);
      expect(validation.reportCompleteness).toBe('INCOMPLETE');
    });

    it('marks a declared-partial report INCOMPLETE when a nested child array is not an array', () => {
      const partial = reportWith({
        periodIdentityScope: 'PARTIAL',
        mahadashas: [
          {
            antardashas: { pratyantardashas: [] }
          } as unknown as DashaMahadashaInterpretation
        ]
      });
      expect(validateDashaReportPeriodIdentity(partial).reportCompleteness).toBe('INCOMPLETE');
    });

    it('marks a declared-partial report INCOMPLETE when a PD entry is a non-object', () => {
      const partial = reportWith({
        periodIdentityScope: 'PARTIAL',
        mahadashas: [
          {
            antardashas: [{ pratyantardashas: [null] }]
          } as unknown as DashaMahadashaInterpretation
        ]
      });
      expect(validateDashaReportPeriodIdentity(partial).reportCompleteness).toBe('INCOMPLETE');
    });
  });
});
