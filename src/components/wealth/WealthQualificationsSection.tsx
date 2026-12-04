import React from 'react';
import type { WealthQualificationViewModel } from '../../product/analysis/wealthViewModel';
import { getSeverityBadgeClass } from './wealthFormat';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthQualificationsSectionProps {
  readonly qualifications: readonly WealthQualificationViewModel[];
}

export const WealthQualificationsSection: React.FC<WealthQualificationsSectionProps> = ({
  qualifications
}) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const hasQualifications = qualifications.length > 0;

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4 light:bg-ca-surface/80 light:border-ca-border">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text light:text-ca-text">{t('ui.qualifications.title')}</h2>
            <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{t('ui.qualifications.description')}</p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted">
          {qualifications.length} {t(qualifications.length === 1 ? 'ui.qualifications.condition' : 'ui.qualifications.conditions')}
        </span>
      </div>

      {hasQualifications ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {qualifications.map((q, idx) => {
            const severityLabel = enumLabel(tEnum, 'qualificationSeverity', q.severity);
            const severityClass = getSeverityBadgeClass(q.severity);

            return (
              <div
                key={`${q.type}-${idx}`}
                className="bg-ca-bg/60 border border-ca-border rounded-xl p-4 space-y-2 light:bg-ca-surface light:border-ca-border"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-ca-text-muted light:text-ca-text-muted">
                    {q.type}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${severityClass}`}
                  >
                    {severityLabel}
                  </span>
                </div>
                <p className="text-xs text-ca-text-muted light:text-ca-text-muted leading-relaxed font-sans">
                  {q.description}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted light:text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60 light:bg-ca-surface light:border-ca-border">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t('ui.qualifications.none')}</span>
        </div>
      )}
    </div>
  );
};
