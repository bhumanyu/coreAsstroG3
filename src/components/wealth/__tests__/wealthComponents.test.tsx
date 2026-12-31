import { WealthLifecycleSection } from '../WealthLifecycleSection';
import { selectWealthViewModel } from '../../../product/analysis/wealthViewModel';
import { createProductAnalysis } from '../../../product/analysis/__tests__/testHelpers';
import { wealthTransitMissingKey } from '../wealthFormat';
import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import i18n from '../../../i18n/i18n';
import { buildUserFacingAssessment, ENGLISH_USER_FACING_COPY } from '../../../product/life-analysis/userFacingInterpretation';
import {
  WealthHero,
  WealthOverallSection,
  WealthDimensionsSection,
  WealthD2Section,
  WealthDashaSection,
  WealthTransitSection,
  WealthSpeculativeRiskSection,
  WealthQualificationsSection,
  WealthEvidenceSection,
  WealthConclusionSection
} from '../index';
import { WealthDimensionCard } from '../WealthDimensionCard';
import type {
  WealthHeroViewModel,
  WealthOverallViewModel,
  WealthDimensionsViewModel,
  WealthD2ViewModel,
  WealthDashaViewModel,
  WealthTransitViewModel,
  WealthSpeculativePropensityViewModel,
  WealthRiskAndSuitabilityViewModel,
  WealthQualificationViewModel,
  WealthEvidenceViewModel,
  WealthConclusionViewModel
} from '../../../product/analysis/wealthViewModel';

