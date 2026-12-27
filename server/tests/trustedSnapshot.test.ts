import { describe, expect, it } from 'vitest';
import { CANONICAL_BIRTH_DETAILS, CANONICAL_GOLDEN_EXPECTED } from '../../src/test/fixtures/canonicalChart';
import { Planet } from '../../src/types';
import { canonicalJson, fingerprint } from '../src/analysis/canonicalJson';
import { calculateTrustedSnapshot, parseTrustedBirth, verifySnapshot, SNAPSHOT_TTL_MS } from '../src/analysis/trustedSnapshot';

const asOf = new Date('2026-12-27T00:00:00.000Z');
const principal = { subject: 'test-user', tenantId: 'test-tenant', expiresAtMs: Date.now() + 60000 };
const build = 'a'.repeat(40);

describe('trusted snapshot', () => {
  it('strictly validates birth inputs and rejects browser evidence and identity overrides', () => {
    expect(parseTrustedBirth(CANONICAL_BIRTH_DETAILS, asOf)).toEqual(CANONICAL_BIRTH_DETAILS);
    for (const extra of [{ snapshot: {} }, { tenantId: 'other' }, { asOf: '2020-01-01' }, { ruleVersion: 'fake' }, { name: 'private' }]) {
      expect(() => parseTrustedBirth({ ...CANONICAL_BIRTH_DETAILS, ...extra }, asOf)).toThrow();
    }
    for (const override of [{ latitude: NaN }, { longitude: 181 }, { timeZone: 'No/Such' },
      { dateTimeStr: '1988-02-31T01:00:00Z' }, { dateTimeStr: '1988-05-08T01:00:00' },
      { dateTimeStr: '2027-01-01T00:00:00Z' }, { ayanamsa: 'TROPICAL' }]) {
      expect(() => parseTrustedBirth({ ...CANONICAL_BIRTH_DETAILS, ...override }, asOf)).toThrow();
    }
  });
  it('canonicalizes key ordering and fails closed on unsupported values', () => {
    expect(canonicalJson({ z: 1, a: [3, 2], optional: undefined })).toBe('{"a":[3,2],"z":1}');
    expect(fingerprint({ a: 1, b: 2 })).toBe(fingerprint({ b: 2, a: 1 }));
    expect(fingerprint([1, 2])).not.toBe(fingerprint([2, 1]));
    for (const value of [NaN, Infinity, new Date(), new Map(), [undefined], Array(1)]) {
      expect(() => canonicalJson(value)).toThrow();
    }
    const circular: Record<string, unknown> = {}; circular.self = circular;
    expect(() => canonicalJson(circular)).toThrow();
  });
  it('calculates actual golden chart and evidence, binds provenance and detects tampering', async () => {
    const result = await calculateTrustedSnapshot(principal, CANONICAL_BIRTH_DETAILS, asOf, build);
    const s = result.snapshot;
    expect(verifySnapshot(s, result.hash)).toBe(true);
    expect(s.metadata.ownerUserId).toBe(principal.subject);
    expect(s.metadata.asOf).toBe(asOf.toISOString());
    expect(Date.parse(s.metadata.expiresAt) - Date.parse(s.metadata.createdAt)).toBe(SNAPSHOT_TTL_MS);
    expect(s.configuration.buildRevision).toBe(build);
    expect(s.data.temporalState.asOf).toBe(s.metadata.asOf);
    for (const planet of Object.values(Planet)) {
      expect(s.data.horoscope.rasiChart.positions[planet].eclipticLongitude)
        .toBeCloseTo(CANONICAL_GOLDEN_EXPECTED.planets[planet], 6);
    }
    expect(s.data.domainInterpretations.length).toBeGreaterThanOrEqual(2);
    expect(Object.isFrozen(s.data.horoscope.planetFacts)).toBe(true);
    expect(verifySnapshot({ ...s, metadata: { ...s.metadata, ownerUserId: 'other' } }, result.hash)).toBe(false);
    expect(verifySnapshot({ ...s, schemaVersion: 'unknown' }, result.hash)).toBe(false);
    expect(verifySnapshot({ ...s, inputFingerprint: '0'.repeat(64) }, result.hash)).toBe(false);
    const controller = new AbortController(); controller.abort();
    await expect(calculateTrustedSnapshot(principal, CANONICAL_BIRTH_DETAILS, asOf, build, controller.signal)).rejects.toThrow();
  }, 30000);
});
