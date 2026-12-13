import { describe, it, expect } from 'vitest';
import { Planet, Sign, AyanamsaType, TransitCondition, type Horoscope, type PlanetPosition } from '../../../types';
import {
  synthesizeWealthTiming,
  resolveTransitConditionDirection
} from './wealthTransitSynthesis';
import { synthesizeWealthFinal } from '../../careerWealth/finalSynthesis/wealthFinalSynthesis';
import { createMockActiveDashaTimingContext, createMockForecastContext } from './__testUtils__/mockDasha';
import type { ForecastContext } from '../../../core/analysis';
import type { WealthDimension } from '../../wealth/wealthTypes';

const DIMENSIONS: readonly WealthDimension[] = ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'];

// Natal Moon sits in Leo (sign 5). Whole-sign houses from the Moon:
// h1 Leo, h2 Virgo, h3 Libra, h4 Scorpio, h5 Sagittarius, h6 Capricorn,
// h7 Aquarius, h8 Pisces, h9 Aries, h10 Taurus, h11 Gemini, h12 Cancer.
const SIGN_LONGITUDE: Partial<Record<Sign, number>> = {
  [Sign.ARIES]: 10,
  [Sign.TAURUS]: 40,
  [Sign.GEMINI]: 70,
  [Sign.CANCER]: 100,
  [Sign.LEO]: 130,
  [Sign.VIRGO]: 160,
  [Sign.LIBRA]: 190,
  [Sign.SCORPIO]: 220,
  [Sign.SAGITTARIUS]: 250,
  [Sign.CAPRICORN]: 280,
  [Sign.AQUARIUS]: 310,
  [Sign.PISCES]: 340
};

const mockHoroscope: Horoscope = {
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
  ascendant: {
    longitude: 105.0,
    signLongitude: 15.0,
    sign: Sign.CANCER
  },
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
};

function positionsFor(overrides: Partial<Record<Planet, number>>): Record<Planet, PlanetPosition> {
  const result = {} as Record<Planet, PlanetPosition>;
  for (const p of Object.values(Planet)) {
    result[p] = { eclipticLongitude: overrides[p] ?? 250 } as unknown as PlanetPosition;
  }
  return result;
}

function contextWithTransits(
  asOf: Date,
  longitudes: Partial<Record<Planet, number>>,
  dashaPlanet: Planet
): ForecastContext {
  const base = createMockForecastContext(
    mockHoroscope,
    asOf,
    createMockActiveDashaTimingContext({
      mdPlanet: dashaPlanet,
      adPlanet: dashaPlanet,
      pdPlanet: dashaPlanet
    })
  );
  return { ...base, transitPositionsAsOfInstant: positionsFor(longitudes) } as ForecastContext;
}

function dashaConditionFactors(
  result: ReturnType<typeof synthesizeWealthTiming>,
  planet: Planet
) {
  return DIMENSIONS.flatMap((dim) =>
    result.dimensions[dim].factors.filter(
      (f) =>
        f.category === 'DASHA_LORD_TRANSIT' &&
        f.planet === planet &&
        f.id.includes('TRANSIT_CONDITION')
    )
  );
}

describe('resolveTransitConditionDirection', () => {
  it.each([
    TransitCondition.SADE_SATI_RISING,
    TransitCondition.SADE_SATI_PEAK,
    TransitCondition.SADE_SATI_SETTING,
    TransitCondition.ASHTAMA_SHANI,
    TransitCondition.KANTAKA_SHANI
  ])('maps %s to CHALLENGE', (condition) => {
    expect(resolveTransitConditionDirection(condition)).toBe('CHALLENGE');
  });

  it.each([
    TransitCondition.SATURN_3RD_FROM_MOON,
    TransitCondition.SATURN_10TH_FROM_MOON,
    TransitCondition.JUPITER_2ND_FROM_MOON,
    TransitCondition.JUPITER_5TH_FROM_MOON,
    TransitCondition.JUPITER_7TH_FROM_MOON,
    TransitCondition.JUPITER_9TH_FROM_MOON,
    TransitCondition.JUPITER_11TH_FROM_MOON,
    TransitCondition.BENEFIC,
    TransitCondition.MALEFIC,
    TransitCondition.NEUTRAL,
    TransitCondition.TRANSIT_CONJUNCTION_NATAL_PLANET,
    undefined
  ])('leaves %s unmapped for planet-role fallback', (condition) => {
    expect(resolveTransitConditionDirection(condition)).toBeUndefined();
  });
});