describe('Wealth Section Components Suite (P-UI-05)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  describe('WealthHero', () => {
    it('renders heading, chart sign chips, confidence, and notice badge', () => {
      const hero: WealthHeroViewModel = {
        ascendantSign: 'Taurus',
        moonSign: 'Cancer',
        sunSign: 'Aries',
        moonNakshatra: 'Pushya',
        status: 'READY',
        confidence: 'HIGH',
        warnings: [
          {
            domain: 'WEALTH',
            code: 'WARN_1',
            severity: 'INFO',
            message: 'Sample wealth advisory'
          }
        ]
      };

      render(<WealthHero hero={hero} />);

      expect(screen.getByText('Wealth & Financial Prosperity')).toBeInTheDocument();
      expect(screen.getByText('Taurus')).toBeInTheDocument();
      expect(screen.getByText('Cancer')).toBeInTheDocument();
      expect(screen.getByText('Aries')).toBeInTheDocument();
      expect(screen.getByText('Pushya')).toBeInTheDocument();
      expect(screen.getByText('High Confidence')).toBeInTheDocument();
      expect(screen.getByText('1 Notice')).toBeInTheDocument();
    });
  });

  describe('WealthOverallSection', () => {
    it('renders promise, status, and confidence as three separate dimensions', () => {
      const overall: WealthOverallViewModel = {
        promise: 'STRONG',
        status: 'MIXED',
        confidence: 'HIGH',
        headline: 'Dynamic Financial Inflow',
        statement: 'Solid foundation with fluctuating expenditures.'
      };

      render(<WealthOverallSection overall={overall} />);

      expect(screen.getByText('Natal Wealth Foundation & Overall Status')).toBeInTheDocument();
      // Strong (Promise)
      expect(screen.getAllByText('Strong').length).toBeGreaterThanOrEqual(1);
      // Mixed (Status)
      expect(screen.getAllByText('Mixed').length).toBeGreaterThanOrEqual(1);
      // High Confidence (Confidence)
      expect(screen.getAllByText('High Confidence').length).toBeGreaterThanOrEqual(1);

      expect(screen.getByText('Dynamic Financial Inflow')).toBeInTheDocument();
      expect(
        screen.getByText('Solid foundation with fluctuating expenditures.')
      ).toBeInTheDocument();
    });
  });

  describe('WealthDimensionsSection', () => {
    it('localizes insufficient dimension status in Hindi instead of showing the enum value', async () => {
      await i18n.changeLanguage('hi');
      render(
        <WealthDimensionCard
          dimension={{
            id: 'ACCUMULATION',
            label: 'संचय',
            houseLabel: '2H',
            status: 'INSUFFICIENT_DATA'
          }}
        />
      );

      expect(screen.getByText('अपर्याप्त डेटा')).toBeInTheDocument();
      expect(screen.queryByText('INSUFFICIENT_DATA')).not.toBeInTheDocument();
    });

    it('renders all four dimensions with house labels and statements', () => {
      const dimensions: WealthDimensionsViewModel = {
        accumulation: {
          id: 'ACCUMULATION',
          label: 'Accumulation',
          houseLabel: '2nd House (Astrological accumulation indication)',
          status: 'STRONGLY_SUPPORTED',
          statement: '2nd lord Jupiter exalted in Cancer.'
        },
        gains: {
          id: 'GAINS',
          label: 'Gains & Inflow',
          houseLabel: '11th House (Astrological gains indication)',
          status: 'SUPPORTED',
          statement: '11th lord situated in 10th house.'
        },
        fortune: {
          id: 'FORTUNE',
          label: 'Fortune & Luck',
          houseLabel: '9th House (Lakshmi Sthana & Prosperity)',
          status: 'STRONGLY_SUPPORTED',
          statement: '9th lord in mutual aspect with lagna lord.'
        },
        speculation: {
          id: 'SPECULATION',
          label: 'Speculation & Venture',
          houseLabel: '5th House (Astrological speculation indication)',
          status: 'CHALLENGED',
          statement: '5th house influenced by Rahu.'
        },
        items: []
      };
      // Populate items
      (dimensions as any).items = [
        dimensions.accumulation,
        dimensions.gains,
        dimensions.fortune,
        dimensions.speculation
      ];

      render(<WealthDimensionsSection dimensions={dimensions} />);

      expect(screen.getByText('Astrological Wealth Indicators')).toBeInTheDocument();
      expect(screen.getByText(
        'Chart-derived indications only; not verified income, savings, assets, or investment facts.'
      )).toBeInTheDocument();
      expect(screen.getByText('Accumulation')).toBeInTheDocument();
      expect(screen.getByText('2nd House (Astrological accumulation indication)')).toBeInTheDocument();
      expect(screen.getByText('2nd lord Jupiter exalted in Cancer.')).toBeInTheDocument();

      expect(screen.getByText('Gains & Inflow')).toBeInTheDocument();
      expect(screen.getByText('11th House (Astrological gains indication)')).toBeInTheDocument();

      expect(screen.getByText('Fortune & Luck')).toBeInTheDocument();
      expect(screen.getByText('9th House (Lakshmi Sthana & Prosperity)')).toBeInTheDocument();

      expect(screen.getByText('Speculation & Venture')).toBeInTheDocument();
      expect(screen.getByText('5th House (Astrological speculation indication)')).toBeInTheDocument();
      expect(screen.getByText('5th house influenced by Rahu.')).toBeInTheDocument();
    });
  });

  describe('WealthD2Section — canonical availability projection', () => {
    it.each([
      ['CONFIRMS', 'Confirms'],
      ['PARTIALLY_CONFIRMS', 'Partially Confirms'],
      ['MODIFIES', 'Modifies'],
      ['CONFLICTS', 'Conflicts'],
      ['UNAVAILABLE', 'Unavailable']
    ])('renders canonical %s as %s without a component-level override', (relationship, label) => {
      const d2: WealthD2ViewModel = {
        relationship,
        statement: relationship === 'UNAVAILABLE'
          ? 'D2 calculation and interpretation have not passed independent validation.'
          : 'Canonical product-analysis D2 relationship.'
      };

      render(<WealthD2Section d2={d2} />);
      expect(screen.getByText('Hora (D2) Divisional Alignment')).toBeInTheDocument();
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(d2.statement!)).toBeInTheDocument();
    });
  });

  describe('WealthDashaSection', () => {
    it('renders MD, AD, and PD period cards in hierarchical order', () => {
      const dasha: WealthDashaViewModel = {
        status: 'AVAILABLE',
        currentActivation: 'Jupiter MD with Saturn AD active.',
        periods: [
          {
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: ['ev_md'],
            statement: 'Jupiter Mahadasha establishes expansion.'
          },
          {
            level: 'AD',
            planet: 'Saturn',
            role: 'MODIFIER',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: ['ev_ad'],
            statement: 'Saturn Antardasha consolidates assets.'
          },
          {
            level: 'PD',
            planet: 'Mercury',
            role: 'REFINEMENT',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: ['ev_pd'],
            statement: 'Mercury Pratyantardasha triggers trading liquidity.'
          }
        ]
      };

      render(<WealthDashaSection dasha={dasha} />);

      expect(screen.getByText('Wealth Timing & Vimshottari Dasha Hierarchy')).toBeInTheDocument();
      expect(screen.getByText('Available')).toBeInTheDocument();
      expect(screen.getByText('Jupiter MD with Saturn AD active.')).toBeInTheDocument();
      expect(screen.getByText('Jupiter')).toBeInTheDocument();
      expect(screen.getByText('Saturn')).toBeInTheDocument();
      expect(screen.getByText('Mercury')).toBeInTheDocument();
      expect(screen.getByText('Mahadasha (MD)')).toBeInTheDocument();
      expect(screen.getByText('Antardasha (AD)')).toBeInTheDocument();
      expect(screen.getByText('Pratyantardasha (PD)')).toBeInTheDocument();
    });

    it('renders partial wealth dasha timing as partial rather than unavailable', () => {
      const dasha: WealthDashaViewModel = {
        status: 'PARTIAL',
        currentActivation: 'Jupiter MD with Saturn AD active.',
        periods: [
          {
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: ['ev_md'],
            statement: 'Jupiter Mahadasha establishes expansion.'
          },
          {
            level: 'AD',
            planet: 'Saturn',
            role: 'MODIFIER',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: ['ev_ad'],
            statement: 'Saturn Antardasha consolidates assets.'
          }
        ]
      };

      render(<WealthDashaSection dasha={dasha} />);

      expect(screen.getByText('Partial')).toBeInTheDocument();
      expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
      expect(screen.getByText('Jupiter')).toBeInTheDocument();
      expect(screen.getByText('Saturn')).toBeInTheDocument();
      expect(screen.queryByText('Pratyantardasha (PD)')).not.toBeInTheDocument();
    });

    it('renders unavailable fallback when dasha status is UNAVAILABLE', () => {
      const dasha: WealthDashaViewModel = {
        status: 'UNAVAILABLE',
        periods: []
      };

      render(<WealthDashaSection dasha={dasha} />);

      expect(screen.getByText('Unavailable')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Vimshottari dasha timing calculations are currently unavailable for this wealth analysis.'
        )
      ).toBeInTheDocument();
    });
  });

  describe('WealthTransitSection', () => {
    it('renders transit effect and statement when AVAILABLE', () => {
      const transit: WealthTransitViewModel = {
        status: 'AVAILABLE',
        effect: 'TRIGGER',
        statement: 'Jupiter transiting 11th house activates substantial financial inflows.'
      };

      render(<WealthTransitSection transit={transit} />);

      expect(screen.getByText('Planetary Transits (Gochara)')).toBeInTheDocument();
      expect(screen.getByText('Effect: Trigger')).toBeInTheDocument();
      expect(
        screen.getByText('Jupiter transiting 11th house activates substantial financial inflows.')
      ).toBeInTheDocument();
    });

    it('renders unavailable fallback when transit status is UNAVAILABLE', () => {
      const transit: WealthTransitViewModel = {
        status: 'UNAVAILABLE',
        effect: 'UNAVAILABLE',
        statement: 'Transit data calculation not available'
      };

      render(<WealthTransitSection transit={transit} />);

      expect(screen.getByText('Transit data calculation not available')).toBeInTheDocument();
    });
  });

  describe('WealthSpeculativeRiskSection — C03 separation', () => {
    const riskAndSuitability: WealthRiskAndSuitabilityViewModel = {
      actualExposure: 'UNAVAILABLE',
      tradingHistory: 'UNAVAILABLE',
      suitability: 'UNAVAILABLE',
      suitabilityReason: 'No separately governed suitability model is approved.'
    };

    it.each([
      ['VERY_STRONG', 'Very strong indication'],
      ['STRONG', 'Strong indication'],
      ['MODERATE', 'Moderate indication'],
      ['MIXED', 'Mixed indication'],
      ['CHALLENGED', 'Challenged indication'],
      ['INSUFFICIENT_DATA', 'Insufficient data']
    ] as const)('renders propensity %s as %s', (status, label) => {
      const speculativePropensity: WealthSpeculativePropensityViewModel = {
        status,
        label,
        source: 'ASTROLOGICAL_INDICATION',
        adviceAvailable: false,
        description: 'Chart-derived indication only.'
      };
      const { unmount } = render(
        <WealthSpeculativeRiskSection
          speculativePropensity={speculativePropensity}
          riskAndSuitability={riskAndSuitability}
        />
      );
      expect(screen.getByText('Astrological Speculative Propensity')).toBeInTheDocument();
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(/not inferred from the chart/)).toBeInTheDocument();
      expect(
        screen.getByText((_, el) => el?.tagName === 'P' && el.textContent?.includes('Actual exposure'))
      ).toBeInTheDocument();
      expect(
        screen.getByText((_, el) => el?.tagName === 'P' && el.textContent?.includes('Trading history'))
      ).toBeInTheDocument();
      expect(
        screen.getByText((_, el) => el?.tagName === 'P' && el.textContent?.includes('Suitability'))
      ).toBeInTheDocument();
      expect(screen.queryByText(/investments recommended/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/risk profile|market exposure profile/i)).not.toBeInTheDocument();
      unmount();
    });
  });

  describe('WealthQualificationsSection', () => {
    it('renders qualifications list with severity badges', () => {
      const qualifications: WealthQualificationViewModel[] = [
        {
          type: 'EXPENDITURE_PRESSURE',
          severity: 'HIGH',
          description: 'Mars in 12th house elevates expenditure volatility.'
        }
      ];

      render(<WealthQualificationsSection qualifications={qualifications} />);

      expect(screen.getByText('Qualifications & Modifiers')).toBeInTheDocument();
      expect(screen.getByText('EXPENDITURE_PRESSURE')).toBeInTheDocument();
      expect(screen.getByText('High Severity')).toBeInTheDocument();
      expect(
        screen.getByText('Mars in 12th house elevates expenditure volatility.')
      ).toBeInTheDocument();
    });
  });

  describe('WealthEvidenceSection', () => {
    it('renders evidence cards and wires onOpenReasoning', () => {
      const onOpenReasoning = vi.fn();
      const evidence: WealthEvidenceViewModel[] = [
        {
          id: 'ev_dhana_1',
          title: 'Exalted 2nd Lord',
          roleLabel: 'Primary factor',
          directionLabel: 'Supportive',
          explanation: 'Jupiter exalted in 7th house Kendra creating strong Dhana Yoga.',
          sourceLabel: 'WEALTH_ENGINE',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          ruleId: 'RULE_DHANA_YOGA',
          derivedFromIds: ['natal_jupiter'],
          technical: {
            id: 'ev_dhana_1',
            ruleId: 'RULE_DHANA_YOGA',
            source: 'WEALTH_ENGINE',
            direction: 'SUPPORT',
            role: 'PRIMARY',
            statement: 'Jupiter exalted in 7th house Kendra creating strong Dhana Yoga.',
            derivedFromIds: ['natal_jupiter']
          }
        }
      ];

      render(
        <WealthEvidenceSection evidence={evidence} onOpenReasoning={onOpenReasoning} />
      );

      expect(screen.getByText('Evidential Reasoning Provenance')).toBeInTheDocument();
      expect(screen.getByText('Exalted 2nd Lord')).toBeInTheDocument();
      expect(screen.getByText('Primary Driver')).toBeInTheDocument();
      expect(screen.getByText('Supporting')).toBeInTheDocument();

      const btn = screen.getByRole('button', { name: /explore reasoning graph/i });
      fireEvent.click(btn);
      expect(onOpenReasoning).toHaveBeenCalledTimes(1);
    });
  });

  describe('WealthConclusionSection', () => {
    it('renders "Integrated Wealth Synthesis" title ONLY when integratedSynthesisAvailable is true', () => {
      const conclusion: WealthConclusionViewModel = {
        headline: 'Prosperous Trajectory',
        statement: 'Strong long-term accumulation potential.',
        confidence: 'HIGH',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 3,
        supportingEvidenceCount: 4,
        challengingEvidenceCount: 1,
        primaryDriverCount: 3,
        supportingFactorCount: 4,
        challengingFactorCount: 1
      };

      render(<WealthConclusionSection conclusion={conclusion} />);

      expect(screen.getByText('Integrated Wealth Synthesis')).toBeInTheDocument();
      expect(screen.getByText('Prosperous Trajectory')).toBeInTheDocument();
      expect(screen.getByText('Primary Drivers')).toBeInTheDocument();
      expect(screen.getByText('Supporting Factors')).toBeInTheDocument();
      expect(screen.getByText('Challenging Factors')).toBeInTheDocument();
    });

    it('renders the structured, user-facing assessment axes without technical identifiers', () => {
      const assessment = buildUserFacingAssessment({
        overallStatus: 'MIXED',
        natalStrength: 'STRONG',
        dashaDirection: 'SUPPORT',
        timingStatus: 'INSUFFICIENT_DATA',
        confidence: 'MEDIUM',
        details: [
          { label: 'ACCUMULATION', status: 'STRONG' },
          { label: 'GAINS', status: 'CHALLENGED' },
          { label: 'FORTUNE', status: 'MIXED' },
          { label: 'SPECULATION', status: 'INSUFFICIENT_DATA' }
        ],
        copy: ENGLISH_USER_FACING_COPY
      });
      const conclusion: WealthConclusionViewModel = {
        headline: 'Mixed Wealth Outlook',
        statement: assessment.summary,
        assessment,
        confidence: 'MEDIUM',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 2,
        supportingEvidenceCount: 2,
        challengingEvidenceCount: 1,
        primaryDriverCount: 2,
        supportingFactorCount: 2,
        challengingFactorCount: 1
      };

      render(<WealthConclusionSection conclusion={conclusion} />);

      expect(screen.getByRole('region', { name: assessment.detailsLabel })).toBeInTheDocument();
      expect(screen.getByText(assessment.foundation.title)).toBeInTheDocument();
      expect(screen.getByText(assessment.dashaSupport.title)).toBeInTheDocument();
      expect(screen.getByText(assessment.timing.title)).toBeInTheDocument();
      expect(screen.getByText(i18n.t('wealth:presentation.assessmentConfidence'))).toBeInTheDocument();
      expect(screen.getByText('Accumulation')).toBeInTheDocument();
      expect(screen.getByText('Gains')).toBeInTheDocument();
      expect(screen.getByText('Fortune')).toBeInTheDocument();
      expect(screen.getByText('Speculation')).toBeInTheDocument();
      expect(screen.queryByText(/CW-05|WEALTH_[A-Z0-9_]+|ruleId/i)).not.toBeInTheDocument();
    });

    it('renders "Wealth Conclusion" title when integratedSynthesisAvailable is false', () => {
      const conclusion: WealthConclusionViewModel = {
        headline: 'Preliminary Wealth Reading',
        statement: 'Basic natal indicators available.',
        confidence: 'MEDIUM',
        integratedSynthesisAvailable: false,
        primaryEvidenceCount: 1,
        supportingEvidenceCount: 1,
        challengingEvidenceCount: 0,
        primaryDriverCount: 1,
        supportingFactorCount: 1,
        challengingFactorCount: 0
      };

      render(<WealthConclusionSection conclusion={conclusion} />);

      expect(screen.getByText('Wealth Conclusion')).toBeInTheDocument();
      expect(screen.queryByText('Integrated Wealth Synthesis')).not.toBeInTheDocument();
    });

    it('renders the assessment region for partial coverage and omits it when assessment is absent', () => {
      const partialAssessment = buildUserFacingAssessment({
        overallStatus: 'MIXED',
        natalStrength: 'STRONG',
        dashaDirection: 'SUPPORT',
        timingStatus: 'PARTIALLY_ACTIVE',
        confidence: 'LOW',
        details: [
          { label: 'ACCUMULATION', status: 'INSUFFICIENT_DATA' },
          { label: 'GAINS', status: 'SUPPORTED' }
        ],
        copy: ENGLISH_USER_FACING_COPY
      });
      const partial: WealthConclusionViewModel = {
        headline: 'PARTIAL Wealth Reading',
        statement: partialAssessment.summary,
        assessment: partialAssessment,
        confidence: 'LOW',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 0,
        supportingEvidenceCount: 0,
        challengingEvidenceCount: 0,
        primaryDriverCount: 0,
        supportingFactorCount: 0,
        challengingFactorCount: 0
      };

      const { unmount: unmountPartial } = render(<WealthConclusionSection conclusion={partial} />);
      expect(
        screen.getByRole('region', { name: partialAssessment.detailsLabel })
      ).toBeInTheDocument();
      expect(screen.getByText(partialAssessment.timing.label)).toBeInTheDocument();
      expect(screen.getByText(partialAssessment.timing.explanation)).toBeInTheDocument();
      unmountPartial();

      const absent: WealthConclusionViewModel = {
        headline: 'Legacy Wealth Reading',
        statement: 'Legacy persisted view model.',
        confidence: 'MEDIUM',
        assessment: undefined,
        integratedSynthesisAvailable: false,
        primaryEvidenceCount: 0,
        supportingEvidenceCount: 0,
        challengingEvidenceCount: 0,
        primaryDriverCount: 0,
        supportingFactorCount: 0,
        challengingFactorCount: 0
      };
      const { unmount } = render(<WealthConclusionSection conclusion={absent} />);
      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      unmount();

      const unavailable: WealthConclusionViewModel = {
        ...absent,
        headline: 'UNAVAILABLE Wealth Reading'
      };
      const { unmount: unmountUnavailable } = render(
        <WealthConclusionSection conclusion={unavailable} />
      );
      expect(screen.queryByRole('region')).not.toBeInTheDocument();
      unmountUnavailable();
    });

    it('invokes onOpenReasoning when "Trace Full Evidential Reasoning" is clicked', () => {
      const onOpenReasoning = vi.fn();
      const conclusion: WealthConclusionViewModel = {
        headline: 'Prosperous Trajectory',
        statement: 'Strong accumulation.',
        confidence: 'HIGH',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 2,
        supportingEvidenceCount: 2,
        challengingEvidenceCount: 0,
        primaryDriverCount: 2,
        supportingFactorCount: 2,
        challengingFactorCount: 0
      };

      render(
        <WealthConclusionSection conclusion={conclusion} onOpenReasoning={onOpenReasoning} />
      );

      const btn = screen.getByRole('button', { name: /trace full evidential reasoning/i });
      fireEvent.click(btn);
      expect(onOpenReasoning).toHaveBeenCalledTimes(1);
    });
  });
});

