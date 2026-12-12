import { describe, expect, it } from 'vitest';
import { Planet, DashaSystem } from '../../../types';
import { buildDashaPeriodId } from '../../dasha/dashaPeriodIdentity';
import type {
  DashaAntardashaInterpretation,
  DashaInterpretationReport,
  DashaMahadashaInterpretation,
  DashaPratyantardashaInterpretation
} from '../../dashaInterpretation/dashaInterpretationTypes';
import type { ThemeInterpretationContext } from '../themeInterpretationContext';
import {
  adaptWealthDashaCanonicalPeriods,
  evaluateWealthPerPlanetDashaFromContext,
  WEALTH_DASHA_INCOMPLETE_HIERARCHY,
  WEALTH_DASHA_PERIOD_IDENTITY_INVALID,
  WEALTH_DASHA_REPORT_INCOMPLETE
} from './wealthPerPlanetDashaAdapter';

const MD_START = '2020-01-01T00:00:00.000Z';
const MD_END = '2036-01-01T00:00:00.000Z';
const AD_START = '2020-01-01T00:00:00.000Z';
const AD_END = '2022-01-01T00:00:00.000Z';
const PD_START = '2020-01-01T00:00:00.000Z';
const PD_END = '2020-07-01T00:00:00.000Z';

const mdPeriodId = buildDashaPeriodId('MAHADASHA', Planet.JUPITER, MD_START, MD_END);
const adPeriodId = buildDashaPeriodId('ANTARDASHA', Planet.SATURN, AD_START, AD_END);
const pdPeriodId = buildDashaPeriodId('PRATYANTARDASHA', Planet.MERCURY, PD_START, PD_END);

const pdNode = (canonical: boolean): DashaPratyantardashaInterpretation =>
  ({
    planet: Planet.MERCURY,
    start: PD_START,
    end: PD_END,
    ...(canonical ? { periodId: pdPeriodId, parentPeriodId: adPeriodId } : {}),
    natal: {},
    evidence: [],
    confidence: 'HIGH'
  }) as unknown as DashaPratyantardashaInterpretation;

const adNode = (
  canonical: boolean,
  pratyantardashas: readonly unknown[] = [pdNode(canonical)]
): DashaAntardashaInterpretation =>
  ({
    planet: Planet.SATURN,
    start: AD_START,
    end: AD_END,
    ...(canonical ? { periodId: adPeriodId, parentPeriodId: mdPeriodId } : {}),
    natal: {},
    pratyantardashas,
    evidence: [],
    confidence: 'HIGH'
  }) as unknown as DashaAntardashaInterpretation;

const mdNode = (
  canonical: boolean,
  antardashas: readonly unknown[] = [adNode(canonical)]
): DashaMahadashaInterpretation =>
  ({
    planet: Planet.JUPITER,
    start: MD_START,
    end: MD_END,
    ...(canonical ? { periodId: mdPeriodId } : {}),
    natal: {},
    antardashas,
    evidence: [],
    confidence: 'HIGH'
  }) as unknown as DashaMahadashaInterpretation;

function policyReport(
  mahadashas?: readonly unknown[],
  options: { canonical?: boolean; partial?: boolean } = {}
): DashaInterpretationReport {
  const canonical = options.canonical ?? true;
  // The producer aliases the active nodes into both the tree and the
  // current-chain projection; mirror that so each consistency scope sees
  // each periodId exactly once.
  const pd = pdNode(canonical);
  const ad = adNode(canonical, [pd]);
  const md = mdNode(canonical, [ad]);
  return {
    system: DashaSystem.VIMSHOTTARI,
    birthAnchor: {
      nakshatra: 'Ashwini',
      nakshatraLord: Planet.KETU,
      nakshatraProgress: 0.5,
      remainingFraction: 0.5
    },
    ...(options.partial ? { periodIdentityScope: 'PARTIAL' as const } : {}),
    mahadashas: mahadashas ?? [md],
    current: {
      at: '2021-01-01T00:00:00.000Z',
      mahadasha: md,
      antardasha: ad,
      pratyantardasha: pd,
      evidence: [],
      confidence: 'HIGH'
    },
    confidence: 'HIGH'
  } as unknown as DashaInterpretationReport;
}

