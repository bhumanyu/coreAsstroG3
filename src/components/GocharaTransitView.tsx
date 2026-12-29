import React, { useState, useMemo } from 'react';
import { Horoscope, Planet, Sign, AyanamsaType } from '../types';
import { calculateTransit } from '../engine/transitEngine';
import { calculateCurrentTransitLongitudes } from '../engine/transitEphemeris';
import { PLANETS_METADATA, SIGNS_METADATA } from '../data/astroData';
import { Calendar, Compass, Eye, ShieldAlert, Sparkles, Clock, Layers, Orbit } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAstrologyNames } from '../i18n/useAstrologyNames';

interface GocharaTransitViewProps {
  horoscope: Horoscope;
}

export const GocharaTransitView: React.FC<GocharaTransitViewProps> = ({ horoscope }) => {
  const { t } = useTranslation('astrology');
  const { planetName, signName, nakshatraName } = useAstrologyNames();
  const [transitDateStr, setTransitDateStr] = useState<string>(
    new Date().toISOString().slice(0, 16)
  );

  const natalMoonLong =
    horoscope.planetFacts[Planet.MOON]?.position?.eclipticLongitude ??
    horoscope.planetFacts[Planet.MOON]?.position?.longitude ??
    0;
  const natalAscLong =
    horoscope.rasiChart?.ascendantLongitude ??
    horoscope.rasiChart?.ascendant?.longitude ??
    0;

  const transitDate = useMemo(() => {
    return new Date(transitDateStr || Date.now());
  }, [transitDateStr]);

  const transitLongitudes = useMemo(() => {
    return calculateCurrentTransitLongitudes(transitDate, horoscope.birthDetails.ayanamsa);
  }, [transitDate, horoscope.birthDetails.ayanamsa]);

  const transitAnalysis = useMemo(() => {
    return calculateTransit({
      at: transitDate.toISOString(),
      natalMoonLongitude: natalMoonLong,
      natalAscendantLongitude: natalAscLong,
      transitLongitudes
    });
  }, [transitDate, natalMoonLong, natalAscLong, transitLongitudes]);

  const setPresetDate = (monthsOffset: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthsOffset);
    setTransitDateStr(d.toISOString().slice(0, 16));
  };

  const keyPlanets = [Planet.SATURN, Planet.JUPITER, Planet.RAHU, Planet.KETU, Planet.MARS];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-ca-primary-soft/80 via-ca-surface to-ca-surface-raised border border-ca-primary/20 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 bg-ca-primary/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center space-x-2 text-ca-primary text-xs font-mono-code mb-1">
              <Orbit className="w-4 h-4 animate-spin-slow text-ca-primary" />
              <span>{t('gocharaContractTag')}</span>
            </div>
            <h2 className="text-2xl font-bold font-serif-astro text-ca-text">
              {t('gocharaTitle')}
            </h2>
            <p className="text-xs text-ca-text-muted mt-1 max-w-2xl">
              {t('gocharaDescription')}
            </p>
          </div>

          {/* Date Picker & Preset Quick Actions */}
          <div className="bg-ca-surface/90 border border-ca-border rounded-xl p-4 flex flex-col gap-3 min-w-[320px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ca-text-muted flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-ca-primary" />
                {t('transitTimestamp')}
              </span>
              <span className="text-[10px] font-mono-code bg-ca-primary/20 text-ca-primary px-2 py-0.5 rounded">
                {horoscope.birthDetails.ayanamsa}
              </span>
            </div>

            <input
              type="datetime-local"
              aria-label={t('transitTimestamp')}
              value={transitDateStr}
              onChange={(e) => setTransitDateStr(e.target.value)}
              className="bg-ca-bg border border-ca-border/80 rounded-lg px-3 py-1.5 text-xs text-ca-text focus:outline-none focus:border-ca-primary font-mono-code w-full"
            />

            <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono-code">
              <button
                onClick={() => setTransitDateStr(new Date().toISOString().slice(0, 16))}
                className="px-2 py-1 bg-ca-primary/20 hover:bg-ca-primary/30 text-ca-primary border border-ca-primary/30 rounded transition-colors cursor-pointer"
              >
                {t('now')}
              </button>
              <button
                onClick={() => setPresetDate(6)}
                className="px-2 py-1 bg-ca-surface-raised hover:bg-ca-surface-hover text-ca-text-muted border border-ca-border rounded transition-colors cursor-pointer"
              >
                {t('sixMonths')}
              </button>
              <button
                onClick={() => setPresetDate(12)}
                className="px-2 py-1 bg-ca-surface-raised hover:bg-ca-surface-hover text-ca-text-muted border border-ca-border rounded transition-colors cursor-pointer"
              >
                {t('oneYear')}
              </button>
            </div>
          </div>
        </div>

        {/* Natal Baselines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-ca-border/80">
          <div className="bg-ca-surface/60 border border-ca-border/80 rounded-xl p-3 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-ca-primary/10 border border-ca-primary/20 flex items-center justify-center text-ca-primary font-bold">
              🌙
            </div>
            <div>
              <span className="text-[10px] text-ca-text-muted uppercase font-mono-code block">{t('natalMoon')}</span>
              <span className="text-sm font-bold text-ca-text font-serif-astro">
                {transitAnalysis.natalMoonSign}
              </span>
              <span className="text-[11px] text-ca-text-muted font-mono-code ml-2">
                ({natalMoonLong.toFixed(2)}°)
              </span>
            </div>
          </div>

          <div className="bg-ca-surface/60 border border-ca-border/80 rounded-xl p-3 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-ca-warning/10 border border-ca-warning/20 flex items-center justify-center text-ca-warning font-bold">
              🌅
            </div>
            <div>
              <span className="text-[10px] text-ca-text-muted uppercase font-mono-code block">{t('natalAscendant')}</span>
              <span className="text-sm font-bold text-ca-text font-serif-astro">
                {transitAnalysis.natalAscendantSign}
              </span>
              <span className="text-[11px] text-ca-text-muted font-mono-code ml-2">
                ({natalAscLong.toFixed(2)}°)
              </span>
            </div>
          </div>

          {transitAnalysis.results[Planet.SATURN] && (
            <div className="bg-ca-surface/60 border border-ca-border/80 rounded-xl p-3 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 font-bold">
                🪐
              </div>
              <div>
                <span className="text-[10px] text-ca-text-muted uppercase font-mono-code block">{t('saturnGochara')}</span>
                <span className="text-sm font-bold text-purple-300 font-serif-astro">
                  {t('houseFromMoon', { number: transitAnalysis.results[Planet.SATURN]?.housePosition.fromMoon })}
                </span>
                <span className="text-[11px] text-ca-text-muted font-mono-code block">
                  {t('inSign', { sign: transitAnalysis.results[Planet.SATURN]?.position.sign })}
                </span>
              </div>
            </div>
          )}

          {transitAnalysis.results[Planet.JUPITER] && (
            <div className="bg-ca-surface/60 border border-ca-border/80 rounded-xl p-3 flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-ca-success/10 border border-ca-success/20 flex items-center justify-center text-ca-success font-bold">
                ✨
              </div>
              <div>
                <span className="text-[10px] text-ca-text-muted uppercase font-mono-code block">{t('jupiterGochara')}</span>
                <span className="text-sm font-bold text-ca-success font-serif-astro">
                  {t('houseFromMoon', { number: transitAnalysis.results[Planet.JUPITER]?.housePosition.fromMoon })}
                </span>
                <span className="text-[11px] text-ca-text-muted font-mono-code block">
                  {t('inSign', { sign: transitAnalysis.results[Planet.JUPITER]?.position.sign })}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Primary Key Transits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {keyPlanets.map((planet) => {
          const meta = PLANETS_METADATA[planet];
          const res = transitAnalysis.results[planet];
          if (!res) return null;
          return (
            <div
              key={planet}
              className="bg-ca-surface/90 border border-ca-border hover:border-ca-primary/40 rounded-xl p-4 transition-all shadow-md"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{meta.symbol}</span>
                  <span className="text-sm font-bold text-ca-text">{planetName(planet)}</span>
                </div>
                <span className="text-[10px] font-mono-code px-2 py-0.5 rounded bg-ca-surface-raised text-ca-text-muted">
                  {res.position.longitude.toFixed(1)}°
                </span>
              </div>

              <div className="text-xs space-y-1.5 mt-3 pt-2 border-t border-ca-border/80">
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('transitSign')}</span>
                  <span className="font-semibold text-ca-text">{signName(res.position.sign)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('nakshatra')}:</span>
                  <span className="font-mono-code text-ca-primary text-[11px]">
                    {nakshatraName(res.position.nakshatraResult.nakshatra)} P{res.position.nakshatraResult.padaNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('fromMoon')}</span>
                  <span className="font-bold text-ca-primary">
                    {t('houseFromMoon', { number: res.housePosition.fromMoon })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ca-text-muted">{t('fromLagna')}</span>
                  <span className="font-bold text-purple-400">
                    {t('houseFromLagna', { number: res.housePosition.fromAscendant })}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comprehensive Gochara Table */}
      <div className="bg-ca-surface/90 border border-ca-border rounded-xl overflow-hidden shadow-lg">
        <div className="p-4 bg-ca-surface border-b border-ca-border flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Compass className="w-4 h-4 text-ca-primary" />
            <h3 className="text-sm font-bold text-ca-text font-serif-astro">
              {t('allTransitPositions')}
            </h3>
          </div>
          <span className="text-xs text-ca-text-muted font-mono-code">
            {t('wholeSignCalculations')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ca-text-muted font-sans">
            <thead className="bg-ca-bg/80 text-ca-text-muted text-[11px] uppercase font-mono-code border-b border-ca-border">
              <tr>
                <th className="py-3 px-4">{t('planet')}</th>
                <th className="py-3 px-4">{t('transitLongitude')}</th>
                <th className="py-3 px-4">{t('transitSign')}</th>
                <th className="py-3 px-4">{t('nakshatraPada')}</th>
                <th className="py-3 px-4 text-center">{t('houseFromMoonHeader')}</th>
                <th className="py-3 px-4 text-center">{t('houseFromLagnaHeader')}</th>
                <th className="py-3 px-4">{t('activeDrishtiTargets')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ca-border/60 font-mono-code text-[12px]">
              {Object.values(transitAnalysis.results).map((res) => {
                const planet = res.planet;
                const meta = PLANETS_METADATA[planet];

                return (
                  <tr key={planet} className="hover:bg-ca-surface-raised/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-ca-text flex items-center space-x-2 font-sans">
                      <span className="text-base">{meta.symbol}</span>
                      <div>
                        <span>{planetName(planet)}</span>
                        <span className="block text-[10px] text-ca-text-muted font-mono-code">{meta.sanskritName}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-ca-text-muted">
                      {res.position.longitude.toFixed(2)}°
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-ca-surface-raised text-ca-text font-medium">
                        {signName(res.position.sign)} ({res.position.signNumber})
                      </span>
                    </td>

                    <td className="py-3 px-4 text-ca-text-muted">
                      <span className="text-ca-primary">
                        {nakshatraName(res.position.nakshatraResult.nakshatra)}
                      </span>{' '}
                      <span className="text-ca-text-muted">
                        ({t('pada')} {res.position.nakshatraResult.padaNumber})
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="px-2.5 py-1 rounded-full bg-ca-primary/10 text-ca-primary border border-ca-primary/30 font-bold">
                        H{res.housePosition.fromMoon}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span className="px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/30 font-bold">
                        H{res.housePosition.fromAscendant}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-sans text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {res.aspects.map((asp, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 bg-ca-surface-raised/90 text-ca-text-muted border border-ca-border/80 px-2 py-0.5 rounded text-[11px]"
                            title={asp.description}
                          >
                            <Eye className="w-3 h-3 text-ca-primary" />
                            <span className="font-semibold text-ca-text">{asp.targetSign}</span>
                            <span className="text-[10px] text-ca-text-muted font-mono-code">
                              ({asp.targetHouseFromMoon}H Moon / {asp.targetHouseFromAscendant}H Lagna)
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
