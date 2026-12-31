import React from 'react';
import i18n from '../../i18n/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CareerD10Section } from './CareerD10Section';
import type { CareerD10ViewModel } from '../../product/analysis/careerViewModel';

describe('CareerD10Section presentation', () => {
  it('renders D10 attributes as a table and drops empty interpolation parentheses', () => {
    const d10: CareerD10ViewModel = {
      relationship: 'CHALLENGES',
      statement: 'Qualified direction is CHALLENGE (, ).',
      analyticalQualification: {
        availability: 'AVAILABLE',
        d10Effect: 'CONFLICTS',
        d10Direction: 'CHALLENGE',
        d10Strength: 'VERY_WEAK',
        qualifiedDirection: 'CHALLENGE',
        natalPromisePreserved: false,
        chartFacts: { planets: [], houses: [], yogasAvailability: 'NOT_CALCULATED' }
      }
    };
    render(<CareerD10Section d10={d10} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Qualified direction')).toBeInTheDocument();
    expect(screen.queryByText(/Qualified direction is CHALLENGE \(\s*,?\s*\)/)).not.toBeInTheDocument();
  });

  const analyticalQualification: NonNullable<CareerD10ViewModel['analyticalQualification']> = {
    availability: 'AVAILABLE',
    d10Effect: 'CONFLICTS',
    d10Direction: 'CHALLENGE',
    d10Strength: 'VERY_WEAK',
    qualifiedDirection: 'CHALLENGE',
    natalPromisePreserved: false,
    chartFacts: { planets: [], houses: [], yogasAvailability: 'NOT_CALCULATED' }
  };

  it('labels retained analytical qualification as context, not confirmation, when the relationship is UNAVAILABLE', () => {
    render(<CareerD10Section d10={{
      relationship: 'UNAVAILABLE',
      analyticalQualification
    }} />);

    expect(screen.getByText(
      'Retained analytical context — the D10 relationship assessment is unavailable; this is not an established D10 confirmation.'
    )).toBeInTheDocument();
    // The qualification table still renders as retained analysis.
    expect(screen.getByRole('table')).toBeInTheDocument();
    // The established-assessment block must not render.
    expect(screen.queryByText(/evaluated/i)).not.toBeInTheDocument();
  });

  it('renders the analytical qualification without the retained-context qualifier when the relationship is available', () => {
    render(<CareerD10Section d10={{
      relationship: 'CONFIRMS',
      analyticalQualification
    }} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.queryByText(/Retained analytical context/)).not.toBeInTheDocument();
  });

  it('renders the plain unavailable state when relationship and qualification are both absent', () => {
    render(<CareerD10Section d10={{ relationship: 'UNAVAILABLE' }} />);

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByText(/Retained analytical context/)).not.toBeInTheDocument();
    expect(screen.getByText('Dasamsa (D10) divisional relationship data is unavailable for this calculation.')).toBeInTheDocument();
  });

  it('shows the localized fallback for an English-only statement in Hindi and preserves the original', async () => {
    await i18n.changeLanguage('hi');
    try {
      render(<CareerD10Section d10={{
        relationship: 'CONFIRMS',
        statement: 'Dasamsa confirms strong 10th house status.'
      }} />);

      expect(screen.getByText('हिंदी में व्याख्या उपलब्ध नहीं है')).toBeInTheDocument();
      expect(screen.getByText('मूल पाठ (अंग्रेज़ी)')).toBeInTheDocument();
      const originals = screen.getAllByText('Dasamsa confirms strong 10th house status.');
      expect(originals).toHaveLength(1);
      expect(originals[0].closest('details')).not.toBeNull();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
