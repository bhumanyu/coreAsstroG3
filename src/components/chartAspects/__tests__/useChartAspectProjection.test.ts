import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { ChartType, Planet, type Chart } from '../../../types';
import { useChartAspectProjection } from '../useChartAspectProjection';

describe('useChartAspectProjection', () => {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
  const d1 = horoscope.charts[ChartType.D1] as Chart;
  const d10 = horoscope.charts[ChartType.D10] as Chart;

  it('toggles, deselects, replaces, and clears selection', () => {
    const { result } = renderHook(() => useChartAspectProjection(d1));

    act(() => result.current.selectPlanet(Planet.MARS));
    expect(result.current.interaction.selectedPlanet).toBe(Planet.MARS);

    act(() => result.current.selectPlanet(Planet.MARS));
    expect(result.current.interaction.selectedPlanet).toBeNull();

    act(() => result.current.selectPlanet(Planet.MARS));
    act(() => result.current.selectPlanet(Planet.SATURN));
    expect(result.current.interaction.selectedPlanet).toBe(Planet.SATURN);

    act(() => result.current.clearSelection());
    expect(result.current.interaction.selectedPlanet).toBeNull();
  });

  it('resets selection when chart identity changes from D1 to D10', () => {
    const { result, rerender } = renderHook(
      ({ chart }) => useChartAspectProjection(chart),
      { initialProps: { chart: d1 } }
    );
    act(() => result.current.selectPlanet(Planet.MARS));
    rerender({ chart: d10 });
    expect(result.current.interaction.selectedPlanet).toBeNull();
  });

  it('preserves projection and selection across equivalent chart objects', () => {
    const equivalent = { ...d1, positions: { ...d1.positions } } as Chart;
    const { result, rerender } = renderHook(
      ({ chart }) => useChartAspectProjection(chart),
      { initialProps: { chart: d1 } }
    );
    const originalProjection = result.current.projection;
    act(() => result.current.selectPlanet(Planet.JUPITER));

    rerender({ chart: equivalent });
    expect(result.current.projection).toBe(originalProjection);
    expect(result.current.interaction.selectedPlanet).toBe(Planet.JUPITER);
  });
});
