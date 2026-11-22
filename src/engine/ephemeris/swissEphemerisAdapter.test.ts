import { afterEach, describe, expect, it, vi } from 'vitest';
import { Planet, AyanamsaType } from '../../types';
import { generatePlanetaryPositions } from '../astroEngine';
import {
  loadBrowserEphemerisFiles,
  swissEphemerisAdapter,
  withAyanamsaMode
} from './swissEphemerisAdapter';

const TEST_JD = 2461065.837117963;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Swiss Ephemeris adapter', () => {
  it('returns all nine finite, in-range body outputs', () => {
    const positions = swissEphemerisAdapter.tropicalPositions(TEST_JD);
    for (const planet of Object.values(Planet)) {
      expect(Number.isFinite(positions[planet].longitude)).toBe(true);
      expect(positions[planet].longitude).toBeGreaterThanOrEqual(0);
      expect(positions[planet].longitude).toBeLessThan(360);
      expect(Number.isFinite(positions[planet].latitude)).toBe(true);
      expect(Math.abs(positions[planet].latitude)).toBeLessThanOrEqual(90);
      expect(Number.isFinite(positions[planet].longitudeSpeed)).toBe(true);
    }
  });

  it('uses mean Rahu semantics and exact Ketu opposition', () => {
    const positions = swissEphemerisAdapter.tropicalPositions(TEST_JD);
    const rahu = positions[Planet.RAHU];
    const ketu = positions[Planet.KETU];
    expect(((ketu.longitude - rahu.longitude + 360) % 360)).toBeCloseTo(180, 10);
    expect(ketu.latitude).toBeCloseTo(-rahu.latitude, 10);
    expect(ketu.longitudeSpeed).toBeCloseTo(rahu.longitudeSpeed, 10);
  });

  it('isolates ayanamsa modes across alternating calls', () => {
    const types = [
      AyanamsaType.LAHIRI,
      AyanamsaType.RAMAN,
      AyanamsaType.KRISHNAMURTI,
      AyanamsaType.FAGAN_BRADLEY,
      AyanamsaType.TROPICAL
    ];
    const forward = types.map(type => swissEphemerisAdapter.ayanamsaFor(TEST_JD, type));
    const reverse = [...types].reverse().map(type => swissEphemerisAdapter.ayanamsaFor(TEST_JD, type));
    for (const type of types) {
      const isolated = swissEphemerisAdapter.ayanamsaFor(TEST_JD, type);
      expect(isolated).toBeCloseTo(forward[types.indexOf(type)], 10);
    }
    expect(forward[0]).toBeCloseTo(swissEphemerisAdapter.ayanamsa(TEST_JD), 10);
    expect(forward[4]).toBe(0);
    expect(Number.isFinite(reverse[0])).toBe(true);
  });

  it('verifies sequential interleaving and Lahiri restoration', () => {
    const types = [
      AyanamsaType.LAHIRI,
      AyanamsaType.RAMAN,
      AyanamsaType.KRISHNAMURTI,
      AyanamsaType.FAGAN_BRADLEY,
      AyanamsaType.TROPICAL
    ];
    let last = 0;
    for (const type of [...types, ...types].reverse()) {
      const value = swissEphemerisAdapter.ayanamsaFor(TEST_JD, type);
      if (type !== AyanamsaType.TROPICAL) expect(Number.isFinite(value)).toBe(true);
      if (type === AyanamsaType.TROPICAL) expect(value).toBe(0);
      last = swissEphemerisAdapter.ayanamsa(TEST_JD);
      expect(last).toBeCloseTo(swissEphemerisAdapter.ayanamsaFor(TEST_JD, AyanamsaType.LAHIRI), 10);
    }
  });

  it('verifies helper-level Lahiri restoration after an ayanamsa calculation throws', () => {
    let activeMode = AyanamsaType.RAMAN;
    expect(() => withAyanamsaMode(
      AyanamsaType.KRISHNAMURTI,
      mode => { activeMode = mode; },
      () => { throw new Error('forced Swiss ayanamsa failure'); }
    )).toThrow('forced Swiss ayanamsa failure');
    expect(activeMode).toBe(AyanamsaType.LAHIRI);
  });

  it('attempts Lahiri restoration when the initial mode switch throws', () => {
    const originalError = new Error('forced initial mode-switch failure');
    const attemptedModes: AyanamsaType[] = [];
    const setMode = (mode: AyanamsaType) => {
      attemptedModes.push(mode);
      if (attemptedModes.length === 1) throw originalError;
    };

    expect(() => withAyanamsaMode(
      AyanamsaType.RAMAN,
      setMode,
      () => 'calculated'
    )).toThrow(originalError);
    expect(attemptedModes).toEqual([AyanamsaType.RAMAN, AyanamsaType.LAHIRI]);
  });

  it('preserves both errors when calculation and Lahiri restoration fail', () => {
    const calculateError = new Error('forced Swiss ayanamsa failure');
    const restoreError = new Error('forced Lahiri restore failure');
    const attemptedModes: AyanamsaType[] = [];
    const setMode = (mode: AyanamsaType) => {
      attemptedModes.push(mode);
      if (mode === AyanamsaType.LAHIRI) throw restoreError;
    };

    let thrown: unknown;
    try {
      withAyanamsaMode(
        AyanamsaType.RAMAN,
        setMode,
        () => { throw calculateError; }
      );
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AggregateError);
    const aggregate = thrown as AggregateError;
    expect(aggregate.errors).toContain(calculateError);
    expect(aggregate.errors).toContain(restoreError);
    expect(attemptedModes).toEqual([AyanamsaType.RAMAN, AyanamsaType.LAHIRI]);
  });

  it('validates production motion classification for retrograde, direct, and stationary cases', () => {
    const positionAt = (dateTimeStr: string, planet: Planet) => generatePlanetaryPositions({
      dateTimeStr,
      latitude: 0,
      longitude: 0,
      timeZone: 'UTC',
      ayanamsa: AyanamsaType.LAHIRI
    })[planet];

    const retrogradeJupiter = positionAt('2024-12-01T00:00:00Z', Planet.JUPITER);
    expect(retrogradeJupiter.motion.speed).toBeLessThan(0);
    expect(retrogradeJupiter.motion.retrograde).toBe(true);
    expect(retrogradeJupiter.motion.stationary).toBe(false);

    const directJupiter = positionAt('2024-06-01T00:00:00Z', Planet.JUPITER);
    expect(directJupiter.motion.speed).toBeGreaterThan(0);
    expect(directJupiter.motion.retrograde).toBe(false);
    expect(directJupiter.motion.stationary).toBe(false);

    const nearStationaryMercury = positionAt('2027-03-03T12:00:00Z', Planet.MERCURY);
    expect(nearStationaryMercury.motion.speed).toBeLessThan(0);
    expect(Math.abs(nearStationaryMercury.motion.speed)).toBeLessThan(0.005);
    expect(nearStationaryMercury.motion.retrograde).toBe(true);
    expect(nearStationaryMercury.motion.stationary).toBe(true);
  });

  it('fails closed for missing browser ephemeris assets', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
    await expect(loadBrowserEphemerisFiles('/missing-ephe')).rejects.toThrow(/404|failed/i);
  });

  it('rejects non-finite, out-of-range, and unsupported-date inputs', () => {
    expect(() => swissEphemerisAdapter.tropicalPositions(Number.NaN)).toThrow(/finite/i);
    expect(() => swissEphemerisAdapter.tropicalPositions(2000000)).toThrow(/outside/i);
  });

  it('calculates an ascendant only for valid locations', () => {
    expect(swissEphemerisAdapter.ascendantTropical(TEST_JD, 28.6139, 77.2090)).toBeGreaterThanOrEqual(0);
    expect(swissEphemerisAdapter.ascendantTropical(TEST_JD, 28.6139, 77.2090)).toBeLessThan(360);
    expect(() => swissEphemerisAdapter.ascendantTropical(TEST_JD, 91, 77)).toThrow(/Latitude/i);
    expect(() => swissEphemerisAdapter.ascendantTropical(TEST_JD, 28, 181)).toThrow(/Longitude/i);
  });
});
