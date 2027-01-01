import {
  interpretCareerLordRelationship,
  interpretCareerLordRelationships
} from './careerLordRelationshipSemantics';
import type { CareerHouseRelationship } from './careerHouseRelationship';
import { Planet } from '../../types';

function createRelationship(
  overrides: Partial<CareerHouseRelationship>
): CareerHouseRelationship {
  return Object.freeze({
    type: 'LORD_IN_HOUSE',
    houseA: 10,
    houseB: 6,
    lordA: Planet.SATURN,
    lordB: Planet.MERCURY,
    reason: 'Test relationship',
    ...overrides
  });
}

describe('Career Lord Relationship Semantics', () => {
  describe('Explicit rule assertions (Fix 3)', () => {
    it('emits deterministic occurrence IDs and distinguishes relationship contexts for the same endpoints', () => {
      const relationships = [
        createRelationship({
          type: 'LORD_CONJUNCTION',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          lordAHouse: 4,
          lordBHouse: 4
        }),
        createRelationship({
          type: 'LORD_CONJUNCTION',
          houseA: 10,
          houseB: 11,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          lordAHouse: 7,
          lordBHouse: 7
        })
      ];

      const first = interpretCareerLordRelationships(relationships);
      const second = interpretCareerLordRelationships(relationships);

      expect(first.map(item => item.occurrenceId)).toEqual(second.map(item => item.occurrenceId));
      expect(first).toHaveLength(2);
      expect(first[0].occurrenceId).toBeDefined();
      expect(first[1].occurrenceId).toBeDefined();
      expect(first[0].occurrenceId).not.toBe(first[1].occurrenceId);
    });

    it('asserts 10+6 → relevance PRIMARY / effect SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 6.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('SUPPORT');
    });

    it('asserts 10+8 → relevance PRIMARY / effect CHALLENGE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 8,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 8.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('CHALLENGE');
    });

    it('asserts 6+2 → relevance SUPPORTING / effect SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 2,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 2.'
        })
      );

      expect(result.relevance).toBe('SUPPORTING');
      expect(result.effect).toBe('SUPPORT');
    });

    it('asserts 8+12 → relevance CHALLENGING / effect CHALLENGE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 8,
          houseB: 12,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 8 (MARS) placed in house 12.'
        })
      );

      expect(result.relevance).toBe('CHALLENGING');
      expect(result.effect).toBe('CHALLENGE');
    });

    it('asserts 6+8 → relevance MIXED / effect MIXED', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 8,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 8.'
        })
      );

      expect(result.relevance).toBe('MIXED');
      expect(result.effect).toBe('MIXED');
    });

    it('asserts strength-by-type: EXCHANGE → STRONG', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'EXCHANGE',
          houseA: 10,
          houseB: 6,
          reason: 'Sign exchange between lords.'
        })
      );

      expect(result.strength).toBe('STRONG');
    });

    it('asserts strength-by-type: COMMON_LORD → STRONG', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'COMMON_LORD',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.SATURN,
          reason: 'Single planet rules both houses.'
        })
      );

      expect(result.strength).toBe('STRONG');
    });

    it('asserts strength-by-type: LORD_IN_HOUSE → MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          reason: 'Lord placed in house.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('asserts strength-by-type: LORD_CONJUNCTION → MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_CONJUNCTION',
          houseA: 10,
          houseB: 6,
          reason: 'Lords are conjunct.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('asserts strength-by-type: LORD_ASPECT → MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_ASPECT',
          houseA: 10,
          houseB: 6,
          reason: 'Lords aspect each other.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('asserts strength-by-type: HOUSE_ASPECT → WEAK', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'HOUSE_ASPECT',
          houseA: 10,
          houseB: 6,
          reason: 'Lord aspects house.'
        })
      );

      expect(result.strength).toBe('WEAK');
    });
  });

  describe('Primary relationships (10H involvement)', () => {
    it('classifies 10H and 6H lord relationship as PRIMARY SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 6.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('SUPPORT');
    });

    it('classifies 10H and 2H lord relationship as PRIMARY SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 2,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 2.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('SUPPORT');
    });

    it('classifies 10H and 11H lord relationship as PRIMARY SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 11,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 11.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('SUPPORT');
    });

    it('classifies 10H and 8H lord relationship as PRIMARY CHALLENGE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 8,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 8.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('CHALLENGE');
    });

    it('classifies 10H and 12H lord relationship as PRIMARY CHALLENGE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 12,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 12.'
        })
      );

      expect(result.relevance).toBe('PRIMARY');
      expect(result.effect).toBe('CHALLENGE');
    });
  });

  describe('Supporting relationships', () => {
    it('classifies 6H and 2H lord relationship as SUPPORTING SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 2,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 2.'
        })
      );

      expect(result.relevance).toBe('SUPPORTING');
      expect(result.effect).toBe('SUPPORT');
    });

    it('classifies 6H and 11H lord relationship as SUPPORTING SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 11,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 11.'
        })
      );

      expect(result.relevance).toBe('SUPPORTING');
      expect(result.effect).toBe('SUPPORT');
    });

    it('classifies 2H and 11H lord relationship as SUPPORTING SUPPORT', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 2,
          houseB: 11,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 2 (JUPITER) placed in house 11.'
        })
      );

      expect(result.relevance).toBe('SUPPORTING');
      expect(result.effect).toBe('SUPPORT');
    });
  });

  describe('Challenging relationships', () => {
    it('classifies 8H and 12H lord relationship as CHALLENGING CHALLENGE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 8,
          houseB: 12,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 8 (MARS) placed in house 12.'
        })
      );

      expect(result.relevance).toBe('CHALLENGING');
      expect(result.effect).toBe('CHALLENGE');
    });
  });

  describe('Mixed relationships', () => {
    it('classifies 6H and 8H lord relationship as MIXED MIXED', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 8,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 8.'
        })
      );

      expect(result.relevance).toBe('MIXED');
      expect(result.effect).toBe('MIXED');
    });

    it('classifies 8H and 6H lord relationship as MIXED MIXED (orientation independence)', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 8,
          houseB: 6,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 8 (MARS) placed in house 6.'
        })
      );

      expect(result.relevance).toBe('MIXED');
      expect(result.effect).toBe('MIXED');
    });

    it('classifies 11H and 12H lord relationship as MIXED MIXED', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 11,
          houseB: 12,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 11 (JUPITER) placed in house 12.'
        })
      );

      expect(result.relevance).toBe('MIXED');
      expect(result.effect).toBe('MIXED');
    });

    it('classifies 12H and 11H lord relationship as MIXED MIXED (orientation independence)', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 12,
          houseB: 11,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 12 (SATURN) placed in house 11.'
        })
      );

      expect(result.relevance).toBe('MIXED');
      expect(result.effect).toBe('MIXED');
    });
  });

  describe('Neutral relationships', () => {
    it('classifies 3H and 5H lord relationship as NEUTRAL NEUTRAL', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 3,
          houseB: 5,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 3 (MERCURY) placed in house 5.'
        })
      );

      expect(result.relevance).toBe('NEUTRAL');
      expect(result.effect).toBe('NEUTRAL');
    });

    it('classifies 4H and 9H lord relationship as NEUTRAL NEUTRAL', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 4,
          houseB: 9,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 4 (MARS) placed in house 9.'
        })
      );

      expect(result.relevance).toBe('NEUTRAL');
      expect(result.effect).toBe('NEUTRAL');
    });
  });

  describe('Relationship strength mapping', () => {
    it('maps EXCHANGE to STRONG', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'EXCHANGE',
          houseA: 10,
          houseB: 6,
          reason: 'Sign exchange between lords.'
        })
      );

      expect(result.strength).toBe('STRONG');
    });

    it('maps COMMON_LORD to STRONG', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'COMMON_LORD',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.SATURN,
          reason: 'Single planet rules both houses.'
        })
      );

      expect(result.strength).toBe('STRONG');
    });

    it('maps LORD_IN_HOUSE to MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          reason: 'Lord placed in house.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('maps LORD_CONJUNCTION to MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_CONJUNCTION',
          houseA: 10,
          houseB: 6,
          reason: 'Lords are conjunct.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('maps LORD_ASPECT to MODERATE', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_ASPECT',
          houseA: 10,
          houseB: 6,
          reason: 'Lords aspect each other.'
        })
      );

      expect(result.strength).toBe('MODERATE');
    });

    it('maps HOUSE_ASPECT to WEAK', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'HOUSE_ASPECT',
          houseA: 10,
          houseB: 6,
          reason: 'Lord aspects house.'
        })
      );

      expect(result.strength).toBe('WEAK');
    });
  });

  describe('Semantic strength vs Career strength distinction', () => {
    it('treats semantic relationship strength independently from final Career strength', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'EXCHANGE',
          houseA: 10,
          houseB: 8,
          reason: 'Sign exchange between lords.'
        })
      );

      expect(result.strength).toBe('STRONG');
      expect(result).not.toHaveProperty('careerStrength');
    });
  });

  describe('Conditionality', () => {
    it('marks conditional natal lord relationships as requiring qualification', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Lord placement.'
        })
      );

      expect(result.conditional).toBe(true);
      expect(result.qualificationStatus).toBe('UNQUALIFIED');
    });

    it('sets conditional consistently for all relationship types on conditional houses', () => {
      const types: Array<CareerHouseRelationship['type']> = [
        'EXCHANGE',
        'COMMON_LORD',
        'LORD_IN_HOUSE',
        'LORD_CONJUNCTION',
        'LORD_ASPECT',
        'HOUSE_ASPECT'
      ];

      for (const type of types) {
        const result = interpretCareerLordRelationship(
          createRelationship({
            type,
            houseA: 10,
            houseB: 6,
            reason: 'Test relationship.'
          })
        );

        expect(result.conditional).toBe(true);
      }
    });
  });

  describe('Lord identity preservation', () => {
    it('preserves lordA and lordB from C2 relationship', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lord placement.'
        })
      );

      expect(result.lordA).toBe(Planet.SATURN);
      expect(result.lordB).toBe(Planet.MERCURY);
    });

    it('handles undefined lord identities', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          lordA: undefined,
          lordB: undefined,
          reason: 'Lord placement.'
        })
      );

      expect(result.lordA).toBeUndefined();
      expect(result.lordB).toBeUndefined();
    });

    it('assigns lord roles based on house classification', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lord placement.'
        })
      );

      expect(result.lordARole).toBe('PRIMARY_LORD');
      expect(result.lordBRole).toBe('SUPPORTING_LORD');
    });
  });

  describe('Relationship identity preservation', () => {
    it('preserves the original C2 relationship object', () => {
      const inputRelationship = createRelationship({
        houseA: 10,
        houseB: 6,
        reason: 'Test relationship.'
      });

      const result = interpretCareerLordRelationship(inputRelationship);

      expect(result.relationship).toBe(inputRelationship);
    });

    it('preserves relationshipType', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'EXCHANGE',
          houseA: 10,
          houseB: 6,
          reason: 'Exchange relationship.'
        })
      );

      expect(result.relationshipType).toBe('EXCHANGE');
    });
  });

  describe('Determinism', () => {
    it('produces identical output for identical input', () => {
      const input = createRelationship({
        houseA: 10,
        houseB: 6,
        reason: 'Test relationship.'
      });

      const first = interpretCareerLordRelationship(input);
      const second = interpretCareerLordRelationship(input);

      expect(first).toEqual(second);
    });

    it('produces frozen output', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Test relationship.'
        })
      );

      expect(Object.isFrozen(result)).toBe(true);
    });
  });

  describe('Multiple relationship handling', () => {
    it('processes multiple distinct relationships', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          reason: 'Lord of house 10 placed in house 6.'
        }),
        createRelationship({
          type: 'LORD_ASPECT',
          houseA: 10,
          houseB: 6,
          reason: 'Aspect between lords.'
        })
      ]);

      expect(results).toHaveLength(2);
    });

    it('produces frozen array output', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Test relationship.'
        })
      ]);

      expect(Object.isFrozen(results)).toBe(true);
    });

    it('retains identical relationships but strips colliding generated identities', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lord of house 10 placed in house 6.'
        }),
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lord of house 10 placed in house 6.'
        })
      ]);

      expect(results).toHaveLength(2);
      expect(results.every(result => result.occurrenceId === undefined)).toBe(true);
      expect(results.every(
        result => result.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
      )).toBe(true);
    });

    it('retains different relationship types for same house pair', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          type: 'LORD_IN_HOUSE',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lord of house 10 placed in house 6.'
        }),
        createRelationship({
          type: 'LORD_ASPECT',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Aspect between lords.'
        })
      ]);

      expect(results).toHaveLength(2);
    });
  });

  describe('Orientation independence', () => {
    it('produces same relevance and effect for 10-6 and 6-10', () => {
      const result1 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Test relationship.'
        })
      );

      const result2 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 10,
          reason: 'Test relationship.'
        })
      );

      expect(result1.relevance).toBe(result2.relevance);
      expect(result1.effect).toBe(result2.effect);
    });

    it('produces same relevance and effect for 6-8 and 8-6', () => {
      const result1 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 8,
          reason: 'Test relationship.'
        })
      );

      const result2 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 8,
          houseB: 6,
          reason: 'Test relationship.'
        })
      );

      expect(result1.relevance).toBe(result2.relevance);
      expect(result1.effect).toBe(result2.effect);
    });
  });

  describe('Lord role preservation', () => {
    it('preserves lord-direction: 10L → 6H yields PRIMARY_LORD → SUPPORTING_LORD', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 10 (SATURN) placed in house 6.'
        })
      );

      expect(result.lordARole).toBe('PRIMARY_LORD');
      expect(result.lordBRole).toBe('SUPPORTING_LORD');
    });

    it('preserves lord-direction: 6L → 10H yields SUPPORTING_LORD → PRIMARY_LORD', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 10,
          lordA: Planet.MERCURY,
          lordB: Planet.SATURN,
          type: 'LORD_IN_HOUSE',
          reason: 'Lord of house 6 (MERCURY) placed in house 10.'
        })
      );

      expect(result.lordARole).toBe('SUPPORTING_LORD');
      expect(result.lordBRole).toBe('PRIMARY_LORD');
    });

    it('lord roles differ by orientation even when house-level relevance/effect are same', () => {
      const result1 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Test relationship.'
        })
      );

      const result2 = interpretCareerLordRelationship(
        createRelationship({
          houseA: 6,
          houseB: 10,
          lordA: Planet.MERCURY,
          lordB: Planet.SATURN,
          reason: 'Test relationship.'
        })
      );

      expect(result1.relevance).toBe(result2.relevance);
      expect(result1.effect).toBe(result2.effect);
      expect(result1.lordARole).not.toBe(result2.lordARole);
      expect(result1.lordBRole).not.toBe(result2.lordBRole);
    });

    it('COMMON_LORD relationship uses SHARED_LORD role', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'COMMON_LORD',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.SATURN,
          reason: 'Single planet rules both houses.'
        })
      );

      expect(result.lordARole).toBe('SHARED_LORD');
      expect(result.lordBRole).toBe('SHARED_LORD');
    });

    it('distinguishes LORD_ASPECT vs LORD_CONJUNCTION for same house pair', () => {
      const aspectResult = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_ASPECT',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lords aspect each other.'
        })
      );

      const conjunctionResult = interpretCareerLordRelationship(
        createRelationship({
          type: 'LORD_CONJUNCTION',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Lords are conjunct.'
        })
      );

      expect(aspectResult.relationshipType).toBe('LORD_ASPECT');
      expect(conjunctionResult.relationshipType).toBe('LORD_CONJUNCTION');
      expect(aspectResult.lordARole).toBe(conjunctionResult.lordARole);
      expect(aspectResult.lordBRole).toBe(conjunctionResult.lordBRole);
    });

    it('EXCHANGE relationship has STRONG strength and proper lord roles', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          type: 'EXCHANGE',
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Sign exchange between lords.'
        })
      );

      expect(result.strength).toBe('STRONG');
      expect(result.lordARole).toBe('PRIMARY_LORD');
      expect(result.lordBRole).toBe('SUPPORTING_LORD');
    });
  });

  describe('Statement generation', () => {
    it('generates statement with required components', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Lord of house 10 (SATURN) placed in house 6.'
        })
      );

      expect(result.statement).toContain('Career lord relationship');
      expect(result.statement).toContain('Lord A role: PRIMARY_LORD');
      expect(result.statement).toContain('Lord B role: SUPPORTING_LORD');
      expect(result.statement).toContain('Career relevance: PRIMARY');
      expect(result.statement).toContain('Effect: SUPPORT');
    });

    it('includes house numbers in statement', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Lord placement.'
        })
      );

      expect(result.statement).toContain('houses 10 and 6');
    });

    it('includes the original reason in statement', () => {
      const result = interpretCareerLordRelationship(
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Lord of house 10 (SATURN) placed in house 6.'
        })
      );

      expect(result.statement).toContain('Lord of house 10 (SATURN) placed in house 6.');
    });
  });

  describe('Frozen individual results in array', () => {
    it('freezes each individual semantic result', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Test relationship.'
        })
      ]);

      expect(Object.isFrozen(results[0])).toBe(true);
    });
  });

  describe('Source occurrence identity (CW-01C)', () => {
    it('carries the supplied C4 source occurrence ID through unchanged', () => {
      const results = interpretCareerLordRelationships([
        {
          relationship: createRelationship({
            houseA: 10,
            houseB: 6,
            reason: 'Test relationship.'
          }),
          sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:001'
        }
      ]);

      expect(results).toHaveLength(1);
      expect(results[0].sourceOccurrenceId).toBe('CAREER_STRUCTURAL:EVIDENCE:001');
    });

    it('keeps the generated occurrenceId separate from the source occurrence ID', () => {
      const sourceOccurrenceId = 'CAREER_STRUCTURAL:EVIDENCE:002';
      const results = interpretCareerLordRelationships([
        {
          relationship: createRelationship({
            houseA: 10,
            houseB: 6,
            reason: 'Test relationship.'
          }),
          sourceOccurrenceId
        }
      ]);

      expect(results[0].occurrenceId).toMatch(/^C7:RELATIONSHIP:/);
      expect(results[0].occurrenceId).not.toBe(sourceOccurrenceId);
      expect(results[0].sourceOccurrenceId).toBe(sourceOccurrenceId);
    });

    it('leaves sourceOccurrenceId absent for bare relationship input', () => {
      const results = interpretCareerLordRelationships([
        createRelationship({
          houseA: 10,
          houseB: 6,
          reason: 'Test relationship.'
        })
      ]);

      expect(results[0]).not.toHaveProperty('sourceOccurrenceId');
      expect(results[0].occurrenceId).toBeDefined();
    });

    it('keeps a missing source occurrence ID absent rather than backfilling it', () => {
      const results = interpretCareerLordRelationships([
        { relationship: createRelationship({ houseA: 10, houseB: 6 }) }
      ]);

      expect(results[0]).not.toHaveProperty('sourceOccurrenceId');
      expect(results[0].identityDiagnostic).toBeUndefined();
    });

    it('preserves distinct source IDs for distinct occurrences with identical relationship content', () => {
      const relationship = createRelationship({
        type: 'LORD_IN_HOUSE',
        houseA: 10,
        houseB: 6,
        lordA: Planet.SATURN,
        lordB: Planet.MERCURY,
        reason: 'Identical relationship content.'
      });
      const results = interpretCareerLordRelationships([
        { relationship, sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:A' },
        { relationship, sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:B' }
      ]);

      expect(results).toHaveLength(2);
      expect(results.map(item => item.sourceOccurrenceId)).toEqual([
        'CAREER_STRUCTURAL:EVIDENCE:A',
        'CAREER_STRUCTURAL:EVIDENCE:B'
      ]);
      expect(results.every(item => item.occurrenceId === undefined)).toBe(true);
      expect(results.every(
        item => item.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
      )).toBe(true);
    });

    it('orders equal semantic keys by recorded occurrence ID, preserving both upstream identities', () => {
      const relationship = createRelationship({ houseA: 10, houseB: 6 });
      const a = { relationship, sourceOccurrenceId: 'C4:SOURCE:A' };
      const b = { relationship, sourceOccurrenceId: 'C4:SOURCE:B' };
      const forward = interpretCareerLordRelationships([a, b]);
      const reversed = interpretCareerLordRelationships([b, a]);
      expect(forward).toEqual(reversed);
      expect(forward.map(row => row.sourceOccurrenceId)).toEqual(['C4:SOURCE:A', 'C4:SOURCE:B']);
      expect(forward.every(row => row.occurrenceId === undefined)).toBe(true);
    });

    it.each([undefined, '', '  ', 'NOT_RECORDED', ' NOT_RECORDED '])(
      'does not emit unavailable source identity %s',
      sourceOccurrenceId => {
        const result = interpretCareerLordRelationships([
          { relationship: createRelationship({ houseA: 10, houseB: 6 }), sourceOccurrenceId }
        ]);
        expect(result[0]).not.toHaveProperty('sourceOccurrenceId');
      }
    );

    it('fails closed when two distinct semantics carry the same source occurrence ID', () => {
      const results = interpretCareerLordRelationships([
        {
          relationship: createRelationship({ houseA: 10, houseB: 6 }),
          sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:DUP'
        },
        {
          relationship: createRelationship({ houseA: 10, houseB: 8 }),
          sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:DUP'
        }
      ]);

      expect(results).toHaveLength(2);
      expect(results.every(item => !('sourceOccurrenceId' in item))).toBe(true);
      expect(results.every(
        item => item.identityDiagnostic === 'DUPLICATE_OCCURRENCE_ID'
      )).toBe(true);
      expect(results.every(item => item.occurrenceId !== undefined)).toBe(true);
    });

    it('does not treat unrecorded source IDs as duplicate identities', () => {
      const results = interpretCareerLordRelationships([
        {
          relationship: createRelationship({ houseA: 10, houseB: 6 }),
          sourceOccurrenceId: 'NOT_RECORDED'
        },
        {
          relationship: createRelationship({ houseA: 10, houseB: 8 }),
          sourceOccurrenceId: 'NOT_RECORDED'
        }
      ]);

      expect(results.every(
        item => item.identityDiagnostic === undefined
      )).toBe(true);
    });

    it('does not mutate the supplied source input records', () => {
      const inputs = Object.freeze([
        Object.freeze({
          relationship: createRelationship({ houseA: 10, houseB: 6 }),
          sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:IMMUTABLE'
        })
      ]);
      const before = structuredClone(inputs);

      interpretCareerLordRelationships(inputs);

      expect(structuredClone(inputs)).toEqual(before);
    });

    it('produces deterministic ordering for source inputs regardless of input order', () => {
      const commonLord = {
        relationship: createRelationship({
          type: 'COMMON_LORD' as const,
          houseA: 10,
          houseB: 11,
          lordA: Planet.SATURN,
          lordB: Planet.SATURN,
          reason: 'First in canonical order.'
        }),
        sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:ORDER-1'
      };
      const lordAspect = {
        relationship: createRelationship({
          type: 'LORD_ASPECT' as const,
          houseA: 10,
          houseB: 6,
          lordA: Planet.SATURN,
          lordB: Planet.MERCURY,
          reason: 'Second in canonical order.'
        }),
        sourceOccurrenceId: 'CAREER_STRUCTURAL:EVIDENCE:ORDER-2'
      };

      const forward = interpretCareerLordRelationships([lordAspect, commonLord]);
      const reversed = interpretCareerLordRelationships([commonLord, lordAspect]);

      expect(forward).toEqual(reversed);
      expect(forward.map(item => item.sourceOccurrenceId)).toEqual([
        'CAREER_STRUCTURAL:EVIDENCE:ORDER-1',
        'CAREER_STRUCTURAL:EVIDENCE:ORDER-2'
      ]);
    });
  });
});
