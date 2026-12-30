import { describe, expect, it } from 'vitest';
import { ChartType, Planet, Sign } from '../../../types';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { projectChartAspects } from '../../../engine/chartAspectProjection';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { chartAspectAdapter, toggleSelectedPlanet, type ChartInteractionState } from '../chartAspectAdapter';

describe('chartAspectAdapter', () => {
  it('preserves production chart evidence for all four vargas', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: '2026-12-30T00:00:00Z' });
    const results = [ChartType.D1, ChartType.D3, ChartType.D9, ChartType.D10].map(type => {
      const chart = horoscope.charts[type];
      const input = chartAspectAdapter(chart);
      expect(input.ascendantSign).toBe(chart.ascendantSign);
      expect(input.chartType).toBe(type);
      for (const planet of Object.values(Planet)) {
        expect(input.positions?.[planet]).toMatchObject({ house: chart.positions[planet].house,
          eclipticLongitude: chart.positions[planet].eclipticLongitude });
      }
      const projection = projectChartAspects(input);
      // D1 producer currently retains placeholder houses; do not conceal its diagnostics.
      if (type === ChartType.D1) {
        expect(projection.computationStatus).toBe('PARTIAL');
        expect(projection.diagnostics).toContainEqual(expect.objectContaining({ code: 'POSITION_HOUSE_MISMATCH' }));
      } else expect(projection.computationStatus).toBe('COMPLETE');
      expect(Object.keys(projection.planetHouses)).toHaveLength(9);
      return projection;
    });
    expect(results[0]?.planetHouses).not.toEqual(results[3]?.planetHouses);
  });

  it('supports nested ascendant and preserves malformed primary longitude', () => {
    const input = chartAspectAdapter({ ascendant: { sign: Sign.TAURUS }, positions: {
      [Planet.SUN]: { eclipticLongitude: NaN, longitude: 45, house: 1 }
    } });
    expect(input.ascendantSign).toBe(Sign.TAURUS);
    expect(projectChartAspects(input).planetHouses[Planet.SUN]).toBeUndefined();
    expect(projectChartAspects(chartAspectAdapter({})).computationStatus).toBe('UNAVAILABLE');
  });

  it('toggles selection without mutating the previous state', () => {
    const initial: ChartInteractionState = { selectedPlanet: null, selectedHouse: null, aspectVisibility: 'SELECTED' };
    const selected = toggleSelectedPlanet(initial, Planet.MARS);
    expect(selected.selectedPlanet).toBe(Planet.MARS);
    expect(toggleSelectedPlanet(selected, Planet.MARS)).toEqual(initial);
    expect(initial.selectedPlanet).toBeNull();
  });
});
