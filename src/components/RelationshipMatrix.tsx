import React from 'react';
import { useAstrologyNames } from '../i18n/useAstrologyNames';
import { Planet, Relationship } from '../types';
import { PLANETS_METADATA } from '../data/astroData';
import { calculateNaturalRelationship } from '../engine/astroEngine';
import { Heart, ShieldAlert, Minus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const RelationshipMatrix: React.FC = () => {
  const { t } = useTranslation('astrology');
  const { planetName } = useAstrologyNames();
  const classicalPlanets = [
    Planet.SUN,
    Planet.MOON,
    Planet.MARS,
    Planet.MERCURY,
    Planet.JUPITER,
    Planet.VENUS,
    Planet.SATURN
  ];

  const getRelBadge = (rel: Relationship) => {
    switch (rel) {
      case Relationship.FRIEND:
        return (
          <span className="px-2 py-1 text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 rounded-md inline-flex items-center gap-1 justify-center w-full">
            <Heart className="w-3 h-3 text-emerald-400 fill-emerald-400/30" /> {t('relationshipFriend')}
          </span>
        );
      case Relationship.ENEMY:
        return (
          <span className="px-2 py-1 text-xs font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded-md inline-flex items-center gap-1 justify-center w-full">
            <ShieldAlert className="w-3 h-3 text-rose-400" /> {t('relationshipEnemy')}
          </span>
        );
      case Relationship.NEUTRAL:
      default:
        return (
          <span className="px-2 py-1 text-xs font-medium bg-ca-surface-raised text-ca-text-muted border border-ca-border/60 rounded-md inline-flex items-center gap-1 justify-center w-full">
            <Minus className="w-3 h-3 text-ca-text-muted" /> {t('relationshipNeutral')}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-5 shadow-xl">
        <h3 className="text-lg font-bold font-serif-astro text-ca-text">
          {t('relationshipTitle')}
        </h3>
        <p className="text-xs text-ca-text-muted mt-0.5">
          {t('relationshipDescription')}
        </p>
      </div>

      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl overflow-hidden shadow-xl p-4">
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead>
              <tr className="border-b border-ca-border text-ca-text-muted font-mono-code uppercase">
                <th className="p-3 text-left">{t('planetToward')}</th>
                {classicalPlanets.map((p) => (
                  <th key={p} className="p-3">
                    <span className="block font-bold text-ca-text">{PLANETS_METADATA[p].code}</span>
                    <span className="text-[10px] text-ca-text-muted font-sans">
                      {planetName(p)}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ca-border/60">
              {classicalPlanets.map((p1) => (
                <tr key={p1} className="hover:bg-ca-surface-raised/40 transition-colors">
                  <td className="p-3 text-left font-bold text-ca-text font-mono-code flex items-center space-x-2">
                    <span className="w-6 h-6 rounded bg-ca-primary/10 border border-ca-primary/20 text-ca-primary flex items-center justify-center text-[10px]">
                      {PLANETS_METADATA[p1].code}
                    </span>
                    <div>
                      <span className="block">{planetName(p1)}</span>
                      <span className="text-[10px] text-ca-text-muted font-serif-astro font-normal">
                        {PLANETS_METADATA[p1].sanskritName}
                      </span>
                    </div>
                  </td>

                  {classicalPlanets.map((p2) => {
                    if (p1 === p2) {
                      return (
                        <td key={p2} className="p-2 bg-ca-bg/60">
                          <span className="text-ca-text-muted font-mono-code font-bold">{t('self')}</span>
                        </td>
                      );
                    }

                    const rel = calculateNaturalRelationship(p1, p2);
                    return (
                      <td key={p2} className="p-2">
                        {getRelBadge(rel)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
