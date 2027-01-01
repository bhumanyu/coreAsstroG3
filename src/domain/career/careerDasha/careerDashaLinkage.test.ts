import { describe, expect, it } from 'vitest';
import { AspectType, Planet } from '../../../types';
import type {
  PlanetaryAspectInfluence
} from '../../../engine/planetaryInfluence/aspectInfluence';
import type {
  PlanetaryInfluenceTrace
} from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import { NATURAL_CLASSIFICATION_RULE_VERSION } from '../../../engine/planetaryStrength/drikBala';
import type { CareerPlanetaryRelevanceContext } from '../careerPlanetaryRelevance';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';
import { interpretCareerLordRelationships, type CareerLordRelationshipSourceInput } from '../careerLordRelationshipSemantics';
import type { CareerStructuralEvidence } from '../careerStructuralReasoning';
import type { CareerHouseRelationship } from '../careerHouseRelationship';
import type {
  CareerExpression,
  CareerExpressionEvidence,
  CareerExpressionMechanismProvenance
} from '../careerExpression';
import type { CareerPlanetaryConditionResult } from '../careerPlanetaryCondition';
import {
  CAREER_DASHA_LINKAGE_CATALOGUE_VERSION,
  CAREER_DASHA_LINKAGE_RULE_CATALOGUE
} from './careerDashaLinkageRules';
import type {
  CareerDashaLinkageApproval,
  CareerDashaLinkageRule
} from './careerDashaLinkageRules';
import type {
  AssessCareerDashaLinkageInput
} from './careerDashaLinkage';
import type {
  CareerLinkageC5FamilyAvailability
} from './careerDashaLinkageTypes';
import {
  assessCareerDashaLinkage,
  convergeCareerDashaEvidence
} from './careerDashaLinkage';

const COMPLETE_C5_FAMILY_AVAILABILITY: CareerLinkageC5FamilyAvailability = Object.freeze({
  lordship: 'AVAILABLE',
  occupancy: 'AVAILABLE',
  qualifiedAspect: 'AVAILABLE',
  yoga: 'AVAILABLE',
  naturalKaraka: 'AVAILABLE'
});

const PARTIAL_C5_FAMILY_AVAILABILITY: CareerLinkageC5FamilyAvailability = Object.freeze({
  lordship: 'PARTIAL',
  occupancy: 'PARTIAL',
  qualifiedAspect: 'AVAILABLE',
  yoga: 'PARTIAL',
  naturalKaraka: 'PARTIAL'
});

function context(
  planet: Planet,
  overrides: Partial<CareerPlanetaryRelevanceContext> = {}
): CareerPlanetaryRelevanceContext {
  return Object.freeze({
    planet,
    ruledHouses: Object.freeze([]),
    aspectsCareerHouse: Object.freeze([]),
    careerRelationshipPlanets: Object.freeze([]),
    careerYogaParticipation: false,
    naturalCareerKaraka: false,
    explicitCareerRelevant: false,
    careerHouseAspects: Object.freeze([]),
    careerAspectFeedAvailability: 'AVAILABLE',
    ...overrides
  });
}

const TEST_C4_RULE_ID = 'TEST_CAREER_DASHA_C4_RELATIONSHIP';
const TEST_C4_APPROVAL_REFERENCE = 'TEST_OWNER_RECEIPT_C4_RELATIONSHIP';
const TEST_APPROVAL_REGISTRY: readonly CareerDashaLinkageApproval[] = Object.freeze([
  Object.freeze({
    version: CAREER_DASHA_LINKAGE_CATALOGUE_VERSION,
    approvedRuleIds: Object.freeze([TEST_C4_RULE_ID]),
    approvalReference: TEST_C4_APPROVAL_REFERENCE,
    ownerId: 'TEST_CAREER_DOMAIN_OWNER',
    status: 'APPROVED',
    scope: `CAREER-DASHA-LINKAGE:${CAREER_DASHA_LINKAGE_CATALOGUE_VERSION}`
  })
]);

const TEST_APPROVED_C4_RULE_CATALOGUE: readonly CareerDashaLinkageRule[] =
  Object.freeze(CAREER_DASHA_LINKAGE_RULE_CATALOGUE.map(rule =>
    rule.source === 'C4' && rule.evidenceKind === 'RELATIONSHIP'
      ? Object.freeze({
          ...rule,
          ruleIds: Object.freeze([TEST_C4_RULE_ID]),
          classification: 'CHALLENGING' as const,
          approvalStatus: 'APPROVED' as const,
          approvalReference: TEST_C4_APPROVAL_REFERENCE
        })
      : rule
  ));

function approvedC4RuleOptions(): {
  ruleCatalogue: readonly CareerDashaLinkageRule[];
  approvalRegistry: readonly CareerDashaLinkageApproval[];
} {
  return {
    ruleCatalogue: TEST_APPROVED_C4_RULE_CATALOGUE,
    approvalRegistry: TEST_APPROVAL_REGISTRY
  };
}

function structuralEvidence(
  id: string,
  lordA: Planet,
  lordB: Planet
): CareerStructuralEvidence {
  const relationship = Object.freeze({
    type: 'COMMON_LORD' as const,
    houseA: 10,
    houseB: 2,
    lordA,
    lordB,
    reason: 'Existing C4 structural evidence'
  });
  const semantic = Object.freeze({
    relationship,
    relationshipType: 'COMMON_LORD' as const,
    relevance: 'MIXED' as const,
    effect: 'MIXED' as const,
    strength: 'MODERATE' as const,
    conditional: false,
    qualificationStatus: 'QUALIFIED',
    statement: 'Existing C4 relationship'
  });
  return Object.freeze({
    id,
    relationship,
    semantic,
    role: 'MIXED',
    direction: 'MIXED',
    weight: 1,
    statement: 'Existing C4 relationship'
  });
}

function c7Relationship(): CareerLordRelationshipSemantic {
  return Object.freeze({
    relationship: Object.freeze({
      type: 'COMMON_LORD',
      houseA: 10,
      houseB: 2,
      lordA: Planet.SATURN,
      lordB: Planet.JUPITER,
      reason: 'Existing relationship source data'
    }),
    relationshipType: 'COMMON_LORD',
    lordA: Planet.SATURN,
    lordB: Planet.JUPITER,
    lordARole: 'PRIMARY_LORD',
    lordBRole: 'SUPPORTING_LORD',
    relevance: 'MIXED',
    effect: 'MIXED',
    strength: 'MODERATE',
    conditional: false,
    qualificationStatus: 'QUALIFIED',
    statement: 'Existing C7 relationship'
  });
}

