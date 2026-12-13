import { describe, it, expect } from 'vitest';
import { Planet, Sign, AyanamsaType, type Horoscope } from '../../../types';
import { calculateHoroscope } from '../../../engine/astroEngine';
import {
  CANONICAL_BIRTH_DETAILS,
  CANONICAL_GOLDEN_EXPECTED
} from '../../../test/fixtures/canonicalChart';
import {
  synthesizeCareerTransit,
  synthesizeCareerTiming
} from './careerTransitSynthesis';
import { synthesizeWealthTiming } from './wealthTransitSynthesis';
import {
  createMockForecastContext,
  createMockCareerDashaSynthesis
} from './__testUtils__/mockDasha';
import type { CareerDashaSynthesis } from '../../career/careerDasha/careerDashaSynthesisTypes';

const CAREER_GUARD_SUMMARY =
  'Required natal position longitudes unavailable for timing calculation.';
const WEALTH_GUARD_SUMMARY =
  'Required natal position longitudes unavailable for wealth timing calculation.';

function makeSyntheticHoroscope(overrides?: {
  readonly ascendantLongitude?: number;
  readonly includeAscendantFallback?: boolean;
}): Horoscope {
  const includeFallback = overrides?.includeAscendantFallback !== false;
  return {
    birthDetails: {
      dateTimeStr: '1990-05-15T10:30:00Z',
      latitude: 28.6139,
      longitude: 77.2090,
      timeZone: 'UTC',
      ayanamsa: AyanamsaType.LAHIRI
    },
    planetFacts: {
      [Planet.SUN]: { longitude: 45.0, position: { eclipticLongitude: 45.0, longitude: 45.0 }, sign: Sign.TAURUS, house: 11 } as any,
      [Planet.MOON]: { longitude: 120.0, position: { eclipticLongitude: 120.0, longitude: 120.0 }, sign: Sign.LEO, house: 2 } as any,
      [Planet.MARS]: { longitude: 280.0, position: { eclipticLongitude: 280.0, longitude: 280.0 }, sign: Sign.CAPRICORN, house: 7 } as any,
      [Planet.MERCURY]: { longitude: 50.0, position: { eclipticLongitude: 50.0, longitude: 50.0 }, sign: Sign.TAURUS, house: 11 } as any,
      [Planet.JUPITER]: { longitude: 90.0, position: { eclipticLongitude: 90.0, longitude: 90.0 }, sign: Sign.CANCER, house: 1 } as any,
      [Planet.VENUS]: { longitude: 15.0, position: { eclipticLongitude: 15.0, longitude: 15.0 }, sign: Sign.ARIES, house: 10 } as any,
      [Planet.SATURN]: { longitude: 300.0, position: { eclipticLongitude: 300.0, longitude: 300.0 }, sign: Sign.AQUARIUS, house: 8 } as any,
      [Planet.RAHU]: { longitude: 180.0, position: { eclipticLongitude: 180.0, longitude: 180.0 }, sign: Sign.LIBRA, house: 4 } as any,
      [Planet.KETU]: { longitude: 0.0, position: { eclipticLongitude: 0.0, longitude: 0.0 }, sign: Sign.ARIES, house: 10 } as any
    },
    ...(includeFallback
      ? { rasiChart: { ascendantLongitude: overrides?.ascendantLongitude ?? 105.0 } }
      : { rasiChart: {} }),
    houseLordship: {
      houseLords: {
        1: Planet.MOON,
        2: Planet.SUN,
        3: Planet.MERCURY,
        4: Planet.VENUS,
        5: Planet.MARS,
        6: Planet.JUPITER,
        7: Planet.SATURN,
        8: Planet.SATURN,
        9: Planet.JUPITER,
        10: Planet.MARS,
        11: Planet.VENUS,
        12: Planet.MERCURY
      }
    } as any,
    fullNatalAnalysis: {} as any
  } as Horoscope;
}

