/**
 * Calculation Reference Fixture Schema (Gate 0 / RG-09)
 *
 * Types and pure builder helpers for authoring entries of the
 * `CalculationReferenceFixture` union declared in
 * `./calculationReferenceTypes.ts`.
 *
 * HARD CONSTRAINTS (see docs/career/audit/GATE-0-VALIDATION-PROTOCOL.md):
 * - This module contains NO expected values. Builders accept expected values
 *   as caller-supplied arguments; nothing here derives them from engine output.
 * - Expected values must come from independently produced reference data;
 *   human approval is tracked separately from generated fixture provenance.
 * - Missing data must stay UNAVAILABLE / NOT_PROVIDED; never fabricate.
 * - Engine output must never seed a reference fixture.
 *
 * Coverage contract enforced downstream by `inspectBoundaryCoverage`
 * (./calculationReferenceFixtures.ts):
 * - Boundary fixtures require EPSILON_BEFORE / EXACT / EPSILON_AFTER triplets
 *   per boundary kind (SIGN / NAKSHATRA / PADA).
 * - `provenance.expectedValuesProducedIndependently` must be `true`.
 * - `boundaryDefinition` identity must match `boundaryId`, `boundaryLongitude`,
 *   and the declared coordinate convention.
 * - Epsilon distances must fall inside `boundaryEpsilonDegrees` from
 *   docs/release/release-policy.json `calculationCoverage`.
 */

import {
  BoundaryDefinition,
  BoundaryKind,
  BoundaryPosition,
  CalculationConventions,
  CalculationReferenceFixture,
  CalculationReferenceKind,
  HousePositionReference,
  NakshatraBoundaryReference,
  PadaBoundaryReference,
  PlanetaryLongitudeReference,
  PlanetaryMotionReference,
  RahuKetuOppositionReference,
  ReferenceSource,
  SignBoundaryReference,
  VimshottariDashaReference,
  VargaLongitudeReference,
  D2HoraSignReference,
  VimshottariTimelineReference
} from './calculationReferenceTypes.ts';
import {
  BirthDetails,
  ChartType,
  Nakshatra,
  Pada,
  Planet,
  Sign
} from '../../types.ts';

/* ------------------------------------------------------------------ */
/* Capture metadata                                                    */
/* ------------------------------------------------------------------ */

/**
 * Provenance of the raw capture that produced a fixture's expected values.
 * Extends the `ReferenceSource` contract with the machine-checkable capture
 * record required by the Gate 0 protocol.
 */
export interface ReferenceCaptureRecord {
  /** Stable identifier of the capture run (e.g. `CAPTURE-2026-11-20-001`). */
  readonly captureId: string;
  /** SHA-256 (lowercase hex) of the raw captured artifact bytes. */
  readonly sourceArtifactSha256: string;
  /** Reference implementation that produced the capture. */
  readonly referenceImplementation: string;
  /** Version string of the reference implementation. */
  readonly referenceImplementationVersion: string;
  /** Feature/configuration flags of the reference implementation, sorted. */
  readonly referenceFlags: readonly string[];
  /** Raw captured output, verbatim, unmodified. */
  readonly rawCapturedOutput: string;
  /** Engine commit SHA the fixture was validated against (informational). */
  readonly engineCommitSha?: string;
  /** Multiple source artifacts used to derive this reference, when applicable. */
  readonly derivedFrom?: readonly {
    readonly captureId: string;
    readonly sourceArtifactSha256: string;
    readonly referenceImplementation: string;
    readonly referenceImplementationVersion: string;
  }[];
}

/**
 * Observation context for a single birth instant. All three representations
 * of the instant must be mutually consistent; `utcInstant` is authoritative.
 */
export interface ObservationInstant {
  /** Authoritative instant as an ISO-8601 UTC timestamp. */
  readonly utcInstant: string;
  /** Local wall-clock representation exactly as recorded at the location. */
  readonly localRepresentation: string;
  /** IANA timezone identifier (e.g. `Asia/Kolkata`). */
  readonly ianaTimeZone: string;
}

/**
 * Birth observation site for fixture generation.
 */
export interface ObservationSite {
  readonly latitude: number;
  readonly longitude: number;
  readonly instant: ObservationInstant;
}

/**
 * Ephemeris convention flags describing how the reference capture was produced.
 */
