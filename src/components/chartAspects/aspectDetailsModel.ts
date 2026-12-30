import { Planet, type ChartAspectProjection, type ChartAspectHouseRelationship, type ChartAspectPlanetRelationship } from '../../types';
import { isValidAspectHouse, type ChartInteractionState, type AspectVisibilityMode } from './chartAspectAdapter';
import { buildSelectedAspectModel } from './selectedAspectModel';
import { buildSelectedHouseAspectModel } from './selectedHouseAspectModel';

type Base = { readonly partial: boolean; readonly unavailable: boolean };
export type AspectDetailsModel = Base & (
  | { readonly kind: 'NONE' }
  | { readonly kind: 'PLANET'; readonly planet: Planet; readonly sourceHouse: number | null;
      readonly outgoing: readonly ChartAspectHouseRelationship[]; readonly incoming: readonly ChartAspectPlanetRelationship[] }
  | { readonly kind: 'HOUSE'; readonly house: number; readonly occupants: readonly Planet[];
      readonly outgoing: readonly ChartAspectHouseRelationship[]; readonly incoming: readonly ChartAspectHouseRelationship[] }
);

export function buildAspectDetailsModel(projection: ChartAspectProjection, selection: Pick<ChartInteractionState, 'selectedPlanet' | 'selectedHouse'>): AspectDetailsModel {
  const base = { partial: projection.computationStatus === 'PARTIAL', unavailable: projection.computationStatus === 'UNAVAILABLE' };
  if (base.unavailable) return { ...base, kind: 'NONE' };
  const { selectedPlanet, selectedHouse } = selection;
  if (selectedPlanet !== null) {
    const model = buildSelectedAspectModel(projection, selectedPlanet);
    const incoming = (projection.aspectsReceivedByPlanet[selectedPlanet] ?? []).filter(edge =>
      edge.targetPlanet === selectedPlanet && isValidAspectHouse(edge.sourceHouse) && isValidAspectHouse(edge.targetHouse));
    return { ...base, kind: 'PLANET', planet: selectedPlanet, sourceHouse: model.sourceHouse ?? projection.planetHouses[selectedPlanet] ?? null,
      outgoing: model.relationships, incoming };
  }
  if (isValidAspectHouse(selectedHouse)) {
    const model = buildSelectedHouseAspectModel(projection, selectedHouse);
    const occupants = Object.values(Planet).filter(planet => projection.planetHouses[planet] === selectedHouse);
    const outgoing = projection.planetToHouseAspects.filter(edge => occupants.includes(edge.sourcePlanet) && edge.sourceHouse === selectedHouse && isValidAspectHouse(edge.targetHouse));
    return { ...base, kind: 'HOUSE', house: selectedHouse, occupants, outgoing, incoming: model.relationships };
  }
  return { ...base, kind: 'NONE' };
}

export function relationshipKey(edge: ChartAspectHouseRelationship): string {
  return [edge.sourcePlanet, edge.sourceHouse, edge.targetHouse, edge.aspectType, edge.aspectOrdinal].join(':');
}

/** Only the overlay is deduplicated; both evidence collections remain intact. */
export function uniqueVisualRelationships(edges: readonly ChartAspectHouseRelationship[]): ChartAspectHouseRelationship[] {
  const seen = new Set<string>();
  return edges.filter(edge => {
    const key = relationshipKey(edge);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function resolveVisibleAspects(model: AspectDetailsModel, mode: AspectVisibilityMode) {
  const outgoing = model.kind !== 'NONE' && (mode === 'OUTGOING' || mode === 'BOTH') ? model.outgoing : [];
  const incoming = model.kind !== 'NONE' && (mode === 'INCOMING' || mode === 'BOTH') ? model.incoming : [];
  return { outgoing, incoming, relationships: uniqueVisualRelationships([...outgoing, ...incoming]) };
}
