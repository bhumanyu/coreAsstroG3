import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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
  it('uses explanatory prose and reserves coverage and conflict counts for technical mode', () => {
    const { container, rerender } = render(<CareerAnalyticalAxesSection axes={axes} />);

    expect(screen.getByText('Sustainability has not been assessed; no proxy or inferred stability is substituted.')).toBeInTheDocument();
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

    expect(screen.getByText('स्थिरता का आकलन नहीं किया गया है; कोई विकल्प या अनुमानित स्थिरता प्रतिस्थापित नहीं की गई है।')).toBeInTheDocument();
    expect(screen.getByText('नीचे दी गई अवधियाँ समय के संकेत हैं, किसी विशिष्ट करियर घटना की गारंटी नहीं।')).toBeInTheDocument();
  });
});
