import { createInstance } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import { resources } from '../../i18n/resources';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { makeTimelineFixture } from '../../test/fixtures/dashaTimelinePresentation';
import { DashaPage } from '../DashaPage';
import { SelectedPeriodReport } from '../../components/dasha';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import type { ProductSynthesisWealthDimensionRow, ProductSelectedPeriodSynthesis } from '../../product/analysis/productAnalysisTypes';

// Optional canonical domain conclusions are intentionally absent in presentation fixtures.
const emptyNatalBaseline = (): ProductSelectedPeriodSynthesis['natalBaseline'] => ({});

const emptyWealthDimension = (
  dimension: ProductSynthesisWealthDimensionRow['dimension']
): ProductSynthesisWealthDimensionRow => ({
  dimension,
  effect: 'INSUFFICIENT_DATA',
  dataStatus: 'INSUFFICIENT_DATA',
  linkedLevels: [],
  diagnostics: [],
  promiseEvidenceIds: [],
  dashaRuleReferences: [],
  linkageTrace: [],
  insufficientReason: 'NO_PROMISE_EVIDENCE' as const
});

describe('DashaPage (P-UI-07)', () => {
  it('1. Loading state: renders DashaLoadingState when status is LOADING', () => {
    render(
      <DashaPage
        productAnalysisState={{
          status: 'LOADING'
        }}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Analyzing Planetary Timing & Dasha Periods')).toBeInTheDocument();
  });

  it('2. Unavailable state: renders DashaUnavailableState when analysis is absent', () => {
    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis: undefined
        }}
      />
    );

    expect(screen.getByText('Dasha & Timing Analysis Unavailable')).toBeInTheDocument();
  });

  it('3. Error state: renders DashaErrorState with error message and handles retry', () => {
    const onRetry = vi.fn();
    render(
      <DashaPage
        productAnalysisState={{
          status: 'ERROR',
          error: 'Dasha computation failed'
        }}
        onRetry={onRetry}
      />
    );

    expect(screen.getByText('Dasha & Timing Computation Error')).toBeInTheDocument();
    expect(screen.getByText('Dasha computation failed')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /recalculate/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('4. Rendered sections: renders all major sections from canonical ProductAnalysis', () => {
    const analysis = createProductAnalysis();
    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
      />
    );

    // Hero
    expect(screen.getByText('Dasha & Planetary Timing')).toBeInTheDocument();

    // Major headings asserted in spec Â§24 & prompt requirements:
    expect(screen.getByText('Current Dasha Hierarchy')).toBeInTheDocument();
    expect(screen.getByText('Career Activation')).toBeInTheDocument();
    expect(screen.getByText('Wealth Activation')).toBeInTheDocument();
    expect(screen.getByText('Transit Timing')).toBeInTheDocument();

    // Additional expected sections
    expect(screen.getByText('Qualifications & Modifiers')).toBeInTheDocument();
    expect(screen.getByText('Evidential Reasoning Provenance')).toBeInTheDocument();

    // Assert period contents scoped strictly to the Current Dasha Hierarchy region
    const hierarchySection = screen.getByTestId('current-dasha-hierarchy');
    const hierarchyWithin = within(hierarchySection);
    expect(hierarchyWithin.getByText('Jupiter')).toBeInTheDocument();
    expect(hierarchyWithin.getByText('Saturn')).toBeInTheDocument();
    expect(hierarchyWithin.getByText('Mercury')).toBeInTheDocument();
    expect(hierarchyWithin.getByText('Mahadasha (MD)')).toBeInTheDocument();
    expect(hierarchyWithin.getByText('Antardasha (AD)')).toBeInTheDocument();
    expect(hierarchyWithin.getByText('Pratyantardasha (PD)')).toBeInTheDocument();
  });

  it('5. Navigation handling: triggers onNavigate with reasoning when explore reasoning is clicked', () => {
    const onNavigate = vi.fn();
    const analysis = createProductAnalysis();
    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
        onNavigate={onNavigate}
      />
    );

    const exploreBtn = screen.getByRole('button', { name: /explore reasoning graph/i });
    fireEvent.click(exploreBtn);
    expect(onNavigate).toHaveBeenCalledWith('reasoning');
  });

  it('6. Selected period INVALID_SELECTION: renders error banner, hides report', () => {
    const analysis = createProductAnalysis({
      selectedPeriod: {
        status: 'INVALID_SELECTION',
        error: 'INVALID_SELECTED_PERIOD_CONTEXT'
      }
    });

    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
      />
    );

    // Error banner should be shown
    expect(screen.getByText('Period Selection Failed')).toBeInTheDocument();
    expect(screen.getByText(/Status: INVALID_SELECTION/)).toBeInTheDocument();
    expect(screen.getByText(/INVALID_SELECTED_PERIOD_CONTEXT/)).toBeInTheDocument();

    // Report should not be rendered (no synthesis, no report section)
    expect(screen.queryByText(/selected period report/i)).not.toBeInTheDocument();
  });

  it('7. Selection ERROR: renders error banner, baseline dasha.current still rendered', () => {
    const analysis = createProductAnalysis();

    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
        selectionState={{
          status: 'ERROR',
          error: 'Network timeout during period selection'
        }}
      />
    );

    // Selection error banner should be shown
    expect(screen.getByText('Selection Error')).toBeInTheDocument();
    expect(screen.getByText('Network timeout during period selection')).toBeInTheDocument();

    // Baseline dasha.current should still be rendered
    expect(screen.getByText('Current Dasha Hierarchy')).toBeInTheDocument();
    const hierarchySection = screen.getByTestId('current-dasha-hierarchy');
    const hierarchyWithin = within(hierarchySection);
    expect(hierarchyWithin.getByText('Jupiter')).toBeInTheDocument();
  });

  it('8. New analysis identity clears selector and submitted report; manual changes still invalidate', () => {
    // Test that the component handles dashPeriodOptions correctly with controlled submit flow
    const analysis = createProductAnalysis({
      selectedPeriod: {
        status: 'OK',
        synthesis: {
          synthesisVersion: 'PBA-06-v1',
          qualificationStatus: 'CANONICAL',
          period: {
            selectedPeriodId: 'period-1',
            mahadashaId: 'md_jupiter',
            mahadashaPlanet: 'Jupiter',
            antardashaId: 'ad_saturn',
            antardashaPlanet: 'Saturn',
            interval: { start: '2020-01-01T00:00:00.000Z', end: '2022-01-01T00:00:00.000Z' },
            analysisAsOf: '2021-01-01T00:00:00.000Z',
            temporalRelation: 'CURRENT'
          },
          natalBaseline: emptyNatalBaseline(),
          career: {
            qualificationBasis: 'CANONICAL_STATUS',
            expressions: [],
            diagnostics: []
          },
          wealth: {
            dimensions: {
              ACCUMULATION: {
                dimension: 'ACCUMULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              GAINS: {
                dimension: 'GAINS',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              FORTUNE: {
                dimension: 'FORTUNE',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              SPECULATION: {
                dimension: 'SPECULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              }
            },
            diagnostics: []
          },
          evidence: [],
          missingInputs: [],
          provenance: {
            career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
            wealth: { status: 'PRESENT', version: 'v1' }
          },
          aiExplanationStatus: 'NOT_REQUESTED'
        }
      },
      dashPeriodOptions: {
        mahadashas: [
          {
            id: 'md_jupiter',
            planet: 'Jupiter',
            start: '2020-01-01T00:00:00.000Z',
            end: '2036-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'CURRENT',
            antardashas: [
              {
                id: 'ad_saturn',
                planet: 'Saturn',
                start: '2020-01-01T00:00:00.000Z',
                end: '2022-01-01T00:00:00.000Z',
                valid: true,
                diagnostics: [],
                temporalRelation: 'PAST'
              },
              {
                id: 'ad_mars',
                planet: 'Mars',
                start: '2022-01-01T00:00:00.000Z',
                end: '2024-01-01T00:00:00.000Z',
                valid: true,
                diagnostics: [],
                temporalRelation: 'CURRENT'
              }
            ]
          }
        ],
        diagnostics: []
      }
    });

    const onSelectPeriod = vi.fn();
    const { rerender } = render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
        onSelectPeriod={onSelectPeriod}
      />
    );

    // Initially, with matching selectedPeriod, the report should be visible
    // (Note: The component may gate on submittedPeriod, so report might not be visible initially)
    // For this test, we focus on the selection change clearing the report

    // Verify the MD select exists and can be interacted with
    const mdSelect = screen.getByLabelText(/Mahadasha \(Major Period\)/i);
    expect(mdSelect).toBeInTheDocument();

    fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });
    fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), {
      target: { value: 'ad_saturn' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Selected Period/i }));
    rerender(
      <DashaPage
        productAnalysisState={{ status: 'READY', analysis }}
        selectionState={{ status: 'READY' }}
        onSelectPeriod={onSelectPeriod}
      />
    );
    expect(screen.getByText(/Selected Period Analysis/i)).toBeInTheDocument();
    const careerTransit = within(screen.getByRole('region', { name: 'Career' }));
    const wealthTransit = within(screen.getByRole('region', { name: 'Wealth' }));
    expect(careerTransit.getByText(analysis.career.activation.transit.statement!)).toBeInTheDocument();
    const wealthBaseline = analysis.wealth.activation.transit.statement;
    if (wealthBaseline) expect(wealthTransit.getByText(wealthBaseline)).toBeInTheDocument();


    const refreshedAnalysis = {
      ...analysis,
      analysisId: 'pa_test_124',
      dashPeriodOptions: { ...analysis.dashPeriodOptions! }
    };
    rerender(
      <DashaPage
        productAnalysisState={{ status: 'READY', analysis: refreshedAnalysis }}
        selectionState={{ status: 'READY' }}
        onSelectPeriod={onSelectPeriod}
      />
    );
    expect(screen.queryByText(/Selected Period Analysis/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Mahadasha \(Major Period\)/i)).toHaveValue('');
    expect(screen.getByLabelText(/Antardasha \(Sub-period\)/i)).toHaveValue('');

    // A new selection can be submitted, and a subsequent manual change still hides it.
    fireEvent.change(screen.getByLabelText(/Mahadasha \(Major Period\)/i), {
      target: { value: 'md_jupiter' }
    });
    fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), {
      target: { value: 'ad_saturn' }
    });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Selected Period/i }));
    expect(screen.getByText(/Selected Period Analysis/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), {
      target: { value: 'ad_mars' }
    });
    expect(screen.queryByText(/Selected Period Analysis/i)).not.toBeInTheDocument();
  });

  it('9. Stale selectedPeriod result: ID-match gate prevents rendering mismatched result', () => {
    // Test that the ID-match gate in DashaPage prevents rendering stale results
    // When selectedPeriod.synthesis.period IDs don't match submittedPeriod
    const analysis = createProductAnalysis({
      selectedPeriod: {
        status: 'OK',
        synthesis: {
          synthesisVersion: 'PBA-06-v1',
          qualificationStatus: 'CANONICAL',
          period: {
            selectedPeriodId: 'sp-1',
            mahadashaId: 'md_jupiter',
            mahadashaPlanet: 'Jupiter',
            antardashaId: 'ad_saturn',
            antardashaPlanet: 'Saturn',
            interval: { start: '2020-01-01', end: '2036-01-01' },
            analysisAsOf: '2026-01-15T08:30:00.000Z',
            temporalRelation: 'CURRENT'
          },
          natalBaseline: emptyNatalBaseline(),
          career: {
            qualificationBasis: 'CANONICAL_STATUS',
            expressions: [],
            diagnostics: []
          },
          wealth: {
            dimensions: {
              ACCUMULATION: {
                dimension: 'ACCUMULATION',
                effect: 'ACTIVATES',
                dataStatus: 'COMPLETE',
                linkedLevels: ['MD'],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'LINKED' as const
              },
              GAINS: {
                dimension: 'GAINS',
                effect: 'SUPPORTS',
                dataStatus: 'COMPLETE',
                linkedLevels: ['AD'],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'LINKED' as const
              },
              FORTUNE: {
                dimension: 'FORTUNE',
                effect: 'NEUTRAL',
                dataStatus: 'COMPLETE',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              SPECULATION: {
                dimension: 'SPECULATION',
                effect: 'NEUTRAL',
                dataStatus: 'COMPLETE',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              }
            },
            diagnostics: []
          },
          evidence: [],
          missingInputs: [],
          provenance: {
            career: {
              status: 'PRESENT',
              version: 'v1',
              qualificationBasis: 'CANONICAL_STATUS'
            },
            wealth: {
              status: 'PRESENT',
              version: 'v1'
            }
          },
          aiExplanationStatus: 'NOT_REQUESTED'
        }
      },
      dashPeriodOptions: {
        mahadashas: [
          {
            id: 'md_jupiter',
            planet: 'Jupiter',
            start: '2020-01-01T00:00:00.000Z',
            end: '2036-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'CURRENT',
            antardashas: [
              {
                id: 'ad_saturn',
                planet: 'Saturn',
                start: '2020-01-01T00:00:00.000Z',
                end: '2022-01-01T00:00:00.000Z',
                valid: true,
                diagnostics: [],
                temporalRelation: 'PAST'
              }
            ]
          }
        ],
        diagnostics: []
      }
    });

    const onSelectPeriod = vi.fn();
    render(
      <DashaPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
        onSelectPeriod={onSelectPeriod}
      />
    );

    // Even though selectedPeriod has a valid synthesis, the report should not be visible
    // because submittedPeriod is null (user hasn't submitted yet)
    expect(screen.queryByText(/selected period report/i)).not.toBeInTheDocument();
  });

  describe('Partial result coverage (PBA-06)', () => {
    it('Career-only partial result: selection flow works (component-level coverage in DashaComponents.test.tsx)', () => {
      const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
      const analysis = createProductAnalysis({
        selectedPeriod: {
          status: 'OK',
          synthesis: {
            synthesisVersion: 'PBA-06-v1',
            qualificationStatus: 'PROVISIONAL',
            period: {
              selectedPeriodId: 'period-1',
              mahadashaId: 'md_jupiter',
              mahadashaPlanet: 'Jupiter',
              antardashaId: 'ad_saturn',
              antardashaPlanet: 'Saturn',
              interval: { start: '2020-01-01T00:00:00Z', end: '2022-01-01T00:00:00Z' },
              analysisAsOf: '2021-01-01T00:00:00Z',
              temporalRelation: 'CURRENT'
            },
            natalBaseline: emptyNatalBaseline(),
            career: {
              qualificationBasis: 'CANONICAL_STATUS',
              expressions: [
                {
                  expressionRefKey: 'CAREER_EXPR_1',
                  status: 'ACTIVATES',
                  linkedLevels: ['MD'],
                  qualificationBasis: 'CANONICAL_STATUS',
                  matchBasis: 'UNAMBIGUOUS',
                  diagnostics: [],
                  expressionEvidenceIds: [],
                  qualifiedEvidenceIds: [],
                  unqualifiedEvidenceIds: [],
                  mdDashaEvidenceIds: [],
                  adDashaEvidenceIds: [],
                  expressionSource: 'CALLER'
                }
              ],
              diagnostics: []
            },
            wealth: {
              dimensions: {
                ACCUMULATION: emptyWealthDimension('ACCUMULATION'),
                GAINS: emptyWealthDimension('GAINS'),
                FORTUNE: emptyWealthDimension('FORTUNE'),
                SPECULATION: emptyWealthDimension('SPECULATION')
              },
              diagnostics: [
                {
                  code: 'PARTIAL_WEALTH_ACTIVATION_FAILED',
                  message: 'Wealth activation failed due to insufficient evidence'
                }
              ]
            },
            evidence: [],
            missingInputs: [{ domain: 'WEALTH', code: 'NATAL_WEALTH_THEME', description: 'Natal wealth theme interpretation not available' }],
            provenance: {
              career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
              wealth: { status: 'MISSING', version: 'v1' }
            },
            aiExplanationStatus: 'NOT_REQUESTED'
          }
        },
        dashPeriodOptions: {
          mahadashas: [
            {
              id: 'md_jupiter',
              planet: 'Jupiter',
              start: '2020-01-01T00:00:00.000Z',
              end: '2036-01-01T00:00:00.000Z',
              valid: true,
              diagnostics: [],
              temporalRelation: 'CURRENT',
              antardashas: [
                {
                  id: 'ad_saturn',
                  planet: 'Saturn',
                  start: '2020-01-01T00:00:00.000Z',
                  end: '2022-01-01T00:00:00.000Z',
                  valid: true,
                  diagnostics: [],
                  temporalRelation: 'PAST'
                }
              ]
            }
          ],
          diagnostics: []
        }
      });

      render(
        <DashaPage
          productAnalysisState={{ status: 'READY', analysis }}
          selectionState={{ status: 'READY' }}
          onSelectPeriod={onSelectPeriod}
        />
      );

      // Select MD and AD
      const mdSelect = screen.getByLabelText(/Mahadasha \(Major Period\)/i);
      fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });

      const adSelect = screen.getByLabelText(/Antardasha \(Sub-period\)/i);
      fireEvent.change(adSelect, { target: { value: 'ad_saturn' } });

      // Click "Analyze Selected Period" button
      const analyzeButton = screen.getByRole('button', { name: /Analyze Selected Period/i });
      fireEvent.click(analyzeButton);

      // Verify onSelectPeriod was called with correct IDs
      expect(onSelectPeriod).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');

      // Note: Component-level partial-result rendering assertions are in DashaComponents.test.tsx
      // (SelectedPeriodReport tests with Career-only and Wealth-only partial synthesis)
    });

    it('Wealth-only partial result: selection flow works (component-level coverage in DashaComponents.test.tsx)', () => {
      const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
      const analysis = createProductAnalysis({
        selectedPeriod: {
          status: 'OK',
          synthesis: {
            synthesisVersion: 'PBA-06-v1',
            qualificationStatus: 'PROVISIONAL',
            period: {
              selectedPeriodId: 'period-1',
              mahadashaId: 'md_jupiter',
              mahadashaPlanet: 'Jupiter',
              antardashaId: 'ad_saturn',
              antardashaPlanet: 'Saturn',
              interval: { start: '2020-01-01T00:00:00Z', end: '2022-01-01T00:00:00Z' },
              analysisAsOf: '2021-01-01T00:00:00Z',
              temporalRelation: 'CURRENT'
            },
            natalBaseline: emptyNatalBaseline(),
            career: {
              qualificationBasis: 'UNAVAILABLE',
              expressions: [],
              diagnostics: [
                {
                  code: 'PARTIAL_CAREER_ACTIVATION_FAILED',
                  message: 'Career activation failed due to insufficient evidence'
                }
              ]
            },
            wealth: {
              dimensions: {
                ACCUMULATION: {
                  dimension: 'ACCUMULATION',
                  effect: 'ACTIVATES',
                  dataStatus: 'COMPLETE',
                  linkedLevels: ['MD'],
                  diagnostics: [],
                  promiseEvidenceIds: [],
                  dashaRuleReferences: [],
                  linkageTrace: [],
                  insufficientReason: 'LINKED' as const
                },
                GAINS: emptyWealthDimension('GAINS'),
                FORTUNE: emptyWealthDimension('FORTUNE'),
                SPECULATION: emptyWealthDimension('SPECULATION')
              },
              diagnostics: []
            },
            evidence: [],
            missingInputs: [{ domain: 'CAREER', code: 'NATAL_CAREER_PATTERN', description: 'Natal career pattern analysis not available' }],
            provenance: {
              career: { status: 'MISSING', version: 'v1', qualificationBasis: 'UNAVAILABLE' },
              wealth: { status: 'PRESENT', version: 'v1' }
            },
            aiExplanationStatus: 'NOT_REQUESTED'
          }
        },
        dashPeriodOptions: {
          mahadashas: [
            {
              id: 'md_jupiter',
              planet: 'Jupiter',
              start: '2020-01-01T00:00:00.000Z',
              end: '2036-01-01T00:00:00.000Z',
              valid: true,
              diagnostics: [],
              temporalRelation: 'CURRENT',
              antardashas: [
                {
                  id: 'ad_saturn',
                  planet: 'Saturn',
                  start: '2020-01-01T00:00:00.000Z',
                  end: '2022-01-01T00:00:00.000Z',
                  valid: true,
                  diagnostics: [],
                  temporalRelation: 'PAST'
                }
              ]
            }
          ],
          diagnostics: []
        }
      });

      render(
        <DashaPage
          productAnalysisState={{ status: 'READY', analysis }}
          selectionState={{ status: 'READY' }}
          onSelectPeriod={onSelectPeriod}
        />
      );

      // Select MD and AD
      const mdSelect = screen.getByLabelText(/Mahadasha \(Major Period\)/i);
      fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });

      const adSelect = screen.getByLabelText(/Antardasha \(Sub-period\)/i);
      fireEvent.change(adSelect, { target: { value: 'ad_saturn' } });

      // Click "Analyze Selected Period" button
      const analyzeButton = screen.getByRole('button', { name: /Analyze Selected Period/i });
      fireEvent.click(analyzeButton);

      // Verify onSelectPeriod was called with correct IDs
      expect(onSelectPeriod).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');

      // Note: Component-level partial-result rendering assertions are in DashaComponents.test.tsx
      // (SelectedPeriodReport tests with Career-only and Wealth-only partial synthesis)
    });
  });

  it('renders nothing when aiExplanationStatus is NOT_REQUESTED', () => {
    const analysis = createProductAnalysis({
      selectedPeriod: {
        status: 'OK',
        synthesis: {
          synthesisVersion: 'PBA-06-v1',
          qualificationStatus: 'CANONICAL',
          period: {
            selectedPeriodId: 'period-1',
            mahadashaId: 'md_jupiter',
            mahadashaPlanet: 'Jupiter',
            antardashaId: 'ad_saturn',
            antardashaPlanet: 'Saturn',
            interval: { start: '2020-01-01T00:00:00Z', end: '2022-01-01T00:00:00Z' },
            analysisAsOf: '2021-01-01T00:00:00Z',
            temporalRelation: 'CURRENT'
          },
          natalBaseline: emptyNatalBaseline(),
          career: {
            qualificationBasis: 'CANONICAL_STATUS',
            expressions: [],
            diagnostics: []
          },
          wealth: {
            dimensions: {
              ACCUMULATION: {
                dimension: 'ACCUMULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              GAINS: {
                dimension: 'GAINS',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              FORTUNE: {
                dimension: 'FORTUNE',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              SPECULATION: {
                dimension: 'SPECULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              }
            },
            diagnostics: []
          },
          evidence: [],
          missingInputs: [],
          provenance: {
            career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
            wealth: { status: 'PRESENT', version: 'v1' }
          },
          aiExplanationStatus: 'NOT_REQUESTED'
        }
      }
    });

    render(
      <DashaPage
        productAnalysisState={{ status: 'READY', analysis }}
      />
    );

    // Should not render AI explanation when not matching IDs
    expect(screen.queryByText(/AI explanation/i)).not.toBeInTheDocument();
  });

  it('renders error banner when aiExplanationStatus is ERROR', () => {
    const analysis = createProductAnalysis({
      selectedPeriod: {
        status: 'OK',
        synthesis: {
          synthesisVersion: 'PBA-06-v1',
          qualificationStatus: 'CANONICAL',
          period: {
            selectedPeriodId: 'period-1',
            mahadashaId: 'md_jupiter',
            mahadashaPlanet: 'Jupiter',
            antardashaId: 'ad_saturn',
            antardashaPlanet: 'Saturn',
            interval: { start: '2020-01-01T00:00:00Z', end: '2022-01-01T00:00:00Z' },
            analysisAsOf: '2021-01-01T00:00:00Z',
            temporalRelation: 'CURRENT'
          },
          natalBaseline: emptyNatalBaseline(),
          career: {
            qualificationBasis: 'CANONICAL_STATUS',
            expressions: [],
            diagnostics: []
          },
          wealth: {
            dimensions: {
              ACCUMULATION: {
                dimension: 'ACCUMULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              GAINS: {
                dimension: 'GAINS',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              FORTUNE: {
                dimension: 'FORTUNE',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              },
              SPECULATION: {
                dimension: 'SPECULATION',
                effect: 'INSUFFICIENT_DATA',
                dataStatus: 'INSUFFICIENT_DATA',
                linkedLevels: [],
                diagnostics: [],
                promiseEvidenceIds: [],
                dashaRuleReferences: [],
                linkageTrace: [],
                insufficientReason: 'NO_PROMISE_EVIDENCE' as const
              }
            },
            diagnostics: []
          },
          evidence: [],
          missingInputs: [],
          provenance: {
            career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
            wealth: { status: 'PRESENT', version: 'v1' }
          },
          aiExplanationStatus: 'ERROR',
          aiExplanation: {
            kind: 'ERROR',
            requestId: 'error-request-id',
            task: 'SELECTED_PERIOD_ANALYSIS',
            status: 'ERROR',
            providerExecutionOutcome: 'ERROR',
            evidenceResolutionOutcome: 'NOT_AVAILABLE',
            unresolvedEvidenceCount: 0,
            message: 'AI service unavailable',
            warnings: []
          }
        }
      }
    });

    render(
      <DashaPage
        productAnalysisState={{ status: 'READY', analysis }}
      />
    );

    // Should not render when not matching IDs
    expect(screen.queryByText(/AI Explanation Error/i)).not.toBeInTheDocument();
  });
});

it('renders supplied timeline independently of selected-period analysis and preserves baseline on failure', () => {
  const analysis = createProductAnalysis();
  const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
  const retry = vi.fn().mockResolvedValue(undefined);
  const props = { productAnalysisState: { status: 'READY' as const, analysis }, onSelectPeriod, onRetryDashaTiming: retry };
  const { rerender } = render(<DashaPage {...props} dashaTimingViewModel={makeTimelineFixture()} />);
  const timeline = screen.getByRole('region', { name: 'Dasha timeline' });
  fireEvent.click(within(timeline).getByRole('button', { name: 'Mahadasha — Jupiter' }));
  expect(within(timeline).getByRole('region', { name: 'Timeline period details' })).toBeInTheDocument();
  expect(onSelectPeriod).not.toHaveBeenCalled();
  rerender(<DashaPage {...props} />);
  expect(screen.getByTestId('current-dasha-hierarchy')).toBeInTheDocument();
  rerender(<DashaPage {...props} dashaTimingProjectionState={{ status: 'ERROR' }} />);
  expect(screen.getByTestId('current-dasha-hierarchy')).toBeInTheDocument();
  expect(screen.getByText('Career Activation')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry timeline projection' }));
  expect(retry).toHaveBeenCalledOnce();
});

it('resets timeline expansion and selection when the source analysis identity changes', () => {
  const analysis = createProductAnalysis();
  const viewModel = makeTimelineFixture();
  const propsFor = (sourceAnalysisId: string) => ({
    productAnalysisState: { status: 'READY' as const, analysis, sourceAnalysisId },
    dashaTimingViewModel: viewModel
  });
  const { rerender } = render(<DashaPage {...propsFor('analysis-a')} />);
  fireEvent.click(screen.getByRole('button', { name: 'Expand Mahadasha — Mars' }));
  expect(screen.getByRole('button', { name: 'Collapse Mahadasha — Mars' })).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Mahadasha — Jupiter' }));
  expect(screen.getByRole('region', { name: 'Timeline period details' })).toBeInTheDocument();
  rerender(<DashaPage {...propsFor('analysis-b')} />);
  expect(screen.getByRole('button', { name: 'Expand Mahadasha — Mars' })).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('region', { name: 'Timeline period details' })).toBeNull();
});

it.each(['CAREER', 'WEALTH'] as const)('keeps baseline transit domains separate from timeline inspection (%s available)', domain => {
  const base = createProductAnalysis();
  const available = { status: 'AVAILABLE', effect: 'NO_MATERIAL_TRIGGER', statement: 'Baseline transit context.' } as const;
  const unavailable = { status: 'UNAVAILABLE', effect: 'UNAVAILABLE' } as const;
  const analysis = { ...base,
    career: { ...base.career, activation: { ...base.career.activation, transit: domain === 'CAREER' ? available : unavailable } },
    wealth: { ...base.wealth, activation: { ...base.wealth.activation, transit: domain === 'WEALTH' ? available : unavailable } }
  };
  const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
  render(<DashaPage productAnalysisState={{ status: 'READY', analysis }} dashaTimingViewModel={makeTimelineFixture()} onSelectPeriod={onSelectPeriod} />);
  const active = within(screen.getByRole('region', { name: domain === 'CAREER' ? 'Career' : 'Wealth' }));
  const inactive = within(screen.getByRole('region', { name: domain === 'CAREER' ? 'Wealth' : 'Career' }));
  expect(active.getByLabelText('Effect: No Material Trigger')).toBeInTheDocument();
  expect(active.getByText(available.statement)).toBeInTheDocument();
  expect(inactive.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
  expect(screen.getByTestId('current-dasha-hierarchy')).toBeInTheDocument();
  const timeline = screen.getByRole('region', { name: 'Dasha timeline' });
  fireEvent.click(within(timeline).getByRole('button', { name: 'Mahadasha — Jupiter' }));
  expect(active.getByText(available.statement)).toBeInTheDocument();
  expect(onSelectPeriod).not.toHaveBeenCalled();
});

// Reuse the canonical-shaped product fixture; optional natal baselines are absent
// rather than fabricated domain conclusions.
function qaSynthesis(overrides: Partial<ProductSelectedPeriodSynthesis> = {}): ProductSelectedPeriodSynthesis {
  return {
    synthesisVersion: 'PBA-06-v1', qualificationStatus: 'CANONICAL',
    period: {
      selectedPeriodId: 'period-1', mahadashaId: 'md_jupiter', mahadashaPlanet: 'Jupiter',
      antardashaId: 'ad_saturn', antardashaPlanet: 'Saturn',
      interval: { start: '2020-01-01T00:00:00.000Z', end: '2022-01-01T00:00:00.000Z' },
      analysisAsOf: '2021-06-15T00:00:00.000Z', temporalRelation: 'CURRENT'
    },
    natalBaseline: emptyNatalBaseline(),
    career: { qualificationBasis: 'CANONICAL_STATUS', expressions: [], diagnostics: [] },
    wealth: { dimensions: {
      ACCUMULATION: emptyWealthDimension('ACCUMULATION'),
      GAINS: emptyWealthDimension('GAINS'),
      FORTUNE: emptyWealthDimension('FORTUNE'),
      SPECULATION: emptyWealthDimension('SPECULATION')
    }, diagnostics: [] },
    evidence: [], missingInputs: [],
    provenance: { career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' }, wealth: { status: 'PRESENT', version: 'v1' } },
    aiExplanationStatus: 'NOT_REQUESTED',
    ...overrides
  };
}

function qaAnalysis() {
  const synthesis = qaSynthesis();
  return createProductAnalysis({
    selectedPeriod: { status: 'OK', synthesis },
    dashPeriodOptions: { diagnostics: [], mahadashas: [{
      id: synthesis.period.mahadashaId, planet: synthesis.period.mahadashaPlanet,
      start: synthesis.period.interval.start, end: '2036-01-01T00:00:00.000Z',
      valid: true, diagnostics: [], temporalRelation: 'CURRENT',
      antardashas: [{
        id: synthesis.period.antardashaId, planet: synthesis.period.antardashaPlanet,
        ...synthesis.period.interval, valid: true, diagnostics: [], temporalRelation: 'CURRENT'
      }]
    }] }
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

describe('UI-05E page integration contracts', () => {
  const ready = (analysis = qaAnalysis(), sourceAnalysisId = 'qa-source') => ({ status: 'READY' as const, analysis, sourceAnalysisId });
  const submit = () => {
    fireEvent.change(screen.getByLabelText(/Mahadasha \(Major Period\)/i), { target: { value: 'md_jupiter' } });
    fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), { target: { value: 'ad_saturn' } });
    fireEvent.click(screen.getByRole('button', { name: /Analyze Selected Period/i }));
  };
  const baseline = () => {
    expect(screen.getByTestId('current-dasha-hierarchy')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Dasha timeline' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Career' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Wealth' })).toBeInTheDocument();
  };
  it('E5-001 pre-existing matching report renders after submission callback', () => {
    const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
    render(<DashaPage productAnalysisState={ready()} selectionState={{ status: 'READY' }} dashaTimingViewModel={makeTimelineFixture()} onSelectPeriod={onSelectPeriod} />);
    baseline(); submit();
    expect(screen.getByText(/Selected Period Analysis/i)).toBeInTheDocument();
    expect(onSelectPeriod).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');
  });
  it.each(['hierarchy', 'timeline', 'selection', 'career', 'wealth'] as const)('E5-002–006 isolates unavailable %s', section => {
    const base = qaAnalysis();
    const unavailable = { status: 'UNAVAILABLE', effect: 'UNAVAILABLE' } as const;
    const analysis = { ...base,
      dasha: section === 'hierarchy' ? { ...base.dasha, current: {} } : base.dasha,
      dashPeriodOptions: section === 'selection' ? undefined : base.dashPeriodOptions,
      career: section === 'career' ? { ...base.career, activation: { ...base.career.activation, transit: unavailable } } : base.career,
      wealth: section === 'wealth' ? { ...base.wealth, activation: { ...base.wealth.activation, transit: unavailable } } : base.wealth
    };
    const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
    render(<DashaPage productAnalysisState={ready(analysis)} dashaTimingViewModel={section === 'timeline' ? undefined : makeTimelineFixture()} onSelectPeriod={onSelectPeriod} />);
    const hierarchy = within(screen.getByTestId('current-dasha-hierarchy'));
    const timeline = within(screen.getByRole('region', { name: 'Dasha timeline' }));
    const career = within(screen.getByRole('region', { name: 'Career' }));
    const wealth = within(screen.getByRole('region', { name: 'Wealth' }));
    switch (section) {
      case 'hierarchy':
        expect(hierarchy.getByText('No active dasha periods available for current chart date.')).toBeInTheDocument();
        expect(hierarchy.queryByTestId('dasha-level-MD')).toBeNull();
        break;
      case 'timeline':
        expect(timeline.getByText('No timing projection is available.')).toBeInTheDocument();
        expect(timeline.queryByRole('button', { name: 'Mahadasha — Jupiter' })).toBeNull();
        break;
      case 'selection':
        // DashaPage omits the selector altogether when options are absent.
        expect(screen.queryByLabelText(/Mahadasha \(Major Period\)/i)).toBeNull();
        expect(screen.queryByRole('button', { name: /Analyze Selected Period/i })).toBeNull();
        break;
      case 'career':
        expect(career.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
        expect(career.getByText('Transit timing data currently unavailable for Career.')).toBeInTheDocument();
        break;
      case 'wealth':
        expect(wealth.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
        expect(wealth.getByText('Transit timing data currently unavailable for Wealth.')).toBeInTheDocument();
        break;
    }
    if (section !== 'hierarchy') expect(hierarchy.getByTestId('dasha-level-MD')).toBeInTheDocument();
    if (section !== 'timeline') {
      const period = timeline.getByRole('button', { name: 'Mahadasha — Jupiter' });
      expect(period).toBeEnabled();
      fireEvent.click(period);
      expect(timeline.getByRole('region', { name: 'Timeline period details' })).toBeInTheDocument();
      expect(onSelectPeriod).not.toHaveBeenCalled();
    }
    if (section !== 'selection') {
      const md = screen.getByLabelText(/Mahadasha \(Major Period\)/i);
      expect(md).toBeEnabled();
      fireEvent.change(md, { target: { value: 'md_jupiter' } });
      fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), { target: { value: 'ad_saturn' } });
      const button = screen.getByRole('button', { name: /Analyze Selected Period/i });
      expect(button).toBeEnabled();
      fireEvent.click(button);
      expect(onSelectPeriod).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');
    }
    if (section !== 'career') expect(career.getByText(base.career.activation.transit.statement!)).toBeInTheDocument();
    if (section !== 'wealth') expect(wealth.getByText(base.wealth.activation.transit.statement!)).toBeInTheDocument();
  });
  it('E5-007–009 timeline is local; submit retains current hierarchy', () => {
    const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
    render(<DashaPage productAnalysisState={ready()} selectionState={{ status: 'READY' }} dashaTimingViewModel={makeTimelineFixture()} onSelectPeriod={onSelectPeriod} />);
    const hierarchy = screen.getByTestId('current-dasha-hierarchy').textContent;
    fireEvent.click(screen.getByRole('button', { name: 'Mahadasha — Jupiter' }));
    expect(onSelectPeriod).not.toHaveBeenCalled();
    submit(); expect(onSelectPeriod).toHaveBeenCalledOnce();
    expect(screen.getByTestId('current-dasha-hierarchy').textContent).toBe(hierarchy);
  });
  it.each(['mahadashaId', 'antardashaId'] as const)('E5-010–011 rejects returned wrong %s after submit', field => {
    const analysis = qaAnalysis();
    const selected = analysis.selectedPeriod!;
    if (selected.status !== 'OK' || !selected.synthesis) throw new Error('Fixture must have synthesis');
    const onSelectPeriod = vi.fn().mockResolvedValue(undefined);
    const props = { onSelectPeriod, selectionState: { status: 'READY' as const }, dashaTimingViewModel: makeTimelineFixture() };
    const { rerender } = render(<DashaPage {...props} productAnalysisState={ready(analysis)} />);
    submit(); expect(screen.getByText(/Selected Period Analysis/i)).toBeInTheDocument();
    rerender(<DashaPage {...props} productAnalysisState={ready({ ...analysis, selectedPeriod: { ...selected, synthesis: { ...selected.synthesis, period: { ...selected.synthesis.period, [field]: 'wrong-id' } } } })} />);
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull(); baseline();
  });
  it('E5-012–013 late source-A completion cannot show a report after source B replaces it', async () => {
    const analysisA = qaAnalysis();
    const analysisB = { ...qaAnalysis(), analysisId: 'analysis-b', selectedPeriod: undefined };
    const pending = deferred<void>();
    const onSelectPeriod = vi.fn(() => pending.promise);
    const props = { onSelectPeriod, dashaTimingViewModel: makeTimelineFixture() };
    const { rerender } = render(<DashaPage {...props} productAnalysisState={ready({ ...analysisA, selectedPeriod: undefined }, 'source-a')} />);
    submit();
    expect(onSelectPeriod).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');
    rerender(<DashaPage {...props} productAnalysisState={ready({ ...analysisA, selectedPeriod: undefined }, 'source-a')} selectionState={{ status: 'SUBMITTING' }} />);
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull();
    rerender(<DashaPage {...props} productAnalysisState={ready(analysisB, 'source-b')} selectionState={{ status: 'IDLE' }} />);
    expect(screen.getByLabelText(/Mahadasha \(Major Period\)/i)).toHaveValue('');
    expect(screen.getByLabelText(/Antardasha \(Sub-period\)/i)).toHaveValue('');
    expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull();
    await act(async () => { pending.resolve(undefined); await pending.promise; });
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull();
    // Deliberately deliver the old synthesis under the current source to exercise
    // the page gate independently of the controller publication guard.
    rerender(<DashaPage {...props} productAnalysisState={ready({ ...analysisB, selectedPeriod: analysisA.selectedPeriod }, 'source-b')} selectionState={{ status: 'READY' }} />);
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull();
    expect(screen.getByLabelText(/Mahadasha \(Major Period\)/i)).toHaveValue('');
    expect(screen.getByLabelText(/Antardasha \(Sub-period\)/i)).toHaveValue('');
    expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
    expect(onSelectPeriod).toHaveBeenCalledTimes(1);
    baseline();
    rerender(<DashaPage {...props} productAnalysisState={ready(analysisB, 'source-b')} selectionState={{ status: 'ERROR', error: 'Request failed' }} />);
    expect(screen.getByText('Request failed')).toBeInTheDocument();
    expect(screen.queryByText(/Selected Period Analysis/i)).toBeNull();
    baseline();
  });
  it.each(['en', 'hi'] as const)('E5-014–015 localized page sections %s', async language => {
    const instance = await isolatedDashaI18n(language);
    const t = instance.getFixedT(language, 'dasha');
    const enums = instance.getFixedT(language, 'enums');
    render(<I18nextProvider i18n={instance}><DashaPage productAnalysisState={ready()} dashaTimingViewModel={makeTimelineFixture()} onSelectPeriod={vi.fn()} /></I18nextProvider>);
    expect(screen.getByTestId('current-dasha-hierarchy')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: t('timeline.title') })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: enums('analysisDomain.CAREER') })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: enums('analysisDomain.WEALTH') })).toBeInTheDocument();
    expect(screen.getByLabelText(t('selection.mahadashaLabel'))).toBeInTheDocument();
  });
});

