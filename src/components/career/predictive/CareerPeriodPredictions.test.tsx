import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createProductAnalysis } from '../../../product/analysis/__tests__/testHelpers';
import { selectCareerViewModel } from '../../../product/analysis/careerViewModel';
import { selectCareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerPeriodPredictions } from './CareerPeriodPredictions';

describe('CareerPeriodPredictions', () => {
  it('shows the explicit no-career-activation state and keeps unknown distinct', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [
              { level: 'AD' as const, planet: 'Saturn', role: 'MODIFIER' as const, direction: 'NEUTRAL' as const, effect: 'DOES_NOT_ACTIVATE' as const, evidenceIds: [], start: '2026-01-01', end: '2027-01-01' },
              { level: 'PD' as const, planet: 'Mercury', role: 'REFINEMENT' as const, direction: 'UNAVAILABLE' as const, effect: 'INSUFFICIENT_DATA' as const, evidenceIds: [] }
            ]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    render(<CareerPeriodPredictions periods={report.periods} asOf={analysis.asOf} />);

    expect(screen.getByText('No established career activation for this period.')).toBeInTheDocument();
    expect(screen.getByText('Career activation is not established from the available period data.')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();
    expect(screen.getByText(/C9 hierarchy assessment: UNKNOWN/i)).toBeInTheDocument();
    expect(screen.getByText(/overall hierarchy assessment is unresolved/i)).toBeInTheDocument();
  });

  it('defaults to five-year view and allows expanding to every supplied period', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      asOf: '2026-01-15T00:00:00.000Z',
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [
              { level: 'MD' as const, planet: 'Jupiter', role: 'PRIMARY' as const, direction: 'SUPPORT' as const, effect: 'ACTIVATES' as const, evidenceIds: [], start: '2020-01-01', end: '2030-01-01' },
              { level: 'AD' as const, planet: 'Saturn', role: 'MODIFIER' as const, direction: 'CHALLENGE' as const, effect: 'CHALLENGES' as const, evidenceIds: [], start: '2026-01-01', end: '2027-01-01' },
              { level: 'PD' as const, planet: 'Mercury', role: 'REFINEMENT' as const, direction: 'SUPPORT' as const, effect: 'ACTIVATES' as const, evidenceIds: [], start: '2034-01-01', end: '2034-06-01' }
            ]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    render(<CareerPeriodPredictions periods={report.periods} asOf={analysis.asOf} />);
    expect(screen.getByText(/Jupiter/)).toBeInTheDocument();
    expect(screen.getByText(/Saturn/)).toBeInTheDocument();
    expect(screen.queryByText(/Mercury/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show all available periods' }));
    expect(screen.getByText(/Mercury/)).toBeInTheDocument();
  });
});
