import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, AlertTriangle, AlertCircle } from 'lucide-react';
import type { LifeAnalysisCompletenessViewModel } from '../../product/life-analysis/lifeAnalysisTypes';

interface LifeAnalysisStatusBadgeProps {
  readonly completeness?: LifeAnalysisCompletenessViewModel | string;
  readonly status?: string;
  readonly className?: string;
}

export const LifeAnalysisStatusBadge: React.FC<LifeAnalysisStatusBadgeProps> = ({
  completeness,
  status,
  className = ''
}) => {
  const { t } = useTranslation('reports');
  const code =
    typeof completeness === 'string'
      ? completeness.toUpperCase()
      : completeness?.overall?.toUpperCase() || status?.toUpperCase() || 'COMPLETE';

  if (code === 'PARTIAL') {
    return (
      <span
        aria-label={t('lifeAnalysis.statusBadge.partial')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30 ${className}`}
      >
        <AlertTriangle className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
        <span>{t('lifeAnalysis.statusBadge.partial')}</span>
      </span>
    );
  }

  if (code === 'INSUFFICIENT_DATA') {
    return (
      <span
        aria-label={t('lifeAnalysis.statusBadge.insufficient')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 ${className}`}
      >
        <AlertCircle className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
        <span>{t('lifeAnalysis.statusBadge.insufficient')}</span>
      </span>
    );
  }

  return (
    <span
      aria-label={t('lifeAnalysis.statusBadge.complete')}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 ${className}`}
    >
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
      <span>{t('lifeAnalysis.statusBadge.complete')}</span>
    </span>
  );
};