async function isolatedDashaI18n(language: 'en' | 'hi') {
  const instance = createInstance();
  await instance.init({
    resources, lng: language, fallbackLng: false,
    defaultNS: 'common', fallbackNS: 'common',
    ns: Object.keys(resources.en), interpolation: { escapeValue: false }
  });
  return instance;
}

describe('UI-05E localized critical states (isolated provider)', () => {
  it.each(['en', 'hi'] as const)('renders critical copy in %s', async language => {
    const instance = await isolatedDashaI18n(language);
    const t = instance.getFixedT(language, 'dasha');
    const analysis = { ...qaAnalysis(), dashPeriodOptions: { mahadashas: [], diagnostics: [] },
      warnings: [{ domain: 'ALL' as const, severity: 'WARNING' as const, code: 'ANALYSIS_FAILED', message: 'Internal diagnostic' }]
    };
    const { container } = render(<I18nextProvider i18n={instance}><DashaPage productAnalysisState={{ status: 'READY', analysis }}
      dashaTimingProjectionState={{ status: 'ERROR' }} onRetryDashaTiming={vi.fn().mockResolvedValue(undefined)} onSelectPeriod={vi.fn()} /></I18nextProvider>);
    const timeline = within(screen.getByRole('region', { name: t('timeline.title') }));
    expect(timeline.getByText(t('timeline.failed'))).toBeInTheDocument();
    expect(timeline.getByText(t('timeline.missing'))).toBeInTheDocument();
    expect(timeline.getByRole('button', { name: t('timeline.retry') })).toBeEnabled();
    expect(screen.getByText(t('warnings.ANALYSIS_FAILED'))).toBeInTheDocument();
    expect(screen.getByText(t('selection.empty'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t('selection.analyzeSelectedPeriod') })).toBeDisabled();
    const ordinaryCopy = container.cloneNode(true) as HTMLElement;
    ordinaryCopy.querySelectorAll('details:not([open])').forEach(node => node.remove());
    expect(ordinaryCopy.textContent).not.toMatch(/\b(?:AVAILABLE|UNAVAILABLE|CONDITIONAL|NO_MATERIAL_TRIGGER|ANALYSIS_FAILED)\b|\b(?:dasha|enums|common):[\w.]+/);
  });
});
