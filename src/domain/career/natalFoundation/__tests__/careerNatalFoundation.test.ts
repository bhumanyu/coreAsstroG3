import { describe, expect, it } from 'vitest';
import { Planet, Sign } from '../../../../types';
import { SIGN_LORDSHIP } from '../../../../data/astroData';
import type { CareerPlanetaryConditionResult } from '../../careerPlanetaryCondition';
import { createCareerNatalAnalysis, type CareerNatalAnalysis } from '../../careerNatalAnalysis';
import { interpretCareerLordRelationship } from '../../careerLordRelationshipSemantics';
import {
  careerHouseRelationshipKey,
  detectCareerHouseRelationships,
  type CareerHouseRelationshipContext
} from '../../careerHouseRelationship';
import { interpretCareerHouseRelationships } from '../../careerHouseRelationshipSemantics';
import type { CareerHouseRelationship } from '../../careerHouseRelationship';
import type { CareerStructuralReasoning } from '../../careerStructuralReasoning';
import { CAREER_HOUSE_PORTFOLIO } from '../../careerTypes';
import type { WeightedReasoningEvidence } from '../../../reasoning/reasoningTypes';
import { buildReasoningTrace } from '../../../reasoning/reasoningTrace';
import { normalizeCareerNatalFoundation } from '../careerNatalFoundation';
import type { PlanetaryInfluenceTrace } from '../../../../engine/planetaryInfluence/planetaryInfluenceTrace';

const BASE_RELATIONSHIP: CareerHouseRelationship = Object.freeze({
  type: 'COMMON_LORD',
  houseA: 10,
  houseB: 6,
  lordA: Planet.MERCURY,
  lordB: Planet.MERCURY,
  reason: 'Existing C4 relationship fixture.'
});

function c4Evidence(id: string, relationship: CareerHouseRelationship = BASE_RELATIONSHIP) {
  return Object.freeze({
    id,
    relationship,
    semantic: interpretCareerHouseRelationships([relationship])[0],
    role: 'PRIMARY' as const,
    direction: 'SUPPORT' as const,
    weight: 3,
    statement: 'Existing structural occurrence.'
  });
}

function condition(
  overrides: Partial<CareerPlanetaryConditionResult> = {}
): CareerPlanetaryConditionResult {
  const planet = overrides.planet ?? Planet.MERCURY;
  return Object.freeze({
    planet,
    relevance: 'PRIMARY',
    condition: 'MODERATE',
    dignity: 'EXALTED',
    affliction: 'UNAVAILABLE',
    motion: 'DIRECT',
    combustion: 'COMBUST',
    combustionAssessment: {
      planet,
      category: 'COMBUST',
      separationDegrees: 4,
      appliedOrbDegrees: null,
      deepOrbDegrees: null,
      retrograde: false,
      ruleVersion: 'existing-rule',
      provenance: 'engine'
    },
    positiveFactors: Object.freeze([
      Object.freeze({ type: 'DIGNITY', effect: 'SUPPORT', statement: 'Existing dignity factor.' })
    ]),
    negativeFactors: Object.freeze([
      Object.freeze({ type: 'COMBUSTION', effect: 'CHALLENGE', statement: 'Existing combustion factor.' })
    ]),
    relatedPlanets: Object.freeze([]),
    conditional: true,
    assessment: 'PARTIAL',
    assessmentDetails: Object.freeze({ status: 'PARTIAL', missingFactors: ['aspectSources'] }),
    afflictionAssessed: false,
    statement: 'Existing C6 condition result.',
    ...overrides
  }) as CareerPlanetaryConditionResult;
}

function natal(options: {
  readonly conditions?: readonly CareerPlanetaryConditionResult[];
  readonly structural?: CareerNatalAnalysis['structural']['evidence'];
  readonly relationships?: ReturnType<typeof interpretCareerLordRelationship>[];
  readonly evidence?: readonly WeightedReasoningEvidence[];
} = {}): CareerNatalAnalysis {
  const structuralEvidence = options.structural ?? [c4Evidence('C4-ONE')];
  const weightedEvidence = options.evidence ?? [];
  const structural: CareerStructuralReasoning = Object.freeze({
    direction: 'SUPPORT',
    strength: 'STRONG',
    primarySupport: 0,
    primaryChallenge: 0,
    supportingSupport: 0,
    supportingChallenge: 0,
    challengingSupport: 0,
    challengingChallenge: 0,
    mixedWeight: 0,
    evidence: structuralEvidence,
    primaryEvidenceIds: Object.freeze([]),
    supportingEvidenceIds: Object.freeze([]),
    challengingEvidenceIds: Object.freeze([]),
    conflicts: Object.freeze([]),
    statement: 'Synthetic existing C4 source.'
  });
  return createCareerNatalAnalysis({
    structural,
    relevance: Object.freeze([]),
    condition: options.conditions ?? [condition()],
    lordRelationships: options.relationships ?? [
      interpretCareerLordRelationship(BASE_RELATIONSHIP, structuralEvidence[0]?.id)
    ].filter(relationship => relationship.sourceOccurrenceId !== undefined),
    direction: 'SUPPORT',
    strength: 'STRONG',
    evidence: weightedEvidence,
    conflicts: Object.freeze([]),
    reasoningTrace: buildReasoningTrace(weightedEvidence)
  });
}

