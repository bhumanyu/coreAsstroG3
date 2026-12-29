import React from 'react';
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
});
