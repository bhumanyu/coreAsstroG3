import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  angularDistance,
  compareAngle,
  normalizeDegrees,
  signedAngularDifferenceDegrees
} from './angularComparison';
import {
  calculateCalculationReferenceGate,
  CALCULATION_REFERENCE_FIXTURES,
} from './calculationReferenceFixtures';
import { calculateNakshatra } from '../nakshatraUtils';
import { getVargaSign } from '../planetaryStrength/varga';
import { calculateSign, calculateWholeSignHouse, getDivisionalLongitude } from '../chartMath';
import { generatePlanetaryPositions } from '../astroEngine';
import { calculateVimshottari, VIMSHOTTARI_YEAR_DAYS } from '../dasha/vimshottari';
import { Nakshatra, Planet, Sign } from '../../types';
import { NAKSHATRAS_ORDER, ZODIAC_SIGNS_ORDER } from './calculationReferenceFixtures';

const FIXTURE_RUNNER_ENV_KEYS = [
  'PR9_FIXTURE_RESULTS_PATH',
  'PR9_FIXTURE_INVOCATION_ID',
  'PR9_FIXTURE_COMMAND_STARTED_AT'
] as const;

function resolveFixtureInvocationId(): string {
  const invocationId = process.env.PR9_FIXTURE_INVOCATION_ID;
  if (invocationId) return invocationId;
  if (process.env.PR9_FIXTURE_RESULTS_PATH) {
    throw new Error('PR9_FIXTURE_INVOCATION_ID must be set by the release runner.');
  }
  return 'local';
}

