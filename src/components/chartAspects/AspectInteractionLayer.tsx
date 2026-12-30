import React from 'react';
import type { ChartAspectHouseRelationship } from '../../types';
import type { HouseCoordinates } from './aspectLineGeometry';
import { uniqueVisualRelationships } from './aspectDetailsModel';
import { AspectLinesSvg } from './AspectLinesSvg';

export interface AspectInteractionLayerProps {
  coordinates: HouseCoordinates | null;
  relationships: readonly ChartAspectHouseRelationship[];
  visible: boolean;
}

export const AspectInteractionLayer: React.FC<AspectInteractionLayerProps> = ({ coordinates, relationships, visible }) => {
  if (!visible || !coordinates || relationships.length === 0) return null;
  return <AspectLinesSvg relationships={uniqueVisualRelationships(relationships)} coordinates={coordinates} directional />;
};
