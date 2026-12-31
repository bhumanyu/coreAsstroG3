import { buildWealthLifecycleAnalysis, WEALTH_LIFECYCLE_RULE_CATALOGUE, type WealthLifecycleCandidateWindow } from '../../../domain/wealth/wealthLifecycleTypes';
import { describe, it, expect } from 'vitest';
import { selectWealthViewModel } from '../wealthViewModel';
import { createProductAnalysis } from './testHelpers';
import { createUserReportedFinancialDatum, createUnavailableWealthFinancialDataSet } from '../../../domain/wealth/wealthFinancialData';
import { ENGLISH_USER_FACING_COPY } from '../../life-analysis/userFacingInterpretation';
function createUserReportedFinancialDataFixture() {
  const data = [...createUnavailableWealthFinancialDataSet().data];
  const provenance = { reportedBy: 'USER' as const, reportId: 'trade-report', reportedAt: '2026-11-04T05:30:00Z' };
  data[data.findIndex((item) => item.concept === 'TRADING_EXPOSURE')] = createUserReportedFinancialDatum({ id: 'trading-exposure', concept: 'TRADING_EXPOSURE', value: { gross: 1000 }, provenance });
  data[data.findIndex((item) => item.concept === 'TRADING_HISTORY')] = createUserReportedFinancialDatum({ id: 'trading-history', concept: 'TRADING_HISTORY', value: { trades: 2 }, provenance });
  return { schemaVersion: 'C01-v1' as const, status: 'AVAILABLE' as const, data };
}

import type { ProductDashaPeriod } from '../productAnalysisTypes';

