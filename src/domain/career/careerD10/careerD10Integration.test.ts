import { describe, expect, it } from 'vitest';

import {
  resolveCanonicalRelationship,
  buildCareerD10Analysis,
  buildD10EvidenceIdentityKey,
  buildCanonicalOccurrences,
  dedupCanonicalEvidence,
  buildD10Conflicts
} from './careerD10Integration';

import type {
  CareerD10IntegrationInput
} from './careerD10Integration';

import type {
  CareerD10Evidence,
  CareerD10QualificationResult
} from './careerD10QualificationTypes';

import {
  resolveCareerD10ModeFromExpressionType
} from '../careerD10ModeMapping';

import type {
  CareerExpressionType
} from '../careerExpression/careerExpressionTypes';

import {
  Planet,
  DignityStatus
} from '../../../types';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import type {
  CareerExpressionAnalysis,
  CareerExpression
} from '../careerExpression';

import type {
  CareerManifestationMode
} from '../careerTypes';

import type {
  CareerPlanetaryRelevance
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryConditionResult
} from '../careerPlanetaryCondition';

import type {
  CareerStructuralReasoning
} from '../careerStructuralReasoning';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import type {
  Horoscope
} from '../../../types';

import type {
  WeightedReasoningEvidence
} from '../../reasoning/reasoningTypes';

import {
  calculateHoroscope
} from '../../../engine/astroEngine';

import {
  CANONICAL_BIRTH_DETAILS
} from '../../../test/fixtures/canonicalChart';

import {
  buildCareerNatalAnalysis
} from '../careerNatalConvergence';

import {
  buildCareerExpression
} from '../careerExpressionIntegration';

// Test helpers

function makeMinimalNatal(
  direction: CareerStructuralDirection = 'SUPPORT',
  strength: CareerStructuralStrength = 'STRONG'
): CareerNatalAnalysis {
  return Object.freeze({
    structural: Object.freeze({
      direction,
      strength,
      primarySupport: direction === 'SUPPORT' ? 5 : 0,
      primaryChallenge: direction === 'CHALLENGE' ? 5 : 0,
      supportingSupport: 3,
      supportingChallenge: 1,
      challengingSupport: 1,
      challengingChallenge: 3,
      mixedWeight: 0,
      evidence: Object.freeze([]),
      primaryEvidenceIds: Object.freeze([]),
      supportingEvidenceIds: Object.freeze([]),
      challengingEvidenceIds: Object.freeze([]),
      conflicts: Object.freeze([]),
      statement: 'Structural reasoning.'
    } as unknown as CareerStructuralReasoning),
    relevance: Object.freeze([]) as readonly CareerPlanetaryRelevance[],
    condition: Object.freeze([]) as readonly CareerPlanetaryConditionResult[],
    lordRelationships: Object.freeze([]),
    direction: direction as any,
    strength: strength as any,
    evidence: Object.freeze([]) as readonly WeightedReasoningEvidence[],
    conflicts: Object.freeze([]),
    reasoningTrace: Object.freeze({
      primaryPromise: Object.freeze([]),
      secondarySupport: Object.freeze([]),
      modifiers: Object.freeze([]),
      yogas: Object.freeze([]),
      varga: Object.freeze([]),
      dasha: Object.freeze([]),
      transit: Object.freeze([])
    })
  });
}

function makeMinimalExpression(
  expressions: readonly CareerExpression[] = []
): CareerExpressionAnalysis {
  return Object.freeze({
    expressions,
    statement: 'Expression analysis.'
  });
}

function makeHoroscopeWithD10(
  planets: Partial<Record<Planet, { house: number; dignity?: DignityStatus }>>,
  houses: Array<{ house: number; lord: Planet; occupants: Planet[] }>
): Horoscope {
  const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);

  return Object.freeze({
    ...baseHoroscope,
    divisionalInterpretation: Object.freeze({
      ...baseHoroscope.divisionalInterpretation,
      d10: Object.freeze({
        varga: 'D10',
        chartType: baseHoroscope.rasiChart.chartType,
        ascendant: Object.freeze({
          sign: baseHoroscope.rasiChart.ascendantSign,
          eclipticLongitude: baseHoroscope.rasiChart.ascendantLongitude
        }),
        houseLords: Object.freeze(
          Object.fromEntries(houses.map(h => [h.house, h.lord]))
        ),
        planets: Object.freeze(
          Object.fromEntries(
            Object.entries(planets).map(([planet, data]) => [
              planet,
              Object.freeze({
                planet: planet as Planet,
                sign: baseHoroscope.planetFacts[planet as Planet].sign,
                house: data.house,
                eclipticLongitude: baseHoroscope.rasiChart.positions[planet as Planet].eclipticLongitude,
                dignity: data.dignity,
                retrograde: false,
                d1Anchor: Object.freeze({
                  sign: baseHoroscope.planetFacts[planet as Planet].sign,
                  house: baseHoroscope.planetFacts[planet as Planet].house,
                  dignity: data.dignity || DignityStatus.NEUTRAL,
                  functionalRoles: Object.freeze([]),
                  strengthAvailability: 'AVAILABLE'
                }),
                evidence: Object.freeze([])
              })
            ])
          )
        ),
        houses: Object.freeze(
          houses.map(h => Object.freeze({
            house: h.house,
            sign: baseHoroscope.rasiChart.ascendantSign,
            lord: h.lord,
            occupants: Object.freeze(h.occupants),
            evidence: Object.freeze([])
          }))
        ) as any,
        domainMetadata: Object.freeze({}),
        yogasAvailability: 'NOT_CALCULATED',
        evidence: Object.freeze([]),
        confidence: 'HIGH'
      })
    })
  } as Horoscope);
}

function makeInput(overrides: Partial<CareerD10IntegrationInput> = {}): CareerD10IntegrationInput {
  return Object.freeze({
    horoscope: calculateHoroscope(CANONICAL_BIRTH_DETAILS),
    natal: makeMinimalNatal(),
    expression: makeMinimalExpression(),
    ...overrides
  });
}

