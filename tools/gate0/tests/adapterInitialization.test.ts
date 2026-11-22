import { describe, expect, it, vi } from 'vitest';
import { createAdapterLifecycle } from '../../../src/engine/ephemeris/adapterLifecycle';
import { generatePlanetaryPositions } from '../../../src/engine/astroEngine';
import {
  ensureSwissEphemerisAdapter,
  isSwissEphemerisAdapterReady
} from '../../../src/engine/ephemeris/swissEphemerisAdapter';
import { AyanamsaType, Planet } from '../../../src/types';

describe('Swiss Ephemeris adapter initialization', () => {
  it('runs one initializer for concurrent awaiters', async () => {
    const adapter = { marker: 'ready' };
    const initialize = vi.fn(async () => adapter);
    const lifecycle = createAdapterLifecycle(initialize, 'not ready');
    const first = lifecycle.ensure();
    const second = lifecycle.ensure();

    expect(first).toBe(second);
    await expect(Promise.all([first, second])).resolves.toEqual([adapter, adapter]);
    expect(initialize).toHaveBeenCalledTimes(1);
    expect(lifecycle.isReady()).toBe(true);
    expect(lifecycle.require()).toBe(adapter);
  });

  it('rejects synchronous engine use before readiness and shares one concurrent initialization', async () => {
    expect(isSwissEphemerisAdapterReady()).toBe(false);
    expect(() => generatePlanetaryPositions({
      dateTimeStr: '2000-01-01T12:00:00Z',
      latitude: 0,
      longitude: 0,
      timeZone: 'UTC',
      ayanamsa: AyanamsaType.LAHIRI
    })).toThrow(/Await ensureSwissEphemerisAdapter\(\) first/);

    const first = ensureSwissEphemerisAdapter();
    const second = ensureSwissEphemerisAdapter();
    expect(first).toBe(second);

    const [firstAdapter, secondAdapter] = await Promise.all([first, second]);
    expect(firstAdapter).toBe(secondAdapter);
    expect(isSwissEphemerisAdapterReady()).toBe(true);
    expect(firstAdapter.tropicalPositions(2451545)[Planet.SUN].longitude).toBeGreaterThanOrEqual(0);
  });
});