function c8Expression(
  evidence: readonly CareerExpressionEvidence[],
  sourceMechanismProvenance?: CareerExpressionMechanismProvenance
): CareerExpression {
  return Object.freeze({
    mode: 'LEADERSHIP',
    direction: 'SUPPORTED',
    strength: 'STRONG',
    evidence: Object.freeze([...evidence]),
    supportingEvidenceIds: Object.freeze(evidence.map(item => item.id)),
    statement: 'Leadership expression',
    conditional: false,
    ...(sourceMechanismProvenance ? { sourceMechanismProvenance } : {})
  });
}

function c6Condition(
  planet: Planet,
  assessment: NonNullable<CareerPlanetaryConditionResult['assessment']>
): CareerPlanetaryConditionResult {
  return Object.freeze({
    planet,
    relevance: 'PRIMARY',
    condition: 'UNAVAILABLE',
    dignity: 'UNAVAILABLE',
    affliction: 'UNAVAILABLE',
    motion: 'UNKNOWN',
    combustion: 'UNAVAILABLE',
    positiveFactors: Object.freeze([]),
    negativeFactors: Object.freeze([]),
    relatedPlanets: Object.freeze([]),
    conditional: false,
    assessment,
    assessmentDetails: Object.freeze({
      status: assessment,
      missingFactors: Object.freeze([])
    }),
    statement: 'Condition completeness fixture'
  });
}

function c6ConditionWithDuplicateSourceIds(planet: Planet): CareerPlanetaryConditionResult {
  const aspect: PlanetaryAspectInfluence = Object.freeze({
    occurrenceId: 'C6_DUPLICATE_SOURCE_OCCURRENCE',
    sourcePlanet: Planet.MARS,
    targetPlanet: planet,
    aspectType: AspectType.FULL_7TH,
    geometricValidation: 'PRODUCER_ASSERTED',
    sourceNature: 'UNASSESSED',
    classificationBasis: Object.freeze({
      naturalRule: 'NATURAL_BENEFIC_TABLE',
      functionalSource: 'NONE',
      consumedBy: Object.freeze([])
    }),
    naturalClassificationProvenance: Object.freeze({
      ruleVersion: NATURAL_CLASSIFICATION_RULE_VERSION,
      inputs: Object.freeze({
        rule: 'NATURAL_BENEFIC_TABLE',
        planet: Planet.MARS
      })
    })
  });
  const unavailableFactor = Object.freeze({ status: 'UNAVAILABLE' as const });
  const trace: PlanetaryInfluenceTrace = Object.freeze({
    planet,
    calculationContext: Object.freeze({
      zodiac: 'SIDEREAL',
      ayanamsa: Object.freeze({ status: 'UNKNOWN' }),
      houseSystem: Object.freeze({ status: 'UNKNOWN' }),
      engineVersion: 'convergence-fixture',
      aspectSource: 'natalGrahaDrishti',
      aspectComputationMethod: 'UNKNOWN'
    }),
    intrinsicStrength: Object.freeze({}),
    structuralRelationships: Object.freeze({
      exchanges: Object.freeze([]),
      exchangeAvailability: unavailableFactor,
      relationshipEvidence: Object.freeze([])
    }),
    environmentalInfluence: Object.freeze({
      beneficAspectSources: Object.freeze([aspect, aspect]),
      maleficAspectSources: Object.freeze([]),
      mixedAspectSources: Object.freeze([]),
      unassessedAspectSources: Object.freeze([]),
      coLocatedPlanets: Object.freeze([])
    }),
    evidenceAvailability: Object.freeze({
      status: 'UNAVAILABLE',
      factors: Object.freeze({
        dignity: unavailableFactor,
        combustion: unavailableFactor,
        motion: unavailableFactor,
        shadbala: unavailableFactor,
        ownedHouses: unavailableFactor,
        occupiedHouse: unavailableFactor,
        aspectSources: unavailableFactor,
        coLocationByHouseSign: unavailableFactor,
        angularSeparation: unavailableFactor,
        relationships: unavailableFactor,
        yogas: unavailableFactor
      }),
      missingFactors: Object.freeze([])
    }),
    diagnostics: Object.freeze([])
  });

  return Object.freeze({
    ...c6Condition(planet, 'FULL'),
    planetaryInfluenceTrace: trace
  });
}

