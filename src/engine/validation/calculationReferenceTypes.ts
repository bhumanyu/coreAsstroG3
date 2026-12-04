import type {
  AyanamsaType,
  BirthDetails,
  ChartType,
  Nakshatra,
  Pada,
  Planet,
  Sign
} from '../../types.ts';

/**
 * Calculation-level references identify independent sources. Human approval
 * is tracked separately from generated fixture provenance.
 * Engine snapshots and values copied from the implementation are not references.
 */
export type CalculationReferenceKind =
  | 'PLANETARY_LONGITUDE'
  | 'PLANETARY_MOTION'
  | 'RAHU_KETU_OPPOSITION'
  | 'SIGN_BOUNDARY'
  | 'NAKSHATRA_BOUNDARY'
  | 'PADA_BOUNDARY'
  | 'HOUSE_POSITION'
  | 'VARGA_LONGITUDE'
  | 'D2_HORA_SIGN'
  | 'VIMSHOTTARI_DASHA'
  | 'VIMSHOTTARI_TIMELINE';

export interface ReferenceSource {
  readonly sourceType: 'EXTERNAL_EPHEMERIS' | 'PUBLISHED_REFERENCE' | 'INDEPENDENT_CALCULATION';
  readonly sourceName: string;
  readonly citation: string;
  readonly sourceVersion: string;
  readonly methodology: string;
  readonly coordinateConvention: string;
  readonly timeStandard: string;
  readonly ayanamsa: string;
  readonly nodeConvention: string;
  readonly tolerance: string;
  readonly toleranceRationale: string;
  readonly independenceStatement: string;
  readonly independentlyProduced: true;
  readonly retrievedAt: string;
  readonly approvedBy?: string;
  readonly approvedAt?: string;
  readonly independentlyCaptured?: boolean;
  readonly captureMethod?: string;
  readonly captureDate?: string;
  readonly reviewer?: string;
  readonly contentHash?: string;
  readonly toleranceUnit?: string;
}

export type CalculationReferenceProvenance = ReferenceSource;

export interface CalculationCoveragePolicy {
  readonly requiredKinds: readonly string[];
  readonly requiredPlanets: readonly string[];
  readonly requiredMotionScenarios: readonly string[];
  readonly requiredBoundaryKinds: readonly BoundaryKind[];
  readonly requiredBoundaryPositions: readonly BoundaryPosition[];
  readonly requiredVargaTypes: readonly string[];
  readonly requiredHouseSystems: readonly string[];
  readonly d1Representation: 'PLANETARY_LONGITUDE';
  readonly boundaryEpsilonDegrees: {
    readonly min: number;
    readonly max: number;
  };
}

export interface CalculationConventions<
  Frame extends 'TROPICAL' | 'SIDEREAL' = 'TROPICAL' | 'SIDEREAL'
> {
  readonly coordinateFrame: Frame;
  readonly ayanamsa: AyanamsaType | null;
  readonly timeStandard: string;
  readonly yearLengthDays?: number;
}

export interface AngularExpectation {
  readonly degrees: number;
  readonly toleranceDegrees: number;
}

export interface CalculationReferenceBase<
  Kind extends CalculationReferenceKind,
  EntryPoint extends string,
  Input
> {
  readonly id: string;
  readonly kind: Kind;
  readonly entryPoint: EntryPoint;
  readonly description: string;
  readonly input: Input;
  readonly provenance: ReferenceSource;
  readonly conventions: CalculationConventions;
}

export interface SiderealPositionReferenceBase<
  Kind extends 'PLANETARY_LONGITUDE' | 'PLANETARY_MOTION',
  EntryPoint extends 'generatePlanetaryPositions',
  Expected
> extends CalculationReferenceBase<
    Kind,
    EntryPoint,
    { readonly birth: BirthDetails; readonly planet: Planet }
  > {
  readonly conventions: CalculationConventions<'SIDEREAL'> & { readonly ayanamsa: AyanamsaType };
  readonly expected: Expected;
}

export interface PlanetaryLongitudeReference extends SiderealPositionReferenceBase<
  'PLANETARY_LONGITUDE',
  'generatePlanetaryPositions',
  AngularExpectation
> {}