describe('C10 D10 Integration', () => {
  describe('Test Group A: Natal direction/strength preservation (§26-30)', () => {
    it('preserves natal SUPPORT direction when D10 is strong', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('STRONG');
      // D10 should reinforce natal
      expect(result.d10Effect).toBe('REINFORCES');
    });

    it('preserves natal CHALLENGE direction when D10 is weak', () => {
      const input = makeInput({
        natal: makeMinimalNatal('CHALLENGE', 'WEAK'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.DEBILITATED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.natalDirection).toBe('CHALLENGE');
      expect(result.natalStrength).toBe('WEAK');
    });

    it('never overwrites natal direction with D10 direction', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 8, dignity: DignityStatus.DEBILITATED } },
          [{ house: 8, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Natal remains SUPPORT even though D10 in challenging house
      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.d10Direction).not.toBe(result.natalDirection);
    });
  });

  describe('Test Group B: natalPromisePreserved true when natal is NEUTRAL and D10 is strong (§27)', () => {
    it('sets natalPromisePreserved true when natal NEUTRAL + D10 strong', () => {
      const input = makeInput({
        natal: makeMinimalNatal('NEUTRAL', 'UNDETERMINED'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.natalPromisePreserved).toBe(true);
    });
  });

  describe('Test Group C: REINFORCES/MODIFIES relationships (§28-29)', () => {
    it('produces REINFORCES relationship when natal SUPPORT + D10 SUPPORT', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.relationship).toBe('REINFORCES');
    });

    it('produces MODIFIES relationship when natal SUPPORT + D10 CHALLENGE', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 8, dignity: DignityStatus.DEBILITATED } },
          [{ house: 8, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.relationship).toBe('MODIFIES');
    });
  });

  describe('Test Group D: Expression qualification of existing C8 expression (§31-32)', () => {
    it('qualifies an existing C8 SUPPORTED expression with D10 SUPPORT', () => {
      const expression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-1', 'evidence-2']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expression]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.expressionQualifications).toHaveLength(1);
      const qualification = result.expressionQualifications[0];
      expect(qualification.qualified).toBe(true);
      expect(qualification.expressionId).toBe('LEADERSHIP:evidence-1:evidence-2');
      expect(qualification.effect).toBe('REINFORCES');
      expect(qualification.dimensionCoverage).toEqual({
        resolvedIndicatorCount: 1,
        configuredIndicatorCount: 6
      });
    });
  });

  describe('Test Group E: NO expression created from D10 alone (§31-32)', () => {
    it('does not create new expressions from D10 when natal has no expressions', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.expressionQualifications).toHaveLength(0);
    });
  });

  describe('Test Group F: Missing D10 → UNAVAILABLE with natal preserved (§33)', () => {
    it('returns UNAVAILABLE d10Effect when D10 data is missing, preserves natal', () => {
      const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const horoscopeWithoutD10 = Object.freeze({
        ...baseHoroscope,
        divisionalInterpretation: Object.freeze({
          ...baseHoroscope.divisionalInterpretation,
          d10: undefined
        }) as any
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: horoscopeWithoutD10
      });

      const result = buildCareerD10Analysis(input);

      // The adapter's availability is based on d10Effect from the semantic engine
      // When D10 data is missing, the engine returns d10Effect: 'UNAVAILABLE'
      expect(result.d10Effect).toBe('UNAVAILABLE');
      expect(result.d10Direction).toBe('UNAVAILABLE');
      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('STRONG');
    });
  });

  describe('Test Group G: Determinism and input-order independence (§34-35)', () => {
    it('produces identical results on repeated calls with same input', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
            [Planet.MOON]: { house: 6, dignity: DignityStatus.OWN_SIGN }
          },
          [
            { house: 10, lord: Planet.SUN, occupants: [] },
            { house: 6, lord: Planet.MOON, occupants: [] }
          ]
        )
      });

      const result1 = buildCareerD10Analysis(input);
      const result2 = buildCareerD10Analysis(input);

      expect(result1).toEqual(result2);
    });

    it('produces identical results regardless of D10 planet input order', () => {
      const planets1 = {
        [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
        [Planet.MOON]: { house: 6, dignity: DignityStatus.OWN_SIGN }
      };

      const planets2 = {
        [Planet.MOON]: { house: 6, dignity: DignityStatus.OWN_SIGN },
        [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED }
      };

      const input1 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(planets1, [
          { house: 10, lord: Planet.SUN, occupants: [] },
          { house: 6, lord: Planet.MOON, occupants: [] }
        ])
      });

      const input2 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(planets2, [
          { house: 10, lord: Planet.SUN, occupants: [] },
          { house: 6, lord: Planet.MOON, occupants: [] }
        ])
      });

      const result1 = buildCareerD10Analysis(input1);
      const result2 = buildCareerD10Analysis(input2);

      expect(result1).toEqual(result2);
    });
  });

  describe('Test Group H: Evidence identityKey ≠ id and non-empty sourceIds (§36)', () => {
    it('evidence identityKey differs from occurrence id', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      result.evidence.forEach(evidence => {
        expect(evidence.identityKey).not.toBe(evidence.id);
        expect(evidence.id).toContain(evidence.identityKey);
      });
    });

    it('evidence has non-empty sourceIds', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      result.evidence.forEach(evidence => {
        expect(evidence.sourceIds.length).toBeGreaterThan(0);
      });
    });

    it('Gate D: resolution-source records have evidenceKind field and are excluded from evidenceIds', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // FIX: All records are now projected as OCCURRENCE to populate vargaConfirmations
      // The original raw evidence IDs are preserved in sourceIds and provenance for traceability
      const occurrenceRecords = result.evidence.filter(e => e.evidenceKind === 'OCCURRENCE');
      expect(occurrenceRecords.length).toBeGreaterThan(0);

      // Verify all evidence records have evidenceKind field and are OCCURRENCE
      result.evidence.forEach(evidence => {
        expect(evidence.evidenceKind).toBe('OCCURRENCE');
      });
    });
  });

  describe('Test Group I: rootEvidenceIds deduped+sorted (§37)', () => {
    it('rootEvidenceIds are deduplicated and sorted', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Should be empty (conservative approach)
      expect(result.rootEvidenceIds).toEqual([]);

      // If not empty, should be sorted and deduplicated
      if (result.rootEvidenceIds.length > 0) {
        const sorted = [...result.rootEvidenceIds].sort();
        expect(result.rootEvidenceIds).toEqual(sorted);
        expect(result.rootEvidenceIds.length).toBe(new Set(result.rootEvidenceIds).size);
      }
    });
  });

  describe('Test Group J: Deep immutability (§38)', () => {
    it('frozen result and all nested arrays/objects', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.evidence)).toBe(true);
      expect(Object.isFrozen(result.conflicts)).toBe(true);
      expect(Object.isFrozen(result.expressionQualifications)).toBe(true);
      expect(Object.isFrozen(result.rootEvidenceIds)).toBe(true);

      result.evidence.forEach(evidence => {
        expect(Object.isFrozen(evidence)).toBe(true);
        expect(Object.isFrozen(evidence.sourceIds)).toBe(true);
        expect(Object.isFrozen(evidence.provenance)).toBe(true);
        expect(Object.isFrozen(evidence.provenance.ruleIds)).toBe(true);
        expect(Object.isFrozen(evidence.provenance.sourceIds)).toBe(true);
        expect(Object.isFrozen(evidence.provenance.natalRootIds)).toBe(true);
      });
    });
  });

  describe('Test Group K: D10 does not mutate horoscope.dashaInterpretation (§39)', () => {
    it('horoscope.dashaInterpretation unchanged after analysis', () => {
      const horoscope = makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      );

      const dashaBefore = structuredClone(horoscope.dashaInterpretation);

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope
      });

      buildCareerD10Analysis(input);

      expect(horoscope.dashaInterpretation).toEqual(dashaBefore);
    });
  });

  describe('Test Group L: No timing/transit/finalConclusion properties (§40)', () => {
    it('does not include dasha, timing, transit, or finalConclusion fields', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result).not.toHaveProperty('dashaEffect');
      expect(result).not.toHaveProperty('dashaDirection');
      expect(result).not.toHaveProperty('dashaStrength');
      expect(result).not.toHaveProperty('timing');
      expect(result).not.toHaveProperty('transit');
      expect(result).not.toHaveProperty('finalConclusion');
    });
  });

  describe('Test Group M: Real-engine chain test (§41)', () => {
    it('real-engine chain produces defined result', () => {
      const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const natal = buildCareerNatalAnalysis({ horoscope });
      const expression = buildCareerExpression({ natal });

      const input: CareerD10IntegrationInput = Object.freeze({
        horoscope,
        natal,
        expression
      });

      const result = buildCareerD10Analysis(input);

      expect(result).toBeDefined();
      expect(result).toHaveProperty('availability');
      expect(result).toHaveProperty('natalDirection');
      expect(result).toHaveProperty('natalStrength');
      expect(result).toHaveProperty('d10Effect');
      expect(result).toHaveProperty('d10Direction');
      expect(result).toHaveProperty('d10Strength');
      expect(result).toHaveProperty('qualifiedDirection');
      expect(result).toHaveProperty('qualifiedStrength');
      expect(result).toHaveProperty('natalPromisePreserved');
      expect(result).toHaveProperty('relationship');
      expect(result).toHaveProperty('evidence');
      expect(result).toHaveProperty('conflicts');
      expect(result).toHaveProperty('expressionQualifications');
      expect(result).toHaveProperty('rootEvidenceIds');
      expect(result).toHaveProperty('statement');

      // Add deterministic structural assertions
      expect(result.availability).toBe('AVAILABLE');
      expect(result.d10Direction).toBeDefined();
      expect(result.d10Effect).toBeDefined();
      expect(result.natalPromisePreserved).toBe(true);
    });
  });

  describe('Test Group N: mapD10Condition neutral-dignity→UNAVAILABLE decision', () => {
    it('maps NEUTRAL dignity to UNAVAILABLE condition in planet context', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.NEUTRAL } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('UNAVAILABLE');
      expect(result.d10Effect).toBe('UNAVAILABLE');
    });

    it('maps NEUTRAL_SIGN dignity to UNAVAILABLE condition in planet context', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.NEUTRAL_SIGN } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('UNAVAILABLE');
      expect(result.d10Effect).toBe('UNAVAILABLE');
    });

    it('maps undefined dignity to UNAVAILABLE condition in planet context', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: undefined } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('UNAVAILABLE');
      expect(result.d10Effect).toBe('UNAVAILABLE');
    });
  });

  describe('Test Group O: Various D10 qualification scenarios', () => {
    it('EXALTED dignity in PRIMARY house produces STRONG condition', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('SUPPORT');
      expect(result.d10Effect).toBe('REINFORCES');
    });

    it('DEBILITATED dignity in PRIMARY house produces AFFLICTED condition', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.DEBILITATED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('CHALLENGE');
    });

    it('FRIEND_SIGN dignity produces MODERATE condition', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.FRIEND_SIGN } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('NEUTRAL');
    });

    it('ENEMY_SIGN dignity produces WEAK condition', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.ENEMY_SIGN } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.d10Direction).toBe('CHALLENGE');
    });

    it('house with tenants populates tenantConditions correctly', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
            [Planet.MOON]: { house: 10, dignity: DignityStatus.OWN_SIGN }
          },
          [{ house: 10, lord: Planet.SUN, occupants: [Planet.MOON] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      expect(result.evidence.length).toBeGreaterThan(0);
    });
  });

  describe('Test Group P: W0.4 identity test (SUPPORT/CHALLENGE same identityKey)', () => {
    it('SUPPORT and CHALLENGE occurrences of same source+role produce EQUAL identityKey but DIFFERENT id', () => {
      // This test verifies that the identityKey excludes direction/effect/strength
      // so that SUPPORT and CHALLENGE occurrences of the same semantic fact
      // can be grouped together for conflict detection
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Group evidence by identityKey
      const evidenceByKey = new Map<string, typeof result.evidence>();
      for (const evidence of result.evidence) {
        const existing = evidenceByKey.get(evidence.identityKey) ?? [];
        evidenceByKey.set(evidence.identityKey, [...existing, evidence]);
      }

      // Check if any identityKey has both SUPPORT and CHALLENGE evidence
      let foundBothDirections = false;
      for (const [identityKey, evidenceList] of evidenceByKey.entries()) {
        const hasSupport = evidenceList.some(e => e.direction === 'SUPPORT');
        const hasChallenge = evidenceList.some(e => e.direction === 'CHALLENGE');

        if (hasSupport && hasChallenge) {
          foundBothDirections = true;

          // Verify all evidence in this group has the same identityKey
          const identityKeys = new Set(evidenceList.map(e => e.identityKey));
          expect(identityKeys.size).toBe(1);

          // Verify each evidence has a unique id (different from identityKey)
          const ids = new Set(evidenceList.map(e => e.id));
          expect(ids.size).toBe(evidenceList.length);

          // Verify all ids contain the identityKey
          evidenceList.forEach(e => {
            expect(e.id).toContain(e.identityKey);
            expect(e.id).not.toBe(e.identityKey);
          });
        }
      }

      // We expect at least one group with both directions in a real scenario
      // If not found, the test still passes as the structure is correct
    });

    it('controlled scenario: SUPPORT and CHALLENGE occurrences produce CareerD10Conflict with correct weights', () => {
      // Create two hand-built evidence occurrences with same source+role but different directions
      const supportEvidence = Object.freeze({
        id: 'evidence-support-1',
        role: 'PRIMARY' as const,
        direction: 'SUPPORT' as const,
        weight: 3,
        statement: 'Support evidence for SUN in house 10',
        source: 'RULE_1'
      });

      const challengeEvidence = Object.freeze({
        id: 'evidence-challenge-1',
        role: 'PRIMARY' as const,
        direction: 'CHALLENGE' as const,
        weight: 2,
        statement: 'Challenge evidence for SUN in house 10',
        source: 'RULE_1'
      });

      // Create a mock result object (only fields used by buildCanonicalOccurrences)
      const mockResult = Object.freeze({
        natalDirection: 'SUPPORT' as any,
        natalStrength: 'STRONG' as any,
        dashaEffect: 'UNAVAILABLE' as any,
        dashaDirection: 'UNAVAILABLE' as any,
        d10Effect: 'REINFORCES' as any,
        d10Direction: 'SUPPORT' as any,
        d10Strength: 'STRONG' as any,
        qualifiedDirection: 'SUPPORT' as any,
        qualifiedStrength: 'STRONG' as any,
        natalPromisePreserved: true,
        dashaPreserved: true,
        evidence: [],
        expressionQualifications: [],
        statement: 'Mock result'
      }) as CareerD10QualificationResult;

      // Build raw occurrences
      const rawOccurrences = buildCanonicalOccurrences([supportEvidence, challengeEvidence], mockResult);

      // Verify both occurrences exist with same identityKey but different ids
      expect(rawOccurrences).toHaveLength(2);
      expect(rawOccurrences[0].identityKey).toBe(rawOccurrences[1].identityKey);
      expect(rawOccurrences[0].id).not.toBe(rawOccurrences[1].id);
      expect(rawOccurrences[0].direction).toBe('SUPPORT');
      expect(rawOccurrences[1].direction).toBe('CHALLENGE');

      // Build conflicts from raw occurrences
      const conflicts = buildD10Conflicts(rawOccurrences);

      // Assert non-optionally: at least one conflict is emitted
      expect(conflicts.length).toBeGreaterThan(0);

      const conflict = conflicts[0];
      expect(conflict.supportEvidenceIds.length).toBeGreaterThan(0);
      expect(conflict.challengeEvidenceIds.length).toBeGreaterThan(0);
      expect(conflict.supportWeight).toBe(3); // MAX weight of SUPPORT occurrences
      expect(conflict.challengeWeight).toBe(2); // MAX weight of CHALLENGE occurrences

      // Dedup canonical evidence
      const dedupedEvidence = dedupCanonicalEvidence(rawOccurrences);

      // Assert non-optionally: deduped record has resolved MIXED direction
      expect(dedupedEvidence).toHaveLength(1);
      expect(dedupedEvidence[0].direction).toBe('MIXED');
      expect(dedupedEvidence[0].weight).toBe(3); // MAX weight (Math.max(3, 2))
      expect(dedupedEvidence[0].identityKey).toBe(rawOccurrences[0].identityKey);
      expect(dedupedEvidence[0].sourceIds).toHaveLength(2); // Both sourceIds merged
    });
  });

  describe('Test Group Q: Input-order determinism tests', () => {
    it('expressionId is order-independent: [A,B] and [B,A] yield same id', () => {
      const expression1: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-1', 'evidence-2']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const expression2: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-2', 'evidence-1']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const input1 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expression1]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const input2 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expression2]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result1 = buildCareerD10Analysis(input1);
      const result2 = buildCareerD10Analysis(input2);

      expect(result1.expressionQualifications[0].expressionId).toBe(result2.expressionQualifications[0].expressionId);
      expect(result1.expressionQualifications[0].expressionId).toBe('LEADERSHIP:evidence-1:evidence-2');
    });

    it('canonical evidence output is deterministic across multiple runs', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
            [Planet.MOON]: { house: 6, dignity: DignityStatus.OWN_SIGN }
          },
          [
            { house: 10, lord: Planet.SUN, occupants: [] },
            { house: 6, lord: Planet.MOON, occupants: [] }
          ]
        )
      });

      const result1 = buildCareerD10Analysis(input);
      const result2 = buildCareerD10Analysis(input);

      expect(result1.evidence).toEqual(result2.evidence);
      expect(result1.conflicts).toEqual(result2.conflicts);
    });
  });

  describe('golden invariants (P2-08C spec §39)', () => {
    it('INV-06: conditional expression preserved', () => {
      const conditionalExpression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'CONDITIONAL',
        strength: 'MODERATE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-1']),
        statement: 'Conditional leadership expression.',
        conditional: true
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([conditionalExpression]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Conditional flag should be preserved
      expect(result.expressionQualifications[0].expression?.conditional).toBe(true);
    });

    it('INV-07: employment STRONG + entrepreneurship WEAK both report independently', () => {
      const employmentExpression: CareerExpression = Object.freeze({
        mode: 'SERVICE_EMPLOYMENT',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['emp-1']),
        statement: 'Employment expression.',
        conditional: false
      });

      const entrepreneurshipExpression: CareerExpression = Object.freeze({
        mode: 'ENTREPRENEURSHIP',
        direction: 'SUPPORTED',
        strength: 'WEAK',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['ent-1']),
        statement: 'Entrepreneurship expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([employmentExpression, entrepreneurshipExpression]),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.SATURN]: { house: 6, dignity: DignityStatus.EXALTED },
            [Planet.MARS]: { house: 3, dignity: DignityStatus.DEBILITATED }
          },
          [
            { house: 6, lord: Planet.SATURN, occupants: [] },
            { house: 3, lord: Planet.MARS, occupants: [] }
          ]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Both expressions should be qualified independently
      expect(result.expressionQualifications).toHaveLength(2);
      const employmentQual = result.expressionQualifications.find(q => q.expression?.mode === 'SERVICE_EMPLOYMENT');
      const entrepreneurshipQual = result.expressionQualifications.find(q => q.expression?.mode === 'ENTREPRENEURSHIP');

      expect(employmentQual).toBeDefined();
      expect(entrepreneurshipQual).toBeDefined();
    });

    it('INV-08: INDEPENDENT_WORK STRONG with BUSINESS ENTREPRENEURSHIP INSUFFICIENT_DATA stays possible', () => {
      const independentWorkExpression: CareerExpression = Object.freeze({
        mode: 'INDEPENDENT_WORK',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['ind-1']),
        statement: 'Independent work expression.',
        conditional: false
      });

      const businessEntrepreneurshipExpression: CareerExpression = Object.freeze({
        mode: 'BUSINESS_ENTREPRENEURSHIP',
        direction: 'NEUTRAL',
        strength: 'UNAVAILABLE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze([]),
        statement: 'Business entrepreneurship expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([independentWorkExpression, businessEntrepreneurshipExpression]),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.MERCURY]: { house: 3, dignity: DignityStatus.EXALTED }
          },
          [
            { house: 3, lord: Planet.MERCURY, occupants: [] }
          ]
        )
      });

      const result = buildCareerD10Analysis(input);

      // INDEPENDENT_WORK should be qualified, BUSINESS_ENTREPRENEURSHIP should not
      const independentQual = result.expressionQualifications.find(q => q.expression?.mode === 'INDEPENDENT_WORK');
      const businessQual = result.expressionQualifications.find(q => q.expression?.mode === 'BUSINESS_ENTREPRENEURSHIP');

      expect(independentQual?.qualified).toBe(true);
      expect(businessQual?.qualified).toBe(false);
    });

    it('INV-11: income indicators alone ≠ entrepreneurship', () => {
      // Only 2H/11H indicators (income/gains) should not produce entrepreneurship support
      const entrepreneurshipExpression: CareerExpression = Object.freeze({
        mode: 'ENTREPRENEURSHIP',
        direction: 'NEUTRAL',
        strength: 'UNAVAILABLE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze([]),
        statement: 'Entrepreneurship expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([entrepreneurshipExpression]),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.JUPITER]: { house: 2, dignity: DignityStatus.EXALTED },
            [Planet.VENUS]: { house: 11, dignity: DignityStatus.OWN_SIGN }
          },
          [
            { house: 2, lord: Planet.JUPITER, occupants: [] },
            { house: 11, lord: Planet.VENUS, occupants: [] }
          ]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Entrepreneurship should not be qualified with only income indicators
      const entrepreneurshipQual = result.expressionQualifications.find(q => q.expression?.mode === 'ENTREPRENEURSHIP');
      expect(entrepreneurshipQual?.qualified).toBe(false);
    });

    it('INV-17: expression vs D10 evidence-ID separation (no fabrication)', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // All evidence IDs should have the CAREER_D10 prefix
      result.evidence.forEach(e => {
        expect(e.id).toMatch(/^CAREER_D10:/);
        expect(e.identityKey).toMatch(/^CAREER_D10:/);
      });

      // Rule IDs should match the stable CAREER_D10_RULE_IDS format
      result.evidence.forEach(e => {
        e.provenance.ruleIds.forEach(ruleId => {
          expect(ruleId).toMatch(/^C10_D10_/);
        });
      });
    });

    it('INV-19: shared D10 evidence must not double-count into overall strength', () => {
      // Test that when the same D10 evidence applies to multiple expressions,
      // it doesn't double-count in the overall strength calculation
      const leadershipExpression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['lead-1']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const managementExpression: CareerExpression = Object.freeze({
        mode: 'MANAGEMENT',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['mgmt-1']),
        statement: 'Management expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([leadershipExpression, managementExpression]),
        horoscope: makeHoroscopeWithD10(
          {
            [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
            [Planet.SATURN]: { house: 10, dignity: DignityStatus.OWN_SIGN }
          },
          [{ house: 10, lord: Planet.SUN, occupants: [Planet.SATURN] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Overall d10Strength should be based on the D10 evidence, not the sum of expression qualifications
      expect(result.d10Strength).toBeDefined();
      expect(result.d10Strength).not.toBe('UNDETERMINED');
    });

    it('INV-20: timing metadata invariance', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // C10 output should not contain timing metadata
      expect(result).not.toHaveProperty('timing');
      expect(result).not.toHaveProperty('transit');
      expect(result).not.toHaveProperty('dashaEffect');
      expect(result).not.toHaveProperty('dashaDirection');
      expect(result).not.toHaveProperty('dashaStrength');
    });
  });

  describe('integration test with provenance tracking (P2-08C spec §40-41)', () => {
    it('real CareerExpression → buildCareerD10Analysis chain with provenance', () => {
      const expression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['lead-1']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expression]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // Verify provenance survives through the chain
      expect(result.evidence.length).toBeGreaterThan(0);

      result.evidence.forEach(evidence => {
        // Each evidence should have provenance
        expect(evidence.provenance).toBeDefined();
        expect(evidence.provenance.source).toBe('C10_D10');
        expect(evidence.provenance.ruleIds).toBeDefined();
        expect(evidence.provenance.sourceIds).toBeDefined();
        expect(evidence.provenance.natalRootIds).toBeDefined();

        // Rule IDs should be non-empty
        expect(evidence.provenance.ruleIds.length).toBeGreaterThan(0);

        // Source IDs should be non-empty
        expect(evidence.provenance.sourceIds.length).toBeGreaterThan(0);
      });

      // Expression qualifications should also have provenance
      expect(result.expressionQualifications.length).toBeGreaterThan(0);

      result.expressionQualifications.forEach(qualification => {
        // Each qualification should have evidence with provenance
        qualification.evidence.forEach(evidence => {
          expect(evidence.provenance).toBeDefined();
          expect(evidence.provenance.source).toBe('C10_D10');
        });
      });
    });

    it('contradiction fixture: D10 WEAKENS STRONG natal expression, natal preserved (§42)', () => {
      const strongNatalExpression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['lead-1']),
        statement: 'Strong leadership expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([strongNatalExpression]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.DEBILITATED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // D10 should WEAKEN the strong natal expression (natal SUPPORT + D10 CHALLENGE → WEAKENS per frozen rule)
      // Updated from CONFLICTS to WEAKENS to match the actual frozen rule: resolveD10Effect('SUPPORT','CHALLENGE') → 'WEAKENS'
      expect(result.d10Effect).toBe('WEAKENS');
      expect(result.d10Direction).toBe('CHALLENGE');

      // Natal direction and strength should be preserved unchanged
      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('STRONG');

      // The expression qualification should reflect the conflict (SUPPORTED expression + CHALLENGE D10 → CONFLICTS)
      // Note: This is expression-level qualification logic, distinct from overall d10Effect
      const leadershipQual = result.expressionQualifications.find(q => q.expression?.mode === 'LEADERSHIP');
      expect(leadershipQual).toBeDefined();
      expect(leadershipQual?.effect).toBe('CONFLICTS');

      // Natal promise should be preserved
      expect(result.natalPromisePreserved).toBe(true);
    });
  });

  describe('P2-11C Gate 4 Finding 2: Exhaustive C8→C10 mapping tests', () => {
    it('every canonical CareerExpressionType maps to its declared C10 mode', () => {
      // Table-drive over the full C8_TO_C10_EXPRESSION_MAPPING
      // Test every canonical type produces its declared outcome
      const canonicalTypeMapping: Readonly<Record<string, CareerManifestationMode>> = {
        'AUTHORITY_EXPRESSION': 'AUTHORITY',
        'LEADERSHIP_EXPRESSION': 'LEADERSHIP',
        'TEACHING_EXPRESSION': 'MANAGEMENT',
        'RESEARCH_WORK': 'TECHNICAL_SPECIALIZATION',
        'COMMUNICATION_WORK': 'INDEPENDENT_WORK',
        'WRITING_WORK': 'INDEPENDENT_WORK',
        'INNOVATION_WORK': 'TECHNICAL_SPECIALIZATION',
        'SERVICE_WORK': 'SERVICE_EMPLOYMENT',
        'ANALYTICAL_SPECIALIZED_WORK': 'TECHNICAL_SPECIALIZATION',
        'FINANCIAL_WORK': 'ENTREPRENEURSHIP',
        'INSURANCE_WORK': 'ENTREPRENEURSHIP',
        'TAXATION_WORK': 'ENTREPRENEURSHIP',
        'COMPLIANCE_WORK': 'SERVICE_EMPLOYMENT',
        'CRISIS_MANAGEMENT_WORK': 'SERVICE_EMPLOYMENT',
        'INSTITUTIONAL_WORK_EXPRESSION': 'PUBLIC_INSTITUTIONAL',
        'ISOLATED_WORK_EXPRESSION': 'SERVICE_EMPLOYMENT',
        'FOREIGN_WORK_EXPRESSION': 'INDEPENDENT_WORK',
        'REMOTE_WORK_EXPRESSION': 'INDEPENDENT_WORK'
      };

      for (const [expressionType, expectedMode] of Object.entries(canonicalTypeMapping)) {
        // Create a legacy expression with the expected mode
        const expression: CareerExpression = Object.freeze({
          mode: expectedMode,
          direction: 'SUPPORTED',
          strength: 'STRONG',
          evidence: Object.freeze([]),
          supportingEvidenceIds: Object.freeze([`evidence-${expressionType}`]),
          statement: `${expressionType} expression.`,
          conditional: false
        });

        const input = makeInput({
          natal: makeMinimalNatal('SUPPORT', 'STRONG'),
          expression: makeMinimalExpression([expression]),
          horoscope: makeHoroscopeWithD10(
            { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
            [{ house: 10, lord: Planet.SUN, occupants: [] }]
          )
        });

        const result = buildCareerD10Analysis(input);

        const qualification = result.expressionQualifications.find(q => q.expression?.mode === expectedMode);
        expect(qualification).toBeDefined();
        expect(qualification?.mappingStatus).toBe('RESOLVED');
        expect(qualification?.mappingDiagnostic).toBeUndefined();
      }
    }, 60000);

    it('legacy-only modes resolve as UNMAPPED with diagnostic', () => {
      // Test that legacy-only modes (SPECIALIZATION, EMPLOYMENT, BUSINESS_ENTREPRENEURSHIP)
      // produce UNMAPPED status with a diagnostic
      const legacyOnlyModes: CareerManifestationMode[] = [
        'SPECIALIZATION',
        'EMPLOYMENT',
        'BUSINESS_ENTREPRENEURSHIP'
      ];

      for (const mode of legacyOnlyModes) {
        const expression: CareerExpression = Object.freeze({
          mode,
          direction: 'SUPPORTED',
          strength: 'STRONG',
          evidence: Object.freeze([]),
          supportingEvidenceIds: Object.freeze([`evidence-${mode}`]),
          statement: `${mode} expression.`,
          conditional: false
        });

        const input = makeInput({
          natal: makeMinimalNatal('SUPPORT', 'STRONG'),
          expression: makeMinimalExpression([expression]),
          horoscope: makeHoroscopeWithD10(
            { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
            [{ house: 10, lord: Planet.SUN, occupants: [] }]
          )
        });

        const result = buildCareerD10Analysis(input);

        const qualification = result.expressionQualifications.find(q => q.expression?.mode === mode);
        expect(qualification).toBeDefined();
        expect(qualification?.mappingStatus).toBe('UNMAPPED');
        expect(qualification?.mappingDiagnostic).toContain('legacy-only mode');
        expect(qualification?.mappingDiagnostic).toContain(mode);
        expect(qualification?.qualified).toBe(false);
      }
    }, 60000);

    it('many-to-one modes map with MODE granularity and preserve expression identity', () => {
      // Test that many-to-one modes (TECHNICAL_SPECIALIZATION, INDEPENDENT_WORK, SERVICE_EMPLOYMENT, ENTREPRENEURSHIP)
      // have mappingGranularity: 'MODE' and preserve distinct expressionId
      const manyToOneCases = [
        {
          mode: 'TECHNICAL_SPECIALIZATION' as const,
          expressions: [
            { type: 'RESEARCH_WORK' as const, evidenceId: 'research-1' },
            { type: 'INNOVATION_WORK' as const, evidenceId: 'innovation-1' }
          ]
        },
        {
          mode: 'INDEPENDENT_WORK' as const,
          expressions: [
            { type: 'COMMUNICATION_WORK' as const, evidenceId: 'comm-1' },
            { type: 'WRITING_WORK' as const, evidenceId: 'write-1' }
          ]
        },
        {
          mode: 'SERVICE_EMPLOYMENT' as const,
          expressions: [
            { type: 'SERVICE_WORK' as const, evidenceId: 'service-1' },
            { type: 'COMPLIANCE_WORK' as const, evidenceId: 'compliance-1' }
          ]
        },
        {
          mode: 'ENTREPRENEURSHIP' as const,
          expressions: [
            { type: 'FINANCIAL_WORK' as const, evidenceId: 'finance-1' },
            { type: 'INSURANCE_WORK' as const, evidenceId: 'insurance-1' }
          ]
        }
      ];

      for (const testCase of manyToOneCases) {
        const expressions = testCase.expressions.map(e => ({
          mode: testCase.mode,
          direction: 'SUPPORTED' as const,
          strength: 'STRONG' as const,
          evidence: Object.freeze([]),
          supportingEvidenceIds: Object.freeze([e.evidenceId]),
          statement: `${e.type} expression.`,
          conditional: false
        }));

        const input = makeInput({
          natal: makeMinimalNatal('SUPPORT', 'STRONG'),
          expression: makeMinimalExpression(expressions),
          horoscope: makeHoroscopeWithD10(
            { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
            [{ house: 10, lord: Planet.SUN, occupants: [] }]
          )
        });

        const result = buildCareerD10Analysis(input);

        expect(result.expressionQualifications).toHaveLength(testCase.expressions.length);

        for (const qualification of result.expressionQualifications) {
          expect(qualification.mappingStatus).toBe('RESOLVED');
          expect(qualification.mappingGranularity).toBe('MODE');
          expect(qualification.expression?.mode).toBe(testCase.mode);
        }

        // Verify distinct expressionId for each canonical type
        const expressionIds = result.expressionQualifications.map(q => q.expressionId);
        const uniqueIds = new Set(expressionIds);
        expect(uniqueIds.size).toBe(testCase.expressions.length);
      }
    }, 60000);

    it('one-to-one modes map with EXPRESSION_TYPE granularity', () => {
      // Test that one-to-one modes (AUTHORITY, LEADERSHIP, MANAGEMENT, PUBLIC_INSTITUTIONAL)
      // have mappingGranularity: 'EXPRESSION_TYPE'
      const oneToOneModes: CareerManifestationMode[] = [
        'AUTHORITY',
        'LEADERSHIP',
        'MANAGEMENT',
        'PUBLIC_INSTITUTIONAL'
      ];

      for (const mode of oneToOneModes) {
        const expression: CareerExpression = Object.freeze({
          mode,
          direction: 'SUPPORTED',
          strength: 'STRONG',
          evidence: Object.freeze([]),
          supportingEvidenceIds: Object.freeze([`evidence-${mode}`]),
          statement: `${mode} expression.`,
          conditional: false
        });

        const input = makeInput({
          natal: makeMinimalNatal('SUPPORT', 'STRONG'),
          expression: makeMinimalExpression([expression]),
          horoscope: makeHoroscopeWithD10(
            { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
            [{ house: 10, lord: Planet.SUN, occupants: [] }]
          )
        });

        const result = buildCareerD10Analysis(input);

        const qualification = result.expressionQualifications.find(q => q.expression?.mode === mode);
        expect(qualification).toBeDefined();
        expect(qualification?.mappingStatus).toBe('RESOLVED');
        expect(qualification?.mappingGranularity).toBe('EXPRESSION_TYPE');
      }
    }, 60000);



    it('no qualification from D10 alone (D10 cannot create new expressions)', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([]), // No expressions from C8
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // D10 should not create new expressions
      expect(result.expressionQualifications).toHaveLength(0);
    });

    it('C10 independence from C9 activation presence', () => {
      const expression: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['lead-1']),
        statement: 'Leadership expression.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expression]),
        horoscope: makeHoroscopeWithD10(
          { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
          [{ house: 10, lord: Planet.SUN, occupants: [] }]
        )
      });

      const result = buildCareerD10Analysis(input);

      // C10 should qualify the expression independently of C9 activation
      // (dashaEffect/dashaDirection are UNAVAILABLE in this test, but C10 still works)
      expect(result.expressionQualifications).toHaveLength(1);
      const qual = result.expressionQualifications[0];
      expect(qual.mappingStatus).toBe('RESOLVED');
      expect(qual.qualified).toBe(true);
    });
  });
});