export interface EphemerisConventions {
  /** `GEOCENTRIC` or `TOPOCENTRIC` (apparent place). */
  readonly positionConvention: 'GEOCENTRIC' | 'TOPOCENTRIC';
  /** `APPARENT` (light-time + aberration) or `ASTROMETRIC`. */
  readonly apparentConvention: 'APPARENT' | 'ASTROMETRIC';
  /** Node model, e.g. `MEAN` or `TRUE`. */
  readonly nodeConvention: 'MEAN' | 'TRUE';
}

/**
 * Extended provenance for fixture entries: the `ReferenceSource` contract
 * plus the capture record and observation context.
 */
export interface FixtureProvenance extends ReferenceSource {
  readonly capture: ReferenceCaptureRecord;
  readonly site: ObservationSite;
  readonly ephemeris: EphemerisConventions;
  /**
   * Must be `true` for boundary fixtures; builders verify at runtime and
   * refuse to manufacture the flag. Optional here so invalid provenance can
   * be expressed (and rejected) rather than being unrepresentable.
   */
  readonly expectedValuesProducedIndependently?: boolean;
}

/* ------------------------------------------------------------------ */
/* Epsilon policy                                                      */
/* ------------------------------------------------------------------ */

/**
 * Boundary epsilon range required by the release policy.
 * Values must be read from `docs/release/release-policy.json`
 * `calculationCoverage.boundaryEpsilonDegrees`; this helper only validates
 * a candidate epsilon against a caller-supplied policy range.
 */
export function isEpsilonWithinPolicy(
  epsilonDegrees: number,
  policy: { readonly min: number; readonly max: number }
): boolean {
  return Number.isFinite(epsilonDegrees)
    && epsilonDegrees >= policy.min
    && epsilonDegrees <= policy.max;
}

/* ------------------------------------------------------------------ */
/* Boundary triplet helpers                                            */
/* ------------------------------------------------------------------ */

export interface BoundaryEpsilonPolicy {
  readonly min: number;
  readonly max: number;
}

export interface BoundaryTripletSpec {
  readonly boundaryId: string;
  readonly boundaryKind: BoundaryKind;
  /**
   * Boundary longitude on the grid; must already satisfy 0 <= longitude < 360
   * in the declared coordinate convention before any normalization.
   */
  readonly boundaryLongitude: number;
  readonly definition: BoundaryDefinition;
  /** Epsilon in degrees; must satisfy the caller-supplied policy range. */
  readonly epsilonDegrees: number;
  /**
   * Caller-supplied epsilon policy. Read from
   * `docs/release/release-policy.json` → `calculationCoverage.boundaryEpsilonDegrees`;
   * this module never hard-codes the range.
   */
  readonly policy: BoundaryEpsilonPolicy;
}

/**
 * Computes the three input longitudes for a boundary triplet
 * (EPSILON_BEFORE / EXACT / EPSILON_AFTER) around a grid boundary.
 *
 * @throws {RangeError} when `boundaryLongitude` is non-finite or outside
 *   [0, 360), or when `epsilonDegrees` is non-finite, non-positive, or outside
 *   `spec.policy`.
 */
export function boundaryTripletLongitudes(
  spec: BoundaryTripletSpec
): Readonly<Record<BoundaryPosition, number>> {
  if (!Number.isFinite(spec.boundaryLongitude)
    || spec.boundaryLongitude < 0
    || spec.boundaryLongitude >= 360) {
    throw new RangeError(
      `boundaryTripletLongitudes: boundaryLongitude for ${spec.boundaryId} ` +
      `must be finite and within [0, 360); got ${spec.boundaryLongitude}`
    );
  }
  if (!Number.isFinite(spec.epsilonDegrees)
    || spec.epsilonDegrees <= 0
    || !isEpsilonWithinPolicy(spec.epsilonDegrees, spec.policy)) {
    throw new RangeError(
      `boundaryTripletLongitudes: epsilonDegrees for ${spec.boundaryId} ` +
      `must be within policy [${spec.policy.min}, ${spec.policy.max}]; ` +
      `got ${spec.epsilonDegrees}`
    );
  }
  const normalize = (value: number): number => ((value % 360) + 360) % 360;
  return Object.freeze({
    EPSILON_BEFORE: normalize(spec.boundaryLongitude - spec.epsilonDegrees),
    EXACT: normalize(spec.boundaryLongitude),
    EPSILON_AFTER: normalize(spec.boundaryLongitude + spec.epsilonDegrees)
  });
}

