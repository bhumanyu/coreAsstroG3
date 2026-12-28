import { describe, expect, it } from 'vitest';
import { Planet } from '../../../../types';
import type { CareerPlanetaryConditionResult } from '../../careerPlanetaryCondition';
import { createCareerNatalAnalysis, type CareerNatalAnalysis } from '../../careerNatalAnalysis';
import { interpretCareerLordRelationship } from '../../careerLordRelationshipSemantics';
import { interpretCareerHouseRelationships } from '../../careerHouseRelationshipSemantics';
import type { CareerHouseRelationship } from '../../careerHouseRelationship';
import type { CareerStructuralReasoning } from '../../careerStructuralReasoning';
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
  return Object.freeze({
    planet: Planet.MERCURY,
    relevance: 'PRIMARY',
    condition: 'MODERATE',
    dignity: 'EXALTED',
    affliction: 'UNAVAILABLE',
    motion: 'DIRECT',
    combustion: 'COMBUST',
    combustionAssessment: {
      planet: Planet.MERCURY,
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
  const structuralEvidence = options.structural ?? [];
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
    expect(modifier.eligible).toBe('ELIGIBLE');
    expect(modifier.applied).toBe('NOT_ASSESSED');
    expect(modifier.diagnosticCodes).toContain('C6_CONDITION_APPLICATION_NOT_LINKED_TO_C11');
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
    expect(invalid.diagnostics).toContain('NATAL_FOUNDATION_CONFLICTING_CONDITION_FACT');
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

  it('normalizes existing benefic aspect support as mitigation with its producer occurrence', () => {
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
    const mitigation = result.planets[0].assessments.find(item => item.dimension === 'mitigation')!;

    expect(mitigation.state).toBe('ASSESSED_POSITIVE');
    expect(mitigation.sourceOccurrenceIds).toEqual(['C6-BENEFIC-OCCURRENCE']);
    expect(mitigation.sourceReference.producer).toBe('C6');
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
    expect(dignity.relevant).toBe('UNRELATED');
    expect(dignity.eligible).toBe('INELIGIBLE');
    expect(dignity.applied).toBe('NOT_ASSESSED');
    const combustion = result.planets[0].modifiers.find(item => item.dimension === 'combustion')!;
    expect(combustion.detected).toBe('DETECTED');
    expect(combustion.relevant).toBe('UNRELATED');
    expect(combustion.eligible).toBe('INELIGIBLE');
    expect(result.coverage.applicablePlanetCount).toBe(0);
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
    expect(unresolved.diagnostics).toContain('NATAL_FOUNDATION_CONFLICTING_RELATIONSHIP_SOURCE');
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
