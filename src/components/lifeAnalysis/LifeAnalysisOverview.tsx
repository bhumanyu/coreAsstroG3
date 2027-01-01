import { formatDomainDisplayName } from '../../product/life-analysis/domainPresentationUtils';
import { LifeAnalysisNarrative } from './LifeAnalysisNarrative';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Compass, Sparkles, TrendingUp, AlertTriangle, ShieldCheck } from 'lucide-react';
import type {
  LifeAnalysisOverallViewModel,
  LifeAnalysisCompletenessViewModel
} from '../../product/life-analysis/lifeAnalysisTypes';
import type { LifeAnalysisConfidence } from '../../domain/synthesis';
import {
  formatEnum,
  getStatusBadgeClass,
  getConfidenceBadgeClass
} from './lifeAnalysisUx';

interface LifeAnalysisOverviewProps {
  readonly overall: LifeAnalysisOverallViewModel;
  readonly completeness: LifeAnalysisCompletenessViewModel;
  readonly confidence: LifeAnalysisConfidence;
}

export const LifeAnalysisOverview: React.FC<LifeAnalysisOverviewProps> = ({
  overall,
  completeness,
  confidence
}) => {
  const { t, i18n } = useTranslation('reports');
  const strongest = overall.strongestDomainIds ?? [];
  const challenged = overall.challengedDomainIds ?? [];
  return (
    <section
      aria-labelledby="overview-heading"
      className="bg-ca-surface/90 border border-ca-border rounded-2xl p-6 shadow-xl relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-96 h-96 bg-ca-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ca-border/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center text-ca-primary">
            <Compass className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="overview-heading" className="text-lg font-semibold text-ca-text">
              {t('lifeAnalysis.overviewTitle')}
            </h2>
            <p className="text-xs text-ca-text-muted">
              {t('lifeAnalysis.overviewDescription')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadgeClass(
              overall.status
            )}`}
          >
            {formatEnum(overall.status, i18n.language)}
          </span>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono-code border flex items-center gap-1.5 ${getConfidenceBadgeClass(
              confidence
            )}`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            {t('lifeAnalysis.confidence')}: {formatEnum(confidence, i18n.language)}
          </span>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-mono-code bg-ca-surface-raised/80 text-ca-text-muted border border-ca-border">
            {formatEnum(completeness.overall, i18n.language)}
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <LifeAnalysisNarrative value={overall.statement} className="text-sm sm:text-base text-ca-text leading-relaxed font-serif-astro" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-2">
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              <span>{t('lifeAnalysis.strongestAreas')}</span>
            </div>
            {strongest.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {strongest.map((name) => (
                  <span
                    key={name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-xs font-medium"
                  >
                    <Sparkles className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                    {formatDomainDisplayName(name, i18n.language)}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-ca-text-muted">
                {t('lifeAnalysis.noDominantDomain')}
              </span>
            )}
          </div>

          <div className="bg-ca-bg/60 border border-ca-border/80 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 mb-2">
              <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              <span>{t('lifeAnalysis.growthAreas')}</span>
            </div>
            {challenged.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {challenged.map((name) => (
                  <span
                    key={formatDomainDisplayName(name, i18n.language)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-medium"
                  >
                    {formatDomainDisplayName(name, i18n.language)}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-xs text-ca-text-muted">
                {t('lifeAnalysis.noChallenges')}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