describe('WealthViewModel pure projection selectors (P-UI-05)', () => {
  it('passes a non-default copy provider to the wealth assessment', () => {
    const copy = {
      ...ENGLISH_USER_FACING_COPY,
      outcomes: {
        ...ENGLISH_USER_FACING_COPY.outcomes,
        STRONG: 'Custom wealth outlook'
      }
    };
    const vm = selectWealthViewModel(createProductAnalysis(), copy);

    expect(vm.conclusion.statement).toContain('Custom wealth outlook');
  });

  it('projects the C04 release gate as BLOCKED instead of missing input', () => {
    const vm = selectWealthViewModel(createProductAnalysis());
    expect(vm.lifecycle.status).toBe('BLOCKED');
    expect(vm.lifecycle.candidateCount).toBe(0);
    expect(vm.lifecycle.statement).toMatch(/blocked/i);
    expect(vm.lifecycle.diagnostics.some(item => item.code === 'UNVALIDATED_EVENT_RULES')).toBe(true);
  });
  it('defaults real-world financial data to UNAVAILABLE when none is supplied', () => {
    const vm = selectWealthViewModel(createProductAnalysis());
    expect(vm.financialData.status).toBe('UNAVAILABLE');
    expect(vm.financialData.data).toHaveLength(12);
    expect(vm.financialData.data.every((datum) =>
      datum.sourceClassification === 'UNAVAILABLE' && datum.value === undefined
    )).toBe(true);
  });

  it('defaults all real-world financial concepts to UNAVAILABLE without reported data', () => {
    const vm = selectWealthViewModel(createProductAnalysis());
    expect(vm.financialData.status).toBe('UNAVAILABLE');
    expect(vm.financialData.data).toHaveLength(12);
    expect(vm.financialData.data.every((item) => item.sourceClassification === 'UNAVAILABLE' && item.value === undefined)).toBe(true);
  });
  it('1. promise vs conclusion vs confidence separation: preserves distinct fields on overall', () => {
    const analysis = createProductAnalysis({
      wealth: {
        ...createProductAnalysis().wealth,
        overall: {
          promise: 'MODERATE',
          status: 'STRONGLY_SUPPORTED',
          confidence: 'HIGH',
          headline: 'Accumulation Foundation',
          statement: 'Solid 2nd house foundation.'
        }
      }
    });
    const vm = selectWealthViewModel(analysis);

    expect(vm.overall.promise).toBe('MODERATE');
    expect(vm.overall.status).toBe('STRONGLY_SUPPORTED');
    expect(vm.overall.confidence).toBe('HIGH');
    expect(vm.overall.headline).toBe('Accumulation Foundation');
    expect(vm.overall.statement).toBe('Solid 2nd house foundation.');
  });

  it('2. four dimensions preserved: accumulation, gains, fortune, speculation with house labels', () => {
    const analysis = createProductAnalysis();
    const vm = selectWealthViewModel(analysis);

    expect(vm.dimensions.accumulation.id).toBe('ACCUMULATION');
    expect(vm.dimensions.accumulation.houseLabel).toBe('2nd House (Astrological accumulation indication)');
    expect(vm.dimensions.accumulation.status).toBe('STRONGLY_SUPPORTED');
    expect(vm.dimensions.accumulation.statement).toBe('2nd lord exalted.');

    expect(vm.dimensions.gains.id).toBe('GAINS');
    expect(vm.dimensions.gains.houseLabel).toBe('11th House (Astrological gains indication)');
    expect(vm.dimensions.gains.status).toBe('SUPPORTED');

    expect(vm.dimensions.fortune.id).toBe('FORTUNE');
    expect(vm.dimensions.fortune.houseLabel).toBe('9th House (Lakshmi Sthana & Prosperity)');
    expect(vm.dimensions.fortune.status).toBe('STRONGLY_SUPPORTED');

    expect(vm.dimensions.speculation.id).toBe('SPECULATION');
    expect(vm.dimensions.speculation.houseLabel).toBe('5th House (Astrological speculation indication)');
    expect(vm.dimensions.speculation.status).toBe('SUPPORTED');

    expect(vm.dimensions.items).toHaveLength(4);
    expect(vm.dimensions.items.map((i) => i.id)).toEqual([
      'ACCUMULATION',
      'GAINS',
      'FORTUNE',
      'SPECULATION'
    ]);
  });

  it('3. keeps D2 unavailable and preserves unavailable Dasha/transit values without coercion', () => {
    const defaultViewModel = selectWealthViewModel(createProductAnalysis());
    expect(defaultViewModel.d2.relationship).toBe('UNAVAILABLE');
    expect(defaultViewModel.d2.statement).toBe(
      'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.'
    );

    const defaultAnalysis = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        d2: {
          relationship: 'UNAVAILABLE',
          statement: 'D2 chart unavailable'
        },
        activation: {
          dasha: {
            status: 'UNAVAILABLE',
            periods: [],
            statement: 'Dasha timings unavailable'
          },
          transit: {
            status: 'UNAVAILABLE',
            effect: 'UNAVAILABLE',
            statement: 'Transit data unavailable'
          }
        }
      }
    });
    const vm = selectWealthViewModel(analysis);

    expect(vm.d2.relationship).toBe('UNAVAILABLE');
    expect(vm.d2.statement).toBe('D2 chart unavailable');
    expect(vm.dasha.status).toBe('UNAVAILABLE');
    expect(vm.transit.status).toBe('UNAVAILABLE');
    expect(vm.transit.effect).toBe('UNAVAILABLE');
  });

  it('projects the canonical D2 relationship without deriving or overriding availability', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...base.wealth,
        d2: { relationship: 'CONFLICTS', statement: 'Canonical D2 relationship from the product analysis.' }
      }
    });
    const vm = selectWealthViewModel(analysis);
    expect(vm.d2.relationship).toBe('CONFLICTS');
    expect(vm.d2.statement).toBe('Canonical D2 relationship from the product analysis.');
  });

  it('5. speculative risk independent from promise: level and description are separate from overall', () => {
    const defaultAnalysis = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        overall: {
          ...defaultAnalysis.wealth.overall,
          promise: 'STRONG',
          status: 'STRONGLY_SUPPORTED'
        },
        speculativePropensity: {
          source: 'ASTROLOGICAL_INDICATION',
          status: 'CHALLENGED',
          description: 'Chart-derived indication only.',
          evidenceIds: ['spec-1'],
          adviceAvailable: false
        }
      }
    });
    const vm = selectWealthViewModel(analysis);

    expect(vm.overall.promise).toBe('STRONG');
    expect(vm.speculativePropensity.status).toBe('CHALLENGED');
    expect(vm.speculativePropensity.source).toBe('ASTROLOGICAL_INDICATION');
    expect(vm.speculativePropensity.adviceAvailable).toBe(false);
    expect(vm.riskAndSuitability.actualExposure).toBe('UNAVAILABLE');
    expect(vm.riskAndSuitability.tradingHistory).toBe('UNAVAILABLE');
    expect(vm.riskAndSuitability.suitability).toBe('UNAVAILABLE');
  });

  it('6. preserves MD -> AD -> PD hierarchy: strictly orders periods regardless of input array order', () => {
    const defaultAnalysis = createProductAnalysis();
    const shuffledPeriods: ProductDashaPeriod[] = [
      {
        level: 'PD',
        planet: 'Mercury',
        role: 'REFINEMENT',
        direction: 'SUPPORT',
        effect: 'ACTIVATES',
        evidenceIds: ['ev_pd'],
        statement: 'PD period'
      },
      {
        level: 'MD',
        planet: 'Jupiter',
        role: 'PRIMARY',
        direction: 'SUPPORT',
        effect: 'ACTIVATES',
        evidenceIds: ['ev_md'],
        statement: 'MD period'
      },
      {
        level: 'AD',
        planet: 'Saturn',
        role: 'MODIFIER',
        direction: 'CHALLENGE',
        effect: 'CHALLENGES',
        evidenceIds: ['ev_ad'],
        statement: 'AD period'
      }
    ];

    const analysis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        activation: {
          ...defaultAnalysis.wealth.activation,
          dasha: {
            status: 'AVAILABLE',
            periods: shuffledPeriods,
            statement: 'Jupiter-Saturn-Mercury period'
          }
        }
      }
    });

    const vm = selectWealthViewModel(analysis);

    expect(vm.dasha.periods).toHaveLength(3);
    expect(vm.dasha.periods[0].level).toBe('MD');
    expect(vm.dasha.periods[0].planet).toBe('Jupiter');
    expect(vm.dasha.periods[1].level).toBe('AD');
    expect(vm.dasha.periods[1].planet).toBe('Saturn');
    expect(vm.dasha.periods[2].level).toBe('PD');
    expect(vm.dasha.periods[2].planet).toBe('Mercury');

    expect(vm.dasha.md?.planet).toBe('Jupiter');
    expect(vm.dasha.ad?.planet).toBe('Saturn');
    expect(vm.dasha.pd?.planet).toBe('Mercury');
    expect(vm.dasha.currentActivation).toBe('Jupiter-Saturn-Mercury period');
  });

  it('7. evidence role/direction independence: counts role and direction as independent dimensions', () => {
    const defaultAnalysis = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        evidence: [
          {
            id: 'ev_1',
            title: 'Primary Challenge Factor',
            statement: 'Primary factor that challenges accumulation',
            direction: 'CHALLENGE',
            role: 'PRIMARY',
            source: 'WEALTH_ENGINE',
            derivedFromIds: []
          },
          {
            id: 'ev_2',
            title: 'Supporting Secondary Factor',
            statement: 'Supporting factor with secondary role',
            direction: 'SUPPORT',
            role: 'SUPPORTING',
            source: 'WEALTH_ENGINE',
            derivedFromIds: []
          },
          {
            id: 'ev_3',
            title: 'Primary Support Factor',
            statement: 'Primary factor supporting wealth',
            direction: 'SUPPORT',
            role: 'PRIMARY',
            source: 'WEALTH_ENGINE',
            derivedFromIds: []
          }
        ]
      }
    });

    const vm = selectWealthViewModel(analysis);

    // Two items with role PRIMARY (ev_1, ev_3)
    expect(vm.conclusion.primaryEvidenceCount).toBe(2);
    expect(vm.conclusion.primaryDriverCount).toBe(2);
    // Two items with direction SUPPORT (ev_2, ev_3)
    expect(vm.conclusion.supportingEvidenceCount).toBe(2);
    expect(vm.conclusion.supportingFactorCount).toBe(2);
    // One item with direction CHALLENGE (ev_1 - which was also PRIMARY)
    expect(vm.conclusion.challengingEvidenceCount).toBe(1);
    expect(vm.conclusion.challengingFactorCount).toBe(1);
  });

  it('8. synthesis-availability guard: requires structured data and does not display diagnostic text', () => {
    const defaultAnalysis = createProductAnalysis();

    // Case A: synthesis exists
    const analysisWithSynthesis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        synthesis: {
          statement: 'This diagnostic statement must not be presented.'
        }
      }
    });
    const vmWith = selectWealthViewModel(analysisWithSynthesis);
    expect(vmWith.conclusion.integratedSynthesisAvailable).toBe(false);
    expect(vmWith.conclusion.headline).toBe('Stable Accumulation');
    expect(vmWith.conclusion.statement).toContain('Not assessed');
    expect(vmWith.conclusion.integratedSynthesisAvailable).toBe(false);

    // Case B: synthesis is undefined -> fall back to overall.*
    const analysisWithoutSynthesis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        synthesis: undefined,
        overall: {
          ...defaultAnalysis.wealth.overall,
          headline: 'Overall Wealth Headline',
          statement: 'Overall wealth statement fallback.'
        }
      }
    });
    const vmWithout = selectWealthViewModel(analysisWithoutSynthesis);
    expect(vmWithout.conclusion.integratedSynthesisAvailable).toBe(false);
    expect(vmWithout.conclusion.headline).toBe('Overall Wealth Headline');
    expect(vmWithout.conclusion.statement).toContain('Not assessed');
  });

  it('builds wealth assessment dimensions from structured synthesis statuses', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...base.wealth,
        synthesis: {
          overallStatus: 'MIXED',
          dimensionStatuses: {
            ACCUMULATION: 'STRONG',
            GAINS: 'CHALLENGED',
            FORTUNE: 'MIXED',
            SPECULATION: 'INSUFFICIENT_DATA'
          },
          confidence: 'MEDIUM',
          natalStrength: 'STRONG',
          dashaDirection: 'SUPPORT',
          timingStatus: 'INSUFFICIENT_DATA'
        }
      }
    });
    const vm = selectWealthViewModel(analysis);
    expect(vm.conclusion.statement).toContain('Mixed outlook');
    expect(vm.conclusion.statement).not.toContain('MIXED (');
    expect(vm.conclusion.statement).not.toContain('NOT_ACTIVE');
    expect(JSON.stringify(vm.conclusion)).not.toContain('NOT_ACTIVE');
    expect(vm.conclusion.integratedSynthesisAvailable).toBe(true);
    expect(vm.conclusion.assessment?.outcomeLabel).toBe('Mixed outlook');
    expect(vm.conclusion.assessment?.foundation.label).not.toBe('Not assessed');
    expect(vm.conclusion.assessment?.details.map(item => item.label)).toEqual([
      'Accumulation',
      'Gains',
      'Fortune',
      'Speculation'
    ]);
    for (const detail of vm.conclusion.assessment?.details ?? []) {
      expect(detail.explanation).not.toMatch(/MIXED \(/);
    }
  });

  it('9. accumulation != speculation regression test: accumulation and speculation are not conflated', () => {
    const defaultAnalysis = createProductAnalysis();
    const analysis = createProductAnalysis({
      wealth: {
        ...defaultAnalysis.wealth,
        dimensions: {
          ...defaultAnalysis.wealth.dimensions,
          accumulation: {
            status: 'STRONGLY_SUPPORTED',
            statement: 'Liquid capital highly secure.'
          },
          speculation: {
            status: 'CHALLENGED',
            statement: 'High speculative vulnerability in 5th house.'
          }
        }
      }
    });
    const vm = selectWealthViewModel(analysis);

    expect(vm.dimensions.accumulation.status).toBe('STRONGLY_SUPPORTED');
    expect(vm.dimensions.accumulation.statement).toBe('Liquid capital highly secure.');

    expect(vm.dimensions.speculation.status).toBe('CHALLENGED');
    expect(vm.dimensions.speculation.statement).toBe('High speculative vulnerability in 5th house.');

    expect(vm.dimensions.accumulation.status).not.toBe(vm.dimensions.speculation.status);
    expect(vm.dimensions.accumulation.statement).not.toBe(vm.dimensions.speculation.statement);
  });
});


