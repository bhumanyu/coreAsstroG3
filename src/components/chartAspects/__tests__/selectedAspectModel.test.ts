import { describe, expect, it } from 'vitest';
import { Planet, Sign } from '../../../types';
import { projectChartAspects } from '../../../engine/chartAspectProjection';
import { buildSelectedAspectModel } from '../selectedAspectModel';
import { resolveAspectHouseRole } from '../TargetHouseHighlight';

const projection = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
  [Planet.MARS]: { longitude: 0 }, [Planet.JUPITER]: { longitude: 60 }
} });
describe('selected aspect model', () => {
  it('filters canonical edges and preserves metadata and partial status', () => {
    const model = buildSelectedAspectModel(projection, Planet.MARS);
    expect(model.available).toBe(true);
    expect(model.partial).toBe(true);
    expect(model.relationships).toEqual(projection.planetToHouseAspects.filter(edge => edge.sourcePlanet === Planet.MARS));
    expect(model.targetHouses).toEqual([4, 7, 8]);
    expect(model.sourceHouse).toBe(1);
    expect(buildSelectedAspectModel(projection, Planet.JUPITER).relationships.every(edge => edge.sourcePlanet === Planet.JUPITER)).toBe(true);
  });
  it('rejects no selection, no edges and unavailable projections', () => {
    for (const model of [buildSelectedAspectModel(projection, null), buildSelectedAspectModel(projection, Planet.SUN),
      buildSelectedAspectModel({ ...projection, computationStatus: 'UNAVAILABLE' }, Planet.MARS)]) {
      expect(model.available).toBe(false);
      expect(model.relationships).toEqual([]);
    }
  });
  it('excludes invalid and inconsistent edges, preserving all valid relationships without mutation', () => {
    const edge = projection.planetToHouseAspects.find(edge => edge.sourcePlanet === Planet.MARS)!;
    const edges = Object.freeze([Object.freeze({ ...edge, sourceHouse: 0 }), edge, edge,
      Object.freeze({ ...edge, targetHouse: 13 }), Object.freeze({ ...edge, targetHouse: 2.5 }),
      Object.freeze({ ...edge, sourceHouse: 2, targetHouse: 9 })]);
    const model = buildSelectedAspectModel({ ...projection, planetToHouseAspects: edges }, Planet.MARS);
    expect(model.relationships).toEqual([edge, edge]);
    expect(model.targetHouses).toEqual([edge.targetHouse]);
    expect(edges).toHaveLength(6);
  });
  it('classifies source before target and clears absent roles', () => {
    const outgoing = buildSelectedAspectModel(projection, Planet.MARS).relationships;
    expect(resolveAspectHouseRole(1, { kind: 'HOUSE', house: 1 }, outgoing, [])).toBe('SELECTED');
    expect(resolveAspectHouseRole(1, { kind: 'NONE' }, outgoing, [])).toBe('OUTGOING_SOURCE');
    expect(resolveAspectHouseRole(4, { kind: 'NONE' }, outgoing, [])).toBe('OUTGOING_TARGET');
    expect(resolveAspectHouseRole(4, { kind: 'NONE' }, [], [])).toBe('NONE');
  });
});
