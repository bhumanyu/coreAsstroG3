import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  auditCohort,
  loadCohortCaptures,
  renderCohortAudit,
  type CohortCase,
  type CohortCapture
} from '../audit-cohort.ts';
import { openSwissEph, type SwissEphSession } from '../lib/se.ts';
import { SE_BODY_MAP } from '../lib/seBodyMap.ts';
import { utcHourDecimal } from '../lib/utc.ts';
import { localRepresentationFor, sha256Hex } from '../lib/util.ts';

let swissEphSession: SwissEphSession;

beforeAll(async () => {
  swissEphSession = await openSwissEph();
});

afterAll(() => {
  swissEphSession?.dispose();
});

interface CaptureOptions {
  readonly utcInstant?: string;
  readonly latitude?: number;
  readonly siteLongitude?: number;
  readonly ianaTimeZone?: string;
  readonly captureId?: string;
}

function capture(id: string, longitude: number, options: CaptureOptions = {}): CohortCapture {
  const utcInstant = options.utcInstant ?? '2026-01-01T00:00:00Z';
  const latitude = options.latitude ?? 0;
  const siteLongitude = options.siteLongitude ?? 0;
  const ianaTimeZone = options.ianaTimeZone ?? 'UTC';
  return {
    definition: {
      id,
      utcInstant,
      latitude,
      longitude: siteLongitude,
      ianaTimeZone,
      dasha: true
    },
    sha256: '0'.repeat(64),
    artifact: {
      captureId: options.captureId ?? `CAPTURE-${id}-2026-01-01`,
      caseId: id,
      site: {
        latitude,
        longitude: siteLongitude,
        instant: {
          utcInstant,
          localRepresentation: '2026-01-01T00:00:00+00:00',
          ianaTimeZone
        }
      },
      capture: {
        ascendantTropicalDeg: null,
        ascendantSiderealDeg: null,
        bodies: Object.fromEntries(
          ['SUN', 'MOON', 'MARS', 'MERCURY', 'JUPITER', 'VENUS', 'SATURN', 'RAHU', 'KETU']
            .map(body => [body, { tropical: { longitude, longitudeSpeed: 0 }, sidereal: { longitude, longitudeSpeed: 0 } }])
        )
      }
    }
  };
}

describe('cohort stratification audit', () => {
  it('counts proximity for captured bodies and verifies Moon boundary brackets on both sides', () => {
    const audit = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('AFTER', 0.001, { utcInstant: '2026-01-01T00:01:00Z' })
    ]);

    expect(audit.captureCount).toBe(2);
    expect(audit.bodyCount).toBe(18);
    expect(audit.moonBoundaryBrackets[0].bracketed).toBe(true);
    expect(audit.missingMoonBrackets).toHaveLength(26);
    expect(audit.proximity[0].total).toBe(18);
  });

  it('reports null ascendants as unavailable, not as successful measurements', () => {
    const audit = auditCohort([capture('NO-ASCENDANT', 10)]);

    expect(audit.ascendantUnavailableCount).toBe(1);
    expect(renderCohortAudit(audit)).toContain('Ascendant unavailable: 1');
  });

  it('asserts the current cohort has no unavailable ascendants and reports zero', () => {
    const audit = auditCohort(loadCohortCaptures(swissEphSession.swe));

    expect(audit.ascendantUnavailableCount).toBe(0);
    expect(renderCohortAudit(audit)).toContain('Ascendant unavailable: 0');
  });

  it('does not count one exact-boundary capture as a two-sided bracket', () => {
    const audit = auditCohort([
      capture('EXACT', 0, { utcInstant: '2026-01-01T00:00:00Z' })
    ]);

    expect(audit.moonBoundaryBrackets[0].bracketed).toBe(false);
    expect(audit.missingMoonBrackets).toContain(0);
  });

  it('rejects same-side captures even when they are close to the boundary', () => {
    const audit = auditCohort([
      capture('BEFORE-1', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('BEFORE-2', 359.998, { utcInstant: '2026-01-01T00:01:00Z' })
    ]);

    expect(audit.moonBoundaryBrackets[0].bracketed).toBe(false);
    expect(audit.missingMoonBrackets).toContain(0);
  });

  it('requires before and after captures to share the same site and timezone', () => {
    const coordinateMismatch = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('AFTER', 0.001, {
        utcInstant: '2026-01-01T00:01:00Z',
        latitude: 1
      })
    ]);
    const timezoneMismatch = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('AFTER', 0.001, {
        utcInstant: '2026-01-01T00:01:00Z',
        ianaTimeZone: 'America/New_York'
      })
    ]);

    expect(coordinateMismatch.missingMoonBrackets).toContain(0);
    expect(timezoneMismatch.missingMoonBrackets).toContain(0);
  });

  it('requires chronological order for the same crossing', () => {
    const audit = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:01:00Z' }),
      capture('AFTER', 0.001, { utcInstant: '2026-01-01T00:00:00Z' })
    ]);

    expect(audit.moonBoundaryBrackets[0].bracketed).toBe(false);
    expect(audit.missingMoonBrackets).toContain(0);
  });

  it('rejects pairs too far apart to demonstrate the same crossing', () => {
    const audit = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('AFTER', 0.001, { utcInstant: '2026-01-01T00:03:00Z' })
    ]);

    expect(audit.missingMoonBrackets).toContain(0);
  });

  it('accepts a distinct, ordered, same-site pair across the 360° wrap', () => {
    const audit = auditCohort([
      capture('BEFORE', 359.999, { utcInstant: '2026-01-01T00:00:00Z' }),
      capture('AFTER', 0.001, { utcInstant: '2026-01-01T00:01:00Z' })
    ]);

    expect(audit.moonBoundaryBrackets[0]).toMatchObject({
      beforeCaseId: 'BEFORE',
      afterCaseId: 'AFTER',
      bracketed: true
    });
    expect(audit.missingMoonBrackets).not.toContain(0);
  });

  it('rejects a pair reusing one artifact capture ID', () => {
    const audit = auditCohort([
      capture('BEFORE', 359.999, {
        utcInstant: '2026-01-01T00:00:00Z',
        captureId: 'SHARED'
      }),
      capture('AFTER', 0.001, {
        utcInstant: '2026-01-01T00:01:00Z',
        captureId: 'SHARED'
      })
    ]);

    expect(audit.missingMoonBrackets).toContain(0);
  });
});

