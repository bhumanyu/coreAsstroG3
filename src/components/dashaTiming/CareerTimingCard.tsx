import React from 'react';
import { useTranslation } from 'react-i18next';
import { Briefcase, HelpCircle, Layers } from 'lucide-react';
import type {
  CareerTimingProduct,
  CareerDashaProductProjection,
  CareerDashaTimingProjectionState,
  DashaCareerHierarchySynthesis
} from '../../product/dasha-timing/dashaTimingTypes';
import { formatPlanetName } from '../fullNatalReport/reportUtils';
import { getEffectBadgeClass } from '../lifeAnalysis/lifeAnalysisUx';
import { careerDashaPeriodLabels, careerDashaProjectionStateLabel } from '../../product/dasha-timing/careerDashaTimingPresentation';
import { careerStatusLabel } from '../../product/analysis/careerPresentation/careerStatusLabels';
import { EmptyState } from '../fullNatalReport/EmptyState';

export interface CareerTimingCardProps {
  readonly timing?: CareerTimingProduct;
  readonly canonical?: CareerDashaProductProjection;
  readonly projectionState?: CareerDashaTimingProjectionState;
  readonly hierarchy?: DashaCareerHierarchySynthesis;
  readonly onOpenEvidence?: (evidenceIds: readonly string[]) => void;
}

export const CareerTimingCard: React.FC<CareerTimingCardProps> = ({
  timing: legacyTiming,
  hierarchy: legacyHierarchy,
  canonical,
  projectionState,
  onOpenEvidence
}) => {
  const timing = canonical?.timing ?? legacyTiming;
  const { t, i18n } = useTranslation('dasha');
  const { t: tEnum } = useTranslation('enums');
  const stateLabel = projectionState
    ? careerDashaProjectionStateLabel(projectionState.state, i18n.language)
    : undefined;
  const hierarchy = canonical?.canonical.hierarchy;
  const overview = canonical ? canonical.canonical : projectionState ? undefined : legacyHierarchy;
  const overviewEvidence = canonical
    ? [...new Set([timing?.mahadasha, timing?.antardasha, timing?.pratyantardasha].flatMap(period => period?.evidenceIds ?? []))]
    : legacyHierarchy?.evidenceIds ?? [];
  if (!timing || (!canonical && timing.status === 'UNAVAILABLE')) {
    return (
      <EmptyState
        title={t('timing.careerUnavailableTitle')}
        message={stateLabel ?? t('timing.careerUnavailableMessage')}
        icon={<Briefcase className="w-5 h-5 text-indigo-400" aria-hidden="true" />}
      />
    );
  }

  const periods = [
    timing.mahadasha ? { ...timing.mahadasha, title: 'Mahadasha' } : undefined,
    timing.antardasha ? { ...timing.antardasha, title: 'Antardasha' } : undefined,
    timing.pratyantardasha ? { ...timing.pratyantardasha, title: 'Pratyantardasha' } : undefined
  ].filter((p): p is NonNullable<typeof p> => p !== undefined);

  return (
    <article
      aria-labelledby="career-timing-card-heading"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Briefcase className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 id="career-timing-card-heading" className="text-sm sm:text-base font-semibold text-slate-100">
              {t('timing.careerTitle')}
            </h3>
            <p className="text-xs text-slate-400">
              {t('timing.careerDescription')}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
          {stateLabel ?? t('timing.careerFieldActivations')}
        </span>
      </div>

      {/* Synthesized Hierarchy Overview Banner */}
      {overview && (
        <div className="bg-indigo-950/40 border border-indigo-500/30 rounded-xl p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" aria-hidden="true" />
              <span className="text-xs font-mono-code font-bold text-indigo-200">
                {t('timing.hierarchicalSynthesis')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono-code uppercase text-slate-400">
                {careerStatusLabel(tEnum, 'dashaHierarchyResolutionStatus', overview.resolutionStatus)}
                {overview.governingLevel && overview.dominantLevel !== 'NONE'
                  ? ` · ${overview.governingLevel} / ${overview.dominantLevel}`
                  : ''}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-mono-code font-bold uppercase border ${getEffectBadgeClass(
                  overview.overallEffect === 'INSUFFICIENT_DATA' ? null : overview.overallEffect
                )}`}
              >
                {t('timing.synthesized')}: {overview.overallEffect === null ? careerStatusLabel(tEnum, 'dashaHierarchyResolutionStatus', overview.resolutionStatus) : careerStatusLabel(tEnum, 'activationEffect', overview.overallEffect)}
              </span>
            </div>
          </div>

          {(canonical ? hierarchy?.rationale : legacyHierarchy?.summary) && (
            <p className="text-xs text-slate-300 font-serif-astro leading-relaxed">
              {canonical ? hierarchy?.rationale : legacyHierarchy?.summary}
            </p>
          )}

          {overviewEvidence.length > 0 && onOpenEvidence && (
            <div className="pt-1.5 flex justify-end">
              <button
                type="button"
                onClick={() => onOpenEvidence(overviewEvidence)}
                className="inline-flex items-center gap-1 text-[11px] font-mono-code text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('timing.viewSynthesizedEvidence', { count: overviewEvidence.length })}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Individual Periods Breakdown with Hierarchical Roles */}
      {periods.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {periods.map((p) => {
            const hasEvidence = p.evidenceIds && p.evidenceIds.length > 0;
            const labels = careerDashaPeriodLabels(tEnum, p);

            return (
              <div
                key={p.period}
                className="bg-slate-950/60 border border-slate-800/90 rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-code text-[11px] font-bold text-slate-300">
                        {p.period} • {p.title}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase border ${getEffectBadgeClass(
                        p.effect === 'INSUFFICIENT_DATA' ? null : p.effect
                      )}`}
                    >
                      {labels.effect}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono-code uppercase px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 font-semibold">
                      {t('timing.role')}: {labels.role} · {labels.direction}
                    </span>
                    {p.planet && (
                      <p className="text-xs font-serif-astro font-semibold text-indigo-300">
                        {t('timing.lord')}: {formatPlanetName(p.planet)}
                      </p>
                    )}
                  </div>

                  {p.statement && (
                    <p className="text-xs text-slate-300 leading-relaxed font-serif-astro">
                      {p.statement}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono-code">
                  <span className="text-slate-500">
                    {hasEvidence ? t('timing.evidencePoints', { count: p.evidenceIds.length }) : canonical ? t('timing.evidencePoints', { count: 0 }) : t('timing.ruleDerived')}
                  </span>
                  {hasEvidence && onOpenEvidence && (
                    <button
                      type="button"
                      onClick={() => onOpenEvidence(p.evidenceIds)}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />
                      <span>{t('timing.why')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-xs text-slate-400 p-3 bg-slate-950/40 rounded-xl border border-slate-800">
          {t('timing.noCareerPeriods')}
        </div>
      )}
    </article>
  );
};
