import React, { useMemo, useState } from 'react';
import { Chart, Planet, DignityStatus, PlanetFact, PlanetCondition, PlanetaryPositions } from '../types';
import { SIGNS_METADATA, SIGNS_ORDER, PLANETS_METADATA } from '../data/astroData';
import { calculateSign, calculateDignity, calculateCombustion } from '../engine/astroEngine';
import { useTranslation } from 'react-i18next';
import { enumLabel } from '../i18n/enumLabels';
import { useAstrologyNames } from '../i18n/useAstrologyNames';

import { resolveChartAscendant } from './chartAspects/chartAspectAdapter';
import { useChartAspectProjection } from './chartAspects/useChartAspectProjection';
import { NORTH_HOUSE_COORDINATES, SOUTH_INDIAN_SIGN_LAYOUT, getSouthIndianHouseCoordinates } from './chartAspects/aspectLineGeometry';
import { AspectInteractionLayer } from './chartAspects/AspectInteractionLayer';
import { buildAspectDetailsModel, resolveVisibleAspects } from './chartAspects/aspectDetailsModel';
import { AspectVisibilityControl } from './chartAspects/AspectVisibilityControl';
import { AspectDetailsPanel } from './chartAspects/AspectDetailsPanel';
import { ASPECT_HOUSE_CLASSES, resolveAspectHouseRole, type AspectHouseSelection, type AspectHouseRole } from './chartAspects/TargetHouseHighlight';

interface KundaliChartProps {
  chart: Chart;
  title?: string;
  subtitle?: string;
  planetFacts?: Partial<Record<Planet, PlanetFact>>;
  vargottamaPlanets?: ReadonlySet<Planet>;
}

interface SignPlanetEntry {
  planet: Planet;
  code: string;
  dignity: DignityStatus;
  degree: number;
  retrograde: boolean;
  combust: boolean;
  vargottama: boolean;
}

const getPositionLongitude = (pos: any): number =>
  pos?.eclipticLongitude ?? pos?.longitude ?? pos?.signLongitude ?? 0;

/**
 * Returns the set of planets occupying the same zodiac sign in the D1 (Rasi)
 * chart and the D9 (Navamsa) chart — i.e. vargottama planets.
 */
export const getVargottamaPlanets = (d1Chart?: Chart, d9Chart?: Chart): Set<Planet> => {
  const result = new Set<Planet>();
  const d1Positions = d1Chart?.positions as PlanetaryPositions | undefined;
  const d9Positions = d9Chart?.positions as PlanetaryPositions | undefined;
  if (!d1Positions || !d9Positions) return result;

  (Object.keys(d9Positions) as Planet[]).forEach((planet) => {
    const d1Pos = d1Positions[planet];
    const d9Pos = d9Positions[planet];
    if (!d1Pos || !d9Pos) return;
    const d1Long = getPositionLongitude(d1Pos);
    const d9Long = getPositionLongitude(d9Pos);
    if (calculateSign(d1Long) === calculateSign(d9Long)) {
      result.add(planet);
    }
  });
  return result;
};

const getDignityBadgeClass = (dignity: DignityStatus) => {
  switch (dignity) {
    case DignityStatus.EXALTED:
      return 'text-ca-warning font-bold border-b border-ca-warning/60';
    case DignityStatus.DEBILITATED:
      return 'text-ca-danger font-bold line-through';
    case DignityStatus.MOOLATRIKONA:
      return 'text-ca-success font-semibold';
    case DignityStatus.OWN_SIGN:
      return 'text-ca-primary font-semibold';
    default:
      return 'text-ca-text';
  }
};

interface PlanetMarker {
  symbol: string;
  className: string;
  labelKey: 'legendRetrograde' | 'legendCombust' | 'legendExalted' | 'legendDebilitated' | 'legendVargottama';
}

