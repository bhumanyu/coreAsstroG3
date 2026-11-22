import React from 'react';
import { Orbit, AlertCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { CareerTransitViewModel } from '../../product/analysis/careerViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';

export interface CareerTransitSectionProps { readonly transit: CareerTransitViewModel; }

export const CareerTransitSection: React.FC<CareerTransitSectionProps> = ({ transit }) => {
  const { t, i18n } = useTranslation('career');
  const copy = resolveUserFacingCopy(i18n.language);
  const isAvailable = transit.status === 'AVAILABLE';
  const effect = copy.labels[transit.effect as keyof typeof copy.labels] ?? copy.notAssessed;
  return (
    <section aria-labelledby="career-transit-title" className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h2 id="career-transit-title" className="text-base font-semibold text-slate-100">{t('ui.transit.title')}</h2>
          <p className="text-xs text-slate-400">{t('ui.transit.description')}</p>
        </div>
        <span className="px-3 py-1 rounded-lg text-xs font-semibold border border-slate-700/80 text-slate-300">{isAvailable ? effect : copy.labels[transit.status] ?? copy.notAssessed}</span>
      </div>
      {isAvailable ? <p className="text-sm text-slate-300 leading-relaxed">{transit.statement || copy.genericExplanation}</p>
        : <div className="flex items-center gap-2 text-sm text-slate-400 bg-slate-950/40 p-4 rounded-xl border border-slate-800/60"><AlertCircle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" /><span>{transit.statement || copy.notAssessedExplanation}</span></div>}
    </section>
  );
};
