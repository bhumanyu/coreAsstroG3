import { describe, expect, it } from 'vitest';
import {
  CALCULATION_COVERAGE_POLICY,
  calculateMissingCalculationCoverage,
  inspectBoundaryCoverage
} from '../engine/validation/calculationReferenceFixtures';
import type { CalculationCoveragePolicy } from '../engine/validation/calculationReferenceTypes';
import type { CalculationReferenceFixture } from '../engine/validation/calculationReferenceTypes';

const boundaryPolicy: CalculationCoveragePolicy = {
  ...CALCULATION_COVERAGE_POLICY,
  requiredKinds: [],
  requiredPlanets: [],
  requiredMotionScenarios: [],
  requiredBoundaryKinds: ['NAKSHATRA'],
  requiredBoundaryPositions: ['EPSILON_BEFORE', 'EXACT', 'EPSILON_AFTER'],
  requiredVargaTypes: [],
  requiredHouseSystems: [],
  d1Representation: 'PLANETARY_LONGITUDE'
};

function nakshatraWrapTriplet(exactPada = 1) {
  const definition = {
    name: 'NAKSHATRA-0',
    longitude: 0,
    convention: { coordinateFrame: 'SIDEREAL', ayanamsa: 'LAHIRI' }
  } as const;
  const provenance = {
    sourceType: 'INDEPENDENT_CALCULATION',
    sourceName: 'Grid semantics evaluator',
    citation: 'Independent grid table',
    sourceVersion: '1',
    methodology: 'Half-open grid evaluation',
    coordinateConvention: 'SIDEREAL',
    timeStandard: 'not applicable',
    ayanamsa: 'LAHIRI',
    nodeConvention: 'MEAN',
    tolerance: '0.00001 degrees',
    toleranceRationale: 'Boundary policy',
    independenceStatement: 'Not derived from engine output.',
    independentlyProduced: true,
    independentlyCaptured: true,
    captureMethod: 'Independent grid evaluator',
    captureDate: '2026-01-01',
    reviewer: 'Boundary Reviewer',
    contentHash: 'd'.repeat(64),
    toleranceUnit: 'degrees',
    retrievedAt: '2026-01-01',
    expectedValuesProducedIndependently: true
  } as const;
  const common = {
    kind: 'NAKSHATRA_BOUNDARY',
    boundaryKind: 'NAKSHATRA',
    boundaryId: 'NAKSHATRA-0',
    boundaryLongitude: 0,
    boundaryDefinition: definition,
    conventions: definition.convention,
    provenance
  };
  return [
    {
      ...common,
      boundaryPosition: 'EPSILON_BEFORE',
      expectedNakshatra: 'REVATI',
      expectedPada: 4,
      input: { longitude: 359.99999 }
    },
    {
      ...common,
      boundaryPosition: 'EXACT',
      expectedNakshatra: 'ASHWINI',
      expectedPada: exactPada,
      input: { longitude: 0 }
    },
    {
      ...common,
      boundaryPosition: 'EPSILON_AFTER',
      expectedNakshatra: 'ASHWINI',
      expectedPada: 1,
      input: { longitude: 0.00001 }
    }
  ];
}

