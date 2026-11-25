import React from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { DashaTimeline } from '../DashaTimeline';
import type {
  DashaTimelineProduct,
  DashaTimelinePeriodProduct,
  DashaTimelineSubPeriodProduct
} from '../../../product/dasha-timing/dashaTimingTypes';
import { Planet } from '../../../types';

describe('DashaTimeline', () => {
  const computedPlanets = [
    Planet.KETU,
    Planet.VENUS,
    Planet.SUN,
    Planet.MOON,
    Planet.MARS,
    Planet.RAHU,
    Planet.JUPITER,
    Planet.SATURN,
    Planet.MERCURY
  ];

  const makeComputedPeriods = (
    _planet: Planet,
    start: string,
    end: string
  ): readonly DashaTimelineSubPeriodProduct[] => {
    const startMs = Date.parse(start);
    const endMs = Date.parse(end);
    const boundary = (index: number) => Math.floor(startMs + (endMs - startMs) * index / 9);
    return computedPlanets.map((planet, index) => ({
      planet,
      start: new Date(boundary(index)).toISOString(),
      end: new Date(index === 8 ? endMs : boundary(index + 1)).toISOString()
    }));
  };

  const mockTimeline: DashaTimelineProduct = {
    availability: 'AVAILABLE',
    subPeriodComputer: {
      computeSookshmas: makeComputedPeriods,
      computePranas: makeComputedPeriods
    },
    periods: [
      {
        planet: Planet.JUPITER,
        start: '2020-01-01T00:00:00.000Z',
        end: '2036-01-01T00:00:00.000Z',
        index: 0,
        durationYears: 16,
        antardashas: [
          {
            planet: Planet.JUPITER,
            start: '2020-01-01T00:00:00.000Z',
            end: '2024-03-10T00:00:00.000Z',
            pratyantardashas: [
              {
                planet: Planet.JUPITER,
                start: '2020-01-01T00:00:00.000Z',
                end: '2022-01-01T00:00:00.000Z'
              },
              {
                planet: Planet.SATURN,
                start: '2022-01-01T00:00:00.000Z',
                end: '2024-03-10T00:00:00.000Z'
              }
            ]
          },
          {
            planet: Planet.SATURN,
            start: '2024-03-10T00:00:00.000Z',
            end: '2026-09-22T00:00:00.000Z'
          },
          {
            planet: Planet.MERCURY,
            start: '2026-09-22T00:00:00.000Z',
            end: '2029-05-15T00:00:00.000Z'
          }
        ]
      },
      {
        planet: Planet.SATURN,
        start: '2036-01-01T00:00:00.000Z',
        end: '2055-01-01T00:00:00.000Z',
        index: 1,
        durationYears: 19,
        antardashas: [
          {
            planet: Planet.SATURN,
            start: '2036-01-01T00:00:00.000Z',
            end: '2040-05-20T00:00:00.000Z'
          },
          {
            planet: Planet.MERCURY,
            start: '2040-05-20T00:00:00.000Z',
            end: '2043-02-10T00:00:00.000Z'
          }
        ]
      },
      {
        planet: Planet.JUPITER,
        start: '2055-01-01T00:00:00.000Z',
        end: '2071-01-01T00:00:00.000Z',
        index: 2,
        durationYears: 16,
        antardashas: [
          {
            planet: Planet.JUPITER,
            start: '2055-01-01T00:00:00.000Z',
            end: '2059-04-10T00:00:00.000Z'
          }
        ]
      }
    ]
  };

  it('renders timeline with all Mahadasha periods', () => {
    render(<DashaTimeline timeline={mockTimeline} />);

    expect(screen.getByText('Vimshottari 120-Year Mahadasha Timeline')).toBeInTheDocument();
    expect(screen.getByText('3 Mahadashas')).toBeInTheDocument();
    // Jupiter appears twice in the timeline (two different Jupiter Mahadashas)
    expect(screen.getAllByText('Jupiter').length).toBe(2);
    expect(screen.getByText('Saturn')).toBeInTheDocument();
  });

  it('disambiguates active Mahadasha by interval (not planet name)', () => {
    // Timeline has two Jupiter Mahadashas with different intervals
    // Active should be the first one (2020-2036)
    render(
      <DashaTimeline
        timeline={mockTimeline}
        activeMahadashaStart="2020-01-01T00:00:00.000Z"
        activeMahadashaEnd="2036-01-01T00:00:00.000Z"
      />
    );

    // Should find exactly one "Active" label
    const activeLabels = screen.getAllByText('Active');
    expect(activeLabels.length).toBe(1);

    // Use the stable testid selector to find the active card
    const activeCard = screen.getByTestId('active-mahadasha-card');
    expect(activeCard).toBeInTheDocument();
    expect(activeCard.textContent).toContain('2020');
    expect(activeCard.textContent).toContain('2036');
    expect(activeCard.textContent).not.toContain('2020-01-01T00:00:00.000Z');
  });

  it('shows actual Antardasha count instead of hardcoded "9"', () => {
    render(<DashaTimeline timeline={mockTimeline} />);

    // Check that the toggle buttons show the actual count based on the data
    const toggleButtons = screen.getAllByText(/View \d+ Antardashas/);
    expect(toggleButtons.length).toBeGreaterThan(0);

    // First card (Jupiter 2020-2036) should have 3 Antardashas
    expect(toggleButtons[0].textContent).toContain('View 3 Antardashas');

    // Second card (Saturn 2036-2055) should have 2 Antardashas
    expect(toggleButtons[1].textContent).toContain('View 2 Antardashas');

    // Third card (Jupiter 2055-2071) should have 1 Antardasha
    expect(toggleButtons[2].textContent).toContain('View 1 Antardashas');
  });

  it('renders empty state when timeline unavailable', () => {
    const unavailableTimeline: DashaTimelineProduct = {
      availability: 'UNAVAILABLE',
      periods: []
    };

    render(<DashaTimeline timeline={unavailableTimeline} />);

    expect(screen.getByText('Vimshottari Timeline Unavailable')).toBeInTheDocument();
  });

  it('handles case where no active Mahadasha is specified', () => {
    render(<DashaTimeline timeline={mockTimeline} activeAt="2075-01-01T00:00:00.000Z" />);

    // No "Active" labels should appear
    const activeLabels = screen.queryAllByText('Active');
    expect(activeLabels.length).toBe(0);

    // No card with the testid should appear
    const activeCard = screen.queryByTestId('active-mahadasha-card');
    expect(activeCard).toBeNull();
  });

  it('asserts exactly one active card when active Mahadasha is specified', () => {
    render(
      <DashaTimeline
        timeline={mockTimeline}
        activeMahadashaStart="2020-01-01T00:00:00.000Z"
        activeMahadashaEnd="2036-01-01T00:00:00.000Z"
      />
    );

    // Exactly one card should have the testid
    const activeCards = screen.getAllByTestId('active-mahadasha-card');
    expect(activeCards.length).toBe(1);
  });

  it('drills from Mahadasha through Prana and supports breadcrumb and back navigation', () => {
    const clickActivePeriod = (panel: HTMLElement) => {
      const activeRow = within(panel).getAllByTestId('dasha-subperiod-row')
        .find(row => row.getAttribute('aria-current') === 'date');
      expect(activeRow).toBeDefined();
      fireEvent.click(activeRow!);
    };

    render(
      <DashaTimeline
        timeline={mockTimeline}
        activeAt="2021-06-01T00:00:00.000Z"
      />
    );

    fireEvent.click(screen.getAllByRole('button', { name: /View \d+ Antardashas/ })[0]);
    let panel = screen.getByTestId('dasha-drill-down');
    expect(panel).toHaveAttribute('role', 'dialog');
    expect(panel).toHaveAttribute('aria-modal', 'true');
    expect(panel).toHaveAttribute('aria-label', 'Dasha period details');
    expect(within(panel).getByText('Antardasha')).toBeInTheDocument();
    expect(within(panel).getAllByText('Active').length).toBe(1);

    fireEvent.click(within(panel).getAllByTestId('dasha-subperiod-row')[0]);
    panel = screen.getByTestId('dasha-drill-down');
    expect(within(panel).getByText('Pratyantardasha')).toBeInTheDocument();
    expect(within(panel).getAllByTestId('dasha-subperiod-row')).toHaveLength(2);
    expect(within(panel).getAllByText('Active')).toHaveLength(1);

    clickActivePeriod(panel);
    panel = screen.getByTestId('dasha-drill-down');
    expect(within(panel).getByText('Sookshma')).toBeInTheDocument();
    expect(within(panel).getAllByTestId('dasha-subperiod-row')).toHaveLength(9);
    expect(within(panel).getAllByText('Active')).toHaveLength(1);

    clickActivePeriod(panel);
    panel = screen.getByTestId('dasha-drill-down');
    expect(within(panel).getByText('Prana')).toBeInTheDocument();
    expect(within(panel).getAllByTestId('dasha-subperiod-row')).toHaveLength(9);
    expect(within(panel).getAllByText('Active')).toHaveLength(1);
    expect(within(panel).getAllByTestId('dasha-subperiod-row')[0].tagName).toBe('DIV');
    expect(within(panel).getAllByRole('button', { name: 'Back' })).toHaveLength(1);

    fireEvent.click(within(panel).getByRole('button', { name: 'Back' }));
    panel = screen.getByTestId('dasha-drill-down');
    expect(within(panel).getByText('Sookshma')).toBeInTheDocument();
    expect(within(panel).getAllByTestId('dasha-subperiod-row')).toHaveLength(9);
    expect(within(panel).getByRole('navigation', { name: 'Dasha period path' }).textContent)
      .toContain('PD Jupiter');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('dasha-drill-down')).not.toBeInTheDocument();
  });

  it('disables deeper rows instead of throwing when lazy period computation is unavailable', () => {
    const timelineWithoutComputer: DashaTimelineProduct = {
      ...mockTimeline,
      subPeriodComputer: undefined
    };
    render(
      <DashaTimeline
        timeline={timelineWithoutComputer}
        activeAt="2021-06-01T00:00:00.000Z"
      />
    );

    fireEvent.click(screen.getAllByRole('button', { name: /View \d+ Antardashas/ })[0]);
    let panel = screen.getByTestId('dasha-drill-down');
    fireEvent.click(within(panel).getAllByTestId('dasha-subperiod-row')[0]);
    panel = screen.getByTestId('dasha-drill-down');

    const deeperRows = within(panel).getAllByTestId('dasha-subperiod-row');
    expect(deeperRows).toHaveLength(2);
    expect(deeperRows.every(row => row instanceof HTMLButtonElement && row.disabled)).toBe(true);
    expect(() => fireEvent.click(deeperRows[0])).not.toThrow();
    expect(screen.getByTestId('dasha-drill-down')).toBeInTheDocument();
  });
});