/* ------------------------------------------------------------------ */
/* Fixture builders                                                    */
/*
 * Each builder is a pure assembler: every expected value is supplied by the
 * caller from an independent source. Human approval is tracked separately;
 * builders never compute,
 * interpolate, or default expected values.
 * ------------------------------------------------------------------ */

export interface PlanetaryLongitudeFixtureInput {
  readonly id: string;
  readonly entryPoint: 'generatePlanetaryPositions';
  readonly description: string;
  readonly birth: BirthDetails;
  readonly planet: Planet;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: BirthDetails['ayanamsa'];
  };
  /** Independently produced expected longitude in degrees. */
  readonly expectedLongitudeDegrees: number;
  readonly toleranceDegrees: number;
}

export function buildPlanetaryLongitudeFixture(
  input: PlanetaryLongitudeFixtureInput
): PlanetaryLongitudeReference {
  if (!Number.isFinite(input.expectedLongitudeDegrees)) {
    throw new RangeError(
      `buildPlanetaryLongitudeFixture: expectedLongitudeDegrees for ${input.id} must be finite`
    );
  }
  if (!Number.isFinite(input.toleranceDegrees) || input.toleranceDegrees <= 0) {
    throw new RangeError(
      `buildPlanetaryLongitudeFixture: toleranceDegrees for ${input.id} must be > 0`
    );
  }
  return Object.freeze({
    id: input.id,
    kind: 'PLANETARY_LONGITUDE' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({ birth: input.birth, planet: input.planet }),
    provenance: input.provenance,
    conventions: input.conventions,
    expected: Object.freeze({
      degrees: input.expectedLongitudeDegrees,
      toleranceDegrees: input.toleranceDegrees
    })
  });
}

export interface PlanetaryMotionFixtureInput {
  readonly id: string;
  readonly entryPoint: 'generatePlanetaryPositions';
  readonly description: string;
  readonly birth: BirthDetails;
  readonly planet: Planet;
  readonly scenario: PlanetaryMotionReference['scenario'];
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: BirthDetails['ayanamsa'];
  };
  /** Independently produced expected speed in degrees/day. */
  readonly expectedSpeedDegreesPerDay: number;
  readonly expectedRetrograde: boolean;
  readonly expectedStationary: boolean;
  readonly speedToleranceDegreesPerDay: number;
}

export function buildPlanetaryMotionFixture(
  input: PlanetaryMotionFixtureInput
): PlanetaryMotionReference {
  return Object.freeze({
    id: input.id,
    kind: 'PLANETARY_MOTION' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({ birth: input.birth, planet: input.planet }),
    scenario: input.scenario,
    provenance: input.provenance,
    conventions: input.conventions,
    expected: Object.freeze({
      speedDegreesPerDay: input.expectedSpeedDegreesPerDay,
      speedToleranceDegreesPerDay: input.speedToleranceDegreesPerDay,
      retrograde: input.expectedRetrograde,
      stationary: input.expectedStationary
    })
  });
}

export interface RahuKetuOppositionFixtureInput {
  readonly id: string;
  readonly entryPoint: 'generatePlanetaryPositions';
  readonly description: string;
  readonly birth: BirthDetails;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: BirthDetails['ayanamsa'];
  };
  /** Tolerance for the 180-degree separation check, in degrees. */
  readonly toleranceDegrees: number;
}

export function buildRahuKetuOppositionFixture(
  input: RahuKetuOppositionFixtureInput
): RahuKetuOppositionReference {
  return Object.freeze({
    id: input.id,
    kind: 'RAHU_KETU_OPPOSITION' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({ birth: input.birth }),
    provenance: input.provenance,
    conventions: input.conventions,
    expected: Object.freeze({
      degrees: 180 as const,
      toleranceDegrees: input.toleranceDegrees
    })
  });
}

/**
 * Verifies that provenance genuinely asserts independent production.
 * Builders never set this flag themselves; they only accept it when the
 * caller's provenance already carries it plus a populated capture record.
 *
 * @throws {Error} when the flag is not `true` or the capture record is
 *   missing/empty.
 */
