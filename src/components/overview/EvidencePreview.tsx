import React from 'react';
import { useTranslation } from 'react-i18next';
import { GitFork, ArrowRight, Network } from 'lucide-react';

export interface EvidencePreviewProps {
  readonly onOpenReasoning?: () => void;
  readonly totalEvidenceCount?: number;
}

export const EvidencePreview: React.FC<EvidencePreviewProps> = ({
  onOpenReasoning,
  totalEvidenceCount
}) => {
  const { t } = useTranslation('dashboard');
  return (
    <section
      aria-label={t('evidence.ariaLabel')}
      className="bg-ca-surface/60 border border-ca-primary/20 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-ca-primary/10 border border-ca-primary/30 flex items-center justify-center text-ca-primary shrink-0 mt-0.5 sm:mt-0">
          <Network className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-ca-text">
              {t('evidence.title')}
            </h3>
            {totalEvidenceCount !== undefined && totalEvidenceCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono-code font-bold bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
                {t('evidence.count', { count: totalEvidenceCount })}
              </span>
            )}
          </div>
          <p className="text-xs text-ca-text-muted leading-relaxed max-w-2xl">
            {t('evidence.description')}
          </p>
        </div>
      </div>

      {onOpenReasoning && (
        <button
          type="button"
          onClick={onOpenReasoning}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ca-primary hover:bg-ca-primary/90 text-white text-xs font-semibold shadow-sm transition-colors shrink-0 cursor-pointer group"
        >
          <GitFork className="w-4 h-4" aria-hidden="true" />
          <span>{t('evidence.explore')}</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