describe('C03 separation guardrails', () => {
  it('keeps exposure, trading history, and suitability unavailable without explicit financial source data', () => {
    const vm = selectWealthViewModel(createProductAnalysis());
    expect(vm.riskAndSuitability).toMatchObject({ actualExposure: 'UNAVAILABLE', tradingHistory: 'UNAVAILABLE', suitability: 'UNAVAILABLE' });
  });
  it('removes prohibited trading language from persisted propensity descriptions', () => {
    const base = createProductAnalysis();
    const analysis = { ...base, wealth: { ...base.wealth, speculativePropensity: {
      source: 'ASTROLOGICAL_INDICATION' as const,
      status: 'STRONG' as const,
      description: 'Buy options with leverage for expected profit.',
      evidenceIds: [],
      adviceAvailable: false as const
    } } };
    const vm = selectWealthViewModel(analysis);
    expect(vm.speculativePropensity.description).toBeUndefined();
  });

  it('fails closed for unrecognized persisted propensity vocabulary', () => {
    const base = createProductAnalysis();
    const analysis = { ...base, wealth: { ...base.wealth, speculativePropensity: {
      source: 'ASTROLOGICAL_INDICATION' as const,
      status: 'BUY_NOW' as never,
      evidenceIds: [],
      adviceAvailable: false as const
    } } };
    const vm = selectWealthViewModel(analysis);
    expect(vm.speculativePropensity.status).toBe('INSUFFICIENT_DATA');
    expect(vm.speculativePropensity.label).toBe('Insufficient data');
  });

  it('does not derive exposure, history, or suitability from chart propensity', () => {
    const base = createProductAnalysis();
    const analysis = { ...base, wealth: { ...base.wealth, speculativePropensity: { source: 'ASTROLOGICAL_INDICATION' as const, status: 'VERY_STRONG' as const, evidenceIds: ['ast-1'], adviceAvailable: false as const } } };
    const vm = selectWealthViewModel(analysis);
    expect(vm.speculativePropensity.status).toBe('VERY_STRONG');
    expect(vm.riskAndSuitability.actualExposure).toBe('UNAVAILABLE');
    expect(vm.riskAndSuitability.tradingHistory).toBe('UNAVAILABLE');
    expect(vm.riskAndSuitability.suitability).toBe('UNAVAILABLE');
  });
});