function assertIndependentProvenance(
  provenance: FixtureProvenance,
  boundaryId: string
): asserts provenance is FixtureProvenance & {
  readonly expectedValuesProducedIndependently: true;
} {
  if (provenance.expectedValuesProducedIndependently !== true) {
    throw new Error(
      `provenance for ${boundaryId}: expectedValuesProducedIndependently ` +
      `must be explicitly true; it is never manufactured by builders`
    );
  }
  const capture = provenance.capture;
  if (!capture
    || typeof capture.captureId !== 'string' || capture.captureId.trim().length === 0
    || typeof capture.sourceArtifactSha256 !== 'string' || capture.sourceArtifactSha256.trim().length === 0
    || typeof capture.rawCapturedOutput !== 'string' || capture.rawCapturedOutput.length === 0) {
    throw new Error(
      `provenance for ${boundaryId}: capture record must populate ` +
      `captureId, sourceArtifactSha256, and rawCapturedOutput`
    );
  }
}

export interface SignBoundaryFixtureInput {
  readonly spec: BoundaryTripletSpec;
  readonly position: BoundaryPosition;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  /** Independently produced expected sign at this input longitude. */
  readonly expectedSign: Sign;
}

export function buildSignBoundaryFixture(
  input: SignBoundaryFixtureInput
): SignBoundaryReference {
  if (input.spec.boundaryKind !== 'SIGN') {
    throw new TypeError(
      `buildSignBoundaryFixture: spec.boundaryKind for ${input.spec.boundaryId} ` +
      `must be 'SIGN'; got '${input.spec.boundaryKind}'`
    );
  }
  assertIndependentProvenance(input.provenance, input.spec.boundaryId);
  const longitudes = boundaryTripletLongitudes(input.spec);
  return Object.freeze({
    id: `${input.spec.boundaryId}:${input.position}`,
    kind: 'SIGN_BOUNDARY' satisfies CalculationReferenceKind,
    entryPoint: 'calculateSign',
    description: `Sign boundary ${input.spec.boundaryId} at ${input.position}`,
    input: Object.freeze({ longitude: longitudes[input.position] }),
    provenance: input.provenance,
    conventions: input.conventions,
    boundaryDefinition: input.spec.definition,
    boundaryLongitude: input.spec.boundaryLongitude,
    boundaryId: input.spec.boundaryId,
    boundaryPosition: input.position,
    expectedSign: input.expectedSign
  });
}

export interface NakshatraBoundaryFixtureInput {
  readonly spec: BoundaryTripletSpec;
  readonly boundaryKind: 'NAKSHATRA' | 'PADA';
  readonly position: BoundaryPosition;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  /** Independently produced expected values at this input longitude. */
  readonly expectedNakshatra: Nakshatra;
  readonly expectedPada: Pada;
}

export function buildNakshatraBoundaryFixture(
  input: NakshatraBoundaryFixtureInput
): NakshatraBoundaryReference {
  if (input.spec.boundaryKind !== input.boundaryKind
    || (input.boundaryKind !== 'NAKSHATRA' && input.boundaryKind !== 'PADA')) {
    throw new TypeError(
      `buildNakshatraBoundaryFixture: boundaryKind for ${input.spec.boundaryId} ` +
      `must be 'NAKSHATRA' or 'PADA' and match spec.boundaryKind; ` +
      `spec='${input.spec.boundaryKind}', input='${input.boundaryKind}'`
    );
  }
  assertIndependentProvenance(input.provenance, input.spec.boundaryId);
  const longitudes = boundaryTripletLongitudes(input.spec);
  return Object.freeze({
    id: `${input.spec.boundaryId}:${input.position}`,
    kind: 'NAKSHATRA_BOUNDARY' satisfies CalculationReferenceKind,
    entryPoint: 'calculateNakshatra',
    description: `${input.boundaryKind} boundary ${input.spec.boundaryId} at ${input.position}`,
    input: Object.freeze({ longitude: longitudes[input.position] }),
    provenance: input.provenance,
    conventions: input.conventions,
    boundaryDefinition: input.spec.definition,
    boundaryKind: input.boundaryKind,
    boundaryLongitude: input.spec.boundaryLongitude,
    boundaryId: input.spec.boundaryId,
    boundaryPosition: input.position,
    expectedNakshatra: input.expectedNakshatra,
    expectedPada: input.expectedPada
  });
}

export interface PadaBoundaryFixtureInput {
  readonly spec: BoundaryTripletSpec;
  readonly position: BoundaryPosition;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  readonly expectedNakshatra: Nakshatra;
  readonly expectedPada: Pada;
}