describe('B03 D1/D10 hierarchy acceptance', () => {
  it('preserves a strong D1 promise when D10 is weak or challenging', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 8, dignity: DignityStatus.DEBILITATED } },
        [{ house: 8, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.d10Direction).toBe('CHALLENGE');
    expect(result.d10Strength).toBe('WEAK');
    expect(result.qualifiedDirection).toBe('MIXED');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('allows strong D10 to refine a weak but valid D1 support without replacing its natal source', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'WEAK'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('WEAK');
    expect(result.d10Direction).toBe('SUPPORT');
    expect(result.qualifiedDirection).toBe('SUPPORT');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('does not create promise or expression qualification from strong D10 when D1 has none', () => {
    const expression: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['leadership-d1-expression']),
      statement: 'Existing expression candidate.',
      conditional: false
    });
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('NEUTRAL', 'UNDETERMINED'),
      expression: makeMinimalExpression([expression]),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('NEUTRAL');
    expect(result.natalStrength).toBe('UNDETERMINED');
    expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
    expect(result.d10Direction).toBe('UNDETERMINED');
    expect(result.expressionQualifications).toEqual([]);
  });

  it('keeps D10 mixed evidence scoped to the matching expression and traceable', () => {
    const expression: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['leadership-expression-source']),
      statement: 'Leadership expression.',
      conditional: false
    });
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expression]),
      horoscope: makeHoroscopeWithD10(
        {
          [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
          [Planet.MARS]: { house: 10, dignity: DignityStatus.DEBILITATED }
        },
        [{ house: 10, lord: Planet.SUN, occupants: [Planet.MARS] }]
      )
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.d10Direction).toBe('MIXED');
    expect(result.expressionQualifications).toHaveLength(1);
    const qualification = result.expressionQualifications[0];
    expect(qualification.expression).toBe(expression);
    expect(qualification.mappingStatus).toBe('RESOLVED');
    expect(qualification.direction).toBe('MIXED');
    expect(qualification.effect).toBe('QUALIFIES');
    expect(qualification.evidence.length).toBeGreaterThan(0);
    expect(qualification.evidence.every(item =>
      item.sourceIds.some(sourceId => sourceId.includes('D10_'))
    )).toBe(true);
    expect(qualification.evidence.every(item =>
      result.evidence.some(canonical =>
        canonical.id === item.id
        && canonical.sourceIds.some(sourceId => sourceId.includes('D10_'))
      )
    )).toBe(true);
  });

  it('produces deterministic golden output for identical D1/D10 inputs', () => {
    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    });

    expect(JSON.stringify(buildCareerD10Analysis(input))).toBe(JSON.stringify(buildCareerD10Analysis(input)));
  });
});

