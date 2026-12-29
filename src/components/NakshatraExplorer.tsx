import React, { useState } from 'react';
import { NAKSHATRAS_METADATA, PLANETS_METADATA } from '../data/astroData';
import { calculateNakshatra, normalizeDegree, calculateSign } from '../engine/astroEngine';
import { Search, Compass, Sparkles, Filter } from 'lucide-react';
import { Planet } from '../types';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../i18n/useAstrologyNames';

export const NakshatraExplorer: React.FC = () => {
  const { t } = useTranslation('astrology');
  const { planetName, signName, nakshatraName } = useAstrologyNames();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLord, setSelectedLord] = useState<string>('ALL');
  const [calcDegree, setCalcDegree] = useState<string>('213.3333333333');

  const parsedDeg = parseFloat(calcDegree) || 0;
  const nakResult = calculateNakshatra(parsedDeg);
  const signResult = calculateSign(parsedDeg);

  const filteredNakshatras = NAKSHATRAS_METADATA.filter((item) => {
    const matchesSearch =
      nakshatraName(item.nakshatra).toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.sanskritName || '').includes(searchTerm) ||
      (item.deity || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesLord = selectedLord === 'ALL' || item.lord === selectedLord;
    return matchesSearch && matchesLord;
  });

  return (
    <div className="space-y-6">
      {/* Interactive Longitude Calculator Card */}
      <div className="bg-gradient-to-r from-ca-surface via-ca-primary-soft/40 to-ca-surface border border-ca-primary/30 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <span className="text-xs font-mono-code font-bold uppercase tracking-wider text-purple-400 bg-purple-500/10 px-2.5 py-1 border border-purple-500/20 rounded-md inline-block">
              {t('nakshatraEngine')}
            </span>
            <h3 className="text-lg font-bold font-serif-astro text-ca-text">
              {t('calculateNakshatraPada')}
            </h3>
            <p className="text-xs text-ca-text-muted">
              {t('longitudePrompt')}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <input
                type="number"
                step="0.0000000001"
                value={calcDegree}
                onChange={(e) => setCalcDegree(e.target.value)}
                placeholder={t('degreePlaceholder')}
                aria-label={t('degreePlaceholder')}
                className="bg-ca-bg border border-ca-primary/50 focus:border-ca-primary rounded-xl px-4 py-2.5 text-sm font-mono-code text-ca-primary focus:outline-none focus:ring-1 focus:ring-ca-primary w-full sm:w-48 shadow-inner"
              />
              <span className="absolute right-3 top-2.5 text-xs text-ca-text-muted font-mono-code">°</span>
            </div>

            <div className="bg-ca-bg border border-ca-border rounded-xl p-3 flex items-center space-x-3 text-xs">
              <div>
                <span className="text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('nakshatra')}</span>
                <span className="font-bold text-amber-300 text-sm font-serif-astro">
                  {nakshatraName(nakResult.nakshatra)}
                </span>
              </div>
              <div className="h-6 w-px bg-ca-surface-raised" />
              <div>
                <span className="text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('pada')}</span>
                <span className="font-bold text-purple-300 font-mono-code">
                  {t('pada')} {nakResult.padaNumber}
                </span>
              </div>
              <div className="h-6 w-px bg-ca-surface-raised" />
              <div>
                <span className="text-ca-text-muted block text-[10px] uppercase font-mono-code">{t('sign')}</span>
                <span className="font-bold text-ca-text">
                  {signName(signResult)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-ca-text-muted absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t('searchNakshatraPlaceholder')}
            aria-label={t('searchNakshatraPlaceholder')}
            className="w-full bg-ca-bg border border-ca-border focus:border-ca-primary rounded-lg pl-9 pr-3 py-1.5 text-xs text-ca-text focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-ca-primary" />
          <span className="text-xs text-ca-text-muted">{t('vimshottariLord')}</span>
          <select
            value={selectedLord}
            onChange={(e) => setSelectedLord(e.target.value)}
            className="bg-ca-bg border border-ca-border rounded-lg px-3 py-1.5 text-xs text-ca-primary font-semibold focus:outline-none"
          >
            <option value="ALL">{t('allNineLords')}</option>
            {Object.values(Planet).map((p) => (
              <option key={p} value={p}>
                {planetName(p)} ({PLANETS_METADATA[p].sanskritName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Nakshatras Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNakshatras.map((nak) => {
          const lordInfo = nak.lord ? PLANETS_METADATA[nak.lord] : undefined;
          return (
            <div
              key={nak.number}
              className="bg-ca-surface/90 hover:bg-ca-surface border border-ca-border hover:border-ca-primary/40 rounded-xl p-4 transition-all shadow-md group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-md bg-ca-primary/10 text-ca-primary border border-ca-primary/20 text-[11px] font-mono-code font-bold flex items-center justify-center">
                      {nak.number}
                    </span>
                    <h4 className="text-base font-bold font-serif-astro text-ca-text group-hover:text-ca-primary transition-colors">
                      {nakshatraName(nak.nakshatra)}
                    </h4>
                    <span className="text-xs text-ca-text-muted font-serif-astro">
                      {nak.sanskritName}
                    </span>
                  </div>
                  <p className="text-xs text-ca-text-muted mt-1">
                    {t('deity')}: <span className="text-ca-text font-medium">{nak.deity || t('notAvailable')}</span>
                  </p>
                </div>

                {lordInfo && (
                  <span className="px-2 py-0.5 text-[10px] font-mono-code font-bold uppercase bg-purple-500/10 text-purple-300 border border-purple-500/20 rounded">
                    {t('lord')}: {nak.lord ? planetName(nak.lord) : t('notAvailable')}
                  </span>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-ca-border/80 grid grid-cols-2 gap-2 text-xs font-mono-code">
                <div>
                  <span className="text-[10px] text-ca-text-muted block uppercase">{t('startDegree')}</span>
                  <span className="text-ca-text-muted">
                    {nak.startDegree !== undefined ? `${nak.startDegree.toFixed(2)}°` : t('notAvailable')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-ca-text-muted block uppercase">{t('endDegree')}</span>
                  <span className="text-ca-text-muted">
                    {nak.endDegree !== undefined ? `${nak.endDegree.toFixed(2)}°` : t('notAvailable')}
                  </span>
                </div>
                <div className="col-span-2 text-[11px] text-ca-text-muted mt-1 flex items-center space-x-1">
                  <Sparkles className="w-3 h-3 text-ca-primary" />
                  <span>{t('symbol')}: {nak.symbol || t('notAvailable')}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
