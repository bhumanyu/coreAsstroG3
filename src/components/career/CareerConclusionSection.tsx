import React from 'react';
import type { CareerConclusionViewModel } from '../../product/analysis/careerViewModel';
import { Sparkles, Network, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';

export interface CareerConclusionSectionProps {
  readonly conclusion: CareerConclusionViewModel;
  readonly onOpenReasoning?: () => void;
}

export const CareerConclusionSection: React.FC<CareerConclusionSectionProps> = ({
  conclusion,
  onOpenReasoning
}) => {
  const { t } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const title = conclusion.integratedSynthesisAvailable
    ? t('ui.conclusion.integratedTitle')
    : t('ui.conclusion.title');
  const subtitle = conclusion.integratedSynthesisAvailable
    ? t('ui.conclusion.integratedSubtitle')
    : t('ui.conclusion.subtitle');
  const confidenceLabel = careerStatusLabel(tEnum, 'productConfidence', conclusion.confidence);

  return (
    <section id="career-conclusion" tabIndex={-1} aria-labelledby="career-conclusion-title" className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="career-conclusion-title" className="text-base font-semibold text-ca-text">{title}</h2>
            <p className="text-xs text-ca-text-muted">{subtitle}</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg text-xs bg-ca-surface-raised/60 border border-ca-border/80 text-ca-text-muted">
          {t('ui.conclusion.confidenceLabel')}: {confidenceLabel}
        </span>
      </div>

      {conclusion.headline && conclusion.headlineSource === 'C11_SYNTHESIS' && (
        <h3 data-verdict-level-headline="true" className="text-base font-semibold text-ca-text">{conclusion.headline}</h3>
      )}
      {conclusion.headline && conclusion.headlineSource === 'NATAL_PROMISE' && (
        <p className="text-xs text-ca-text-muted leading-relaxed font-sans">
          <span className="font-medium">{t('ui.conclusion.natalIndicationLabel')}:</span> {conclusion.headline}
        </p>
      )}
      {conclusion.statement && (
        <p className="text-sm text-ca-text-muted leading-relaxed font-sans">{conclusion.statement}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-ca-border/60">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-ca-text-muted bg-ca-surface-raised/60 px-2.5 py-1 rounded-lg border border-ca-border/80">
            {conclusion.primaryEvidenceCount} {t('ui.conclusion.primaryDrivers')}
          </span>
          <span className="text-ca-text-muted bg-ca-surface-raised/60 px-2.5 py-1 rounded-lg border border-ca-border/80">
            {conclusion.supportingEvidenceCount} {t('ui.conclusion.supportingFactors')}
          </span>
          <span className="text-ca-text-muted bg-ca-surface-raised/60 px-2.5 py-1 rounded-lg border border-ca-border/80">
            {conclusion.challengingEvidenceCount} {t('ui.conclusion.challengingFactors')}
          </span>
        </div>
        {onOpenReasoning && (
          <button type="button" onClick={onOpenReasoning} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium text-ca-primary hover:text-ca-primary/80 bg-ca-primary/20 hover:bg-ca-primary/30 border border-ca-primary/40 transition-colors cursor-pointer">
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('ui.conclusion.traceReasoning')}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
};
