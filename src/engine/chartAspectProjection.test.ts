import { describe, expect, it } from 'vitest';
import { AspectType, ChartType, Planet, Sign } from '../types';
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
});