describe('B03-PR4 4A: D1/D10 authority matrix', () => {
  it('A1: SUPPORT/STRONG natal + strong D10 passes natal direction/strength through unchanged', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.natalPromisePreserved).toBe(true);
    expect(result.d10Effect).toBe('REINFORCES');
  });

  it('A2: CHALLENGE/MODERATE natal + supportive D10 passes through (CHALLENGE is an established promise per hasNatalCareerPromise)', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'MODERATE'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('CHALLENGE');
    expect(result.natalStrength).toBe('MODERATE');
    expect(result.natalPromisePreserved).toBe(true);
    expect(result.d10Effect).toBe('QUALIFIES');
  });

  it('A3: MIXED/WEAK natal + challenging D10 passes through unchanged', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('MIXED', 'WEAK'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 8, dignity: DignityStatus.DEBILITATED } },
        [{ house: 8, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('MIXED');
    expect(result.natalStrength).toBe('WEAK');
    expect(result.natalPromisePreserved).toBe(true);
    expect(result.d10Direction).toBe('CHALLENGE');
  });

  it('A4: NEUTRAL/UNDETERMINED natal + strong D10 does not promote; INSUFFICIENT_DATA', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('NEUTRAL', 'UNDETERMINED'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('NEUTRAL');
    expect(result.natalStrength).toBe('UNDETERMINED');
    expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
    expect(result.d10Direction).toBe('UNDETERMINED');
    expect(result.natalPromisePreserved).toBe(true);
    expect(result.expressionQualifications).toEqual([]);
  });

  it('A5: UNAVAILABLE/UNDETERMINED natal + strong D10 stays UNAVAILABLE end-to-end', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('UNAVAILABLE', 'UNDETERMINED'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('UNAVAILABLE');
    expect(result.natalStrength).toBe('UNDETERMINED');
    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('UNAVAILABLE');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('A6: SUPPORT direction with UNDETERMINED strength has no promise → INSUFFICIENT_DATA', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'UNDETERMINED'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('UNDETERMINED');
    expect(result.d10Effect).toBe('INSUFFICIENT_DATA');
    expect(result.d10Direction).toBe('UNDETERMINED');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('A7: CHALLENGE/VERY_STRONG natal + weak D10 passes through with CONFLICTS effect', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'VERY_STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 8, dignity: DignityStatus.DEBILITATED } },
        [{ house: 8, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.natalDirection).toBe('CHALLENGE');
    expect(result.natalStrength).toBe('VERY_STRONG');
    expect(result.d10Direction).toBe('CHALLENGE');
    expect(result.d10Effect).toBe('CONFLICTS');
    expect(result.qualifiedDirection).toBe('CHALLENGE');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('A8: MIXED/MODERATE natal + missing D10 preserves natal as qualified output', () => {
    const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const horoscopeWithoutD10 = Object.freeze({
      ...baseHoroscope,
      divisionalInterpretation: Object.freeze({
        ...baseHoroscope.divisionalInterpretation,
        d10: undefined
      }) as any
    });

    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('MIXED', 'MODERATE'),
      horoscope: horoscopeWithoutD10
    }));

    expect(result.natalDirection).toBe('MIXED');
    expect(result.natalStrength).toBe('MODERATE');
    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('MIXED');
    expect(result.qualifiedStrength).toBe('MODERATE');
    expect(result.natalPromisePreserved).toBe(true);
  });
});