export function buildPadaBoundaryFixture(
  input: PadaBoundaryFixtureInput
): PadaBoundaryReference {
  if (input.spec.boundaryKind !== 'PADA') {
    throw new TypeError(
      `buildPadaBoundaryFixture: spec.boundaryKind for ${input.spec.boundaryId} must be 'PADA'`
    );
  }
  assertIndependentProvenance(input.provenance, input.spec.boundaryId);
  const longitudes = boundaryTripletLongitudes(input.spec);
  return Object.freeze({
    id: `${input.spec.boundaryId}:${input.position}`,
    kind: 'PADA_BOUNDARY' satisfies CalculationReferenceKind,
    entryPoint: 'calculateNakshatra',
    description: `Pada boundary ${input.spec.boundaryId} at ${input.position}`,
    input: Object.freeze({ longitude: longitudes[input.position] }),
    provenance: input.provenance,
    conventions: input.conventions,
    boundaryDefinition: input.spec.definition,
    boundaryKind: 'PADA',
    boundaryLongitude: input.spec.boundaryLongitude,
    boundaryId: input.spec.boundaryId,
    boundaryPosition: input.position,
    expectedNakshatra: input.expectedNakshatra,
    expectedPada: input.expectedPada
  });
}

export interface HousePositionFixtureInput {
  readonly id: string;
  readonly entryPoint: 'calculateWholeSignHouse';
  readonly description: string;
  readonly referenceSign: Sign;
  readonly targetSign: Sign;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  /** Independently produced expected house number (1-12). */
  readonly expectedHouse: number;
}

export function buildHousePositionFixture(
  input: HousePositionFixtureInput
): HousePositionReference {
  if (!Number.isInteger(input.expectedHouse)
    || input.expectedHouse < 1
    || input.expectedHouse > 12) {
    throw new RangeError(
      `buildHousePositionFixture: expectedHouse for ${input.id} must be an integer in [1, 12]`
    );
  }
  return Object.freeze({
    id: input.id,
    kind: 'HOUSE_POSITION' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({
      referenceSign: input.referenceSign,
      targetSign: input.targetSign
    }),
    provenance: input.provenance,
    conventions: input.conventions,
    expectedHouse: input.expectedHouse,
    houseSystem: 'WHOLE_SIGN'
  });
}

export interface VargaLongitudeFixtureInput {
  readonly id: string;
  readonly entryPoint: 'getDivisionalLongitude';
  readonly description: string;
  readonly longitude: number;
  readonly chartType: ChartType;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  /** Independently produced expected divisional longitude in degrees. */
  readonly expectedLongitudeDegrees: number;
  readonly toleranceDegrees: number;
}

export function buildVargaLongitudeFixture(
  input: VargaLongitudeFixtureInput
): VargaLongitudeReference {
  if (!Number.isFinite(input.expectedLongitudeDegrees)) {
    throw new RangeError(
      `buildVargaLongitudeFixture: expectedLongitudeDegrees for ${input.id} must be finite`
    );
  }
  if (!Number.isFinite(input.toleranceDegrees) || input.toleranceDegrees <= 0) {
    throw new RangeError(
      `buildVargaLongitudeFixture: toleranceDegrees for ${input.id} must be > 0`
    );
  }
  return Object.freeze({
    id: input.id,
    kind: 'VARGA_LONGITUDE' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({
      longitude: input.longitude,
      chartType: input.chartType
    }),
    provenance: input.provenance,
    conventions: input.conventions,
    expected: Object.freeze({
      degrees: input.expectedLongitudeDegrees,
      toleranceDegrees: input.toleranceDegrees
    })
  });
}

export interface D2HoraSignFixtureInput {
  readonly id: string;
  readonly entryPoint: 'getVargaSign';
  readonly description: string;
  readonly longitude: number;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'>;
  readonly expectedSign: Sign;
  readonly boundaryKind?: 'D2_HALF' | 'SIGN_INGRESS';
  readonly boundaryLongitude?: number;
  readonly boundaryPosition?: BoundaryPosition;
}