it.each(['CONDITIONAL', 'PARTIAL'] as const)('R-05 retains supplied %s Dasha periods and dates', status => {
  render(<WealthDashaSection dasha={{ status, periods: [{
    level: 'MD', planet: 'Jupiter', role: 'PRIMARY', direction: 'MIXED', effect: 'CHALLENGES',
    evidenceIds: [], start: '2025-01-01', end: '2026-01-01', statement: 'Supplied period context.'
  }] }} />);
  expect(screen.getByText(i18n.t('enums:productAvailability.' + status))).toBeInTheDocument();
  expect(screen.queryByText(i18n.t('wealth:ui.dasha.unavailableMessage'))).toBeNull();
  expect(screen.getByText('Jupiter')).toBeInTheDocument();
  expect(screen.getByText(/Jan 1, 2025.*Jan 1, 2026/)).toBeInTheDocument();
  expect(screen.getByText('Supplied period context.')).toBeInTheDocument();
  expect(screen.queryByText('Active Window')).toBeNull();
});

describe('WB-T04 transit availability and effect', () => {
  it.each(['AVAILABLE', 'PARTIAL', 'CONDITIONAL', 'UNAVAILABLE'] as const)('preserves %s with every effect', status => {
    for (const effect of ['TRIGGER','MODIFIER','CHALLENGE','NO_MATERIAL_TRIGGER','UNKNOWN','INSUFFICIENT_DATA','UNAVAILABLE'] as const) {
      const { unmount } = render(<WealthTransitSection transit={{ status, effect }} />);
      expect(screen.getByText(/^Availability:/)).toBeInTheDocument();
      if (status === 'UNAVAILABLE') expect(screen.queryByText(/^Effect:/)).toBeNull();
      else expect(screen.getByText(/^Effect:/)).toBeInTheDocument();
      expect(screen.queryByText(/Active planetary transits evaluated/)).toBeNull();
      unmount();
    }
  });
  it('qualifies a supplied unavailable statement', () => {
    render(<WealthTransitSection transit={{ status: 'UNAVAILABLE', effect: 'TRIGGER', statement: 'Supplied context.' }} />);
    expect(screen.getByRole('group', { name: 'Provided context' })).toHaveTextContent('Supplied context.');
    expect(screen.queryByText(/^Effect:/)).toBeNull();
  });
});

