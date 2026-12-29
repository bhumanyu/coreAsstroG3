import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { CareerAnalyticalAxesSection } from './CareerAnalyticalAxesSection';
import type { ProductCareerAnalyticalAxes } from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';

const common = {
  status: 'AVAILABLE' as const,
  supportingEvidenceOccurrenceIds: [],
  conflictingEvidenceOccurrenceIds: [],
  ruleIds: [],
  coverage: {
    status: 'COMPLETE' as const,
    availableSources: ['source-1'],
    missingSources: [],
    evidenceOccurrenceCount: 3
  },
  confidence: { status: 'NOT_ASSESSED' as const, reason: 'Coverage is separate from confidence.' },
  methodVersion: 'B01-test'
};

const axes: ProductCareerAnalyticalAxes = {
  version: 'B01-test',
  promise: {
    ...common,
    axis: 'PROMISE',
    result: { direction: 'SUPPORT', strength: 'STRONG' }
  },
  activation: {
    ...common,
    axis: 'ACTIVATION',
    result: { direction: 'SUPPORT', effect: 'ACTIVATES', strength: 'STRONG', dominantLevel: 'MD' }
  },
  sustainability: {
    ...common,
    axis: 'SUSTAINABILITY',
    status: 'NOT_APPLICABLE',
    result: { assessment: 'NOT_ASSESSED', requiredEvidenceFamily: 'CAREER_SUSTAINABILITY' }
  },
  risk: {
    ...common,
    axis: 'RISK',
    result: {
      assessment: 'ADVERSE_EVIDENCE_PRESENT',
      conflictCount: 2,
      nonActivationOccurrences: []
    }
  },
  timing: {
    ...common,
    axis: 'TIMING',
    result: {
      candidateWindows: [{
        level: 'MD',
        planet: 'Jupiter',
        start: '2027-01-01',
        end: '2028-01-01',
        dated: true,
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        activatedPromiseEvidenceIds: [],
        supportingEvidenceOccurrenceIds: [],
        ruleIds: []
      }],
      untimedLevels: ['PD'],
      guarantee: 'NONE'
    }
  }
};

afterEach(async () => {
  cleanup();
  await i18n.changeLanguage('en');
});

