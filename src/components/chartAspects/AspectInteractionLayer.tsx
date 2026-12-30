import React from 'react';
import type { ChartAspectProjection, Planet } from '../../types';
import type { HouseCoordinates } from './aspectLineGeometry';
import { AspectLinesSvg } from './AspectLinesSvg';
import { buildSelectedAspectModel, type SelectedAspectModel } from './selectedAspectModel';
import { resolveAspectHouseRole } from './TargetHouseHighlight';

export function getAspectRole(model: SelectedAspectModel, houseNumber: number) {
  return resolveAspectHouseRole(houseNumber, model.sourceHouse, model.targetHouses);
}

export interface AspectInteractionLayerProps {
  projection: ChartAspectProjection;
  selectedPlanet: Planet | null;
  coordinates: HouseCoordinates | null;
  layout: 'NORTH' | 'SOUTH';
  model?: SelectedAspectModel;
}

export const AspectInteractionLayer: React.FC<AspectInteractionLayerProps> = ({
  projection, selectedPlanet, coordinates, model
}) => {
  const selected = model ?? buildSelectedAspectModel(projection, selectedPlanet);
  if (!selectedPlanet || !selected.available || !coordinates) return null;
  return <AspectLinesSvg sourcePlanet={selectedPlanet} relationships={selected.relationships} coordinates={coordinates} directional />;
};
