import React from 'react';
import type { ChartAspectProjection, Planet } from '../../types';
import { NORTH_HOUSE_COORDINATES } from './aspectLineGeometry';
import { AspectLinesSvg } from './AspectLinesSvg';

export interface NorthIndianAspectOverlayProps {
  projection: ChartAspectProjection;
  selectedPlanet: Planet | null;
}

export const NorthIndianAspectOverlay: React.FC<NorthIndianAspectOverlayProps> = ({
  projection,
  selectedPlanet
}) => {
  if (!selectedPlanet || projection.computationStatus === 'UNAVAILABLE') return null;

  const relationships = projection.planetToHouseAspects.filter(
    edge => edge.sourcePlanet === selectedPlanet
  );
  if (relationships.length === 0) return null;

  return (
    <AspectLinesSvg
      sourcePlanet={selectedPlanet}
      relationships={relationships}
      coordinates={NORTH_HOUSE_COORDINATES}
    />
  );
};
