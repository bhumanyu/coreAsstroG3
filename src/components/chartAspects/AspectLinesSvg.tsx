import React from 'react';
import type { ChartAspectHouseRelationship } from '../../types';
import type { HouseCoordinates } from './aspectLineGeometry';

export interface AspectLinesSvgProps {
  sourcePlanet: ChartAspectHouseRelationship['sourcePlanet'];
  relationships: readonly ChartAspectHouseRelationship[];
  coordinates: HouseCoordinates;
}

export const AspectLinesSvg: React.FC<AspectLinesSvgProps> = ({
  sourcePlanet,
  relationships,
  coordinates
}) => (
  <svg
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
    className="absolute inset-0 w-full h-full pointer-events-none z-10"
  >
    {relationships.map((edge) => {
      const source = coordinates[edge.sourceHouse];
      const target = coordinates[edge.targetHouse];
      if (
        !Number.isInteger(edge.sourceHouse) || edge.sourceHouse < 1 || edge.sourceHouse > 12 ||
        !Number.isInteger(edge.targetHouse) || edge.targetHouse < 1 || edge.targetHouse > 12 ||
        !source || !target ||
        !Number.isFinite(source.x) || !Number.isFinite(source.y) ||
        !Number.isFinite(target.x) || !Number.isFinite(target.y)
      ) return null;

      return (
        <line
          key={`${edge.sourcePlanet}-${edge.sourceHouse}-${edge.targetHouse}-${edge.aspectOrdinal}-${edge.aspectType}`}
          x1={source.x}
          y1={source.y}
          x2={target.x}
          y2={target.y}
          stroke="var(--ca-primary)"
          strokeWidth={1.6}
          strokeOpacity={0.8}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          data-testid="aspect-line"
          data-source-house={edge.sourceHouse}
          data-target-house={edge.targetHouse}
          data-aspect-ordinal={edge.aspectOrdinal}
          data-source-planet={edge.sourcePlanet}
        />
      );
    })}
  </svg>
);