function completeAspectTrace(planet = Planet.MERCURY) {
  return {
    planet,
    calculationContext: {
      zodiac: 'SIDEREAL',
      ayanamsa: { status: 'UNKNOWN' },
      houseSystem: { status: 'UNKNOWN' },
      engineVersion: 'synthetic',
      aspectSource: 'natalGrahaDrishti',
      aspectComputationMethod: 'UNKNOWN'
    },
    intrinsicStrength: {},
    structuralRelationships: {
      exchanges: [],
      exchangeAvailability: { status: 'UNAVAILABLE' },
      relationshipEvidence: []
    },
    environmentalInfluence: {
      beneficAspectSources: [],
      maleficAspectSources: [],
      mixedAspectSources: [],
      unassessedAspectSources: [],
      coLocatedPlanets: []
    },
    evidenceAvailability: {
      status: 'FULL',
      factors: {
        dignity: { status: 'AVAILABLE' },
        combustion: { status: 'AVAILABLE' },
        motion: { status: 'AVAILABLE' },
        shadbala: { status: 'UNAVAILABLE' },
        ownedHouses: { status: 'UNAVAILABLE' },
        occupiedHouse: { status: 'UNAVAILABLE' },
        aspectSources: { status: 'AVAILABLE' },
        coLocationByHouseSign: { status: 'UNAVAILABLE' },
        angularSeparation: { status: 'UNAVAILABLE' },
        relationships: { status: 'UNAVAILABLE' },
        yogas: { status: 'UNAVAILABLE' }
      },
      missingFactors: []
    },
    diagnostics: []
  } as PlanetaryInfluenceTrace;
}

function crossAscendantInput(ascendantIndex: number): CareerNatalAnalysis {
  const signs = Object.values(Sign) as Sign[];
  const planets = Object.values(Planet);
  const careerHouses = [...new Set([
    ...CAREER_HOUSE_PORTFOLIO.primary,
    ...CAREER_HOUSE_PORTFOLIO.supporting,
    ...CAREER_HOUSE_PORTFOLIO.challenging
  ])].sort((first, second) => first - second);
  const houseLord = (house: number) =>
    SIGN_LORDSHIP[signs[(ascendantIndex + house - 1) % signs.length]];
  const planetHouse = new Map<Planet, number>(
    planets.map((planet, index) => [planet, (index * 5 + ascendantIndex * 3) % 12 + 1])
  );
  const context: CareerHouseRelationshipContext = {
    getHouseLord: houseLord,
    getHouseOccupants: house => planets.filter(planet => planetHouse.get(planet) === house),
    getPlanetHouse: planet => planetHouse.get(planet),
    lordAspectsLord: () => false,
    lordAspectsHouse: () => false
  };
  const relationshipByKey = new Map<string, CareerHouseRelationship>();
  for (let firstIndex = 0; firstIndex < careerHouses.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < careerHouses.length; secondIndex += 1) {
      const firstHouse = careerHouses[firstIndex];
      const secondHouse = careerHouses[secondIndex];
      for (const relationship of detectCareerHouseRelationships(context, firstHouse, secondHouse)) {
        relationshipByKey.set(careerHouseRelationshipKey(relationship), relationship);
      }
    }
  }
  const relationships = [...relationshipByKey.values()].sort((first, second) =>
    careerHouseRelationshipKey(first).localeCompare(careerHouseRelationshipKey(second))
  );
  const structural = relationships.map((relationship, index) => {
    const semantic = interpretCareerHouseRelationships([relationship])[0];
    const role = semantic.relevance === 'PRIMARY' || semantic.relevance === 'SUPPORTING' ||
      semantic.relevance === 'CHALLENGING' || semantic.relevance === 'MIXED'
      ? semantic.relevance
      : 'MODIFIER';
    return Object.freeze({
      id: `ASC-${ascendantIndex}-C4-${index}`,
      relationship,
      semantic,
      role,
      direction: semantic.effect,
      weight: 3,
      statement: semantic.statement
    });
  });
  const conditionPlanets = [...new Set(relationships.flatMap(relationship =>
    [relationship.lordA, relationship.lordB].filter((planet): planet is Planet => planet !== undefined)
  ))].sort((first, second) => String(first).localeCompare(String(second)));
  const dignityValues = ['EXALTED', 'DEBILITATED', 'NEUTRAL_SIGN'] as const;
  const combustionValues = ['COMBUST', 'NOT_COMBUST', 'NOT_APPLICABLE'] as const;
  const conditions = conditionPlanets.map((planet, index) => {
    const dignity = dignityValues[(index + ascendantIndex) % dignityValues.length];
    const combustion = combustionValues[(index * 2 + ascendantIndex) % combustionValues.length];
    const positiveFactors = dignity === 'EXALTED'
      ? [{ type: 'DIGNITY' as const, effect: 'SUPPORT' as const, statement: 'Existing dignity factor.' }]
      : [];
    const negativeFactors = [
      ...(dignity === 'DEBILITATED'
        ? [{ type: 'DIGNITY' as const, effect: 'CHALLENGE' as const, statement: 'Existing dignity factor.' }]
        : []),
      ...(combustion === 'COMBUST'
        ? [{ type: 'COMBUSTION' as const, effect: 'CHALLENGE' as const, statement: 'Existing combustion factor.' }]
        : [])
    ];
    return condition({
      planet,
      relevance: 'PRIMARY',
      dignity,
      affliction: 'NONE',
      motion: (index + ascendantIndex) % 2 === 0 ? 'DIRECT' : 'RETROGRADE',
      combustion: combustion === 'NOT_APPLICABLE' ? 'NOT_COMBUST' : combustion,
      combustionAssessment: {
        planet,
        category: combustion,
        separationDegrees: combustion === 'NOT_APPLICABLE' ? 0 : 4,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      },
      positiveFactors,
      negativeFactors,
      planetaryInfluenceTrace: completeAspectTrace(planet)
    });
  });
  const lordRelationships = relationships.map((relationship, index) =>
    interpretCareerLordRelationship(relationship, structural[index].id)
  );
  return natal({ structural, relationships: lordRelationships, conditions });
}

