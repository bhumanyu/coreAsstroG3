import { Planet, Sign } from '../types';
import type {
  ChartType, ChartAspectProjection, ChartAspectPositionInput,
  ChartAspectProjectionDiagnostic, ChartAspectHouseRelationship,
  ChartAspectPlanetRelationship
} from '../types';
import { SIGNS_METADATA } from '../data/astroData';
import { calculateSign, calculateWholeSignHouse } from './chartMath';
import { getGrahaDrishtiOffsets, getTargetSign } from './transitEngine';

export interface ChartAspectProjectionInput {
  readonly chartType?: ChartType;
  readonly ascendantSign?: Sign | null;
  readonly positions?: Readonly<Partial<Record<Planet, ChartAspectPositionInput | null>>> | null;
}

export function projectChartAspects(input: ChartAspectProjectionInput): ChartAspectProjection {
  const diagnostics: ChartAspectProjectionDiagnostic[] = [];
  const planetHouses: Partial<Record<Planet, number>> = {};
  const signs: Partial<Record<Planet, Sign>> = {};
  const planetToHouseAspects: ChartAspectHouseRelationship[] = [];
  const planetToPlanetAspects: ChartAspectPlanetRelationship[] = [];
  const byPlanet = {} as Record<Planet, ChartAspectPlanetRelationship[]>;
  for (const planet of Object.values(Planet)) byPlanet[planet] = [];
  const byHouse: Record<number, ChartAspectHouseRelationship[]> = {};
  for (let house = 1; house <= 12; house++) byHouse[house] = [];
  const asc = input.ascendantSign;
  const validAsc = asc != null && Object.values(Sign).includes(asc) && !!SIGNS_METADATA[asc];
  if (!validAsc) diagnostics.push(Object.freeze({
    code: 'MISSING_ASCENDANT_SIGN', message: 'A valid chart-local ascendant sign is required.'
  }));

  const missing: Planet[] = [];
  for (const planet of Object.values(Planet)) {
    const position = input.positions?.[planet];
    const longitude = position?.eclipticLongitude !== undefined ? position.eclipticLongitude
      : position?.longitude !== undefined ? position.longitude : position?.siderealLongitude;
    if (longitude === undefined) {
      missing.push(planet);
      continue;
    }
    if (typeof longitude !== 'number' || !Number.isFinite(longitude)) {
      diagnostics.push(Object.freeze({
        code: 'INVALID_PRIMARY_LONGITUDE', planet,
        message: 'The highest-priority supplied longitude is invalid.'
      }));
      missing.push(planet);
      continue;
    }
    const sign = calculateSign(longitude);
    if (validAsc) {
      const derivedHouse = calculateWholeSignHouse(asc, sign);
      if (position?.house !== undefined && position.house !== derivedHouse) {
        diagnostics.push(Object.freeze({
          code: 'POSITION_HOUSE_MISMATCH', planet,
          storedHouse: position.house,
          derivedHouse,
          message: `Stored house ${position.house} contradicts chart-local derived house ${derivedHouse}; the derived house is used.`
        }));
      }
      // Longitude + chart-local ascendant are authoritative. Stored house is diagnostic metadata only.
      planetHouses[planet] = derivedHouse;
    }
    signs[planet] = sign;
  }
  if (missing.length) diagnostics.push(Object.freeze({
    code: missing.length === Object.values(Planet).length ? 'NO_PLANET_POSITIONS' : 'PARTIAL_PLANET_POSITIONS',
    message: 'Chart-local planetary positions are missing or invalid.',
    missingPlanets: Object.freeze(missing)
  }));

  if (validAsc) {
    for (const sourcePlanet of Object.values(Planet)) {
      const sourceSign = signs[sourcePlanet];
      if (sourceSign === undefined) continue;
      const sourceHouse = planetHouses[sourcePlanet]!;
      for (const rule of getGrahaDrishtiOffsets(sourcePlanet)) {
        const targetSign = getTargetSign(sourceSign, rule.offset);
        const targetHouse = calculateWholeSignHouse(asc, targetSign);
        const relationship = Object.freeze({
          sourcePlanet, sourceSign, sourceHouse, targetSign, targetHouse, aspectType: rule.type,
          houseOffset: rule.offset, aspectOrdinal: rule.offset + 1
        });
        planetToHouseAspects.push(relationship);
        byHouse[targetHouse]!.push(relationship);
        for (const targetPlanet of Object.values(Planet)) {
          if (targetPlanet === sourcePlanet || signs[targetPlanet] !== targetSign) continue;
          const edge = Object.freeze({ ...relationship, targetPlanet });
          planetToPlanetAspects.push(edge);
          byPlanet[targetPlanet]!.push(edge);
        }
      }
    }
  }
  Object.values(byPlanet).forEach(value => Object.freeze(value));
  Object.values(byHouse).forEach(value => Object.freeze(value));
  return Object.freeze({
    chartType: input.chartType,
    computationStatus: !validAsc || missing.length === Object.values(Planet).length
      ? 'UNAVAILABLE' : diagnostics.length > 0 ? 'PARTIAL' : 'COMPLETE',
    diagnostics: Object.freeze(diagnostics),
    planetHouses: Object.freeze(planetHouses),
    planetToHouseAspects: Object.freeze(planetToHouseAspects),
    planetToPlanetAspects: Object.freeze(planetToPlanetAspects),
    aspectsReceivedByPlanet: Object.freeze(byPlanet),
    aspectsReceivedByHouse: Object.freeze(byHouse)
  });
}
