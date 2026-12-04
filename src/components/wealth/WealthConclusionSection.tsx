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
    <div className="bg-gradient-to-b from-ca-surface to-ca-bg border border-ca-primary/40 rounded-2xl p-6 space-y-5 shadow-xl shadow-ca-primary/10 light:bg-gradient-to-b light:from-ca-surface light:to-ca-surface-raised">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-ca-primary/10 border border-ca-primary/20 text-ca-primary">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-ca-text light:text-ca-text">{title}</h2>
            <p className="text-xs text-ca-text-muted light:text-ca-text-muted">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono-code bg-ca-primary-soft/60 border border-ca-primary/80 text-ca-primary">
            <ShieldCheck className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
            <span>{confidenceLabel}</span>
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {conclusion.headline && (
          <h3 className="text-base font-bold text-ca-text light:text-ca-text font-sans tracking-tight">
            {conclusion.headline}
          </h3>
        )}

        {conclusion.statement && (
          <p className="text-xs text-ca-text-muted light:text-ca-text-muted leading-relaxed font-sans">
            {conclusion.statement}
          </p>
        )}
      </div>

      {conclusion.assessment && (
        <section
          aria-label={conclusion.assessment.detailsLabel}
          className="rounded-xl border border-ca-border/80 bg-ca-surface/50 p-4 space-y-3 light:bg-ca-surface light:border-ca-border"
        >
          <h3 className="text-sm font-semibold text-ca-text light:text-ca-text">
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
                <dt className="text-xs font-medium text-ca-text-muted light:text-ca-text-muted">
                  {dimension.title}
                </dt>
                <dd className="text-sm font-semibold text-ca-text light:text-ca-text">
                  {dimension.label}
                </dd>
                <p className="text-xs leading-relaxed text-ca-text-muted light:text-ca-text-muted">
                  {dimension.explanation}
                </p>
              </div>
            ))}
          </dl>
          {conclusion.assessment.details.length > 0 && (
            <ul className="space-y-2 border-t border-ca-border/70 pt-3 light:border-ca-border">
              {conclusion.assessment.details.map((detail, index) => (
                <li key={detail.label + '-' + index} className="flex flex-col gap-0.5 text-xs sm:flex-row sm:items-start sm:justify-between">
                  <span className="text-ca-text-muted light:text-ca-text-muted">{detail.label}</span>
                  <span className="text-ca-text light:text-ca-text">{detail.explanation}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Analytical Factor Metrics & Reasoning Link */}
      <div className="pt-3 border-t border-ca-border/80 flex flex-wrap items-center justify-between gap-3 light:border-ca-border">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-2.5 py-1 rounded-lg bg-ca-surface border border-ca-border text-ca-text-muted font-mono-code light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
            <span className="text-purple-400 font-bold mr-1.5">
              {conclusion.primaryEvidenceCount}
            </span>
            <span>{t('ui.conclusion.primaryDrivers')}</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-ca-surface border border-ca-border text-ca-text-muted font-mono-code light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
            <span className="text-emerald-400 font-bold mr-1.5">
              {conclusion.supportingEvidenceCount}
            </span>
            <span>{t('ui.conclusion.supportingFactors')}</span>
          </div>

          <div className="px-2.5 py-1 rounded-lg bg-ca-surface border border-ca-border text-ca-text-muted font-mono-code light:bg-ca-surface light:border-ca-border light:text-ca-text-muted">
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
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ca-text-muted hover:text-ca-text bg-ca-surface-raised/80 hover:bg-ca-surface-raised/80 border border-ca-border/80 transition-colors light:bg-ca-surface-raised light:border-ca-border light:text-ca-text-muted light:hover:bg-ca-surface-raised light:hover:text-ca-text"
          >
            <GitFork className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
            <span>{t('ui.conclusion.traceReasoning')}</span>
            <ArrowUpRight className="w-3 h-3 opacity-70" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