describe('Career natal foundation normalization', () => {
  it('keeps known combustion visible while no C11 modifier application is claimed', () => {
    const c6 = condition({
      planetaryInfluenceTrace: completeAspectTrace()
    });
    const foundation = normalizeCareerNatalFoundation(natal({ conditions: [c6] }));
    const planet = foundation.planets.find(item => item.planet === Planet.MERCURY)!;
    const combustion = planet.assessments.find(item => item.dimension === 'combustion')!;
    const modifier = planet.modifiers.find(item => item.dimension === 'combustion')!;
    const dignity = planet.assessments.find(item => item.dimension === 'dignity')!;

    expect(combustion.state).toBe('ASSESSED_NEGATIVE');
    expect(combustion.detected).toBe('DETECTED');
    expect(modifier.conditionRelevance).toBe('RELEVANT_CONDITION');
    expect(modifier.eligible).toBe('NOT_ASSESSED');
    expect(modifier.applied).toBe('NOT_ASSESSED');
    expect(modifier.diagnosticCodes).not.toContain('C6_CONDITION_APPLICATION_NOT_LINKED_TO_C11');
    expect(dignity.state).toBe('ASSESSED_POSITIVE');
    expect(foundation.coverage.status).toBe('FULL');
  });

  it('keeps an explicitly non-combust assessment distinct from missing combustion', () => {
    const notCombust = condition({
      combustion: 'NOT_COMBUST',
      combustionAssessment: {
        planet: Planet.MERCURY,
        category: 'NOT_COMBUST',
        separationDegrees: 18,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      },
      negativeFactors: Object.freeze([]),
      planetaryInfluenceTrace: completeAspectTrace()
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [notCombust] }));
    const assessment = result.planets[0].assessments.find(item => item.dimension === 'combustion')!;

    expect(assessment.state).toBe('ASSESSED_NEUTRAL');
    expect(assessment.detected).toBe('NOT_DETECTED');
    expect(assessment.value).toBe('NOT_COMBUST');
  });

  it('preserves combustion not-applicable separately and excludes it from coverage', () => {
    const notApplicable = condition({
      combustion: 'NOT_COMBUST',
      combustionAssessment: {
        planet: Planet.MERCURY,
        category: 'NOT_APPLICABLE',
        separationDegrees: 0,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      },
      positiveFactors: Object.freeze([
        Object.freeze({ type: 'DIGNITY', effect: 'SUPPORT', statement: 'Existing dignity factor.' })
      ]),
      negativeFactors: Object.freeze([])
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [notApplicable] }));
    const combustion = result.planets[0].assessments.find(item => item.dimension === 'combustion')!;

    expect(combustion.value).toBe('NOT_APPLICABLE');
    expect(combustion.state).toBe('NOT_ASSESSED');
    expect(combustion.detected).toBe('NOT_ASSESSED');
    expect(combustion.requiredForCoverage).toBe(false);
    expect(combustion.sourceCoverage).toBe('NOT_APPLICABLE');
    expect(result.coverage.requiredAssessmentCount).toBe(3);
  });

  it('keeps unknown and not-assessed sources apart, and rejects conflicting source facts', () => {
    const missingTrace = condition();
    const missingCombustion = condition({
      combustion: undefined as unknown as CareerPlanetaryConditionResult['combustion'],
      combustionAssessment: undefined,
      negativeFactors: Object.freeze([])
    });
    const unknownCombustion = condition({
      combustion: 'UNAVAILABLE',
      combustionAssessment: undefined,
      negativeFactors: Object.freeze([])
    });
    const malformed = condition({
      combustion: 'NOT_COMBUST',
      combustionAssessment: {
        planet: Planet.MERCURY,
        category: 'COMBUST',
        separationDegrees: 4,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      }
    });
    const missing = normalizeCareerNatalFoundation(natal({ conditions: [missingTrace] }));
    const missingValue = normalizeCareerNatalFoundation(natal({ conditions: [missingCombustion] }));
    const unknown = normalizeCareerNatalFoundation(natal({ conditions: [unknownCombustion] }));
    const invalid = normalizeCareerNatalFoundation(natal({ conditions: [malformed] }));

    expect(missing.planets[0].assessments.find(item => item.dimension === 'pressure')?.state)
      .toBe('NOT_ASSESSED');
    expect(missingValue.planets[0].assessments.find(item => item.dimension === 'combustion')?.state)
      .toBe('NOT_ASSESSED');
    expect(unknown.planets[0].assessments.find(item => item.dimension === 'combustion')?.state)
      .toBe('UNKNOWN');
    expect(invalid.planets[0].assessments.find(item => item.dimension === 'combustion')?.state)
      .toBe('INVALID');
    expect(invalid.planets[0].assessments.find(item => item.dimension === 'combustion')).toMatchObject({
      detected: 'INVALID',
      effect: 'UNAVAILABLE',
      reportedValue: 'NOT_COMBUST'
    });
    expect(invalid.diagnostics).toContain('NATAL_FOUNDATION_CONFLICTING_CONDITION_FACT');
  });

  it('preserves known aspect findings with partial source coverage', () => {
    const trace: PlanetaryInfluenceTrace = {
      ...completeAspectTrace(),
      environmentalInfluence: {
        ...completeAspectTrace().environmentalInfluence,
        maleficAspectSources: [{
          targetPlanet: Planet.MERCURY,
          naturalNature: 'MALEFIC',
          occurrenceId: 'C6-PARTIAL-MALEFIC-OCCURRENCE'
        } as PlanetaryInfluenceTrace['environmentalInfluence']['maleficAspectSources'][number]]
      },
      evidenceAvailability: {
        ...completeAspectTrace().evidenceAvailability,
        factors: {
          ...completeAspectTrace().evidenceAvailability.factors,
          aspectSources: { status: 'PARTIAL' }
        }
      }
    };
    const partial = condition({
      planetaryInfluenceTrace: trace,
      negativeFactors: Object.freeze([
        Object.freeze({ type: 'COMBUSTION', effect: 'CHALLENGE', statement: 'Existing combustion factor.' }),
        Object.freeze({ type: 'MALEFIC_PRESSURE', effect: 'CHALLENGE', statement: 'Existing pressure factor.' })
      ])
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [partial] }));
    const pressure = result.planets[0].assessments.find(item => item.dimension === 'pressure')!;

    expect(pressure.state).toBe('ASSESSED_NEGATIVE');
    expect(pressure.detected).toBe('DETECTED');
    expect(pressure.sourceCoverage).toBe('PARTIAL');
    expect(pressure.sourceOccurrenceIds).toEqual(['C6-PARTIAL-MALEFIC-OCCURRENCE']);
    expect(result.coverage.incompleteSourceAssessmentCount).toBe(1);
    expect(result.coverage.status).toBe('PARTIAL');
  });

  it('marks affected dimensions invalid when producer factor collections are malformed', () => {
    const malformed = condition({
      positiveFactors: 'malformed' as unknown as CareerPlanetaryConditionResult['positiveFactors']
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [malformed] }));
    const assessments = result.planets[0].assessments;

    expect(assessments.find(item => item.dimension === 'dignity')?.state).toBe('INVALID');
    expect(assessments.find(item => item.dimension === 'combustion')?.state).toBe('INVALID');
    expect(assessments.find(item => item.dimension === 'pressure')?.state).toBe('INVALID');
    expect(result.diagnostics).toContain('NATAL_FOUNDATION_INVALID_CONDITION');
  });

  it('preserves partial affliction as an assessed condition outside required coverage', () => {
    const partialAffliction = condition({
      affliction: 'MODERATE',
      negativeFactors: Object.freeze([
        Object.freeze({ type: 'AFFLICTION', effect: 'CHALLENGE', statement: 'Existing affliction factor.' }),
        Object.freeze({ type: 'COMBUSTION', effect: 'CHALLENGE', statement: 'Existing combustion factor.' })
      ])
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [partialAffliction] }));
    const planet = result.planets[0];

    expect(planet.assessments.find(item => item.dimension === 'affliction')?.state).toBe('ASSESSED_NEGATIVE');
    expect(planet.assessments.find(item => item.dimension === 'affliction')?.requiredForCoverage).toBe(false);
    expect(result.coverage.requiredAssessmentCount).toBe(4);
    expect(result.coverage.assessedDimensionCount).toBe(3);
    expect(result.coverage.status).toBe('PARTIAL');
  });

  it('normalizes benefic aspect support as condition context, not mitigation', () => {
    const trace: PlanetaryInfluenceTrace = {
      ...completeAspectTrace(),
      environmentalInfluence: {
        ...completeAspectTrace().environmentalInfluence,
        beneficAspectSources: [{
          targetPlanet: Planet.MERCURY,
          naturalNature: 'BENEFIC',
          occurrenceId: 'C6-BENEFIC-OCCURRENCE'
        } as PlanetaryInfluenceTrace['environmentalInfluence']['beneficAspectSources'][number]]
      }
    };
    const supported = condition({
      planetaryInfluenceTrace: trace,
      positiveFactors: Object.freeze([
        Object.freeze({ type: 'DIGNITY', effect: 'SUPPORT', statement: 'Existing dignity factor.' }),
        Object.freeze({ type: 'BENEFIC_SUPPORT', effect: 'SUPPORT', statement: 'Existing benefic support factor.' })
      ])
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [supported] }));
    const support = result.planets[0].assessments.find(item => item.dimension === 'beneficSupport')!;

    expect(support.state).toBe('ASSESSED_POSITIVE');
    expect(support.sourceOccurrenceIds).toEqual(['C6-BENEFIC-OCCURRENCE']);
    expect(support.sourceReference.producer).toBe('C6');
  });

  it('keeps detected conditions unrelated and ineligible outside their declared scope', () => {
    const unrelated = condition({
      relevance: 'NEUTRAL',
      dignity: 'NEUTRAL_SIGN',
      affliction: 'NONE',
      motion: 'DIRECT',
      combustion: 'COMBUST',
      positiveFactors: Object.freeze([]),
      negativeFactors: Object.freeze([]),
      planetaryInfluenceTrace: completeAspectTrace()
    });
    const result = normalizeCareerNatalFoundation(natal({ conditions: [unrelated] }));
    const dignity = result.planets[0].modifiers.find(item => item.dimension === 'dignity')!;

    expect(dignity.detected).toBe('DETECTED');
    expect(dignity.conditionRelevance).toBe('NOT_RELEVANT');
    expect(dignity.eligible).toBe('NOT_ASSESSED');
    expect(dignity.applied).toBe('NOT_ASSESSED');
    const combustion = result.planets[0].modifiers.find(item => item.dimension === 'combustion')!;
    expect(combustion.detected).toBe('DETECTED');
    expect(combustion.conditionRelevance).toBe('NOT_RELEVANT');
    expect(combustion.eligible).toBe('NOT_ASSESSED');
    expect(result.coverage.applicablePlanetCount).toBe(1);
  });

  it('diagnoses missing relationship sources and preserves weighted evidence identities separately', () => {
    const missingSource = interpretCareerLordRelationship(BASE_RELATIONSHIP);
    const unresolvedSource = interpretCareerLordRelationship(BASE_RELATIONSHIP, 'MISSING-C4-SOURCE');
    const inconsistentLord = {
      ...interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-ONE'),
      lordA: Planet.SATURN
    };
    const missing = normalizeCareerNatalFoundation(natal({
      structural: [],
      relationships: [missingSource]
    }));
    const unresolved = normalizeCareerNatalFoundation(natal({
      structural: [],
      relationships: [unresolvedSource],
      evidence: [{
        identityKey: 'UNRESOLVED-CORRELATION',
        evidenceId: 'WEIGHTED-OCCURRENCE',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 3,
        statement: 'Existing weighted source.',
        relatedEvidenceIds: [],
        sourceIds: ['MISSING-C4-SOURCE']
      }, {
        identityKey: 'INVALID-WEIGHTED-SOURCE',
        evidenceId: 'INVALID-WEIGHTED-OCCURRENCE',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 3,
        statement: 'Malformed weighted source.',
        relatedEvidenceIds: [],
        sourceIds: ['']
      }]
    }));
    const inconsistent = normalizeCareerNatalFoundation(natal({
      structural: [c4Evidence('C4-ONE')],
      relationships: [inconsistentLord]
    }));

    expect(missing.diagnostics).toContain('NATAL_FOUNDATION_MISSING_RELATIONSHIP_SOURCE');
    expect(unresolved.diagnostics).toContain('NATAL_FOUNDATION_DANGLING_RELATIONSHIP_SOURCE');
    expect(unresolved.diagnostics).toContain('NATAL_FOUNDATION_INVALID_WEIGHTED_EVIDENCE');
    expect(inconsistent.diagnostics).toContain('NATAL_FOUNDATION_INVALID_RELATIONSHIP');
    expect(unresolved.evidenceCorrelationGroups).toContainEqual(expect.objectContaining({
      identityKey: 'UNRESOLVED-CORRELATION',
      occurrences: [expect.objectContaining({
        occurrenceId: 'WEIGHTED-OCCURRENCE',
        sourceOccurrenceIds: ['MISSING-C4-SOURCE']
      })]
    }));
  });

  it('keeps relevant planets with absent condition records in coverage and reports unknown relevance separately', () => {
    const relevantWithoutCondition = normalizeCareerNatalFoundation(natal({
      conditions: [],
      structural: [c4Evidence('C4-RELEVANT')]
    }));
    const unknownRelevance = normalizeCareerNatalFoundation(natal({
      conditions: [condition()],
      structural: [],
      relationships: []
    }));

    expect(relevantWithoutCondition.coverage.applicablePlanetCount).toBe(1);
    expect(relevantWithoutCondition.coverage.requiredAssessmentCount).toBe(4);
    expect(relevantWithoutCondition.coverage.assessedDimensionCount).toBe(0);
    expect(relevantWithoutCondition.planets[0].relevance).toBe('RELEVANT');
    expect(relevantWithoutCondition.planets[0].assessments
      .filter(item => item.dimension !== 'relationships').every(item =>
      item.state === 'NOT_ASSESSED'
    )).toBe(true);
    expect(unknownRelevance.coverage.applicablePlanetCount).toBe(0);
    expect(unknownRelevance.coverage.requiredAssessmentCount).toBe(0);
    expect(unknownRelevance.coverage.unknownRelevancePlanetCount).toBe(1);
    expect(unknownRelevance.planets[0].relevance).toBe('UNKNOWN');
  });

  it('classifies relationship source integrity and consumes only valid occurrences', () => {
    const conflictingRelationship: CareerHouseRelationship = {
      ...BASE_RELATIONSHIP,
      type: 'LORD_IN_HOUSE',
      houseB: 11,
      reason: 'Different existing C4 relationship.'
    };
    const duplicateOne = interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-DUPLICATE');
    const duplicateTwo = interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-DUPLICATE');
    const relationshipInput = [
      interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-VALID'),
      interpretCareerLordRelationship(BASE_RELATIONSHIP),
      interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-MISSING'),
      interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-CONFLICT'),
      duplicateOne,
      duplicateTwo
    ];
    const result = normalizeCareerNatalFoundation(natal({
      structural: [
        c4Evidence('C4-VALID'),
        c4Evidence('C4-DUPLICATE'),
        c4Evidence('C4-CONFLICT', conflictingRelationship)
      ],
      relationships: relationshipInput
    }));
    const planet = result.planets.find(item => item.planet === Planet.MERCURY)!;
    const statuses = new Set(planet.relationships.map(item => item.sourceStatus));
    const invalidRelationshipAssessments = planet.assessments.filter(item =>
      item.dimension === 'relationships' &&
      item.sourceOccurrenceIds.includes('C4-CONFLICT')
    );

    expect(statuses).toEqual(new Set(['VALID', 'MISSING', 'DANGLING', 'CONFLICTING', 'DUPLICATE']));
    expect(invalidRelationshipAssessments.length).toBeGreaterThan(0);
    expect(invalidRelationshipAssessments.every(item =>
      item.state === 'INVALID' && item.detected === 'INVALID' && item.effect === 'UNAVAILABLE'
    )).toBe(true);
    expect(result.diagnostics).toContain('NATAL_FOUNDATION_CONFLICTING_RELATIONSHIP_SOURCE');
    expect(result.diagnostics).toContain('NATAL_FOUNDATION_DUPLICATE_RELATIONSHIP_SOURCE');
    expect(result.themes).toEqual([]);
  });

  it('retains multiple lordships and correlated evidence occurrences without collapsing them', () => {
    const secondRelationship: CareerHouseRelationship = Object.freeze({
      ...BASE_RELATIONSHIP,
      type: 'LORD_IN_HOUSE',
      houseA: 10,
      houseB: 11,
      reason: 'Second existing relationship.'
    });
    const first = c4Evidence('C4-ONE');
    const second = Object.freeze({
      ...c4Evidence('C4-TWO', secondRelationship),
      direction: 'CHALLENGE' as const,
      role: 'CHALLENGING' as const
    });
    const weighted = (
      evidenceId: string,
      sourceId: string,
      direction: WeightedReasoningEvidence['direction'] = 'SUPPORT'
    ): WeightedReasoningEvidence => ({
      identityKey: 'CORRELATED-SEMANTIC-IDENTITY',
      evidenceId,
      layer: 'PRIMARY_PROMISE',
      direction,
      strength: 'STRONG',
      priority: 1,
      weight: 3,
      statement: 'Existing weighted occurrence.',
      relatedEvidenceIds: [],
      sourceIds: [sourceId]
    });
    const relationships = [
      interpretCareerLordRelationship(BASE_RELATIONSHIP, first.id),
      interpretCareerLordRelationship(secondRelationship, second.id)
    ];
    const structural: CareerNatalAnalysis['structural']['evidence'] = [first, second];
    const foundation = normalizeCareerNatalFoundation(natal({
      structural,
      relationships,
      evidence: [
        weighted('WEIGHT-ONE', first.id),
        weighted('WEIGHT-TWO', second.id, 'CHALLENGE')
      ]
    }));
    const planet = foundation.planets.find(item => item.planet === Planet.MERCURY)!;

    expect(planet.relationships.map(item => item.sourceOccurrenceId)).toEqual([
      'C4-ONE', 'C4-ONE', 'C4-TWO', 'C4-TWO'
    ]);
    expect(planet.relationships.map(item => item.house)).toEqual([10, 6, 10, 11]);
    expect(planet.evidenceOccurrences.map(item => item.occurrenceId)).toEqual(['C4-ONE', 'C4-TWO']);
    expect(planet.evidenceOccurrences.map(item => item.direction)).toEqual(['SUPPORT', 'CHALLENGE']);
    expect(planet.evidenceOccurrences.map(item => item.role)).toEqual(['PRIMARY', 'CHALLENGING']);
    expect(planet.evidenceOccurrences.map(item => item.correlationIdentityKeys)).toEqual([
      ['CORRELATED-SEMANTIC-IDENTITY'],
      ['CORRELATED-SEMANTIC-IDENTITY']
    ]);
    expect(foundation.evidenceOccurrences).toHaveLength(2);
    expect(foundation.evidenceCorrelationGroups).toContainEqual(expect.objectContaining({
      identityKey: 'CORRELATED-SEMANTIC-IDENTITY',
      occurrences: [
        expect.objectContaining({
          occurrenceId: 'WEIGHT-ONE',
          sourceOccurrenceIds: ['C4-ONE'],
          direction: 'SUPPORT',
          statement: 'Existing weighted occurrence.'
        }),
        expect.objectContaining({
          occurrenceId: 'WEIGHT-TWO',
          sourceOccurrenceIds: ['C4-TWO'],
          direction: 'CHALLENGE',
          statement: 'Existing weighted occurrence.'
        })
      ]
    }));
  });

  it('deduplicates identical records and rejects conflicting identities', () => {
    const secondRelationship: CareerHouseRelationship = {
      ...BASE_RELATIONSHIP,
      type: 'LORD_IN_HOUSE',
      houseB: 11,
      reason: 'Conflicting identity variant.'
    };
    const weighted: WeightedReasoningEvidence = {
      identityKey: 'DUPLICATE-CORRELATION',
      evidenceId: 'WEIGHT-DUPLICATE',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 3,
      statement: 'Identical weighted occurrence.',
      relatedEvidenceIds: [],
      sourceIds: ['C4-ONE']
    };
    const deduplicated = normalizeCareerNatalFoundation(natal({
      structural: [c4Evidence('C4-ONE'), c4Evidence('C4-ONE')],
      conditions: [condition(), condition()],
      evidence: [weighted, weighted]
    }));
    const conflictedCondition = condition({
      combustion: 'NOT_COMBUST',
      combustionAssessment: {
        planet: Planet.MERCURY,
        category: 'NOT_COMBUST',
        separationDegrees: 18,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      },
      negativeFactors: Object.freeze([])
    });
    const conflicted = normalizeCareerNatalFoundation(natal({
      structural: [
        c4Evidence('C4-CONFLICT'),
        c4Evidence('C4-CONFLICT', secondRelationship)
      ],
      conditions: [condition(), conflictedCondition],
      relationships: [interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-CONFLICT')],
      evidence: [
        weighted,
        { ...weighted, statement: 'Conflicting weighted occurrence.' }
      ]
    }));

    expect(deduplicated.evidenceOccurrences).toHaveLength(1);
    expect(deduplicated.evidenceCorrelationGroups[0].occurrences).toHaveLength(1);
    expect(deduplicated.diagnostics).toEqual([]);
    expect(conflicted.diagnostics).toEqual([
      'NATAL_FOUNDATION_CONFLICTING_CONDITION',
      'NATAL_FOUNDATION_CONFLICTING_STRUCTURAL_EVIDENCE',
      'NATAL_FOUNDATION_CONFLICTING_WEIGHTED_EVIDENCE',
      'NATAL_FOUNDATION_CONFLICTING_RELATIONSHIP_SOURCE'
    ].sort());
    expect(conflicted.evidenceOccurrences).toEqual([]);
    expect(conflicted.planets.find(item => item.planet === Planet.MERCURY)?.relevance)
      .toBe('UNKNOWN');
    expect(conflicted.planets.find(item => item.planet === Planet.MERCURY)?.assessments
      .every(item => item.state === 'INVALID')).toBe(true);
  });

  it('produces identical semantic output and diagnostics for reversed unordered inputs', () => {
    const secondRelationship: CareerHouseRelationship = {
      ...BASE_RELATIONSHIP,
      type: 'LORD_IN_HOUSE',
      houseB: 11,
      reason: 'Independent rule occurrence.'
    };
    const structural = [
      c4Evidence('C4-ONE'),
      c4Evidence('C4-CONFLICT'),
      c4Evidence('C4-CONFLICT', secondRelationship),
      c4Evidence('C4-TWO', secondRelationship)
    ];
    const weightedEvidence: WeightedReasoningEvidence[] = [{
      identityKey: 'CONFLICTING-WEIGHTED-IDENTITY',
      evidenceId: 'WEIGHT-CONFLICT',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 3,
      statement: 'Weighted occurrence A.',
      relatedEvidenceIds: [],
      sourceIds: ['C4-ONE']
    }, {
      identityKey: 'CONFLICTING-WEIGHTED-IDENTITY',
      evidenceId: 'WEIGHT-CONFLICT',
      layer: 'PRIMARY_PROMISE',
      direction: 'CHALLENGE',
      strength: 'STRONG',
      priority: 1,
      weight: 2,
      statement: 'Weighted occurrence B.',
      relatedEvidenceIds: [],
      sourceIds: ['C4-TWO']
    }];
    const firstCondition = condition();
    const conflictingCondition = condition({
      combustion: 'NOT_COMBUST',
      combustionAssessment: {
        planet: Planet.MERCURY,
        category: 'NOT_COMBUST',
        separationDegrees: 18,
        appliedOrbDegrees: null,
        deepOrbDegrees: null,
        retrograde: false,
        ruleVersion: 'existing-rule',
        provenance: 'engine'
      },
      negativeFactors: Object.freeze([])
    });
    const input = natal({
      structural,
      conditions: [firstCondition, conflictingCondition],
      relationships: [
        interpretCareerLordRelationship(BASE_RELATIONSHIP, 'C4-ONE'),
        interpretCareerLordRelationship(secondRelationship, 'C4-TWO')
      ],
      evidence: weightedEvidence
    });
    const reversed = {
      ...input,
      structural: {
        ...input.structural,
        evidence: [...input.structural.evidence].reverse()
      },
      condition: [...input.condition].reverse(),
      lordRelationships: [...input.lordRelationships].reverse(),
      evidence: [...input.evidence].reverse()
    };

    const forwardResult = normalizeCareerNatalFoundation(input);
    const reversedResult = normalizeCareerNatalFoundation(reversed);
    expect(reversedResult).toEqual(forwardResult);
    expect(forwardResult.diagnostics).toEqual([...forwardResult.diagnostics].sort());
  });

  it.each((Object.values(Sign) as Sign[]).map((sign, index) => ({ sign, index })))(
    'resolves dynamic career lordships and normalizes conditions for %s ascendant',
    ({ sign, index }) => {
      const input = crossAscendantInput(index);
      const signs = Object.values(Sign) as Sign[];
      const houseLord = (house: number) =>
        SIGN_LORDSHIP[signs[(index + house - 1) % signs.length]];
      const expectedCareerHouses = [
        ...CAREER_HOUSE_PORTFOLIO.primary,
        ...CAREER_HOUSE_PORTFOLIO.supporting,
        ...CAREER_HOUSE_PORTFOLIO.challenging
      ];
      const foundation = normalizeCareerNatalFoundation(input);

      expect(sign).toBe(signs[index]);
      expect(input.structural.evidence.length).toBeGreaterThan(0);
      expect(input.structural.evidence.every(item =>
        item.relationship.lordA === houseLord(item.relationship.houseA) &&
        item.relationship.lordB === houseLord(item.relationship.houseB)
      )).toBe(true);
      expect(input.condition.map(item => item.planet)).toEqual(
        [...new Set(input.condition.map(item => item.planet))].sort((first, second) =>
          String(first).localeCompare(String(second))
        )
      );
      expect(expectedCareerHouses.every(house => houseLord(house) !== undefined)).toBe(true);
      expect(foundation.planets.every(item => item.relevance === 'RELEVANT')).toBe(true);
      expect(foundation.planets.flatMap(item => item.relationships)
        .every(item => item.sourceStatus === 'VALID')).toBe(true);
      expect(foundation.coverage.status).toBe('FULL');
      expect(normalizeCareerNatalFoundation(input)).toEqual(foundation);
    }
  );

  it('isolates the foundation to its D1 inputs and is deterministic', () => {
    const input = {
      ...natal(),
      d10: {
        condition: [condition({ planet: Planet.MARS, combustion: 'DEEP_COMBUST' })]
      }
    };
    const first = normalizeCareerNatalFoundation(input);
    const second = normalizeCareerNatalFoundation(input);

    expect(first.scope).toBe('D1');
    expect(first.planets.some(item => item.planet === Planet.MARS)).toBe(false);
    expect(JSON.stringify(first)).toBe(JSON.stringify(second));
  });

  it('rejects malformed top-level input without converting it into negative evidence', () => {
    const result = normalizeCareerNatalFoundation({ condition: 'not-an-array' });
    expect(result.status).toBe('INVALID');
    expect(result.coverage.status).toBe('INVALID');
    expect(result.diagnostics).toContain('NATAL_FOUNDATION_MALFORMED_INPUT');
    expect(result.planets).toEqual([]);
  });
});