export interface PlanetaryMotionReference extends SiderealPositionReferenceBase<
  'PLANETARY_MOTION',
  'generatePlanetaryPositions',
  {
    readonly speedDegreesPerDay: number;
    readonly speedToleranceDegreesPerDay: number;
    readonly retrograde: boolean;
    readonly stationary: boolean;
  }
> {
  readonly scenario: 'PROGRADE' | 'RETROGRADE' | 'NEAR_STATIONARY';
}

export interface RahuKetuOppositionReference extends CalculationReferenceBase<
  'RAHU_KETU_OPPOSITION',
  'generatePlanetaryPositions',
  { readonly birth: BirthDetails }
> {
  readonly conventions: CalculationConventions<'SIDEREAL'> & { readonly ayanamsa: AyanamsaType };
  readonly expected: {
    readonly degrees: 180;
    readonly toleranceDegrees: number;
  } & AngularExpectation;
}

export type BoundaryPosition = 'EPSILON_BEFORE' | 'EXACT' | 'EPSILON_AFTER';
export type BoundaryKind = 'SIGN' | 'NAKSHATRA' | 'PADA';
export interface BoundaryDefinition {
  readonly name: string;
  readonly longitude: number;
  readonly convention: {
    readonly coordinateFrame: 'SIDEREAL' | 'TROPICAL';
    readonly ayanamsa: AyanamsaType | null;
  };
}

export const REQUIRED_CALCULATION_COVERAGE = Object.freeze({
  requiredKinds: [
    'PLANETARY_LONGITUDE',
    'PLANETARY_MOTION',
    'RAHU_KETU_OPPOSITION',
    'SIGN_BOUNDARY',
    'NAKSHATRA_BOUNDARY',
    'PADA_BOUNDARY',
    'HOUSE_POSITION',
    'VARGA_LONGITUDE',
    'D2_HORA_SIGN',
    'VIMSHOTTARI_DASHA',
    'VIMSHOTTARI_TIMELINE'
  ],
  requiredPlanets: ['SUN', 'MOON', 'MARS', 'MERCURY', 'JUPITER', 'VENUS', 'SATURN', 'RAHU', 'KETU'],
  requiredMotionScenarios: ['PROGRADE', 'RETROGRADE', 'NEAR_STATIONARY'],
  requiredBoundaryKinds: ['SIGN', 'NAKSHATRA', 'PADA'],
  requiredBoundaryPositions: ['EPSILON_BEFORE', 'EXACT', 'EPSILON_AFTER'],
  requiredVargaTypes: ['D9', 'D10'],
  requiredHouseSystems: ['WHOLE_SIGN'],
  d1Representation: 'PLANETARY_LONGITUDE',
  boundaryEpsilonDegrees: { min: 0.000001, max: 0.0001 }
} as const satisfies CalculationCoveragePolicy);
export interface SignBoundaryReference extends CalculationReferenceBase<
  'SIGN_BOUNDARY',
  'calculateSign',
  { readonly longitude: number }
> {
  readonly provenance: ReferenceSource & { readonly expectedValuesProducedIndependently: true };
  readonly boundaryDefinition: BoundaryDefinition;
  /** Independent reference value; never derive this from an engine calculation. */
  readonly boundaryLongitude: number;
  readonly boundaryId: string;
  readonly boundaryPosition: BoundaryPosition;
  /** Expected category is independently sourced; do not generate it with calculateSign. */
  readonly expectedSign: Sign;
}

export interface NakshatraBoundaryReference extends CalculationReferenceBase<
  'NAKSHATRA_BOUNDARY',
  'calculateNakshatra',
  { readonly longitude: number }
> {
  readonly provenance: ReferenceSource & { readonly expectedValuesProducedIndependently: true };
  readonly boundaryDefinition: BoundaryDefinition;
  /** Boundary identity and expected fields must come from the fixture source, not engine output. */
  readonly boundaryKind: 'NAKSHATRA' | 'PADA';
  readonly boundaryLongitude: number;
  readonly boundaryId: string;
  readonly boundaryPosition: BoundaryPosition;
  /** Expected values are independently sourced; do not generate them with engine functions. */
  readonly expectedNakshatra: Nakshatra;
  readonly expectedPada: Pada;
}

