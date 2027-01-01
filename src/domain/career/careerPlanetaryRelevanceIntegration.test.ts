import {
  buildCareerPlanetaryRelevance,
  buildCareerPlanetaryRelevanceContext,
  buildCareerPlanetaryRelevanceContexts,
  dropCollidingGeneratedIds,
  type CareerPlanetaryRelevanceIntegrationInput
} from './careerPlanetaryRelevanceIntegration';
import { Planet, type Horoscope } from '../../types';
import type { CareerStructuralEvidence, CareerStructuralReasoning } from './careerStructuralReasoning';
import type { CareerHouseRelationship } from './careerHouseRelationship';
import { calculateHoroscope } from '../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { buildCareerStructuralReasoning } from './careerStructuralReasoningIntegration';
import {
  CAREER_PRIMARY_HOUSES,
  CAREER_SUPPORTING_HOUSES,
  CAREER_CHALLENGING_HOUSES
} from './careerTypes';

const CANONICAL_PLANET_ORDER: readonly Planet[] = Object.freeze([
  Planet.SUN,
  Planet.MOON,
  Planet.MARS,
  Planet.MERCURY,
  Planet.JUPITER,
  Planet.VENUS,
  Planet.SATURN,
  Planet.RAHU,
  Planet.KETU
] as const);