describe('Career Dasha linkage assessment', () => {
  const houseCases = [
    { house: 10, classification: 'PRIMARY' },
    { house: 2, classification: 'SUPPORTING' },
    { house: 6, classification: 'SUPPORTING' },
    { house: 11, classification: 'SUPPORTING' },
    { house: 8, classification: 'CHALLENGING' },
    { house: 12, classification: 'CHALLENGING' }
  ] as const;

  it.each(houseCases)('maps lordship house $house to $classification', ({ house, classification }) => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [house] })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].classification).toBe(classification);
    expect(result.evidence[0].kind).toBe('LORDSHIP');
  });

  it('uses independent C5 family completeness instead of a broad availability flag', () => {
    const input: AssessCareerDashaLinkageInput = {
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: Object.freeze({
        lordship: 'AVAILABLE',
        occupancy: 'PARTIAL',
        qualifiedAspect: 'AVAILABLE',
        yoga: 'PARTIAL',
        naturalKaraka: 'PARTIAL'
      }),
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: [],
      // @ts-expect-error A broad flag cannot mark every C5 family assessed.
      c5SourceAvailability: 'AVAILABLE'
    };
    const result = assessCareerDashaLinkage(input)[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.familyCoverage.find(item => item.family === 'C5_LORDSHIP')?.status)
      .toBe('ASSESSED');
    expect(result.familyCoverage.find(item => item.family === 'C5_OCCUPANCY')?.status)
      .toBe('UNAVAILABLE');
    expect(result.familyCoverage.find(item => item.family === 'C5_YOGA')?.status)
      .toBe('UNAVAILABLE');
  });

  it.each([
    { house: 8, kind: 'LORDSHIP' as const, family: 'C5_LORDSHIP' as const },
    { house: 12, kind: 'LORDSHIP' as const, family: 'C5_LORDSHIP' as const },
    { house: 8, kind: 'OCCUPANCY' as const, family: 'C5_OCCUPANCY' as const },
    { house: 12, kind: 'OCCUPANCY' as const, family: 'C5_OCCUPANCY' as const }
  ])('marks H$house $kind as unavailable when its catalogue rule is missing', ({
    house,
    kind,
    family
  }) => {
    const ruleCatalogue = CAREER_DASHA_LINKAGE_RULE_CATALOGUE.filter(rule =>
      !(rule.source === 'C5' && rule.evidenceKind === kind && rule.house === house)
    );
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, kind === 'LORDSHIP'
        ? { ruledHouses: [house] }
        : { occupiedHouse: house })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    }, { ruleCatalogue })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.familyCoverage.find(item => item.family === family)?.status)
      .toBe('UNAVAILABLE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_RULE_NOT_IN_CATALOGUE');
  });

  it('marks an otherwise-expected house unavailable when the supplied catalogue omits it', () => {
    const ruleCatalogue = CAREER_DASHA_LINKAGE_RULE_CATALOGUE.filter(rule =>
      !(rule.source === 'C5' && rule.evidenceKind === 'LORDSHIP' && rule.house === 10)
    );
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10] })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    }, { ruleCatalogue })[0];

    expect(result.familyCoverage.find(item => item.family === 'C5_LORDSHIP')?.status)
      .toBe('UNAVAILABLE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_RULE_NOT_IN_CATALOGUE');
  });

  it.each(houseCases)('maps occupancy house $house to $classification', ({ house, classification }) => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { occupiedHouse: house })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].classification).toBe(classification);
    expect(result.evidence[0].kind).toBe('OCCUPANCY');
  });

  it('uses only qualified aspects to the tenth house as conditional candidates', () => {
    const aspect = Object.freeze({
      aspectType: 'FULL_7TH',
      targetHouse: 10,
      targetPlanet: Planet.SATURN,
      houseCategory: 'PRIMARY' as const,
      qualified: true,
      sourceNature: 'UNASSESSED' as const
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { careerHouseAspects: [aspect] })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].kind).toBe('ASPECT');
    expect(result.evidence[0].classification).toBe('CONDITIONAL');
    expect(result.status).toBe('NOT_ASSESSED');
  });

  it('keeps qualified-aspect coverage incomplete when identified and unidentified details coexist', () => {
    const aspect = {
      aspectType: 'FULL_7TH' as const,
      targetHouse: 10,
      targetPlanet: Planet.SATURN,
      houseCategory: 'PRIMARY' as const,
      qualified: true,
      sourceNature: 'UNASSESSED' as const
    };
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerHouseAspects: [
          { ...aspect, occurrenceId: 'C6:ASPECT:SATURN-JUPITER-10' },
          { ...aspect }
        ]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).not.toBe('NOT_LINKED');
    expect(result.assessmentState).not.toBe('FULL');
    expect(result.familyCoverage.find(
      item => item.family === 'C5_QUALIFIED_ASPECT'
    )?.status).toBe('UNAVAILABLE');
    expect(result.evidence.map(item => item.sourceOccurrenceId)).toEqual([
      'C6:ASPECT:SATURN-JUPITER-10',
      undefined
    ]);
  });

  it('treats colliding generated aspect IDs as unidentified in linkage', () => {
    const aspect = {
      aspectType: 'FULL_7TH' as const,
      targetHouse: 10,
      targetPlanet: Planet.SATURN,
      houseCategory: 'PRIMARY' as const,
      qualified: true,
      sourceNature: 'UNASSESSED' as const,
      occurrenceId: 'C6:ASPECT:DUPLICATE'
    };
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerHouseAspects: [aspect, { ...aspect }]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.evidence).toHaveLength(2);
    expect(result.evidence.every(item => item.sourceOccurrenceId === undefined)).toBe(true);
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
    expect(result.familyCoverage.find(
      item => item.family === 'C5_QUALIFIED_ASPECT'
    )?.status).toBe('UNAVAILABLE');
  });

  it('does not assess linkage from an unavailable aspect feed', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerAspectFeedAvailability: 'UNAVAILABLE'
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  });

  it('scopes aspect-feed availability to each planet independently', () => {
    const result = assessCareerDashaLinkage({
      periods: [
        { level: 'MD', planet: Planet.SATURN },
        { level: 'AD', planet: Planet.JUPITER }
      ],
      c5Contexts: [
        context(Planet.SATURN, { careerAspectFeedAvailability: 'UNAVAILABLE' }),
        context(Planet.JUPITER)
      ],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c5FamilyAvailabilityByPlanet: new Map([
        [Planet.SATURN, Object.freeze({ ...COMPLETE_C5_FAMILY_AVAILABILITY, qualifiedAspect: 'UNAVAILABLE' })],
        [Planet.JUPITER, COMPLETE_C5_FAMILY_AVAILABILITY]
      ]),
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    });

    const saturn = result.find(item => item.planet === Planet.SATURN);
    const jupiter = result.find(item => item.planet === Planet.JUPITER);
    expect(saturn?.familyCoverage.find(item => item.family === 'C5_QUALIFIED_ASPECT')?.status)
      .toBe('UNAVAILABLE');
    expect(saturn?.diagnostics).toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
    expect(jupiter?.familyCoverage.find(item => item.family === 'C5_QUALIFIED_ASPECT')?.status)
      .toBe('ASSESSED');
    expect(jupiter?.diagnostics).not.toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  });

  it('treats missing aspect details as incomplete even when availability is claimed', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { careerHouseAspects: undefined })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c7Relationships: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  });

  it('treats a complete empty C4/C5/C7/C8 source set as NOT_LINKED/FULL', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.status).toBe('NOT_LINKED');
    expect(result.assessmentState).toBe('FULL');
    expect(result.evidence).toEqual([]);
    expect(result.familyCoverage.every(item => item.status === 'ASSESSED')).toBe(true);
  });

  it('retains missing occurrence provenance without synthesizing an ID', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10] })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.evidence[0]).not.toHaveProperty('sourceOccurrenceId');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
  });

  it('marks a family unavailable when identified and unidentified occurrences coexist', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        ruledHouses: [10],
        evidenceOccurrences: [
          { kind: 'LORDSHIP', house: 10, occurrenceId: 'C5:LORDSHIP:["SATURN",10]' },
          { kind: 'LORDSHIP', house: 10 }
        ]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.evidence).toHaveLength(2);
    expect(result.evidence.map(item => item.sourceOccurrenceId)).toEqual([
      'C5:LORDSHIP:["SATURN",10]',
      undefined
    ]);
    expect(result.familyCoverage.find(item => item.family === 'C5_LORDSHIP')?.status)
      .toBe('UNAVAILABLE');
    expect(result.status).not.toBe('NOT_LINKED');
    expect(result.assessmentState).not.toBe('FULL');
  });

  it('treats duplicate generated occurrence IDs as unidentified in linkage', () => {
    const duplicateId = 'C5:LORDSHIP:["SATURN",10]';
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        ruledHouses: [10],
        evidenceOccurrences: [
          { kind: 'LORDSHIP', house: 10, occurrenceId: duplicateId },
          { kind: 'LORDSHIP', house: 10, occurrenceId: duplicateId }
        ]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.evidence).toHaveLength(2);
    expect(result.evidence.every(item => item.sourceOccurrenceId === undefined)).toBe(true);
    expect(result.familyCoverage.find(item => item.family === 'C5_LORDSHIP')?.status)
      .toBe('UNAVAILABLE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
  });

  it('does not let C8 context evidence create linkage', () => {
    const expression = Object.freeze({
      mode: 'MANAGEMENT' as const,
      direction: 'SUPPORTED' as const,
      strength: 'MODERATE' as const,
      evidence: Object.freeze([Object.freeze({
        id: 'existing-c8-occurrence',
        mode: 'MANAGEMENT' as const,
        role: 'PLANETARY' as const,
        statement: 'Existing expression evidence',
        weight: 1,
        planets: Object.freeze([Planet.SATURN]),
        houses: Object.freeze([10])
      })]),
      supportingEvidenceIds: Object.freeze(['existing-c8-occurrence']),
      statement: 'Existing expression evidence',
      conditional: false
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: [expression]
    })[0];

    expect(result.status).toBe('NOT_LINKED');
    expect(result.contextEvidence).toMatchObject([{
      kind: 'EXPRESSION_CONTEXT',
      source: 'C8',
      sourceOccurrenceId: 'existing-c8-occurrence',
      classification: 'CONTEXT_ONLY'
    }]);
    expect(result.evidence[0]).toMatchObject({
      kind: 'EXPRESSION_CONTEXT',
      source: 'C8',
      sourceOccurrenceId: 'existing-c8-occurrence',
      classification: 'CONTEXT_ONLY'
    });
  });

  describe('Career Dasha convergence boundary', () => {
    const baseInput = {
      periods: [{ level: 'MD' as const, planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: PARTIAL_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    };

    it('retains C5 partial family inputs and reports C6/C8 metadata without changing linkage', () => {
      const c8Evidence: CareerExpressionEvidence = Object.freeze({
        id: 'C8_EXPRESSION_OCCURRENCE',
        mode: 'LEADERSHIP',
        role: 'PLANETARY',
        statement: 'Leadership evidence',
        weight: 1,
        planets: Object.freeze([Planet.SATURN]),
        houses: Object.freeze([10])
      });
      const mechanismProvenance: CareerExpressionMechanismProvenance = Object.freeze({
        candidateId: 'C8_CANDIDATE',
        mechanisms: Object.freeze([Object.freeze({
          candidateId: 'CAREER_MECHANISM_1',
          participantIds: Object.freeze(['planet:SATURN'])
        })]),
        evidence: Object.freeze([Object.freeze({
          evidenceId: c8Evidence.id,
          sourceMechanismId: 'CAREER_MECHANISM_1',
          sourceEvidenceIds: Object.freeze(['C5_SOURCE_OCCURRENCE']),
          ruleId: 'CAREER_EXPRESSION_RULE_1',
          role: 'ESTABLISHING' as const
        })])
      });
      const expressions = [c8Expression([c8Evidence], mechanismProvenance)];
      const linkageInput = { ...baseInput, c8Expressions: expressions };
      const baseline = assessCareerDashaLinkage(linkageInput)[0];
      const convergence = convergeCareerDashaEvidence({
        ...linkageInput,
        c6ConditionResults: [c6Condition(Planet.SATURN, 'PARTIAL')],
        c8AnalysisStatus: 'PARTIAL'
      })[0];

      expect(convergence.linkageAssessment).toEqual(baseline);
      expect(convergence.linkageAssessment.status).toBe('NOT_ASSESSED');
      expect(convergence.c5FamilyAvailability).toEqual(PARTIAL_C5_FAMILY_AVAILABILITY);
      expect(convergence.linkageAssessment.contextEvidence[0].sourceOccurrenceId)
        .toBe(c8Evidence.id);
      expect(convergence.c6ConditionCompleteness).toBe('PARTIAL');
      expect(convergence.c8AnalysisStatus).toBe('PARTIAL');
      expect(convergence.c8ExpressionProvenance).toEqual([{
        mode: 'LEADERSHIP',
        evidenceId: c8Evidence.id,
        sourceMechanismProvenance: mechanismProvenance
      }]);
      expect(convergence.diagnostics).toEqual([
        'CAREER_CONVERGENCE_C6_COMPLETENESS_PARTIAL',
        'CAREER_CONVERGENCE_C8_ANALYSIS_PARTIAL'
      ]);
      expect(Object.isFrozen(convergence)).toBe(true);
      expect(Object.isFrozen(convergence.c5FamilyAvailability)).toBe(true);
      expect(Object.isFrozen(convergence.c8ExpressionProvenance)).toBe(true);
      expect(Object.isFrozen(convergence.c8ExpressionProvenance?.[0].sourceMechanismProvenance?.evidence))
        .toBe(true);
    });

    it('does not synthesize absent C6 completeness or C8 analysis status from expression rows', () => {
      const result = convergeCareerDashaEvidence({
        ...baseInput,
        c8Expressions: []
      })[0];

      expect(result).not.toHaveProperty('c6ConditionCompleteness');
      expect(result).not.toHaveProperty('c8AnalysisStatus');
      expect(result.c8ExpressionProvenance).toEqual([]);
      expect(result.diagnostics).toEqual([]);
    });

    it('keeps producer occurrence namespaces separate when the same source ID crosses C4 to C7', () => {
      const sharedSourceId = 'CAREER_STRUCTURAL:SOURCE:SHARED';
      const result = convergeCareerDashaEvidence({
        ...baseInput,
        c4StructuralEvidence: [
          structuralEvidence(sharedSourceId, Planet.SATURN, Planet.JUPITER)
        ],
        c7Relationships: [
          Object.freeze({ ...c7Relationship(), sourceOccurrenceId: sharedSourceId })
        ]
      })[0];

      expect(result.linkageAssessment.evidence.map(item => item.sourceOccurrenceId))
        .toEqual([sharedSourceId, sharedSourceId]);
      expect(result.diagnostics).not.toContain('CAREER_CONVERGENCE_C4_SOURCE_OCCURRENCE_ID_DUPLICATE');
      expect(result.diagnostics).not.toContain('CAREER_CONVERGENCE_C7_SOURCE_OCCURRENCE_ID_DUPLICATE');
    });

    it('detects repeated source occurrence IDs within each producer association', () => {
      const duplicateC8Evidence: CareerExpressionEvidence = Object.freeze({
        id: 'C8_DUPLICATE_OCCURRENCE',
        mode: 'LEADERSHIP',
        role: 'PLANETARY',
        statement: 'Duplicate expression occurrence',
        weight: 1,
        planets: Object.freeze([Planet.SATURN]),
        houses: Object.freeze([10])
      });
      const duplicateCases = [
        {
          code: 'CAREER_CONVERGENCE_C4_SOURCE_OCCURRENCE_ID_DUPLICATE' as const,
          overrides: {
            c4StructuralEvidence: [
              structuralEvidence('C4_DUPLICATE_OCCURRENCE', Planet.SATURN, Planet.JUPITER),
              structuralEvidence('C4_DUPLICATE_OCCURRENCE', Planet.SATURN, Planet.JUPITER)
            ]
          }
        },
        {
          code: 'CAREER_CONVERGENCE_C5_SOURCE_OCCURRENCE_ID_DUPLICATE' as const,
          overrides: {
            c5Contexts: [context(Planet.SATURN, {
              evidenceOccurrences: Object.freeze([
                Object.freeze({ kind: 'YOGA' as const, occurrenceId: 'C5_DUPLICATE_OCCURRENCE' }),
                Object.freeze({ kind: 'YOGA' as const, occurrenceId: 'C5_DUPLICATE_OCCURRENCE' })
              ])
            })]
          }
        },
        {
          code: 'CAREER_CONVERGENCE_C7_SOURCE_OCCURRENCE_ID_DUPLICATE' as const,
          overrides: {
            c7Relationships: [
              Object.freeze({
                ...c7Relationship(),
                sourceOccurrenceId: 'C7_DUPLICATE_OCCURRENCE'
              }),
              Object.freeze({
                ...c7Relationship(),
                sourceOccurrenceId: 'C7_DUPLICATE_OCCURRENCE'
              })
            ]
          }
        },
        {
          code: 'CAREER_CONVERGENCE_C8_SOURCE_OCCURRENCE_ID_DUPLICATE' as const,
          overrides: {
            c8Expressions: [c8Expression([duplicateC8Evidence, duplicateC8Evidence])]
          }
        }
      ];

      for (const testCase of duplicateCases) {
        const result = convergeCareerDashaEvidence({
          ...baseInput,
          ...testCase.overrides
        })[0];
        expect(result.diagnostics).toContain(testCase.code);
      }

      const repeatedC6 = convergeCareerDashaEvidence({
        ...baseInput,
        c6ConditionResults: [
          c6Condition(Planet.SATURN, 'FULL'),
          c6Condition(Planet.SATURN, 'PARTIAL')
        ]
      })[0];
      expect(repeatedC6.diagnostics).toContain('CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE');
      expect(repeatedC6).not.toHaveProperty('c6ConditionCompleteness');
      expect(repeatedC6.c6ConditionCandidates).toEqual([
        { assessment: 'FULL', diagnostics: [] },
        { assessment: 'PARTIAL', diagnostics: [] }
      ]);
      expect(Object.isFrozen(repeatedC6.c6ConditionCandidates)).toBe(true);
      expect(Object.isFrozen(repeatedC6.c6ConditionCandidates?.[0])).toBe(true);

      const duplicateC6Occurrence = convergeCareerDashaEvidence({
        ...baseInput,
        c6ConditionResults: [c6ConditionWithDuplicateSourceIds(Planet.SATURN)]
      })[0];
      expect(duplicateC6Occurrence.diagnostics)
        .toContain('CAREER_CONVERGENCE_C6_SOURCE_OCCURRENCE_ID_DUPLICATE');
    });

    it('resolves MD/AD/PD source metadata independently, including repeated planets', () => {
      const convergence = convergeCareerDashaEvidence({
        periods: [
          { level: 'MD', planet: Planet.SATURN },
          { level: 'AD', planet: Planet.JUPITER },
          { level: 'PD', planet: Planet.SATURN }
        ],
        c5Contexts: [context(Planet.SATURN), context(Planet.JUPITER)],
        c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
        c5FamilyAvailabilityByPlanet: new Map([
          [Planet.SATURN, PARTIAL_C5_FAMILY_AVAILABILITY],
          [Planet.JUPITER, COMPLETE_C5_FAMILY_AVAILABILITY]
        ]),
        c6ConditionResults: [
          c6Condition(Planet.SATURN, 'PARTIAL'),
          c6Condition(Planet.JUPITER, 'FULL')
        ],
        c8AnalysisStatus: 'EXECUTED',
        c4StructuralEvidence: [],
        c7Relationships: [],
        c8Expressions: []
      });

      expect(convergence.map(item => [
        item.linkageAssessment.level,
        item.linkageAssessment.planet,
        item.c6ConditionCompleteness,
        item.c5FamilyAvailability?.lordship
      ])).toEqual([
        ['MD', Planet.SATURN, 'PARTIAL', 'PARTIAL'],
        ['AD', Planet.JUPITER, 'FULL', 'AVAILABLE'],
        ['PD', Planet.SATURN, 'PARTIAL', 'PARTIAL']
      ]);
      expect(convergence[0].linkageAssessment).not.toBe(convergence[2].linkageAssessment);
      expect(convergence.map(item => item.linkageAssessment.status)).toEqual([
        'NOT_ASSESSED',
        'NOT_LINKED',
        'NOT_ASSESSED'
      ]);
    });
  });

  it('assesses repeated planets independently at MD, AD, and PD', () => {
    const result = assessCareerDashaLinkage({
      periods: [
        { level: 'MD', planet: Planet.SATURN },
        { level: 'AD', planet: Planet.SATURN },
        { level: 'PD', planet: Planet.SATURN }
      ],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10] })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    });

    expect(result.map(item => item.level)).toEqual(['MD', 'AD', 'PD']);
    expect(result.map(item => item.planet)).toEqual([
      Planet.SATURN,
      Planet.SATURN,
      Planet.SATURN
    ]);
    expect(result.map(item => item.status)).toEqual([
      'NOT_ASSESSED',
      'NOT_ASSESSED',
      'NOT_ASSESSED'
    ]);
    expect(result.map(item => item.evidence)).toEqual([
      expect.arrayContaining([expect.objectContaining({ kind: 'LORDSHIP' })]),
      expect.arrayContaining([expect.objectContaining({ kind: 'LORDSHIP' })]),
      expect.arrayContaining([expect.objectContaining({ kind: 'LORDSHIP' })])
    ]);
    expect(result[0].evidence).not.toBe(result[1].evidence);
    expect(result[1].familyCoverage).not.toBe(result[2].familyCoverage);
  });

  it('allows approved challenging-only linkage without implying activation support', () => {
    const options = approvedC4RuleOptions();
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_RELATIONSHIP_OCCURRENCE_1', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    }, options)[0];

    expect(result.status).toBe('LINKED');
    expect(result.assessmentState).toBe('FULL');
    expect(result.evidence.map(item => item.classification)).toEqual(['CHALLENGING']);
    expect(result.evidence[0].source).toBe('C4');
    expect(result.evidence[0].sourceOccurrenceId).toBe('C4_RELATIONSHIP_OCCURRENCE_1');
    expect(result.supportingEvidence).toHaveLength(0);
    expect(result.challengingEvidence).toHaveLength(1);
    expect(result.evidence[0].approvalReference).toBe(TEST_C4_APPROVAL_REFERENCE);
    expect(result).not.toHaveProperty('activationEffect');
  });

  it('rejects approval records without a durable owner or reference', () => {
    const options = approvedC4RuleOptions();
    const badRuleCatalogue = options.ruleCatalogue.map(rule =>
      rule.ruleIds.includes(TEST_C4_RULE_ID)
        ? Object.freeze({ ...rule, approvalReference: 'NOT_RECORDED' })
        : rule
    );
    const badApprovalRegistry = options.approvalRegistry.map(approval =>
      Object.freeze({
        ...approval,
        approvalReference: 'NOT_RECORDED',
        ownerId: 'NOT_RECORDED'
      })
    );
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_RELATIONSHIP_OCCURRENCE_1', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    }, {
      ruleCatalogue: badRuleCatalogue,
      approvalRegistry: badApprovalRegistry
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence[0].approvalReference).toBeUndefined();
  });

  it('keeps relationship, yoga, and natural-karaka candidates non-linking', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER],
        careerYogaParticipation: true,
        naturalCareerKaraka: true
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence.map(item => item.kind).sort()).toEqual([
      'NATURAL_KARAKA',
      'RELATIONSHIP',
      'YOGA'
    ]);
    expect(result.evidence.find(item => item.kind === 'RELATIONSHIP')?.source).toBe('C5');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C4_DERIVATION_UNVERIFIED');
    expect(result.evidence.every(item => item.classification === 'CONTEXT_ONLY')).toBe(true);
    expect(result.evidence.every(item => item.ruleIds.length === 0)).toBe(true);
  });

  it('preserves duplicate C4 occurrences without collapsing their identities', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_REAL_OCCURRENCE_ID_1', Planet.SATURN, Planet.JUPITER),
        structuralEvidence('C4_REAL_OCCURRENCE_ID_2', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.evidence.map(item => item.sourceOccurrenceId)).toEqual([
      'C4_REAL_OCCURRENCE_ID_1',
      'C4_REAL_OCCURRENCE_ID_2'
    ]);
    expect(result.evidence).toHaveLength(2);
    expect(result.evidence.every(item =>
      item.kind === 'RELATIONSHIP' && item.source === 'C4' && item.relatedPlanet === Planet.JUPITER
    )).toBe(true);
    expect(result.diagnostics).not.toContain('CAREER_LINKAGE_C4_DERIVATION_UNVERIFIED');
  });

  it('diagnoses C5 relationship evidence with no corresponding C4 occurrence', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.familyCoverage.find(item => item.family === 'C4_CAREER_RELATIONSHIP')?.status)
      .toBe('INCONSISTENT');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH');
    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
  });

  it('preserves and diagnoses a C4 occurrence with no corresponding C5 relationship entry', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_ONLY_OCCURRENCE', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.evidence).toMatchObject([{
      source: 'C4',
      sourceOccurrenceId: 'C4_ONLY_OCCURRENCE',
      relatedPlanet: Planet.JUPITER
    }]);
    expect(result.familyCoverage.find(item => item.family === 'C4_CAREER_RELATIONSHIP')?.status)
      .toBe('INCONSISTENT');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH');
    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
  });

  it('keeps the C4/C5 mismatch diagnostic when family coverage collapses to UNAVAILABLE', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('NOT_RECORDED', Planet.SATURN, Planet.MERCURY)
      ],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.familyCoverage.find(item => item.family === 'C4_CAREER_RELATIONSHIP')?.status)
      .toBe('UNAVAILABLE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
  });

  it('keeps context-only C8 evidence beside approved linkage without creating a link itself', () => {
    const expression = Object.freeze({
      mode: 'MANAGEMENT' as const,
      direction: 'SUPPORTED' as const,
      strength: 'MODERATE' as const,
      evidence: Object.freeze([Object.freeze({
        id: 'C8_CONTEXT_ONLY_OCCURRENCE',
        mode: 'MANAGEMENT' as const,
        role: 'PLANETARY' as const,
        statement: 'Existing expression evidence',
        weight: 1,
        planets: Object.freeze([Planet.SATURN]),
        houses: Object.freeze([10])
      })]),
      supportingEvidenceIds: Object.freeze(['C8_CONTEXT_ONLY_OCCURRENCE']),
      statement: 'Existing expression evidence',
      conditional: false
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_APPROVED_LINK_OCCURRENCE', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: [expression]
    }, approvedC4RuleOptions())[0];

    expect(result.status).toBe('LINKED');
    expect(result.assessmentState).toBe('FULL');
    expect(result.contextEvidence).toMatchObject([{
      source: 'C8',
      sourceOccurrenceId: 'C8_CONTEXT_ONLY_OCCURRENCE',
      classification: 'CONTEXT_ONLY',
      ruleIds: []
    }]);
  });

  it('does not let approved linkage bypass an unapproved C7 candidate or its missing identity', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_APPROVED_LINK_OCCURRENCE', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [c7Relationship()],
      c8Expressions: []
    }, approvedC4RuleOptions())[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.evidence).toMatchObject([
      expect.objectContaining({
        source: 'C4',
        classification: 'CHALLENGING',
        approvalReference: TEST_C4_APPROVAL_REFERENCE
      }),
      expect.objectContaining({
        source: 'C7',
        classification: 'CONTEXT_ONLY',
        ruleIds: []
      })
    ]);
    expect(result.familyCoverage.find(item => item.family === 'C7_LORD_RELATIONSHIP')?.status)
      .toBe('UNAVAILABLE');
  });

  it('preserves C7 relationship endpoints as an unapproved candidate', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [c7Relationship()]
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence[0]).toMatchObject({
      kind: 'RELATIONSHIP',
      source: 'C7',
      classification: 'CONTEXT_ONLY',
      relatedPlanet: Planet.JUPITER,
      relationshipHouses: [10, 2],
      ruleIds: []
    });
    expect(result.evidence[0]).not.toHaveProperty('sourceOccurrenceId');
  });

  it('passes the C7 producer source occurrence ID into linkage without rewriting it', () => {
    const sourceRelationship: CareerHouseRelationship = Object.freeze({
      type: 'LORD_CONJUNCTION',
      houseA: 10,
      houseB: 6,
      lordA: Planet.SATURN,
      lordB: Planet.JUPITER,
      lordAHouse: 4,
      lordBHouse: 4,
      reason: 'Existing C4 relationship'
    });
    const sourceOccurrenceId = 'CAREER_STRUCTURAL:EVIDENCE:C7-001';
    const c7Relationship = interpretCareerLordRelationships([
      { relationship: sourceRelationship, sourceOccurrenceId }
    ])[0];
    expect(c7Relationship.sourceOccurrenceId).toBe(sourceOccurrenceId);
    expect(c7Relationship.occurrenceId).toMatch(/^C7:RELATIONSHIP:/);
    expect(c7Relationship.occurrenceId).not.toBe(sourceOccurrenceId);

    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [c7Relationship],
      c8Expressions: []
    })[0];

    expect(result.evidence[0].source).toBe('C7');
    expect(result.evidence[0].sourceOccurrenceId).toBe(sourceOccurrenceId);
    expect(result.familyCoverage.find(
      item => item.family === 'C7_LORD_RELATIONSHIP'
    )?.status).toBe('ASSESSED');
  });

  it('marks C7 family coverage unavailable when the producer source ID is absent', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [c7Relationship()],
      c8Expressions: []
    })[0];

    expect(result.evidence[0]).not.toHaveProperty('sourceOccurrenceId');
    expect(result.familyCoverage.find(
      item => item.family === 'C7_LORD_RELATIONSHIP'
    )?.status).toBe('UNAVAILABLE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
  });

  it('fails closed on duplicate C7 source occurrence IDs propagated from the producer', () => {
    const sourceRelationship: CareerHouseRelationship = Object.freeze({
      type: 'LORD_CONJUNCTION',
      houseA: 10,
      houseB: 6,
      lordA: Planet.SATURN,
      lordB: Planet.JUPITER,
      reason: 'Existing C4 relationship'
    });
    const otherRelationship: CareerHouseRelationship = Object.freeze({
      type: 'LORD_IN_HOUSE',
      houseA: 10,
      houseB: 8,
      lordA: Planet.SATURN,
      lordB: Planet.MARS,
      reason: 'Second existing C4 relationship'
    });
    const c7Relationships = interpretCareerLordRelationships([
      { relationship: sourceRelationship, sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:DUP' },
      { relationship: otherRelationship, sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:DUP' }
    ]);
    expect(c7Relationships.every(
      item => item.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
    )).toBe(true);

    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships,
      c8Expressions: []
    })[0];

    const c7Evidence = result.evidence.filter(item => item.source === 'C7');
    expect(c7Evidence).toHaveLength(2);
    expect(c7Evidence.every(item => !('sourceOccurrenceId' in item))).toBe(true);
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
    expect(result.familyCoverage.find(
      item => item.family === 'C7_LORD_RELATIONSHIP'
    )?.status).toBe('UNAVAILABLE');
    expect(result.status).toBe('NOT_ASSESSED');
  });

  it('keeps an identified but unapproved C7 candidate context-only', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [
        Object.freeze({ ...c7Relationship(), sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:C7-CTX' })
      ],
      c8Expressions: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('FULL');
    expect(result.evidence[0]).toMatchObject({
      kind: 'RELATIONSHIP',
      source: 'C7',
      sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:C7-CTX',
      classification: 'CONTEXT_ONLY',
      relatedPlanet: Planet.JUPITER,
      relationshipHouses: [10, 2],
      ruleIds: []
    });
    expect(result.evidence[0].approvalReference).toBeUndefined();
    expect(result.familyCoverage.find(
      item => item.family === 'C7_LORD_RELATIONSHIP'
    )?.status).toBe('ASSESSED');
  });

  it('assesses C7 source identity independently for repeated planets at MD, AD, and PD', () => {
    const result = assessCareerDashaLinkage({
      periods: [
        { level: 'MD', planet: Planet.SATURN },
        { level: 'AD', planet: Planet.SATURN },
        { level: 'PD', planet: Planet.SATURN }
      ],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [
        Object.freeze({ ...c7Relationship(), sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:C7-MDADPD' })
      ],
      c8Expressions: []
    });

    expect(result.map(item => item.level)).toEqual(['MD', 'AD', 'PD']);
    expect(result.map(item => item.status)).toEqual([
      'NOT_ASSESSED',
      'NOT_ASSESSED',
      'NOT_ASSESSED'
    ]);
    expect(result.map(item => item.assessmentState)).toEqual([
      'FULL',
      'FULL',
      'FULL'
    ]);
    for (const assessment of result) {
      const c7Evidence = assessment.evidence.filter(item => item.source === 'C7');
      expect(c7Evidence).toHaveLength(1);
      expect(c7Evidence[0].sourceOccurrenceId).toBe('CAREER_STRUCTURAL:EVIDENCE:C7-MDADPD');
      expect(assessment.familyCoverage.find(
        item => item.family === 'C7_LORD_RELATIONSHIP'
      )?.status).toBe('ASSESSED');
    }
    expect(result[0].evidence).not.toBe(result[1].evidence);
    expect(result[1].evidence).not.toBe(result[2].evidence);
  });

  it('keeps C7 family coverage incomplete for mixed identified and unidentified relationships', () => {
    const sourceOccurrenceId = 'CAREER_STRUCTURAL:EVIDENCE:C7-MIXED';
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [
        Object.freeze({ ...c7Relationship(), sourceOccurrenceId }),
        c7Relationship()
      ],
      c8Expressions: []
    })[0];

    expect(result.status).not.toBe('NOT_LINKED');
    expect(result.assessmentState).not.toBe('FULL');
    expect(result.familyCoverage.find(
      item => item.family === 'C7_LORD_RELATIONSHIP'
    )?.status).toBe('UNAVAILABLE');
    expect(result.evidence.map(item => item.sourceOccurrenceId)).toEqual([
      sourceOccurrenceId,
      undefined
    ]);
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
  });

  it('does not emit NOT_LINKED when general C5 completeness is unavailable', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: PARTIAL_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c7Relationships: [],
      c8Expressions: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE');
    expect(result.familyCoverage.find(item => item.family === 'C5_QUALIFIED_ASPECT')?.status)
      .toBe('ASSESSED');
  });

  it('does not emit NOT_LINKED when the C7 relationship source is missing', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [],
      c8Expressions: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C7_SOURCE_UNAVAILABLE');
  });

  it('does not report NOT_LINKED when required families are absent', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.familyCoverage.filter(item => item.status === 'UNAVAILABLE').map(item => item.family))
      .toEqual(['C4_CAREER_RELATIONSHIP', 'C7_LORD_RELATIONSHIP', 'C8_EXPRESSION_CONTEXT']);
  });

  it('does not emit LINKED from an approved candidate while any source family is incomplete', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: PARTIAL_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_REAL_OCCURRENCE_ID', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    }, approvedC4RuleOptions())[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.evidence[0].approvalReference).toBe(TEST_C4_APPROVAL_REFERENCE);
    expect(result.familyCoverage.find(item => item.family === 'C5_LORDSHIP')?.status)
      .toBe('UNAVAILABLE');
  });

  it('downgrades completeness and diagnoses a missing catalogue rule', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER]
      })],
      c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
      c4StructuralEvidence: [
        structuralEvidence('C4_REAL_OCCURRENCE_ID', Planet.SATURN, Planet.JUPITER)
      ],
      c7Relationships: [],
      c8Expressions: []
    }, {
      ruleCatalogue: CAREER_DASHA_LINKAGE_RULE_CATALOGUE.filter(rule =>
        !(rule.source === 'C4' && rule.evidenceKind === 'RELATIONSHIP')
      )
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_RULE_NOT_IN_CATALOGUE');
    expect(result.familyCoverage.find(item => item.family === 'C4_CAREER_RELATIONSHIP')?.status)
      .toBe('UNAVAILABLE');
  });
});

