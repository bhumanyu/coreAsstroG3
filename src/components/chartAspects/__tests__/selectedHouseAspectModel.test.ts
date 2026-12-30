import { describe, expect, it } from 'vitest';
import { Planet, Sign } from '../../../types';
import { projectChartAspects } from '../../../engine/chartAspectProjection';
import { buildSelectedHouseAspectModel } from '../selectedHouseAspectModel';
import { buildAspectDetailsModel, resolveVisibleAspects, uniqueVisualRelationships } from '../aspectDetailsModel';
import { resolveAspectHouseRole } from '../TargetHouseHighlight';

const projection = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
  [Planet.MARS]: { longitude: 0 }, [Planet.SUN]: { longitude: 90 }, [Planet.JUPITER]: { longitude: 0 }
}});
describe('house model', () => {
  it.each([null, 0, 13, 1.5])('rejects invalid selection %s', house => expect(buildSelectedHouseAspectModel(projection, house).available).toBe(false));
  it('uses the house index and preserves partial evidence', () => {
    const model = buildSelectedHouseAspectModel(projection, 4);
    expect(model.relationships).toEqual(projection.aspectsReceivedByHouse[4]);
    expect(model.incomingPlanets).toEqual([Planet.MARS]);
    expect(model.partial).toBe(true);
  });
  it('allows an empty house', () => expect(buildSelectedHouseAspectModel(projection, 2)).toMatchObject({ available: true, relationships: [] }));
  it('rejects unavailable evidence', () => expect(buildSelectedHouseAspectModel({ ...projection, computationStatus: 'UNAVAILABLE' }, 4).available).toBe(false));
  it('combines occupants without inventing empty-house outgoing edges', () => {
    const model = buildAspectDetailsModel(projection, { selectedPlanet: null, selectedHouse: 1 });
    expect(model).toMatchObject({ kind: 'HOUSE', occupants: [Planet.MARS, Planet.JUPITER] });
    const empty = buildAspectDetailsModel(projection, { selectedPlanet: null, selectedHouse: 2 });
    expect(empty).toMatchObject({ kind: 'HOUSE', outgoing: [] });
  });
});
describe.each([{ selectedPlanet: Planet.MARS, selectedHouse: null }, { selectedPlanet: null, selectedHouse: 4 }])('visibility matrix %j', selection => {
  const model = buildAspectDetailsModel(projection, selection);
  it.each(['OFF', 'OUTGOING', 'INCOMING', 'BOTH'] as const)('resolves %s from indexes', mode => {
    if (model.kind === 'NONE') throw new Error('Expected selection');
    const expected = [...(mode === 'OUTGOING' || mode === 'BOTH' ? model.outgoing : []), ...(mode === 'INCOMING' || mode === 'BOTH' ? model.incoming : [])];
    expect(resolveVisibleAspects(model, mode).relationships).toEqual(uniqueVisualRelationships(expected));
  });
});
it('uses deterministic visual precedence', () => {
  const edges = projection.planetToHouseAspects;
  expect(resolveAspectHouseRole(1, { kind: 'HOUSE', house: 1 }, edges, edges)).toBe('SELECTED');
  expect(resolveAspectHouseRole(1, { kind: 'NONE' }, edges, edges)).toBe('OUTGOING_SOURCE');
});
