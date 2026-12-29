import { describe, expect, it } from 'vitest';
import { DignityStatus, Planet, Sign, type Horoscope } from '../../../../types';
import { qualifyPlanetStrength } from '../planetStrengthQualification';
import type { PlanetStrengthQualificationInput } from '../planetStrengthQualificationTypes';

export const syntheticHoroscope = (facts: unknown = {}, strength?: unknown): Horoscope =>
  ({ planetFacts: facts, planetaryStrength: strength } as Horoscope);
export const jupiterFact = () => ({
  planet: Planet.JUPITER, sign: Sign.ARIES, house: 11,
  dignity: { planet: Planet.JUPITER, sign: Sign.ARIES, status: DignityStatus.FRIEND_SIGN }
});

describe('FIX-11A single-planet source projection', () => {
  it('rejects array and record inputs', () => {
    for (const planet of [[Planet.JUPITER], { JUPITER: Planet.JUPITER }, 'UNKNOWN']) {
      expect(() => qualifyPlanetStrength({ planet, horoscope: syntheticHoroscope() } as unknown as PlanetStrengthQualificationInput)).toThrow(TypeError);
    }
  });
  it('never interprets missing facts as neutral or zero', () => {
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: syntheticHoroscope() });
    expect(result.planet).toBe(Planet.JUPITER);
    expect(result.coverage).toEqual({ core: 'UNAVAILABLE', contextual: 'UNAVAILABLE', provenance: 'UNAVAILABLE' });
    expect(result.factors.every(f => ['UNAVAILABLE', 'NOT_ASSESSED'].includes(f.status) && f.careerEffect === 'NOT_ASSESSED')).toBe(true);
    expect(result.provenance).toEqual([]);
  });
  it('rejects mismatched source identities without borrowing another planet', () => {
    const horoscope = syntheticHoroscope({ JUPITER: { ...jupiterFact(), dignity: { planet: Planet.RAHU, status: DignityStatus.EXALTED } } },
      { planets: { JUPITER: { planet: Planet.RAHU } } });
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope });
    expect(result.dignity).toEqual({ status: 'INVALID_SOURCE' });
    expect(result.shadbala).toEqual({ status: 'INVALID_SOURCE' });
    expect(result.coverage).toEqual({ core: 'INVALID_SOURCE', contextual: 'UNAVAILABLE', provenance: 'INVALID_SOURCE' });
  });
  it('returns detached, recursively frozen and deterministic records in either call order', () => {
    const horoscope = syntheticHoroscope({ JUPITER: jupiterFact(), RAHU: { planet: Planet.RAHU } });
    const before = JSON.stringify(horoscope);
    const first = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope });
    expect(qualifyPlanetStrength({ planet: Planet.RAHU, horoscope }).planet).toBe(Planet.RAHU);
    expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope })).toEqual(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.dignity.value)).toBe(true);
    expect(Object.isFrozen(first.factors[0].sourceIds)).toBe(true);
    expect(JSON.stringify(horoscope)).toBe(before);
    expect(Object.isFrozen(horoscope.planetFacts.JUPITER.dignity)).toBe(false);
  });
});