export function buildD2HoraSignFixture(
  input: D2HoraSignFixtureInput
): D2HoraSignReference {
  if (input.expectedSign !== Sign.LEO && input.expectedSign !== Sign.CANCER) {
    throw new RangeError(`buildD2HoraSignFixture: expectedSign for ${input.id} must be LEO or CANCER`);
  }
  if (input.boundaryLongitude !== undefined) {
    if (!Number.isFinite(input.boundaryLongitude)
      || input.boundaryLongitude < 0
      || input.boundaryLongitude >= 360) {
      throw new RangeError(`buildD2HoraSignFixture: boundaryLongitude for ${input.id} must normalize within [0,360)`);
    }
  }
  if ((input.boundaryPosition === undefined) !== (input.boundaryLongitude === undefined)) {
    throw new RangeError(`buildD2HoraSignFixture: boundaryPosition and boundaryLongitude must be provided together`);
  }
  if (input.boundaryLongitude !== undefined && input.boundaryKind !== undefined) {
    if (input.boundaryKind === 'D2_HALF'
      && ![...Array(12)].some((_, signIndex) =>
        input.boundaryLongitude === signIndex * 30 + 15)) {
      throw new RangeError(`buildD2HoraSignFixture: D2_HALF boundary for ${input.id} must be sign*30+15`);
    }
    if (input.boundaryKind === 'SIGN_INGRESS'
      && ![...Array(12)].some((_, signIndex) =>
        input.boundaryLongitude === signIndex * 30)) {
      throw new RangeError(`buildD2HoraSignFixture: SIGN_INGRESS boundary for ${input.id} must be sign*30`);
    }
  }
  if (!Number.isFinite(input.longitude) || input.longitude < 0 || input.longitude >= 360) {
    throw new RangeError(`buildD2HoraSignFixture: longitude for ${input.id} must be within [0, 360)`);
  }
  if (input.provenance.expectedValuesProducedIndependently !== true) {
    throw new Error(`buildD2HoraSignFixture: provenance for ${input.id} must be independently produced`);
  }
  assertIndependentProvenance(input.provenance, input.id);
  return Object.freeze({
    id: input.id,
    kind: 'D2_HORA_SIGN' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({ longitude: input.longitude }),
    provenance: input.provenance,
    conventions: input.conventions,
    boundaryKind: input.boundaryKind,
    boundaryLongitude: input.boundaryLongitude,
    boundaryPosition: input.boundaryPosition,
    expectedSign: input.expectedSign
  });
}

export interface VimshottariDashaFixtureInput {
  readonly id: string;
  readonly entryPoint: 'calculateVimshottari';
  readonly description: string;
  readonly birthDateTime: string;
  /** Birth inputs used for end-to-end dasha measurement from engine Moon output. */
  readonly birth?: BirthDetails;
  /** Moon sidereal longitude locked from an independent capture. */
  readonly moonSiderealLongitude: number;
  readonly until?: string;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: BirthDetails['ayanamsa'];
    readonly yearLengthDays: number;
  };
  /** Independently produced expected Dasha anchor values. */
  readonly expected: {
    readonly nakshatra: string;
    readonly nakshatraLord: Planet;
    readonly nakshatraProgress: number;
    readonly remainingFraction: number;
    readonly firstMahadashaLord: Planet;
    readonly firstMahadashaStart: string;
    readonly firstMahadashaEnd: string;
  };
  readonly tolerance: {
    readonly fraction: number;
    readonly boundaryMilliseconds: number;
  };
}

export function buildVimshottariDashaFixture(
  input: VimshottariDashaFixtureInput
): VimshottariDashaReference {
  if (!Number.isFinite(input.moonSiderealLongitude)
    || input.moonSiderealLongitude < 0
    || input.moonSiderealLongitude >= 360) {
    throw new RangeError(
      `buildVimshottariDashaFixture: moonSiderealLongitude for ${input.id} ` +
      `must be finite and within [0, 360); got ${input.moonSiderealLongitude}`
    );
  }
  if (!Number.isFinite(input.tolerance.fraction) || input.tolerance.fraction < 0
    || !Number.isFinite(input.tolerance.boundaryMilliseconds)
    || input.tolerance.boundaryMilliseconds < 0) {
    throw new RangeError(
      `buildVimshottariDashaFixture: tolerances for ${input.id} must be non-negative`
    );
  }
  return Object.freeze({
    id: input.id,
    kind: 'VIMSHOTTARI_DASHA' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({
      birthDateTime: input.birthDateTime,
      moonSiderealLongitude: input.moonSiderealLongitude,
      ...(input.birth ? { birth: input.birth } : {}),
      ...(input.until !== undefined ? { until: input.until } : {})
    }),
    provenance: input.provenance,
    conventions: input.conventions,
    expected: input.expected,
    tolerance: input.tolerance
  });
}

