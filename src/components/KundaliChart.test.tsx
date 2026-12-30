import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { KundaliChart } from './KundaliChart';
import { calculateHoroscope } from '../engine/astroEngine';
import { ChartType, Planet, type Chart } from '../types';
import { CANONICAL_BIRTH_DETAILS } from '../test/fixtures/canonicalChart';
import i18n from '../i18n/i18n';
import { chartAspectAdapter } from './chartAspects/chartAspectAdapter';
import { projectChartAspects } from '../engine/chartAspectProjection';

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
  const check = (planet: Planet) => {
    const edges = projection.planetToHouseAspects.filter(edge => edge.sourcePlanet === planet);
    expect(container.querySelector('[data-aspect-role="SOURCE"]')).toHaveAttribute('data-aspect-house', String(edges[0].sourceHouse));
    expect([...container.querySelectorAll('[data-aspect-role="TARGET"]')].map(node => Number(node.getAttribute('data-aspect-house'))).sort((a,b) => a-b)).toEqual([...new Set(edges.map(edge => edge.targetHouse))].sort((a,b) => a-b));
    expect(screen.getAllByTestId('aspect-line')).toHaveLength(edges.length);
    expect(screen.getAllByTestId('aspect-line').every(line => line.hasAttribute('marker-end'))).toBe(true);
  };
  const clear = () => {
    expect(container.querySelector('[data-aspect-role="SOURCE"], [data-aspect-role="TARGET"]')).toBeNull();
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
