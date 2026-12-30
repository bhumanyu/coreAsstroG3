import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { KundaliChart } from './KundaliChart';
import { calculateHoroscope } from '../engine/astroEngine';
import { ChartType, Planet, Sign, type Chart } from '../types';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';
import i18n from '../i18n/i18n';
import { chartAspectAdapter } from './chartAspects/chartAspectAdapter';
import { projectChartAspects } from '../engine/chartAspectProjection';
import { NORTH_HOUSE_COORDINATES, getSouthIndianHouseCoordinates, shortenLineEnd, type HouseCoordinates } from './chartAspects/aspectLineGeometry';

describe('KundaliChart accessible aspect interaction', () => {
  it('supports keyboard toggle and deselect on real planet buttons', async () => {
    const user = userEvent.setup();
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);

    const mars = screen.getByRole('button', { name: 'Select Mars aspects' });
    mars.focus();
    await user.keyboard('{Enter}');
    expect(mars).toHaveAttribute('aria-pressed', 'true');

    await user.keyboard(' ');
    expect(mars).toHaveAttribute('aria-pressed', 'false');
  });

  it('uses localized aria-labels in English and Hindi', async () => {
    const previousLanguage = i18n.resolvedLanguage;
    try {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
      await i18n.changeLanguage('en');
      const { rerender } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
      expect(screen.getByRole('button', { name: 'Select Sun aspects' })).toBeInTheDocument();

      await i18n.changeLanguage('hi');
      rerender(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
      expect(screen.getByRole('button', { name: 'सूर्य के पहलुओं का चयन करें' })).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage(previousLanguage || 'en');
    }
  });

  it('clears selection on chart switch and preserves it on North/South layout switch', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const { rerender } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
    const mars = screen.getByRole('button', { name: 'Select Mars aspects' });
    fireEvent.click(mars);
    expect(mars).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
    expect(screen.getByRole('button', { name: 'Mars aspects selected' })).toHaveAttribute('aria-pressed', 'true');

    rerender(<KundaliChart chart={horoscope.charts[ChartType.D10]} />);
    expect(screen.queryByRole('button', { name: 'Mars aspects selected' })).not.toBeInTheDocument();
  });

  it('renders unavailable instead of assuming Aries', () => {
    const { container } = render(<KundaliChart chart={{ positions: {} } as Chart} />);
    expect(container.querySelector('svg')).toBeNull();
  });

  it('does not expose DEV-only selection or projection attributes', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const { container } = render(<KundaliChart chart={horoscope.charts[ChartType.D1]} />);
    expect(container.querySelector('[data-aspect-status]')).toBeNull();
    expect(container.querySelector('[data-aspect-houses]')).toBeNull();
    expect(container.querySelector('[data-selected-planet]')).toBeNull();
  });

  it('renders projected Mars relationship lines and replaces or clears selection', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const chart = horoscope.charts[ChartType.D1];
    const projection = projectChartAspects(chartAspectAdapter(chart));
    const marsEdges = projection.planetToHouseAspects.filter(edge => edge.sourcePlanet === Planet.MARS);

    render(<KundaliChart chart={chart} />);
    expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
    fireEvent.click(screen.getByRole('button', { name: 'Outgoing' }));
    const marsLines = screen.getAllByTestId('aspect-line');
    expect(marsLines).toHaveLength(marsEdges.length);
    marsLines.forEach((line, index) => {
      expect(line).toHaveAttribute('data-source-house', String(marsEdges[index].sourceHouse));
      expect(line).toHaveAttribute('data-target-house', String(marsEdges[index].targetHouse));
      expect(line).toHaveAttribute('data-aspect-ordinal', String(marsEdges[index].aspectOrdinal));
      expect(line).toHaveAttribute('data-source-planet', 'MARS');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Mars aspects selected' }));
    expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
    fireEvent.click(screen.getByRole('button', { name: 'Select Jupiter aspects' }));
    const jupiterEdges = projection.planetToHouseAspects.filter(edge => edge.sourcePlanet === Planet.JUPITER);
    expect(screen.getAllByTestId('aspect-line')).toHaveLength(jupiterEdges.length);
  });

  it('preserves selection across layouts and removes lines when the chart is unavailable', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const chart = horoscope.charts[ChartType.D1];
    const { rerender } = render(<KundaliChart chart={chart} />);

    fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
    fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
    expect(screen.getAllByTestId('aspect-line').length).toBeGreaterThan(0);

    rerender(<KundaliChart chart={{ positions: {} } as Chart} />);
    expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);
  });

});