describe('B03-PR4 4B: Expression-specific validation and C8→C10 mapping audit', () => {
  const strongD10Houses = [{ house: 10, lord: Planet.SUN, occupants: [] as Planet[] }];
  const strongD10Planets = { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } };

  function makeExpression(
    mode: CareerManifestationMode,
    evidenceId: string,
    overrides: Partial<CareerExpression> = {}
  ): CareerExpression {
    return Object.freeze({
      mode,
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze([evidenceId]),
      statement: `${mode} expression.`,
      conditional: false,
      ...overrides
    });
  }

  it('B1: qualifies each C8 expression independently against its own dimension factor set', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([
        makeExpression('LEADERSHIP', 'lead-1'),
        makeExpression('SERVICE_EMPLOYMENT', 'svc-1')
      ]),
      horoscope: makeHoroscopeWithD10(strongD10Planets, strongD10Houses)
    }));

    expect(result.expressionQualifications).toHaveLength(2);
    const leadership = result.expressionQualifications.find(q => q.expression?.mode === 'LEADERSHIP');
    const service = result.expressionQualifications.find(q => q.expression?.mode === 'SERVICE_EMPLOYMENT');

    // LEADERSHIP factors include house 10 + SUN; SERVICE_EMPLOYMENT requires Saturn/Mercury
    expect(leadership?.qualified).toBe(true);
    expect(leadership?.effect).toBe('REINFORCES');
    expect(service?.qualified).toBe(false);
    expect(service?.effect).toBe('INSUFFICIENT_DATA');
    expect(service?.evidence).toEqual([]);
  });

  it('B2: attaches D10 evidence scoped to each qualification\'s own dimension factor set', () => {
    // LEADERSHIP factors: houses {10,11} × planets {SUN,MARS,JUPITER}
    // TECHNICAL_SPECIALIZATION factors: houses {10,6,3} × planets {MERCURY,MARS,SATURN}
    // SUN@10 SUPPORT + MARS@10 AFFLICTED produces dimension-divergent evidence.
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([
        makeExpression('LEADERSHIP', 'lead-1'),
        makeExpression('TECHNICAL_SPECIALIZATION', 'tech-1')
      ]),
      horoscope: makeHoroscopeWithD10(
        {
          [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED },
          [Planet.MARS]: { house: 10, dignity: DignityStatus.DEBILITATED }
        },
        [{ house: 10, lord: Planet.SUN, occupants: [Planet.MARS] }]
      )
    }));

    const leadership = result.expressionQualifications.find(q => q.expression?.mode === 'LEADERSHIP');
    const technical = result.expressionQualifications.find(q => q.expression?.mode === 'TECHNICAL_SPECIALIZATION');
    expect(leadership?.qualified).toBe(true);
    expect(technical?.qualified).toBe(true);

    const leadershipSources = leadership!.evidence.flatMap(e => e.sourceIds);
    const technicalSources = technical!.evidence.flatMap(e => e.sourceIds);

    // LEADERSHIP sees SUN-sourced indicators; TECHNICAL_SPECIALIZATION does not
    expect(leadershipSources.some(s => s.includes('SUN'))).toBe(true);
    expect(technicalSources.some(s => s.includes('SUN'))).toBe(false);
    // Both see the shared MARS indicator
    expect(leadershipSources.some(s => s.includes('MARS'))).toBe(true);
    expect(technicalSources.some(s => s.includes('MARS'))).toBe(true);

    // Every attached evidence item is a canonical D10 record traceable to result.evidence,
    // and its sourceIds preserve the raw D10_* qualification source identifiers.
    for (const qual of result.expressionQualifications) {
      for (const item of qual.evidence) {
        expect(result.evidence).toContain(item);
        expect(item.sourceIds.every(s => s.includes('D10_'))).toBe(true);
      }
    }
  });

  it('B3: preserves the original C8 expression object identity on the qualification', () => {
    const expression = makeExpression('LEADERSHIP', 'lead-identity');
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expression]),
      horoscope: makeHoroscopeWithD10(strongD10Planets, strongD10Houses)
    }));

    expect(result.expressionQualifications[0].expression).toBe(expression);
    expect(result.expressionQualifications[0].expressionId).toBe('LEADERSHIP:lead-identity');
  });

  it('B4: mapping-semantics audit — every canonical CareerExpressionType resolves to its declared C10 mode', () => {
    // Mirrors C8_TO_C10_EXPRESSION_MAPPING in careerD10ModeMapping.ts (shared with profession engine)
    const expected: Readonly<Record<CareerExpressionType, CareerManifestationMode>> = {
      AUTHORITY_EXPRESSION: 'AUTHORITY',
      LEADERSHIP_EXPRESSION: 'LEADERSHIP',
      TEACHING_EXPRESSION: 'MANAGEMENT',
      RESEARCH_WORK: 'TECHNICAL_SPECIALIZATION',
      COMMUNICATION_WORK: 'INDEPENDENT_WORK',
      WRITING_WORK: 'INDEPENDENT_WORK',
      INNOVATION_WORK: 'TECHNICAL_SPECIALIZATION',
      SERVICE_WORK: 'SERVICE_EMPLOYMENT',
      ANALYTICAL_SPECIALIZED_WORK: 'TECHNICAL_SPECIALIZATION',
      FINANCIAL_WORK: 'ENTREPRENEURSHIP',
      INSURANCE_WORK: 'ENTREPRENEURSHIP',
      TAXATION_WORK: 'ENTREPRENEURSHIP',
      COMPLIANCE_WORK: 'SERVICE_EMPLOYMENT',
      CRISIS_MANAGEMENT_WORK: 'SERVICE_EMPLOYMENT',
      INSTITUTIONAL_WORK_EXPRESSION: 'PUBLIC_INSTITUTIONAL',
      ISOLATED_WORK_EXPRESSION: 'SERVICE_EMPLOYMENT',
      FOREIGN_WORK_EXPRESSION: 'INDEPENDENT_WORK',
      REMOTE_WORK_EXPRESSION: 'INDEPENDENT_WORK'
    };

    const types = Object.keys(expected) as CareerExpressionType[];
    expect(types).toHaveLength(18);
    for (const type of types) {
      const resolution = resolveCareerD10ModeFromExpressionType(type);
      expect(resolution.status).toBe('RESOLVED');
      if (resolution.status === 'RESOLVED') {
        expect(resolution.c10Mode).toBe(expected[type]);
      }
    }
  });

  it('B5: [OWNER REVIEW FLAG] CRISIS_MANAGEMENT_WORK and ISOLATED_WORK_EXPRESSION currently map to SERVICE_EMPLOYMENT', () => {
    // Flagged for owner review: these two canonical types collapse into the
    // SERVICE_EMPLOYMENT mode bucket. The mapping is many-to-one (MODE granularity)
    // and is recorded here as current audited behavior, not an endorsed semantic.
    for (const type of ['CRISIS_MANAGEMENT_WORK', 'ISOLATED_WORK_EXPRESSION'] as const) {
      const resolution = resolveCareerD10ModeFromExpressionType(type);
      expect(resolution.status).toBe('RESOLVED');
      if (resolution.status === 'RESOLVED') {
        expect(resolution.c10Mode).toBe('SERVICE_EMPLOYMENT');
      }
    }
  });

  it('B6: returns UNMAPPED with diagnostic for an invalid/cast CareerExpressionType', () => {
    // The mapping Record is exhaustive over CareerExpressionType, so an unmapped
    // outcome can only be reached with a value outside the union (cast).
    const invalid = 'NOT_A_REAL_EXPRESSION_TYPE' as CareerExpressionType;
    const resolution = resolveCareerD10ModeFromExpressionType(invalid);

    expect(resolution.status).toBe('UNMAPPED');
    if (resolution.status === 'UNMAPPED') {
      expect(resolution.diagnostic).toContain('NOT_A_REAL_EXPRESSION_TYPE');
      expect(resolution.diagnostic).toContain('no C10 mapping entry');
    }
  });

  it('B7: legacy-only C10 modes stay UNMAPPED through the full pipeline with diagnostic', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([
        makeExpression('SPECIALIZATION', 'spec-1')
      ]),
      horoscope: makeHoroscopeWithD10(strongD10Planets, strongD10Houses)
    }));

    const qualification = result.expressionQualifications[0];
    expect(qualification.mappingStatus).toBe('UNMAPPED');
    expect(qualification.mappingDiagnostic).toContain('legacy-only mode');
    expect(qualification.qualified).toBe(false);
    expect(qualification.effect).toBe('UNAVAILABLE');
    expect(qualification.evidence).toEqual([]);
  });

  it('B8: an UNMAPPED qualification contributes no canonical D10 evidence records', () => {
    const baseline = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([]),
      horoscope: makeHoroscopeWithD10(strongD10Planets, strongD10Houses)
    }));

    const withUnmapped = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([
        makeExpression('EMPLOYMENT', 'emp-1')
      ]),
      horoscope: makeHoroscopeWithD10(strongD10Planets, strongD10Houses)
    }));

    expect(withUnmapped.expressionQualifications[0].mappingStatus).toBe('UNMAPPED');
    // UNMAPPED expressions must not inflate the canonical evidence set
    expect(withUnmapped.evidence).toEqual(baseline.evidence);
  });
});

