import React from 'react';
import type { Planet } from '../../types';
import type { HouseCoordinates } from './aspectLineGeometry';
import { AspectLinesSvg } from './AspectLinesSvg';
import type { SelectedAspectModel } from './selectedAspectModel';
import { resolveAspectHouseRole } from './TargetHouseHighlight';

export function getAspectRole(model: SelectedAspectModel, houseNumber: number) {
  return resolveAspectHouseRole(houseNumber, model.sourceHouse, model.targetHouses);
}

export interface AspectInteractionLayerProps {
  selectedPlanet: Planet | null;
  coordinates: HouseCoordinates | null;
  model: SelectedAspectModel;
}

export const AspectInteractionLayer: React.FC<AspectInteractionLayerProps> = ({
  selectedPlanet, coordinates, model
}) => {
  if (!selectedPlanet || !model.available || !coordinates) return null;
  return <AspectLinesSvg sourcePlanet={selectedPlanet} relationships={model.relationships} coordinates={coordinates} directional />;
};
