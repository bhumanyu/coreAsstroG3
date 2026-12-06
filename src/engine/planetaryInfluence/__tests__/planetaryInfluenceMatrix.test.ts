import { describe, expect, it } from 'vitest';
import {
  DignityStatus,
  Planet,
  PlanetStateCondition,
  Sign,
  type Horoscope,
  type PlanetFact,
  type NatalGrahaDrishtiComputationStatus
} from '../../../types';
import { calculateHoroscope } from '../../astroEngine';
import { calculateDignity } from '../../planetaryDignity';
import { calculateSign } from '../../chartMath';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import {
  resolvePlanetaryAspects,
  type PlanetaryAspectInfluence
} from '../aspectInfluence';
import { resolvePlanetaryRelationships } from '../planetaryRelationships';
import { buildPlanetaryInfluenceTrace } from '../planetaryInfluenceTrace';
import { analyzeHouseLordship } from '../../houseLordship/houseLordship';
import { analyzeFunctionalRoles } from '../../functionalNature/functionalRoles';

const PLANETS: readonly Planet[] = [
  Planet.SUN,
  Planet.MOON,
  Planet.MARS,
  Planet.MERCURY,
  Planet.JUPITER,
  Planet.VENUS,
  Planet.SATURN,
  Planet.RAHU,
  Planet.KETU
];

type SyntheticOptions = {
  readonly aspects?: readonly Record<string, unknown>[];
  readonly aspectStatus?: NatalGrahaDrishtiComputationStatus;
  readonly missingAspects?: boolean;
  readonly missingPlanet?: Planet;
  readonly missingCombustion?: Planet;
  readonly dignity?: Partial<Record<Planet, DignityStatus>>;
  readonly positions?: Partial<Record<Planet, { readonly longitude: number }>>;
  readonly coLocatedBaseLongitude?: number;
  readonly functionalNature?: Partial<Record<Planet, 'BENEFIC' | 'MALEFIC' | 'MIXED' | 'NEUTRAL'>>;
  readonly coLocated?: readonly Planet[];
  readonly yogaEvidence?: readonly {
    readonly relationship: 'CONJUNCTION' | 'MUTUAL_ASPECT' | 'EXCHANGE';
    readonly planets: readonly Planet[];
    readonly ruleId: string;
    readonly reason: string;
    readonly sourceOccurrenceId?: string;
    readonly occurrenceId?: string;
    readonly evidenceId?: string;
  }[];
  readonly includeShadbala?: boolean;
  readonly includeStructuralRoles?: boolean;
  readonly ownedHouses?: readonly number[];
  readonly motion?: { readonly retrograde: boolean; readonly stationary: boolean };
  readonly combustion?: PlanetStateCondition;
  readonly unassessedNaturalSource?: Planet;
};

function makePlanetFact(planet: Planet, house: number, longitude: number): PlanetFact {
  const sign = calculateSign(longitude);
  const signLongitude = ((longitude % 30) + 30) % 30;
  return {
    planet,
    position: {
      planet,
      longitude,
      eclipticLongitude: longitude,
      sign,
      house,
      signLongitude,
      motion: { speed: 1, retrograde: false, stationary: false }
    },
    dignity: {
      planet,
      sign,
      status: calculateDignity(planet, sign, signLongitude).status
    },
    state: {
      planet,
      condition: PlanetStateCondition.NORMAL,
      motion: { speed: 1, retrograde: false, stationary: false }
    },
    sign,
    house
  };
}

function makeHoroscope(options: SyntheticOptions = {}): Horoscope {
  const planetFacts = Object.fromEntries(
    PLANETS.map((planet, index) => {
      const isMissing = planet === options.missingPlanet;
      const house = options.coLocated
        ? options.coLocated.includes(planet) ? 1 : index + 2
        : index + 1;
      const coLocatedBase = options.coLocatedBaseLongitude ?? 0;
      const longitude = options.coLocated?.includes(planet)
        ? coLocatedBase + index * 2
        : index * 40;
      const fact = makePlanetFact(planet, house, longitude);
      const positionOverride = options.positions?.[planet];
      if (positionOverride) {
        const overrideLongitude = positionOverride.longitude;
        const overrideSign = calculateSign(overrideLongitude);
        fact.position = {
          ...fact.position,
          longitude: overrideLongitude,
          eclipticLongitude: overrideLongitude,
          sign: overrideSign,
          signLongitude: ((overrideLongitude % 30) + 30) % 30
        };
        fact.sign = overrideSign;
        fact.dignity = { ...fact.dignity, sign: overrideSign };
      }
      if (options.missingCombustion === planet) {
        fact.state = {
          ...fact.state,
          condition: undefined as unknown as PlanetStateCondition
        };
      }
      if (options.combustion && planet === Planet.MERCURY) {
        fact.state = { ...fact.state, condition: options.combustion };
      }
      if (options.motion && planet === Planet.MERCURY) {
        fact.state = {
          ...fact.state,
          motion: {
            speed: options.motion.stationary ? 0 : options.motion.retrograde ? -1 : 1,
            retrograde: options.motion.retrograde,
            stationary: options.motion.stationary
          }
        };
      }
      if (options.unassessedNaturalSource === planet) {
        fact.position = { ...fact.position, eclipticLongitude: undefined };
      }
      if (options.dignity?.[planet]) {
        fact.dignity = { ...fact.dignity, status: options.dignity[planet]! };
      }
      return [planet, isMissing ? undefined : fact];
    })
  );
  const functionalNature = Object.fromEntries(
    PLANETS.map((planet) => [
      planet,
      {
        planet,
        ownedHouses: options.includeStructuralRoles === false
          ? undefined
          : [...(options.ownedHouses ?? [1, 10])],
        functionalNature: options.functionalNature?.[planet] ?? 'NEUTRAL'
      }
    ])
  );
  const horoscope = {
    planetFacts,
    natalGrahaDrishti: options.missingAspects
      ? undefined
      : {
          aspects: [...(options.aspects ?? [])],
          computationStatus: options.aspectStatus ?? 'COMPLETE',
          diagnostics: [],
          computationMethod: 'GRAHA_DRISHTI_HOUSE_BASED_V1'
        },
    functionalNatureIntegration: { planets: functionalNature },
    houseLordship: options.includeStructuralRoles === false
      ? undefined
      : {
          planetLordships: Object.fromEntries(
            PLANETS.map((planet) => [
              planet,
              { ownedHouses: [...(options.ownedHouses ?? [1, 10])] }
            ])
          )
        },
    yogas: {
      yogas: options.yogaEvidence?.length
        ? [{
            type: 'SYNTHETIC_RELATIONSHIP',
            category: 'RAJA',
            strength: 'STRONG',
            planets: [...new Set(options.yogaEvidence.flatMap((evidence) => evidence.planets))],
            houses: [],
            evidence: options.yogaEvidence
          }]
        : []
    },
    planetaryStrength: options.includeShadbala === false
      ? undefined
      : {
          planets: Object.fromEntries(
            PLANETS.map((planet) => [
              planet,
              {
                shadbala: {
                  status: 'COMPLETE',
                  totalRupa: 6,
                  totalShastiamsa: 360,
                  meetsMinimum: true,
                  minimumRequirement: { requiredRupa: 6 }
                }
              }
            ])
          )
        }
  };
  return horoscope as unknown as Horoscope;
}

function sourceFor(
  horoscope: Horoscope,
  planet: Planet
): PlanetaryAspectInfluence | undefined {
  return [
    ...resolvePlanetaryAspects(horoscope, Planet.MERCURY).beneficSources,
    ...resolvePlanetaryAspects(horoscope, Planet.MERCURY).maleficSources,
    ...resolvePlanetaryAspects(horoscope, Planet.MERCURY).mixedSources,
    ...resolvePlanetaryAspects(horoscope, Planet.MERCURY).unassessedSources
  ].find((source) => source.sourcePlanet === planet);
}

