import { describe, expect, it } from 'vitest';
import { Nakshatra, Planet, Sign } from '../../types';
import { ENGLISH_NAMES, HINDI_NAMES, getNakshatraName, getPlanetName, getSignName } from '../astrologyNames';

describe('central astrology names', () => {
  it('provides English and Hindi names for every planet', () => {
    expect(Object.values(Planet)).toHaveLength(9);
    for (const planet of Object.values(Planet)) {
      expect(ENGLISH_NAMES.planets[planet]).toBeTruthy();
      expect(HINDI_NAMES.planets[planet]).toBeTruthy();
      expect(HINDI_NAMES.planets[planet]).not.toBe(ENGLISH_NAMES.planets[planet]);
    }
  });

  it('provides English and Hindi names for every sign', () => {
    expect(Object.values(Sign)).toHaveLength(12);
    for (const sign of Object.values(Sign)) {
      expect(ENGLISH_NAMES.signs[sign]).toBeTruthy();
      expect(HINDI_NAMES.signs[sign]).toBeTruthy();
    }
  });

  it('provides English and Hindi names for all 27 nakshatras', () => {
    expect(Object.values(Nakshatra)).toHaveLength(27);
    for (const nakshatra of Object.values(Nakshatra)) {
      expect(ENGLISH_NAMES.nakshatras[nakshatra]).toBeTruthy();
      expect(HINDI_NAMES.nakshatras[nakshatra]).toBeTruthy();
    }
  });

  it('spot-checks established Hindi terminology', () => {
    expect(getPlanetName(Planet.JUPITER, 'hi')).toBe('बृहस्पति');
    expect(getSignName(Sign.ARIES, 'hi')).toBe('मेष');
    expect(getNakshatraName(Nakshatra.ASHWINI, 'hi')).toBe('अश्विनी');
  });

  it('preserves English display names', () => {
    expect(getPlanetName(Planet.JUPITER, 'en')).toBe('Jupiter');
    expect(getSignName(Sign.ARIES, 'en')).toBe('Aries');
    expect(getNakshatraName(Nakshatra.ASHWINI, 'en')).toBe('Ashwini');
  });
});
