import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createProductAnalysis } from '../../../product/analysis/__tests__/testHelpers';
import { selectCareerViewModel } from '../../../product/analysis/careerViewModel';
import { selectCareerPredictiveReportViewModel } from '../../../product/analysis/careerPredictiveReportViewModel';
import { CareerPredictiveReport } from './CareerPredictiveReport';

describe('CareerPredictiveReport findings copy', () => {
  it('uses explanatory prose instead of verdict tokens and factor counts', () => {
    const analysis = createProductAnalysis();
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    const { container } = render(<CareerPredictiveReport report={report} />);

    expect(screen.getByText('Evidence confidence is High Confidence; natal promise strength is Strong.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Supporting factors' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Challenging factors' })).toBeInTheDocument();
    expect(screen.queryByText('View B05 verdict and provenance')).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent(/DUAL_POTENTIAL|NO_MODE_CANDIDATE|Supporting factors \(\d+\)|Challenging factors \(\d+\)/);
  });
});
