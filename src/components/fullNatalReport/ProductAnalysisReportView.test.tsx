import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import { ProductAnalysisReportView } from './ProductAnalysisReportView';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import i18n from '../../i18n/i18n';

describe('ProductAnalysisReportView', () => {
  it('renders canonical Career, Wealth, Dasha and provenance sections', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      wealth: {
        ...base.wealth,
        d2: {
          relationship: 'UNAVAILABLE' as const,
          statement: 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.'
        }
      }
    };

    render(<ProductAnalysisReportView analysis={analysis} />);

    expect(screen.getByRole('heading', { name: 'Career & Wealth Analysis' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Career — C11 conclusion' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Wealth — CW-05 conclusion' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'User-supplied financial facts — C01' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Vimshottari Dasha and selected period' })).toBeInTheDocument();
    expect(screen.getByText('C11 confidence')).toBeInTheDocument();
    expect(screen.getByText('CW-05 confidence')).toBeInTheDocument();
    expect(screen.getByText(/Event-specific forecasts remain unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/D2 and unvalidated lifecycle event rules remain unavailable/)).toBeInTheDocument();
    const authorityBoundary = screen.getByTestId('deterministic-ai-authority-boundary');
    expect(authorityBoundary).toHaveTextContent('AI explanation — subordinate to deterministic analysis');
    expect(authorityBoundary).toHaveTextContent('Career (C11)');
    expect(authorityBoundary).toHaveTextContent('Wealth (CW-05)');
    expect(authorityBoundary).toHaveTextContent('cannot change their conclusions, status, confidence, timing or evidence classification');
    expect(screen.getByRole('region', { name: 'Career — C11 conclusion' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Wealth — CW-05 conclusion' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Vimshottari Dasha and selected period' })).toBeInTheDocument();
  });

  it('shows LOADING while the canonical report is being prepared', () => {
    render(<ProductAnalysisReportView analysisStatus="LOADING" />);
    expect(screen.getByRole('status')).toHaveTextContent('LOADING');
    expect(screen.getByRole('status')).toHaveTextContent('No previous or unrelated analysis is substituted');
  });

  it('shows a retryable error when canonical analysis failed', () => {
    const onRetry = vi.fn();
    render(<ProductAnalysisReportView analysisStatus="ERROR" analysisError="calculation failed" onRetryAnalysis={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Chart analysis could not be completed: calculation failed');
    screen.getByRole('button', { name: 'Retry chart analysis' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('shows unavailable when no canonical ProductAnalysis is attached', () => {
    render(<ProductAnalysisReportView />);
    const report = screen.getByRole('region', { name: 'Career and Wealth product report' });
    expect(within(report).getByText(/UNAVAILABLE — no canonical ProductAnalysis snapshot/)).toBeInTheDocument();
  });

  it('preserves partial and unavailable domain states instead of promoting them to complete', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      status: 'PARTIAL' as const,
      career: { ...base.career, status: 'UNAVAILABLE' },
      wealth: { ...base.wealth, overall: { ...base.wealth.overall, status: 'PARTIAL' } }
    };

    render(<ProductAnalysisReportView analysis={analysis} />);
    expect(screen.getByRole('region', { name: 'Career — C11 conclusion' })).toHaveTextContent('Unavailable');
    expect(screen.getByRole('region', { name: 'Wealth — CW-05 conclusion' })).toHaveTextContent('Partial');
  });

  it('keeps canonical report available when its downstream AI explanation fails', () => {
    const base = createProductAnalysis();
    const explanationResult = {
      kind: 'ERROR' as const,
      requestId: 'ai-error-1',
      task: 'LIFE_ANALYSIS_EXPLANATION' as const,
      status: 'ERROR' as const,
      message: 'Provider unavailable',
      providerExecutionOutcome: 'ERROR' as const,
      evidenceResolutionOutcome: 'NOT_AVAILABLE' as const,
      unresolvedEvidenceCount: 0,
      providerId: 'test-provider',
      providerName: 'Test Provider',
      providerKind: 'LOCAL_RULES' as const,
      routingMode: 'LOCAL_ONLY' as const,
      promptVersion: 'test-prompt',
      warnings: []
    };
    const analysis = {
      ...base,
      ai: {
        ...base.ai,
        status: 'FAILED' as const,
        explanationResult
      }
    };

    render(<ProductAnalysisReportView analysis={analysis} />);

    const report = screen.getByTestId('product-analysis-report');
    const aiExplanation = screen.getByTestId('product-ai-explanation');
    expect(aiExplanation).toHaveAttribute('data-analysis-id', report.getAttribute('data-analysis-id'));
    expect(screen.getByRole('region', { name: 'Career — C11 conclusion' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Wealth — CW-05 conclusion' })).toBeInTheDocument();
    expect(within(aiExplanation).getByTestId('ai-explanation-status-axes'))
      .toHaveAttribute('data-task', 'LIFE_ANALYSIS_EXPLANATION');
    expect(within(aiExplanation).getByTestId('ai-explanation-status-axes')).toHaveTextContent('Error');
    expect(within(aiExplanation).getByTestId('ai-explanation-status-axes')).toHaveTextContent('Available');
    expect(aiExplanation).toHaveTextContent('AI provider: Test Provider (LOCAL_RULES)');
    expect(aiExplanation).toHaveTextContent('Routing: LOCAL_ONLY');
    expect(aiExplanation).toHaveTextContent('LIFE_ANALYSIS_EXPLANATION');
  });

  it('resolves Wealth report copy in Hindi from the active locale', async () => {
    await i18n.changeLanguage('hi');
    try {
      const analysis = createProductAnalysis();
      render(<ProductAnalysisReportView analysis={analysis} />);
      expect(screen.getByRole('heading', { name: 'करियर और धन विश्लेषण' })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'धन — CW-05 निष्कर्ष' })).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