describe('loadCohortCaptures metadata cross-check', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  const baseDefinition: CohortCase = {
    id: 'TEST-001',
    latitude: 28.6139,
    longitude: 77.209,
    ianaTimeZone: 'Asia/Kolkata',
    utcInstant: '1905-04-12T04:30:00Z',
    dasha: true
  };

  function writeCohortFixture(overrides: {
    readonly caseId?: string;
    readonly latitude?: number;
    readonly longitude?: number;
    readonly ianaTimeZone?: string;
    readonly utcInstant?: string;
  } = {}): string {
    const root = mkdtempSync(join(tmpdir(), 'gate0-audit-cohort-'));
    tempDirs.push(root);
    mkdirSync(join(root, 'cohort'), { recursive: true });
    mkdirSync(join(root, 'captures', 'cohort'), { recursive: true });

    writeFileSync(
      join(root, 'cohort', 'cases.v1.json'),
      JSON.stringify({ cases: [baseDefinition] })
    );

    const artifactUtcInstant = overrides.utcInstant ?? baseDefinition.utcInstant;
    const date = new Date(artifactUtcInstant);
    const julianDayUt = swissEphSession.swe.julianDay(
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
      date.getUTCDate(),
      utcHourDecimal(date)
    );
    const captureId = `CAPTURE-${baseDefinition.id}-${baseDefinition.utcInstant.slice(0, 10)}`;
    const ianaTimeZone = overrides.ianaTimeZone ?? baseDefinition.ianaTimeZone;
    const bodies = Object.fromEntries(
      ['SUN', 'MOON', 'MARS', 'MERCURY', 'JUPITER', 'VENUS', 'SATURN', 'RAHU', 'KETU']
        .map(body => [body, {
          body,
          sweBody: SE_BODY_MAP[body],
          ayanamsaResidualDeg: 0,
          tropical: {
            longitude: 10,
            latitude: 0,
            distance: 1,
            longitudeSpeed: 1,
            latitudeSpeed: 0,
            distanceSpeed: 0
          },
          sidereal: {
            longitude: 346,
            latitude: 0,
            distance: 1,
            longitudeSpeed: 1,
            latitudeSpeed: 0,
            distanceSpeed: 0
          }
        }])
    );

    const artifactBody = JSON.stringify({
      schemaVersion: 1,
      captureId,
      caseId: overrides.caseId ?? baseDefinition.id,
      site: {
        latitude: overrides.latitude ?? baseDefinition.latitude,
        longitude: overrides.longitude ?? baseDefinition.longitude,
        instant: {
          utcInstant: artifactUtcInstant,
          localRepresentation: localRepresentationFor(artifactUtcInstant, ianaTimeZone),
          ianaTimeZone
        }
      },
      capture: {
        julianDayUt,
        deltaTDays: swissEphSession.swe.deltaT(julianDayUt),
        ayanamsaSweMode: 1,
        ayanamsaDegrees: 24,
        ascendantTropicalDeg: 10,
        ascendantSiderealDeg: 346,
        bodies
      }
    });

    writeFileSync(join(root, 'captures', 'cohort', `${baseDefinition.id}.json`), artifactBody);
    writeFileSync(
      join(root, 'captures', 'manifest.json'),
      JSON.stringify({
        schemaVersion: 1,
        files: {
          [`cohort/${baseDefinition.id}.json`]: {
            sha256: sha256Hex(artifactBody),
            bytes: Buffer.byteLength(artifactBody),
            captureId,
            status: 'CAPTURED'
          }
        }
      })
    );
    return root;
  }

  it('accepts a cohort capture whose metadata matches the case definition', () => {
    const root = writeCohortFixture();
    const captures = loadCohortCaptures(swissEphSession.swe, root);

    expect(captures).toHaveLength(1);
    expect(captures[0].definition).toEqual(baseDefinition);
    expect(captures[0].artifact.caseId).toBe(baseDefinition.id);
  });

  it.each([
    ['caseId', { caseId: 'OTHER-001' }, 'caseId'],
    ['latitude', { latitude: 28.614 }, 'site.latitude'],
    ['longitude', { longitude: 77.21 }, 'site.longitude'],
    ['ianaTimeZone', { ianaTimeZone: 'Asia/Tokyo' }, 'site.instant.ianaTimeZone'],
    ['utcInstant (same date, different time)', { utcInstant: '1905-04-12T04:31:00Z' }, 'site.instant.utcInstant'],
    ['utcInstant (different date)', { utcInstant: '1905-04-13T04:30:00Z' }, 'site.instant.utcInstant']
  ])('rejects mismatched %s with a descriptive error', (_label, overrides, field) => {
    const root = writeCohortFixture(overrides);

    expect(() => loadCohortCaptures(swissEphSession.swe, root)).toThrow(
      new RegExp(`${baseDefinition.id}.*${field.replaceAll('.', '\\.')}`)
    );
  });
});
