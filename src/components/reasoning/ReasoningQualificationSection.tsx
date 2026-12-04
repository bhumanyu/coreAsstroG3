import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ReasoningQualificationViewModel } from '../../product/analysis/reasoningViewModel';
import { getSeverityBadgeClass } from './reasoningFormat';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface ReasoningQualificationSectionProps {
  readonly qualifications: readonly ReasoningQualificationViewModel[];
}

export const ReasoningQualificationSection: React.FC<ReasoningQualificationSectionProps> = ({
  qualifications
}) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const hasQualifications = qualifications && qualifications.length > 0;

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('reasoning.detail.qualificationsTitle')}</h2>
            <p className="text-xs text-ca-text-muted">{t('reasoning.detail.qualificationsDescription')}</p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
          {t(qualifications.length === 1 ? 'reasoning.detail.conditionCount' : 'reasoning.detail.conditionsCount', { count: qualifications.length })}
        </span>
      </div>

      {hasQualifications ? (
        <div className="space-y-3">
          {qualifications.map((q, idx) => {
            const severityClass = getSeverityBadgeClass(q.severity);
            const formattedSeverity = enumLabel(tEnum, 'qualificationSeverity', q.severity);

            return (
              <div
                key={`${q.type}_${idx}`}
                className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-code font-bold uppercase text-ca-text">
                    {q.type.replace(/_/g, ' ')}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${severityClass}`}>
                    {formattedSeverity}
                  </span>
                </div>
                <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
                  {q.description}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-3 rounded-xl border border-ca-border/60">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t('reasoning.detail.noQualifications')}</span>
        </div>
      )}
    </div>
  );
};
