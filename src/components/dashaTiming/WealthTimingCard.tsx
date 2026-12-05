import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Coins,
  HelpCircle,
  Landmark,
  TrendingUp,
  Trophy,
  Target,
  Layers
} from 'lucide-react';
import type {
  WealthTimingProduct,
  DashaWealthHierarchySynthesis
} from '../../product/dasha-timing/dashaTimingTypes';
import { formatPlanetName } from '../fullNatalReport/reportUtils';
import { formatEnum, getEffectBadgeClass } from '../lifeAnalysis/lifeAnalysisUx';
import { EmptyState } from '../fullNatalReport/EmptyState';

export interface WealthTimingCardProps {
  readonly timing?: WealthTimingProduct;
  readonly hierarchy?: DashaWealthHierarchySynthesis;
  readonly onOpenEvidence?: (evidenceIds: readonly string[]) => void;
}

export const WealthTimingCard: React.FC<WealthTimingCardProps> = ({
  timing,
  hierarchy,
  onOpenEvidence
}) => {
  const { t } = useTranslation('dasha');
  if (!timing || timing.status === 'UNAVAILABLE') {
    return (
      <EmptyState
        title={t('timing.wealthUnavailableTitle')}
        message={t('timing.wealthUnavailableMessage')}
        icon={<Coins className="w-5 h-5 text-amber-400" aria-hidden="true" />}
      />
    );
  }

  const periods = [
    timing.mahadasha ? { ...timing.mahadasha, title: 'Mahadasha', role: 'PRIMARY' as const } : undefined,
    timing.antardasha ? { ...timing.antardasha, title: 'Antardasha', role: 'MODIFIER' as const } : undefined,
    timing.pratyantardasha ? { ...timing.pratyantardasha, title: 'Pratyantardasha', role: 'TRIGGER' as const } : undefined
  ].filter((p): p is NonNullable<typeof p> => p !== undefined);

  return (
    <article
      aria-labelledby="wealth-timing-card-heading"
      className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Coins className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 id="wealth-timing-card-heading" className="text-sm sm:text-base font-semibold text-slate-100">
              {t('timing.wealthTitle')}
            </h3>
            <p className="text-xs text-slate-400">
              {t('timing.wealthDescription')}
            </p>
          </div>
        </div>
        <span className="text-[10px] font-mono-code uppercase px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
          {t('timing.matrixTitle')}
        </span>
      </div>

      {/* Synthesized 4D Hierarchy Summary Banner */}
      {hierarchy && (
        <div className="bg-amber-950/30 border border-amber-500/30 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span className="text-xs font-mono-code font-bold text-amber-200">
                {t('timing.synthesizedHierarchy')}
              </span>
            </div>
            {hierarchy.evidenceIds && hierarchy.evidenceIds.length > 0 && onOpenEvidence && (
              <button
                type="button"
                onClick={() => onOpenEvidence(hierarchy.evidenceIds)}
                className="inline-flex items-center gap-1 text-[11px] font-mono-code text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('timing.viewEvidence', { count: hierarchy.evidenceIds.length })}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-code">
            {hierarchy.dimensions.map((dim) => (
              <div
                key={dim.dimension}
                className="bg-slate-950/70 border border-slate-800/90 rounded-lg p-2 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-medium">
                    {dim.dimension.charAt(0) + dim.dimension.slice(1).toLowerCase()}
                  </span>
                  <span className="text-[9px] text-slate-500">
                    {formatEnum(dim.resolutionStatus)}
                    {dim.governingLevel && dim.dominantLevel !== 'NONE'
                      ? ` · ${dim.governingLevel} / ${dim.dominantLevel}`
                      : ''}
                  </span>
                </div>
                <div className="pt-0.5">
                  <span
                    className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${getEffectBadgeClass(
                      dim.overallEffect ?? dim.resolutionStatus
                    )}`}
                  >
                    {formatEnum(dim.overallEffect ?? dim.resolutionStatus)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {hierarchy.summary && (
            <p className="text-xs text-slate-300 font-serif-astro leading-relaxed">
              {hierarchy.summary}
            </p>
          )}
        </div>
      )}

      {/* Desktop/Tablet 4x3 Matrix Grid Table */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse font-mono-code">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-slate-400 text-[10px] uppercase">
              <th className="py-2.5 px-3 font-semibold">{t('timing.activePeriodRole')}</th>
              <th className="py-2.5 px-3 font-semibold">
                <span className="flex items-center gap-1">
                  <Landmark className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                  {t('timing.accumulation')}
                </span>
              </th>
              <th className="py-2.5 px-3 font-semibold">
                <span className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                  {t('timing.gains')}
                </span>
              </th>
              <th className="py-2.5 px-3 font-semibold">
                <span className="flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-amber-400" aria-hidden="true" />
                  {t('timing.fortune')}
                </span>
              </th>
              <th className="py-2.5 px-3 font-semibold">
                <span className="flex items-center gap-1">
                  <Target className="w-3 h-3 text-purple-400" aria-hidden="true" />
                  {t('timing.speculation')}
                </span>
              </th>
              <th className="py-2.5 px-3 font-semibold text-right">{t('timing.evidence')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {periods.map((p) => {
              const hasEvidence = p.evidenceIds && p.evidenceIds.length > 0;

              return (
                <tr key={p.period} className="hover:bg-slate-800/30 transition-colors">
                  {/* Period & Lord & Role */}
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-200">
                        {p.period} ({p.title})
                      </span>
                      <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-semibold border border-slate-700">
                        {p.role}
                      </span>
                    </div>
                    {p.planet && (
                      <div className="text-[11px] font-serif-astro text-amber-300">
                        {formatPlanetName(p.planet)}
                      </div>
                    )}
                  </td>

                  {/* Accumulation Cell */}
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getEffectBadgeClass(
                        p.dimensions.accumulation
                      )}`}
                    >
                      {formatEnum(p.dimensions.accumulation)}
                    </span>
                  </td>

                  {/* Gains Cell */}
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getEffectBadgeClass(
                        p.dimensions.gains
                      )}`}
                    >
                      {formatEnum(p.dimensions.gains)}
                    </span>
                  </td>

                  {/* Fortune Cell */}
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getEffectBadgeClass(
                        p.dimensions.fortune
                      )}`}
                    >
                      {formatEnum(p.dimensions.fortune)}
                    </span>
                  </td>

                  {/* Speculation Cell */}
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${getEffectBadgeClass(
                        p.dimensions.speculation
                      )}`}
                    >
                      {formatEnum(p.dimensions.speculation)}
                    </span>
                  </td>

                  {/* Evidence / Why */}
                  <td className="py-3 px-3 text-right">
                    {hasEvidence && onOpenEvidence ? (
                      <button
                        type="button"
                        onClick={() => onOpenEvidence(p.evidenceIds)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/20 transition-colors cursor-pointer text-[11px]"
                      >
                        <HelpCircle className="w-3 h-3" aria-hidden="true" />
                        <span>{t('timing.why')}</span>
                      </button>
                    ) : (
                      <span className="text-slate-500 text-[10px]">{t('timing.rule')}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked View */}
      <div className="sm:hidden space-y-3">
        {periods.map((p) => {
          const hasEvidence = p.evidenceIds && p.evidenceIds.length > 0;

          return (
            <div
              key={p.period}
              className="bg-slate-950/60 border border-slate-800/90 rounded-xl p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code font-bold text-xs text-slate-200">
                      {p.period} • {p.title}
                    </span>
                    <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-slate-800 text-amber-300 font-semibold border border-slate-700">
                      {p.role}
                    </span>
                  </div>
                  {p.planet && (
                    <span className="block text-xs font-serif-astro text-amber-300">
                      {formatPlanetName(p.planet)}
                    </span>
                  )}
                </div>
                {hasEvidence && onOpenEvidence && (
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(p.evidenceIds)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[11px] font-mono-code cursor-pointer"
                  >
                    <HelpCircle className="w-3 h-3" aria-hidden="true" />
                    <span>{t('timing.why')}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono-code">
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{t('timing.accumulation')}</span>
                  <span className={`text-[10px] font-bold ${getEffectBadgeClass(p.dimensions.accumulation)} px-1.5 py-0.5 rounded border inline-block`}>
                    {formatEnum(p.dimensions.accumulation)}
                  </span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{t('timing.gains')}</span>
                  <span className={`text-[10px] font-bold ${getEffectBadgeClass(p.dimensions.gains)} px-1.5 py-0.5 rounded border inline-block`}>
                    {formatEnum(p.dimensions.gains)}
                  </span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{t('timing.fortune')}</span>
                  <span className={`text-[10px] font-bold ${getEffectBadgeClass(p.dimensions.fortune)} px-1.5 py-0.5 rounded border inline-block`}>
                    {formatEnum(p.dimensions.fortune)}
                  </span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{t('timing.speculation')}</span>
                  <span className={`text-[10px] font-bold ${getEffectBadgeClass(p.dimensions.speculation)} px-1.5 py-0.5 rounded border inline-block`}>
                    {formatEnum(p.dimensions.speculation)}
                  </span>
                </div>
              </div>

              {p.statement && (
                <p className="text-xs text-slate-300 font-serif-astro leading-relaxed pt-1">
                  {p.statement}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-slate-500 italic pt-1">
        {t('timing.classicalPrinciple')}
      </p>
    </article>
  );
};
