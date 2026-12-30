import React from 'react';
import { useTranslation } from 'react-i18next';
import { Briefcase, Coins, Sparkles, CheckCircle2, CircleAlert } from 'lucide-react';
import type { LifeAnalysisDomainSummaryViewModel } from '../../product/life-analysis/lifeAnalysisTypes';
import { formatEnum } from './lifeAnalysisUx';
import { DomainPromiseBadge } from './DomainPromiseBadge';

interface DomainAnalysisCardProps {
  readonly summary: LifeAnalysisDomainSummaryViewModel;
  readonly isHighlighted?: boolean;
}

export const DomainAnalysisCard: React.FC<DomainAnalysisCardProps> = ({
  summary,
  isHighlighted = false
}) => {
  const { t } = useTranslation('reports');
  const getDomainIcon = (domain: string) => {
    switch (domain) {
      case 'CAREER':
        return <Briefcase className="w-5 h-5 text-ca-primary" aria-hidden="true" />;
      case 'WEALTH':
        return <Coins className="w-5 h-5 text-amber-400" aria-hidden="true" />;
      default:
        return <Sparkles className="w-5 h-5 text-purple-400" aria-hidden="true" />;
    }
  };

  return (
    <article
      className={`rounded-2xl border transition-all duration-200 p-5 ${
        isHighlighted
          ? 'bg-ca-surface/95 border-ca-primary/30 shadow-lg shadow-indigo-500/5'
          : 'bg-ca-surface/80 border-ca-border'
      }`}
    >
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-ca-bg/80 border border-ca-border flex items-center justify-center">
            {getDomainIcon(summary.domain)}
          </div>
          <div>
            <h3 className="font-semibold text-ca-text text-sm sm:text-base">
              {summary.displayName}
            </h3>
            <span className="text-[10px] font-mono-code text-ca-text-muted uppercase tracking-wider">
              {summary.domain}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DomainPromiseBadge promise={summary.strength} />
          <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-ca-surface-raised text-ca-text-muted border border-ca-border">
            {formatEnum(summary.confidence)}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs sm:text-sm text-ca-text-muted leading-relaxed font-serif-astro">
        {summary.conclusion}
      </p>

      <div className="mt-4 pt-3 border-t border-ca-border/60 flex items-center justify-between text-xs text-ca-text-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-emerald-400 font-mono-code text-[11px]">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            {summary.supportingEvidenceCount} {t('lifeAnalysis.supporting')}
          </span>
          {summary.challengingEvidenceCount > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-400 font-mono-code text-[11px]">
              <CircleAlert className="w-3.5 h-3.5" aria-hidden="true" />
              {summary.challengingEvidenceCount} {t('lifeAnalysis.challenging')}
            </span>
          )}
        </div>
        <span className="text-[11px] font-mono-code text-ca-text-muted">
          {t('lifeAnalysis.statusLabel')}: {formatEnum(summary.status)}
        </span>
      </div>
    </article>
  );
};
