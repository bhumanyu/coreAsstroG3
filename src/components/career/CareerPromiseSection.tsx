import React from 'react';
import type { CareerPromiseViewModel } from '../../product/analysis/careerViewModel';
import { Briefcase, Award, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel, careerStatusLabelWithFallback } from '../../product/analysis/careerPresentation/careerStatusLabels';

export interface CareerPromiseSectionProps {
  readonly promise: CareerPromiseViewModel;
}

export const CareerPromiseSection: React.FC<CareerPromiseSectionProps> = ({ promise }) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const formattedStrength = careerStatusLabelWithFallback(tEnum, 'promiseStrength', 'productDirection', promise.strength);
  const formattedConfidence = careerStatusLabel(tEnum, 'productConfidence', promise.confidence);

  return (
    <div className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Briefcase className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text">{t('ui.promise.title')}</h2>
            <p className="text-[11px] font-medium uppercase tracking-wide text-ca-primary">{t('ui.promise.supportingContext')}</p>
            <p className="text-xs text-ca-text-muted">{t('ui.promise.description')}</p>
            <p className="text-xs text-ca-text-muted">{t('ui.promise.strengthDisclaimer')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-ca-text-muted">{t('ui.promise.strengthLabel')}</span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold uppercase tracking-wider bg-ca-primary-soft/60 border border-ca-primary/80 text-ca-primary">
            {formattedStrength}
          </span>
          <span className="text-xs text-ca-text-muted">{t('ui.promise.confidenceLabel')}</span>
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
            {formattedConfidence}
          </span>
        </div>
      </div>

      {promise.headline && (
        <h3 className="text-sm font-semibold text-ca-text">
          {promise.headline}
        </h3>
      )}

      {promise.statement && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
          {promise.statement}
        </p>
      )}

      {promise.manifestations.length > 0 && (
        <div className="pt-2 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono-code uppercase tracking-wider text-ca-text-muted">
            <Award className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>{t('ui.promise.manifestations')}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {promise.manifestations.map((manifestation, idx) => (
              <span
                key={`${manifestation}-${idx}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs bg-ca-bg/60 border border-ca-border text-ca-text"
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                {manifestation}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
