import React from 'react';
import { useTranslation } from 'react-i18next';
import type { LifeAnalysisCompletenessViewModel } from '../../product/life-analysis/lifeAnalysisTypes';
import { LifeAnalysisStatusBadge } from './LifeAnalysisStatusBadge';

interface LifeAnalysisHeaderProps {
  readonly status?: string;
  readonly completeness?: LifeAnalysisCompletenessViewModel;
}

export const LifeAnalysisHeader: React.FC<LifeAnalysisHeaderProps> = ({
  status,
  completeness
}) => {
  const { t } = useTranslation('reports');
  return (
    <header
      aria-labelledby="life-analysis-heading"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ca-border/80"
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono-code font-semibold uppercase tracking-wider bg-ca-primary/10 text-ca-primary border border-ca-primary/20">
            {t('lifeAnalysis.headerBadge')}
          </span>
          <span className="text-xs font-mono-code text-ca-text-muted" aria-hidden="true">•</span>
          <span className="text-xs font-mono-code text-ca-text-muted">
            {t('lifeAnalysis.headerDescription')}
          </span>
        </div>
        <h1
          id="life-analysis-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight text-ca-text font-serif-astro"
        >
          {t('lifeAnalysis.headerTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-ca-text-muted">
          {t('lifeAnalysis.headerSummary')}
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <LifeAnalysisStatusBadge
          status={status}
          completeness={completeness}
        />
      </div>
    </header>
  );
};