describe('runner calculation coverage uses production fixture validation', () => {
  it('accepts a zero-degree wraparound triplet through the runner coverage path', () => {
    expect(calculateMissingCalculationCoverage(
      nakshatraWrapTriplet() as unknown as CalculationReferenceFixture[],
      boundaryPolicy
    )).toEqual([]);
  });

  it('rejects a wrong nakshatra-boundary pada through the runner coverage path', () => {
    expect(calculateMissingCalculationCoverage(
      nakshatraWrapTriplet(2) as unknown as CalculationReferenceFixture[],
      boundaryPolicy
    )).toContain(
      'BOUNDARY_DIRECTION:NAKSHATRA:NAKSHATRA-0:nakshatra values must transition in increasing-longitude order'
    );
  });

  it('reports enum drift as a coverage issue instead of throwing during import', () => {
    const issues = inspectBoundaryCoverage([], boundaryPolicy, {
      sign: { ARIES: 'ARIES' }
    });
    expect(issues).toContain(
      'ENUM_DRIFT:ZODIAC_SIGNS_ORDER must match the Sign enum set.'
    );
  });

  it('requires affirmative independent capture provenance', () => {
    const base = nakshatraWrapTriplet()[1] as unknown as CalculationReferenceFixture;
    const completeProvenance = {
      sourceType: 'EXTERNAL_EPHEMERIS',
      citation: 'Swiss Ephemeris capture',
      toleranceRationale: 'Published precision',
      expectedValuesProducedIndependently: true,
      sourceName: 'Swiss Ephemeris',
      sourceVersion: '2.10.03',
      methodology: 'Offline ephemeris capture',
      coordinateConvention: 'sidereal Lahiri',
      timeStandard: 'UTC',
      ayanamsa: 'LAHIRI',
      nodeConvention: 'MEAN',
      tolerance: '0.01 degrees',
      independenceStatement: 'Not derived from engine output.',
      retrievedAt: '2026-01-01',
      captureMethod: 'swe_calc',
      captureDate: '2026-01-01',
      toleranceUnit: 'degrees',
      reviewer: 'Phase 0 Reviewer',
      contentHash: 'c'.repeat(64),
      independentlyProduced: true,
      independentlyCaptured: true
    };
    const fullPolicy = {
      ...boundaryPolicy,
      requiredKinds: ['NAKSHATRA_BOUNDARY'],
      requiredHouseSystems: []
    };
    const accept = { ...base, provenance: completeProvenance } as CalculationReferenceFixture;
    expect(calculateMissingCalculationCoverage([accept], fullPolicy)
      .some(issue => issue.startsWith('PROVENANCE_') || issue.startsWith('EXPECTED_OUTPUT')))
      .toBe(false);
    expect(calculateMissingCalculationCoverage([{
      ...accept,
      provenance: { ...completeProvenance, independentlyCaptured: false }
    } as unknown as CalculationReferenceFixture], fullPolicy).some(issue => issue.startsWith('PROVENANCE_INDEPENDENCE'))).toBe(true);
    expect(calculateMissingCalculationCoverage([{
      ...accept,
      provenance: { ...completeProvenance, independentlyCaptured: undefined }
    } as unknown as CalculationReferenceFixture], fullPolicy).some(issue => issue.startsWith('PROVENANCE_INDEPENDENCE'))).toBe(true);
  });

  it('rejects missing house coverage and missing or invalid output integrity', () => {
    const housePolicy = {
      ...CALCULATION_COVERAGE_POLICY,
      requiredKinds: [],
      requiredPlanets: [],
      requiredMotionScenarios: [],
      requiredBoundaryKinds: [],
      requiredBoundaryPositions: [],
      requiredVargaTypes: [],
      requiredHouseSystems: ['WHOLE_SIGN']
    };
    expect(calculateMissingCalculationCoverage([], housePolicy))
      .toContain('HOUSE_POSITION:WHOLE_SIGN');

    const base = nakshatraWrapTriplet()[1] as unknown as Record<string, unknown>;
    const withoutExpected = { ...base };
    delete withoutExpected.expectedNakshatra;
    delete withoutExpected.expectedPada;
    expect(calculateMissingCalculationCoverage(
      [withoutExpected as unknown as CalculationReferenceFixture],
      boundaryPolicy
    ).some(issue => issue.startsWith('EXPECTED_OUTPUT'))).toBe(true);
  });

  it('returns integrity issues for missing, null, and non-object provenance', () => {
    const base = nakshatraWrapTriplet()[1] as unknown as Record<string, unknown>;
    for (const provenance of [undefined, null, 'invalid']) {
      const fixture = { ...base, provenance } as unknown as CalculationReferenceFixture;
      const issues = calculateMissingCalculationCoverage([fixture], boundaryPolicy);
      expect(issues.some(issue => issue.startsWith('PROVENANCE_'))).toBe(true);
    }
  });

  it('handles missing fixture IDs without throwing', () => {
    const fixture = {
      kind: 'NAKSHATRA_BOUNDARY',
      boundaryKind: 'NAKSHATRA',
      provenance: null
    } as unknown as CalculationReferenceFixture;
    expect(() => calculateMissingCalculationCoverage([fixture], boundaryPolicy)).not.toThrow();
    expect(calculateMissingCalculationCoverage([fixture], boundaryPolicy)
      .some(issue => issue.includes('UNKNOWN_FIXTURE_ID') && issue.startsWith('PROVENANCE_')))
      .toBe(true);
  });
});