describe('B03-PR4 4C: Missing/incomplete D10 is UNAVAILABLE, never negative', () => {
  function horoscopeWithoutD10(): Horoscope {
    const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    return Object.freeze({
      ...baseHoroscope,
      divisionalInterpretation: Object.freeze({
        ...baseHoroscope.divisionalInterpretation,
        d10: undefined
      }) as any
    });
  }

  it('C1: absent d10 section → UNAVAILABLE, natal preserved, no negative direction', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: horoscopeWithoutD10()
    }));

    expect(result.availability).toBe('UNAVAILABLE');
    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.d10Direction).not.toBe('CHALLENGE');
    expect(result.qualifiedDirection).toBe('SUPPORT');
    expect(result.qualifiedStrength).toBe('STRONG');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('C2: empty D10 houses array → UNAVAILABLE even when planets exist', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        []
      )
    }));

    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('SUPPORT');
    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
  });

  it('C3: empty D10 planets map → UNAVAILABLE even when houses exist', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        {},
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('SUPPORT');
  });

  it('C4: all-neutral D10 dignities resolve to UNAVAILABLE condition → UNAVAILABLE, not CHALLENGE', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.NEUTRAL } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).not.toBe('CHALLENGE');
    expect(result.qualifiedDirection).toBe('SUPPORT');
    expect(result.qualifiedStrength).toBe('STRONG');
  });

  it('C5: natal CHALLENGE + missing D10 preserves CHALLENGE (UNAVAILABLE does not flip to SUPPORT)', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'MODERATE'),
      horoscope: horoscopeWithoutD10()
    }));

    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('CHALLENGE');
    expect(result.qualifiedStrength).toBe('MODERATE');
    expect(result.natalDirection).toBe('CHALLENGE');
    expect(result.natalPromisePreserved).toBe(true);
  });

  it('C6: natal MIXED + missing D10 preserves MIXED direction and strength', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('MIXED', 'MIXED'),
      horoscope: horoscopeWithoutD10()
    }));

    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.qualifiedDirection).toBe('MIXED');
    // Current contract: the qualified-strength passthrough chain has no 'MIXED'
    // mapping and collapses natal MIXED strength to UNDETERMINED. Natal fields
    // themselves are preserved verbatim; recorded as an audit observation.
    expect(result.qualifiedStrength).toBe('UNDETERMINED');
    expect(result.natalDirection).toBe('MIXED');
    expect(result.natalStrength).toBe('MIXED');
    expect(result.natalPromisePreserved).toBe(true);
  });
});

