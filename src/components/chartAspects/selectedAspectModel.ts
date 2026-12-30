import type { ChartAspectProjection, ChartAspectHouseRelationship, Planet } from '../../types';

export interface SelectedAspectModel {
  readonly available: boolean;
  readonly partial: boolean;
  readonly sourceHouse: number | null;
  readonly targetHouses: readonly number[];
  readonly relationships: readonly ChartAspectHouseRelationship[];
}

const validHouse = (house: number) => Number.isInteger(house) && house >= 1 && house <= 12;

export function buildSelectedAspectModel(projection: ChartAspectProjection, selectedPlanet: Planet | null): SelectedAspectModel {
  const partial = projection.computationStatus === 'PARTIAL';
  const empty: SelectedAspectModel = { available: false, partial, sourceHouse: null, targetHouses: [], relationships: [] };
  if (!selectedPlanet || projection.computationStatus === 'UNAVAILABLE') return empty;
  const candidates = projection.planetToHouseAspects.filter(edge =>
    edge.sourcePlanet === selectedPlanet && validHouse(edge.sourceHouse) && validHouse(edge.targetHouse));
  const sourceHouse = candidates[0]?.sourceHouse;
  if (sourceHouse === undefined) return empty;
  // Today's canonical producer uses distinct offsets modulo 12 for each planet.
  // Preserve all valid edges nevertheless; only the display house list is unique.
  const relationships = candidates.filter(edge => edge.sourceHouse === sourceHouse);
  const targetHouses = [...new Set(relationships.map(edge => edge.targetHouse))].sort((a, b) => a - b);
  return { available: true, partial, sourceHouse, targetHouses, relationships };
}
