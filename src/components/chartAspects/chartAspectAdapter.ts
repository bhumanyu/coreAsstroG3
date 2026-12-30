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

export type AspectVisibilityMode = 'OFF' | 'OUTGOING' | 'INCOMING' | 'BOTH';

export interface ChartInteractionState {
  selectedPlanet: Planet | null;
  selectedHouse: number | null;
  visibilityMode: AspectVisibilityMode;
}

export const INITIAL_CHART_INTERACTION: ChartInteractionState = {
  selectedPlanet: null, selectedHouse: null, visibilityMode: 'BOTH'
};

export type ChartInteractionAction =
  | { type: 'SELECT_PLANET'; planet: Planet }
  | { type: 'SELECT_HOUSE'; house: number }
  | { type: 'SET_VISIBILITY'; mode: AspectVisibilityMode }
  | { type: 'CLEAR_SELECTION' };

export const isValidAspectHouse = (house: number | null): house is number =>
  house !== null && Number.isInteger(house) && house >= 1 && house <= 12;

export function chartInteractionReducer(state: ChartInteractionState, action: ChartInteractionAction): ChartInteractionState {
  switch (action.type) {
    case 'SELECT_PLANET':
      return { ...state, selectedPlanet: state.selectedPlanet === action.planet ? null : action.planet, selectedHouse: null };
    case 'SELECT_HOUSE':
      if (!isValidAspectHouse(action.house)) return state;
      return { ...state, selectedHouse: state.selectedHouse === action.house ? null : action.house, selectedPlanet: null };
    case 'SET_VISIBILITY': return { ...state, visibilityMode: action.mode };
    case 'CLEAR_SELECTION': return { ...state, selectedPlanet: null, selectedHouse: null };
  }
}

export function toggleSelectedPlanet(state: ChartInteractionState, planet: Planet): ChartInteractionState {
  return chartInteractionReducer(state, { type: 'SELECT_PLANET', planet });
}
