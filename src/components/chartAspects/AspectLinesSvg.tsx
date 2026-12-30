import React, { useId } from 'react';
import type { ChartAspectHouseRelationship } from '../../types';
import { shortenLineEnd, type HouseCoordinates } from './aspectLineGeometry';

export interface AspectLinesSvgProps {
  sourcePlanet?: ChartAspectHouseRelationship['sourcePlanet'];
  relationships: readonly ChartAspectHouseRelationship[];
  coordinates: HouseCoordinates;
  directional?: boolean;
}

export const AspectLinesSvg: React.FC<AspectLinesSvgProps> = ({
  relationships,
  coordinates,
  directional = false
}) => {
  const markerId = useId();
  return (
  <svg
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
    className="absolute inset-0 w-full h-full pointer-events-none z-10"
  >
    {directional && <defs><marker id={markerId} markerWidth="5" markerHeight="5" refX="5" refY="2.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L5 2.5 L0 5 Z" fill="var(--ca-primary)" /></marker></defs>}
    {relationships.map((edge, index) => {
      const source = coordinates[edge.sourceHouse];
      const target = coordinates[edge.targetHouse];
      if (
        !Number.isInteger(edge.sourceHouse) || edge.sourceHouse < 1 || edge.sourceHouse > 12 ||
        !Number.isInteger(edge.targetHouse) || edge.targetHouse < 1 || edge.targetHouse > 12 ||
        !source || !target ||
        !Number.isFinite(source.x) || !Number.isFinite(source.y) ||
        !Number.isFinite(target.x) || !Number.isFinite(target.y)
      ) return null;

      const end = directional ? shortenLineEnd(source, target, 5) : target;
      return (
        <line
          key={`${edge.sourcePlanet}-${edge.sourceHouse}-${edge.targetHouse}-${edge.aspectOrdinal}-${edge.aspectType}-${index}`}
          x1={source.x}
          y1={source.y}
          x2={end.x}
          y2={end.y}
          markerEnd={directional ? `url(#${markerId})` : undefined}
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
};
