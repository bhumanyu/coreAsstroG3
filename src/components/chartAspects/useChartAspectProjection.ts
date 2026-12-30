import { useEffect, useMemo, useReducer } from 'react';
import { projectChartAspects } from '../../engine/chartAspectProjection';
import type { ChartAspectProjection } from '../../types';
import { Planet, type Chart } from '../../types';
import { chartAspectAdapter, resolveChartAscendant, type ChartInteractionState, type AspectVisibilityMode, chartInteractionReducer, INITIAL_CHART_INTERACTION, isValidAspectHouse } from './chartAspectAdapter';

export interface UseChartAspectProjectionResult {
  projection: ChartAspectProjection;
  interaction: ChartInteractionState;
  selectPlanet: (planet: Planet) => void;
  selectHouse: (house: number) => void;
  setVisibilityMode: (mode: AspectVisibilityMode) => void;
  clearSelection: () => void;
}

function getChartIdentity(chart?: Chart | null): string {
  if (!chart) return 'UNAVAILABLE';

  const chartType = (chart as Chart & { chartType?: unknown; type?: unknown }).chartType
    ?? (chart as Chart & { chartType?: unknown; type?: unknown }).type
    ?? '';
  const ascendant = resolveChartAscendant(chart);
  const positions = chart.positions;
  const positionIdentity = Object.values(Planet).map((planet) => {
    const position = positions?.[planet];
    return {
      planet,
      eclipticLongitude: position?.eclipticLongitude,
      longitude: position?.longitude,
      siderealLongitude: position?.siderealLongitude,
      house: position?.house
    };
  });

  return JSON.stringify({ chartType, ascendant: ascendant ?? null, positionIdentity });
}

export function useChartAspectProjection(chart?: Chart | null): UseChartAspectProjectionResult {
  const chartIdentity = getChartIdentity(chart);
  const projection = useMemo(
    () => projectChartAspects(chartAspectAdapter(chart)),
    [chartIdentity]
  );
  const [interaction, dispatch] = useReducer(chartInteractionReducer, INITIAL_CHART_INTERACTION);

  useEffect(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, [chartIdentity]);

  const selectPlanet = (planet: Planet) => dispatch({ type: 'SELECT_PLANET', planet });
  const selectHouse = (house: number) => {
    if (isValidAspectHouse(house)) dispatch({ type: 'SELECT_HOUSE', house });
  };
  const setVisibilityMode = (mode: AspectVisibilityMode) => dispatch({ type: 'SET_VISIBILITY', mode });
  const clearSelection = () => dispatch({ type: 'CLEAR_SELECTION' });
  return { projection, interaction, selectPlanet, selectHouse, setVisibilityMode, clearSelection };
}
