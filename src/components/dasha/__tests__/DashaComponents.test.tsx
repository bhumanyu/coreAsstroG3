import { SelectedPeriodAiExplanation } from '../SelectedPeriodAiExplanation';
import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import i18n from '../../../i18n/i18n';
import {
  DashaHero,
  TransitTimingSection,
  CurrentDashaHierarchy,
  CareerActivationSection,
  WealthActivationSection,
  DashaEvidenceSection,
  DashaPeriodCard,
  SelectedPeriodSection,
  SelectedPeriodReport
} from '../index';
import type {
  DashaHeroViewModel,
  DashaTransitViewModel,
  DashaPeriodViewModel,
  DashaEvidenceViewModel
} from '../../../product/analysis/dashaViewModel';
import type {
  ProductDashaPeriodOptions,
  ProductSelectedPeriodSynthesis,
  ProductSynthesisWealthDimensionRow
} from '../../../product/analysis/productAnalysisTypes';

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

const emptyWealthDimensions: ProductSelectedPeriodSynthesis['wealth']['dimensions'] = {
  ACCUMULATION: emptyWealthDimension('ACCUMULATION'),
  GAINS: emptyWealthDimension('GAINS'),
  FORTUNE: emptyWealthDimension('FORTUNE'),
  SPECULATION: emptyWealthDimension('SPECULATION')
};

