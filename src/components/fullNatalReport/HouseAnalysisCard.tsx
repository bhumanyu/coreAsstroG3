import React from 'react';
import { useTranslation } from 'react-i18next';
import { HouseReportItem } from '../../types';
import { formatPlanetName, formatSignName } from './reportUtils';
import { EvidenceList } from './EvidenceList';
import { Home, User, Eye } from 'lucide-react';

interface HouseAnalysisCardProps {
  readonly item: HouseReportItem;
}

export const HouseAnalysisCard: React.FC<HouseAnalysisCardProps> = ({ item }) => {
  const { t } = useTranslation('reports');
  return (
    <div className="bg-ca-bg/70 border border-ca-border/90 rounded-xl p-4.5 space-y-3 hover:border-ca-border transition-colors">
      {/* House Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-ca-border">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-ca-primary/10 border border-ca-primary/30 text-ca-primary font-mono-code font-bold text-xs">
            H{item.house}
          </span>
          <span className="text-sm font-bold text-ca-text font-serif-astro">
            {t('fullNatal.components.houses.houseSign', { number: item.house, sign: formatSignName(item.sign) })}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono-code">
          <span className="text-ca-text-muted">{t('fullNatal.components.houses.lord')}</span>
          <span className="text-ca-primary font-bold">{formatPlanetName(item.lord)}</span>
          {item.lordHouse !== undefined && (
            <span className="text-purple-300 font-semibold bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
              {t('fullNatal.components.houses.inHouse', { number: item.lordHouse })}
            </span>
          )}
          {item.lordSign !== undefined && (
            <span className="text-ca-text-muted bg-ca-surface-raised px-1.5 py-0.5 rounded border border-ca-border">
              {t('fullNatal.components.houses.inSign', { sign: formatSignName(item.lordSign) })}
            </span>
          )}
        </div>
      </div>

      {/* Occupants & Received Aspects */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="bg-ca-surface/60 p-3 rounded-lg border border-ca-border/80 space-y-1">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted flex items-center gap-1">
            <User className="w-3 h-3 text-ca-primary" /> {t('fullNatal.components.houses.occupants', { count: item.occupants?.length || 0 })}
          </span>
          {item.occupants && item.occupants.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {item.occupants.map((p) => (
                <span key={p} className="px-2 py-0.5 bg-ca-primary/10 text-ca-primary border border-ca-primary/20 rounded font-mono-code text-[11px] font-semibold">
                  {formatPlanetName(p)}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-ca-text-muted italic block pt-0.5">{t('fullNatal.components.houses.unoccupied')}</span>
          )}
        </div>

        <div className="bg-ca-surface/60 p-3 rounded-lg border border-ca-border/80 space-y-1">
          <span className="text-[10px] font-mono-code uppercase text-ca-text-muted flex items-center gap-1">
            <Eye className="w-3 h-3 text-purple-400" /> {t('fullNatal.components.houses.receivedAspects', { count: item.receivedAspects?.length || 0 })}
          </span>
          {item.receivedAspects && item.receivedAspects.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {item.receivedAspects.map((asp: { sourcePlanet?: string; aspectingPlanet?: string; planet?: string }, idx: number) => {
                const pName = asp.sourcePlanet || asp.aspectingPlanet || asp.planet || 'Aspect';
                return (
                  <span key={idx} className="px-2 py-0.5 bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded font-mono-code text-[11px]">
                    {formatPlanetName(pName)}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-ca-text-muted italic block pt-0.5">{t('fullNatal.components.houses.noAspects')}</span>
          )}
        </div>
      </div>

      {/* Evidence */}
      {item.evidence && item.evidence.length > 0 && (
        <EvidenceList evidence={item.evidence} title={t('fullNatal.components.houses.evidenceTitle', { number: item.house })} />
      )}
    </div>
  );
};
