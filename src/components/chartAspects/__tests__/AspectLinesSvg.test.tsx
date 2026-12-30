import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AspectLinesSvg } from '../AspectLinesSvg';
import { AspectType, Planet, Sign, type ChartAspectHouseRelationship } from '../../../types';

const relationships: readonly ChartAspectHouseRelationship[] = [
  {
    houseOffset: 3,
    aspectOrdinal: 4,
    sourcePlanet: Planet.MARS,
    sourceSign: Sign.ARIES,
    sourceHouse: 1,
    targetSign: Sign.CANCER,
    targetHouse: 4,
    aspectType: AspectType.SQUARE
  }
];

describe('AspectLinesSvg', () => {
  it('renders one line and matching metadata', () => {
    render(
      <AspectLinesSvg
        sourcePlanet={Planet.MARS}
        relationships={relationships}
        coordinates={{
          1: { x: 50, y: 25 },
          4: { x: 25, y: 50 }
        }}
      />
    );

    const line = screen.getByTestId('aspect-line');
    expect(line).toHaveAttribute('x1', '50');
    expect(line).toHaveAttribute('y1', '25');
    expect(line).toHaveAttribute('x2', '25');
    expect(line).toHaveAttribute('y2', '50');
    expect(line).toHaveAttribute('data-source-house', '1');
    expect(line).toHaveAttribute('data-target-house', '4');
    expect(line).toHaveAttribute('data-aspect-ordinal', '4');
    expect(line).toHaveAttribute('data-source-planet', 'MARS');
  });

  it('skips missing and invalid coordinates', () => {
    render(
      <AspectLinesSvg
        sourcePlanet={Planet.MARS}
        relationships={[
          relationships[0],
          { ...relationships[0], sourceHouse: 13, targetHouse: 4 },
          { ...relationships[0], sourceHouse: 1, targetHouse: 14 }
        ]}
        coordinates={{ 1: { x: 50, y: 25 } }}
      />
    );
    expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);
  });

  it('renders no lines for an empty relationship list', () => {
    const { container } = render(
      <AspectLinesSvg sourcePlanet={Planet.MARS} relationships={[]} coordinates={{}} />
    );
    expect(container.querySelectorAll('[data-testid="aspect-line"]')).toHaveLength(0);
  });

  it('uses decorative accessibility and pointer-event classes', () => {
    const { container } = render(
      <AspectLinesSvg
        sourcePlanet={Planet.MARS}
        relationships={relationships}
        coordinates={{ 1: { x: 50, y: 25 }, 4: { x: 25, y: 50 }}}
      />
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('pointer-events-none');
  });
});

it('uses unique directional markers and shortens toward the source', () => {
  const coordinates = { 1: { x: 10, y: 10 }, 4: { x: 30, y: 10 } };
  const { container } = render(<><AspectLinesSvg directional sourcePlanet={Planet.MARS} relationships={relationships} coordinates={coordinates} />
    <AspectLinesSvg directional sourcePlanet={Planet.MARS} relationships={relationships} coordinates={coordinates} /></>);
  const markers = [...container.querySelectorAll('marker')];
  expect(markers).toHaveLength(2);
  expect(markers[0].id).not.toBe(markers[1].id);
  screen.getAllByTestId('aspect-line').forEach((line, index) => {
    expect(line).toHaveAttribute('marker-end', `url(#${markers[index].id})`);
    expect(line).toHaveAttribute('x1', '10');
    expect(line).toHaveAttribute('x2', '25');
  });
});