it('highlights only selected canonical houses in both layouts and clears on chart switch', () => {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
  const chart = horoscope.charts[ChartType.D1];
  const projection = projectChartAspects(chartAspectAdapter(chart));
  const { container, rerender } = render(<KundaliChart chart={chart} />);
  fireEvent.click(screen.getByRole('button', { name: 'Outgoing' }));
  const check = (planet: Planet) => {
    const edges = projection.planetToHouseAspects.filter(edge => edge.sourcePlanet === planet);
    expect(container.querySelector('[data-aspect-role="SELECTED"]')).toHaveAttribute('data-aspect-house', String(edges[0].sourceHouse));
    expect([...container.querySelectorAll('[data-aspect-role="OUTGOING_TARGET"]')].map(node => Number(node.getAttribute('data-aspect-house'))).sort((a,b) => a-b)).toEqual([...new Set(edges.map(edge => edge.targetHouse))].sort((a,b) => a-b));
    expect(screen.getAllByTestId('aspect-line')).toHaveLength(edges.length);
    expect(screen.getAllByTestId('aspect-line').every(line => line.hasAttribute('marker-end'))).toBe(true);
  };
  const clear = () => {
    expect(container.querySelector('[data-aspect-role="SELECTED"], [data-aspect-role="OUTGOING_TARGET"]')).toBeNull();
    expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);
  };
  fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
  check(Planet.MARS);
  fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
  check(Planet.MARS);
  fireEvent.click(screen.getByRole('button', { name: 'Select Jupiter aspects' }));
  check(Planet.JUPITER);
  fireEvent.click(screen.getByRole('button', { name: 'Jupiter aspects selected' }));
  clear();
  fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
  rerender(<KundaliChart chart={horoscope.charts[ChartType.D10]} />);
  clear();
});

it('announces the selected planet and source house in English and Hindi', async () => {
  const previousLanguage = i18n.resolvedLanguage;
  try {
    await i18n.changeLanguage('en');
    const chart = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' }).charts[ChartType.D1];
    const house = projectChartAspects(chartAspectAdapter(chart)).planetHouses[Planet.MARS];
    const { rerender } = render(<KundaliChart chart={chart} />);
    fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
    expect(screen.getByRole('status')).toHaveTextContent(`Mars is in source house ${house}`);
    await i18n.changeLanguage('hi');
    rerender(<KundaliChart chart={chart} />);
    expect(screen.getByRole('status')).toHaveTextContent(`मंगल मूल भाव ${house} में है`);
  } finally {
    await i18n.changeLanguage(previousLanguage || 'en');
  }
});