describe('UI-06B focused review regressions', () => {
  beforeEach(async () => { await i18n.changeLanguage('en'); });

  it.each(['STRONGLY_CONFIRMS', 'garbage'] as const)('R-02/R-07 unknown D2 relationship %s is not evaluated', relationship => {
    render(<WealthD2Section d2={{ relationship, statement: 'Supplied context.' }} />);
    expect(screen.getByText(i18n.t('wealth:ui.d2.unavailable'))).toBeInTheDocument();
    expect(screen.queryByText(i18n.t('wealth:ui.d2.evaluated'))).toBeNull();
    expect(screen.queryByText(relationship)).toBeNull();
    expect(screen.getByRole('group', { name: i18n.t('wealth:d2.providedContext') })).toHaveTextContent('Supplied context.');
  });

  it.each([
    ['UNAVAILABLE', 'TRIGGER', 'ui.transit.unavailable'],
    ['UNAVAILABLE', 'NO_MATERIAL_TRIGGER', 'ui.transit.unavailable'],
    ['UNAVAILABLE', 'UNAVAILABLE', 'ui.transit.unavailable'],
    ['PARTIAL', 'TRIGGER', 'ui.transit.missing.partial'],
    ['PARTIAL', 'NO_MATERIAL_TRIGGER', 'ui.transit.missing.partial'],
    ['PARTIAL', 'UNAVAILABLE', 'ui.transit.missing.partial'],
    ['CONDITIONAL', 'TRIGGER', 'ui.transit.missing.conditional'],
    ['CONDITIONAL', 'NO_MATERIAL_TRIGGER', 'ui.transit.missing.conditional'],
    ['CONDITIONAL', 'UNAVAILABLE', 'ui.transit.missing.conditional'],
    ['AVAILABLE', 'TRIGGER', 'ui.transit.missing.trigger'],
    ['AVAILABLE', 'NO_MATERIAL_TRIGGER', 'ui.transit.missing.noMaterial'],
    ['AVAILABLE', 'UNAVAILABLE', 'ui.transit.missing.effectUnavailable']
  ] as const)('R-06 missing transit %s / %s uses %s', (status, effect, key) => {
    expect(wealthTransitMissingKey({ status, effect })).toBe(key);
    render(<WealthTransitSection transit={{ status, effect }} />);
    expect(screen.getByText(i18n.t('wealth:' + key))).toBeInTheDocument();
    expect(screen.getByText(i18n.t('wealth:ui.transit.availabilityLabel') + ': ' + i18n.t('enums:productAvailability.' + status))).toBeInTheDocument();
    if (status === 'UNAVAILABLE') expect(screen.queryByText(/^Effect:/)).toBeNull();
    else expect(screen.getByText(i18n.t('wealth:ui.transit.effectLabel') + ': ' + i18n.t('enums:transitEffect.' + effect))).toBeInTheDocument();
  });

  it('R-06 unknown runtime status uses generic copy without raw status', () => {
    const transit = { status: 'MALFORMED_STATUS' as WealthTransitViewModel['status'], effect: 'TRIGGER' };
    expect(wealthTransitMissingKey(transit)).toBe('ui.transit.missing.generic');
    render(<WealthTransitSection transit={transit} />);
    expect(screen.getByText(i18n.t('wealth:ui.transit.missing.generic'))).toBeInTheDocument();
    expect(screen.queryByText(/MALFORMED_STATUS/)).toBeNull();
    expect(screen.queryByText(/^Effect:/)).toBeNull();
  });

  it.each(['PARTIAL', 'CONDITIONAL', 'UNAVAILABLE'] as const)('R-06 supplied %s statement is qualified', status => {
    render(<WealthTransitSection transit={{ status, effect: 'TRIGGER', statement: 'Supplied timing context.' }} />);
    const context = screen.getByRole('group', { name: i18n.t('wealth:ui.transit.providedContext') });
    expect(context).toHaveClass('italic');
    expect(context).toHaveTextContent('Supplied timing context.');
  });

  it('R-03 conclusion retains localized fallback and confidence when English prose is withheld', async () => {
    const previous = i18n.language;
    try {
      await i18n.changeLanguage('hi');
      const conclusion = { ...selectWealthViewModel(createProductAnalysis()).conclusion, headline: undefined, assessment: undefined, statement: 'English-only conclusion.' };
      render(<WealthConclusionSection conclusion={conclusion} />);
      expect(screen.queryByText(conclusion.statement)).toBeNull();
      expect(screen.getByText(i18n.t('wealth:presentation.narrativeUnavailable'))).toBeInTheDocument();
      expect(screen.getByText(i18n.t('wealth:presentation.conclusionConfidence') + ': ' + i18n.t('enums:productConfidence.' + conclusion.confidence))).toBeInTheDocument();
    } finally { await i18n.changeLanguage(previous); }
  });

  it.each(['BLOCKED', 'CANDIDATES_AVAILABLE'] as const)('R-04 candidate limitations are safe in Hindi (%s)', async status => {
    const previous = i18n.language;
    try {
      await i18n.changeLanguage('hi');
      const base = selectWealthViewModel(createProductAnalysis()).lifecycle;
      const lifecycle = { ...base, status, candidateCount: 1, candidates: [{
        id: 'candidate-fixture', type: 'GAINS', status: 'CANDIDATE', timingLabel: 'समय संकेत।',
        limitations: ['English-only limitation.', 'सीमा लागू है।']
      }], statement: 'आकलन की सीमा।', diagnostics: [] };
      render(<WealthLifecycleSection lifecycle={lifecycle} />);
      expect(screen.queryByText('English-only limitation.')).toBeNull();
      if (status === 'BLOCKED') {
        expect(screen.queryByText('सीमा लागू है।')).toBeNull();
        expect(screen.getByText(i18n.t('wealth:lifecycle.rulesNotApproved'))).toBeInTheDocument();
        expect(screen.getByText(i18n.t('wealth:lifecycle.candidates')).parentElement).toHaveTextContent('0');
      } else {
        expect(screen.getByText('सीमा लागू है।')).toBeInTheDocument();
        expect(screen.getByText(i18n.t('wealth:presentation.narrativeUnavailable'))).toBeInTheDocument();
      }
    } finally { await i18n.changeLanguage(previous); }
  });
});
