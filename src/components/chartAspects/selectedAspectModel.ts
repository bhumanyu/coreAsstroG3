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
  const targets = new Set<number>();
  const relationships = candidates.filter(edge => {
    if (edge.sourceHouse !== sourceHouse || targets.has(edge.targetHouse)) return false;
    targets.add(edge.targetHouse);
    return true;
  });
  return { available: true, partial, sourceHouse, targetHouses: [...targets].sort((a, b) => a - b), relationships };
}