export interface PadaBoundaryReference extends CalculationReferenceBase<
  'PADA_BOUNDARY',
  'calculateNakshatra',
  { readonly longitude: number }
> {
  readonly provenance: ReferenceSource & { readonly expectedValuesProducedIndependently: true };
  readonly boundaryDefinition: BoundaryDefinition;
  readonly boundaryKind: 'PADA';
  readonly boundaryLongitude: number;
  readonly boundaryId: string;
  readonly boundaryPosition: BoundaryPosition;
  readonly expectedNakshatra: Nakshatra;
  readonly expectedPada: Pada;
}

export interface HousePositionReference extends CalculationReferenceBase<
  'HOUSE_POSITION',
  'calculateWholeSignHouse',
  { readonly referenceSign: Sign; readonly targetSign: Sign }
> {
  readonly expectedHouse: number;
  readonly houseSystem: 'WHOLE_SIGN';
}

export interface VargaLongitudeReference extends CalculationReferenceBase<
  'VARGA_LONGITUDE',
  'getDivisionalLongitude',
  { readonly longitude: number; readonly chartType: ChartType }
> {
  readonly expected: AngularExpectation;
}

export interface D2HoraSignReference extends CalculationReferenceBase<
  'D2_HORA_SIGN',
  'getVargaSign',
  { readonly longitude: number }
> {
  readonly provenance: ReferenceSource & { readonly expectedValuesProducedIndependently: true };
  readonly boundaryDefinition?: BoundaryDefinition;
  readonly boundaryKind?: 'D2_HALF' | 'SIGN_INGRESS';
  readonly boundaryLongitude?: number;
  readonly boundaryPosition?: BoundaryPosition;
  readonly expectedSign: Sign;
}

export interface VimshottariDashaReference extends CalculationReferenceBase<
  'VIMSHOTTARI_DASHA',
  'calculateVimshottari',
  {
    readonly birthDateTime: string;
    readonly moonSiderealLongitude: number;
    readonly birth?: BirthDetails;
    readonly until?: string;
  }
> {
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: AyanamsaType;
    readonly yearLengthDays: number;
  };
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

export interface VimshottariTimelinePeriod {
  readonly id: string;
  readonly lord: Planet;
  readonly start: string;
  readonly end: string;
  readonly ancestorPath: readonly string[];
  readonly parentId: string | null;
}

export interface VimshottariTimelineReference extends CalculationReferenceBase<
  'VIMSHOTTARI_TIMELINE',
  'calculateVimshottari',
  {
    readonly birthDateTime: string;
    readonly moonSiderealLongitude: number;
    readonly until: string;
  }
> {
  readonly conventions: CalculationConventions<'SIDEREAL'> & {
    readonly ayanamsa: AyanamsaType;
    readonly yearLengthDays: 365.25;
  };
  readonly expected: {
    readonly startLord: Planet;
    readonly periods: readonly VimshottariTimelinePeriod[];
  };
  readonly tolerance: {
    readonly fraction: number;
    readonly boundaryMilliseconds: number;
  };
}

export type CalculationReferenceFixture =
  | PlanetaryLongitudeReference
  | PlanetaryMotionReference
  | RahuKetuOppositionReference
  | SignBoundaryReference
  | NakshatraBoundaryReference
  | PadaBoundaryReference
  | HousePositionReference
  | VargaLongitudeReference
  | D2HoraSignReference
  | VimshottariDashaReference
  | VimshottariTimelineReference;

export type CalculationReferenceApprovalStatus =
  | 'APPROVED'
  | 'PENDING_REVIEW'
  | 'INVALID'
  | 'STALE'
  | 'MISSING';

export type CalculationReferenceGateStatus = 'BLOCKED' | 'PENDING_REVIEW' | 'READY';

export interface CalculationReferenceGate {
  readonly id: 'RG-09';
  /** Backward-compatible overall status; READY requires approval and complete coverage. */
  readonly status: CalculationReferenceGateStatus;
  readonly coverageStatus: 'READY' | 'BLOCKED';
  readonly approvalStatus: CalculationReferenceApprovalStatus;
  readonly overallStatus: CalculationReferenceGateStatus;
  readonly fixtureCount: number;
  readonly coverageComplete: boolean;
  readonly fixtureSetSha256: string;
  readonly reason: string;
}
