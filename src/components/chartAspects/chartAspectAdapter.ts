import { ChartType, Planet, Sign } from '../../types';
import type { ChartAspectPositionInput } from '../../types';
import type { ChartAspectProjectionInput } from '../../engine/chartAspectProjection';

interface ChartAspectSource {
  readonly chartType?: unknown;
  readonly type?: unknown;
  readonly ascendantSign?: unknown;
  readonly ascendant?: { readonly sign?: unknown } | null;
  readonly positions?: Readonly<Partial<Record<Planet, ChartAspectPositionInput | null>>> | null;
}

export function resolveChartAscendant(chart?: ChartAspectSource | null): Sign | undefined {
  const sign = chart?.ascendantSign ?? chart?.ascendant?.sign;
  return Object.values(Sign).find(candidate => candidate === sign);
}

export function chartAspectAdapter(chart?: ChartAspectSource | null): ChartAspectProjectionInput {
  const positions: Partial<Record<Planet, ChartAspectPositionInput>> = {};
  for (const planet of Object.values(Planet)) {
    const position = chart?.positions?.[planet];
    if (position) {
      const { eclipticLongitude, longitude, siderealLongitude, house } = position;
      positions[planet] = { eclipticLongitude, longitude, siderealLongitude, house };
    }
  }
  const chartType = Object.values(ChartType).find(type => type === (chart?.chartType ?? chart?.type));
  return { chartType, ascendantSign: resolveChartAscendant(chart), positions };
}

export interface ChartInteractionState {
  selectedPlanet: Planet | null;
  selectedHouse: number | null;
  aspectVisibility: 'SELECTED' | 'HIDDEN';
}

export function toggleSelectedPlanet(state: ChartInteractionState, planet: Planet): ChartInteractionState {
  return { ...state, selectedPlanet: state.selectedPlanet === planet ? null : planet };
}