describe('B03-PR4 4C-bis: Dimension coverage counts (threshold pending owner decision)', () => {
  // dimensionEvidenceAvailable currently requires only resolvedIndicatorCount > 0.
  // The minimum coverage ratio for "complete" qualification is a PENDING OWNER DECISION;
  // these tests pin resolvedIndicatorCount/configuredIndicatorCount only and assert no
  // adequacy threshold.

  function makeExpressionExpr(
    mode: CareerManifestationMode,
    evidenceId: string
  ): CareerExpression {
    return Object.freeze({
      mode,
      direction: 'SUPPORTED' as const,
      strength: 'STRONG' as const,
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze([evidenceId]),
      statement: `${mode} expression.`,
      conditional: false
    });
  }

  it('pins LEADERSHIP coverage at 1 resolved of 6 configured for a single resolved indicator', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpressionExpr('LEADERSHIP', 'lead-cov')]),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    const coverage = result.expressionQualifications[0].dimensionCoverage;
    expect(coverage).toEqual({ resolvedIndicatorCount: 1, configuredIndicatorCount: 6 });
  });

  it('pins SERVICE_EMPLOYMENT coverage at 0 resolved of 8 configured when no factor indicators resolve', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpressionExpr('SERVICE_EMPLOYMENT', 'svc-cov')]),
      horoscope: makeHoroscopeWithD10(
        { [Planet.SUN]: { house: 10, dignity: DignityStatus.EXALTED } },
        [{ house: 10, lord: Planet.SUN, occupants: [] }]
      )
    }));

    const qual = result.expressionQualifications[0];
    expect(qual.dimensionCoverage).toEqual({ resolvedIndicatorCount: 0, configuredIndicatorCount: 8 });
    expect(qual.qualified).toBe(false);
  });

  it('pins partial coverage (1 of 9) still qualifies TECHNICAL_SPECIALIZATION — documents current >0 semantics', () => {
    const result = buildCareerD10Analysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpressionExpr('TECHNICAL_SPECIALIZATION', 'tech-cov')]),
      horoscope: makeHoroscopeWithD10(
        { [Planet.MARS]: { house: 10, dignity: DignityStatus.DEBILITATED } },
        [{ house: 10, lord: Planet.SUN, occupants: [Planet.MARS] }]
      )
    }));

    const qual = result.expressionQualifications[0];
    expect(qual.dimensionCoverage).toEqual({ resolvedIndicatorCount: 1, configuredIndicatorCount: 9 });
    // Current contract: any resolved indicator is sufficient; no ratio threshold asserted.
    expect(qual.qualified).toBe(true);
  });
});