describe('CW-01C C7 occurrence boundary', () => {
  const planets = [Planet.SATURN, Planet.JUPITER, Planet.MERCURY] as const;
  const levels = ['MD', 'AD', 'PD'] as const;
  const periods = planets.map((planet, index) => ({ level: levels[index], planet }));
  const rows = planets.map(planet => ({
    ...c7Relationship().relationship, lordA: planet, lordB: Planet.SUN
  }));
  const original = rows.map((relationship, index) =>
    ({ relationship, sourceOccurrenceId: `C4:SOURCE:${levels[index]}` }));
  const baseInput = {
    periods, c5Contexts: planets.map(planet => context(planet)),
    c5FamilyAvailability: COMPLETE_C5_FAMILY_AVAILABILITY,
    c4StructuralEvidence: [], c8Expressions: []
  };
  const duplicate = 'CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE';
  const missing = 'CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE';

  it.each(levels.flatMap((level, index) =>
    (['missing', 'duplicate'] as const).map(kind => ({ level, index, kind })))
  )('isolates $kind C7 source provenance at $level', ({ index, kind }) => {
    const baseline = convergeCareerDashaEvidence({
      ...baseInput, c7Relationships: interpretCareerLordRelationships(original)
    });
    const sources = original.flatMap<CareerLordRelationshipSourceInput>((row, i) =>
      i !== index ? [row] : kind === 'missing'
        ? [{ relationship: row.relationship, sourceOccurrenceId: undefined }]
        : [row, row]
    );
    const altered = convergeCareerDashaEvidence({
      ...baseInput, c7Relationships: interpretCareerLordRelationships(sources)
    });
    for (const [i, row] of altered.entries()) {
      if (i !== index) {
        expect(row).toEqual(baseline[i]);
        continue;
      }
      const assessment = row.linkageAssessment;
      expect(assessment.diagnostics).toContain(missing);
      if (kind === 'duplicate') expect(assessment.diagnostics).toContain(duplicate);
      else expect(assessment.diagnostics).not.toContain(duplicate);
      expect(assessment.evidence.filter(x => x.source === 'C7')).toHaveLength(kind === 'duplicate' ? 2 : 1);
      expect(assessment.evidence.filter(x => x.source === 'C7').every(x =>
        x.sourceOccurrenceId === undefined && x.classification === 'CONTEXT_ONLY'
      )).toBe(true);
      expect(assessment.familyCoverage.find(x => x.family === 'C7_LORD_RELATIONSHIP')?.status).toBe('UNAVAILABLE');
      expect(assessment.assessmentState).toBe('PARTIAL');
      expect(assessment.status).toBe('NOT_ASSESSED');
      expect(row.c5FamilyAvailability).toEqual(baseline[i].c5FamilyAvailability);
      expect(assessment.familyCoverage.filter(x => x.family.startsWith('C5_')))
        .toEqual(baseline[i].linkageAssessment.familyCoverage.filter(x => x.family.startsWith('C5_')));
    }
  });

  it('quarantines raw duplicate IDs across different participants without tainting unrelated PD', () => {
    const direct = interpretCareerLordRelationships(original);
    const records = direct.map(row => row.lordA === Planet.SATURN || row.lordA === Planet.JUPITER
      ? { ...row, sourceOccurrenceId: 'C4:COLLISION' } : row);
    const results = convergeCareerDashaEvidence({ ...baseInput, c7Relationships: records });
    for (const result of results.slice(0, 2)) {
      expect(result.diagnostics).toContain('CAREER_CONVERGENCE_C7_SOURCE_OCCURRENCE_ID_DUPLICATE');
      expect(result.linkageAssessment.diagnostics).toContain(duplicate);
      expect(result.linkageAssessment.diagnostics).toContain(missing);
      expect(result.linkageAssessment.evidence.filter(x => x.source === 'C7').every(x => x.sourceOccurrenceId === undefined)).toBe(true);
      expect(result.linkageAssessment.status).toBe('NOT_ASSESSED');
    }
    const baseline = convergeCareerDashaEvidence({ ...baseInput, c7Relationships: direct });
    expect(results[2]).toEqual(baseline[2]);
  });

  it('retains two genuine source IDs despite a generated content-key collision', () => {
    const sameFact = interpretCareerLordRelationships([
      { relationship: rows[0], sourceOccurrenceId: 'C4:SOURCE:B' },
      { relationship: rows[0], sourceOccurrenceId: 'C4:SOURCE:A' }
    ]);
    const result = convergeCareerDashaEvidence({ ...baseInput, c7Relationships: sameFact })[0];
    expect(result.linkageAssessment.evidence.filter(x => x.source === 'C7').map(x => x.sourceOccurrenceId))
      .toEqual(['C4:SOURCE:A', 'C4:SOURCE:B']);
    expect(result.linkageAssessment.diagnostics).not.toContain(duplicate);
    expect(result.linkageAssessment.familyCoverage.find(x => x.family === 'C7_LORD_RELATIONSHIP')?.status).toBe('ASSESSED');
    expect(result.linkageAssessment.status).toBe('NOT_ASSESSED');
  });

  it('never reconstructs missing C7 source identity from other identity namespaces', () => {
    const row = {
      ...interpretCareerLordRelationships([rows[0]])[0],
      periodId: 'DASHA:V1:MD:FIXTURE', parentPeriodId: 'DASHA:V1:PARENT:FIXTURE',
      identityKey: 'CAREER_DASHA:MD:SEMANTIC', id: 'CAREER_DASHA:MD:OUTPUT',
      selectedPeriodId: 'pba-period:selection', ruleId: 'RULE:FIXTURE'
    };
    const result = convergeCareerDashaEvidence({ ...baseInput, c7Relationships: [row] })[0];
    const item = result.linkageAssessment.evidence.find(x => x.source === 'C7')!;
    expect(item).not.toHaveProperty('sourceOccurrenceId');
    expect(item.ruleIds).toEqual([]);
    expect(item.classification).toBe('CONTEXT_ONLY');
    expect(result.linkageAssessment.diagnostics).toContain(missing);
  });
});