it('aligns the overlay with the rendered North centroids and gapless South grid for a non-Aries ascendant', () => {
  const original = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' }).charts[ChartType.D1];
  const chart = { ...original, ascendantSign: Sign.TAURUS };
  const { container } = render(<KundaliChart chart={chart} />);
  fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
  const checkLines = (coordinates: HouseCoordinates) => {
    for (const line of screen.getAllByTestId('aspect-line')) {
      const source = coordinates[Number(line.getAttribute('data-source-house'))]!;
      const target = coordinates[Number(line.getAttribute('data-target-house'))]!;
      const end = shortenLineEnd(source, target, 5);
      expect(Number(line.getAttribute('x1'))).toBeCloseTo(source.x);
      expect(Number(line.getAttribute('y1'))).toBeCloseTo(source.y);
      expect(Number(line.getAttribute('x2'))).toBeCloseTo(end.x);
      expect(Number(line.getAttribute('y2'))).toBeCloseTo(end.y);
      expect(line.closest('svg')).toHaveAttribute('viewBox', '0 0 100 100');
    }
  };
  checkLines(NORTH_HOUSE_COORDINATES);
  for (const node of container.querySelectorAll<HTMLElement>('[data-aspect-house]')) {
    const point = NORTH_HOUSE_COORDINATES[Number(node.dataset.aspectHouse)]!;
    expect(node.style.left).toBe(`${point.x}%`);
    expect(node.style.top).toBe(`${point.y}%`);
  }
  fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
  const grid = container.querySelector('.grid-cols-4.grid-rows-4')!;
  expect(grid).toHaveClass('relative', 'w-full', 'h-full', 'gap-0');
  expect(grid).not.toHaveClass('gap-1', 'p-1.5');
  expect(grid.parentElement).toHaveClass('aspect-square', 'p-1.5');
  expect(grid.querySelectorAll('[data-aspect-house]')).toHaveLength(12);
  expect(grid.querySelector('svg')).toBe(screen.getAllByTestId('aspect-line')[0].closest('svg'));
  const coordinates = getSouthIndianHouseCoordinates(2)!;
  checkLines(coordinates);
  // DOM order is the 4x4 grid order, excluding the 2x2 centre.
  const cells = [...grid.querySelectorAll('[data-aspect-house]')];
  const slots = [[0,0],[0,1],[0,2],[0,3],[1,0],[1,3],[2,0],[2,3],[3,0],[3,1],[3,2],[3,3]];
  cells.forEach((cell, index) => {
    const [row, col] = slots[index];
    expect(coordinates[Number(cell.getAttribute('data-aspect-house'))]).toEqual({ x: col * 25 + 12.5, y: row * 25 + 12.5 });
  });
});

it('selects empty houses in both layouts, controls visibility and clears without nested buttons', async () => {
  const user = userEvent.setup();
  const chart = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' }).charts[ChartType.D1];
  const projection = projectChartAspects(chartAspectAdapter(chart));
  const house = Array.from({ length: 12 }, (_, i) => i + 1).find(h => !projection.planetToHouseAspects.some(edge => edge.sourceHouse === h))!;
  const { container } = render(<KundaliChart chart={chart} />);
  expect(screen.getAllByRole('button', { name: /Select house \d+ aspects/ })).toHaveLength(12);
  const button = screen.getByRole('button', { name: `Select house ${house} aspects` });
  button.focus();
  await user.keyboard('{Enter}');
  expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(button).toHaveFocus();
  expect(screen.getByRole('heading', { name: `House ${house} aspect details` })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Outgoing' }));
  expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Incoming' }));
  expect(screen.queryAllByTestId('aspect-line')).toHaveLength(projection.aspectsReceivedByHouse[house].length);
  fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
  expect(screen.getByRole('button', { name: `Select house ${house} aspects` })).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('button button')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Hidden' }));
  expect(screen.queryAllByTestId('aspect-line')).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'Clear aspect selection' }));
  expect(screen.getByRole('button', { name: `Select house ${house} aspects` })).toHaveAttribute('aria-pressed', 'false');
});

it('preserves selected planet, visibility and relationship rows across layout changes', () => {
  const chart = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' }).charts[ChartType.D1];
  const { container } = render(<KundaliChart chart={chart} />);
  fireEvent.click(screen.getByRole('button', { name: 'Select Mars aspects' }));
  fireEvent.click(screen.getByRole('button', { name: 'Incoming' }));
  const rows = () => Array.from(container.querySelectorAll('tbody tr'), row => row.textContent);
  const before = rows();
  fireEvent.click(screen.getByRole('button', { name: 'South Indian' }));
  expect(screen.getByRole('button', { name: 'Incoming' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Mars aspects selected' })).toHaveAttribute('aria-pressed', 'true');
  expect(rows()).toEqual(before);
  fireEvent.click(screen.getByRole('button', { name: 'North Indian' }));
  expect(rows()).toEqual(before);
});