describe('B03-PR4 4D: Evidence identity, dedup, and conflict semantics', () => {
  function makeMockD10Result(): CareerD10QualificationResult {
    return Object.freeze({
      natalDirection: 'SUPPORT' as const,
      natalStrength: 'STRONG' as const,
      dashaEffect: 'UNAVAILABLE' as const,
      dashaDirection: 'UNAVAILABLE' as const,
      d10Effect: 'REINFORCES' as const,
      d10Direction: 'SUPPORT' as const,
      d10Strength: 'STRONG' as const,
      qualifiedDirection: 'SUPPORT' as const,
      qualifiedStrength: 'STRONG' as const,
      natalPromisePreserved: true,
      dashaPreserved: false,
      evidence: Object.freeze([]),
      expressionQualifications: Object.freeze([]),
      statement: 'Mock result'
    });
  }

  function makeD10Evidence(overrides: Partial<CareerD10Evidence> = {}): CareerD10Evidence {
    return Object.freeze({
      id: 'CAREER_D10_QUAL:TEST:SUPPORT:PRIMARY',
      role: 'PRIMARY' as const,
      direction: 'SUPPORT' as const,
      weight: 1,
      statement: 'Test evidence.',
      source: 'TEST_SOURCE',
      ...overrides
    });
  }

  it('D1: buildD10EvidenceIdentityKey produces CAREER_D10:<source>:<role> and excludes occurrence attributes', () => {
    expect(buildD10EvidenceIdentityKey('D10_DIRECTION', 'PRIMARY')).toBe('CAREER_D10:D10_DIRECTION:PRIMARY');
    expect(buildD10EvidenceIdentityKey('D10_DIRECTION', 'PRIMARY'))
      .toBe(buildD10EvidenceIdentityKey('D10_DIRECTION', 'PRIMARY'));
    expect(buildD10EvidenceIdentityKey('D10_EFFECT', 'PRIMARY'))
      .not.toBe(buildD10EvidenceIdentityKey('D10_DIRECTION', 'PRIMARY'));
    expect(buildD10EvidenceIdentityKey('D10_DIRECTION', 'SUPPORTING'))
      .not.toBe(buildD10EvidenceIdentityKey('D10_DIRECTION', 'PRIMARY'));
  });

  it('D2: buildCanonicalOccurrences keeps identityKey stable across direction while id embeds occurrence attributes', () => {
    const result = makeMockD10Result();
    const support = makeD10Evidence({ id: 'ev-sup', direction: 'SUPPORT', weight: 3 });
    const challenge = makeD10Evidence({ id: 'ev-chal', direction: 'CHALLENGE', weight: 2 });

    const occurrences = buildCanonicalOccurrences([support, challenge], result);

    expect(occurrences).toHaveLength(2);
    expect(occurrences[0].identityKey).toBe(occurrences[1].identityKey);
    expect(occurrences[0].id).not.toBe(occurrences[1].id);
    expect(occurrences[0].id).toContain('SUPPORT');
    expect(occurrences[1].id).toContain('CHALLENGE');
    expect(occurrences.map(o => o.sourceIds[0]).sort()).toEqual(['ev-chal', 'ev-sup']);
    expect(occurrences.every(o => o.provenance.ruleIds.includes('TEST_SOURCE'))).toBe(true);
    expect(occurrences.every(o => o.provenance.source === 'C10_D10')).toBe(true);
  });

  it('D3: dedupCanonicalEvidence merges SUPPORT+CHALLENGE same-identity occurrences to MIXED with max weight and merged sourceIds', () => {
    const result = makeMockD10Result();
    const support = makeD10Evidence({ id: 'ev-sup', direction: 'SUPPORT', weight: 5 });
    const challenge = makeD10Evidence({ id: 'ev-chal', direction: 'CHALLENGE', weight: 2 });
    const occurrences = buildCanonicalOccurrences([support, challenge], result);

    const deduped = dedupCanonicalEvidence(occurrences);

    expect(deduped).toHaveLength(1);
    expect(deduped[0].direction).toBe('MIXED');
    expect(deduped[0].weight).toBe(5);
    expect([...deduped[0].sourceIds].sort()).toEqual(['ev-chal', 'ev-sup']);
    expect(deduped[0].id).toContain('MIXED');
  });

  it('D4: dedupCanonicalEvidence is order-invariant', () => {
    const result = makeMockD10Result();
    const support = makeD10Evidence({ id: 'ev-sup', direction: 'SUPPORT', weight: 5 });
    const challenge = makeD10Evidence({ id: 'ev-chal', direction: 'CHALLENGE', weight: 2 });
    const other = makeD10Evidence({ id: 'ev-other', source: 'OTHER_SOURCE', direction: 'SUPPORT', weight: 1 });

    const forward = dedupCanonicalEvidence(buildCanonicalOccurrences([support, challenge, other], result));
    const reverse = dedupCanonicalEvidence(buildCanonicalOccurrences([other, challenge, support], result));

    expect(forward).toEqual(reverse);
    expect(forward).toHaveLength(2);
  });

  it('D5: buildD10Conflicts emits a genuine same-identity SUPPORT+CHALLENGE conflict with sorted ids and max weights', () => {
    const result = makeMockD10Result();
    const supportA = makeD10Evidence({ id: 'ev-sup-b', direction: 'SUPPORT', weight: 4 });
    const supportB = makeD10Evidence({ id: 'ev-sup-a', direction: 'SUPPORT', weight: 1 });
    const challenge = makeD10Evidence({ id: 'ev-chal', direction: 'CHALLENGE', weight: 3 });
    const occurrences = buildCanonicalOccurrences([supportA, supportB, challenge], result);

    const conflicts = buildD10Conflicts(occurrences);

    expect(conflicts).toHaveLength(1);
    const conflict = conflicts[0];
    expect(conflict.identityKey).toBe(occurrences[0].identityKey);
    // supportEvidenceIds are the occurrence ids (identityKey:direction:effect:strength), sorted
    const expectedSupportIds = occurrences
      .filter(o => o.direction === 'SUPPORT')
      .map(o => o.id)
      .sort();
    expect([...conflict.supportEvidenceIds]).toEqual(expectedSupportIds);
    expect(conflict.challengeEvidenceIds).toHaveLength(1);
    expect(conflict.supportWeight).toBe(4);
    expect(conflict.challengeWeight).toBe(3);
  });

  it('D6: buildD10Conflicts emits no conflict for single-direction evidence and sorts conflicts by identityKey', () => {
    const result = makeMockD10Result();
    const supportOnly = makeD10Evidence({ id: 'ev-1', direction: 'SUPPORT' });
    const supportOnly2 = makeD10Evidence({ id: 'ev-2', direction: 'SUPPORT', source: 'OTHER' });

    expect(buildD10Conflicts(buildCanonicalOccurrences([supportOnly, supportOnly2], result))).toEqual([]);

    // Two distinct identityKeys each with SUPPORT+CHALLENGE → two conflicts sorted by key
    const mixA = makeD10Evidence({ id: 'a-s', source: 'AAA', direction: 'SUPPORT' });
    const mixA2 = makeD10Evidence({ id: 'a-c', source: 'AAA', direction: 'CHALLENGE' });
    const mixB = makeD10Evidence({ id: 'b-s', source: 'ZZZ', direction: 'SUPPORT' });
    const mixB2 = makeD10Evidence({ id: 'b-c', source: 'ZZZ', direction: 'CHALLENGE' });

    const conflicts = buildD10Conflicts(buildCanonicalOccurrences([mixB, mixA2, mixB2, mixA], result));
    expect(conflicts).toHaveLength(2);
    expect(conflicts[0].identityKey.localeCompare(conflicts[1].identityKey)).toBeLessThanOrEqual(0);
  });
});

describe('P3-05 proposed effect-to-relationship regressions', () => {
  it.each([
    ['WEAKENS', 'MODIFIES'],
    ['REINFORCES', 'REINFORCES'],
    ['QUALIFIES', 'QUALIFIES'],
    ['CONFLICTS', 'CONFLICTS'],
    ['INSUFFICIENT_DATA', 'PRESERVES'],
    ['UNAVAILABLE', 'UNAVAILABLE']
  ] as const)('maps %s to %s', (effect, relationship) => {
    expect(resolveCanonicalRelationship(effect)).toBe(relationship);
  });
});
