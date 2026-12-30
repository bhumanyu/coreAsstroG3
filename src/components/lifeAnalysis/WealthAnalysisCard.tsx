import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Coins,
  ShieldCheck,
  Compass,
  Activity,
  Zap,
  TrendingUp,
  Vault,
  Trophy,
  Target,
  HelpCircle
} from 'lucide-react';
import type {
  LifeAnalysisWealthDetailViewModel,
  LifeAnalysisDomainSummaryViewModel
} from '../../product/life-analysis/lifeAnalysisTypes';
import type { WhyExperienceViewModel } from '../../product/life-analysis/lifeAnalysisEvidenceTypes';
import {
  formatEnum,
  getVargaBadgeClass,
  getEffectBadgeClass,
  getWealthDimensionColor
} from './lifeAnalysisUx';
import { DomainPromiseBadge } from './DomainPromiseBadge';
import { LifeAnalysisEvidencePanel } from './LifeAnalysisEvidencePanel';

interface WealthAnalysisCardProps {
  readonly detail?: LifeAnalysisWealthDetailViewModel;
  readonly summary?: LifeAnalysisDomainSummaryViewModel;
  readonly why?: WhyExperienceViewModel;
}

export const WealthAnalysisCard: React.FC<WealthAnalysisCardProps> = ({
  detail,
  summary,
  why
}) => {
  const [isWhyOpen, setIsWhyOpen] = useState(false);
  const { t } = useTranslation('wealth');
  const { t: tReports } = useTranslation('reports');

  if (!detail) {
    return null;
  }

  return (
    <article
      aria-labelledby="wealth-analysis-heading"
      className="bg-ca-surface/90 border border-ca-border rounded-2xl p-6 space-y-5 shadow-md light:bg-ca-surface/80 "
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-ca-border/80 light:border-ca-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Coins className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="wealth-analysis-heading" className="text-base font-semibold text-ca-text ">
              {tReports('lifeAnalysis.wealthCard.title')}
            </h3>
            <p className="text-xs text-ca-text-muted ">
              {tReports('lifeAnalysis.wealthCard.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {why && (
            <button
              type="button"
              onClick={() => setIsWhyOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tReports('lifeAnalysis.whyConclusion')}</span>
            </button>
          )}
          {summary && <DomainPromiseBadge promise={summary.strength} />}
        </div>
      </div>

      {detail.headline && (
        <h4 className="text-sm font-semibold text-amber-300 font-serif-astro">
          {detail.headline}
        </h4>
      )}

      {detail.statement && (
        <p className="text-xs sm:text-sm text-ca-text-muted leading-relaxed font-serif-astro">
          {detail.statement}
        </p>
      )}
      <section aria-label={t('scopeLimitations.title')} className="rounded-xl border border-ca-border/80 bg-ca-bg/40 p-4 light:bg-ca-surface-raised light:border-ca-border">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-ca-text-muted ">
          {t('scopeLimitations.title')}
        </h4>
        <ul className="mt-2 space-y-1 text-[11px] leading-relaxed text-ca-text-muted ">
          <li>{t('scopeLimitations.exposure')}</li>
          <li>{t('scopeLimitations.history')}</li>
          <li>{t('scopeLimitations.capacitySuitability')}</li>
          <li>{t('scopeLimitations.probabilityAdvice')}</li>
        </ul>
      </section>

      {/* Structural Factors — 3 Distinct Concepts: Natal Promise ≠ D2 Hora ≠ Timing */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-amber-400" aria-hidden="true" />
            {tReports('lifeAnalysis.natalPromise')}
          </span>
          <p className="text-xs font-semibold text-ca-text ">
            {formatEnum(detail.natalPromise)}
          </p>
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Compass className="w-3 h-3 text-purple-400" aria-hidden="true" />
            {tReports('lifeAnalysis.wealthCard.d2Hora')}
          </span>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getVargaBadgeClass('UNAVAILABLE')}`}
          >
            {formatEnum('UNAVAILABLE')}
          </span>
          <p className="mt-1 text-[10px] leading-relaxed text-ca-text-muted ">{tReports('lifeAnalysis.wealthCard.d2Unavailable')}</p>
          {detail.traceCompleteness && (
            <p className="mt-1 text-[10px] text-ca-text-muted ">
              {tReports('lifeAnalysis.traceCompleteness', { value: formatEnum(detail.traceCompleteness.status) })} · {tReports('lifeAnalysis.diagnosticsCount', { count: detail.traceCompleteness.diagnostics.length })}
            </p>
          )}
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Activity className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            {tReports('lifeAnalysis.currentDasha')}
          </span>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getEffectBadgeClass(
              detail.currentDashaEffect
            )}`}
          >
            {formatEnum(detail.currentDashaEffect)}
          </span>
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" aria-hidden="true" />
            {tReports('lifeAnalysis.currentTransit')}
          </span>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getEffectBadgeClass(
              detail.currentTransitEffect
            )}`}
          >
            {formatEnum(detail.currentTransitEffect)}
          </span>
        </div>
      </div>

      {/* 4 Wealth Dimensions Matrix */}
      <div className="space-y-2 pt-2">
        <span className="text-[11px] font-mono-code text-ca-text-muted block">
          {detail.manifestationSynthesis
            ? tReports('lifeAnalysis.wealthCard.dimensionsTitleManifestation')
            : tReports('lifeAnalysis.wealthCard.dimensionsTitle')}
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-ca-bg/70 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
            <div className="flex items-center gap-1.5 text-xs text-ca-text-muted font-medium mb-1">
              <Vault className="w-3.5 h-3.5 text-ca-primary" aria-hidden="true" />
              <span>{tReports('lifeAnalysis.wealthCard.accumulation')}</span>
            </div>
            <span className={`text-xs font-semibold ${getWealthDimensionColor(detail.manifestationSynthesis?.dimensions.ACCUMULATION?.status ?? detail.accumulationStatus)}`}>
              {formatEnum(detail.manifestationSynthesis?.dimensions.ACCUMULATION?.status ?? detail.accumulationStatus)}
            </span>
            {detail.manifestationSynthesis?.dimensions.ACCUMULATION?.summary && (
              <p className="text-[11px] text-ca-text-muted leading-tight">
                {detail.manifestationSynthesis.dimensions.ACCUMULATION.summary}
              </p>
            )}
          </div>

          <div className="bg-ca-bg/70 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
            <div className="flex items-center gap-1.5 text-xs text-ca-text-muted font-medium mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>{tReports('lifeAnalysis.wealthCard.gains')}</span>
            </div>
            <span className={`text-xs font-semibold ${getWealthDimensionColor(detail.manifestationSynthesis?.dimensions.GAINS?.status ?? detail.gainsStatus)}`}>
              {formatEnum(detail.manifestationSynthesis?.dimensions.GAINS?.status ?? detail.gainsStatus)}
            </span>
            {detail.manifestationSynthesis?.dimensions.GAINS?.summary && (
              <p className="text-[11px] text-ca-text-muted leading-tight">
                {detail.manifestationSynthesis.dimensions.GAINS.summary}
              </p>
            )}
          </div>

          <div className="bg-ca-bg/70 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
            <div className="flex items-center gap-1.5 text-xs text-ca-text-muted font-medium mb-1">
              <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>{tReports('lifeAnalysis.wealthCard.fortune')}</span>
            </div>
            <span className={`text-xs font-semibold ${getWealthDimensionColor(detail.manifestationSynthesis?.dimensions.FORTUNE?.status ?? detail.fortuneStatus)}`}>
              {formatEnum(detail.manifestationSynthesis?.dimensions.FORTUNE?.status ?? detail.fortuneStatus)}
            </span>
            {detail.manifestationSynthesis?.dimensions.FORTUNE?.summary && (
              <p className="text-[11px] text-ca-text-muted leading-tight">
                {detail.manifestationSynthesis.dimensions.FORTUNE.summary}
              </p>
            )}
          </div>

          <div className="bg-ca-bg/70 border border-ca-border/80 rounded-xl p-3 space-y-1 light:bg-ca-surface-raised light:border-ca-border">
            <div className="flex items-center gap-1.5 text-xs text-ca-text-muted font-medium mb-1">
              <Target className="w-3.5 h-3.5 text-purple-400" aria-hidden="true" />
              <span>{tReports('lifeAnalysis.wealthCard.speculation')}</span>
            </div>
            <span className={`text-xs font-semibold ${getWealthDimensionColor(detail.manifestationSynthesis?.dimensions.SPECULATION?.status ?? detail.speculationStatus)}`}>
              {formatEnum(detail.manifestationSynthesis?.dimensions.SPECULATION?.status ?? detail.speculationStatus)}
            </span>
            {detail.manifestationSynthesis?.dimensions.SPECULATION?.summary && (
              <p className="text-[11px] text-ca-text-muted leading-tight">
                {detail.manifestationSynthesis.dimensions.SPECULATION.summary}
              </p>
            )}
          </div>
        </div>

        {/* Note on independence of accumulation vs speculation */}
        <p className="text-[11px] text-ca-text-muted/80 light:text-ca-text-muted italic mt-1.5">
          {tReports('lifeAnalysis.wealthCard.independenceNote')}
        </p>
      </div>

      {/* Domain Evidence Modal Dialog */}
      {why && (
        <LifeAnalysisEvidencePanel
          isOpen={isWhyOpen}
          onClose={() => setIsWhyOpen(false)}
          title={tReports('lifeAnalysis.wealthCard.evidenceTitle')}
          domain="WEALTH"
          why={why}
        />
      )}
    </article>
  );
};
