import { describe, expect, it } from 'vitest';
import { AspectType, ChartType, Planet, Sign } from '../types';
import { calculateHoroscope } from './astroEngine';
import { calculateSign, calculateWholeSignHouse } from './chartMath';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';
import { projectChartAspects } from './chartAspectProjection';

const longitudeForHouse = (house: number) => (house - 1) * 30 + 1;
const at = (house: number) => ({ longitude: longitudeForHouse(house) });

describe('projectChartAspects', () => {
  it.each([
    [Planet.MARS, [4, 7, 8]],
    [Planet.JUPITER, [5, 7, 9]],
    [Planet.SATURN, [3, 7, 10]]
  ] as const)('projects %s special and seventh aspects into empty houses', (planet, houses) => {
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions: { [planet]: at(1) } });
    expect(result.planetToHouseAspects.map(edge => edge.targetHouse)).toEqual(houses);
    expect(result.planetToPlanetAspects).toEqual([]);
    expect(result.computationStatus).toBe('PARTIAL');
  });

  it('indexes incoming edges and excludes conjunctions', () => {
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.MARS]: at(1), [Planet.SUN]: at(1), [Planet.MOON]: at(7)
    } });
    const edges = result.planetToPlanetAspects.filter(edge => edge.sourcePlanet === Planet.MARS);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({ targetPlanet: Planet.MOON, aspectType: AspectType.FULL_7TH });
    expect(result.aspectsReceivedByPlanet[Planet.MOON]).toContain(edges[0]);
    expect(result.aspectsReceivedByHouse[7]).toContain(result.planetToHouseAspects.find(
      edge => edge.sourcePlanet === Planet.MARS && edge.targetHouse === 7));
    expect(result.planetToPlanetAspects.every(edge => edge.sourceHouse !== edge.targetHouse)).toBe(true);
  });

  it('isolates D1 and D9 using their own ascendants and positions', () => {
    const d1 = projectChartAspects({ chartType: ChartType.D1, ascendantSign: Sign.ARIES,
      positions: { [Planet.MARS]: at(1) } });
    const d9 = projectChartAspects({ chartType: ChartType.D9, ascendantSign: Sign.TAURUS,
      positions: { [Planet.MARS]: at(3) } });
    expect(d1.planetHouses[Planet.MARS]).toBe(1);
    expect(d9.planetHouses[Planet.MARS]).toBe(2);
    expect(d9.planetToHouseAspects.map(edge => edge.targetHouse)).toEqual([5, 8, 9]);
    expect(d1.planetToHouseAspects.map(edge => edge.targetHouse)).toEqual([4, 7, 8]);
  });

  it('reports unavailable and partial data explicitly', () => {
    expect(projectChartAspects({ positions: { [Planet.SUN]: at(1) } })).toMatchObject({
      computationStatus: 'UNAVAILABLE', diagnostics: expect.arrayContaining([
        expect.objectContaining({ code: 'MISSING_ASCENDANT_SIGN' })
      ]), planetToHouseAspects: []
    });
    expect(projectChartAspects({ ascendantSign: Sign.ARIES })).toMatchObject({
      computationStatus: 'UNAVAILABLE', diagnostics: [expect.objectContaining({ code: 'NO_PLANET_POSITIONS' })]
    });
    expect(projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.SUN]: at(1), [Planet.MOON]: { longitude: NaN }
    } })).toMatchObject({ computationStatus: 'PARTIAL', diagnostics: [
      expect.objectContaining({ code: 'INVALID_PRIMARY_LONGITUDE', planet: Planet.MOON }),
      expect.objectContaining({ code: 'PARTIAL_PLANET_POSITIONS' })
    ] });
  });

  it('is deterministic, deeply frozen and does not mutate its input', () => {
    const positions = Object.fromEntries(Object.values(Planet).map((planet, i) => [planet, at(i + 1)]));
    const input = { ascendantSign: Sign.ARIES, positions };
    const before = JSON.stringify(input);
    const result = projectChartAspects(input);
    expect(result.computationStatus).toBe('COMPLETE');
    expect(result.planetToHouseAspects).toHaveLength(15);
    expect(result).toEqual(projectChartAspects(input));
    expect(JSON.stringify(input)).toBe(before);
    const assertFrozen = (value: unknown): void => {
      if (value && typeof value === 'object') {
        expect(Object.isFrozen(value)).toBe(true);
        Object.values(value).forEach(assertFrozen);
      }
    };
    assertFrozen(result);
    assertFrozen(projectChartAspects({ ascendantSign: Sign.ARIES }));
  });

  it('accepts alternate longitude fields and wraps houses', () => {
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.MARS]: { eclipticLongitude: 331 }, [Planet.SUN]: { siderealLongitude: 61 }
    } });
    expect(result.planetHouses[Planet.MARS]).toBe(12);
    expect(result.planetToHouseAspects.filter(edge => edge.sourcePlanet === Planet.MARS)
      .map(edge => edge.targetHouse)).toEqual([3, 6, 7]);
  });
  it('projects all nine planets with correct offsets and complete incoming indexes', () => {
    const positions = Object.fromEntries(Object.values(Planet).map((planet, i) => [planet, at(i + 1)]));
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions });
    const ordinals = {
      [Planet.MARS]: [4, 7, 8], [Planet.JUPITER]: [5, 7, 9], [Planet.SATURN]: [3, 7, 10],
      [Planet.SUN]: [7], [Planet.MOON]: [7], [Planet.MERCURY]: [7],
      [Planet.VENUS]: [7], [Planet.RAHU]: [7], [Planet.KETU]: [7]
    };
    for (const planet of Object.values(Planet)) {
      const edges = result.planetToHouseAspects.filter(edge => edge.sourcePlanet === planet);
      expect(edges.map(edge => edge.aspectOrdinal)).toEqual(ordinals[planet]);
      expect(edges.map(edge => edge.houseOffset)).toEqual(ordinals[planet].map(n => n - 1));
      expect(result.aspectsReceivedByPlanet[planet]).toEqual(
        result.planetToPlanetAspects.filter(edge => edge.targetPlanet === planet));
    }
    for (const edge of result.planetToHouseAspects) {
      expect(result.aspectsReceivedByHouse[edge.targetHouse]).toContain(edge);
    }
    for (const edge of result.planetToPlanetAspects) {
      expect(edge.aspectOrdinal).toBe(edge.houseOffset + 1);
    }
    expect(Object.keys(projectChartAspects({}).aspectsReceivedByPlanet)).toEqual(Object.values(Planet));
  });

  it('rejects malformed primary longitude without falling back', () => {
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.MARS]: { eclipticLongitude: NaN, longitude: 45 },
      [Planet.SUN]: { eclipticLongitude: 1, longitude: 45, siderealLongitude: 90 }
    } });
    expect(result.computationStatus).toBe('PARTIAL');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'INVALID_PRIMARY_LONGITUDE', planet: Planet.MARS
    }));
    expect(result.planetHouses[Planet.MARS]).toBeUndefined();
    expect(result.planetHouses[Planet.SUN]).toBe(1);
    expect(result.planetToHouseAspects.every(edge => edge.sourcePlanet !== Planet.MARS)).toBe(true);
    expect(result.planetToPlanetAspects.every(edge => edge.targetPlanet !== Planet.MARS)).toBe(true);
  });

  it('retains contradictory-house planets and accepts consistent or missing house metadata', () => {
    const result = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.MARS]: { longitude: 1, house: 2 },
      [Planet.SUN]: { longitude: 181, house: 7 }
    } });
    expect(result.computationStatus).toBe('PARTIAL');
    expect(result.diagnostics).toContainEqual(expect.objectContaining({
      code: 'POSITION_HOUSE_MISMATCH', planet: Planet.MARS,
      storedHouse: 2, derivedHouse: 1
    }));
    expect(result.planetHouses[Planet.MARS]).toBe(1);
    expect(result.planetHouses[Planet.SUN]).toBe(7);
    expect(result.planetToHouseAspects.some(edge => edge.sourcePlanet === Planet.MARS)).toBe(true);
    expect(result.planetToPlanetAspects).toContainEqual(expect.objectContaining({
      sourcePlanet: Planet.MARS, targetPlanet: Planet.SUN, targetHouse: 7
    }));
    expect(result.aspectsReceivedByPlanet[Planet.SUN]).toContainEqual(expect.objectContaining({
      sourcePlanet: Planet.MARS, targetPlanet: Planet.SUN, targetHouse: 7
    }));
    expect(result.computationStatus).toBe('PARTIAL');
    const missingHouse = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
      [Planet.MARS]: { longitude: 1 }, [Planet.MOON]: { longitude: 181, house: 7 }
    } });
    expect(missingHouse.planetHouses[Planet.MARS]).toBe(1);
    const complete = projectChartAspects({ ascendantSign: Sign.ARIES, positions:
      Object.fromEntries(Object.values(Planet).map((planet, i) => [planet, { ...at(i + 1), house: i + 1 }]))
    });
    expect(complete.computationStatus).toBe('COMPLETE');
    expect(complete.diagnostics).toEqual([]);
  });

  it('projects real D1/D3/D9/D10 chart positions and exposes contradictory producer houses', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const chartTypes = [ChartType.D1, ChartType.D3, ChartType.D9, ChartType.D10];
    const housesByPlanet = new Map<Planet, Set<number>>();
    const ascendants = new Set<Sign>();
    for (const chartType of chartTypes) {
      const chart = horoscope.charts[chartType];
      expect(chart.ascendantSign).toBe(calculateSign(chart.ascendantLongitude));
      ascendants.add(chart.ascendantSign);
      const result = projectChartAspects({
        chartType, ascendantSign: chart.ascendantSign, positions: chart.positions
      });
      expect(result.chartType).toBe(chartType);
      if (chartType !== ChartType.D1) expect(result.computationStatus).toBe('COMPLETE');
      for (const planet of Object.values(Planet)) {
        const position = chart.positions[planet];
        const expected = calculateWholeSignHouse(chart.ascendantSign, calculateSign(position.eclipticLongitude));
        if (position.house !== undefined && position.house !== expected) {
          // D1 currently retains raw generated positions with placeholder houses.
          expect(chartType).toBe(ChartType.D1);
          expect(result.diagnostics).toContainEqual(expect.objectContaining({
            code: 'POSITION_HOUSE_MISMATCH', planet
          }));
          expect(result.planetHouses[planet]).toBe(expected);
          expect(result.planetToHouseAspects.some(edge => edge.sourcePlanet === planet)).toBe(true);
        } else {
          expect(result.planetHouses[planet]).toBe(expected);
          const houses = housesByPlanet.get(planet) ?? new Set<number>();
          houses.add(expected);
          housesByPlanet.set(planet, houses);
        }
      }
    }
    expect(ascendants.size).toBeGreaterThan(1);
    expect([...housesByPlanet.values()].some(houses => houses.size > 1)).toBe(true);
  });
});