describe('CareerAnalyticalAxesSection findings copy', () => {
  it('uses the selected IANA display timezone and UTC as the fallback', () => {
    const datedAxes: ProductCareerAnalyticalAxes = {
      ...axes,
      timing: {
        ...axes.timing,
        result: {
          ...axes.timing.result!,
          candidateWindows: [{
            ...axes.timing.result!.candidateWindows[0],
            start: '2027-01-01T10:15:00Z',
            end: '2028-01-01T10:15:00Z'
          }]
        }
      }
    };
    const { rerender } = render(<CareerAnalyticalAxesSection axes={datedAxes} />);
    expect(screen.getByText(/UTC/)).toBeInTheDocument();
    rerender(<CareerAnalyticalAxesSection axes={datedAxes} displayTimeZone="Asia/Kolkata" />);
    expect(screen.getByText(/Asia\/Kolkata/)).toBeInTheDocument();
  });

  it('uses explanatory prose and reserves coverage and conflict counts for technical mode', () => {
    const { container, rerender } = render(<CareerAnalyticalAxesSection axes={axes} />);

    expect(screen.getByText('Sustainability has not been assessed; a validated continuity evidence family is unavailable. No stability is inferred from promise, D10, or isolated events.')).toBeInTheDocument();
    expect(screen.getByText('Some adverse evidence is present in the assessed sources; review its context before drawing a conclusion.')).toBeInTheDocument();
    expect(screen.getByText('The periods below are timing indications, not guarantees of a specific career event.')).toBeInTheDocument();
    expect(screen.getByText(/Jupiter/)).toBeInTheDocument();
    expect(screen.getAllByText('Evidence coverage is Complete.')).toHaveLength(5);
    expect(container).not.toHaveTextContent(/2 conflicts|3 occurrences|Guarantee: None|indicative candidate windows/);

    rerender(<CareerAnalyticalAxesSection axes={axes} displayMode="TECHNICAL" />);
    expect(container).toHaveTextContent('2 conflicts');
    expect(container).toHaveTextContent('3 occurrences');
    expect(container).toHaveTextContent('Guarantee: None');
  });

  it('localizes the explanatory findings copy in Hindi', async () => {
    await i18n.changeLanguage('hi');
    render(<CareerAnalyticalAxesSection axes={axes} />);

    expect(screen.getByText('स्थिरता का आकलन नहीं किया गया है; निरंतरता के सत्यापित साक्ष्य उपलब्ध नहीं हैं। जन्मकालीन संकेत, D10 या अलग-अलग घटनाओं से स्थिरता का अनुमान नहीं लगाया गया है।')).toBeInTheDocument();
    expect(screen.getByText('नीचे दी गई अवधियाँ समय के संकेत हैं, किसी विशिष्ट करियर घटना की गारंटी नहीं।')).toBeInTheDocument();
  });

  it('renders each B01 axis with its own coverage status', () => {
    const mixedCoverageAxes: ProductCareerAnalyticalAxes = {
      ...axes,
      promise: { ...axes.promise, coverage: { ...axes.promise.coverage, status: 'COMPLETE' } },
      activation: { ...axes.activation, coverage: { ...axes.activation.coverage, status: 'PARTIAL' } },
      sustainability: { ...axes.sustainability, coverage: { ...axes.sustainability.coverage, status: 'INSUFFICIENT' } },
      risk: { ...axes.risk, coverage: { ...axes.risk.coverage, status: 'PARTIAL' } },
      timing: { ...axes.timing, coverage: { ...axes.timing.coverage, status: 'INSUFFICIENT' } }
    };
    render(<CareerAnalyticalAxesSection axes={mixedCoverageAxes} />);

    const expectedCoverage = [
      ['Natal promise', 'Complete'],
      ['Activation', 'Partial'],
      ['Sustainability', 'Insufficient'],
      ['Risk and counter-evidence', 'Partial'],
      ['Timing', 'Insufficient']
    ] as const;

    for (const [axisName, coverage] of expectedCoverage) {
      const card = screen.getByRole('heading', { name: axisName }).closest('article');
      expect(card).not.toBeNull();
      if (card) {
        expect(within(card).getByText(`Evidence coverage is ${coverage}.`)).toBeInTheDocument();
      }
    }
  });

  it('shows the canonical unresolved hierarchy rationale in technical mode', () => {
    const unresolvedAxes: ProductCareerAnalyticalAxes = {
      ...axes,
      activation: {
        ...axes.activation,
        status: 'PARTIAL',
        diagnostic: 'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved. One or more contributing Dasha effects use partially assessed condition evidence. Canonical C9 source provenance is incomplete; missing references were not inferred.',
        diagnostics: [
          'C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT',
          'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE'
        ]
      }
    };
    const { container } = render(
      <CareerAnalyticalAxesSection axes={unresolvedAxes} displayMode="TECHNICAL" />
    );

    expect(container).toHaveTextContent(
      'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved. One or more contributing Dasha effects use partially assessed condition evidence. Canonical C9 source provenance is incomplete; missing references were not inferred.'
    );
    expect(container).toHaveTextContent(
      'Some activation effects rely on partially assessed planetary conditions.'
    );
    expect(container).toHaveTextContent(
      'Activation evidence cannot yet be traced to individual natal records.'
    );
  });

  it('uses explanatory fallback copy for an unmapped risk assessment', () => {
    const unknownRiskAxes: ProductCareerAnalyticalAxes = {
      ...axes,
      risk: {
        ...axes.risk,
        result: {
          assessment: 'FUTURE_RISK_ASSESSMENT' as never,
          conflictCount: 0,
          nonActivationOccurrences: []
        }
      }
    };
    const { container } = render(<CareerAnalyticalAxesSection axes={unknownRiskAxes} />);

    expect(container).toHaveTextContent('The risk assessment is available, but its meaning is not described.');
    expect(container).not.toHaveTextContent('FUTURE_RISK_ASSESSMENT');
  });
});