describe('synthesizeWealthTiming transit-condition direction (enum path)', () => {
  const asOf = new Date('2026-06-01T00:00:00Z');

  const sadeSatiCases: ReadonlyArray<{
    readonly name: string;
    readonly saturnSign: Sign;
    readonly expectedToken: string;
  }> = [
    { name: 'SADE_SATI_RISING', saturnSign: Sign.CANCER, expectedToken: 'SADE_SATI_RISING' },
    { name: 'SADE_SATI_PEAK', saturnSign: Sign.LEO, expectedToken: 'SADE_SATI_PEAK' },
    { name: 'SADE_SATI_SETTING', saturnSign: Sign.VIRGO, expectedToken: 'SADE_SATI_SETTING' }
  ];

  it.each(sadeSatiCases)('$name produces CHALLENGE dasha factors across all four dimensions', ({ saturnSign, expectedToken }) => {
    const result = synthesizeWealthTiming(
      mockHoroscope,
      contextWithTransits(asOf, { [Planet.SATURN]: SIGN_LONGITUDE[saturnSign]! }, Planet.SATURN)
    );

    for (const dim of DIMENSIONS) {
      const dimFactors = dashaConditionFactors(result, Planet.SATURN).filter((f) => f.dimension === dim);
      expect(dimFactors.length, `${dim} ${expectedToken} factor count`).toBe(3);
      for (const f of dimFactors) {
        expect(f.direction).toBe('CHALLENGE');
        expect(f.id).toMatch(new RegExp(`^WTR_DASHA_${dim}_(MAHADASHA|ANTARDASHA|PRATYANTARDASHA)_SATURN_`));
      }
    }

    // Regression: producer embeds the enum name verbatim in `reason` (underscore form),
    // which the retired string-matching path could never classify.
    const allFactors = dashaConditionFactors(result, Planet.SATURN);
    expect(allFactors.some((f) => f.statement.includes(expectedToken))).toBe(true);
  });

  it.each([
    { name: 'ASHTAMA_SHANI', saturnSign: Sign.PISCES },
    { name: 'KANTAKA_SHANI', saturnSign: Sign.SCORPIO }
  ])('$name produces CHALLENGE dasha factors', ({ saturnSign }) => {
    const result = synthesizeWealthTiming(
      mockHoroscope,
      contextWithTransits(asOf, { [Planet.SATURN]: SIGN_LONGITUDE[saturnSign]! }, Planet.SATURN)
    );
    const factors = dashaConditionFactors(result, Planet.SATURN);
    expect(factors.length).toBe(12);
    for (const f of factors) {
      expect(f.direction).toBe('CHALLENGE');
    }
  });

  it.each([
    { name: 'SATURN_3RD_FROM_MOON', saturnSign: Sign.LIBRA },
    { name: 'SATURN_10TH_FROM_MOON', saturnSign: Sign.TAURUS }
  ])('$name is NOT swept into the malefic branch (planet-role fallback)', ({ saturnSign }) => {
    const result = synthesizeWealthTiming(
      mockHoroscope,
      contextWithTransits(asOf, { [Planet.SATURN]: SIGN_LONGITUDE[saturnSign]! }, Planet.SATURN)
    );
    const factors = dashaConditionFactors(result, Planet.SATURN);
    expect(factors.length).toBe(12);
    // Saturn owns H7/H8 only in this fixture: no wealth-house, target-house,
    // lagna, or karaka role, so the fallback resolves NEUTRAL — never CHALLENGE.
    for (const f of factors) {
      expect(f.direction).toBe('NEUTRAL');
    }
  });

  it.each([Sign.GEMINI, Sign.VIRGO, Sign.AQUARIUS, Sign.ARIES, Sign.SAGITTARIUS])(
    'Jupiter Moon-relative condition at %s falls through to planet-role logic (SUPPORT via wealth-house lordship)',
    (jupiterSign) => {
      const result = synthesizeWealthTiming(
        mockHoroscope,
        contextWithTransits(asOf, { [Planet.JUPITER]: SIGN_LONGITUDE[jupiterSign]! }, Planet.JUPITER)
      );
      const factors = dashaConditionFactors(result, Planet.JUPITER);
      expect(factors.length).toBe(12);
      for (const f of factors) {
        expect(f.direction).toBe('SUPPORT');
      }
    }
  );

  it('CHALLENGE direction survives factor construction into synthesizeWealthFinal timing output', () => {
    const sadeSatiSetting = synthesizeWealthTiming(
      mockHoroscope,
      contextWithTransits(asOf, { [Planet.SATURN]: SIGN_LONGITUDE[Sign.VIRGO]! }, Planet.SATURN)
    );
    const natalPromises = Object.fromEntries(
      DIMENSIONS.map((d) => [d, 'MODERATE'])
    ) as Partial<Record<WealthDimension, 'MODERATE'>>;

    const final = synthesizeWealthFinal({
      natalPromise: natalPromises,
      timingSynthesis: sadeSatiSetting
    });

    for (const dim of DIMENSIONS) {
      const dimTiming = sadeSatiSetting.dimensions[dim];
      const dimFinal = final.dimensions?.[dim];
      expect(dimFinal).toBeDefined();
      // The challenge-weighted transit effect is preserved verbatim into the
      // final synthesis timing axis rather than being re-scored or dropped.
      expect(dimFinal!.timingEffect).toBe(dimTiming.overallEffect);
      const challengeFactors = dimTiming.factors.filter(
        (f) => f.direction === 'CHALLENGE' && f.id.includes('TRANSIT_CONDITION')
      );
      expect(challengeFactors.length).toBe(3);
      expect(challengeFactors.every((f) => f.id.startsWith(`WTR_DASHA_${dim}_`))).toBe(true);
    }
  });
});
