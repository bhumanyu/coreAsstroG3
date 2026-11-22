import React from 'react';
import type { WealthConclusionViewModel } from '../../product/analysis/wealthViewModel';
import { Award, ShieldCheck, GitFork, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../../i18n/enumLabels';

export interface WealthConclusionSectionProps {
  readonly conclusion: WealthConclusionViewModel;
  readonly onOpenReasoning?: () => void;
}

export const WealthConclusionSection: React.FC<WealthConclusionSectionProps> = ({
  conclusion,
  onOpenReasoning
}) => {
  const { t } = useTranslation('wealth');
  const { t: tEnum } = useTranslation('enums');
  const confidenceLabel = enumLabel(tEnum, 'productConfidence', conclusion.confidence);
  const isIntegrated = conclusion.integratedSynthesisAvailable;
  const title = isIntegrated ? t('ui.conclusion.integratedTitle') : t('ui.conclusion.title');
  const subtitle = isIntegrated
    ? t('ui.conclusion.integratedSubtitle')
    : t('ui.conclusion.subtitle');

  return (
    <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-indigo-900/40 rounded-2xl p-6 space-y-5 shadow-xl shadow-indigo-950/10 light:bg-gradient-to-b light:from-white light:to-slate-50">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800/80 light:border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100 light:text-slate-900">{title}</h2>
            <p className="text-xs text-slate-400 light:text-slate-500">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono-code bg-indigo-950/60 border border-indigo-800/80 text-indigo-300">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
            <span>{confidenceLabel}</span>
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {conclusion.headline && (
          <h3 className="text-base font-bold text-slate-100 light:text-slate-900 font-sans tracking-tight">
            {conclusion.headline}
          </h3>
        )}

        {conclusion.statement && (
          <p className="text-xs text-slate-300 light:text-slate-700 leading-relaxed font-sans">
            {conclusion.statement}
          </p>
        )}
      </div>

      {conclusion.assessment && (
        <section
          aria-label={conclusion.assessment.detailsLabel}
          className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 space-y-3 light:bg-slate-50 light:border-slate-200"
        >
          <h3 className="text-sm font-semibold text-slate-100 light:text-slate-900">
            {conclusion.assessment.detailsLabel}
          </h3>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              conclusion.assessment.foundation,
              conclusion.assessment.dashaSupport,
              conclusion.assessment.timing,
              conclusion.assessment.confidence
            ].map((dimension) => (
              <div key={dimension.title} className="space-y-1">
                <dt className="text-xs font-medium text-slate-400 light:text-slate-500">
                  {dimension.title}
                </dt>
                <dd className="text-sm font-semibold text-slate-200 light:text-slate-800">
                  {dimension.label}
                </dd>
                <p className="text-xs leading-relaxed text-slate-400 light:text-slate-600">
                  {dimension.explanation}
                </p>
              </div>
            ))}
          </dl>
          {conclusion.assessment.details.length > 0 && (
            <ul className="space-y-2 border-t border-slate-800/70 pt-3 light:border-slate-200">
              {conclusion.assessment.details.map((detail, index) => (
                <li key={detail.label + '-' + index} className="flex flex-col gap-0.5 text-xs sm:flex-row sm:items-start sm:justify-between">
                  <span className="text-slate-400 light:text-slate-600">{detail.label}</span>
                  <span className="text-slate-200 light:text-slate-800">{detail.explanation}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Analytical Factor Metrics & Reasoning Link */}
      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 light:border-slate-200">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-mono-code light:bg-slate-50 light:border-slate-200 light:text-slate-700">
            <span className="text-purple-400 font-bold mr-1.5">
              {conclusion.primaryEvidenceCount}
            </span>
            <span>{t('ui.conclusion.primaryDrivers')}</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-mono-code light:bg-slate-50 light:border-slate-200 light:text-slate-700">
            <span className="text-emerald-400 font-bold mr-1.5">
              {conclusion.supportingEvidenceCount}
            </span>
            <span>{t('ui.conclusion.supportingFactors')}</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-mono-code light:bg-slate-50 light:border-slate-200 light:text-slate-700">
            <span className="text-rose-400 font-bold mr-1.5">
              {conclusion.challengingEvidenceCount}
            </span>
            <span>{t('ui.conclusion.challengingFactors')}</span>
          </div>
        </div>

        {onOpenReasoning && (
          <button
            type="button"
            onClick={onOpenReasoning}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 transition-colors light:bg-slate-100 light:border-slate-200 light:text-slate-700 light:hover:bg-slate-200 light:hover:text-slate-900"
          >
            <GitFork className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
            <span>{t('ui.conclusion.traceReasoning')}</span>
            <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