it('derives actual exposure and trading history only from explicit C01 fact sources', () => {
  const base = createProductAnalysis();
  const financialData = createUserReportedFinancialDataFixture();
  const analysis = { ...base, wealth: { ...base.wealth, financialData } };
  const vm = selectWealthViewModel(analysis);
  expect(vm.riskAndSuitability.actualExposure).toBe('AVAILABLE');
  expect(vm.riskAndSuitability.tradingHistory).toBe('AVAILABLE');
  expect(vm.riskAndSuitability.suitability).toBe('UNAVAILABLE');
});

it('does not report actual trading exposure or history from astrology-only records', () => {
  const base = createProductAnalysis();
  const dataset = createUnavailableWealthFinancialDataSet();
  const invalid = {
    schemaVersion: 'C01-v1' as const,
    status: 'AVAILABLE' as const,
    data: dataset.data.map((datum) => datum.concept === 'TRADING_EXPOSURE'
      ? { id: 'astro-trading', concept: 'TRADING_EXPOSURE' as const, availability: 'AVAILABLE' as const, sourceClassification: 'ASTROLOGICAL_INDICATOR' as const, value: 'strong indication' }
      : datum)
  };
  const analysis = { ...base, wealth: { ...base.wealth, financialData: invalid } };
  const vm = selectWealthViewModel(analysis);
  expect(vm.riskAndSuitability.actualExposure).toBe('UNAVAILABLE');
  expect(vm.riskAndSuitability.tradingHistory).toBe('UNAVAILABLE');
  expect(vm.financialData.status).toBe('UNAVAILABLE');
});