const getPlanetMarkers = (entry: SignPlanetEntry): PlanetMarker[] => {
  const markers: PlanetMarker[] = [];
  if (entry.retrograde) markers.push({ symbol: '*', className: 'text-ca-text-muted', labelKey: 'legendRetrograde' });
  if (entry.combust) markers.push({ symbol: '^', className: 'text-ca-warning', labelKey: 'legendCombust' });
  if (entry.dignity === DignityStatus.EXALTED)
    markers.push({ symbol: '↑', className: 'text-ca-warning', labelKey: 'legendExalted' });
  if (entry.dignity === DignityStatus.DEBILITATED)
    markers.push({ symbol: '↓', className: 'text-ca-danger', labelKey: 'legendDebilitated' });
  if (entry.vargottama)
    markers.push({ symbol: 'ᵛ', className: 'text-ca-success', labelKey: 'legendVargottama' });
  return markers;
};

const PlanetLabel: React.FC<{
  entry: SignPlanetEntry;
  signName?: string;
  selected?: boolean;
  onSelect?: (planet: Planet) => void;
}> = ({ entry, signName, selected = false, onSelect }) => {
  const { t } = useTranslation('astrology');
  const { t: tEnum } = useTranslation('enums');
  const { planetName } = useAstrologyNames();
  const planetNameText = planetName(entry.planet);
  const markers = getPlanetMarkers(entry);
  const markerText = markers.map((m) => `${m.symbol} ${t(m.labelKey)}`).join(', ');
  const degreeText = `${Math.floor(entry.degree)}°${signName ? ` ${t('tooltipIn')} ${signName}` : ''}`;
  const dignityText = enumLabel(tEnum, 'dignityStatus', entry.dignity);
  const tooltip = [planetNameText, degreeText, dignityText, markerText].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={t(selected ? 'aspects.planetSelected' : 'aspects.selectPlanet', { planet: planetNameText })}
      className={`appearance-none bg-transparent border-0 p-0 m-0 cursor-pointer font-mono-code text-[13px] leading-tight whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ca-primary focus-visible:ring-offset-1 rounded-sm ${getDignityBadgeClass(entry.dignity)}`}
      title={tooltip}
      onClick={() => onSelect?.(entry.planet)}
    >
      {entry.code}
      <sup className="text-[9px] font-semibold tracking-tight">{Math.floor(entry.degree)}°</sup>
      {markers.map((m, idx) => (
        <sup key={idx} className={`text-[10px] font-bold ${m.className}`}>
          {m.symbol}
        </sup>
      ))}
    </button>
  );
};

const ChartLegend: React.FC = () => {
  const { t } = useTranslation('astrology');
  const items: { symbol: string; className: string; labelKey: PlanetMarker['labelKey'] }[] = [
    { symbol: '*', className: 'text-ca-text-muted', labelKey: 'legendRetrograde' },
    { symbol: '^', className: 'text-ca-warning', labelKey: 'legendCombust' },
    { symbol: '↑', className: 'text-ca-warning', labelKey: 'legendExalted' },
    { symbol: '↓', className: 'text-ca-danger', labelKey: 'legendDebilitated' },
    { symbol: 'ᵛ', className: 'text-ca-success', labelKey: 'legendVargottama' }
  ];

  return (
    <div className="mt-4 pt-3 border-t border-ca-border flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
      <span className="text-[10px] uppercase tracking-wider font-mono-code text-ca-text-muted">
        {t('chartLegend')}
      </span>
      {items.map((item) => (
        <span key={item.labelKey} className="text-[11px] font-mono-code text-ca-text-muted flex items-center space-x-1">
          <span className={`font-bold ${item.className}`}>{item.symbol}</span>
          <span>{t(item.labelKey)}</span>
        </span>
      ))}
    </div>
  );
};

// North Indian diamond geometry, expressed in percent of the square canvas.
// Houses 1/4/7/10 are the four diamond regions; 2/3/5/6/8/9/11/12 are the
// eight corner triangles formed by the outer edges, the two diagonals, and the
// inner diamond that joins the side midpoints.
interface NorthHouseGeometry {
  points: string;
  labelWidth: number;
  isDiamond: boolean;
}

