import { describe, expect, it } from 'vitest';
import { Planet, Sign, DignityStatus, type Horoscope } from '../../../../types';
import { calculateDignity } from '../../../../engine/planetaryDignity';
import { qualifyPlanetStrength } from '../planetStrengthQualification';

const chart = (planet: Planet, sign: Sign, dignity?: unknown): Horoscope =>
  ({ planetFacts: { [planet]: { planet, sign, dignity } } } as Horoscope);

describe('FIX-11B canonical dignity vocabulary', () => {
  it.each([
    [Sign.TAURUS, DignityStatus.EXALTED],
    [Sign.SCORPIO, DignityStatus.DEBILITATED],
    [Sign.GEMINI, DignityStatus.NEUTRAL_SIGN],
    [Sign.AQUARIUS, DignityStatus.NEUTRAL_SIGN]
  ])('retains current Rahu convention for %s', (sign, expected) => {
    const dignity = calculateDignity(Planet.RAHU, sign, 15);
    const result = qualifyPlanetStrength({ planet: Planet.RAHU, horoscope: chart(Planet.RAHU, sign, dignity) });
    expect(dignity.status).toBe(expected);
    expect(result.dignity.value).toEqual(dignity);
    expect(result.provenance.find(p => p.path.endsWith('.dignity'))?.convention).toMatchObject({
      exaltationSign: 'TAURUS', debilitationSign: 'SCORPIO', otherwise: 'NEUTRAL_SIGN'
    });
  });
  it('never calculates missing dignity or accepts an unapproved convention', () => {
    expect(qualifyPlanetStrength({ planet: Planet.RAHU, horoscope: chart(Planet.RAHU, Sign.TAURUS) }).dignity)
      .toEqual({ status: 'UNAVAILABLE' });
    expect(qualifyPlanetStrength({ planet: Planet.RAHU, horoscope: chart(Planet.RAHU, Sign.GEMINI,
      { planet: Planet.RAHU, sign: Sign.GEMINI, status: DignityStatus.MOOLATRIKONA }) }).dignity)
      .toEqual({ status: 'INVALID_SOURCE' });
  });
  it('preserves every engine dignity token without C6 collapse for other planets', () => {
    for (const status of Object.values(DignityStatus)) {
      const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: chart(Planet.JUPITER, Sign.SAGITTARIUS,
        { planet: Planet.JUPITER, sign: Sign.SAGITTARIUS, status }) });
      expect(result.dignity.value?.status).toBe(status);
      expect(result.provenance.every(p => p.convention === undefined)).toBe(true);
    }
  });
});
