import { describe, expect, it } from 'vitest';
import { Planet, Sign } from '../../../types';
import { projectChartAspects } from '../../../engine/chartAspectProjection';
import { buildAspectDetailsModel, resolveVisibleAspects, relationshipKey } from '../aspectDetailsModel';
import { resolveAspectHouseRole } from '../TargetHouseHighlight';

const projection = projectChartAspects({ ascendantSign: Sign.ARIES, positions: {
  [Planet.MARS]: { longitude: 0 }, [Planet.SUN]: { longitude: 90 }
}});
const mars = { selectedPlanet: Planet.MARS, selectedHouse: null };
const edge = projection.planetToHouseAspects[0];
describe('aspect details evidence', () => {
  it('uses canonical occupancy rather than incoming target as fallback', () => {
    const incoming = { ...edge, targetPlanet: Planet.MARS, targetHouse: 9 };
    const model = buildAspectDetailsModel({ ...projection, planetToHouseAspects: [], aspectsReceivedByPlanet: { ...projection.aspectsReceivedByPlanet, [Planet.MARS]: [incoming] } }, mars);
    expect(model).toMatchObject({ kind: 'PLANET', sourceHouse: 1, outgoing: [], incoming: [incoming] });
  });
  it('lists an occupant even when outgoing evidence is missing', () => {
    const model = buildAspectDetailsModel({ ...projection, planetToHouseAspects: [] }, { selectedPlanet: null, selectedHouse: 1 });
    expect(model).toMatchObject({ kind: 'HOUSE', partial: true, occupants: [Planet.MARS], outgoing: [] });
  });
  it('preserves incoming aspects to an empty house', () => {
    const model = buildAspectDetailsModel(projection, { selectedPlanet: null, selectedHouse: 7 });
    expect(model).toMatchObject({ kind: 'HOUSE', occupants: [], outgoing: [], incoming: projection.aspectsReceivedByHouse[7] });
    expect(projection.aspectsReceivedByHouse[7].length).toBeGreaterThan(0);
  });
  it('deduplicates the overlay only in BOTH mode', () => {
    const model = { kind: 'HOUSE' as const, house: 1, occupants: [Planet.MARS], partial: true, unavailable: false, outgoing: [edge], incoming: [{ ...edge }] };
    const visible = resolveVisibleAspects(model, 'BOTH');
    expect(visible.relationships).toEqual([edge]);
    expect(visible.outgoing).toHaveLength(1);
    expect(visible.incoming).toHaveLength(1);
    expect(relationshipKey(edge)).toBe(relationshipKey({ ...edge }));
  });
  it('applies every precedence level without discarding evidence', () => {
    const outgoing = [{ ...edge, sourceHouse: 1, targetHouse: 4 }, { ...edge, sourceHouse: 3, targetHouse: 1 }];
    const incoming = [{ ...edge, sourceHouse: 1, targetHouse: 4 }];
    const none = { kind: 'NONE' as const };
    expect(resolveAspectHouseRole(1, { kind: 'PLANET', planet: Planet.MARS, house: 1 }, outgoing, incoming)).toBe('SELECTED');
    expect(resolveAspectHouseRole(1, { kind: 'HOUSE', house: 1 }, outgoing, incoming)).toBe('SELECTED');
    expect(resolveAspectHouseRole(1, none, outgoing, incoming)).toBe('OUTGOING_SOURCE');
    expect(resolveAspectHouseRole(1, none, outgoing.slice(1), incoming)).toBe('INCOMING_SOURCE');
    expect(resolveAspectHouseRole(4, none, outgoing, incoming)).toBe('OUTGOING_TARGET');
    expect(resolveAspectHouseRole(4, none, [], incoming)).toBe('INCOMING_TARGET');
    expect(resolveAspectHouseRole(12, none, outgoing, incoming)).toBe('NONE');
  });
});
