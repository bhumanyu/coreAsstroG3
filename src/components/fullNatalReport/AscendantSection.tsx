import React from 'react';
import { useTranslation } from 'react-i18next';
import { AscendantSection as AscendantSectionType } from '../../types';
import { EmptyState } from './EmptyState';
import { PartialStateNotice } from './PartialStateNotice';
import { formatLongitude, formatPlanetName, formatSignName } from './reportUtils';
import { Compass, User, Eye } from 'lucide-react';

interface AscendantSectionProps {
  readonly section: AscendantSectionType;
}

export const AscendantSection: React.FC<AscendantSectionProps> = ({ section }) => {
  const { t } = useTranslation('reports');
  if (section.status === 'UNAVAILABLE') {
    return <EmptyState title={t('fullNatal.components.ascendant.unavailableTitle')} message={t('fullNatal.components.ascendant.unavailableMessage')} />;
  }

  return (
    <div className="space-y-4">
      {section.status === 'PARTIAL' && <PartialStateNotice message={t('fullNatal.components.partial.ascendant')} />}

      {/* Main Attributes */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {section.sign !== undefined && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.ascendant.lagnaSign')}</span>
            <span className="text-sm font-bold font-serif-astro text-ca-text">{formatSignName(section.sign)}</span>
          </div>
        )}

        {section.longitude !== undefined && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.ascendant.lagnaLongitude')}</span>
            <span className="text-sm font-mono-code text-ca-text">{formatLongitude(section.longitude)}</span>
          </div>
        )}

        {section.lord !== undefined && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.ascendant.lagnaLord')}</span>
            <span className="text-sm font-bold text-ca-primary">{formatPlanetName(section.lord)}</span>
          </div>
        )}

        {section.lordHouse !== undefined && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.ascendant.lordInHouse')}</span>
            <span className="text-sm font-mono-code font-bold text-purple-300">{t('fullNatal.components.ascendant.house', { number: section.lordHouse })}</span>
          </div>
        )}

        {section.lordSign !== undefined && (
          <div className="bg-ca-bg/60 p-3.5 rounded-xl border border-ca-border space-y-1">
            <span className="text-[10px] font-mono-code uppercase text-ca-text-muted block">{t('fullNatal.components.ascendant.lordInSign')}</span>
            <span className="text-sm font-serif-astro text-ca-text">{formatSignName(section.lordSign)}</span>
          </div>
        )}
      </div>

      {/* Occupants & Received Aspects */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Occupants */}
        <div className="bg-ca-bg/60 p-4 rounded-xl border border-ca-border space-y-2">
          <span className="text-[11px] font-mono-code font-bold uppercase text-ca-text-muted flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-ca-primary" /> {t('fullNatal.components.ascendant.occupantPlanets', { count: section.occupants.length })}
          </span>
          {section.occupants.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {section.occupants.map((planet) => (
                <span key={planet} className="px-3 py-1 bg-ca-primary/10 text-ca-primary border border-ca-primary/20 rounded-lg text-xs font-mono-code font-semibold">
                  {formatPlanetName(planet)}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ca-text-muted italic">{t('fullNatal.components.ascendant.noOccupants')}</p>
          )}
        </div>

        {/* Received Aspects */}
        <div className="bg-ca-bg/60 p-4 rounded-xl border border-ca-border space-y-2">
          <span className="text-[11px] font-mono-code font-bold uppercase text-ca-text-muted flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-purple-400" /> {t('fullNatal.components.ascendant.receivedAspects', { count: section.receivedAspects.length })}
          </span>
          {section.receivedAspects.length > 0 ? (
            <div className="space-y-1.5">
              {section.receivedAspects.map((aspect, idx) => (
                <div key={idx} className="bg-ca-surface/80 p-2 rounded-lg border border-ca-border text-xs flex items-center justify-between font-mono-code">
                  <span className="text-ca-primary font-semibold">{formatPlanetName(aspect.sourcePlanet)}</span>
                  <span className="text-ca-text-muted text-[11px]">{aspect.aspectType} (from H{aspect.sourceHouse})</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-ca-text-muted italic">{t('fullNatal.components.ascendant.noAspects')}</p>
          )}
        </div>
      </div>
    </div>
  );
};
