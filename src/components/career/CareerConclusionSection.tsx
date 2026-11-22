import React from 'react';
import type { CareerConclusionViewModel } from '../../product/analysis/careerViewModel';
import { Sparkles, Network, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatEvidenceConfidence } from '../../product/life-analysis/userFacingInterpretation';

export interface CareerConclusionSectionProps {
  readonly conclusion: CareerConclusionViewModel;
  readonly onOpenReasoning?: () => void;
}

export const CareerConclusionSection: React.FC<CareerConclusionSectionProps> = ({
  conclusion,
  onOpenReasoning
}) => {
  const { t } = useTranslation('career');
  const title = conclusion.integratedSynthesisAvailable
    ? t('ui.conclusion.integratedTitle')
    : t('ui.conclusion.title');
  const subtitle = conclusion.integratedSynthesisAvailable
    ? t('ui.conclusion.integratedSubtitle')
    : t('ui.conclusion.subtitle');
  const confidenceLabel = formatEvidenceConfidence(conclusion.confidence);

  return (
    <section aria-labelledby="career-conclusion-title" className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="career-conclusion-title" className="text-base font-semibold text-slate-100">{title}</h2>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-lg text-xs bg-slate-800/60 border border-slate-700/80 text-slate-300">
          {confidenceLabel}
        </span>
      </div>

      {conclusion.headline && (
        <h3 className="text-base font-semibold text-slate-100">{conclusion.headline}</h3>
      )}
      {conclusion.statement && (
        <p className="text-sm text-slate-300 leading-relaxed font-sans">{conclusion.statement}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-800/60">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-slate-300 bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-700/80">
            {conclusion.primaryEvidenceCount} {t('ui.conclusion.primaryDrivers')}
          </span>
          <span className="text-slate-300 bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-700/80">
            {conclusion.supportingEvidenceCount} {t('ui.conclusion.supportingFactors')}
          </span>
          <span className="text-slate-300 bg-slate-800/60 px-2.5 py-1 rounded-lg border border-slate-700/80">
            {conclusion.challengingEvidenceCount} {t('ui.conclusion.challengingFactors')}
          </span>
        </div>
        {onOpenReasoning && (
          <button type="button" onClick={onOpenReasoning} className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-medium text-indigo-300 hover:text-indigo-100 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 transition-colors cursor-pointer">
            <Network className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('ui.conclusion.traceReasoning')}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
};