describe('adaptWealthDashaCanonicalPeriods selection policy', () => {
  it('CANONICAL + COMPLETE: emits canonical periods without diagnostics', () => {
    const result = adaptWealthDashaCanonicalPeriods(policyReport());
    expect(result.periods.map(period => period.level)).toEqual([
      'MAHADASHA',
      'ANTARDASHA',
      'PRATYANTARDASHA'
    ]);
    expect(result.diagnostics).toEqual([]);
  });

  it('LEGACY + COMPLETE: emits nothing and surfaces no failure diagnostic', () => {
    const result = adaptWealthDashaCanonicalPeriods(policyReport(undefined, { canonical: false }));
    expect(result.periods).toEqual([]);
    expect(result.diagnostics).toEqual([]);
  });

  it('INVALID report: emits nothing with the identity-invalid diagnostic', () => {
    const orphanAd = {
      ...adNode(true),
      parentPeriodId: buildDashaPeriodId('MAHADASHA', Planet.SATURN, MD_START, MD_END)
    };
    const report = policyReport([mdNode(true, [orphanAd])]);
    const result = adaptWealthDashaCanonicalPeriods(report);
    expect(result.periods).toEqual([]);
    expect(result.diagnostics).toEqual([WEALTH_DASHA_PERIOD_IDENTITY_INVALID]);
  });

  it('CANONICAL + INCOMPLETE: emits nothing with WEALTH_DASHA_REPORT_INCOMPLETE', () => {
    // A non-object PD entry keeps identity CANONICAL while completeness fails.
    const report = policyReport([mdNode(true, [adNode(true, [null])])]);
    const result = adaptWealthDashaCanonicalPeriods(report);
    expect(result.periods).toEqual([]);
    expect(result.diagnostics).toEqual([WEALTH_DASHA_REPORT_INCOMPLETE]);
  });

  it('LEGACY + INCOMPLETE: emits nothing with WEALTH_DASHA_REPORT_INCOMPLETE', () => {
    const report = policyReport([mdNode(false, [adNode(false, [])])], { canonical: false });
    const result = adaptWealthDashaCanonicalPeriods(report);
    expect(result.periods).toEqual([]);
    expect(result.diagnostics).toEqual([WEALTH_DASHA_REPORT_INCOMPLETE]);
  });

  it('INVALID identity with an incomplete hierarchy still reports the identity diagnostic', () => {
    const orphanAd = {
      ...adNode(true, []),
      parentPeriodId: buildDashaPeriodId('MAHADASHA', Planet.SATURN, MD_START, MD_END)
    };
    const report = policyReport([mdNode(true, [orphanAd])]);
    const result = adaptWealthDashaCanonicalPeriods(report);
    expect(result.periods).toEqual([]);
    expect(result.diagnostics).not.toContain(WEALTH_DASHA_REPORT_INCOMPLETE);
    expect(
      result.diagnostics.includes(WEALTH_DASHA_INCOMPLETE_HIERARCHY) ||
      result.diagnostics.includes(WEALTH_DASHA_PERIOD_IDENTITY_INVALID)
    ).toBe(true);
  });

  it('declared PARTIAL with consistent emitted nodes emits its declared subset', () => {
    const report = policyReport([mdNode(true, [adNode(true, [])])], { partial: true });
    const result = adaptWealthDashaCanonicalPeriods(report);
    expect(result.periods.map(period => period.level)).toEqual([
      'MAHADASHA',
      'ANTARDASHA',
      'PRATYANTARDASHA'
    ]);
    expect(result.diagnostics).toEqual(['WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED']);
  });
});

describe('evaluateWealthPerPlanetDashaFromContext gate', () => {
  const contextWith = (report: DashaInterpretationReport): ThemeInterpretationContext =>
    ({ dashaInterpretation: report }) as unknown as ThemeInterpretationContext;

  it('an INCOMPLETE report produces no assessments and fails closed', () => {
    const report = policyReport([mdNode(true, [adNode(true, [null])])]);
    const result = evaluateWealthPerPlanetDashaFromContext(contextWith(report));
    expect(result.assessments).toEqual([]);
    expect(result.diagnostics).toEqual([WEALTH_DASHA_REPORT_INCOMPLETE]);
  });

  it('an INVALID report produces no assessments', () => {
    const orphanAd = {
      ...adNode(true),
      parentPeriodId: buildDashaPeriodId('MAHADASHA', Planet.SATURN, MD_START, MD_END)
    };
    const report = policyReport([mdNode(true, [orphanAd])]);
    const result = evaluateWealthPerPlanetDashaFromContext(contextWith(report));
    expect(result.assessments).toEqual([]);
    expect(result.diagnostics).toEqual([WEALTH_DASHA_PERIOD_IDENTITY_INVALID]);
  });

  it('preserves the producer evidence-row ID through linkage assessment', () => {
    const result = evaluateWealthPerPlanetDashaFromContext(
      contextWith(policyReport()),
      [{
        evidenceId: 'WEALTH_TIMING_PRODUCER_ROW',
        dashaLevel: 'MAHADASHA',
        planet: Planet.JUPITER,
        relevanceReason: 'Observed wealth-lord linkage',
        houses: [2],
        relevanceType: 'WEALTH_LORD'
      }]
    );

    expect(result.assessments[0].linkageAssessment.candidates[0]).toEqual({
      sourceRuleId: 'WEALTH_DASHA_TIMING_001',
      sourceEvidenceId: 'WEALTH_TIMING_PRODUCER_ROW',
      relevanceType: 'WEALTH_LORD',
      houses: [2],
      relevanceReason: 'Observed wealth-lord linkage'
    });
    expect(result.assessments[0].dimensions.ACCUMULATION.evidence[0].sourceEvidenceId)
      .toBe('WEALTH_TIMING_PRODUCER_ROW');
  });
});