const NORTH_HOUSES: Record<number, NorthHouseGeometry> = {
  1: { points: '50,0 75,25 50,50 25,25', labelWidth: 36, isDiamond: true },
  2: { points: '0,0 50,0 25,25', labelWidth: 30, isDiamond: false },
  3: { points: '0,0 0,50 25,25', labelWidth: 30, isDiamond: false },
  4: { points: '0,50 25,75 50,50 25,25', labelWidth: 36, isDiamond: true },
  5: { points: '0,50 0,100 25,75', labelWidth: 30, isDiamond: false },
  6: { points: '0,100 50,100 25,75', labelWidth: 30, isDiamond: false },
  7: { points: '50,100 75,75 50,50 25,75', labelWidth: 36, isDiamond: true },
  8: { points: '50,100 100,100 75,75', labelWidth: 30, isDiamond: false },
  9: { points: '100,50 100,100 75,75', labelWidth: 30, isDiamond: false },
  10: { points: '100,50 75,25 50,50 75,75', labelWidth: 36, isDiamond: true },
  11: { points: '100,0 100,50 75,25', labelWidth: 30, isDiamond: false },
  12: { points: '50,0 100,0 75,25', labelWidth: 30, isDiamond: false }
};

export const KundaliChart: React.FC<KundaliChartProps> = ({
  chart,
  title,
  subtitle,
  planetFacts,
  vargottamaPlanets
}) => {
  const [style, setStyle] = useState<'NORTH' | 'SOUTH'>('NORTH');
  const { t } = useTranslation('astrology');
  const { signName, planetName } = useAstrologyNames();

  const { projection, interaction, selectPlanet, selectHouse, setVisibilityMode, clearSelection } = useChartAspectProjection(chart);
  const details = useMemo(() => buildAspectDetailsModel(projection, interaction), [projection, interaction.selectedPlanet, interaction.selectedHouse]);
  const visible = resolveVisibleAspects(details, interaction.visibilityMode);
  const selection: AspectHouseSelection = interaction.visibilityMode === 'OFF' || details.kind === 'NONE'
    ? { kind: 'NONE' }
    : details.kind === 'PLANET'
      ? { kind: 'PLANET', planet: details.planet, house: details.sourceHouse }
      : { kind: 'HOUSE', house: details.house };
  const getRole = (house: number) => resolveAspectHouseRole(house, selection, visible.outgoing, visible.incoming);
  const ascSign = resolveChartAscendant(chart);
  const ascSignMeta = ascSign ? SIGNS_METADATA[ascSign] : undefined;

  if (!chart || !chart.positions || !ascSign || !ascSignMeta) {
    return (
      <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-6 text-center text-ca-text-muted shadow-xl">
        <h3 className="text-sm font-semibold text-ca-text-muted">{title || t('chart')}</h3>
        <p className="text-xs text-ca-text-muted mt-1">{subtitle || t('chartUnavailable')}</p>
        <AspectDetailsPanel model={details} onClear={clearSelection} hasSelection={interaction.selectedPlanet !== null || interaction.selectedHouse !== null} />
      </div>
    );
  }

  const ascNumber = ascSignMeta.number ?? 1; // 1..12

  // Sun longitude within this chart, used only as a fallback for combustion
  // when natal planetFacts are not supplied (accurate for the D1 chart).
  const chartSunPosition = (chart.positions as PlanetaryPositions)?.[Planet.SUN];
  const chartSunLongitude = chartSunPosition ? getPositionLongitude(chartSunPosition) : undefined;

  // Map each sign (1..12) to list of planets occupying it in this chart
  const signPlanetsMap: Record<number, SignPlanetEntry[]> = {};
  for (let i = 1; i <= 12; i++) {
    signPlanetsMap[i] = [];
  }

  Object.entries(chart.positions).forEach(([pKey, pos]) => {
    const planet = pKey as Planet;
    const longVal = getPositionLongitude(pos);
    const sign = calculateSign(longVal);
    const signMeta = SIGNS_METADATA[sign];
    if (!signMeta) return;
    const signNum = signMeta.number;
    if (!signNum) return;
    const degInSign = longVal % 30;
    const dignity = calculateDignity(planet, sign, degInSign).status;

    const fact = planetFacts?.[planet];
    const motion = pos?.motion ?? fact?.position?.motion;
    const retrograde = fact?.position?.motion?.retrograde ?? motion?.retrograde ?? false;

    let combust = false;
    if (fact?.state?.condition) {
      combust =
        fact.state.condition === PlanetCondition.COMBUST ||
        fact.state.condition === PlanetCondition.DEEP_COMBUST;
    } else if (chartSunLongitude !== undefined && motion) {
      const state = calculateCombustion(planet, longVal, chartSunLongitude, motion);
      combust = state.condition !== PlanetCondition.NORMAL;
    }

    if (signPlanetsMap[signNum]) {
      signPlanetsMap[signNum].push({
        planet,
        code: PLANETS_METADATA[planet]?.code || 'PL',
        dignity,
        degree: degInSign,
        retrograde,
        combust,
        vargottama: vargottamaPlanets?.has(planet) ?? false
      });
    }
  });

  // South Indian Chart Grid (Fixed signs: 12 Aries top-left.. Pisces)
  // Standard South Indian 4x4 Grid Layout:
  // Row 0: Pisces (12), Aries (1), Taurus (2), Gemini (3)
  // Row 1: Aquarius (11), [CENTER], [CENTER], Cancer (4)
  // Row 2: Capricorn (10), [CENTER], [CENTER], Leo (5)
  // Row 3: Sagittarius (9), Scorpio (8), Libra (7), Virgo (6)
  // North Indian Chart: house number -> sign number (whole-sign houses from lagna)
  const getHouseSign = (houseNum: number) => {
    const s = (ascNumber + houseNum - 1) % 12;
    return s === 0 ? 12 : s;
  };

  const northHouses = Array.from({ length: 12 }, (_, i) => i + 1).map((houseNum) => {
    const signNum = getHouseSign(houseNum);
    return {
      houseNum,
      signNum,
      isLagna: houseNum === 1,
      geo: NORTH_HOUSES[houseNum],
      planets: signPlanetsMap[signNum] || []
    };
  });



  return (
    <div className="bg-ca-surface/90 border border-ca-border rounded-2xl p-5 shadow-xl">
      {/* Header & Style Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-ca-border pb-3">
        <div>
          <h3 className="text-base font-bold font-serif-astro text-ca-text flex items-center space-x-2">
            <span>{title || ((chart as any).type ? t('divisionalChart', { type: (chart as any).type }) : t('chart'))}</span>
            <span className="px-2 py-0.5 text-[10px] font-mono-code bg-ca-primary/10 text-ca-primary border border-ca-primary/20 rounded">
              ASC: {signName(ascSign)} ({ascSignMeta.sanskritName})
            </span>
          </h3>
          {subtitle && <p className="text-xs text-ca-text-muted mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center space-x-1 bg-ca-bg p-1 rounded-lg border border-ca-border text-xs">
          <button
            onClick={() => setStyle('NORTH')}
            className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
              style === 'NORTH'
                ? 'bg-ca-primary text-white shadow'
                : 'text-ca-text-muted hover:text-ca-text'
            }`}
          >
            {t('northIndian')}
          </button>
          <button
            onClick={() => setStyle('SOUTH')}
            className={`px-3 py-1 rounded-md font-medium transition-colors cursor-pointer ${
              style === 'SOUTH'
                ? 'bg-ca-primary text-white shadow'
                : 'text-ca-text-muted hover:text-ca-text'
            }`}
          >
            {t('southIndian')}
          </button>
        </div>
      </div>

      <AspectVisibilityControl value={interaction.visibilityMode} onChange={setVisibilityMode} />
      <p className="sr-only" role="status" aria-live="polite">
        {details.kind === 'PLANET' && details.sourceHouse !== null && t('aspects.sourceHouse', { planet: planetName(details.planet), house: details.sourceHouse })}
        {details.kind === 'HOUSE' && t('aspects.houseDetails', { house: details.house })}
        {details.partial && (details.kind !== 'NONE') && ` ${t('aspects.partialRelationships')}`}
      </p>

      {/* Chart Canvas Renders */}
      {style === 'SOUTH' ? (
        /* South Indian Grid Renders */
        <div>
          <div className="aspect-square max-w-md mx-auto relative bg-ca-primary-soft/40 border-2 border-ca-primary/40 p-1.5 rounded-xl shadow-inner">
            <div className="relative w-full h-full grid grid-cols-4 grid-rows-4 gap-0">
              {SOUTH_INDIAN_SIGN_LAYOUT.map((row, rIdx) =>
                row.map((signNum, cIdx) => {
                if (signNum === null) {
                  // Center Box
                  if (rIdx === 1 && cIdx === 1) {
                    return (
                      <div
                        key="center"
                        className="col-span-2 row-span-2 bg-ca-bg/90 border border-ca-primary/20 rounded-lg flex flex-col items-center justify-center p-3 text-center"
                      >
                        <span className="text-lg font-bold font-serif-astro text-ca-primary">
                          {(chart as any).type || 'D1'}
                        </span>
                        <span className="text-[11px] text-ca-text-muted font-mono-code mt-1">
                          {t('lagna')}: {ascSignMeta.sanskritName}
                        </span>
                      </div>
                    );
                  }
                  return null;
                }

                const isLagna = signNum === ascNumber;
                const houseNumber = ((signNum - ascNumber + 12) % 12) + 1;
                const aspectRole = getRole(houseNumber);
                const signMeta = SIGNS_METADATA[SIGNS_ORDER[signNum - 1]];
                const planets = signPlanetsMap[signNum];

                return (
                  <div
                    key={signNum}
                    data-aspect-house={houseNumber}
                    data-aspect-role={aspectRole}
                    className={`relative p-2 rounded-lg border flex flex-col justify-between transition-all overflow-hidden ${
                      aspectRole !== 'NONE' ? ASPECT_HOUSE_CLASSES[aspectRole] + ' border-ca-border' : isLagna
                        ? 'bg-ca-primary-soft/80 border-ca-primary/80 ring-1 ring-ca-primary/50'
                        : 'bg-ca-bg/80 border-ca-border hover:border-ca-border-hover'
                    }`}
                  >
                    {/* Sign Header */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold font-mono-code text-ca-text-muted">
                        {signName(signMeta?.sign)} ({signNum})
                      </span>
                      <HouseSelectButton house={houseNumber} selected={interaction.selectedHouse === houseNumber} onSelect={selectHouse} />
                      {isLagna && (
                        <span className="px-1 py-0.2 text-[9px] font-bold bg-ca-primary text-white rounded font-mono-code">
                          ASC
                        </span>
                      )}
                    </div>

                    {/* Planets List */}
                    <div className="my-1 flex flex-wrap gap-1 text-[11px] font-mono-code">
                      {planets.length === 0 ? (
                        <span className="text-[10px] text-ca-text-muted font-sans italic">{t('empty')}</span>
                      ) : (
                        planets.map((p, pIdx) => (
                          <span
                            key={pIdx}
                            className="px-1 py-0.5 bg-ca-surface/90 rounded border border-ca-border inline-flex items-baseline"
                          >
                            <PlanetLabel
                              entry={p}
                              signName={signName(signMeta?.sign)}
                              selected={interaction.selectedPlanet === p.planet}
                              onSelect={selectPlanet}
                            />
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                );
                })
              )}
              <AspectInteractionLayer relationships={visible.relationships} visible={interaction.visibilityMode !== 'OFF'} coordinates={getSouthIndianHouseCoordinates(ascNumber)} />
            </div>
          </div>
          <ChartLegend />
        </div>
      ) : (
        /* North Indian Diamond Chart (Classic Vedic Layout) */
        <div>
          <div className="aspect-square max-w-md mx-auto relative bg-ca-bg border-2 border-ca-primary/40 rounded-xl overflow-hidden">
            {/* House regions drawn as SVG polygons aligned with the classic
                diamond geometry: 4 diamonds (1/4/7/10) + 8 triangles. */}
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="none"
            >
              {northHouses.map(({ houseNum, isLagna, geo }) => (
                <polygon
                  key={houseNum}
                  points={geo.points}
                  fill={isLagna ? 'var(--ca-chart-cell-lagna)' : 'var(--ca-chart-cell)'}
                  fillOpacity={isLagna ? 0.28 : 0.5}
                  stroke="var(--ca-chart-line)"
                  strokeOpacity={isLagna ? 0.9 : 0.45}
                  strokeWidth={isLagna ? 2 : 1.25}
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            <AspectInteractionLayer relationships={visible.relationships} visible={interaction.visibilityMode !== 'OFF'} coordinates={NORTH_HOUSE_COORDINATES} />

            {/* House labels positioned at each region's centroid so text stays
                clear of the house borders. */}
            <div className="absolute inset-0 z-20">
              {northHouses.map(({ houseNum, signNum, isLagna, geo, planets }) => {
                const signMeta = SIGNS_METADATA[SIGNS_ORDER[signNum - 1]];
                return (
                  <HouseBox
                    key={houseNum}
                    onSelect={selectPlanet}
                    selectedPlanet={interaction.selectedPlanet}
                    houseNum={houseNum}
                    selectedHouse={interaction.selectedHouse}
                    onSelectHouse={selectHouse}
                    aspectRole={getRole(houseNum)}
                    signNum={signNum}
                    planets={planets}
                    isLagna={isLagna}
                    isDiamond={geo.isDiamond}
                    style={{
                      left: `${NORTH_HOUSE_COORDINATES[houseNum]?.x ?? 50}%`,
                      top: `${NORTH_HOUSE_COORDINATES[houseNum]?.y ?? 50}%`,
                      width: `${geo.labelWidth}%`
                    }}
                    signName={signName(signMeta?.sign)}
                  />
                );
              })}
            </div>
          </div>
          <ChartLegend />
        </div>
      )}
      <AspectDetailsPanel model={details} onClear={clearSelection} hasSelection={interaction.selectedPlanet !== null || interaction.selectedHouse !== null} />
    </div>
  );
};

function HouseSelectButton({ house, selected, onSelect }: { house: number; selected: boolean; onSelect?: (house: number) => void }) {
  const { t } = useTranslation('astrology');
  return <button type="button" aria-label={t('aspects.selectHouse', { house })} aria-pressed={selected} onClick={() => onSelect?.(house)} className="rounded border border-ca-border px-1 text-[10px] focus-visible:ring-2 focus-visible:ring-ca-primary">{t('aspects.houseBadge', { house })}</button>;
}

interface HouseBoxProps {
  selectedHouse?: number | null;
  onSelectHouse?: (house: number) => void;
  aspectRole?: AspectHouseRole;
  onSelect?: (planet: Planet) => void;
  selectedPlanet?: Planet | null;
  houseNum: number;
  signNum: number;
  planets: SignPlanetEntry[];
  isLagna?: boolean;
  isDiamond?: boolean;
  signName?: string;
  style: React.CSSProperties;
}

const HouseBox: React.FC<HouseBoxProps> = ({ signNum, planets, isLagna, isDiamond, signName, style, onSelect, selectedPlanet, houseNum, selectedHouse, onSelectHouse, aspectRole = 'NONE' }) => {
  return (
    <div
      data-aspect-house={houseNum}
      data-aspect-role={aspectRole}
      className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center text-center ${ASPECT_HOUSE_CLASSES[aspectRole]}`}
      style={style}
    >
      <div className="flex items-center space-x-1">
        <span
          className={`font-bold font-mono-code ${
            isLagna ? 'text-[13px] text-ca-warning' : 'text-[12px] text-ca-primary'
          }`}
        >
          {signNum}
        </span>
        <HouseSelectButton house={houseNum} selected={selectedHouse === houseNum} onSelect={onSelectHouse} />
        {isLagna && (
          <span className="text-[9px] font-bold text-ca-warning font-mono-code">ASC</span>
        )}
      </div>

      {planets.length > 0 && (
        <div
          className={`flex flex-col items-center ${
            isDiamond ? 'gap-0.5 mt-1' : 'gap-px mt-0.5'
          }`}
        >
          {planets.map((p, idx) => (
            <PlanetLabel
              key={idx}
              entry={p}
              signName={signName}
              selected={selectedPlanet === p.planet}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};
