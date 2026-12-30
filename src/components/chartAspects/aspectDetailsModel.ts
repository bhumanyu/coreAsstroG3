import type { ChartAspectProjection, ChartAspectHouseRelationship, ChartAspectPlanetRelationship, Planet } from '../../types';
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
    return { ...base, kind: 'PLANET', planet: selectedPlanet, sourceHouse: model.sourceHouse ?? incoming[0]?.targetHouse ?? null,
      outgoing: model.relationships, incoming };
  }
  if (isValidAspectHouse(selectedHouse)) {
    const model = buildSelectedHouseAspectModel(projection, selectedHouse);
    const outgoing = projection.planetToHouseAspects.filter(edge => edge.sourceHouse === selectedHouse && isValidAspectHouse(edge.targetHouse));
    return { ...base, kind: 'HOUSE', house: selectedHouse, occupants: [...new Set(outgoing.map(edge => edge.sourcePlanet))], outgoing, incoming: model.relationships };
  }
  return { ...base, kind: 'NONE' };
}

export function resolveVisibleAspects(model: AspectDetailsModel, mode: AspectVisibilityMode) {
  const outgoing = model.kind !== 'NONE' && (mode === 'OUTGOING' || mode === 'BOTH') ? model.outgoing : [];
  const incoming = model.kind !== 'NONE' && (mode === 'INCOMING' || mode === 'BOTH') ? model.incoming : [];
  return { outgoing, incoming, relationships: [...outgoing, ...incoming] };
}
