import { describe, expect, it, vi } from 'vitest';
import { createAdapterLifecycle } from '../../../src/engine/ephemeris/adapterLifecycle';

describe('Swiss Ephemeris adapter initialization failure', () => {
  it('rejects every waiter and later use with the cached initialization error', async () => {
    const initializationError = new Error('forced Swiss Ephemeris initialization failure');
    const initialize = vi.fn(async () => {
      throw initializationError;
    });
    const lifecycle = createAdapterLifecycle(initialize, 'Swiss Ephemeris is not ready.');

    const first = lifecycle.ensure();
    const second = lifecycle.ensure();
    expect(first).toBe(second);

    const outcomes = await Promise.all([
      first.then(() => undefined, error => error),
      second.then(() => undefined, error => error)
    ]);
    expect(outcomes).toEqual([initializationError, initializationError]);
    await expect(lifecycle.ensure()).rejects.toBe(initializationError);
    expect(() => lifecycle.require()).toThrow(initializationError);
    expect(lifecycle.isReady()).toBe(false);
    expect(initialize).toHaveBeenCalledTimes(1);
  });
});