describe('Ascendant integration: real engine output and A4 fallback', () => {
  it('real calculateHoroscope() output passes both domains\' transit synthesis via the rasiChart.ascendantLongitude fallback', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const asOf = new Date('2026-06-01T00:00:00Z');
    const forecastContext = createMockForecastContext(horoscope, asOf);

    // The real engine exposes the ascendant only on rasiChart — there is no
    // top-level `ascendant.longitude`, so the A4 fallback is the production path.
    expect(horoscope.ascendant?.longitude).toBeUndefined();
    expect(horoscope.rasiChart?.ascendantLongitude).toBeCloseTo(
      CANONICAL_GOLDEN_EXPECTED.ascendantLongitude,
      6
    );

    // Career: transit synthesis is not rejected by the missing-ascendant guard —
    // the guard's early-return summary is the only path that emits it — and the
    // combined CW-03 timing synthesis is reached.
    const transit = synthesizeCareerTransit(horoscope, forecastContext);
    expect(transit.summary).not.toBe(CAREER_GUARD_SUMMARY);
    expect(Array.isArray(transit.factors)).toBe(true);

    const dashaSynthesis: CareerDashaSynthesis = createMockCareerDashaSynthesis({
      combinedEffect: 'SUPPORTS',
      combinedConfidence: 'HIGH',
      combinedScore: 2.0
    });
    const timing = synthesizeCareerTiming('STRONG', dashaSynthesis, transit);
    expect(timing.overallEffect).not.toBe('INSUFFICIENT_DATA');
    expect(timing.factors).toBe(transit.factors);

    // Wealth: same guard, same fallback — every dimension resolves past it.
    const wealthTiming = synthesizeWealthTiming(
      horoscope,
      forecastContext,
      { ACCUMULATION: 'STRONG' },
      { ACCUMULATION: 'SUPPORTS' }
    );
    expect(wealthTiming.overallSummary).not.toBe(WEALTH_GUARD_SUMMARY);
    for (const dim of ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'] as const) {
      expect(wealthTiming.dimensions[dim].summary).not.toBe(CAREER_GUARD_SUMMARY);
    }
    expect(wealthTiming.dimensions.ACCUMULATION.overallEffect).not.toBe('INSUFFICIENT_DATA');
  });

  it('fallback-only horoscope (rasiChart.ascendantLongitude, no top-level ascendant) exercises the A4 path', () => {
    const horoscope = makeSyntheticHoroscope({ ascendantLongitude: 105.0 });
    expect(horoscope.ascendant?.longitude).toBeUndefined();
    expect(horoscope.rasiChart?.ascendantLongitude).toBe(105.0);

    const asOf = new Date('2026-06-01T00:00:00Z');
    const forecastContext = createMockForecastContext(horoscope, asOf);

    const transit = synthesizeCareerTransit(horoscope, forecastContext);
    expect(transit.summary).not.toBe(CAREER_GUARD_SUMMARY);

    const wealthTiming = synthesizeWealthTiming(horoscope, forecastContext);
    expect(wealthTiming.overallSummary).not.toBe(WEALTH_GUARD_SUMMARY);
    expect(wealthTiming.dimensions.ACCUMULATION.summary).not.toBe(CAREER_GUARD_SUMMARY);
  });

  it('missing ascendant fails closed with INSUFFICIENT_DATA in both domains', () => {
    const horoscope = makeSyntheticHoroscope({ includeAscendantFallback: false });
    expect(horoscope.ascendant?.longitude).toBeUndefined();
    expect(horoscope.rasiChart?.ascendantLongitude).toBeUndefined();

    const asOf = new Date('2026-06-01T00:00:00Z');
    const forecastContext = createMockForecastContext(horoscope, asOf);

    const transit = synthesizeCareerTransit(horoscope, forecastContext);
    expect(transit.transitEffect).toBe('INSUFFICIENT_DATA');
    expect(transit.summary).toBe(CAREER_GUARD_SUMMARY);
    expect(transit.factors).toEqual([]);

    const timing = synthesizeCareerTiming('STRONG', undefined, transit);
    expect(timing.transitEffect).toBe('INSUFFICIENT_DATA');

    const wealthTiming = synthesizeWealthTiming(
      horoscope,
      forecastContext,
      { ACCUMULATION: 'STRONG' },
      { ACCUMULATION: 'SUPPORTS' }
    );
    expect(wealthTiming.overallSummary).toBe(WEALTH_GUARD_SUMMARY);
    for (const dim of ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'] as const) {
      const synthesis = wealthTiming.dimensions[dim];
      expect(synthesis.transitEffect).toBe('INSUFFICIENT_DATA');
      expect(synthesis.summary).toBe(CAREER_GUARD_SUMMARY);
      expect(synthesis.factors).toEqual([]);
    }
  });
});
