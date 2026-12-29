import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlanetReportItem } from '../../types';
import { formatLongitude } from './reportUtils';
import { EvidenceList } from './EvidenceList';
import { Compass, Eye, Shield, Flame } from 'lucide-react';
import { useAstrologyNames } from '../../i18n/useAstrologyNames';
import { enumLabel } from '../../i18n/enumLabels';

interface PlanetAnalysisCardProps {
  readonly item: PlanetReportItem;
}

export const PlanetAnalysisCard: React.FC<PlanetAnalysisCardProps> = ({ item }) => {
  const { t } = useTranslation('reports');
  const { t: tEnum } = useTranslation('enums');
  const { planetName, signName, nakshatraName } = useAstrologyNames();
  const nakshatraLabel = item.nakshatraResult?.nakshatra
    ? nakshatraName(item.nakshatraResult.nakshatra)
    : t('common:notAvailable');
  const pada = item.nakshatraResult?.padaNumber || 'N/A';
  const dignityStatus = typeof item.dignity === 'string' ? item.dignity : (item.dignity as { status?: string } | undefined)?.status || 'NEUTRAL';
  const stateCondition = item.state?.condition || 'NORMAL';
  const isRetrograde = item.state?.motion?.retrograde;

  return (
    <div className="bg-ca-bg/70 border border-ca-border/90 rounded-xl p-4.5 space-y-3.5 hover:border-ca-border transition-colors">
      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-ca-border">
        <div className="flex items-center gap-2.5">
          <span className="text-base font-bold text-ca-text font-serif-astro">
            {planetName(item.planet)}
          </span>
          <span className="px-2 py-0.5 rounded text-[11px] font-mono-code bg-ca-primary/10 text-ca-primary border border-ca-primary/20 font-semibold">
            {signName(item.sign)} • {t('fullNatal.components.planets.house', { number: item.house })}
          </span>
          <span className="text-xs font-mono-code text-ca-text-muted">
            {formatLongitude(item.longitude)}
          </span>
        </div>

        {/* Dignity and State Badges */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {isRetrograde && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase bg-amber-500/10 text-amber-400 border border-amber-500/30">
              [R] {t('fullNatal.components.planets.retrograde')}
            </span>
          )}
          {stateCondition !== 'NORMAL' && (
            <span className="px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
              <Flame className="w-3 h-3 text-rose-400" />
              {enumLabel(tEnum, 'planetCondition', stateCondition)}
            </span>
          )}
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-mono-code font-bold uppercase border ${
              dignityStatus === 'EXALTED'
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : dignityStatus === 'DEBILITATED'
                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                : dignityStatus === 'MOOLATRIKONA' || dignityStatus === 'OWN_SIGN'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-ca-surface-raised text-ca-text-muted border-ca-border'
            }`}
          >
            {enumLabel(tEnum, 'dignityStatus', dignityStatus)}
          </span>
        </div>
      </div>

      {/* Grid of Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        {/* Nakshatra */}
        <div className="bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/80 space-y-0.5">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.planets.nakshatraPada')}</span>
          <p className="font-semibold text-ca-text font-mono-code">
            {nakshatraLabel} <span className="text-ca-primary">({t('fullNatal.components.planets.pada')} {pada})</span>
          </p>
        </div>

        {/* Functional Roles */}
        <div className="bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/80 space-y-0.5">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.planets.functionalRoles')}</span>
          <p className="font-semibold text-purple-300">
            {item.functionalRoles && item.functionalRoles.length > 0
              ? item.functionalRoles.join(', ')
              : t('fullNatal.components.planets.none')}
          </p>
        </div>

        {/* Aspects Cast / Received Summary */}
        <div className="bg-ca-surface/60 p-2.5 rounded-lg border border-ca-border/80 space-y-0.5 sm:col-span-2 lg:col-span-1">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.planets.aspectInteraction')}</span>
          <p className="text-ca-text-muted font-mono-code text-[11px]">
            {t('fullNatal.components.planets.cast')} <span className="text-ca-primary font-bold">{item.castAspects?.length || 0}</span> | {t('fullNatal.components.planets.received')} <span className="text-purple-300 font-bold">{item.receivedAspects?.length || 0}</span>
          </p>
        </div>
      </div>

      {/* Evidence */}
      {item.evidence && item.evidence.length > 0 && (
        <EvidenceList evidence={item.evidence} title={t('fullNatal.components.planets.evidenceTitle', { planet: planetName(item.planet) })} />
      )}
    </div>
  );
};