describe('CW-10E synthetic planetary influence matrix', () => {
  it.each([
    [DignityStatus.EXALTED, PlanetStateCondition.NORMAL, false, false],
    [DignityStatus.DEBILITATED, PlanetStateCondition.COMBUST, true, false],
    [DignityStatus.OWN_SIGN, PlanetStateCondition.DEEP_COMBUST, false, true]
  ] as const)(
    'retains dignity, combustion, and motion independently (%s / %s)',
    (dignity, combustion, retrograde, stationary) => {
      const dignityLongitudes: Record<DignityStatus, number> = {
        [DignityStatus.EXALTED]: 95,    // Jupiter exalted in Cancer
        [DignityStatus.DEBILITATED]: 275, // Jupiter debilitated in Capricorn
        [DignityStatus.OWN_SIGN]: 255,  // Jupiter owns Sagittarius (outside moolatrikona 0-10)
        [DignityStatus.MOOLATRIKONA]: 245,
        [DignityStatus.NEUTRAL]: 160,
        [DignityStatus.GREAT_FRIEND_SIGN]: 160,
        [DignityStatus.FRIEND_SIGN]: 160,
        [DignityStatus.NEUTRAL_SIGN]: 160,
        [DignityStatus.ENEMY_SIGN]: 160,
        [DignityStatus.GREAT_ENEMY_SIGN]: 160
      };
      const horoscope = makeHoroscope({
        dignity: { [Planet.JUPITER]: dignity },
        positions: { [Planet.JUPITER]: { longitude: dignityLongitudes[dignity] } },
        includeShadbala: true
      });
      const fact = horoscope.planetFacts[Planet.JUPITER];
      fact.state = {
        ...fact.state,
        condition: combustion,
        motion: { speed: stationary ? 0 : retrograde ? -1 : 1, retrograde, stationary }
      };

      const trace = buildPlanetaryInfluenceTrace(horoscope).find(
        (item) => item.planet === Planet.JUPITER
      )!;
      expect(trace.intrinsicStrength).toMatchObject({
        dignity,
        combustion,
        motion: { retrograde, stationary }
      });
    }
  );

  it.each([
    ['natural benefic', Planet.JUPITER, undefined, 'NATURAL_BENEFIC'],
    ['natural malefic', Planet.SATURN, undefined, 'NATURAL_MALEFIC'],
    ['conflicting function', Planet.SATURN, 'BENEFIC', 'MIXED'],
    ['mixed function', Planet.JUPITER, 'MIXED', 'MIXED']
  ] as const)('classifies aspect provenance without collapsing a conflict (%s)', (_label, sourcePlanet, functional, expectedNature) => {
    const horoscope = makeHoroscope({
      aspects: [{
        sourcePlanet,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH',
        houseOffset: 4,
        description: 'Synthetic aspect provenance'
      }],
      ...(functional ? { functionalNature: { [sourcePlanet]: functional } } : {})
    });

    expect(sourceFor(horoscope, sourcePlanet)?.sourceNature).toBe(expectedNature);
    expect(sourceFor(horoscope, sourcePlanet)?.aspectType).toBe('FULL_7TH');
    expect(sourceFor(horoscope, sourcePlanet)?.geometricValidation).toBe('PRODUCER_ASSERTED');
    expect(sourceFor(horoscope, sourcePlanet)?.houseOffset).toBe(4);
    expect(sourceFor(horoscope, sourcePlanet)?.classificationBasis).toMatchObject({
      naturalRule: 'NATURAL_BENEFIC_TABLE',
      consumedBy: []
    });
  });

  it('records Mercury association and Moon phase inputs with the natural-rule version', () => {
    const mercuryHoroscope = makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.MERCURY,
        targetPlanet: Planet.JUPITER,
        aspectType: 'FULL_7TH'
      }]
    });
    const mercury = resolvePlanetaryAspects(
      mercuryHoroscope,
      Planet.JUPITER
    ).beneficSources[0];

    expect(mercury.naturalClassificationProvenance).toEqual({
      ruleVersion: 'DRIK_BALA_NATURAL_CLASSIFICATION_V1',
      inputs: {
        rule: 'MERCURY_ASSOCIATION',
        mercuryHouse: 4,
        maleficHouses: [
          { planet: Planet.SUN, house: 1 },
          { planet: Planet.MARS, house: 3 },
          { planet: Planet.SATURN, house: 7 },
          { planet: Planet.RAHU, house: 8 },
          { planet: Planet.KETU, house: 9 }
        ]
      }
    });

    const moonHoroscope = makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.MOON,
        targetPlanet: Planet.JUPITER,
        aspectType: 'FULL_7TH'
      }]
    });
    const moon = resolvePlanetaryAspects(
      moonHoroscope,
      Planet.JUPITER
    ).beneficSources[0];

    expect(moon.naturalClassificationProvenance).toEqual({
      ruleVersion: 'DRIK_BALA_NATURAL_CLASSIFICATION_V1',
      inputs: {
        rule: 'MOON_PHASE',
        sunLongitude: 0,
        moonLongitude: 40,
        phaseAngle: 40
      }
    });
  });

  it('preserves multiple benefic, malefic, and mixed aspect sources independently', () => {
    const horoscope = makeHoroscope({
      aspects: [
        { sourcePlanet: Planet.JUPITER, targetPlanet: Planet.MERCURY, aspectType: 'FULL_7TH' },
        { sourcePlanet: Planet.VENUS, targetPlanet: Planet.MERCURY, aspectType: 'FULL_7TH' },
        { sourcePlanet: Planet.SATURN, targetPlanet: Planet.MERCURY, aspectType: 'SPECIAL_3RD' }
      ],
      functionalNature: { [Planet.SATURN]: 'BENEFIC' }
    });
    const result = resolvePlanetaryAspects(horoscope, Planet.MERCURY);

    expect(result.beneficSources.map((source) => source.sourcePlanet)).toEqual([
      Planet.JUPITER,
      Planet.VENUS
    ]);
    expect(result.mixedSources.map((source) => source.sourcePlanet)).toEqual([Planet.SATURN]);
    expect(result.maleficSources).toEqual([]);
  });

  it('distinguishes functional-only and unassessed aspect sources', () => {
    const functionalOnly = makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.MOON,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH'
      }],
      functionalNature: { [Planet.MOON]: 'BENEFIC' }
    });
    functionalOnly.planetFacts[Planet.SUN].position = {
      ...functionalOnly.planetFacts[Planet.SUN].position,
      eclipticLongitude: undefined
    };
    functionalOnly.planetFacts[Planet.MOON].position = {
      ...functionalOnly.planetFacts[Planet.MOON].position,
      eclipticLongitude: undefined
    };
    const unassessed = resolvePlanetaryAspects(functionalOnly, Planet.MERCURY);

    expect(unassessed.beneficSources[0]).toMatchObject({
      sourcePlanet: Planet.MOON,
      sourceNature: 'FUNCTIONAL_BENEFIC',
      functionalNature: 'BENEFIC'
    });
    expect(unassessed.beneficSources[0].classificationBasis).toMatchObject({
      naturalRule: 'MOON_PHASE',
      functionalSource: 'FUNCTIONAL_NATURE_INTEGRATION',
      consumedBy: []
    });

    functionalOnly.functionalNatureIntegration = undefined;
    functionalOnly.functionalRoles = undefined;
    const noClassification = resolvePlanetaryAspects(functionalOnly, Planet.MERCURY);
    expect(noClassification.unassessedSources[0]?.sourceNature).toBe('UNASSESSED');
  });

  it('distinguishes no aspects from unavailable aspect input and ignores legacy aspect data', () => {
    const noAspects = resolvePlanetaryAspects(makeHoroscope(), Planet.MERCURY);
    const unknownStatusHoroscope = makeHoroscope();
    unknownStatusHoroscope.natalGrahaDrishti = { aspects: [] } as unknown as NonNullable<
      Horoscope['natalGrahaDrishti']
    >;
    const unknownStatus = resolvePlanetaryAspects(
      unknownStatusHoroscope,
      Planet.MERCURY
    );
    const unavailable = resolvePlanetaryAspects(
      makeHoroscope({ missingAspects: true }),
      Planet.MERCURY
    );
    const legacyOnly = makeHoroscope({ missingAspects: true }) as Horoscope & {
      grahaDrishti: { aspects: readonly Record<string, unknown>[] };
    };
    legacyOnly.grahaDrishti = {
      aspects: [{
        sourcePlanet: Planet.SATURN,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH'
      }]
    };

    expect(noAspects.availability).toBe('AVAILABLE');
    expect(noAspects.producerStatus).toBe('COMPLETE');
    expect(noAspects.beneficSources).toEqual([]);
    expect(noAspects.ignoredRecords).toEqual([]);
    expect(unknownStatus.availability).toBe('PARTIAL');
    expect(unknownStatus.producerStatus).toBe('UNKNOWN');
    expect(unknownStatus.diagnostics).toEqual([
      expect.objectContaining({ reason: 'ASPECT_COMPUTATION_STATUS_UNKNOWN' })
    ]);
    expect(unavailable.availability).toBe('UNAVAILABLE');
    expect(resolvePlanetaryAspects(legacyOnly, Planet.MERCURY).maleficSources).toEqual([]);
  });

  it('reports malformed canonical aspect records and preserves valid records as PARTIAL', () => {
    const result = resolvePlanetaryAspects(makeHoroscope({
      aspects: [
        { sourcePlanet: 'PLUTO', targetPlanet: Planet.MERCURY, aspectType: 'INVALID' },
        { sourcePlanet: Planet.JUPITER, targetPlanet: 'PLUTO', aspectType: 'INVALID' },
        { sourcePlanet: Planet.SATURN, targetPlanet: Planet.MERCURY },
        { sourcePlanet: Planet.VENUS, targetPlanet: Planet.MERCURY, aspectType: 'FULL_7TH' },
        { sourcePlanet: Planet.JUPITER, targetPlanet: Planet.MERCURY, aspectType: 'FULL_7TH' }
      ]
    }), Planet.MERCURY);

    expect(result.availability).toBe('PARTIAL');
    expect(result.ignoredRecords.map((item) => item.reason)).toEqual([
      'INVALID_SOURCE_PLANET',
      'INVALID_TARGET',
      'MISSING_FIELDS'
    ]);
    expect(result.beneficSources.map((item) => item.sourcePlanet)).toEqual([
      Planet.JUPITER,
      Planet.VENUS
    ]);
  });

  it('assigns deterministic aspect occurrence IDs and preserves them in the C6 trace', () => {
    const aspects = [
      {
        sourcePlanet: Planet.JUPITER,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH',
        sourceHouse: 2,
        targetHouse: 5
      },
      {
        sourcePlanet: Planet.JUPITER,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH',
        sourceHouse: 2,
        targetHouse: 8
      },
      {
        sourcePlanet: Planet.VENUS,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH',
        occurrenceId: 'UPSTREAM_ASPECT_OCCURRENCE',
        sourceHouse: 3,
        targetHouse: 5
      }
    ];
    const horoscope = makeHoroscope({ aspects });
    const result = resolvePlanetaryAspects(horoscope, Planet.MERCURY);
    const repeated = resolvePlanetaryAspects(horoscope, Planet.MERCURY);
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      item => item.planet === Planet.MERCURY
    )!;
    const resolvedIds = [
      ...result.beneficSources,
      ...result.maleficSources,
      ...result.mixedSources,
      ...result.unassessedSources
    ].map(item => item.occurrenceId);
    const repeatedIds = [
      ...repeated.beneficSources,
      ...repeated.maleficSources,
      ...repeated.mixedSources,
      ...repeated.unassessedSources
    ].map(item => item.occurrenceId);
    const traceIds = [
      ...trace.environmentalInfluence.beneficAspectSources,
      ...trace.environmentalInfluence.maleficAspectSources,
      ...trace.environmentalInfluence.mixedAspectSources,
      ...trace.environmentalInfluence.unassessedAspectSources
    ].map(item => item.occurrenceId);

    expect(resolvedIds).toEqual(repeatedIds);
    expect(new Set(resolvedIds).size).toBe(3);
    expect(resolvedIds).toContain('UPSTREAM_ASPECT_OCCURRENCE');
    expect(traceIds).toEqual(expect.arrayContaining(resolvedIds));
  });

  it('leaves identical generated aspect tuples unidentified after collision detection', () => {
    const duplicateAspect = {
      sourcePlanet: Planet.JUPITER,
      targetPlanet: Planet.MERCURY,
      aspectType: 'FULL_7TH',
      sourceHouse: 2,
      targetHouse: 5
    };
    const result = resolvePlanetaryAspects(makeHoroscope({
      aspects: [duplicateAspect, { ...duplicateAspect }]
    }), Planet.MERCURY);

    expect(result.beneficSources).toHaveLength(2);
    expect(result.beneficSources.every(item => item.occurrenceId === undefined)).toBe(true);
    expect(result.diagnostics.filter(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toHaveLength(2);
  });

  it('does not let a malformed aspect record mask duplicate generated tuples', () => {
    const duplicateAspect = {
      sourcePlanet: Planet.JUPITER,
      targetPlanet: Planet.MERCURY,
      aspectType: 'FULL_7TH',
      sourceHouse: 2,
      targetHouse: 5
    };
    const result = resolvePlanetaryAspects(makeHoroscope({
      aspects: [
        { sourcePlanet: 'PLUTO', targetPlanet: Planet.MERCURY, aspectType: 'INVALID' },
        duplicateAspect,
        { ...duplicateAspect }
      ]
    }), Planet.MERCURY);

    expect(result.availability).toBe('PARTIAL');
    expect(result.ignoredRecords.map((item) => item.reason)).toEqual([
      'INVALID_SOURCE_PLANET'
    ]);
    expect(result.beneficSources).toHaveLength(2);
    expect(result.beneficSources.every(item => item.occurrenceId === undefined)).toBe(true);
    expect(result.diagnostics.filter(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toHaveLength(2);
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ reason: 'INVALID_SOURCE_PLANET' })
    ]));
  });

  it('preserves a supplied ID but removes a generated ID for an identical tuple', () => {
    const aspect = {
      sourcePlanet: Planet.JUPITER,
      targetPlanet: Planet.MERCURY,
      aspectType: 'FULL_7TH',
      sourceHouse: 2,
      targetHouse: 5
    };
    const result = resolvePlanetaryAspects(makeHoroscope({
      aspects: [
        { ...aspect, occurrenceId: 'UPSTREAM_ASPECT_OCCURRENCE' },
        { ...aspect }
      ]
    }), Planet.MERCURY);

    expect(result.beneficSources).toHaveLength(2);
    expect(result.beneficSources.map(item => item.occurrenceId)).toEqual([
      'UPSTREAM_ASPECT_OCCURRENCE',
      undefined
    ]);
    expect(result.diagnostics.filter(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toHaveLength(1);
  });

  it('removes duplicate supplied aspect IDs from every colliding record', () => {
    const result = resolvePlanetaryAspects(makeHoroscope({
      aspects: [
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.MERCURY,
          aspectType: 'FULL_7TH',
          occurrenceId: 'DUPLICATE_SOURCE_ID',
          sourceHouse: 2,
          targetHouse: 5
        },
        {
          sourcePlanet: Planet.VENUS,
          targetPlanet: Planet.MERCURY,
          aspectType: 'FULL_7TH',
          occurrenceId: 'DUPLICATE_SOURCE_ID',
          sourceHouse: 3,
          targetHouse: 5
        }
      ]
    }), Planet.MERCURY);

    const aspects = [
      ...result.beneficSources,
      ...result.maleficSources,
      ...result.mixedSources,
      ...result.unassessedSources
    ];
    expect(aspects).toHaveLength(2);
    expect(aspects.every(item => item.occurrenceId === undefined)).toBe(true);
    expect(result.diagnostics.filter(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toHaveLength(2);
  });

  it('checks supplied-ID uniqueness across the whole chart, not only one target feed', () => {
    const sharedId = 'DUPLICATE_CHART_ASPECT_ID';
    const horoscope = makeHoroscope({
      aspects: [
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.MERCURY,
          aspectType: 'FULL_7TH',
          occurrenceId: sharedId,
          sourceHouse: 2,
          targetHouse: 5
        },
        {
          sourcePlanet: Planet.VENUS,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          occurrenceId: sharedId,
          sourceHouse: 3,
          targetHouse: 10
        }
      ]
    });

    const mercuryResult = resolvePlanetaryAspects(horoscope, Planet.MERCURY);
    const saturnResult = resolvePlanetaryAspects(horoscope, Planet.SATURN);

    expect(mercuryResult.beneficSources).toHaveLength(1);
    expect(saturnResult.beneficSources).toHaveLength(1);
    expect(mercuryResult.beneficSources[0].occurrenceId).toBeUndefined();
    expect(saturnResult.beneficSources[0].occurrenceId).toBeUndefined();
    expect(mercuryResult.diagnostics.some(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toBe(true);
    expect(saturnResult.diagnostics.some(
      item => item.reason === 'DUPLICATE_ASPECT_OCCURRENCE_ID'
    )).toBe(true);
  });

  it.each([
    ['benefic conjunction', [Planet.JUPITER], 1],
    ['malefic conjunction', [Planet.SATURN], 1],
    ['mixed conjunction', [Planet.JUPITER, Planet.SATURN], 2],
    ['multiple conjunction', [Planet.JUPITER, Planet.SATURN, Planet.VENUS], 3]
  ] as const)('records co-location only as provenance (%s)', (_label, members, count) => {
    const horoscope = makeHoroscope({ coLocated: [Planet.MERCURY, ...members] });
    const result = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);

    expect(result.coLocatedPlanets).toHaveLength(count);
    expect(result.coLocatedPlanets.every((item) => item.house === 1 && item.sign === Sign.ARIES))
      .toBe(true);
    expect(result.coLocatedPlanets.every((item) => typeof item.angularSeparation === 'number'))
      .toBe(true);
  });

  it('reports house-sign co-location independently from angular separation availability', () => {
    const horoscope = makeHoroscope({ coLocated: [Planet.MERCURY, Planet.JUPITER] });
    horoscope.planetFacts[Planet.JUPITER].position.eclipticLongitude = undefined as never;
    horoscope.planetFacts[Planet.JUPITER].position.longitude = undefined as never;

    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MERCURY
    )!;

    expect(trace.environmentalInfluence.coLocatedPlanets).toEqual([
      expect.objectContaining({ planet: Planet.JUPITER, house: 1, sign: Sign.ARIES })
    ]);
    expect(trace.evidenceAvailability.factors.coLocationByHouseSign.status).toBe('AVAILABLE');
    expect(trace.evidenceAvailability.factors.angularSeparation.status).toBe('UNAVAILABLE');
    expect(trace.environmentalInfluence.coLocatedPlanets[0]).not.toHaveProperty('angularSeparation');
  });

  it('uses one canonical placement source and diagnoses conflicting fact-level houses', () => {
    const horoscope = makeHoroscope({ coLocated: [Planet.MERCURY, Planet.JUPITER] });
    const jupiter = horoscope.planetFacts[Planet.JUPITER];
    jupiter.house = 1;
    jupiter.sign = Sign.ARIES;
    jupiter.position.house = 2;
    jupiter.position.sign = Sign.TAURUS;

    const positioned = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);
    expect(positioned.coLocatedPlanets.map((item) => item.planet)).not.toContain(Planet.JUPITER);
    expect(positioned.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        reason: 'POSITION_HOUSE_MISMATCH',
        record: expect.objectContaining({
          planet: Planet.JUPITER,
          factHouse: 1,
          positionHouse: 2
        })
      })
    ]));
    expect(positioned.availability.coLocationByHouseSign.status).toBe('PARTIAL');

    jupiter.position.house = undefined as never;
    const missingPositionHouse = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);
    expect(missingPositionHouse.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        reason: 'POSITION_HOUSE_MISMATCH',
        record: expect.objectContaining({
          planet: Planet.JUPITER,
          factHouse: 1,
          positionHouse: undefined
        })
      })
    ]));

    jupiter.position = undefined as never;
    const fallback = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);
    expect(fallback.coLocatedPlanets.map((item) => item.planet)).toContain(Planet.JUPITER);
    expect(fallback.coLocatedPlanets.find((item) => item.planet === Planet.JUPITER))
      .not.toHaveProperty('angularSeparation');
  });

  it('captures only existing exchange and relationship evidence; it does not synthesize exchanges', () => {
    const noEvidence = resolvePlanetaryRelationships(makeHoroscope(), Planet.MERCURY);
    const withExchange = resolvePlanetaryRelationships(
      makeHoroscope({
        yogaEvidence: [{
          relationship: 'EXCHANGE',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'SYNTHETIC_EXCHANGE',
          reason: 'Existing engine relationship evidence'
        }]
      }),
      Planet.MERCURY
    );

    expect(noEvidence.exchanges).toEqual([]);
    expect(noEvidence.availability.exchanges.status).toBe('AVAILABLE');
    expect(withExchange.exchanges).toHaveLength(1);
    expect(withExchange.exchanges[0]).toMatchObject({
      relationship: 'EXCHANGE',
      planets: [Planet.MERCURY, Planet.JUPITER],
      ruleId: 'SYNTHETIC_EXCHANGE',
      validationStatus: 'OBSERVED'
    });
  });

  it('validates observed exchanges only when occupied signs reciprocally confirm sign rulership', () => {
    const horoscope = makeHoroscope({
      yogaEvidence: [{
        relationship: 'EXCHANGE',
        planets: [Planet.MERCURY, Planet.JUPITER],
        ruleId: 'VALIDATED_EXCHANGE',
        reason: 'Existing engine relationship evidence'
      }]
    });
    horoscope.planetFacts[Planet.MERCURY].position.sign = Sign.SAGITTARIUS;
    horoscope.planetFacts[Planet.JUPITER].position.sign = Sign.GEMINI;

    expect(resolvePlanetaryRelationships(horoscope, Planet.MERCURY).exchanges[0])
      .toMatchObject({
        validationStatus: 'VALIDATED_SIGN_EXCHANGE',
        validation: {
          scope: 'MUTUAL_SIGN_LORDSHIP_CONFIRMED',
          participants: [
            {
              planet: Planet.MERCURY,
              sign: Sign.SAGITTARIUS,
              ruler: Planet.JUPITER,
              positionSource: 'planetFacts.position'
            },
            {
              planet: Planet.JUPITER,
              sign: Sign.GEMINI,
              ruler: Planet.MERCURY,
              positionSource: 'planetFacts.position'
            }
          ]
        }
      });
  });

  it('keeps exchanges observed and diagnoses missing sign-lordship inputs', () => {
    const horoscope = makeHoroscope({
      yogaEvidence: [{
        relationship: 'EXCHANGE',
        planets: [Planet.MERCURY, Planet.JUPITER],
        ruleId: 'UNVALIDATED_EXCHANGE',
        reason: 'Existing relationship evidence'
      }]
    });
    horoscope.planetFacts[Planet.MERCURY].position.sign = undefined as never;

    const result = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);

    expect(result.exchanges[0].validationStatus).toBe('OBSERVED');
    expect(result.diagnostics).toEqual([
      expect.objectContaining({ reason: 'EXCHANGE_SIGN_LORDSHIP_UNAVAILABLE' })
    ]);
    expect(result.availability.exchanges.status).toBe('PARTIAL');
  });

  it('validates relationship participant arrays, deduplicates identity, and does not throw', () => {
    const horoscope = makeHoroscope({
      yogaEvidence: [
        {
          relationship: 'CONJUNCTION',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'DUPLICATE_RELATION',
          reason: 'First observation'
        },
        {
          relationship: 'CONJUNCTION',
          planets: [Planet.JUPITER, Planet.MERCURY],
          ruleId: 'DUPLICATE_RELATION',
          reason: 'Duplicate observation'
        },
        {
          relationship: 'EXCHANGE',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'DUPLICATE_RELATION',
          reason: 'Different relationship semantics'
        }
      ]
    });

    const yogaReport = horoscope.yogas as unknown as {
      yogas: Array<{ evidence: unknown[] }>;
    };
    yogaReport.yogas[0].evidence.push({
      relationship: 'EXCHANGE',
      planets: 'not-an-array',
      ruleId: 'INVALID_RELATION',
      reason: 'Malformed participants'
    });

    const result = resolvePlanetaryRelationships(horoscope, Planet.MERCURY);

    expect(result.relationshipEvidence).toHaveLength(3);
    expect(result.relationshipEvidence.map((item) => item.relationship)).toEqual([
      'CONJUNCTION',
      'CONJUNCTION',
      'EXCHANGE'
    ]);
    expect(result.availability.relationships.status).toBe('PARTIAL');
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({ reason: 'INVALID_PLANETS' })
    ]));
  });

  it('accepts relationship evidence independently from yoga participation', () => {
    const result = resolvePlanetaryRelationships(
      makeHoroscope({ missingAspects: true }),
      Planet.MERCURY,
      {
        relationshipEvidence: {
          records: [{
            relationship: 'MUTUAL_ASPECT',
            planets: [Planet.MERCURY, Planet.JUPITER],
            ruleId: 'EXTERNAL_RELATIONSHIP_1',
            reason: 'Independent relationship producer'
          }]
        },
        yogaParticipation: { records: [] }
      }
    );

    expect(result.relationshipEvidence).toEqual([
      expect.objectContaining({
        ruleId: 'EXTERNAL_RELATIONSHIP_1',
        yogaType: 'UNSPECIFIED',
        identityStatus: 'DEGRADED_ATTRIBUTE_SIGNATURE'
      })
    ]);
    expect(result.yogas).toEqual([]);
    expect(result.availability.relationships.status).toBe('AVAILABLE');
    expect(result.availability.yogas.status).toBe('AVAILABLE');
  });

  it('keeps relationship occurrences distinct by yoga provenance and producer identity', () => {
    const yogaSourced = makeHoroscope({
      yogaEvidence: [{
        relationship: 'CONJUNCTION',
        planets: [Planet.MERCURY, Planet.JUPITER],
        ruleId: 'SAME_RULE',
        reason: 'Shared relationship rule'
      }]
    });
    const yogaReport = yogaSourced.yogas as unknown as {
      yogas: Array<Record<string, unknown>>;
    };
    yogaReport.yogas.push({
      ...yogaReport.yogas[0],
      type: 'ANOTHER_YOGA'
    });
    const yogaResult = resolvePlanetaryRelationships(yogaSourced, Planet.MERCURY);
    expect(yogaResult.relationshipEvidence.map((item) => item.yogaType)).toEqual([
      'ANOTHER_YOGA',
      'SYNTHETIC_RELATIONSHIP'
    ]);
    expect(yogaResult.relationshipEvidence.every(item =>
      item.identityStatus === 'DEGRADED_ATTRIBUTE_SIGNATURE'
    )).toBe(true);
    const yogaTrace = buildPlanetaryInfluenceTrace(yogaSourced).find(
      (item) => item.planet === Planet.MERCURY
    )!;
    expect(yogaTrace.structuralRelationships.relationshipEvidence).toContainEqual(
      expect.objectContaining({ identityStatus: 'DEGRADED_ATTRIBUTE_SIGNATURE' })
    );

    const identifiedResult = resolvePlanetaryRelationships(
      makeHoroscope(),
      Planet.MERCURY,
      {
        relationshipEvidence: {
          records: [
            {
              relationship: 'CONJUNCTION',
              planets: [Planet.MERCURY, Planet.JUPITER],
              ruleId: 'SAME_RULE',
              reason: 'Occurrence one',
              occurrenceId: 'occurrence-1'
            },
            {
              relationship: 'CONJUNCTION',
              planets: [Planet.MERCURY, Planet.JUPITER],
              ruleId: 'SAME_RULE',
              reason: 'Occurrence two',
              occurrenceId: 'occurrence-2'
            },
            {
              relationship: 'CONJUNCTION',
              planets: [Planet.MERCURY, Planet.JUPITER],
              ruleId: 'SAME_RULE',
              reason: 'Occurrence one',
              occurrenceId: 'occurrence-1'
            }
          ]
        }
      }
    );
    expect(identifiedResult.relationshipEvidence.map((item) => item.producerEvidenceId))
      .toEqual(['occurrenceId:occurrence-1', 'occurrenceId:occurrence-2']);
    expect(identifiedResult.diagnostics).not.toContainEqual(
      expect.objectContaining({ reason: 'PRODUCER_OCCURRENCE_ID_CONFLICT' })
    );
    expect(identifiedResult.availability.relationships.status).toBe('AVAILABLE');
  });

  it('namespaces producer occurrence IDs and retains conflicting records', () => {
    const sameIdFromDifferentProducers = resolvePlanetaryRelationships(
      makeHoroscope({
        yogaEvidence: [{
          relationship: 'CONJUNCTION',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'YOGA_RULE',
          reason: 'Yoga producer occurrence',
          occurrenceId: 'shared-id'
        }]
      }),
      Planet.MERCURY,
      {
        relationshipEvidence: {
          records: [{
            relationship: 'CONJUNCTION',
            planets: [Planet.MERCURY, Planet.JUPITER],
            ruleId: 'RELATIONSHIP_RULE',
            reason: 'Relationship producer occurrence',
            occurrenceId: 'shared-id'
          }]
        }
      }
    );
    expect(sameIdFromDifferentProducers.relationshipEvidence).toHaveLength(2);
    expect(sameIdFromDifferentProducers.relationshipEvidence.map((item) => item.producerNamespace))
      .toContain('HOROSCOPE_YOGA_EVIDENCE');
    expect(sameIdFromDifferentProducers.relationshipEvidence.map((item) => item.producerNamespace))
      .toContain('RELATIONSHIP_EVIDENCE_INPUT');

    const conflictingOccurrence = resolvePlanetaryRelationships(
      makeHoroscope(),
      Planet.MERCURY,
      {
        relationshipEvidence: {
          records: [
            {
              relationship: 'CONJUNCTION',
              planets: [Planet.MERCURY, Planet.JUPITER],
              ruleId: 'SAME_RULE',
              reason: 'Conjunction evidence',
              occurrenceId: 'conflicting-id'
            },
            {
              relationship: 'MUTUAL_ASPECT',
              planets: [Planet.MERCURY, Planet.JUPITER],
              ruleId: 'SAME_RULE',
              reason: 'Mutual-aspect evidence',
              occurrenceId: 'conflicting-id'
            }
          ]
        }
      }
    );
    expect(conflictingOccurrence.relationshipEvidence).toHaveLength(2);
    expect(conflictingOccurrence.diagnostics).toContainEqual(
      expect.objectContaining({ reason: 'PRODUCER_OCCURRENCE_ID_CONFLICT' })
    );
    expect(conflictingOccurrence.availability.relationships.status).toBe('PARTIAL');

    const quarantinedTrace = buildPlanetaryInfluenceTrace(makeHoroscope({
      yogaEvidence: [
        {
          relationship: 'CONJUNCTION',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'SAME_RULE',
          reason: 'Conjunction evidence',
          occurrenceId: 'trace-conflict'
        },
        {
          relationship: 'MUTUAL_ASPECT',
          planets: [Planet.MERCURY, Planet.JUPITER],
          ruleId: 'SAME_RULE',
          reason: 'Mutual-aspect evidence',
          occurrenceId: 'trace-conflict'
        }
      ]
    })).find((trace) => trace.planet === Planet.MERCURY)!;
    expect(quarantinedTrace.structuralRelationships.relationshipEvidence).toHaveLength(2);
    expect(quarantinedTrace.evidenceAvailability.factors.relationships.status).toBe('PARTIAL');
    expect(quarantinedTrace.diagnostics).toContainEqual(
      expect.objectContaining({ reason: 'PRODUCER_OCCURRENCE_ID_CONFLICT' })
    );
  });

  it('uses the highest-priority occurrence id and retains other producer ids as provenance', () => {
    const result = resolvePlanetaryRelationships(
      makeHoroscope(),
      Planet.MERCURY,
      {
        relationshipEvidence: {
          records: [{
            relationship: 'CONJUNCTION',
            planets: [Planet.MERCURY, Planet.JUPITER],
            ruleId: 'MULTIPLE_IDS',
            reason: 'Producer supplied multiple identity fields',
            sourceOccurrenceId: 'source-1',
            occurrenceId: 'occurrence-1',
            evidenceId: 'evidence-1'
          }]
        }
      }
    );

    expect(result.relationshipEvidence[0]).toMatchObject({
      producerEvidenceId: 'sourceOccurrenceId:source-1',
      producerEvidenceIdProvenance: [
        'sourceOccurrenceId:source-1',
        'occurrenceId:occurrence-1',
        'evidenceId:evidence-1'
      ]
    });
  });

  it('builds nine traces in canonical order and exposes all five independent dimensions', () => {
    const horoscope = makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.JUPITER,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH'
      }],
      coLocated: [Planet.MERCURY, Planet.VENUS],
      yogaEvidence: [{
        relationship: 'MUTUAL_ASPECT',
        planets: [Planet.MERCURY, Planet.JUPITER],
        ruleId: 'REL_1',
        reason: 'Observed relationship'
      }]
    });
    const traces = buildPlanetaryInfluenceTrace(horoscope);
    const mercury = traces.find((trace) => trace.planet === Planet.MERCURY)!;

    expect(traces.map((trace) => trace.planet)).toEqual(PLANETS);
    expect(mercury.calculationContext.aspectComputationMethod)
      .toBe('GRAHA_DRISHTI_HOUSE_BASED_V1');
    expect(mercury.intrinsicStrength.dignity).toBe(DignityStatus.NEUTRAL_SIGN);
    expect(mercury.structuralRelationships.ownedHouses).toEqual([1, 10]);
    expect(mercury.structuralRelationships.yogas).toHaveLength(1);
    expect(mercury.environmentalInfluence.beneficAspectSources).toHaveLength(1);
    expect(mercury.environmentalInfluence.coLocatedPlanets).toEqual([
      expect.objectContaining({ planet: Planet.VENUS })
    ]);
  });

  it('uses ascendant-specific functional classification without replacing natural provenance', () => {
    const aspect = [{
      sourcePlanet: Planet.MERCURY,
      targetPlanet: Planet.JUPITER,
      aspectType: 'FULL_7TH'
    }];
    const aries = makeHoroscope({ aspects: aspect });
    const taurus = makeHoroscope({ aspects: aspect });
    aries.functionalRoles = {
      planets: analyzeFunctionalRoles(Sign.ARIES, analyzeHouseLordship(Sign.ARIES)).planets
    } as Horoscope['functionalRoles'];
    taurus.functionalRoles = {
      planets: analyzeFunctionalRoles(Sign.TAURUS, analyzeHouseLordship(Sign.TAURUS)).planets
    } as Horoscope['functionalRoles'];
    aries.functionalNatureIntegration = undefined;
    taurus.functionalNatureIntegration = undefined;

    const ariesAspect = resolvePlanetaryAspects(aries, Planet.JUPITER).mixedSources[0];
    const taurusAspect = resolvePlanetaryAspects(taurus, Planet.JUPITER).beneficSources[0];

    expect(ariesAspect).toMatchObject({
      sourcePlanet: Planet.MERCURY,
      naturalNature: 'BENEFIC',
      functionalNature: 'MALEFIC',
      sourceNature: 'MIXED'
    });
    expect(ariesAspect?.classificationBasis.functionalSource).toBe('FUNCTIONAL_ROLES');
    expect(taurusAspect).toMatchObject({
      sourcePlanet: Planet.MERCURY,
      naturalNature: 'BENEFIC',
      functionalNature: 'BENEFIC',
      sourceNature: 'NATURAL_BENEFIC'
    });
  });

  it('records Mercury association as the natural classification rule', () => {
    const aspect = resolvePlanetaryAspects(makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.MERCURY,
        targetPlanet: Planet.JUPITER,
        aspectType: 'FULL_7TH'
      }]
    }), Planet.JUPITER).beneficSources[0];

    expect(aspect.classificationBasis.naturalRule).toBe('MERCURY_ASSOCIATION');
  });

  it('does not erase aspect provenance when combustion is missing', () => {
    const horoscope = makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.JUPITER,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH'
      }],
      missingCombustion: Planet.MERCURY
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MERCURY
    )!;

    expect(trace.intrinsicStrength.combustion).toBeUndefined();
    expect(trace.evidenceAvailability.missingFactors).toContain('combustion');
    expect(trace.environmentalInfluence.beneficAspectSources).toHaveLength(1);
  });

  it('does not erase dignity when a malefic aspect is added', () => {
    const baseline = buildPlanetaryInfluenceTrace(makeHoroscope()).find(
      (item) => item.planet === Planet.MERCURY
    )!;
    const withAspect = buildPlanetaryInfluenceTrace(makeHoroscope({
      aspects: [{
        sourcePlanet: Planet.SATURN,
        targetPlanet: Planet.MERCURY,
        aspectType: 'FULL_7TH'
      }]
    })).find((item) => item.planet === Planet.MERCURY)!;

    expect(withAspect.intrinsicStrength.dignity).toBe(baseline.intrinsicStrength.dignity);
    expect(withAspect.environmentalInfluence.maleficAspectSources).toHaveLength(1);
  });

  it('marks missing inputs PARTIAL/UNAVAILABLE explicitly and never treats them as adverse', () => {
    const partial = buildPlanetaryInfluenceTrace(makeHoroscope({
      missingCombustion: Planet.MERCURY,
      missingAspects: true
    })).find((trace) => trace.planet === Planet.MERCURY)!;
    const unavailableHoroscope = makeHoroscope({
      missingPlanet: Planet.MERCURY,
      missingAspects: true,
      includeShadbala: false,
      includeStructuralRoles: false
    });
    unavailableHoroscope.planetFacts = {} as Horoscope['planetFacts'];
    unavailableHoroscope.yogas = undefined;
    const unavailable = buildPlanetaryInfluenceTrace(unavailableHoroscope).find(
      (trace) => trace.planet === Planet.MERCURY
    )!;

    expect(partial.evidenceAvailability.status).toBe('PARTIAL');
    expect(partial.evidenceAvailability.missingFactors).toEqual(expect.arrayContaining([
      'combustion',
      'aspectSources'
    ]));
    expect(unavailable.evidenceAvailability.status).toBe('UNAVAILABLE');
    expect(unavailable.environmentalInfluence.maleficAspectSources).toEqual([]);
  });

  it('does not consume divisional data as D1 structural or environmental evidence', () => {
    const horoscope = makeHoroscope();
    (horoscope as unknown as { vargas?: unknown }).vargas = {
      D10: { [Planet.MERCURY]: { house: 10, sign: Sign.GEMINI } }
    };
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MERCURY
    )!;

    expect(trace.structuralRelationships.occupiedHouse).toBe(4);
    expect(trace.environmentalInfluence.coLocatedPlanets).toEqual([]);
  });

  it('marks a fully resolved synthetic chart FULL and records unavailable shadbala by name', () => {
    const fullTrace = buildPlanetaryInfluenceTrace(makeHoroscope()).find(
      (trace) => trace.planet === Planet.MERCURY
    )!;
    const partialTrace = buildPlanetaryInfluenceTrace(makeHoroscope({
      includeShadbala: false
    })).find((trace) => trace.planet === Planet.MERCURY)!;

    expect(fullTrace.evidenceAvailability).toMatchObject({ status: 'FULL', missingFactors: [] });
    expect(partialTrace.evidenceAvailability.status).toBe('PARTIAL');
    expect(partialTrace.evidenceAvailability.missingFactors).toContain('shadbala');
    expect(Object.keys(fullTrace.evidenceAvailability.factors)).toEqual([
      'dignity',
      'combustion',
      'motion',
      'shadbala',
      'ownedHouses',
      'occupiedHouse',
      'aspectSources',
      'coLocationByHouseSign',
      'angularSeparation',
      'relationships',
      'yogas'
    ]);
    expect(fullTrace.structuralRelationships.exchangeAvailability.status).toBe('AVAILABLE');
  });

  it.each([
    ['negative total', -1, 360],
    ['non-finite total', 6, Number.NaN],
    ['missing total', undefined, 360]
  ])('rejects inconsistent COMPLETE Shadbala: %s', (_label, totalRupa, totalShastiamsa) => {
    const horoscope = makeHoroscope();
    horoscope.planetaryStrength.planets[Planet.MERCURY].shadbala = {
      status: 'COMPLETE',
      totalRupa,
      totalShastiamsa
    } as never;

    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MERCURY
    )!;

    expect(trace.evidenceAvailability.factors.shadbala.status).toBe('PARTIAL');
    expect(trace.evidenceAvailability.missingFactors).toContain('shadbala');
    expect(trace.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        factor: 'shadbala',
        reason: 'INVALID_SHADBALA_TOTALS'
      })
    ]));
  });

  it('diagnoses Shadbala threshold, component, and unit-ratio inconsistencies independently', () => {
    const horoscope = makeHoroscope();
    horoscope.planetaryStrength.planets[Planet.MERCURY].shadbala = {
      status: 'COMPLETE',
      totalRupa: 6.1,
      totalShastiamsa: 360,
      meetsMinimum: true,
      minimumRequirement: { requiredRupa: 7 },
      components: []
    } as never;

    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MERCURY
    )!;
    const details = trace.diagnostics
      .filter((diagnostic) => diagnostic.factor === 'shadbala')
      .map((diagnostic) => diagnostic.detail);

    expect(details).toContain('RUPA_SHASTIAMSA_RATIO_MISMATCH');
    expect(details).toContain('MEETS_MINIMUM_MISMATCH');
    expect(details).toContain('COMPLETE_COMPONENT_REQUIRED:STHANA_BALA');
    expect(details).toContain('COMPLETE_COMPONENT_REQUIRED:DRIK_BALA');
    expect(trace.evidenceAvailability.factors.shadbala.status).toBe('PARTIAL');
  });

  it('covers the Cartesian influence matrix across all independent dimensions', () => {
    const dignityCases = [
      DignityStatus.EXALTED,
      DignityStatus.NEUTRAL_SIGN,
      DignityStatus.DEBILITATED
    ] as const;
    const combustionCases = [PlanetStateCondition.NORMAL, PlanetStateCondition.COMBUST] as const;
    const motionCases = [
      { retrograde: false, stationary: false },
      { retrograde: true, stationary: false },
      { retrograde: false, stationary: true }
    ] as const;
    type AspectCase = {
      readonly sources: readonly Planet[];
      readonly benefic: number;
      readonly malefic: number;
      readonly mixed: number;
      readonly unassessed: number;
      readonly functional?: 'BENEFIC';
      readonly unassessedNaturalSource?: Planet;
    };
    const aspectCases: readonly AspectCase[] = [
      { sources: [Planet.JUPITER], benefic: 1, malefic: 0, mixed: 0, unassessed: 0 },
      { sources: [Planet.SATURN], benefic: 0, malefic: 1, mixed: 0, unassessed: 0 },
      { sources: [Planet.SATURN], functional: 'BENEFIC' as const, benefic: 0, malefic: 0, mixed: 1, unassessed: 0 },
      { sources: [Planet.JUPITER, Planet.SATURN], benefic: 1, malefic: 1, mixed: 0, unassessed: 0 },
      { sources: [] as Planet[], benefic: 0, malefic: 0, mixed: 0, unassessed: 0 },
      { sources: [Planet.MOON], unassessedNaturalSource: Planet.MOON, benefic: 0, malefic: 0, mixed: 0, unassessed: 1 }
    ] as const;
    const conjunctionCases = [
      [Planet.JUPITER],
      [Planet.SATURN],
      [Planet.JUPITER, Planet.SATURN],
      [Planet.JUPITER, Planet.VENUS, Planet.SATURN]
    ] as const;
    const structuralRoles = [[], [10], [5, 10]] as const;
    const completenessCases = ['FULL', 'PARTIAL'] as const;
    let scenarioCount = 0;

    for (const dignity of dignityCases) {
      for (const combustion of combustionCases) {
        for (const motion of motionCases) {
          for (const aspectCase of aspectCases) {
            for (const conjunction of conjunctionCases) {
              for (const ownedHouses of structuralRoles) {
                for (const completeness of completenessCases) {
                  scenarioCount += 1;
                  const dignityLongitudes: Record<DignityStatus, number> = {
                    // Mercury: exalted in Virgo, debilitated in Pisces, neutral in Aries.
                    [DignityStatus.EXALTED]: 150,
                    [DignityStatus.DEBILITATED]: 330,
                    [DignityStatus.NEUTRAL]: 0,
                    [DignityStatus.MOOLATRIKONA]: 0,
                    [DignityStatus.OWN_SIGN]: 0,
                    [DignityStatus.GREAT_FRIEND_SIGN]: 0,
                    [DignityStatus.FRIEND_SIGN]: 0,
                    [DignityStatus.NEUTRAL_SIGN]: 0,
                    [DignityStatus.ENEMY_SIGN]: 0,
                    [DignityStatus.GREAT_ENEMY_SIGN]: 0
                  };
                  const horoscope = makeHoroscope({
                    dignity: { [Planet.MERCURY]: dignity },
                    coLocated: [Planet.MERCURY, ...conjunction],
                    coLocatedBaseLongitude: dignityLongitudes[dignity],
                    combustion,
                    motion,
                    aspects: aspectCase.sources.map((sourcePlanet) => ({
                      sourcePlanet,
                      targetPlanet: Planet.MERCURY,
                      aspectType: 'FULL_7TH'
                    })),
                    ...(aspectCase.functional
                      ? { functionalNature: { [Planet.SATURN]: aspectCase.functional } }
                      : {}),
                    ...(aspectCase.unassessedNaturalSource
                      ? { unassessedNaturalSource: aspectCase.unassessedNaturalSource }
                      : {}),
                    ownedHouses,
                    includeShadbala: completeness === 'FULL',
                    includeStructuralRoles: true
                  });
                  const trace = buildPlanetaryInfluenceTrace(horoscope).find(
                    (item) => item.planet === Planet.MERCURY
                  )!;

                  expect(trace.intrinsicStrength).toMatchObject({
                    dignity,
                    combustion,
                    motion: {
                      retrograde: motion.retrograde,
                      stationary: motion.stationary
                    }
                  });
                  expect(trace.structuralRelationships.ownedHouses).toEqual(ownedHouses);
                  expect(trace.environmentalInfluence.coLocatedPlanets).toHaveLength(conjunction.length);
                  expect(trace.environmentalInfluence.beneficAspectSources).toHaveLength(aspectCase.benefic);
                  expect(trace.environmentalInfluence.maleficAspectSources).toHaveLength(aspectCase.malefic);
                  expect(trace.environmentalInfluence.mixedAspectSources).toHaveLength(aspectCase.mixed);
                  expect(trace.environmentalInfluence.unassessedAspectSources).toHaveLength(aspectCase.unassessed);
                  expect(trace.evidenceAvailability.status).toBe(
                    completeness === 'PARTIAL' || aspectCase.unassessed > 0 ? 'PARTIAL' : 'FULL'
                  );
                }
              }
            }
          }
        }
      }
    }

    expect(scenarioCount).toBe(3 * 2 * 3 * 6 * 4 * 3 * 2);
  });

  it('includes the live chart as an ordinary nine-planet trace fixture', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const traces = buildPlanetaryInfluenceTrace(horoscope);

    expect(traces).toHaveLength(9);
    expect(traces.map((trace) => trace.planet)).toEqual(PLANETS);
    expect(traces.find((trace) => trace.planet === Planet.MERCURY)?.evidenceAvailability.status)
      .not.toBe('UNAVAILABLE');
  });

  it('emits DIGNITY_POSITION_MISMATCH and uses the canonical recomputation when a recorded status contradicts the position', () => {
    // Jupiter recorded EXALTED but positioned in Aries (neutral sign).
    const horoscope = makeHoroscope({
      dignity: { [Planet.JUPITER]: DignityStatus.EXALTED }
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;

    expect(trace.intrinsicStrength.dignity).toBe(DignityStatus.ENEMY_SIGN);
    expect(trace.evidenceAvailability.factors.dignity.source)
      .toBe('planetaryDignity.calculateDignity');
    const mismatch = trace.diagnostics.find(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    );
    expect(mismatch).toMatchObject({
      factor: 'dignity',
      record: {
        recorded: DignityStatus.EXALTED,
        sign: Sign.VIRGO,
        recomputed: DignityStatus.ENEMY_SIGN
      }
    });
    expect(mismatch?.detail).toContain('EXALTED');
  });

  it('keeps a positionally consistent recorded dignity authoritative without diagnostics', () => {
    // Mars moolatrikona in Aries 0-12: recorded MOOLATRIKONA at 5° Aries agrees.
    const horoscope = makeHoroscope({
      dignity: { [Planet.MARS]: DignityStatus.MOOLATRIKONA },
      positions: { [Planet.MARS]: { longitude: 5 } }
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.MARS
    )!;

    expect(trace.intrinsicStrength.dignity).toBe(DignityStatus.MOOLATRIKONA);
    expect(trace.evidenceAvailability.factors.dignity.source)
      .toBe('planetFacts.dignity.status');
    expect(trace.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    )).toBe(false);
  });

  it('treats recorded NEUTRAL on an exaltation sign as a mismatch and recomputes', () => {
    // Jupiter in Cancer is exalted; a recorded NEUTRAL contradicts the position.
    const horoscope = makeHoroscope({
      dignity: { [Planet.JUPITER]: DignityStatus.NEUTRAL },
      positions: { [Planet.JUPITER]: { longitude: 95 } } // 5° Cancer
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;

    expect(trace.intrinsicStrength.dignity).toBe(DignityStatus.EXALTED);
    expect(trace.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    )).toBe(true);
  });

  it('derives dignity position from longitude over recorded sign fields and diagnoses the conflict', () => {
    // Jupiter recorded EXALTED with recorded sign CANCER, but the canonical
    // longitude places it at 10° Virgo. Longitude wins: the position resolves
    // to Virgo (neutral for Jupiter), not Cancer (exaltation), so the recorded
    // dignity is recomputed and both conflicts are diagnosed.
    const horoscope = makeHoroscope({
      dignity: { [Planet.JUPITER]: DignityStatus.EXALTED },
      positions: { [Planet.JUPITER]: { longitude: 160 } } // Virgo 10°
    });
    const fact = horoscope.planetFacts[Planet.JUPITER];
    fact.sign = Sign.CANCER;
    fact.position.sign = Sign.CANCER;
    fact.position.signLongitude = 25;
    fact.dignity = { ...fact.dignity, sign: Sign.CANCER };

    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;

    expect(trace.intrinsicStrength.dignity).toBe(DignityStatus.ENEMY_SIGN);
    expect(trace.evidenceAvailability.factors.dignity.source)
      .toBe('planetaryDignity.calculateDignity');
    expect(trace.diagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        factor: 'dignity',
        reason: 'POSITION_FIELD_MISMATCH',
        record: expect.objectContaining({
          recordedSign: Sign.CANCER,
          recordedSignLongitude: 25,
          derivedSign: Sign.VIRGO,
          derivedDegreeInSign: 10,
          winningSource: 'CANONICAL_LONGITUDE'
        })
      }),
      expect.objectContaining({
        factor: 'dignity',
        reason: 'DIGNITY_POSITION_MISMATCH',
        record: expect.objectContaining({
          recorded: DignityStatus.EXALTED,
          sign: Sign.VIRGO,
          recomputed: DignityStatus.ENEMY_SIGN
        })
      })
    ]));
  });

  it('does not emit POSITION_FIELD_MISMATCH when recorded sign fields agree with longitude', () => {
    const horoscope = makeHoroscope({
      positions: { [Planet.JUPITER]: { longitude: 160 } }
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;

    expect(trace.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'POSITION_FIELD_MISMATCH'
    )).toBe(false);
  });

  it('keeps relationship-based dignity statuses authoritative without positional checks', () => {
    const horoscope = makeHoroscope({
      dignity: { [Planet.JUPITER]: DignityStatus.FRIEND_SIGN }
    });
    const trace = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;

    expect(trace.intrinsicStrength.dignity).toBe(DignityStatus.FRIEND_SIGN);
    expect(trace.evidenceAvailability.factors.dignity.source)
      .toBe('planetFacts.dignity.status');
    expect(trace.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    )).toBe(false);
  });

  it('falls back to the canonical resolver for missing or malformed dignity records without a mismatch diagnostic', () => {
    const horoscope = makeHoroscope();
    const fact = horoscope.planetFacts[Planet.JUPITER];
    // Jupiter default position: index 4 -> longitude 160 (Virgo 10°), neutral.
    fact.dignity = { ...fact.dignity, status: 'NOT_A_STATUS' as DignityStatus };
    const malformed = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;
    expect(malformed.intrinsicStrength.dignity).toBe(DignityStatus.ENEMY_SIGN);
    expect(malformed.evidenceAvailability.factors.dignity.source)
      .toBe('planetaryDignity.calculateDignity');
    expect(malformed.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    )).toBe(false);

    fact.dignity = undefined as never;
    const missing = buildPlanetaryInfluenceTrace(horoscope).find(
      (item) => item.planet === Planet.JUPITER
    )!;
    expect(missing.intrinsicStrength.dignity).toBe(DignityStatus.ENEMY_SIGN);
    expect(missing.diagnostics.some(
      (diagnostic) => diagnostic.reason === 'DIGNITY_POSITION_MISMATCH'
    )).toBe(false);
  });
});
