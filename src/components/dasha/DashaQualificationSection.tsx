import React from 'react';
import type { DashaQualificationViewModel } from '../../product/analysis/dashaViewModel';
import { getSeverityBadgeClass } from './dashaFormat';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface DashaQualificationSectionProps {
  readonly qualifications: readonly DashaQualificationViewModel[];
}

export const DashaQualificationSection: React.FC<DashaQualificationSectionProps> = ({
  qualifications
}) => {
  const { t } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('sections.qualification.title')}</h2>
            <p className="text-xs text-ca-text-muted">
              {t('sections.qualification.description')}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
          {qualifications.length} {t('sections.qualification.condition', { count: qualifications.length })}
        </span>
      </div>

      {qualifications.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {qualifications.map((q, index) => {
            const severityLabel = enumLabel(tEnum, 'qualificationSeverity', q.severity);
            const severityClass = getSeverityBadgeClass(q.severity);

            return (
              <div
                key={`${q.title}-${index}`}
                className="p-4 rounded-xl bg-ca-bg/60 border border-ca-border space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ca-text uppercase font-mono-code tracking-wider">
                    {q.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${severityClass}`}
                  >
                    {severityLabel}
                  </span>
                </div>
                <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
                  {q.statement}
                </p>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{t('sections.qualification.empty')}</span>
        </div>
      )}
    </div>
  );
};
