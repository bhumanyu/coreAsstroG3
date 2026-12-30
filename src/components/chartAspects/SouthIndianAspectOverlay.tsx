import React from 'react';
import type { ChartAspectProjection, Planet } from '../../types';
import { getSouthIndianHouseCoordinates } from './aspectLineGeometry';
import { AspectLinesSvg } from './AspectLinesSvg';

export interface SouthIndianAspectOverlayProps {
  projection: ChartAspectProjection;
  selectedPlanet: Planet | null;
  ascendantSignNumber: number;
}

export const SouthIndianAspectOverlay: React.FC<SouthIndianAspectOverlayProps> = ({
  projection,
  selectedPlanet,
  ascendantSignNumber
}) => {
  if (!selectedPlanet || projection.computationStatus === 'UNAVAILABLE') return null;

  const relationships = projection.planetToHouseAspects.filter(
    edge => edge.sourcePlanet === selectedPlanet
  );
  if (relationships.length === 0) return null;

  const coordinates = getSouthIndianHouseCoordinates(ascendantSignNumber);
  if (!coordinates) return null;

  return (
    <AspectLinesSvg
      sourcePlanet={selectedPlanet}
      relationships={relationships}
      coordinates={coordinates}
    />
  );
};
