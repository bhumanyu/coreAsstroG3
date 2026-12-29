import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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

  it('renders predictive technical IDs in copyable trace-reference controls', () => {
    const analysis = createProductAnalysis();
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    const { container } = render(<CareerPredictiveReport report={report} displayMode="TECHNICAL" />);
    const profession = report.development.professionFamilies[0];
    const period = report.periods.items[0];
    const eventWindow = report.events.windows[0];
    const factor = [...report.factors.supporting, ...report.factors.challenging][0];
    const categories = [
      profession?.candidateId,
      profession?.ruleId,
      period?.id,
      ...(period?.evidenceIds ?? []),
      eventWindow?.id,
      factor?.id,
      factor?.ruleId
    ].filter((id): id is string => Boolean(id));
    expect(categories.length).toBeGreaterThan(0);
    for (const id of categories) {
      const code = [...container.querySelectorAll('code')].find(node => node.textContent === id);
      expect(code, id).toBeDefined();
      expect(within(code!.parentElement as HTMLElement).getByRole('button', { name: 'Copy full reference: ' + id })).toBeInTheDocument();
    }
  });
});