describe('Dasha Presentational Components (P-UI-07)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('formats selected-period preview dates in UTC in both languages and handles invalid input', async () => {
    const previous = i18n.resolvedLanguage;
    const options: ProductDashaPeriodOptions = { diagnostics: [], mahadashas: [{
      id: 'md', planet: 'Jupiter', start: '2020-01-01T00:30:00+05:30', end: '2036-01-01', valid: true, diagnostics: [], temporalRelation: 'CURRENT',
      antardashas: [{ id: 'ad', planet: 'Saturn', start: '2020-01-01T00:30:00+05:30', end: '2022-01-01', valid: true, diagnostics: [], temporalRelation: 'PAST' }]
    }, { id: 'invalid', planet: 'Mars', start: 'bad', end: 'bad', valid: false, diagnostics: [], temporalRelation: 'UNKNOWN', antardashas: [] }] };
    try {
      await i18n.changeLanguage('en');
      const onSelectionChange = vi.fn();
      const { rerender } = render(<SelectedPeriodSection dashPeriodOptions={options} onSelect={vi.fn()} onSelectionChange={onSelectionChange} />);
      expect(screen.getByRole('option', { name: /Mars.*Date unavailable/ })).toBeDisabled();
      fireEvent.change(screen.getByLabelText(/Mahadasha \(Major Period\)/i), { target: { value: 'md' } });
      fireEvent.change(screen.getByLabelText(/Antardasha \(Sub-period\)/i), { target: { value: 'ad' } });
      expect(onSelectionChange).toHaveBeenCalledTimes(2);
      expect(screen.getByText(/Mahadasha \(Major Period\):.*31 Dec 2019.*2036/)).toBeInTheDocument();
      expect(screen.getByText(/Antardasha \(Sub-period\):.*31 Dec 2019.*2022/)).toBeInTheDocument();
      expect(screen.queryByText(/Invalid Date/)).toBeNull();
      await i18n.changeLanguage('hi');
      rerender(<SelectedPeriodSection dashPeriodOptions={options} onSelect={vi.fn()} />);
      expect(screen.getByRole('option', { name: /Mars.*तिथि उपलब्ध नहीं/ })).toBeDisabled();
      expect(screen.getByText(/वैध अवधि चयन/)).toBeInTheDocument();
    } finally { await i18n.changeLanguage(previous || 'en'); }
  });

  it('renders invalid report dates safely, and localizes controlled domain buttons', async () => {
    const synthesis = makeSynthesis();
    const invalid = { ...synthesis, period: { ...synthesis.period, interval: { start: 'bad', end: '2022-01-01' }, analysisAsOf: 'bad' } };
    const onDomainToggle = vi.fn();
    const previous = i18n.resolvedLanguage;
    try {
      const { rerender } = render(<SelectedPeriodReport synthesis={invalid} domainToggle="BOTH" onDomainToggle={onDomainToggle} />);
      expect(screen.getAllByText(/Date unavailable/).length).toBeGreaterThanOrEqual(2);
      expect(screen.queryByText(/Invalid Date/)).toBeNull();
      expect(screen.getByRole('button', { name: 'Both' })).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(screen.getByRole('button', { name: 'Career' }));
      expect(onDomainToggle).toHaveBeenCalledWith('CAREER');
      await i18n.changeLanguage('hi');
      rerender(<SelectedPeriodReport synthesis={invalid} domainToggle="WEALTH" onDomainToggle={onDomainToggle} />);
      expect(screen.getByRole('button', { name: 'दोनों' })).toHaveAttribute('aria-pressed', 'false');
      expect(screen.getAllByText(/तिथि उपलब्ध नहीं/).length).toBeGreaterThanOrEqual(2);
    } finally { await i18n.changeLanguage(previous || 'en'); }
  });

  it.each(['success', 'denied', 'missing'] as const)('handles clipboard %s access without throwing', async mode => {
    const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn().mockImplementation(() => mode === 'denied' ? Promise.reject(new Error('denied')) : Promise.resolve());
    try {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: mode === 'missing' ? undefined : { writeText } });
      const synthesis = makeSynthesis();
      render(<SelectedPeriodReport synthesis={synthesis} />);
      const disclosure = screen.getByRole('button', { name: 'Technical evidence' });
      expect(disclosure).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(disclosure);
      fireEvent.click(screen.getByRole('button', { name: 'Copy ID' }));
      const expectedFeedback = mode === 'success'
        ? 'Period ID copied'
        : mode === 'denied'
          ? 'Could not copy the period ID'
          : 'Clipboard unavailable';
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(expectedFeedback));
      if (mode !== 'missing') expect(writeText).toHaveBeenCalledWith(synthesis.period.selectedPeriodId);
    } finally {
      if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('keeps deterministic report available after AI failure and displays elapsed days', () => {
    const synthesis = makeSynthesis({ aiExplanationStatus: 'ERROR', aiExplanation: {
      kind: 'ERROR', requestId: 'failed', task: 'SELECTED_PERIOD_ANALYSIS', status: 'ERROR',
      providerExecutionOutcome: 'ERROR', evidenceResolutionOutcome: 'NOT_AVAILABLE', unresolvedEvidenceCount: 0,
      message: 'Internal failure', warnings: []
    } });
    render(<SelectedPeriodReport synthesis={synthesis} />);
    expect(screen.getByText('Elapsed duration: 731 days')).toBeInTheDocument();
    expect(screen.getByText('Selected Period Analysis')).toBeInTheDocument();
    expect(screen.getByText(i18n.t('dasha:selectedPeriodAi.unavailableDescription'))).toBeInTheDocument();
    expect(screen.queryByText('Internal failure')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Technical evidence' }));
    expect(screen.getByText('Internal failure')).toBeInTheDocument();
  });

  function makeSynthesis(overrides: Partial<ProductSelectedPeriodSynthesis> = {}): ProductSelectedPeriodSynthesis {
    const base: ProductSelectedPeriodSynthesis = {
      synthesisVersion: 'PBA-06-v1',
      period: {
        mahadashaPlanet: 'Jupiter',
        antardashaPlanet: 'Saturn',
        selectedPeriodId: 'md-jupiter-2020-2036_ad-saturn-2020-2022',
        mahadashaId: 'VIMSHOTTARI_MD:JUPITER',
        antardashaId: 'VIMSHOTTARI_AD:SATURN',
        interval: {
          start: '2020-01-01T00:00:00.000Z',
          end: '2022-01-01T00:00:00.000Z'
        },
        temporalRelation: 'CURRENT',
        analysisAsOf: '2021-06-15T00:00:00.000Z'
      },
      natalBaseline: {
        career: { baseline: {} as any, unchanged: true },
        wealth: { baseline: {} as any, unchanged: true }
      },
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
        career: {
          status: 'PRESENT',
          version: 'PBA-04-v1',
          qualificationBasis: 'CANONICAL_STATUS'
        },
        wealth: {
          status: 'PRESENT',
          version: 'PBA-04-v1'
        }
      },
      qualificationStatus: 'CANONICAL',
      aiExplanationStatus: 'NOT_REQUESTED'
    };
    return { ...base, ...overrides };
  }


  it('1. DashaHero: renders with all three periods and asserts planet names', () => {
    const hero: DashaHeroViewModel = {
      availability: 'AVAILABLE',
      status: 'READY',
      asOf: '2026-09-08',
      currentPeriodLabel: 'Jupiter → Saturn → Mercury',
      mdPlanet: 'Jupiter',
      adPlanet: 'Saturn',
      pdPlanet: 'Mercury'
    };

    render(<DashaHero hero={hero} />);

    expect(screen.getByText('Dasha & Planetary Timing')).toBeInTheDocument();
    expect(screen.getByText('Jupiter')).toBeInTheDocument();
    expect(screen.getByText('Saturn')).toBeInTheDocument();
    expect(screen.getByText('Mercury')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'astrological interpretation, not a guaranteed event'
    );
    expect(screen.getByRole('note')).toHaveTextContent(
      'favorable SPECULATION window is not evidence that risky trading will profit'
    );
  });

  it('2. DashaHero: renders with null periods and asserts "Unavailable" fallback', () => {
    const hero: DashaHeroViewModel = {
      availability: 'UNAVAILABLE',
      status: 'READY',
      asOf: '2026-09-08',
      currentPeriodLabel: 'Timing Unavailable',
      mdPlanet: null,
      adPlanet: null,
      pdPlanet: null
    };

    render(<DashaHero hero={hero} />);

    expect(screen.getByText('Dasha & Planetary Timing')).toBeInTheDocument();
    const unavailElements = screen.getAllByText('Unavailable');
    expect(unavailElements.length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText(/challeng|negative|weak/i)).not.toBeInTheDocument();
  });

  it('renders the Dasha hero enum labels and UI chrome in Hindi without raw availability values', async () => {
    await i18n.changeLanguage('hi');
    render(<DashaHero hero={{
      availability: 'AVAILABLE',
      status: 'READY',
      asOf: '2026-09-08',
      currentPeriodLabel: 'Jupiter → Saturn → Mercury',
      mdPlanet: null,
      adPlanet: null,
      pdPlanet: null,
      warnings: [{ code: 'TEST_NOTICE', message: 'Notice' }]
    }} />);

    expect(screen.getByRole('heading', { name: 'दशा और ग्रह समय' })).toBeInTheDocument();
    expect(screen.getByText('उपलब्ध')).toBeInTheDocument();
    expect(screen.getByText('1 सूचना')).toBeInTheDocument();
    expect(screen.getAllByText('उपलब्ध नहीं')).toHaveLength(3);
    expect(screen.queryByText('AVAILABLE')).not.toBeInTheDocument();
    expect(screen.queryByText('enums:dashaAvailability.AVAILABLE')).not.toBeInTheDocument();
  });

  it('3. TransitTimingSection: renders both career and wealth domain blocks and asserts context copy', () => {
    const transit: DashaTransitViewModel = {
      career: {
        status: 'AVAILABLE',
        effect: 'TRIGGER',
        statement: 'Jupiter transit activates natal 10th house potential.'
      },
      wealth: {
        status: 'UNAVAILABLE',
        effect: 'UNAVAILABLE',
        statement: undefined
      }
    };

    render(<TransitTimingSection transit={transit} />);

    expect(screen.getByText('Transit Timing')).toBeInTheDocument();
    expect(screen.getByText('Career')).toBeInTheDocument();
    expect(screen.getByText('Wealth')).toBeInTheDocument();
    expect(screen.getByText('Trigger')).toBeInTheDocument();
    expect(screen.getByText('Jupiter transit activates natal 10th house potential.')).toBeInTheDocument();
    expect(screen.getByText(/timing or trigger context/i)).toBeInTheDocument();
  });

  it('4. CurrentDashaHierarchy: renders hierarchy with cards and independent role/direction', () => {
    const periods: DashaPeriodViewModel[] = [
      {
        level: 'MD',
        planet: 'Jupiter',
        start: '2020-05-15',
        end: '2036-05-15',
        role: 'PRIMARY',
        direction: 'SUPPORT',
        statement: 'Jupiter Mahadasha establishes primary baseline.',
        available: true
      },
      {
        level: 'AD',
        planet: 'Saturn',
        start: '2024-03-10',
        end: '2026-09-22',
        role: 'MODIFIER',
        direction: 'CHALLENGE',
        statement: 'Saturn Antardasha introduces structural discipline.',
        available: true
      }
    ];

    render(<CurrentDashaHierarchy hierarchy={periods} availability="AVAILABLE" />);

    expect(screen.getByText('Current Dasha Hierarchy')).toBeInTheDocument();
    expect(screen.getByText('Mahadasha (MD)')).toBeInTheDocument();
    expect(screen.getByText('Primary Driver')).toBeInTheDocument();
    expect(screen.getByText('Supporting')).toBeInTheDocument();

    expect(screen.getByText('Antardasha (AD)')).toBeInTheDocument();
    expect(screen.getByText('Modifier')).toBeInTheDocument();
    expect(screen.getByText('Challenging')).toBeInTheDocument();
  });

  it('5. DashaPeriodCard: renders start and end dates formatted', () => {
    const period: DashaPeriodViewModel = {
      level: 'PD',
      planet: 'Mercury',
      start: '2026-04-01',
      end: '2026-08-15',
      role: 'REFINEMENT',
      direction: 'SUPPORT',
      statement: 'Operational refinement.',
      available: true
    };

    render(<DashaPeriodCard period={period} />);

    expect(screen.getByText('Mercury')).toBeInTheDocument();
    expect(screen.getByText('Apr 1, 2026')).toBeInTheDocument();
    expect(screen.getByText('Aug 15, 2026')).toBeInTheDocument();
    expect(screen.getByText('Refinement')).toBeInTheDocument();
  });

  it('6. CareerActivationSection & WealthActivationSection: renders domain activations', () => {
    const careerActivation = {
      status: 'AVAILABLE' as const,
      periods: [],
      statement: 'Career dasha active',
      currentPressure: 'High workload requirement'
    };

    const wealthActivation = {
      status: 'PARTIAL' as const,
      periods: [],
      statement: 'Liquid asset accumulation window'
    };

    const { unmount: unmountCareer } = render(
      <CareerActivationSection activation={careerActivation} />
    );
    expect(screen.getByText('Career Activation')).toBeInTheDocument();
    expect(screen.getByText('Career dasha active')).toBeInTheDocument();
    expect(screen.getByText('High workload requirement')).toBeInTheDocument();
    unmountCareer();

    render(<WealthActivationSection activation={wealthActivation} />);
    expect(screen.getByText('Wealth Activation')).toBeInTheDocument();
    expect(screen.getByText('Partial')).toBeInTheDocument();
    expect(screen.getByText('Liquid asset accumulation window')).toBeInTheDocument();
  });

  it('7. DashaEvidenceSection: groups evidence items by role', () => {
    const evidence: DashaEvidenceViewModel = {
      total: 1,
      groups: {
        PRIMARY: [
          {
            id: 'ev_1',
            title: '10th Lord Strength',
            roleLabel: 'Primary factor',
            directionLabel: 'Supportive',
            explanation: 'Mars exalted in Lagna.',
            sourceLabel: 'Chart analysis',
            role: 'PRIMARY',
            direction: 'SUPPORT',
            derivedFromIds: [],
            technical: {
              id: 'ev_1',
              source: 'ENGINE',
              direction: 'SUPPORT',
              role: 'PRIMARY',
              statement: 'Mars exalted in Lagna. Effect: SUPPORT'
            }
          }
        ],
        SUPPORTING: [],
        CHALLENGING: [],
        MODIFIER: [],
        REFINEMENT: [],
        CONFLICTING: [],
        NEUTRAL: []
      }
    };

    render(<DashaEvidenceSection evidence={evidence} />);
    expect(screen.getByText('Evidential Reasoning Provenance')).toBeInTheDocument();
    expect(screen.getByText('10th Lord Strength')).toBeInTheDocument();
    expect(screen.getByText(/Primary Driver/i)).toBeInTheDocument();
  });

  it('8. SelectedPeriodSection: temporal labels appended to option text, value remains ID', () => {
    const dashPeriodOptions: ProductDashaPeriodOptions = {
      mahadashas: [
        {
          id: 'md_jupiter',
          planet: 'Jupiter',
          start: '2020-01-01T00:00:00.000Z',
          end: '2036-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'PAST',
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
              id: 'ad_mercury',
              planet: 'Mercury',
              start: '2024-01-01T00:00:00.000Z',
              end: '2026-01-01T00:00:00.000Z',
              valid: true,
              diagnostics: [],
              temporalRelation: 'CURRENT'
            }
          ]
        },
        {
          id: 'md_saturn',
          planet: 'Saturn',
          start: '2036-01-01T00:00:00.000Z',
          end: '2055-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'FUTURE',
          antardashas: []
        }
      ],
      diagnostics: []
    };

    const onSelect = vi.fn();
    render(
      <SelectedPeriodSection
        dashPeriodOptions={dashPeriodOptions}
        onSelect={onSelect}
      />
    );

    // Get the MD select
    const mdSelect = screen.getByLabelText(/Mahadasha \(Major Period\)/i);
    const mdOptions = Array.from(mdSelect.querySelectorAll('option'));

    // Verify Jupiter option has temporal label "Past" and value is the ID
    const jupiterOption = mdOptions.find(opt => opt.value === 'md_jupiter');
    expect(jupiterOption).toBeDefined();
    expect(jupiterOption?.textContent).toContain('Jupiter');
    expect(jupiterOption?.textContent).toContain('Past');
    expect(jupiterOption?.textContent).toContain('UTC');
    expect(jupiterOption?.value).toBe('md_jupiter');

    // Verify Saturn option has temporal label "Future" and value is the ID
    const saturnOption = mdOptions.find(opt => opt.value === 'md_saturn');
    expect(saturnOption).toBeDefined();
    expect(saturnOption?.textContent).toContain('Saturn');
    expect(saturnOption?.textContent).toContain('Future');
    expect(saturnOption?.textContent).toContain('UTC');
    expect(saturnOption?.value).toBe('md_saturn');

    // Select Jupiter to populate AD options
    fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });

    // Get the AD select
    const adSelect = screen.getByLabelText(/Antardasha \(Sub-period\)/i);
    const adOptions = Array.from(adSelect.querySelectorAll('option'));

    // Verify Saturn AD option has temporal label "Past" and value is the ID
    const saturnAdOption = adOptions.find(opt => opt.value === 'ad_saturn');
    expect(saturnAdOption).toBeDefined();
    expect(saturnAdOption?.textContent).toContain('Saturn');
    expect(saturnAdOption?.textContent).toContain('Past');
    expect(saturnAdOption?.textContent).toContain('UTC');
    expect(saturnAdOption?.value).toBe('ad_saturn');

    // Verify Mercury AD option has temporal label "Current" and value is the ID
    const mercuryAdOption = adOptions.find(opt => opt.value === 'ad_mercury');
    expect(mercuryAdOption).toBeDefined();
    expect(mercuryAdOption?.textContent).toContain('Mercury');
    expect(mercuryAdOption?.textContent).toContain('Current');
    expect(mercuryAdOption?.textContent).toContain('UTC');
    expect(mercuryAdOption?.value).toBe('ad_mercury');

    fireEvent.change(adSelect, { target: { value: 'ad_saturn' } });
    expect(screen.getByText(/1 Jan 2020 UTC - 1 Jan 2022 UTC/)).toBeInTheDocument();
  });

  describe('SelectedPeriodReport', () => {
    const openTechnicalEvidence = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Technical evidence' }));
    };

    const makePeriodOptions = (): ProductDashaPeriodOptions => ({
      mahadashas: [{
        id: 'md_jupiter',
        planet: 'Jupiter',
        start: '2020-01-01T00:00:00.000Z',
        end: '2036-01-01T00:00:00.000Z',
        valid: true,
        diagnostics: [],
        temporalRelation: 'CURRENT',
        antardashas: [{
          id: 'ad_saturn',
          planet: 'Saturn',
          start: '2020-01-01T00:00:00.000Z',
          end: '2022-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'PAST'
        }, {
          id: 'ad_mars',
          planet: 'Mars',
          start: '2022-01-01T00:00:00.000Z',
          end: '2024-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'CURRENT'
        }]
      }],
      diagnostics: []
    });

    const selectValidPeriod = () => {
      fireEvent.change(screen.getByRole('combobox', { name: /Mahadasha/i }), {
        target: { value: 'md_jupiter' }
      });
      fireEvent.change(screen.getByRole('combobox', { name: /Antardasha/i }), {
        target: { value: 'ad_saturn' }
      });
    };

    it('renders primary period information (MD/AD planets, interval, temporal relation)', () => {
      const synthesis = makeSynthesis();

      render(<SelectedPeriodReport synthesis={synthesis} domainToggle="WEALTH" />);

      // Verify primary information is visible
      expect(screen.getByText(/Jupiter MD → Saturn AD/i)).toBeInTheDocument();
      expect(screen.getByText(/1 Jan 2020 – 1 Jan 2022/i)).toBeInTheDocument();
      expect(screen.getByText(/CURRENT/i)).toBeInTheDocument();
      expect(screen.getByText('Canonical')).toBeInTheDocument();
      expect(screen.queryByText(/Career Synthesis/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Analysis as of:/i)).toBeInTheDocument();
    });

    it('hides raw selectedPeriodId by default (in technical evidence)', () => {
      const synthesis = makeSynthesis();

      render(<SelectedPeriodReport synthesis={synthesis} />);

      // Raw ID should not be visible by default
      expect(screen.queryByText(/md-jupiter-2020-2036_ad-saturn-2020-2022/i)).not.toBeInTheDocument();

      // Technical details should be collapsible
      const techDetailsButton = screen.getByRole('button', { name: 'Technical evidence' });
      expect(techDetailsButton).toBeInTheDocument();
    });

    it('shows raw selectedPeriodId when technical details expanded', () => {
      const synthesis = makeSynthesis();

      render(<SelectedPeriodReport synthesis={synthesis} />);

      // Click to expand technical details
      const techDetailsButton = screen.getByRole('button', { name: 'Technical evidence' });
      fireEvent.click(techDetailsButton);

      // Raw ID should now be visible
      expect(screen.getByText(/md-jupiter-2020-2036_ad-saturn-2020-2022/i)).toBeInTheDocument();
    });

    it('renders career limitation warning for PROXY_DIRECTION qualification basis', () => {
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'PROXY_DIRECTION',
          expressions: [],
          diagnostics: []
        },
        qualificationStatus: 'PROVISIONAL'
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      // Should show career limitation warning
      expect(screen.getByText(/Career qualification unavailable/i)).toBeInTheDocument();
      expect(screen.getByText(/Using interim proxy direction/i)).toBeInTheDocument();
    });

    it('renders career limitation warning for UNAVAILABLE qualification basis', () => {
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'UNAVAILABLE',
          expressions: [],
          diagnostics: []
        },
        qualificationStatus: 'UNAVAILABLE'
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      // Should show career limitation warning
      expect(screen.getByText(/Career qualification unavailable/i)).toBeInTheDocument();
      expect(screen.getByText(/no qualifying mechanisms for this chart/i)).toBeInTheDocument();
    });

    it('renders the recognized-structure rule-coverage reason for UNAVAILABLE career qualification', () => {
      const reason =
        'Canonical inputs were provided but contained zero mechanism candidates under the currently implemented resolver rules; this may reflect a rule-coverage gap and does not disprove a career promise.';
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'UNAVAILABLE',
          expressions: [],
          diagnostics: [
            {
              code: 'CAREER_UNAVAILABLE_NO_CANONICAL_MECHANISMS',
              message: reason
            }
          ]
        },
        qualificationStatus: 'UNAVAILABLE'
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      expect(screen.getByText(reason)).toBeInTheDocument();
      expect(screen.queryByText(/CAREER_UNAVAILABLE_NO_CANONICAL_MECHANISMS/i)).not.toBeInTheDocument();
    });

    it('does not render career limitation warning for CANONICAL_STATUS', () => {
      const synthesis = makeSynthesis();

      render(<SelectedPeriodReport synthesis={synthesis} />);

      // Should NOT show career limitation warning
      expect(screen.queryByText(/Career qualification unavailable/i)).not.toBeInTheDocument();
    });

    it('renders CAREER_QUALIFICATION_UNAVAILABLE message exactly once when qualificationBasis === UNAVAILABLE', () => {
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'UNAVAILABLE',
          expressions: [],
          diagnostics: [
            {
              code: 'CAREER_QUALIFICATION_UNAVAILABLE',
              message: 'Career qualification unavailable: canonical inputs provided but no qualifying mechanisms for this chart'
            }
          ]
        },
        qualificationStatus: 'UNAVAILABLE'
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      // Should show career limitation warning (friendly message)
      expect(screen.getByText(/Career qualification unavailable/i)).toBeInTheDocument();
      expect(screen.getByText(/no qualifying mechanisms for this chart/i)).toBeInTheDocument();

      // The CAREER_QUALIFICATION_UNAVAILABLE diagnostic should be filtered out from DiagnosticsList
      // when the friendly warning is shown, so the message should appear exactly once
      const warningMessages = screen.getAllByText(/Career qualification unavailable/i);
      expect(warningMessages.length).toBe(1);
    });

    it('renders other diagnostics when qualificationBasis === UNAVAILABLE (CAREER_QUALIFICATION_UNAVAILABLE filtered)', () => {
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'UNAVAILABLE',
          expressions: [],
          diagnostics: [
            {
              code: 'CAREER_QUALIFICATION_UNAVAILABLE',
              message: 'Career qualification unavailable: canonical inputs provided but no qualifying mechanisms for this chart'
            },
            {
              code: 'ADAPTER_FALLBACK_DROPPED_CANDIDATES',
              message: 'Multiple QUALIFIED canonical candidates available, but adapter fallback uses only the first candidate'
            }
          ]
        },
        qualificationStatus: 'UNAVAILABLE'
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      // Should show career limitation warning
      expect(screen.getByText(/Career qualification unavailable/i)).toBeInTheDocument();

      // Should show the other diagnostic (ADAPTER_FALLBACK_DROPPED_CANDIDATES)
      expect(screen.getByText(/ADAPTER_FALLBACK_DROPPED_CANDIDATES/i)).toBeInTheDocument();

      // CAREER_QUALIFICATION_UNAVAILABLE should be filtered from DiagnosticsList
      // so it only appears in the friendly warning, not in the diagnostics list
      const diagnosticMessages = screen.getAllByText(/Career qualification unavailable/i);
      expect(diagnosticMessages.length).toBe(1);
    });

    it('renders wealth dimension diagnostics when dimension is linked with complete input but UNKNOWN effect', () => {
      const synthesis = makeSynthesis({
        wealth: {
          dimensions: {
            ACCUMULATION: {
              dimension: 'ACCUMULATION',
              effect: 'UNKNOWN',
              dataStatus: 'PARTIAL',
              linkedLevels: ['MD'],
              diagnostics: [
                {
                  code: 'WEALTH_DIMENSION_COMPLETE_BUT_INDETERMINATE',
                  message: 'Wealth dimension ACCUMULATION has complete input but indeterminate activation effect (UNKNOWN)'
                }
              ],
              promiseEvidenceIds: ['WEALTH_2H_STRONG_001:HOUSE_2'],
              dashaRuleReferences: [],
              linkageTrace: [{
                promiseEvidenceId: 'WEALTH_2H_STRONG_001:HOUSE_2',
                dashaRuleReference: {
                  ruleId: 'WEALTH_RULE_MD_2H',
                  source: 'DASHA',
                  level: 'MD'
                },
                level: 'MD',
                matchedHouse: 2
              }],
              insufficientReason: 'LINKED' as const
            },
            GAINS: emptyWealthDimension('GAINS'),
            FORTUNE: emptyWealthDimension('FORTUNE'),
            SPECULATION: emptyWealthDimension('SPECULATION')
          },
          diagnostics: []
        }
      });

      render(<SelectedPeriodReport synthesis={synthesis} domainToggle="WEALTH" />);
      openTechnicalEvidence();

      // The dimension diagnostic code should be rendered in the UI
      expect(screen.getByText(/WEALTH_DIMENSION_COMPLETE_BUT_INDETERMINATE/i)).toBeInTheDocument();

      // The readable message should be visible (not just in title)
      expect(screen.getByText(/Wealth dimension ACCUMULATION has complete input but indeterminate activation effect \(UNKNOWN\)/i)).toBeInTheDocument();

      // The list should be exposed via role="list" with accessible name
      const diagnosticList = screen.getByRole('list', { name: /diagnostic explanations/i });
      expect(diagnosticList).toBeInTheDocument();

      const linkage = screen.getByRole('list', {
        name: 'Accumulation Wealth activation linkage trace'
      });
      expect(linkage).toHaveTextContent(
        'WEALTH_2H_STRONG_001:HOUSE_2 linked by Mahadasha (MD) rule WEALTH_RULE_MD_2H (DASHA) at house 2'
      );
    });

    it('Career-only partial result renders career heading and wealth missing explanation', () => {
      const careerOnlySynthesis = makeSynthesis({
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
          diagnostics: []
        },
        missingInputs: [
          {
            domain: 'WEALTH',
            code: 'WEALTH_PROMISE_MISSING',
            description: 'Wealth promise evidence not available in chart'
          }
        ],
        provenance: {
          career: { status: 'PRESENT', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
          wealth: { status: 'MISSING', version: 'v1' }
        }
      });

      render(<SelectedPeriodReport synthesis={careerOnlySynthesis} />);
      openTechnicalEvidence();

      // Career section should be visible with heading
      expect(screen.getByText(/Career Synthesis/i)).toBeInTheDocument();

      // Career expression should be rendered
      expect(screen.getByText(/CAREER_EXPR_1/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Activates/i).length).toBeGreaterThan(0);

      // Wealth missing explanation should be visible via missingInputs
      expect(screen.getByText(/Missing Inputs/i)).toBeInTheDocument();
      expect(screen.getByText(/WEALTH_PROMISE_MISSING/i)).toBeInTheDocument();
      expect(screen.getByText(/Wealth promise evidence not available in chart/i)).toBeInTheDocument();

      // Wealth Synthesis section should show unavailable state
      expect(screen.getByText(/Wealth activation unavailable/i)).toBeInTheDocument();
    });

    it('Wealth-only partial result renders wealth heading and career missing explanation', () => {
      const wealthOnlySynthesis = makeSynthesis({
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
              promiseEvidenceIds: ['WEALTH_2H_STRONG_001'],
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
        missingInputs: [
          {
            domain: 'CAREER',
            code: 'CAREER_PROMISE_MISSING',
            description: 'Career promise evidence not available in chart'
          }
        ],
        provenance: {
          career: { status: 'MISSING', version: 'v1', qualificationBasis: 'CANONICAL_STATUS' },
          wealth: { status: 'PRESENT', version: 'v1' }
        }
      });

      render(<SelectedPeriodReport synthesis={wealthOnlySynthesis} />);
      openTechnicalEvidence();

      // Wealth section should be visible with heading
      expect(screen.getByText(/Wealth Synthesis/i)).toBeInTheDocument();

      // ACCUMULATION dimension should be rendered with ACTIVATES effect
      expect(screen.getAllByText(/ACCUMULATION/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Activates/i).length).toBeGreaterThan(0);

      // Career missing explanation should be visible via missingInputs
      expect(screen.getByText(/Missing Inputs/i)).toBeInTheDocument();
      expect(screen.getByText(/CAREER_PROMISE_MISSING/i)).toBeInTheDocument();
      expect(screen.getByText(/Career promise evidence not available in chart/i)).toBeInTheDocument();

      // Career Synthesis section should show unavailable state
      expect(screen.getByText(/Career activation unavailable/i)).toBeInTheDocument();
    });

    it('keeps raw references and evidence IDs behind the Technical evidence disclosure', () => {
      const synthesis = makeSynthesis({
        career: {
          qualificationBasis: 'CANONICAL_STATUS',
          expressions: [{
            expressionRefKey: 'RAW-EXPRESSION-REF',
            status: 'ACTIVATES',
            linkedLevels: ['MD'],
            qualificationBasis: 'CANONICAL_STATUS',
            diagnostics: [],
            expressionEvidenceIds: ['RAW-EVIDENCE-ID'],
            qualifiedEvidenceIds: [],
            unqualifiedEvidenceIds: [],
            mdDashaEvidenceIds: [],
            adDashaEvidenceIds: [],
            expressionSource: 'CALLER'
          }],
          diagnostics: []
        },
        evidence: [{
          classification: 'SUPPORTING',
          evidenceId: 'RAW-EVIDENCE-ID',
          ruleId: 'RAW-RULE-ID',
          stage: 'CAREER',
          referenceKind: 'EVIDENCE'
        }]
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);

      expect(screen.getByText('Selected-period summary')).toBeInTheDocument();
      expect(screen.queryByText('RAW-EXPRESSION-REF')).not.toBeInTheDocument();
      expect(screen.queryByText('RAW-EVIDENCE-ID')).not.toBeInTheDocument();
      expect(screen.queryByText(/RAW-RULE-ID/)).not.toBeInTheDocument();
      openTechnicalEvidence();
      expect(screen.getByText('RAW-EXPRESSION-REF')).toBeInTheDocument();
      expect(screen.getAllByText('RAW-EVIDENCE-ID').length).toBeGreaterThan(0);
      expect(screen.getByText(/RAW-RULE-ID/)).toBeInTheDocument();
    });

    it('shows the local-provider summary and expandable technical evidence', () => {
      const synthesis = makeSynthesis({
        aiExplanation: {
          kind: 'SUCCESS',
          requestId: 'local-summary-request',
          task: 'SELECTED_PERIOD_ANALYSIS',
          status: 'SUCCESS',
          providerExecutionOutcome: 'SUCCESS',
          evidenceResolutionOutcome: 'SUCCESS',
          unresolvedEvidenceCount: 0,
          conclusion: 'Local provider summary for this period.',
          supportingEvidence: [{
            evidence: {
              id: 'local-evidence-id',
              source: 'DASHA',
              effect: 'SUPPORT',
              strength: 'STRONG',
              statement: 'A plain-language supporting factor.'
            },
            role: 'SUPPORTING',
            referenceId: 'local-evidence-id',
            referenceNamespace: 'SELECTED_PERIOD_INDEX',
            ownerDomains: ['CAREER']
          }],
          challengingEvidence: [],
          unresolvedQuestions: [],
          warnings: [],
          triggeredRuleIds: ['LOCAL_RULE_ID'],
          providerId: 'local-vedic-rules',
          providerName: 'Local Vedic Rules',
          providerKind: 'LOCAL_RULES',
          routingMode: 'LOCAL_ONLY',
          fallbackUsed: false,
          selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
          generatedAt: '2026-01-01T00:00:00.000Z'
        },
        evidence: [{
          classification: 'SUPPORTING',
          evidenceId: 'local-evidence-id',
          stage: 'CAREER',
          referenceKind: 'EVIDENCE'
        }]
      });

      render(<SelectedPeriodReport synthesis={synthesis} />);

      expect(screen.getAllByText('Local provider summary for this period.')).toHaveLength(1);
      expect(screen.getByText('A plain-language supporting factor.')).toBeInTheDocument();
      expect(screen.getAllByText(/local-evidence-id/).length).toBeGreaterThan(0);
      expect(screen.queryByText('LOCAL_RULE_ID')).not.toBeInTheDocument();
      openTechnicalEvidence();
      expect(screen.getAllByText(/local-evidence-id/).length).toBeGreaterThan(0);
      expect(screen.getByText(/LOCAL_RULE_ID/)).toBeInTheDocument();
    });

    it('hides the prior AI-04 view on a selected period mismatch', () => {
      const period={mahadashaId:'md-a',antardashaId:'ad-a'};
      const synthesis={period,aiExplanationStatus:'OK' as const,aiExplanation:{kind:'SUCCESS' as const,requestId:'period-result',task:'SELECTED_PERIOD_ANALYSIS' as const,status:'SUCCESS' as const,providerExecutionOutcome:'SUCCESS' as const,evidenceResolutionOutcome:'SUCCESS' as const,unresolvedEvidenceCount:0,conclusion:'Prior period explanation.',supportingEvidence:[],challengingEvidence:[],unresolvedQuestions:[],warnings:[],triggeredRuleIds:[],providerId:'local',providerName:'Local',providerKind:'LOCAL_RULES' as const,routingMode:'LOCAL_ONLY' as const,fallbackUsed:false,selectionReason:'ONLY_ELIGIBLE_PROVIDER' as const,generatedAt:'2026-01-01T00:00:00Z'}};
      const {rerender}=render(<SelectedPeriodAiExplanation synthesis={synthesis} submittedPeriod={period}/>);
      expect(screen.getByTestId('ai04-explanation-experience')).toBeInTheDocument();
      rerender(<SelectedPeriodAiExplanation synthesis={synthesis} submittedPeriod={{...period,antardashaId:'ad-b'}}/>);
      expect(screen.queryByTestId('ai04-explanation-experience')).not.toBeInTheDocument();
      expect(screen.queryByText('Prior period explanation.')).not.toBeInTheDocument();
    });

    it('localizes the Technical evidence disclosure and summary in Hindi', async () => {
      await i18n.changeLanguage('hi');
      render(<SelectedPeriodReport synthesis={makeSynthesis()} />);

      expect(screen.getByText('चयनित अवधि का सारांश')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'तकनीकी साक्ष्य' })).toBeInTheDocument();
    });

    it('SelectedPeriodSection: MD change clears AD and disables submit', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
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
          },
          {
            id: 'md_saturn',
            planet: 'Saturn',
            start: '2036-01-01T00:00:00.000Z',
            end: '2055-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'FUTURE',
            antardashas: []
          }
        ],
        diagnostics: []
      };

      const onSelect = vi.fn();
      render(
        <SelectedPeriodSection
          dashPeriodOptions={dashPeriodOptions}
          onSelect={onSelect}
        />
      );

      const mdSelect = screen.getByRole('combobox', { name: /Mahadasha/i });
      const adSelect = screen.getByRole('combobox', { name: /Antardasha/i });
      const submitButton = screen.getByRole('button', { name: /Analyze Selected Period/i });

      // Initially, AD select should be disabled
      expect(adSelect).toBeDisabled();
      expect(submitButton).toBeDisabled();

      // Select Jupiter MD
      fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });

      // AD select should now be enabled, but submit still disabled (no AD selected)
      expect(adSelect).not.toBeDisabled();
      expect(submitButton).toBeDisabled();

      // Select Saturn AD
      fireEvent.change(adSelect, { target: { value: 'ad_saturn' } });

      // Submit should now be enabled
      expect(submitButton).not.toBeDisabled();

      // Change MD to Saturn - AD should be cleared and submit disabled
      fireEvent.change(mdSelect, { target: { value: 'md_saturn' } });

      expect(adSelect).toHaveValue('');
      expect(submitButton).toBeDisabled();
    });

    it('SelectedPeriodSection: exposes accessible labels and supports keyboard selection/submission', async () => {
      const user = userEvent.setup();
      const dashPeriodOptions: ProductDashaPeriodOptions = {
        mahadashas: [{
          id: 'md_jupiter',
          planet: 'Jupiter',
          start: '2020-01-01T00:00:00.000Z',
          end: '2036-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'CURRENT',
          antardashas: [{
            id: 'ad_saturn',
            planet: 'Saturn',
            start: '2020-01-01T00:00:00.000Z',
            end: '2022-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'PAST'
          }]
        }],
        diagnostics: []
      };
      const onSelect = vi.fn();
      render(<SelectedPeriodSection dashPeriodOptions={dashPeriodOptions} onSelect={onSelect} />);

      const mdSelect = screen.getByRole('combobox', { name: 'Mahadasha (Major Period)' });
      const adSelect = screen.getByRole('combobox', { name: 'Antardasha (Sub-period)' });
      expect(mdSelect).toHaveAccessibleName('Mahadasha (Major Period)');
      expect(adSelect).toHaveAccessibleName('Antardasha (Sub-period)');

      await user.tab();
      expect(mdSelect).toHaveFocus();
      await user.selectOptions(mdSelect, 'md_jupiter');
      await user.tab();
      expect(adSelect).toHaveFocus();
      await user.selectOptions(adSelect, 'ad_saturn');
      await user.tab();
      await user.keyboard('{Enter}');
      expect(onSelect).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');
    });

    it('SelectedPeriodSection: announces empty options accessibly', () => {
      render(<SelectedPeriodSection dashPeriodOptions={{ mahadashas: [], diagnostics: [] }} onSelect={vi.fn()} />);
      expect(screen.getByText(/No selectable Dasha periods/)).toHaveAttribute('role', 'status');
      expect(screen.getByRole('combobox', { name: /Mahadasha/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
    });

    it('SelectedPeriodSection: disables invalid options while keeping their diagnostics visible', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
        mahadashas: [{
          id: 'md_invalid',
          planet: 'Mars',
          start: '2020-01-01T00:00:00.000Z',
          end: '2019-01-01T00:00:00.000Z',
          valid: false,
          diagnostics: ['INVALID_MAHADASHA_INTERVAL'],
          temporalRelation: 'UNKNOWN',
          antardashas: []
        }],
        diagnostics: []
      };
      render(<SelectedPeriodSection dashPeriodOptions={dashPeriodOptions} onSelect={vi.fn()} />);

      expect(screen.getByRole('option', { name: /Mars.*Invalid/ })).toBeDisabled();
      expect(screen.getByRole('alert', { name: 'Unavailable Dasha periods' }))
        .toHaveTextContent('INVALID_MAHADASHA_INTERVAL');
    });

    it('SelectedPeriodSection: revalidates against refreshed options before submit', () => {
      const initialOptions: ProductDashaPeriodOptions = {
        mahadashas: [{
          id: 'md_jupiter',
          planet: 'Jupiter',
          start: '2020-01-01T00:00:00.000Z',
          end: '2036-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'CURRENT',
          antardashas: [{
            id: 'ad_saturn',
            planet: 'Saturn',
            start: '2020-01-01T00:00:00.000Z',
            end: '2022-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'PAST'
          }]
        }],
        diagnostics: []
      };
      const onSelect = vi.fn();
      const { rerender } = render(
        <SelectedPeriodSection dashPeriodOptions={initialOptions} onSelect={onSelect} />
      );
      fireEvent.change(screen.getByRole('combobox', { name: /Mahadasha/i }), {
        target: { value: 'md_jupiter' }
      });
      fireEvent.change(screen.getByRole('combobox', { name: /Antardasha/i }), {
        target: { value: 'ad_saturn' }
      });

      rerender(<SelectedPeriodSection dashPeriodOptions={{ mahadashas: [], diagnostics: [] }} onSelect={onSelect} />);
      expect(screen.getByRole('combobox', { name: /Mahadasha/i })).toHaveValue('');
      expect(screen.getByRole('combobox', { name: /Antardasha/i })).toHaveValue('');
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: /Analyze Selected Period/i }));
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('SelectedPeriodSection: clears a selection when the options snapshot identity changes', () => {
      const firstSnapshot: ProductDashaPeriodOptions = {
        mahadashas: [{
          id: 'md_jupiter',
          planet: 'Jupiter',
          start: '2020-01-01T00:00:00.000Z',
          end: '2036-01-01T00:00:00.000Z',
          valid: true,
          diagnostics: [],
          temporalRelation: 'CURRENT',
          antardashas: [{
            id: 'ad_saturn',
            planet: 'Saturn',
            start: '2020-01-01T00:00:00.000Z',
            end: '2022-01-01T00:00:00.000Z',
            valid: true,
            diagnostics: [],
            temporalRelation: 'PAST'
          }]
        }],
        diagnostics: []
      };
      const refreshedSnapshot: ProductDashaPeriodOptions = {
        ...firstSnapshot,
        mahadashas: firstSnapshot.mahadashas.map((mahadasha) => ({
          ...mahadasha,
          start: '2021-01-01T00:00:00.000Z',
          antardashas: mahadasha.antardashas.map((antardasha) => ({
            ...antardasha,
            start: '2021-01-01T00:00:00.000Z'
          }))
        }))
      };
      const { rerender } = render(
        <SelectedPeriodSection dashPeriodOptions={firstSnapshot} onSelect={vi.fn()} />
      );
      fireEvent.change(screen.getByRole('combobox', { name: /Mahadasha/i }), {
        target: { value: 'md_jupiter' }
      });
      fireEvent.change(screen.getByRole('combobox', { name: /Antardasha/i }), {
        target: { value: 'ad_saturn' }
      });
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeEnabled();

      rerender(<SelectedPeriodSection dashPeriodOptions={refreshedSnapshot} onSelect={vi.fn()} />);

      expect(screen.getByRole('combobox', { name: /Mahadasha/i })).toHaveValue('');
      expect(screen.getByRole('combobox', { name: /Antardasha/i })).toHaveValue('');
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
    });

    it('SelectedPeriodSection: renders unknown diagnostic codes visibly', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
        mahadashas: [
          {
            id: 'md_venus',
            planet: 'Venus',
            start: '2020-01-01T00:00:00.000Z',
            end: '2040-01-01T00:00:00.000Z',
            valid: false,
            diagnostics: ['UNRECOGNIZED_PERIOD_ISSUE'],
            temporalRelation: 'UNKNOWN',
            antardashas: []
          }
        ],
        diagnostics: []
      };

      render(
        <SelectedPeriodSection
          dashPeriodOptions={dashPeriodOptions}
          onSelect={vi.fn()}
        />
      );

      const diagnostics = screen.getByRole('alert', { name: 'Unavailable Dasha periods' });
      expect(within(diagnostics).getAllByText('UNRECOGNIZED_PERIOD_ISSUE').length).toBeGreaterThan(0);
    });

    it('SelectedPeriodSection: announces invalid-period explanations and codes accessibly', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
        mahadashas: [
          {
            id: 'md_venus',
            planet: 'Venus',
            start: '2020-01-01T00:00:00.000Z',
            end: '2040-01-01T00:00:00.000Z',
            valid: false,
            diagnostics: ['INVALID_MAHADASHA_INTERVAL'],
            temporalRelation: 'UNKNOWN',
            antardashas: []
          }
        ],
        diagnostics: []
      };

      render(
        <SelectedPeriodSection
          dashPeriodOptions={dashPeriodOptions}
          onSelect={vi.fn()}
        />
      );

      const diagnostics = screen.getByRole('alert', { name: 'Unavailable Dasha periods' });
      expect(diagnostics).toHaveTextContent('Invalid Mahadasha time interval');
      expect(diagnostics).toHaveTextContent('INVALID_MAHADASHA_INTERVAL');
    });

    it('SelectedPeriodSection: valid submit calls onSelect with exact canonical IDs', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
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
      };

      const onSelect = vi.fn();
      render(
        <SelectedPeriodSection
          dashPeriodOptions={dashPeriodOptions}
          onSelect={onSelect}
        />
      );

      const mdSelect = screen.getByRole('combobox', { name: /Mahadasha/i });
      const adSelect = screen.getByRole('combobox', { name: /Antardasha/i });
      const submitButton = screen.getByRole('button', { name: /Analyze Selected Period/i });

      fireEvent.change(mdSelect, { target: { value: 'md_jupiter' } });
      fireEvent.change(adSelect, { target: { value: 'ad_saturn' } });
      fireEvent.click(submitButton);

      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith('md_jupiter', 'ad_saturn');
    });

    it('SelectedPeriodSection: with isSubmitting, selects and button disabled, status announces "Analyzing"', () => {
      const dashPeriodOptions: ProductDashaPeriodOptions = {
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
      };

      const onSelect = vi.fn();
      render(
        <SelectedPeriodSection
          dashPeriodOptions={dashPeriodOptions}
          onSelect={onSelect}
          isSubmitting={true}
        />
      );

      const mdSelect = screen.getByRole('combobox', { name: /Mahadasha/i });
      const adSelect = screen.getByRole('combobox', { name: /Antardasha/i });
      const submitButton = screen.getByRole('button', { name: /Analyzing the selected period/i });

      // Selects should be disabled by fieldset
      expect(mdSelect).toBeDisabled();
      expect(adSelect).toBeDisabled();

      // Button should be disabled and show submitting state
      expect(submitButton).toBeDisabled();
      expect(submitButton).toHaveAttribute('aria-busy', 'true');

      // Live region should announce "Analyzing"
      const statusRegion = screen.getByRole('status');
      expect(statusRegion).toHaveTextContent('Analyzing the selected period…');
    });

    it('SelectedPeriodSection: retains the selection when a new options object arrives under the same analysis identity', () => {
      const options = makePeriodOptions();
      const onSelect = vi.fn();
      const { rerender } = render(
        <SelectedPeriodSection
          dashPeriodOptions={options}
          selectionContextId="analysis-1"
          onSelect={onSelect}
        />
      );
      selectValidPeriod();
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeEnabled();

      // Same analysis identity, new options object reference.
      rerender(
        <SelectedPeriodSection
          dashPeriodOptions={{ ...options, mahadashas: options.mahadashas.map((md) => ({ ...md })) }}
          selectionContextId="analysis-1"
          onSelect={onSelect}
        />
      );

      expect(screen.getByRole('combobox', { name: /Mahadasha/i })).toHaveValue('md_jupiter');
      expect(screen.getByRole('combobox', { name: /Antardasha/i })).toHaveValue('ad_saturn');
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeEnabled();
    });

    it('SelectedPeriodSection: clears the selection when the analysis identity changes', () => {
      const options = makePeriodOptions();
      const { rerender } = render(
        <SelectedPeriodSection
          dashPeriodOptions={options}
          selectionContextId="analysis-1"
          onSelect={vi.fn()}
        />
      );
      selectValidPeriod();
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeEnabled();

      rerender(
        <SelectedPeriodSection
          dashPeriodOptions={options}
          selectionContextId="analysis-2"
          onSelect={vi.fn()}
        />
      );

      expect(screen.getByRole('combobox', { name: /Mahadasha/i })).toHaveValue('');
      expect(screen.getByRole('combobox', { name: /Antardasha/i })).toHaveValue('');
      expect(screen.getByRole('button', { name: /Analyze Selected Period/i })).toBeDisabled();
    });

    it('SelectedPeriodSection: blocks submit when refreshed options invalidate the retained selection', () => {
      const options = makePeriodOptions();
      const onSelect = vi.fn();
      const { rerender } = render(
        <SelectedPeriodSection
          dashPeriodOptions={options}
          selectionContextId="analysis-1"
          onSelect={onSelect}
        />
      );
      selectValidPeriod();

      const invalidated: ProductDashaPeriodOptions = {
        ...options,
        mahadashas: options.mahadashas.map((md) => ({
          ...md,
          antardashas: md.antardashas.map((ad) =>
            ad.id === 'ad_saturn' ? { ...ad, valid: false, diagnostics: ['INVALID_ANTARDASHA_INTERVAL'] } : ad
          )
        }))
      };
      rerender(
        <SelectedPeriodSection
          dashPeriodOptions={invalidated}
          selectionContextId="analysis-1"
          onSelect={onSelect}
        />
      );

      const submitButton = screen.getByRole('button', { name: /Analyze Selected Period/i });
      expect(submitButton).toBeDisabled();
      fireEvent.click(submitButton);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it('SelectedPeriodSection: blocks resubmission while a submission is in progress', () => {
      const onSelect = vi.fn();
      render(
        <SelectedPeriodSection
          dashPeriodOptions={makePeriodOptions()}
          selectionContextId="analysis-1"
          onSelect={onSelect}
          isSubmitting={true}
        />
      );

      const submitButton = screen.getByRole('button', { name: /Analyzing the selected period/i });
      expect(submitButton).toBeDisabled();
      fireEvent.click(submitButton);
      expect(onSelect).not.toHaveBeenCalled();
    });

    it.each([
      ['a valid interval', { start: '2020-01-01T00:00:00.000Z', end: '2022-01-01T00:00:00.000Z' }, 'Elapsed duration: 731 days'],
      ['equal start and end', { start: '2020-01-01T00:00:00.000Z', end: '2020-01-01T00:00:00.000Z' }, 'Elapsed duration: 0 days'],
      ['end before start', { start: '2022-01-01T00:00:00.000Z', end: '2020-01-01T00:00:00.000Z' }, 'Date unavailable'],
      ['an invalid date', { start: 'not-a-date', end: '2022-01-01T00:00:00.000Z' }, 'Date unavailable'],
      ['a missing date', { start: '', end: '2022-01-01T00:00:00.000Z' }, 'Date unavailable'],
      ['a fractional-day interval', { start: '2020-01-01T00:00:00.000Z', end: '2020-01-02T12:00:00.000Z' }, 'Elapsed duration: 1.5 days']
    ])('renders elapsed duration for %s', (_label, interval, expected) => {
      const base = makeSynthesis();
      const synthesis = {
        ...base,
        period: { ...base.period, interval }
      };
      render(<SelectedPeriodReport synthesis={synthesis} />);
      expect(screen.getByText(expected)).toBeInTheDocument();
    });

    it('disables the copy control and skips the clipboard when the period ID is empty', () => {
      const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      const writeText = vi.fn().mockResolvedValue(undefined);
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        const base = makeSynthesis();
        const synthesis = {
          ...base,
          period: { ...base.period, selectedPeriodId: '' }
        };
        render(<SelectedPeriodReport synthesis={synthesis} />);
        openTechnicalEvidence();

        const copyButton = screen.getByRole('button', { name: 'Copy ID' });
        expect(copyButton).toBeDisabled();
        fireEvent.click(copyButton);
        expect(writeText).not.toHaveBeenCalled();
      } finally {
        if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
        else Reflect.deleteProperty(navigator, 'clipboard');
      }
    });

    it('resets copy feedback when the selected period ID changes', async () => {
      const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
      const writeText = vi.fn().mockResolvedValue(undefined);
      try {
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        const first = makeSynthesis();
        const second = makeSynthesis({
          period: { ...first.period, selectedPeriodId: 'other-period-id' }
        });
        const { rerender } = render(<SelectedPeriodReport synthesis={first} />);
        openTechnicalEvidence();
        fireEvent.click(screen.getByRole('button', { name: 'Copy ID' }));
        await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Period ID copied'));

        rerender(<SelectedPeriodReport synthesis={second} />);
        expect(screen.getByRole('status')).not.toHaveTextContent('Period ID copied');
      } finally {
        if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
        else Reflect.deleteProperty(navigator, 'clipboard');
      }
    });

    it('truncates the period ID visually while exposing the full value', () => {
      render(<SelectedPeriodReport synthesis={makeSynthesis()} />);
      openTechnicalEvidence();

      const idElement = screen.getByText('md-jupiter-2020-2036_ad-saturn-2020-2022');
      expect(idElement).toHaveAttribute('title', 'md-jupiter-2020-2036_ad-saturn-2020-2022');
      expect(idElement.className).toContain('truncate');
    });

    it('renders the match basis through enum labels', () => {
      const base = makeSynthesis();
      const synthesis = {
        ...base,
        career: {
          ...base.career,
          expressions: [{
            expressionRefKey: 'CAREER_EXPR_1',
            status: 'ACTIVATES',
            linkedLevels: ['MD' as const],
            qualificationBasis: 'CANONICAL_STATUS' as const,
            matchBasis: 'UNAMBIGUOUS' as const,
            diagnostics: [],
            expressionEvidenceIds: [],
            qualifiedEvidenceIds: [],
            unqualifiedEvidenceIds: [],
            mdDashaEvidenceIds: [],
            adDashaEvidenceIds: [],
            expressionSource: 'CALLER' as const
          }]
        }
      };
      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      expect(screen.getByText(/Match: Unambiguous/)).toBeInTheDocument();
      expect(screen.queryByText(/selectedPeriodReport\.match/)).not.toBeInTheDocument();
    });

    it('falls back safely for an unrecognized match basis value', () => {
      const base = makeSynthesis();
      const synthesis = {
        ...base,
        career: {
          ...base.career,
          expressions: [{
            expressionRefKey: 'CAREER_EXPR_1',
            status: 'ACTIVATES',
            linkedLevels: ['MD' as const],
            qualificationBasis: 'CANONICAL_STATUS' as const,
            matchBasis: 'FUTURE_BASIS' as 'UNAMBIGUOUS',
            diagnostics: [],
            expressionEvidenceIds: [],
            qualifiedEvidenceIds: [],
            unqualifiedEvidenceIds: [],
            mdDashaEvidenceIds: [],
            adDashaEvidenceIds: [],
            expressionSource: 'CALLER' as const
          }]
        }
      };
      render(<SelectedPeriodReport synthesis={synthesis} />);
      openTechnicalEvidence();

      // Never renders the constructed raw key; the enum fallback shows the value.
      expect(screen.queryByText(/selectedPeriodReport\.match/)).not.toBeInTheDocument();
      expect(screen.getByText(/Match: FUTURE_BASIS/)).toBeInTheDocument();
    });
  });
});