export interface VimshottariTimelineFixtureInput {
  readonly id: string;
  readonly entryPoint: 'calculateVimshottari';
  readonly description: string;
  readonly birthDateTime: string;
  readonly moonSiderealLongitude: number;
  readonly until: string;
  readonly provenance: FixtureProvenance;
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: BirthDetails['ayanamsa'];
    readonly yearLengthDays: 365.25;
  };
  readonly expected: VimshottariTimelineReference['expected'];
  readonly tolerance: {
    readonly fraction: number;
    readonly boundaryMilliseconds: number;
  };
}

export function buildVimshottariTimelineFixture(
  input: VimshottariTimelineFixtureInput
): VimshottariTimelineReference {
  if (!Number.isFinite(input.moonSiderealLongitude)
    || input.moonSiderealLongitude < 0
    || input.moonSiderealLongitude >= 360) {
    throw new RangeError(`buildVimshottariTimelineFixture: invalid Moon longitude`);
  }
  if (input.conventions.yearLengthDays !== 365.25) {
    throw new RangeError(`buildVimshottariTimelineFixture: yearLengthDays must be 365.25`);
  }
  if (!Number.isFinite(input.tolerance.fraction)
    || input.tolerance.fraction < 0
    || !Number.isFinite(input.tolerance.boundaryMilliseconds)
    || input.tolerance.boundaryMilliseconds < 0) {
    throw new RangeError(`buildVimshottariTimelineFixture: tolerance fields must be finite and non-negative`);
  }
  if (!input.expected.periods || input.expected.periods.length === 0) {
    throw new RangeError(`buildVimshottariTimelineFixture: timeline periods are required`);
  }
  const validLords = new Set(Object.values(Planet));
  const ids = new Set<string>();
  const byId = new Map(input.expected.periods.map(period => [period.id, period]));
  for (const period of input.expected.periods) {
    if (!period.id || ids.has(period.id)) {
      throw new RangeError(`buildVimshottariTimelineFixture: period IDs must be non-empty and unique`);
    }
    ids.add(period.id);
    if (!validLords.has(period.lord)) {
      throw new RangeError(`buildVimshottariTimelineFixture: invalid period lord ${period.lord}`);
    }
    if (!Number.isFinite(Date.parse(period.start)) || !Number.isFinite(Date.parse(period.end))
      || Date.parse(period.end) < Date.parse(period.start)) {
      throw new RangeError(`buildVimshottariTimelineFixture: invalid ISO period dates for ${period.id}`);
    }
    if (period.parentId !== null && !byId.has(period.parentId)) {
      throw new RangeError(`buildVimshottariTimelineFixture: missing parent ${period.parentId} for ${period.id}`);
    }
  }
  for (const period of input.expected.periods) {
    if (period.parentId === null) continue;
    const parent = byId.get(period.parentId);
    if (!parent
      || Date.parse(period.start) < Date.parse(parent.start)
      || Date.parse(period.end) > Date.parse(parent.end)) {
      throw new RangeError(`buildVimshottariTimelineFixture: child ${period.id} is not contained by parent`);
    }
  }
  for (const parent of input.expected.periods) {
    if (parent.parentId === null) continue;
    const siblings = input.expected.periods.filter(period =>
      period.parentId === parent.parentId
    );
    siblings.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
    for (let index = 1; index < siblings.length; index++) {
      if (Date.parse(siblings[index].start) < Date.parse(siblings[index - 1].end)) {
        throw new RangeError(`buildVimshottariTimelineFixture: overlapping siblings under ${parent.parentId}`);
      }
    }
  }
  assertIndependentProvenance(input.provenance, input.id);
  return Object.freeze({
    id: input.id,
    kind: 'VIMSHOTTARI_TIMELINE' satisfies CalculationReferenceKind,
    entryPoint: input.entryPoint,
    description: input.description,
    input: Object.freeze({
      birthDateTime: input.birthDateTime,
      moonSiderealLongitude: input.moonSiderealLongitude,
      until: input.until
    }),
    provenance: input.provenance,
    conventions: input.conventions,
    expected: input.expected,
    tolerance: input.tolerance
  });
}

/** Union of every fixture kind this schema can assemble. */
export type SchemaBackedCalculationReferenceFixture = CalculationReferenceFixture;
