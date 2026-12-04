import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OverviewQualification } from '../../product/analysis/overviewViewModel';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { enumLabel } from '../../i18n/enumLabels';

export interface QualificationsCardProps {
  readonly qualifications: readonly OverviewQualification[];
}

export const QualificationsCard: React.FC<QualificationsCardProps> = ({
  qualifications
}) => {
  const { t } = useTranslation('dashboard');
  const { t: tEnum } = useTranslation('enums');
  const renderSeverityBadge = (severity: 'LOW' | 'MEDIUM' | 'HIGH') => {
    const text = enumLabel(tEnum, 'qualificationSeverity', severity);
    switch (severity) {
      case 'HIGH':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-code font-semibold bg-rose-500/10 border border-rose-500/30 text-rose-300">
            {text}
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-code font-semibold bg-amber-500/10 border border-amber-500/30 text-amber-300">
            {text}
          </span>
        );
      case 'LOW':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-code font-semibold bg-ca-surface-raised border border-ca-border text-ca-text-muted">
            {text}
          </span>
        );
    }
  };

  return (
    <section
      aria-label={t('qualifications.ariaLabel')}
      className="bg-ca-surface/80 border border-ca-border rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center gap-3 pb-4 border-b border-ca-border/80">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-ca-text">
              {t('qualifications.title')}
            </h3>
            <span className="text-xs text-ca-text-muted">
              {t('qualifications.subtitle')}
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {qualifications.length > 0 ? (
            qualifications.map((q, idx) => (
              <div
                key={`${q.id}-${idx}`}
                className="p-3.5 rounded-xl bg-ca-bg/60 border border-ca-border/80 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-semibold text-ca-text">
                    {q.title}
                  </h4>
                  {renderSeverityBadge(q.severity)}
                </div>
                <p className="text-xs text-ca-text-muted leading-relaxed">
                  {q.statement}
                </p>
              </div>
            ))
          ) : (
            <div className="p-4 rounded-xl bg-ca-bg/40 border border-ca-border/60 text-center text-xs text-ca-text-muted">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1.5" aria-hidden="true" />
              <span>{t('qualifications.empty')}</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
