import type { ChartAspectProjection, ChartAspectHouseRelationship, Planet } from '../../types';
import { isValidAspectHouse } from './chartAspectAdapter';

export interface SelectedHouseAspectModel {
  readonly available: boolean;
  readonly partial: boolean;
  readonly selectedHouse: number | null;
  readonly incomingPlanets: readonly Planet[];
  readonly sourceHouses: readonly number[];
  readonly relationships: readonly ChartAspectHouseRelationship[];
}

export function buildSelectedHouseAspectModel(projection: ChartAspectProjection, selectedHouse: number | null): SelectedHouseAspectModel {
  const partial = projection.computationStatus === 'PARTIAL';
  const available = projection.computationStatus !== 'UNAVAILABLE' && isValidAspectHouse(selectedHouse);
  const relationships = available && selectedHouse !== null
    ? (projection.aspectsReceivedByHouse[selectedHouse] ?? []).filter(edge => edge.targetHouse === selectedHouse && isValidAspectHouse(edge.sourceHouse))
    : [];
  return { available, partial, selectedHouse: available ? selectedHouse : null, relationships,
    incomingPlanets: [...new Set(relationships.map(edge => edge.sourcePlanet))],
    sourceHouses: [...new Set(relationships.map(edge => edge.sourceHouse))].sort((a,b) => a-b) };
}