function createMinimalHoroscope(overrides: Partial<Horoscope> = {}): Horoscope {
  return {
    birthDetails: {
      latitude: 0,
      longitude: 0,
      timeZone: 'UTC',
      ayanamsa: 'LAHIRI' as any,
      dateTimeStr: '1990-01-01T12:00:00Z'
    },
    planetFacts: {
      [Planet.SUN]: { planet: Planet.SUN, position: { house: 1, longitude: 0, sign: 'ARIES' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.MOON]: { planet: Planet.MOON, position: { house: 3, longitude: 0, sign: 'GEMINI' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.MARS]: { planet: Planet.MARS, position: { house: 3, longitude: 0, sign: 'GEMINI' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.MERCURY]: { planet: Planet.MERCURY, position: { house: 4, longitude: 0, sign: 'CANCER' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.JUPITER]: { planet: Planet.JUPITER, position: { house: 5, longitude: 0, sign: 'LEO' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.VENUS]: { planet: Planet.VENUS, position: { house: 7, longitude: 0, sign: 'LIBRA' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.SATURN]: { planet: Planet.SATURN, position: { house: 9, longitude: 0, sign: 'SAGITTARIUS' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.RAHU]: { planet: Planet.RAHU, position: { house: 1, longitude: 0, sign: 'ARIES' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any,
      [Planet.KETU]: { planet: Planet.KETU, position: { house: 7, longitude: 0, sign: 'LIBRA' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any
    },
    bhavaFacts: {},
    houseAnalysis: undefined,
    natalGrahaDrishti: undefined,
    grahaDrishti: undefined,
    yogas: undefined,
    fullNatalAnalysis: {} as any,
    ...overrides
  };
}

function createMinimalStructural(overrides: Partial<CareerStructuralReasoning> = {}): CareerStructuralReasoning {
  return {
    direction: 'SUPPORT',
    strength: 'MODERATE',
    primarySupport: 0,
    primaryChallenge: 0,
    supportingSupport: 0,
    supportingChallenge: 0,
    challengingSupport: 0,
    challengingChallenge: 0,
    mixedWeight: 0,
    evidence: [],
    primaryEvidenceIds: [],
    supportingEvidenceIds: [],
    challengingEvidenceIds: [],
    conflicts: [],
    statement: 'Test structural reasoning',
    ...overrides
  };
}

function createRelationshipEvidence(
  houseA: number,
  houseB: number,
  lordA: Planet,
  lordB: Planet
): CareerStructuralEvidence {
  const relationship: CareerHouseRelationship = {
    type: 'LORD_CONJUNCTION',
    houseA,
    houseB,
    lordA,
    lordB,
    lordAHouse: 5,
    lordBHouse: 5,
    reason: `Lords of house ${houseA} (${lordA}) and house ${houseB} (${lordB}) are conjunct`
  };

  return {
    id: `test-${houseA}-${houseB}`,
    relationship,
    semantic: {
      relationship,
      relationshipType: relationship.type,
      relevance: 'PRIMARY',
      effect: 'SUPPORT',
      strength: 'MODERATE',
      conditional: false,
      qualificationStatus: 'QUALIFIED',
      statement: 'Test semantic'
    },
    role: 'PRIMARY',
    direction: 'SUPPORT',
    weight: 2,
    statement: 'Test evidence'
  };
}

describe('Career Planetary Relevance Integration', () => {
  describe('10L Lordship → PRIMARY', () => {
    it('planet ruling 10H gets PRIMARY relevance with CAREER_LORD role', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] }
          ]
        } as any
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.relevance).toBe('PRIMARY');
      expect(saturnResult!.roles).toContain('CAREER_LORD');
      expect(saturnResult!.reasons).toContain('PRIMARY_LORDSHIP');
    });
  });

  describe('Career House Occupancy → SUPPORTING', () => {
    it('planet occupying career house gets SUPPORTING relevance with HOUSE_OCCUPANT role', () => {
      const horoscope = createMinimalHoroscope({
        planetFacts: {
          ...createMinimalHoroscope().planetFacts,
          [Planet.JUPITER]: { planet: Planet.JUPITER, position: { house: 10, longitude: 0, sign: 'CAPRICORN' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);

      expect(jupiterResult).toBeDefined();
      expect(jupiterResult!.relevance).toBe('SUPPORTING');
      expect(jupiterResult!.roles).toContain('HOUSE_OCCUPANT');
      expect(jupiterResult!.reasons).toContain('CAREER_HOUSE_OCCUPANCY');
    });
  });

  describe('Career House Aspect → HOUSE_ASPECTOR/SUPPORTING', () => {
    it('planet aspecting career house gets SUPPORTING relevance with HOUSE_ASPECTOR role', () => {
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: {
          computationStatus: 'COMPLETE',
          diagnostics: [],
          computationMethod: 'GRAHA_DRISHTI_HOUSE_BASED_V1',
          aspects: [
            { sourcePlanet: Planet.JUPITER, targetHouse: 10, aspectType: 'FULL' }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);

      expect(jupiterResult).toBeDefined();
      expect(jupiterResult!.relevance).toBe('SUPPORTING');
      expect(jupiterResult!.roles).toContain('HOUSE_ASPECTOR');
      expect(jupiterResult!.reasons).toContain('CAREER_HOUSE_ASPECT');
    });
  });

  describe('Non-Career Aspect Ignored', () => {
    it('planet aspecting only non-career houses does not get HOUSE_ASPECTOR role', () => {
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: {
          computationStatus: 'COMPLETE',
          diagnostics: [],
          computationMethod: 'GRAHA_DRISHTI_HOUSE_BASED_V1',
          aspects: [
            { sourcePlanet: Planet.JUPITER, targetHouse: 3, aspectType: 'FULL' },
            { sourcePlanet: Planet.JUPITER, targetHouse: 5, aspectType: 'FULL' }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);

      expect(jupiterResult).toBeDefined();
      expect(jupiterResult!.roles).not.toContain('HOUSE_ASPECTOR');
      expect(jupiterResult!.reasons).not.toContain('CAREER_HOUSE_ASPECT');
    });
  });

  describe('Single Source of Truth: natalGrahaDrishti', () => {
    it('ignores grahaDrishti when both natalGrahaDrishti and grahaDrishti are present with conflicting values', () => {
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: {
          computationStatus: 'COMPLETE',
          diagnostics: [],
          computationMethod: 'GRAHA_DRISHTI_HOUSE_BASED_V1',
          aspects: [
            { sourcePlanet: Planet.JUPITER, targetHouse: 10, aspectType: 'FULL' }
          ]
        },
        grahaDrishti: {
          aspects: [
            { sourcePlanet: Planet.SATURN, targetHouse: 10, aspectType: 'FULL' }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(jupiterResult).toBeDefined();
      expect(jupiterResult!.roles).toContain('HOUSE_ASPECTOR');
      expect(jupiterResult!.reasons).toContain('CAREER_HOUSE_ASPECT');

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).not.toContain('HOUSE_ASPECTOR');
      expect(saturnResult!.reasons).not.toContain('CAREER_HOUSE_ASPECT');
    });

    it('ignores grahaDrishti when natalGrahaDrishti is absent/null', () => {
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: undefined,
        grahaDrishti: {
          aspects: [
            { sourcePlanet: Planet.SATURN, targetHouse: 10, aspectType: 'FULL' }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).not.toContain('HOUSE_ASPECTOR');
      expect(saturnResult!.reasons).not.toContain('CAREER_HOUSE_ASPECT');
    });
  });

  describe('C4 Same-Planet Relationship → No Self-Participant', () => {
    it('same-planet relationship (COMMON_LORD) yields no self-participant', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] },
            { house: 6, lord: Planet.SATURN, sign: 'VIRGO' as any, occupants: [], evidence: [] }
          ]
        } as any
      });

      const evidence = createRelationshipEvidence(10, 6, Planet.SATURN, Planet.SATURN);
      const structural = createMinimalStructural({
        evidence: [evidence]
      });

      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).not.toContain('RELATIONSHIP_PARTICIPANT');
      expect(saturnResult!.reasons).not.toContain('CAREER_RELATIONSHIP');
      expect(saturnResult!.relatedPlanets).toEqual([]);
    });
  });

  describe('C4 Two-Lord Relationship → Other Lord', () => {
    it('two-lord relationship yields the other lord as related planet', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] },
            { house: 6, lord: Planet.MERCURY, sign: 'VIRGO' as any, occupants: [], evidence: [] }
          ]
        } as any
      });

      const evidence = createRelationshipEvidence(10, 6, Planet.SATURN, Planet.MERCURY);
      const structural = createMinimalStructural({
        evidence: [evidence]
      });

      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);
      const mercuryResult = result.find(r => r.planet === Planet.MERCURY);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).toContain('RELATIONSHIP_PARTICIPANT');
      expect(saturnResult!.reasons).toContain('CAREER_RELATIONSHIP');
      expect(saturnResult!.relatedPlanets).toContain(Planet.MERCURY);

      expect(mercuryResult).toBeDefined();
      expect(mercuryResult!.roles).toContain('RELATIONSHIP_PARTICIPANT');
      expect(mercuryResult!.reasons).toContain('CAREER_RELATIONSHIP');
      expect(mercuryResult!.relatedPlanets).toContain(Planet.SATURN);
    });

    it('relatedPlanets order is independent of structural.evidence ordering', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] },
            { house: 6, lord: Planet.MERCURY, sign: 'VIRGO' as any, occupants: [], evidence: [] },
            { house: 11, lord: Planet.VENUS, sign: 'AQUARIUS' as any, occupants: [], evidence: [] }
          ]
        } as any
      });

      const evidence1 = createRelationshipEvidence(10, 6, Planet.SATURN, Planet.MERCURY);
      const evidence2 = createRelationshipEvidence(10, 11, Planet.SATURN, Planet.VENUS);

      const structural1 = createMinimalStructural({
        evidence: [evidence1, evidence2]
      });

      const structural2 = createMinimalStructural({
        evidence: [evidence2, evidence1]
      });

      const input1: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural: structural1 };
      const input2: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural: structural2 };

      const result1 = buildCareerPlanetaryRelevance(input1);
      const result2 = buildCareerPlanetaryRelevance(input2);

      const saturnResult1 = result1.find(r => r.planet === Planet.SATURN);
      const saturnResult2 = result2.find(r => r.planet === Planet.SATURN);

      expect(saturnResult1).toBeDefined();
      expect(saturnResult2).toBeDefined();
      expect(saturnResult1!.relatedPlanets).toEqual(saturnResult2!.relatedPlanets);
    });
  });

  describe('Deterministic 9-Planet Batch + Frozen Collection', () => {
    it('produces results in canonical 9-planet order', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      expect(result).toHaveLength(9);
      expect(result[0].planet).toBe(Planet.SUN);
      expect(result[1].planet).toBe(Planet.MOON);
      expect(result[2].planet).toBe(Planet.MARS);
      expect(result[3].planet).toBe(Planet.MERCURY);
      expect(result[4].planet).toBe(Planet.JUPITER);
      expect(result[5].planet).toBe(Planet.VENUS);
      expect(result[6].planet).toBe(Planet.SATURN);
      expect(result[7].planet).toBe(Planet.RAHU);
      expect(result[8].planet).toBe(Planet.KETU);
    });

    it('produces frozen result array', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      expect(Object.isFrozen(result)).toBe(true);
    });

    it('produces frozen individual result objects', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      for (const item of result) {
        expect(Object.isFrozen(item)).toBe(true);
      }
    });
  });

  describe('Same-Input Determinism', () => {
    it('identical inputs produce identical outputs', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] }
          ]
        } as any,
        planetFacts: {
          ...createMinimalHoroscope().planetFacts,
          [Planet.JUPITER]: { planet: Planet.JUPITER, position: { house: 10, longitude: 0, sign: 'CAPRICORN' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any
        },
        natalGrahaDrishti: {
          computationStatus: 'COMPLETE',
          diagnostics: [],
          computationMethod: 'GRAHA_DRISHTI_HOUSE_BASED_V1',
          aspects: [
            { sourcePlanet: Planet.MERCURY, targetHouse: 6, aspectType: 'FULL' }
          ]
        }
      });

      const evidence = createRelationshipEvidence(10, 6, Planet.SATURN, Planet.MERCURY);
      const structural = createMinimalStructural({
        evidence: [evidence]
      });

      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result1 = buildCareerPlanetaryRelevance(input);
      const result2 = buildCareerPlanetaryRelevance(input);

      expect(result1).toEqual(result2);
    });
  });

  describe('Missing Data → Correct Relevance (with Karaka Correction)', () => {
    it('empty input yields SECONDARY for Saturn (natural karaka) and NEUTRAL for others', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      const saturnResult = result.find(r => r.planet === Planet.SATURN);
      expect(saturnResult).toBeDefined();
      expect(saturnResult!.relevance).toBe('SECONDARY');
      expect(saturnResult!.roles).toContain('NATURAL_KARAKA');

      const nonKarakaPlanets = [
        Planet.SUN, Planet.MOON, Planet.MARS, Planet.MERCURY,
        Planet.JUPITER, Planet.VENUS, Planet.RAHU, Planet.KETU
      ];

      for (const planet of nonKarakaPlanets) {
        const planetResult = result.find(r => r.planet === planet);
        expect(planetResult).toBeDefined();
        expect(planetResult!.relevance).toBe('NEUTRAL');
      }
    });
  });

  describe('Context Building', () => {
    it('buildCareerPlanetaryRelevanceContext sets naturalCareerKaraka and explicitCareerRelevant to false', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();

      const context = buildCareerPlanetaryRelevanceContext(horoscope, structural, Planet.SATURN);

      expect(context.naturalCareerKaraka).toBe(false);
      expect(context.explicitCareerRelevant).toBe(false);
    });

    it('emits deterministic occurrence identities for C5 relevance facts', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] }
          ]
        } as any,
        yogas: {
          yogas: [{
            type: 'TEST_YOGA',
            planets: [Planet.SATURN],
            houses: [10],
            evidence: [{
              ruleId: 'EXISTING_YOGA_RULE',
              sourceOccurrenceId: 'C8_YOGA_SOURCE_OCCURRENCE',
              planets: [Planet.SATURN],
              houses: [10]
            }]
          }]
        } as any
      });
      const structural = createMinimalStructural();

      const first = buildCareerPlanetaryRelevanceContext(horoscope, structural, Planet.SATURN);
      const second = buildCareerPlanetaryRelevanceContext(horoscope, structural, Planet.SATURN);

      expect(first.evidenceOccurrences).toEqual(second.evidenceOccurrences);
      expect(first.evidenceOccurrences).toEqual(expect.arrayContaining([
        expect.objectContaining({
          kind: 'LORDSHIP',
          house: 10,
          occurrenceId: 'C5:LORDSHIP:["SATURN",10]'
        }),
        expect.objectContaining({
          kind: 'OCCUPANCY',
          house: 9,
          occurrenceId: 'C5:OCCUPANCY:["SATURN",9]'
        }),
        expect.objectContaining({
          kind: 'YOGA',
          occurrenceId: 'C8_YOGA_SOURCE_OCCURRENCE'
        }),
        expect.objectContaining({
          kind: 'NATURAL_KARAKA',
          occurrenceId: 'C5:NATURAL_KARAKA:["SATURN"]'
        })
      ]));
    });

    it('strips colliding generated IDs across C5 occurrence families', () => {
      const duplicateOccurrences = dropCollidingGeneratedIds([
        {
          generatedId: 'C5:LORDSHIP:["SATURN",10]',
          occurrence: { kind: 'LORDSHIP', house: 10, occurrenceId: 'C5:LORDSHIP:["SATURN",10]' }
        },
        {
          generatedId: 'C5:LORDSHIP:["SATURN",10]',
          occurrence: { kind: 'LORDSHIP', house: 10, occurrenceId: 'C5:LORDSHIP:["SATURN",10]' }
        },
        {
          generatedId: 'C5:OCCUPANCY:["SATURN",9]',
          occurrence: { kind: 'OCCUPANCY', house: 9, occurrenceId: 'C5:OCCUPANCY:["SATURN",9]' }
        },
        {
          generatedId: 'C5:OCCUPANCY:["SATURN",9]',
          occurrence: { kind: 'OCCUPANCY', house: 9, occurrenceId: 'C5:OCCUPANCY:["SATURN",9]' }
        },
        {
          generatedId: 'C5:YOGA:["SAME","FACT"]',
          occurrence: { kind: 'YOGA', occurrenceId: 'C5:YOGA:["SAME","FACT"]' }
        },
        {
          generatedId: 'C5:YOGA:["SAME","FACT"]',
          occurrence: { kind: 'YOGA', occurrenceId: 'C5:YOGA:["SAME","FACT"]' }
        },
        {
          generatedId: 'C5:NATURAL_KARAKA:["SATURN"]',
          occurrence: { kind: 'NATURAL_KARAKA', occurrenceId: 'C5:NATURAL_KARAKA:["SATURN"]' }
        },
        {
          generatedId: 'C5:NATURAL_KARAKA:["SATURN"]',
          occurrence: { kind: 'NATURAL_KARAKA', occurrenceId: 'C5:NATURAL_KARAKA:["SATURN"]' }
        }
      ], 'C5:');

      expect(duplicateOccurrences).toHaveLength(8);
      expect(duplicateOccurrences.every(item => item.occurrenceId === undefined)).toBe(true);
      expect(duplicateOccurrences.every(
        item => item.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
      )).toBe(true);
    });

    it('retains distinct generated IDs and reports duplicate supplied IDs', () => {
      const distinctFacts = dropCollidingGeneratedIds([
        {
          generatedId: 'C5:LORDSHIP:["SATURN",10]',
          occurrence: { kind: 'LORDSHIP', house: 10, occurrenceId: 'C5:LORDSHIP:["SATURN",10]' }
        },
        {
          generatedId: 'C5:LORDSHIP:["SATURN",6]',
          occurrence: { kind: 'LORDSHIP', house: 6, occurrenceId: 'C5:LORDSHIP:["SATURN",6]' }
        },
        {
          generatedId: 'C5:OCCUPANCY:["SATURN",10]',
          occurrence: { kind: 'OCCUPANCY', house: 10, occurrenceId: 'C5:OCCUPANCY:["SATURN",10]' }
        }
      ], 'C5:');
      const duplicateSuppliedYogaIds = dropCollidingGeneratedIds([
        {
          generatedId: 'C5:YOGA:["rule","fact-1"]',
          suppliedId: 'C8_YOGA_SOURCE_1',
          occurrence: { kind: 'YOGA', occurrenceId: 'C8_YOGA_SOURCE_1' }
        },
        {
          generatedId: 'C5:YOGA:["rule","fact-2"]',
          suppliedId: 'C8_YOGA_SOURCE_1',
          occurrence: { kind: 'YOGA', occurrenceId: 'C8_YOGA_SOURCE_1' }
        }
      ], 'C5:');

      expect(distinctFacts.map(item => item.occurrenceId)).toEqual([
        'C5:LORDSHIP:["SATURN",10]',
        'C5:LORDSHIP:["SATURN",6]',
        'C5:OCCUPANCY:["SATURN",10]'
      ]);
      expect(duplicateSuppliedYogaIds.every(item => item.occurrenceId === undefined)).toBe(true);
      expect(duplicateSuppliedYogaIds.every(
        item => item.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
      )).toBe(true);
    });

    it('buildCareerPlanetaryRelevanceContexts produces frozen array', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();

      const contexts = buildCareerPlanetaryRelevanceContexts({ horoscope, structural });

      expect(Object.isFrozen(contexts)).toBe(true);
    });

    it('buildCareerPlanetaryRelevanceContexts produces frozen individual contexts', () => {
      const horoscope = createMinimalHoroscope();
      const structural = createMinimalStructural();

      const contexts = buildCareerPlanetaryRelevanceContexts({ horoscope, structural });

      for (const context of contexts) {
        expect(Object.isFrozen(context)).toBe(true);
      }
    });
  });

  describe('Fallback Data Reading', () => {
    it('reads house lord from houseAnalysis.houses array', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] }
          ]
        } as any
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult!.relevance).toBe('PRIMARY');
    });

    it('reads house lord from houseAnalysis.houses record', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: {
            10: { lord: Planet.SATURN }
          }
        } as any
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult!.relevance).toBe('PRIMARY');
    });

    it('falls back to bhavaFacts for house lord', () => {
      const horoscope = createMinimalHoroscope({
        bhavaFacts: {
          10: { lord: Planet.SATURN } as any
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult!.relevance).toBe('PRIMARY');
    });



    it('reads planet house from planetFacts.house', () => {
      const horoscope = createMinimalHoroscope({
        planetFacts: {
          ...createMinimalHoroscope().planetFacts,
          [Planet.JUPITER]: { planet: Planet.JUPITER, house: 10 } as any
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);

      expect(jupiterResult!.roles).toContain('HOUSE_OCCUPANT');
    });

    it('reads planet house from planetFacts.position.house', () => {
      const horoscope = createMinimalHoroscope({
        planetFacts: {
          ...createMinimalHoroscope().planetFacts,
          [Planet.JUPITER]: { planet: Planet.JUPITER, position: { house: 10, longitude: 0, sign: 'CAPRICORN' as any, signLongitude: 0, motion: { speed: 0, retrograde: false, stationary: false } } } as any
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);

      expect(jupiterResult!.roles).toContain('HOUSE_OCCUPANT');
    });
  });

  describe('Real Engine-Produced Horoscope Integration', () => {
    it('reads real engine-produced Horoscope and produces non-empty relevance for 10th-lord and career-house occupant', () => {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const structural = buildCareerStructuralReasoning({ horoscope });
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      // Verify we get results for all 9 planets
      expect(result).toHaveLength(9);

      // Find the 10th house lord from the real horoscope using houseAnalysis
      const tenthHouseLord = horoscope.houseAnalysis?.houses
        ? (Array.isArray(horoscope.houseAnalysis.houses)
          ? horoscope.houseAnalysis.houses.find((h: any) => h.house === 10)?.lord
          : horoscope.houseAnalysis.houses[10]?.lord)
        : horoscope.bhavaFacts?.[10]?.lord ?? horoscope.bhavas?.[10]?.lord;

      // Verify the 10th-lord gets CAREER_LORD role
      expect(tenthHouseLord).toBeDefined();
      const tenthLordResult = result.find(r => r.planet === tenthHouseLord);
      expect(tenthLordResult).toBeDefined();
      expect(tenthLordResult!.roles).toContain('CAREER_LORD');
      expect(tenthLordResult!.relevance).not.toBe('NEUTRAL');

      // Find at least one planet occupying a career house using houseAnalysis
      const careerHouses = [...CAREER_PRIMARY_HOUSES, ...CAREER_SUPPORTING_HOUSES, ...CAREER_CHALLENGING_HOUSES];
      let careerHouseOccupant: Planet | undefined;
      for (const house of careerHouses) {
        const houseData = horoscope.houseAnalysis?.houses
          ? (Array.isArray(horoscope.houseAnalysis.houses)
            ? horoscope.houseAnalysis.houses.find((h: any) => h.house === house)
            : horoscope.houseAnalysis.houses[house])
          : undefined;
        const occupants = houseData?.occupants ?? [];
        if (occupants.length > 0) {
          careerHouseOccupant = occupants[0];
          break;
        }
      }

      // Verify career-house occupant gets HOUSE_OCCUPANT role
      expect(careerHouseOccupant).toBeDefined();
      const occupantResult = result.find(r => r.planet === careerHouseOccupant);
      expect(occupantResult).toBeDefined();
      expect(occupantResult!.roles).toContain('HOUSE_OCCUPANT');
      expect(occupantResult!.relevance).not.toBe('NEUTRAL');

      // Verify all canonical planets exist and have house information
      for (const planet of CANONICAL_PLANET_ORDER) {
        expect(horoscope.planetFacts[planet]).toBeDefined();
        const planetFact = horoscope.planetFacts[planet];
        const house = planetFact?.house ?? planetFact?.position?.house;
        expect(house).toBeDefined();
      }

      // At minimum, verify that some planets have non-NEUTRAL relevance
      const nonNeutralResults = result.filter(r => r.relevance !== 'NEUTRAL');
      expect(nonNeutralResults.length).toBeGreaterThan(0);
    });

    it('uses natalGrahaDrishti as the canonical C5 aspect source', () => {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const structural = buildCareerStructuralReasoning({ horoscope });
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);

      // Compute the set of planets that actually aspect a canonical career house
      const careerHouses = new Set([...CAREER_PRIMARY_HOUSES, ...CAREER_SUPPORTING_HOUSES, ...CAREER_CHALLENGING_HOUSES]);
      const aspects = horoscope.natalGrahaDrishti?.aspects ?? [];
      const expectedAspectors = new Set<Planet>();

      for (const aspect of aspects) {
        if (aspect.targetHouse !== undefined && careerHouses.has(aspect.targetHouse)) {
          expectedAspectors.add(aspect.sourcePlanet);
        }
      }

      // Get the actual HOUSE_ASPECTOR planets from C5 output
      const actualAspectors = new Set(
        result
          .filter(r => r.roles.includes('HOUSE_ASPECTOR'))
          .map(r => r.planet)
      );

      // Assert exact match between derived expectations and C5 output
      expect(actualAspectors).toEqual(expectedAspectors);
    });
  });

  describe('Yoga Participation → CONDITIONAL Path', () => {
    it('planet participating in career-relevant yoga gets yoga participation with CONDITIONAL path', () => {
      const horoscope = createMinimalHoroscope({
        yogas: {
          yogas: [
            {
              type: 'RAJA_YOGA' as any,
              category: 'RAJA' as any,
              planets: [Planet.JUPITER, Planet.VENUS],
              houses: [10, 9],
              evidence: [] as any,
              strength: 'STRONG' as any
            }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const jupiterResult = result.find(r => r.planet === Planet.JUPITER);
      const venusResult = result.find(r => r.planet === Planet.VENUS);

      expect(jupiterResult).toBeDefined();
      expect(jupiterResult!.roles).toContain('YOGA_PARTICIPANT');
      expect(jupiterResult!.reasons).toContain('CAREER_YOGA');
      expect(jupiterResult!.relevance).toBe('CONDITIONAL');

      expect(venusResult).toBeDefined();
      expect(venusResult!.roles).toContain('YOGA_PARTICIPANT');
      expect(venusResult!.reasons).toContain('CAREER_YOGA');
      expect(venusResult!.relevance).toBe('CONDITIONAL');
    });

    it('planet not participating in any yoga has careerYogaParticipation false', () => {
      const horoscope = createMinimalHoroscope({
        yogas: {
          yogas: [
            {
              type: 'RAJA_YOGA' as any,
              category: 'RAJA' as any,
              planets: [Planet.JUPITER, Planet.VENUS],
              houses: [10, 9],
              evidence: [] as any,
              strength: 'STRONG' as any
            }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const marsResult = result.find(r => r.planet === Planet.MARS);

      expect(marsResult).toBeDefined();
      expect(marsResult!.roles).not.toContain('YOGA_PARTICIPANT');
      expect(marsResult!.reasons).not.toContain('CAREER_YOGA');
    });
  });

  describe('CHALLENGING_LORD (8H/12H) Cases', () => {
    it('planet ruling 8th house gets CHALLENGING_LORD role', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 8, lord: Planet.SATURN, sign: 'SCORPIO' as any, occupants: [], evidence: [] }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).toContain('CHALLENGING_LORD');
      expect(saturnResult!.reasons).toContain('CHALLENGING_LORDSHIP');
    });

    it('planet ruling 12th house gets CHALLENGING_LORD role', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 12, lord: Planet.SATURN, sign: 'PISCES' as any, occupants: [], evidence: [] }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).toContain('CHALLENGING_LORD');
      expect(saturnResult!.reasons).toContain('CHALLENGING_LORDSHIP');
    });

    it('planet ruling both primary and challenging houses gets both roles', () => {
      const horoscope = createMinimalHoroscope({
        houseAnalysis: {
          houses: [
            { house: 10, lord: Planet.SATURN, sign: 'CAPRICORN' as any, occupants: [], evidence: [] },
            { house: 8, lord: Planet.SATURN, sign: 'SCORPIO' as any, occupants: [], evidence: [] }
          ]
        }
      });

      const structural = createMinimalStructural();
      const input: CareerPlanetaryRelevanceIntegrationInput = { horoscope, structural };

      const result = buildCareerPlanetaryRelevance(input);
      const saturnResult = result.find(r => r.planet === Planet.SATURN);

      expect(saturnResult).toBeDefined();
      expect(saturnResult!.roles).toContain('CAREER_LORD');
      expect(saturnResult!.roles).toContain('CHALLENGING_LORD');
      expect(saturnResult!.reasons).toContain('PRIMARY_LORDSHIP');
      expect(saturnResult!.reasons).toContain('CHALLENGING_LORDSHIP');
    });
  });

  describe('CW-05D — qualified career-house aspect detail', () => {
    function horoscopeWithAspects(
      aspects: readonly Record<string, unknown>[]
    ): Horoscope {
      return createMinimalHoroscope({
        natalGrahaDrishti: {
          aspects: [...aspects],
          computationStatus: 'COMPLETE',
          diagnostics: []
        } as any
      });
    }

    const structural = createMinimalStructural();

    it('exposes aspect type, target house, and source nature for outgoing career-house aspects', () => {
      // Jupiter (house 5, no career lordship) casts a full aspect onto house 10.
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          sourceHouse: 5,
          targetHouse: 10
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.relevance).toBe('SUPPORTING');
      expect(jupiter.roles).toContain('HOUSE_ASPECTOR');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({
          aspectType: 'FULL_7TH',
          targetHouse: 10,
          targetPlanet: Planet.SATURN,
          houseCategory: 'PRIMARY',
          qualified: true,
          sourceNature: 'NATURAL_BENEFIC'
        })
      ]);
    });

    it('preserves the C6 aspect occurrence ID in C5 relevance evidence', () => {
      const sourceOccurrenceId = 'C6_ASPECT_OCCURRENCE_001';
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          occurrenceId: sourceOccurrenceId,
          sourceHouse: 5,
          targetHouse: 10
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(item => item.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects?.[0]?.occurrenceId).toBe(sourceOccurrenceId);
      expect(jupiter.evidenceOccurrences).toContainEqual({
        kind: 'ASPECT',
        house: 10,
        occurrenceId: sourceOccurrenceId
      });
    });

    it('marks aspects onto supporting career houses as qualified=false', () => {
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          targetHouse: 2
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({
          targetHouse: 2,
          houseCategory: 'SUPPORTING',
          qualified: false
        })
      ]);
    });

    it('filters out aspects onto non-career houses', () => {
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          targetHouse: 5
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('marks aspects onto challenging career houses (8H/12H) as qualified=false', () => {
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          targetHouse: 12
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({
          targetHouse: 12,
          houseCategory: 'CHALLENGING',
          qualified: false
        })
      ]);
    });

    it('omits validated aspect records that carry no targetHouse', () => {
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.JUPITER,
          targetPlanet: Planet.SATURN,
          aspectType: 'FULL_7TH',
          sourceHouse: 5
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it.each([0, 13, 1.5, 'X'])(
      'rejects aspect records with invalid targetHouse value %s',
      (targetHouse) => {
        const horoscope = horoscopeWithAspects([
          {
            sourcePlanet: Planet.JUPITER,
            targetPlanet: Planet.SATURN,
            aspectType: 'FULL_7TH',
            targetHouse
          }
        ]);

        const result = buildCareerPlanetaryRelevance({ horoscope, structural });
        const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

        // The record fails structural validation upstream and never reaches
        // careerHouseAspects — malformed evidence is not negative evidence.
        expect(jupiter.careerHouseAspects).toEqual([]);
      }
    );

    it('preserves outgoing/incoming separation: aspects the planet receives do not appear as its own career-house aspects', () => {
      // Saturn casts onto house 10; Jupiter merely receives the aspect.
      const horoscope = horoscopeWithAspects([
        {
          sourcePlanet: Planet.SATURN,
          targetPlanet: Planet.JUPITER,
          aspectType: 'FULL_7TH',
          sourceHouse: 9,
          targetHouse: 5
        }
      ]);

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('ignores the legacy grahaDrishti feed entirely', () => {
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: {
          aspects: [],
          computationStatus: 'COMPLETE',
          diagnostics: []
        } as any,
        grahaDrishti: {
          aspects: [
            {
              sourcePlanet: Planet.JUPITER,
              targetPlanet: Planet.SATURN,
              aspectType: 'FULL_7TH',
              targetHouse: 10
            }
          ]
        } as any
      });

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerHouseAspects).toEqual([]);
    });
  });

  describe('CW-05D — aspect-feed availability carried through to C9', () => {
    const structural = createMinimalStructural();

    function horoscopeWithFeed(
      aspects: readonly Record<string, unknown>[],
      computationStatus: 'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE' = 'COMPLETE'
    ): Horoscope {
      return createMinimalHoroscope({
        natalGrahaDrishti: {
          aspects: [...aspects],
          computationStatus,
          diagnostics: []
        } as any
      });
    }

    const jupiterToTenth = Object.freeze({
      sourcePlanet: Planet.JUPITER,
      targetPlanet: Planet.SATURN,
      aspectType: 'FULL_7TH',
      sourceHouse: 5,
      targetHouse: 10
    });

    it('(a) complete clean feed with valid 10H aspect → AVAILABLE, detail preserved', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([jupiterToTenth]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('AVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({ targetHouse: 10, qualified: true })
      ]);
    });

    it('(b) PARTIAL producer with valid 10H aspect → PARTIAL, records still preserved', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([jupiterToTenth], 'PARTIAL'),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('PARTIAL');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({ targetHouse: 10, qualified: true })
      ]);
    });

    it('(c) COMPLETE producer + one malformed unrelated record → PARTIAL (feed degraded), valid detail preserved', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([
          jupiterToTenth,
          // Malformed: missing targetPlanet — rejected into diagnostics and
          // degrades the whole feed even though it belongs to another planet.
          { sourcePlanet: Planet.SATURN, aspectType: 'FULL_7TH', targetHouse: 10 }
        ]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('PARTIAL');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({ targetHouse: 10, qualified: true })
      ]);
    });

    it('(d) UNAVAILABLE producer with valid records present → UNAVAILABLE, records still preserved', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([jupiterToTenth], 'UNAVAILABLE'),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('UNAVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({ targetHouse: 10, qualified: true })
      ]);
    });

    it('(e) complete feed carrying only MIXED/UNASSESSED source natures → AVAILABLE feed, unresolved detail preserved', () => {
      // Saturn is natural malefic; a functional BENEFIC classification makes
      // the resolved source nature MIXED — never positive eligibility.
      const horoscope = createMinimalHoroscope({
        natalGrahaDrishti: {
          aspects: [
            {
              sourcePlanet: Planet.SATURN,
              targetPlanet: Planet.JUPITER,
              aspectType: 'FULL_7TH',
              sourceHouse: 9,
              targetHouse: 10
            }
          ],
          computationStatus: 'COMPLETE',
          diagnostics: []
        } as any,
        functionalNatureIntegration: {
          planets: {
            [Planet.SATURN]: { functionalNature: 'BENEFIC' }
          }
        } as any
      });

      const result = buildCareerPlanetaryRelevance({ horoscope, structural });
      const saturn = result.find(r => r.planet === Planet.SATURN)!;

      expect(saturn.careerAspectFeedAvailability).toBe('AVAILABLE');
      expect(saturn.careerHouseAspects).toEqual([
        expect.objectContaining({
          targetHouse: 10,
          qualified: true,
          sourceNature: 'MIXED'
        })
      ]);
    });

    it.each([
      [2, 'SUPPORTING'],
      [6, 'SUPPORTING'],
      [11, 'SUPPORTING'],
      [8, 'CHALLENGING'],
      [12, 'CHALLENGING']
    ] as const)(
      '(f) valid aspect to house %i (%s) → detail preserved but qualified=false',
      (targetHouse, houseCategory) => {
        const result = buildCareerPlanetaryRelevance({
          horoscope: horoscopeWithFeed([
            {
              sourcePlanet: Planet.JUPITER,
              targetPlanet: Planet.SATURN,
              aspectType: 'FULL_7TH',
              targetHouse
            }
          ]),
          structural
        });
        const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

        expect(jupiter.careerAspectFeedAvailability).toBe('AVAILABLE');
        expect(jupiter.careerHouseAspects).toEqual([
          expect.objectContaining({ targetHouse, houseCategory, qualified: false })
        ]);
      }
    );

    it('(g) record without targetHouse is skipped from details while feed stays AVAILABLE', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([
          {
            sourcePlanet: Planet.JUPITER,
            targetPlanet: Planet.SATURN,
            aspectType: 'FULL_7TH',
            sourceHouse: 5
          }
        ]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('AVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('(g) invalid targetHouse degrades the feed to PARTIAL', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([
          {
            sourcePlanet: Planet.JUPITER,
            targetPlanet: Planet.SATURN,
            aspectType: 'FULL_7TH',
            targetHouse: 13
          }
        ]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('PARTIAL');
      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('(g) missing targetPlanet degrades the feed to PARTIAL', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([
          {
            sourcePlanet: Planet.JUPITER,
            aspectType: 'FULL_7TH',
            targetHouse: 10
          }
        ]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('PARTIAL');
      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('(h) multiple aspects — one eligible + one unresolved — feed assessment still governs', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([
          jupiterToTenth,
          {
            sourcePlanet: Planet.JUPITER,
            targetPlanet: Planet.MARS,
            aspectType: 'FULL_7TH',
            targetHouse: 11
          }
        ]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('AVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([
        expect.objectContaining({ targetHouse: 11, qualified: false }),
        expect.objectContaining({ targetHouse: 10, qualified: true })
      ]);
    });

    it('empty complete feed → AVAILABLE (legitimately empty is not missing)', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: horoscopeWithFeed([]),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('AVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([]);
    });

    it('absent natalGrahaDrishti report → UNAVAILABLE', () => {
      const result = buildCareerPlanetaryRelevance({
        horoscope: createMinimalHoroscope({ natalGrahaDrishti: undefined }),
        structural
      });
      const jupiter = result.find(r => r.planet === Planet.JUPITER)!;

      expect(jupiter.careerAspectFeedAvailability).toBe('UNAVAILABLE');
      expect(jupiter.careerHouseAspects).toEqual([]);
    });
  });
});
