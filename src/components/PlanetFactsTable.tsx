import React from 'react';
import { PlanetFacts, DignityStatus, PlanetCondition, Planet } from '../types';
import { PLANETS_METADATA } from '../data/astroData';
import { Flame, ShieldAlert, Sparkles, Navigation } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../i18n/useAstrologyNames';
import { enumLabel } from '../i18n/enumLabels';

interface PlanetFactsTableProps {
  planetFacts: Record<Planet, any>;
}

export const PlanetFactsTable: React.FC<PlanetFactsTableProps> = ({ planetFacts }) => {
  const { t } = useTranslation('astrology');
  const { t: tEnum } = useTranslation('enums');
  const { planetName, signName, nakshatraName } = useAstrologyNames();
  const planets = Object.values(Planet);

  const getDignityBadge = (status: DignityStatus) => {
    switch (status) {
      case DignityStatus.EXALTED:
        return (
          <span className="px-2 py-0.5 text-xs font-bold bg-amber-500/10 text-amber-300 border border-amber-500/30 rounded-full inline-flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> {enumLabel(tEnum, 'dignityStatus', status)}
          </span>
        );
      case DignityStatus.DEBILITATED:
        return (
          <span className="px-2 py-0.5 text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30 rounded-full inline-flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> {enumLabel(tEnum, 'dignityStatus', status)}
          </span>
        );
      case DignityStatus.MOOLATRIKONA:
        return (
          <span className="px-2 py-0.5 text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 rounded-full">
            {enumLabel(tEnum, 'dignityStatus', status)}
          </span>
        );
      case DignityStatus.OWN_SIGN:
        return (
          <span className="px-2 py-0.5 text-xs font-semibold bg-ca-primary/10 text-ca-primary border border-ca-primary/30 rounded-full">
            {enumLabel(tEnum, 'dignityStatus', status)}
          </span>
        );
      default:
        return <span className="text-xs text-ca-text-muted">{enumLabel(tEnum, 'dignityStatus', status)}</span>;
    }
  };

  const getCombustionBadge = (condition: PlanetCondition, dist?: number) => {
    switch (condition) {
      case PlanetCondition.DEEP_COMBUST:
        return (
          <span className="px-2 py-0.5 text-xs font-bold bg-orange-500/20 text-orange-300 border border-orange-500/40 rounded-full inline-flex items-center gap-1">
            <Flame className="w-3 h-3 text-orange-400" /> {enumLabel(tEnum, 'planetCondition', PlanetCondition.DEEP_COMBUST)} ({dist}°)
          </span>
        );
      case PlanetCondition.COMBUST:
        return (
          <span className="px-2 py-0.5 text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-full inline-flex items-center gap-1">
            <Flame className="w-3 h-3 text-amber-400" /> {enumLabel(tEnum, 'planetCondition', PlanetCondition.COMBUST)} ({dist}°)
          </span>
        );
      default:
        return <span className="text-xs text-ca-text-muted">-</span>;
    }
  };

  return (
    <div className="bg-ca-surface/90 border border-ca-border rounded-2xl overflow-hidden shadow-xl">
      <div className="p-5 border-b border-ca-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold font-serif-astro text-ca-text">
            {t('planetaryFactsTitle')}
          </h3>
          <p className="text-xs text-ca-text-muted">
            {t('planetaryFactsDescription')}
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-ca-text-muted">
          <thead className="bg-ca-bg text-xs text-ca-text-muted uppercase tracking-wider font-mono-code border-b border-ca-border">
            <tr>
              <th className="px-4 py-3">{t('planet')}</th>
              <th className="px-4 py-3">{t('longitude')}</th>
              <th className="px-4 py-3">{t('houseHeader')}</th>
              <th className="px-4 py-3">{t('signRasi')}</th>
              <th className="px-4 py-3">{t('nakshatraPada')}</th>
              <th className="px-4 py-3">{t('dignity')}</th>
              <th className="px-4 py-3">{t('combustionAsta')}</th>
              <th className="px-4 py-3">{t('motion')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ca-border/60">
            {planets.map((planet) => {
              const fact = planetFacts[planet];
              if (!fact) return null;

              const meta = PLANETS_METADATA[planet];
              const degInSign = (fact.position.eclipticLongitude % 30).toFixed(2);
              const isRetro = fact.position.motion.retrograde;

              return (
                <tr key={planet} className="hover:bg-ca-surface-raised/40 transition-colors">
                  {/* Planet */}
                  <td className="px-4 py-3 font-medium text-ca-text flex items-center space-x-2.5">
                    <span className="w-7 h-7 rounded-lg bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center font-bold text-ca-primary text-xs">
                      {meta.code}
                    </span>
                    <div>
                      <span className="font-bold text-ca-text">{planetName(planet)}</span>
                      <span className="text-xs text-ca-text-muted block font-serif-astro">
                        {meta.sanskritName}
                      </span>
                    </div>
                  </td>

                  {/* Longitude */}
                  <td className="px-4 py-3 font-mono-code text-ca-primary">
                    {(fact.position?.eclipticLongitude ?? fact.position?.longitude ?? 0).toFixed(2)}°
                  </td>

                  {/* House */}
                  <td className="px-4 py-3 font-semibold text-purple-300 font-mono-code">
                    {t('house')} {fact.house}
                  </td>

                  {/* Sign */}
                  <td className="px-4 py-3">
                    <span className="font-semibold text-ca-text">
                      {signName(fact.sign)}
                    </span>
                    <span className="text-xs text-ca-text-muted block font-mono-code">
                      {fact.signMetadata?.sanskritName || ''} ({degInSign}°)
                    </span>
                  </td>

                  {/* Nakshatra & Pada */}
                  <td className="px-4 py-3">
                    <span className="font-medium text-ca-text">
                      {nakshatraName(fact.nakshatraResult?.nakshatra)}
                    </span>
                    <span className="text-xs text-ca-text-muted block font-mono-code">
                      {t('pada')} {fact.nakshatraResult?.padaNumber ?? 1} • {t('lord')}:{' '}
                      {fact.nakshatraMetadata?.lord && PLANETS_METADATA[fact.nakshatraMetadata.lord as Planet]
                        ? planetName(fact.nakshatraMetadata.lord as Planet)
                        : t('notAvailable')}
                    </span>
                  </td>

                  {/* Dignity */}
                  <td className="px-4 py-3">{getDignityBadge(fact.dignity.status)}</td>

                  {/* Combustion */}
                  <td className="px-4 py-3">
                    {getCombustionBadge(fact.state.condition, (fact.state as any)?.combustionDistanceDegrees)}
                  </td>

                  {/* Motion */}
                  <td className="px-4 py-3 font-mono-code text-xs">
                    {isRetro ? (
                      <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 border border-rose-500/30 rounded font-bold">
                        {enumLabel(tEnum, 'motionState', 'RETROGRADE')} (R)
                      </span>
                    ) : (
                      <span className="text-emerald-400">
                        {enumLabel(tEnum, 'motionState', 'DIRECT')} ({fact.position?.motion?.speed !== undefined ? fact.position.motion.speed.toFixed(2) : '1.00'}°/d)
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