describe('WB-08: C04 projection release gate', () => {
  it.each(['CANDIDATES_AVAILABLE', 'PARTIAL', 'INSUFFICIENT', 'BLOCKED', 'AVAILABLE'] as const)('rejects conflicting persisted candidates with status %s', status => {
    const base = createProductAnalysis();
    const blocked = buildWealthLifecycleAnalysis({ evidence: [] });
    expect(WEALTH_LIFECYCLE_RULE_CATALOGUE.every(rule => !rule.releaseEnabled)).toBe(true);
    const candidate: WealthLifecycleCandidateWindow = {
      candidateId: 'stale-candidate', eventType: 'GAINS', status: 'CANDIDATE',
      timing: { type: 'DASHA_PERIOD_WINDOW', level: 'MD', start: '2025-01-01', end: '2026-01-01', precision: 'EXACT_SOURCE_INTERVAL' },
      natalPromiseOccurrenceIds: [], activationOccurrenceIds: [], evidenceOccurrenceIds: [],
      semanticIdentityIds: [], rootIdentityKeys: [], ruleIds: [], conditions: [],
      counterEvidenceOccurrenceIds: [], financialFactReportIds: [], limitations: [],
      guarantee: 'NONE', numericProbabilityAvailable: false
    };
    const lifecycle = { ...blocked, status: status as typeof blocked.status, candidateWindows: [candidate], statement: 'Stale candidate is available.' };
    const vm = selectWealthViewModel({ ...base, wealth: { ...base.wealth, lifecycle } });
    expect(vm.lifecycle).toMatchObject({
      status: 'BLOCKED', candidates: [], candidateCount: 0,
      guarantee: 'NONE', actualFinancialEventsInferred: false, finalAuthority: 'CW-05'
    });
    expect(vm.lifecycle.statement).toBe(blocked.statement);
    expect(vm.lifecycle.diagnostics).toEqual(expect.arrayContaining(blocked.diagnostics.map(({ code, eventType, message }) => ({ code, eventType, message }))));
    expect(JSON.stringify(vm.lifecycle)).not.toContain(candidate.candidateId);
  });
  it('does not read candidate windows while the release catalogue is blocked', () => {
    const base = createProductAnalysis();
    const lifecycle = { ...buildWealthLifecycleAnalysis({ evidence: [] }),
      get candidateWindows(): readonly WealthLifecycleCandidateWindow[] { throw new Error('Blocked candidate windows must not be read'); }
    };
    expect(selectWealthViewModel({ ...base, wealth: { ...base.wealth, lifecycle } }).lifecycle.candidateCount).toBe(0);
  });
});

it('WB-T08 preserves independent overall and synthesis confidence', () => {
  const base = createProductAnalysis();
  const vm = selectWealthViewModel({ ...base, wealth: { ...base.wealth,
    overall: { ...base.wealth.overall, confidence: 'MEDIUM' },
    synthesis: { overallStatus: 'MIXED', confidence: 'LOW' }
  } });
  expect(vm.overall.confidence).toBe('MEDIUM');
  expect(vm.conclusion.confidence).toBe('MEDIUM');
  expect(vm.conclusion.assessment?.confidence.label).toBe(ENGLISH_USER_FACING_COPY.confidenceLabels.LOW);
  expect(vm.overall.promise).toBe(base.wealth.overall.promise);
});
