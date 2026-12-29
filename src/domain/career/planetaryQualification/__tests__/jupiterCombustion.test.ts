import { describe, expect, it } from 'vitest';
import { Planet, type Horoscope } from '../../../../types';
import { calculateCombustion } from '../../../../engine/astroEngine';
import { qualifyPlanetStrength } from '../planetStrengthQualification';

const motion = { retrograde: false, stationary: false, speed: 1 };
const qualify = (state: unknown) => qualifyPlanetStrength({ planet: Planet.JUPITER,
  horoscope: { planetFacts: { JUPITER: { planet: Planet.JUPITER, state } } } as unknown as Horoscope });

describe('FIX-11D canonical Jupiter combustion and separate career effect', () => {
  it.each([
    [3, 'DEEP_COMBUST', 'DETECTED'],
    [3.01, 'COMBUST', 'DETECTED'],
    [11, 'COMBUST', 'DETECTED'],
    [11.01, 'NOT_COMBUST', 'NOT_DETECTED']
  ] as const)('preserves the canonical boundary at %s degrees', (separation, category, detected) => {
    const state = calculateCombustion(Planet.JUPITER, separation, 0, motion);
    const result = qualify(state);
    expect(result.combustion.value).toEqual(state.combustion);
    expect(result.combustion.value).toMatchObject({ category, ruleVersion: 'BPHS-SANTHANAM-v1',
      appliedOrbDegrees: 11, deepOrbDegrees: 3, provenance: 'astroEngine.calculateCombustion' });
    expect(result.combustion.value?.separationDegrees).toBeCloseTo(separation);
    expect(result.combustionDetected).toBe(detected);
    expect(result.combustionCareerEffect).toBe('NOT_ASSESSED');
    expect(result.qualification).toBe('NOT_ASSESSED');
    expect(result.factors.every(f => f.careerEffect === 'NOT_ASSESSED')).toBe(true);
  });
  it('retains shortest canonical separation across the zodiac boundary', () => {
    const state = calculateCombustion(Planet.JUPITER, 359, 1, motion);
    expect(qualify(state).combustion.value).toMatchObject({ separationDegrees: 2, category: 'DEEP_COMBUST' });
  });
  it('does not infer detection from a legacy condition or unknown record', () => {
    expect(qualify({ condition: 'COMBUST' }).combustionDetected).toBe('NOT_ASSESSED');
    const state = calculateCombustion(Planet.JUPITER, 2, 0, motion);
    const wrongRule = { ...state, combustion: { ...state.combustion!, appliedOrbDegrees: 15 } };
    expect(qualify(wrongRule).combustion).toEqual({ status: 'INVALID_SOURCE' });
    expect(qualify(wrongRule).combustionDetected).toBe('NOT_ASSESSED');
    expect(qualify(wrongRule).combustionCareerEffect).toBe('NOT_ASSESSED');
  });
});
