import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Briefcase, ShieldCheck, Compass, Activity, Zap, HelpCircle } from 'lucide-react';
import type {
  LifeAnalysisCareerDetailViewModel,
  LifeAnalysisDomainSummaryViewModel
} from '../../product/life-analysis/lifeAnalysisTypes';
import type { WhyExperienceViewModel } from '../../product/life-analysis/lifeAnalysisEvidenceTypes';
import {
  formatEnum,
  getVargaBadgeClass,
  getEffectBadgeClass,
  getStatusBadgeClass
} from './lifeAnalysisUx';
import { DomainPromiseBadge } from './DomainPromiseBadge';
import { LifeAnalysisEvidencePanel } from './LifeAnalysisEvidencePanel';

interface CareerAnalysisCardProps {
  readonly detail?: LifeAnalysisCareerDetailViewModel;
  readonly summary?: LifeAnalysisDomainSummaryViewModel;
  readonly why?: WhyExperienceViewModel;
}

export const CareerAnalysisCard: React.FC<CareerAnalysisCardProps> = ({
  detail,
  summary,
  why
}) => {
  const [isWhyOpen, setIsWhyOpen] = useState(false);
  const { t } = useTranslation('reports');

  if (!detail) {
    return null;
  }

  return (
    <article
      aria-labelledby="career-analysis-heading"
      className="bg-ca-surface/90 border border-ca-border rounded-2xl p-6 space-y-5 shadow-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-ca-border/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center text-ca-primary">
            <Briefcase className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="career-analysis-heading" className="text-base font-semibold text-ca-text">
              {t('lifeAnalysis.careerCard.title')}
            </h3>
            <p className="text-xs text-ca-text-muted">
              {t('lifeAnalysis.careerCard.subtitle')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {why && (
            <button
              type="button"
              onClick={() => setIsWhyOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-ca-primary/10 hover:bg-ca-primary/20 text-ca-primary border border-ca-primary/20 transition-colors focus:outline-none focus:ring-2 focus:ring-ca-primary"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('lifeAnalysis.whyConclusion')}</span>
            </button>
          )}
          {summary && <DomainPromiseBadge promise={summary.strength} />}
        </div>
      </div>

      {detail.headline && (
        <h4 className="text-sm font-semibold text-ca-primary font-serif-astro">
          {detail.headline}
        </h4>
      )}

      {detail.statement && (
        <p className="text-xs sm:text-sm text-ca-text-muted leading-relaxed font-serif-astro">
          {detail.statement}
        </p>
      )}

      {/* Structural Dimension Breakdown — 3 Distinct Concepts: Natal Promise ≠ D10 ≠ Dasha/Transit */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-ca-primary" aria-hidden="true" />
            {t('lifeAnalysis.natalPromise')}
          </span>
          <p className="text-xs font-semibold text-ca-text">
            {formatEnum(detail.natalPromise)}
          </p>
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Compass className="w-3 h-3 text-purple-400" aria-hidden="true" />
            {t('lifeAnalysis.careerCard.d10Dasamsa')}
          </span>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getVargaBadgeClass(
              detail.d10Relationship
            )}`}
          >
            {formatEnum(detail.d10Relationship)}
          </span>
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Activity className="w-3 h-3 text-emerald-400" aria-hidden="true" />
            {t('lifeAnalysis.currentDasha')}
          </span>
          <span
            className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium border ${getEffectBadgeClass(
              detail.currentDashaEffect
            )}`}
          >
            {formatEnum(detail.currentDashaEffect)}
          </span>
        </div>

        <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-3 space-y-1">
          <span className="text-[10px] uppercase font-mono-code text-ca-text-muted flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-400" aria-hidden="true" />
            {t('lifeAnalysis.currentTransit')}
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

      {detail.confidenceCoverage && (
        <section
          aria-label={t('lifeAnalysis.careerCard.evidenceAria')}
          className="rounded-xl border border-ca-border bg-ca-bg/60 p-3 space-y-2"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
            <span className="font-semibold text-ca-text">
              {t('lifeAnalysis.evidenceConfidence', { value: formatEnum(detail.canonicalFinalSynthesis?.confidence ?? 'UNKNOWN') })}
            </span>
            <span className="text-ca-text-muted">
              {t('lifeAnalysis.coverage', { value: formatEnum(detail.confidenceCoverage.status) })}
            </span>
            <span className="text-ca-text-muted">
              {t('lifeAnalysis.evidenceQuality', { value: formatEnum(detail.confidenceCoverage.quality) })}
            </span>
          </div>
          {(detail.confidenceCoverage.missingRequiredLayers.length > 0 ||
            detail.confidenceCoverage.missingSupportingLayers.length > 0 ||
            detail.confidenceCoverage.missingOptionalLayers.length > 0) && (
            <p className="text-[10px] text-ca-text-muted">
              {t('lifeAnalysis.missingLayers', {
                required: detail.confidenceCoverage.missingRequiredLayers.join(', ') || t('lifeAnalysis.none'),
                supporting: detail.confidenceCoverage.missingSupportingLayers.join(', ') || t('lifeAnalysis.none'),
                optional: detail.confidenceCoverage.missingOptionalLayers.join(', ') || t('lifeAnalysis.none')
              })}
            </p>
          )}
          {detail.confidenceReasons && detail.confidenceReasons.length > 0 && (
            <ul className="space-y-1 text-[10px] text-ca-text-muted">
              {detail.confidenceReasons.map((reason, index) => (
                <li key={reason.code + '-' + (reason.layer ?? 'GENERAL') + '-' + index}>
                  {reason.message}
                </li>
              ))}
            </ul>
          )}
          {detail.traceCompleteness && (
            <p className="text-[10px] text-ca-text-muted">
              {t('lifeAnalysis.traceCompleteness', { value: formatEnum(detail.traceCompleteness.status) })} ·{' '}
              {t('lifeAnalysis.diagnosticsCount', { count: detail.traceCompleteness.diagnostics.length })}
            </p>
          )}
        </section>
      )}

      {detail.manifestationSynthesis && detail.manifestationSynthesis.length > 0 ? (
        <div className="pt-2 space-y-2">
          <span className="text-[11px] font-mono-code text-ca-text-muted block">
            {t('lifeAnalysis.careerCard.manifestationModes')}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {detail.manifestationSynthesis.map((syn) => (
              <div
                key={syn.mode}
                className="bg-ca-bg/70 border border-ca-border/80 rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ca-text">
                    {formatEnum(syn.mode)}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${getStatusBadgeClass(
                      syn.status
                    )}`}
                  >
                    {formatEnum(syn.status)}
                  </span>
                </div>
                <p className="text-[11px] text-ca-text-muted leading-snug">
                  {syn.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : detail.dominantManifestations && detail.dominantManifestations.length > 0 ? (
        <div className="pt-2">
          <span className="text-[11px] font-mono-code text-ca-text-muted block mb-2">
            {t('lifeAnalysis.careerCard.dominantArchetypes')}
          </span>
          <div className="flex flex-wrap gap-2">
            {detail.dominantManifestations.map((mode) => (
              <span
                key={mode}
                className="px-2.5 py-1 rounded-lg bg-ca-bg border border-ca-border text-xs font-mono-code text-ca-primary"
              >
                {formatEnum(mode)}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* Domain Evidence Modal Dialog */}
      {why && (
        <LifeAnalysisEvidencePanel
          isOpen={isWhyOpen}
          onClose={() => setIsWhyOpen(false)}
          title={t('lifeAnalysis.careerCard.evidenceTitle')}
          domain="CAREER"
          why={why}
        />
      )}
    </article>
  );
};
