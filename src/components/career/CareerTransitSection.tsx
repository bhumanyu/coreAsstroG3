import React from 'react';
import { Orbit, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CareerTransitViewModel } from '../../product/analysis/careerViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { careerStatusLabel, careerClassificationLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';

export interface CareerTransitSectionProps { readonly transit: CareerTransitViewModel; }

export const CareerTransitSection: React.FC<CareerTransitSectionProps> = ({ transit }) => {
  const { t, i18n } = useTranslation('career');
  const { t: tEnum } = useTranslation('enums');
  const copy = resolveUserFacingCopy(i18n.language);
  const isAvailable = transit.status === 'AVAILABLE';
  const effect = careerClassificationLabel(transit.effect, i18n.language);
  return (
    <section aria-labelledby="career-transit-title" className="bg-ca-surface/70 border border-ca-border rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80">
        <div>
          <h2 id="career-transit-title" className="text-base font-semibold text-ca-text">{t('ui.transit.title')}</h2>
          <p className="text-xs text-ca-text-muted">{t('ui.transit.description')}</p>
        </div>
        <span className="px-3 py-1 rounded-lg text-xs font-semibold border border-ca-border/80 text-ca-text-muted">{isAvailable ? effect : careerClassificationLabel(transit.status, i18n.language)}</span>
      </div>
      {isAvailable ? <p className="text-sm text-ca-text-muted leading-relaxed">{transit.statement || copy.genericExplanation}</p>
        : <div className="flex items-center gap-2 text-sm text-ca-text-muted bg-ca-bg/40 p-4 rounded-xl border border-ca-border/60"><AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" /><span>{transit.statement || copy.notAssessedExplanation}</span></div>}
    </section>
  );
};