function withFixtureRunnerEnv<T>(
  env: Partial<Record<(typeof FIXTURE_RUNNER_ENV_KEYS)[number], string>>,
  run: () => T
): T {
  const saved = FIXTURE_RUNNER_ENV_KEYS.map(key => [key, process.env[key]] as const);
  try {
    for (const key of FIXTURE_RUNNER_ENV_KEYS) {
      const value = env[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    return run();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const fixtureResults: Array<{
  fixtureId: string;
  kind: string;
  invocationId: string;
  operationId: string;
  compared: boolean;
  passed: boolean;
}> = [];

afterAll(() => {
  const outputPath = process.env.PR9_FIXTURE_RESULTS_PATH;
  if (!outputPath) return;
  const invocationId = process.env.PR9_FIXTURE_INVOCATION_ID;
  if (!invocationId) throw new Error('PR9_FIXTURE_INVOCATION_ID must be set by the release runner.');
  const commandStartedAt = Number(process.env.PR9_FIXTURE_COMMAND_STARTED_AT);
  if (!Number.isFinite(commandStartedAt)) {
    throw new Error('PR9_FIXTURE_COMMAND_STARTED_AT must be set by the release runner.');
  }
  const candidateSha = process.env.PR9_EXPECTED_SHA ?? null;
  const fixtureInventoryHash = createHash('sha256')
    .update(JSON.stringify(CALCULATION_REFERENCE_FIXTURES))
    .digest('hex');
  const completedFixtureCount = fixtureResults.filter(result => result.compared).length;
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify({
    schemaVersion: 1,
    invocationId,
    candidateSha,
    fixtureInventoryHash,
    expectedFixtureCount: CALCULATION_REFERENCE_FIXTURES.length,
    completedFixtureCount,
    suiteCompleted: true,
    command: {
      startedAt: commandStartedAt,
      finishedAt: Date.now()
    },
    results: fixtureResults
  }, null, 2)}\n`, 'utf8');
});

describe('RG-09 calculation reference validation', () => {
  it('keeps the strip-only fixture inventory contracts aligned with runtime enums', () => {
    const enumValues = (value: object) => [...new Set(Object.values(value).filter((item): item is string => typeof item === 'string'))].sort();
    expect([...ZODIAC_SIGNS_ORDER].sort()).toEqual(enumValues(Sign));
    expect([...NAKSHATRAS_ORDER].sort()).toEqual(enumValues(Nakshatra));
  });

  it('requires approved independent fixtures before RG-09 can pass', () => {
    expect(CALCULATION_REFERENCE_FIXTURES.length).toBeGreaterThan(0);
  });

  it('loads and evaluates from the repository root and an unrelated working directory', async () => {
    const repositoryRoot = resolve(process.cwd());
    const approvalsPath = join(repositoryRoot, 'tools/gate0/approvals.json');
    const previousCwd = process.cwd();
    const otherWorkingDirectory = mkdtempSync(join(tmpdir(), 'rg09-cwd-'));
    try {
      process.chdir(repositoryRoot);
      const rootGate = calculateCalculationReferenceGate(approvalsPath);
      process.chdir(otherWorkingDirectory);
      vi.resetModules();
      const freshlyLoadedModule = await import('./calculationReferenceFixtures');
      const otherCwdGate = freshlyLoadedModule.calculateCalculationReferenceGate(approvalsPath);

      expect(otherCwdGate).toEqual(rootGate);
    } finally {
      process.chdir(previousCwd);
      rmSync(otherWorkingDirectory, { recursive: true, force: true });
    }
  });

  describe('angular comparison helpers', () => {
    it('normalizes positive and negative angles into [0, 360)', () => {
      expect(normalizeDegrees(370)).toBe(10);
      expect(normalizeDegrees(-30)).toBe(330);
      expect(normalizeDegrees(720)).toBe(0);
    });

    it('uses the shortest signed difference across the 0/360 boundary', () => {
      expect(signedAngularDifferenceDegrees(1, 359)).toBe(2);
      expect(signedAngularDifferenceDegrees(359, 1)).toBe(-2);
      expect(angularDistance(1, 359)).toBe(2);
    });

    it('compares circular distances inclusively against tolerance', () => {
      expect(compareAngle(0.1, 359.9, 0.2)).toBe(true);
      expect(compareAngle(0.1, 359.9, 0.19)).toBe(false);
    });

    it('rejects non-finite angles and invalid tolerances', () => {
      expect(() => normalizeDegrees(Number.NaN)).toThrow(RangeError);
      expect(() => angularDistance(Number.POSITIVE_INFINITY, 0)).toThrow(RangeError);
      expect(() => compareAngle(0, 0, -0.1)).toThrow(RangeError);
    });
  });

  describe('fixture runner correlation env handling', () => {
    it('runs in local mode without release-runner env vars', () => {
      withFixtureRunnerEnv({}, () => {
        expect(resolveFixtureInvocationId()).toBe('local');
      });
    });

    it('still requires PR9_FIXTURE_INVOCATION_ID when fixture results are written', () => {
      withFixtureRunnerEnv({
        PR9_FIXTURE_RESULTS_PATH: join(tmpdir(), 'unused-fixture-results.json')
      }, () => {
        expect(() => resolveFixtureInvocationId())
          .toThrow('PR9_FIXTURE_INVOCATION_ID must be set by the release runner.');
      });
    });
  });

  for (const fixture of CALCULATION_REFERENCE_FIXTURES) {
    it(`validates captured reference ${fixture.id} through ${fixture.entryPoint}`, () => {
      const invocationId = resolveFixtureInvocationId();
      const fixtureResult = {
        fixtureId: fixture.id,
        kind: fixture.kind,
        invocationId,
        operationId: `${fixture.entryPoint}:${fixture.kind}:${fixture.id}`,
        compared: false,
        passed: false
      };
      fixtureResults.push(fixtureResult);

      expect(fixture.provenance.independentlyProduced).toBe(true);
      expect(fixture.provenance.sourceName.trim()).not.toBe('');
      expect(fixture.provenance.citation.trim()).not.toBe('');
      expect(fixture.provenance.sourceVersion.trim()).not.toBe('');
      expect(fixture.provenance.methodology.trim()).not.toBe('');
      expect(fixture.provenance.coordinateConvention.trim()).not.toBe('');
      expect(fixture.provenance.timeStandard.trim()).not.toBe('');
      expect(fixture.provenance.ayanamsa.trim()).not.toBe('');
      expect(fixture.provenance.nodeConvention.trim()).not.toBe('');
      expect(fixture.provenance.tolerance.trim()).not.toBe('');
      expect(fixture.provenance.toleranceRationale.trim()).not.toBe('');
      expect(fixture.provenance.independenceStatement.trim()).not.toBe('');
      expect(fixture.provenance.retrievedAt.trim()).not.toBe('');
      expect(fixture.provenance.approvedBy).toBeUndefined();
      expect(fixture.provenance.approvedAt).toBeUndefined();

      switch (fixture.kind) {
        case 'PLANETARY_LONGITUDE': {
          expect(fixture.conventions.coordinateFrame).toBe('SIDEREAL');
          expect(fixture.conventions.ayanamsa).toBe(fixture.input.birth.ayanamsa);
          const actual = generatePlanetaryPositions(fixture.input.birth)[fixture.input.planet];
          expect(actual.siderealLongitude).toBeDefined();
          expect(compareAngle(
            actual.siderealLongitude!,
            fixture.expected.degrees,
            fixture.expected.toleranceDegrees
          )).toBe(true);
          break;
        }
        case 'PLANETARY_MOTION': {
          expect(fixture.conventions.coordinateFrame).toBe('SIDEREAL');
          expect(fixture.conventions.ayanamsa).toBe(fixture.input.birth.ayanamsa);
          if (fixture.scenario === 'PROGRADE') {
            expect(fixture.expected.speedDegreesPerDay).toBeGreaterThan(0);
            expect(fixture.expected.retrograde).toBe(false);
            expect(fixture.expected.stationary).toBe(false);
          } else if (fixture.scenario === 'RETROGRADE') {
            expect(fixture.expected.speedDegreesPerDay).toBeLessThan(0);
            expect(fixture.expected.retrograde).toBe(true);
            expect(fixture.expected.stationary).toBe(false);
          } else {
            expect(Math.abs(fixture.expected.speedDegreesPerDay)).toBeLessThan(0.005);
            expect(fixture.expected.stationary).toBe(true);
          }
          const actual = generatePlanetaryPositions(fixture.input.birth)[fixture.input.planet];
          if (fixture.scenario === 'PROGRADE') {
            expect(actual.motion.speed).toBeGreaterThan(0);
          } else if (fixture.scenario === 'RETROGRADE') {
            expect(actual.motion.speed).toBeLessThan(0);
          } else {
            expect(Math.abs(actual.motion.speed)).toBeLessThan(0.005);
          }
          expect(Math.abs(actual.motion.speed - fixture.expected.speedDegreesPerDay))
            .toBeLessThanOrEqual(fixture.expected.speedToleranceDegreesPerDay);
          expect(actual.motion.retrograde).toBe(fixture.expected.retrograde);
          expect(actual.motion.stationary).toBe(fixture.expected.stationary);
          break;
        }
        case 'RAHU_KETU_OPPOSITION': {
          expect(fixture.conventions.coordinateFrame).toBe('SIDEREAL');
          expect(fixture.conventions.ayanamsa).toBe(fixture.input.birth.ayanamsa);
          const positions = generatePlanetaryPositions(fixture.input.birth);
          expect(positions[Planet.RAHU].siderealLongitude).toBeDefined();
          expect(positions[Planet.KETU].siderealLongitude).toBeDefined();
          const actualSeparation = angularDistance(
            positions[Planet.RAHU].siderealLongitude!,
            positions[Planet.KETU].siderealLongitude!
          );
          expect(fixture.expected.degrees).toBe(180);
          expect(Math.abs(actualSeparation - fixture.expected.degrees))
            .toBeLessThanOrEqual(fixture.expected.toleranceDegrees);
          break;
        }
        case 'SIGN_BOUNDARY':
          expect(calculateSign(fixture.input.longitude)).toBe(fixture.expectedSign);
          break;
        case 'NAKSHATRA_BOUNDARY': {
          const actual = calculateNakshatra(fixture.input.longitude);
          expect(actual.nakshatra).toBe(fixture.expectedNakshatra);
          expect(actual.pada).toBe(fixture.expectedPada);
          break;
        }
        case 'PADA_BOUNDARY': {
          expect(fixture.boundaryKind).toBe('PADA');
          const actual = calculateNakshatra(fixture.input.longitude);
          expect(actual.nakshatra).toBe(fixture.expectedNakshatra);
          expect(actual.pada).toBe(fixture.expectedPada);
          break;
        }
        case 'D2_HORA_SIGN':
          expect(getVargaSign(fixture.input.longitude, 'D2')).toBe(fixture.expectedSign);
          break;
        case 'HOUSE_POSITION':
          expect(calculateWholeSignHouse(
            fixture.input.referenceSign,
            fixture.input.targetSign
          )).toBe(fixture.expectedHouse);
          break;
        case 'VARGA_LONGITUDE':
          expect(compareAngle(
            getDivisionalLongitude(fixture.input.longitude, fixture.input.chartType),
            fixture.expected.degrees,
            fixture.expected.toleranceDegrees
          )).toBe(true);
          break;
        case 'VIMSHOTTARI_DASHA': {
          expect(fixture.conventions.coordinateFrame).toBe('SIDEREAL');
          expect(fixture.conventions.yearLengthDays).toBe(VIMSHOTTARI_YEAR_DAYS);
          const timeline = calculateVimshottari(fixture.input);
          const firstMahadasha = timeline.mahadashas[0];
          expect(firstMahadasha).toBeDefined();
          expect(timeline.nakshatra).toBe(fixture.expected.nakshatra);
          expect(timeline.nakshatraLord).toBe(fixture.expected.nakshatraLord);
          expect(Math.abs(timeline.nakshatraProgress - fixture.expected.nakshatraProgress))
            .toBeLessThanOrEqual(fixture.tolerance.fraction);
          expect(Math.abs(timeline.remainingFraction - fixture.expected.remainingFraction))
            .toBeLessThanOrEqual(fixture.tolerance.fraction);
          expect(firstMahadasha!.planet).toBe(fixture.expected.firstMahadashaLord);
          expect(Math.abs(
            new Date(firstMahadasha!.start).getTime()
            - new Date(fixture.expected.firstMahadashaStart).getTime()
          )).toBeLessThanOrEqual(fixture.tolerance.boundaryMilliseconds);
          expect(Math.abs(
            new Date(firstMahadasha!.end).getTime()
            - new Date(fixture.expected.firstMahadashaEnd).getTime()
          )).toBeLessThanOrEqual(fixture.tolerance.boundaryMilliseconds);
          break;
        }
        case 'VIMSHOTTARI_TIMELINE': {
          const timeline = calculateVimshottari(fixture.input);
          const actualPeriods = timeline.mahadashas.flatMap(md =>
            [
              {
                lord: md.planet,
                start: md.start,
                end: md.end,
                ancestorPath: [md.planet]
              },
              ...md.antardashas.flatMap(ad =>
                [
                  {
                    lord: ad.planet,
                    start: ad.start,
                    end: ad.end,
                    ancestorPath: [md.planet, ad.planet]
                  },
                  ...ad.pratyantardashas.map(pd => ({
                    lord: pd.planet,
                    start: pd.start,
                    end: pd.end,
                    ancestorPath: [md.planet, ad.planet, pd.planet]
                  }))
                ]
              )
            ]
          );
          expect(actualPeriods.length).toBeGreaterThan(0);
          expect(fixture.expected.startLord).toBeDefined();
          for (const expected of fixture.expected.periods) {
            const match = actualPeriods.find(actual =>
              actual.lord === expected.lord
              && actual.ancestorPath.join('|') === expected.ancestorPath.join('|')
              && Math.abs(Date.parse(actual.start) - Date.parse(expected.start))
                <= fixture.tolerance.boundaryMilliseconds
              && Math.abs(Date.parse(actual.end) - Date.parse(expected.end))
                <= fixture.tolerance.boundaryMilliseconds
            );
            expect(match, `missing timeline period ${expected.id}`).toBeDefined();
          }
          break;
        }
      }

      fixtureResult.compared = true;
      fixtureResult.passed = true;
    });
  }

  it('marks RG-09 ready only when coverage is complete and the current set is approved', () => {
    const gate = calculateCalculationReferenceGate(
      join(resolve(process.cwd()), 'tools/gate0/approvals.json')
    );
    expect(gate.fixtureCount)
      .toBe(CALCULATION_REFERENCE_FIXTURES.length);
    expect(gate.coverageStatus).toBe(
      gate.fixtureCount > 0
      && gate.coverageComplete ? 'READY' : 'BLOCKED'
    );
    expect(gate.status).toBe(gate.overallStatus);
    if (gate.overallStatus === 'READY') {
      expect(gate.coverageStatus).toBe('READY');
      expect(gate.approvalStatus).toBe('APPROVED');
    }
    if (gate.approvalStatus !== 'APPROVED') {
      expect(gate.overallStatus).not.toBe('READY');
    }
    if (['MISSING', 'PENDING_REVIEW'].includes(gate.approvalStatus)) {
      expect(gate.reason).toContain('human approval is outstanding');
    }
  });

});
