import { useEffect, useMemo, useState } from 'react';
import { projectChartAspects } from '../../engine/chartAspectProjection';
import type { ChartAspectProjection } from '../../types';
import { Planet, type Chart } from '../../types';
import { chartAspectAdapter, resolveChartAscendant, type ChartInteractionState } from './chartAspectAdapter';

export interface UseChartAspectProjectionResult {
  projection: ChartAspectProjection;
  interaction: ChartInteractionState;
  selectPlanet: (planet: Planet) => void;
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
  const [interaction, setInteraction] = useState<ChartInteractionState>({ selectedPlanet: null });

  useEffect(() => {
    setInteraction({ selectedPlanet: null });
  }, [chartIdentity]);

  const selectPlanet = (planet: Planet) => {
    setInteraction(previous => ({
      selectedPlanet: previous.selectedPlanet === planet ? null : planet
    }));
  };

  const clearSelection = () => setInteraction({ selectedPlanet: null });

  return { projection, interaction, selectPlanet, clearSelection };
}
