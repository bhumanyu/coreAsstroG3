import { describe, it, expect } from 'vitest';
import { Planet } from '../../../types';
import { synthesizeCareerFinal } from './careerFinalSynthesis';
import type {
  CareerFinalSynthesisInput,
  CareerFinalSynthesisResult
} from './careerFinalSynthesisTypes';
import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';
import type {
  CareerDashaActivationEffect,
  CareerDashaActivationDirection,
  CareerDashaActivationStrength,
  CareerDashaActivationHierarchy
} from '../careerDasha';
import type {
  CareerD10QualificationDirection,
  CareerD10QualificationStrength,
  CareerD10QualificationEffect
} from '../careerD10';
import type {
  CareerExpressionStrength
} from '../careerExpression';
import type { CareerManifestationMode } from '../careerTypes';

// Helper to create minimal CareerDashaActivation for tests
function makeActivation(
  level: 'MD' | 'AD' | 'PD',
  planet: Planet,
  role: 'PRIMARY_DRIVER' | 'MODIFIER' | 'REFINEMENT',
  effect: CareerDashaActivationEffect,
  direction: CareerDashaActivationDirection,
  strength: CareerDashaActivationStrength,
  statement: string,
  start: string,
  end: string
) {
  return {
    level,
    planet,
    role,
    effect,
    direction,
    strength,
    evidence: [],
    statement,
    start,
    end,
    active: effect !== 'INSUFFICIENT_DATA' && effect !== 'UNKNOWN',
    activatedPromiseEvidenceIds: [],
    challengedPromiseEvidenceIds: [],
    expressionEvidenceIds: []
  };
}

describe('C11 Final Synthesis', () => {
  describe('C11-INV-01: Natal promise is authoritative', () => {
    it.each([
      'NOT_ASSESSED',
      'UNKNOWN',
      'INSUFFICIENT_DATA',
      'UNAVAILABLE',
      'BLOCKED'
    ] as const)(
      'preserves unresolved C9 status %s without projecting it as negative activation',
      (resolutionStatus) => {
        const hierarchy: CareerDashaActivationHierarchy = {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'UNDETERMINED', 'MD not assessed', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.MERCURY, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'AD support', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.JUPITER, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'PD support', '2024-01-01', '2024-12-31'),
          overallEffect: null,
          overallDirection: 'UNAVAILABLE',
          overallStrength: 'UNDETERMINED',
          dominantLevel: 'NONE',
          governingLevel: 'MD',
          resolutionStatus,
          subordinateRefinements: [],
          diagnosticCodes: [],
          statement: 'No approved hierarchy row.'
        };

        const result = synthesizeCareerFinal({
          natalDirection: 'SUPPORT',
          natalStrength: 'STRONG',
          dashaHierarchy: hierarchy,
          dashaEffect: 'DOES_NOT_ACTIVATE',
          dashaDirection: 'NEUTRAL'
        });

        expect(result.dashaResolutionStatus).toBe(resolutionStatus);
        expect(result.dashaHierarchy).toBe(hierarchy);
        expect(result.dashaDirection).toBe('UNAVAILABLE');
        expect(result.dashaEffect).toBe('INSUFFICIENT_DATA');
        expect(result.timingStatus).toBe('UNKNOWN');
        expect(result.dashaHierarchy?.md.effect).toBe('DOES_NOT_ACTIVATE');
        expect(result.dashaHierarchy?.ad.effect).toBe('ACTIVATES');
        expect(result.dashaHierarchy?.pd.effect).toBe('ACTIVATES');
        expect(result.finalStatus).toBe('SUPPORTED');
        expect(result.finalDirection).not.toBe('CHALLENGE');
        expect(result.statement).not.toContain('Dasha activation: NEUTRAL');
        expect(result.statement).not.toContain('DOES_NOT_ACTIVATE');
      }
    );

    it('should not manufacture natal promise from secondary layers', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(result.natalDirection).toBe('UNAVAILABLE');
      expect(result.natalStrength).toBe('UNDETERMINED');
    });

    it('should preserve natal direction despite strong secondary support', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.natalDirection).toBe('CHALLENGE');
      expect(result.finalDirection).toBe('CHALLENGE');
    });

    it('should derive final direction from natal foundation', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        },
        d10Direction: 'CHALLENGE',
        d10Strength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.finalDirection).toBe('SUPPORT' as const);
    });
  });

  describe('C11-INV-02: Dasha hierarchy from canonical C9', () => {
    it('should accept dashaHierarchy input without re-deriving', () => {
      const hierarchy: CareerDashaActivationHierarchy = {
        md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates career', '2024-01-01', '2024-12-31'),
        ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'PARTIALLY_ACTIVATES', 'MIXED', 'MODERATE', 'Saturn AD partially activates', '2024-01-01', '2024-12-31'),
        pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha activates career'
      };

      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: hierarchy
      };

      const result = synthesizeCareerFinal(input);

      // Should use the hierarchy's overall values
      expect(result.dashaEffect).toBe('ACTIVATES');
      expect(result.dashaDirection).toBe('SUPPORT');
    });
  });

  describe('C11-INV-03: Transit only affects timingStatus/currentPressure', () => {
    it('should not let transit affect finalDirection or finalStrength', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        transitDirection: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalDirection).toBe('SUPPORT');
      expect(result.finalStrength).toBe('VERY_STRONG');
      expect(result.transitDirection).toBe('CHALLENGE');
    });

    it('should let transit affect currentPressure', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        transitDirection: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.currentPressure).not.toBe('NONE');
    });
  });

  describe('C11-INV-04: Strong natal support not erased by D10 challenge', () => {
    it('should preserve SUPPORTED status with VERY_STRONG natal despite D10 challenge', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        d10Direction: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
    });

    it('should preserve SUPPORTED status with STRONG natal despite D10 challenge', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        d10Direction: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
    });
  });

  describe('C11-INV-05: Missing evidence ≠ negative evidence', () => {
    it('should not treat missing Dasha as challenge', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG'
        // No dashaHierarchy provided
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
    });

    it('should not treat missing D10 as challenge', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG'
        // No d10Direction provided
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
    });

    it('does not infer LOW confidence from weak promise strength when evidence quality is unknown', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'WEAK',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT',
        expressionStrength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.confidence).toBe('MEDIUM');
    });
  });

  describe('C11-INV-06: Evidence traceability', () => {
    it('should populate evidenceIds, sourceIds, and ruleIds distinctly', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        evidenceIds: ['evidence-1', 'evidence-2'],
        sourceIds: ['source-1', 'source-2', 'source-1'], // duplicate allowed
        ruleIds: ['rule-1', 'rule-2']
      };

      const result = synthesizeCareerFinal(input);

      expect(result.evidenceIds).toEqual(['evidence-1', 'evidence-2']);
      expect(result.sourceIds).toEqual(['source-1', 'source-2', 'source-1']);
      expect(result.ruleIds).toEqual(['rule-1', 'rule-2']);
      expect(result.evidenceTrace.evidenceIds).toEqual(['evidence-1', 'evidence-2']);
      expect(result.evidenceTrace.sourceIds).toEqual(['source-1', 'source-2', 'source-1']);
      expect(result.evidenceTrace.ruleIds).toEqual(['rule-1', 'rule-2']);
    });

    it('should maintain canonical evidenceIds vs sourceIds distinction', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        evidenceIds: ['ev-1', 'ev-2'],
        sourceIds: ['src-1', 'src-2', 'src-1', 'src-3'],
        ruleIds: ['rule-1']
      };

      const result = synthesizeCareerFinal(input);

      // evidenceIds should be canonical (deduplicated by caller)
      expect(result.evidenceIds.length).toBe(2);
      // sourceIds can have duplicates (provenance occurrences)
      expect(result.sourceIds.length).toBe(4);
      // ruleIds should be canonical (deduplicated by caller)
      expect(result.ruleIds.length).toBe(1);
    });
  });

  describe('C11-INV-07: Dasha challenge modifies timing status, not natal direction', () => {
    it('should set timingStatus to CHALLENGED when dashaDirection is CHALLENGE', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        }
      };

      const result = synthesizeCareerFinal(input);

      expect(result.timingStatus).toBe('CHALLENGED');
      expect(result.natalDirection).toBe('SUPPORT'); // natal direction preserved
    });

    it('should preserve natalDirection despite dasha challenge', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        }
      };

      const result = synthesizeCareerFinal(input);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.dashaDirection).toBe('CHALLENGE');
    });
  });

  describe('C11-INV-08: Transit cannot rewrite natal promise', () => {
    it('should keep transitDirection separate from finalDirection', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        transitDirection: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.transitDirection).toBe('CHALLENGE');
      expect(result.finalDirection).toBe('SUPPORT');
      expect(result.natalDirection).toBe('SUPPORT');
    });

    it('should not let transit CHALLENGE override natal SUPPORT', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        transitDirection: 'CHALLENGE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
    });
  });

  describe('C11-INV-09: Dasha hierarchy MD > AD > PD canonical', () => {
    it('should respect dashaHierarchy input without re-deriving', () => {
      const hierarchy: CareerDashaActivationHierarchy = {
        md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates career', '2024-01-01', '2024-12-31'),
        ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'PARTIALLY_ACTIVATES', 'MIXED', 'MODERATE', 'Saturn AD partially activates', '2024-01-01', '2024-12-31'),
        pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha activates career'
      };

      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: hierarchy
      };

      const result = synthesizeCareerFinal(input);

      // Should use provided dashaEffect/dashaDirection from hierarchy
      expect(result.dashaEffect).toBe('ACTIVATES');
      expect(result.dashaDirection).toBe('SUPPORT');
    });
  });

  describe('C11-INV-10: Strong natal support preserved', () => {
    it('should preserve VERY_STRONG natal in finalStatus', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalStrength).toBe('VERY_STRONG');
    });

    it('should preserve STRONG natal in finalStatus', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalStrength).toBe('STRONG');
    });

    it('should downgrade VERY_STRONG to CONDITIONALLY_SUPPORTED with multiple secondary challenges', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        },
        d10Direction: 'CHALLENGE',
        d10Strength: 'STRONG',
        expressionStrength: 'WEAK'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
    });
  });

  describe('C11-INV-11: Deterministic output', () => {
    it('should produce byte-identical output for identical inputs', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT',
        evidenceIds: ['ev-1', 'ev-2'],
        sourceIds: ['src-1'],
        ruleIds: ['rule-1']
      };

      const result1 = synthesizeCareerFinal(input);
      const result2 = synthesizeCareerFinal(input);

      expect(result1).toEqual(result2);
      expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
    });

    it('should be pure function with no side effects', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG'
      };

      const originalInput = { ...input };
      synthesizeCareerFinal(input);

      expect(input).toEqual(originalInput);
    });
  });

  describe('C11-INV-12: Frozen result', () => {
    it('should return frozen result object', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(Object.isFrozen(result)).toBe(true);
    });

    it('should freeze nested arrays', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressions: [
          {
            mode: 'LEADERSHIP' as CareerManifestationMode,
            direction: 'SUPPORT',
            strength: 'STRONG',
            qualified: true,
            evidenceIds: ['ev-1']
          }
        ],
        conflicts: [],
        evidenceIds: ['ev-1'],
        sourceIds: ['src-1'],
        ruleIds: ['rule-1']
      };

      const result = synthesizeCareerFinal(input);

      expect(Object.isFrozen(result.expressions)).toBe(true);
      expect(Object.isFrozen(result.conflicts)).toBe(true);
      expect(Object.isFrozen(result.evidenceIds)).toBe(true);
      expect(Object.isFrozen(result.sourceIds)).toBe(true);
      expect(Object.isFrozen(result.ruleIds)).toBe(true);
      expect(Object.isFrozen(result.evidenceTrace)).toBe(true);
      expect(Object.isFrozen(result.evidenceTrace.evidenceIds)).toBe(true);
      expect(Object.isFrozen(result.evidenceTrace.sourceIds)).toBe(true);
      expect(Object.isFrozen(result.evidenceTrace.ruleIds)).toBe(true);
    });
  });

  describe('Integration tests', () => {
    it('should handle complete input with all layers', () => {
      const hierarchy: CareerDashaActivationHierarchy = {
        md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates career', '2024-01-01', '2024-12-31'),
        ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'PARTIALLY_ACTIVATES', 'MIXED', 'MODERATE', 'Saturn AD partially activates', '2024-01-01', '2024-12-31'),
        pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha activates career'
      };

      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        expressionStrength: 'STRONG',
        dashaHierarchy: hierarchy,
        d10Effect: 'QUALIFIES',
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        transitDirection: 'SUPPORT',
        expressions: [
          {
            mode: 'LEADERSHIP' as CareerManifestationMode,
            direction: 'SUPPORT',
            strength: 'VERY_STRONG',
            qualified: true,
            evidenceIds: ['ev-1']
          }
        ],
        conflicts: [],
        availableEvidenceIdentities: ['ev-1', 'ev-2'],
        evidenceIds: ['ev-1', 'ev-2'],
        sourceIds: ['src-1', 'src-2'],
        ruleIds: ['rule-1', 'rule-2']
      };

      const result = synthesizeCareerFinal(input);

      expect(result.reasoningVersion).toBe('C11');
      expect(result.domain).toBe('CAREER');
      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
      expect(result.finalStrength).toBe('VERY_STRONG');
      expect(result.confidence).toBe('HIGH');
      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('VERY_STRONG');
      expect(result.timingStatus).toBe('ACTIVE');
      expect(result.currentPressure).toBe('NONE');
    });

    it('should handle minimal input with only natal', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'MODERATE'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.finalDirection).toBe('SUPPORT');
      expect(result.finalStrength).toBe('MODERATE');
      expect(result.confidence).toBe('LOW');
    });

    it('should handle challenged natal with no secondary support', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'CHALLENGE',
        natalStrength: 'WEAK'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('CHALLENGED');
      expect(result.finalDirection).toBe('CHALLENGE');
      expect(result.finalStrength).toBe('WEAK');
    });
  });

  describe('P2-08D-02: Confidence policy pinning', () => {
    it('returns MEDIUM confidence for strong natal when producer provenance is not supplied', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT',
        expressionStrength: 'STRONG',
        conflicts: []
      };

      const result = synthesizeCareerFinal(input);

      // Promise strength is not confidence; provenance is unknown.
      expect(result.confidence).toBe('MEDIUM');
    });

    it('returns MEDIUM confidence for VERY_STRONG natal when producer provenance is not supplied', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT',
        expressionStrength: 'STRONG',
        conflicts: []
      };

      const result = synthesizeCareerFinal(input);

      expect(result.confidence).toBe('MEDIUM');
    });

    it('should return MEDIUM confidence for strong natal with moderate conflicts', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT',
        expressionStrength: 'STRONG',
        conflicts: [
          {
            source: 'D10',
            direction: 'CHALLENGE',
            severity: 'MODERATE',
            evidenceIds: ['ev-1'],
            statement: 'D10 conflict'
          }
        ]
      };

      const result = synthesizeCareerFinal(input);

      expect(result.confidence).toBe('MEDIUM');
    });

    it('should return MEDIUM confidence for strong natal with high conflicts', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaEffect: 'ACTIVATES',
        dashaDirection: 'SUPPORT',
        d10Direction: 'SUPPORT',
        expressionStrength: 'STRONG',
        conflicts: [
          {
            source: 'D10',
            direction: 'CHALLENGE',
            severity: 'HIGH',
            evidenceIds: ['ev-1'],
            statement: 'D10 conflict'
          }
        ]
      };

      const result = synthesizeCareerFinal(input);

      expect(result.confidence).toBe('LOW');
    });
  });

  describe('P2-08D-02: Missing-data handling pinning', () => {
    it('should return INSUFFICIENT_DATA when natal is UNAVAILABLE', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'UNAVAILABLE',
        natalStrength: 'UNDETERMINED',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    });

    it('should return INSUFFICIENT_DATA when natal is UNDETERMINED', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'UNDETERMINED',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        transitDirection: 'SUPPORT'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    });

    it('should treat missing Dasha as UNAVAILABLE, not CHALLENGE', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        // No dashaHierarchy provided
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.dashaDirection).toBe('UNAVAILABLE');
    });

    it('should treat missing D10 as UNAVAILABLE, not CHALLENGE', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        // No d10Direction provided
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        }
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.d10Direction).toBe('UNAVAILABLE');
    });

    it('should treat missing transit as UNAVAILABLE, not CHALLENGE', () => {
      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        // No transitDirection provided
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Saturn AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'WEAK', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.transitDirection).toBe('UNAVAILABLE');
    });
  });

  describe('Golden scenarios for C11 fixes', () => {
    it('should preserve C8 CONDITIONAL as CONDITIONAL, not CHALLENGE', () => {
      const hierarchy: CareerDashaActivationHierarchy = {
        md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates career', '2024-01-01', '2024-12-31'),
        ad: makeActivation('AD', Planet.SATURN, 'MODIFIER', 'PARTIALLY_ACTIVATES', 'MIXED', 'MODERATE', 'Saturn AD partially activates', '2024-01-01', '2024-12-31'),
        pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha activates career'
      };

      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        expressionStrength: 'WEAK', // Maps to CONDITIONAL
        dashaHierarchy: hierarchy,
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG'
      };

      const result = synthesizeCareerFinal(input);

      // Expression status should be CONDITIONAL, not CHALLENGE
      expect(result.expressionStatus).toBe('CONDITIONAL');
      // Final status should reflect conditionality
      expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
      // Final direction should preserve CONDITIONAL
      expect(result.finalDirection).toBe('CONDITIONAL');
      // Should NOT be artificially downgraded to CHALLENGE
      expect(result.finalDirection).not.toBe('CHALLENGE');
    });

    it('should respect dashaHierarchy over convenience fields', () => {
      const hierarchy: CareerDashaActivationHierarchy = {
        md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges career', '2024-01-01', '2024-12-31'),
        ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
        pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
        overallEffect: 'CHALLENGES',
        overallDirection: 'CHALLENGE',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha challenges career'
      };

      const input: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'STRONG',
        dashaHierarchy: hierarchy
        // Note: No convenience fields provided - hierarchy is authoritative
      };

      const result = synthesizeCareerFinal(input);

      // Should use hierarchy's overall values
      expect(result.dashaEffect).toBe('CHALLENGES');
      expect(result.dashaDirection).toBe('CHALLENGE');
      // Timing status should reflect dasha challenge
      expect(result.timingStatus).toBe('CHALLENGED');
    });

    it('should prefer consistent high-quality layers over contradictory many layers', () => {
      // Scenario 1: Two consistent high-quality supporting layers
      const consistentInput: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.JUPITER, 'PRIMARY_DRIVER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter MD activates', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.VENUS, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Venus AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Mercury PD activates', '2024-01-01', '2024-12-31'),
          overallEffect: 'ACTIVATES',
          overallDirection: 'SUPPORT',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha activates'
        },
        d10Direction: 'SUPPORT',
        d10Strength: 'STRONG',
        expressionStrength: 'STRONG',
        conflicts: [] // No conflicts
      };

      const consistentResult = synthesizeCareerFinal(consistentInput);

      // Scenario 2: Four mutually contradictory layers
      const contradictoryInput: CareerFinalSynthesisInput = {
        natalDirection: 'SUPPORT',
        natalStrength: 'VERY_STRONG',
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'STRONG', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'CHALLENGES', 'CHALLENGE', 'WEAK', 'Mercury PD challenges', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        },
        d10Direction: 'CHALLENGE',
        d10Strength: 'STRONG',
        expressionStrength: 'WEAK',
        conflicts: [
          {
            source: 'DASHA',
            direction: 'CHALLENGE',
            severity: 'HIGH',
            evidenceIds: ['ev-1'],
            statement: 'Dasha contradicts natal'
          },
          {
            source: 'D10',
            direction: 'CHALLENGE',
            severity: 'HIGH',
            evidenceIds: ['ev-2'],
            statement: 'D10 contradicts natal'
          }
        ]
      };

      const contradictoryResult = synthesizeCareerFinal(contradictoryInput);

      // Consistent case should have equal or higher confidence
      expect(consistentResult.confidence).toBe('MEDIUM');
      expect(contradictoryResult.confidence).toBe('LOW');
      // Consistent case should be SUPPORTED
      expect(consistentResult.finalStatus).toBe('SUPPORTED');
      // Contradictory case should be downgraded
      expect(contradictoryResult.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
    });

    it('should produce semantically distinct results for D10-only vs Dasha-only challenges', () => {
      const baseInput = {
        natalDirection: 'SUPPORT' as CareerStructuralDirection,
        natalStrength: 'STRONG' as CareerStructuralStrength
      };

      // D10-only challenge (execution qualification)
      const d10ChallengeInput: CareerFinalSynthesisInput = {
        ...baseInput,
        d10Direction: 'CHALLENGE',
        d10Strength: 'STRONG'
      };

      const d10ChallengeResult = synthesizeCareerFinal(d10ChallengeInput);

      // Dasha-only challenge (timing qualification)
      const dashaChallengeInput: CareerFinalSynthesisInput = {
        ...baseInput,
        dashaHierarchy: {
          md: makeActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'STRONG', 'Saturn MD challenges', '2024-01-01', '2024-12-31'),
          ad: makeActivation('AD', Planet.JUPITER, 'MODIFIER', 'ACTIVATES', 'SUPPORT', 'MODERATE', 'Jupiter AD activates', '2024-01-01', '2024-12-31'),
          pd: makeActivation('PD', Planet.MERCURY, 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'WEAK', 'Mercury PD does not activate', '2024-01-01', '2024-12-31'),
          overallEffect: 'CHALLENGES',
          overallDirection: 'CHALLENGE',
          overallStrength: 'STRONG',
          dominantLevel: 'MD',
          resolutionStatus: 'RESOLVED',
          statement: 'Dasha challenges'
        }
      };

      const dashaChallengeResult = synthesizeCareerFinal(dashaChallengeInput);

      // Both should be SUPPORTED (C11-INV-04: strong natal not erased by single challenge)
      expect(d10ChallengeResult.finalStatus).toBe('SUPPORTED');
      expect(dashaChallengeResult.finalStatus).toBe('SUPPORTED');

      // But they should have different semantic effects:
      // D10 challenge affects currentPressure
      expect(d10ChallengeResult.currentPressure).toBe('LOW');
      // Dasha challenge affects timingStatus
      expect(dashaChallengeResult.timingStatus).toBe('CHALLENGED');
      expect(dashaChallengeResult.currentPressure).toBe('LOW');

      // D10 challenge should not affect timingStatus
      expect(d10ChallengeResult.timingStatus).toBe('UNKNOWN');
      // Dasha challenge should not affect d10Direction
      expect(d10ChallengeResult.d10Direction).toBe('CHALLENGE');
      expect(dashaChallengeResult.d10Direction).toBe('UNAVAILABLE');
    });
  });
});


describe('A07 — C11 confidence coverage and provenance policy', () => {
  const completeInput: CareerFinalSynthesisInput = {
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG',
    dashaEffect: 'ACTIVATES',
    dashaDirection: 'SUPPORT',
    d10Direction: 'SUPPORT',
    d10Strength: 'STRONG',
    expressionDirection: 'SUPPORTED',
    expressionStrength: 'STRONG',
    transitDirection: 'SUPPORT',
    availableEvidenceIdentities: ['natal-semantic-1'],
    evidenceIds: ['natal-semantic-1'],
    sourceIds: ['natal-occurrence-1'],
    ruleIds: ['RULE-NATAL-1']
  };

  it('returns HIGH confidence for complete required and supporting coverage with complete provenance', () => {
    const result = synthesizeCareerFinal(completeInput);
    expect(result.confidence).toBe('HIGH');
    expect(result.confidenceCoverage.status).toBe('COMPLETE');
    expect(result.confidenceCoverage.provenance).toBe('COMPLETE');
    expect(result.confidenceReasons).toHaveLength(0);
  });

  it('keeps strong natal promise independent when evidence quality is LOW', () => {
    const result = synthesizeCareerFinal({ ...completeInput, evidenceQuality: 'LOW' });
    expect(result.finalStrength).toBe('STRONG');
    expect(result.confidence).toBe('LOW');
    expect(result.confidenceCoverage.quality).toBe('LOW');
    expect(result.confidenceReasons.some(reason => reason.code === 'EVIDENCE_QUALITY_LOW')).toBe(true);
  });

  it('can express a weak natal promise with HIGH confidence when evidence is complete and reliable', () => {
    const result = synthesizeCareerFinal({
      ...completeInput,
      natalDirection: 'CHALLENGE',
      natalStrength: 'WEAK',
      dashaDirection: 'CHALLENGE',
      d10Direction: 'CHALLENGE',
      expressionDirection: 'NEUTRAL',
      transitDirection: 'CHALLENGE',
      evidenceQuality: 'HIGH'
    });
    expect(result.finalStrength).toBe('WEAK');
    expect(result.confidence).toBe('HIGH');
    expect(result.confidenceCoverage.quality).toBe('HIGH');
  });

  it('caps confidence at LOW when required natal evidence is unavailable', () => {
    const result = synthesizeCareerFinal({
      ...completeInput,
      natalStrength: 'UNDETERMINED'
    });
    expect(result.confidence).toBe('LOW');
    expect(result.confidenceCoverage.status).toBe('INSUFFICIENT');
    expect(result.confidenceCoverage.missingRequiredLayers).toContain('NATAL');
    expect(result.confidenceReasons.some(reason => reason.code === 'REQUIRED_LAYER_UNAVAILABLE' && reason.layer === 'NATAL' && reason.capApplied === 'LOW')).toBe(true);
  });

  it('caps confidence when Dasha is missing while preserving strong natal promise', () => {
    const result = synthesizeCareerFinal({ ...completeInput, dashaEffect: undefined, dashaDirection: undefined });
    expect(result.finalStrength).toBe('STRONG');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.confidence).toBe('MEDIUM');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('DASHA');
    expect(result.confidenceReasons.some(reason => reason.code === 'SUPPORTING_LAYER_UNAVAILABLE' && reason.layer === 'DASHA' && reason.capApplied === 'MEDIUM')).toBe(true);
  });

  it('caps confidence when D10 is missing while preserving strong natal promise', () => {
    const result = synthesizeCareerFinal({ ...completeInput, d10Direction: 'UNAVAILABLE', d10Strength: undefined });
    expect(result.finalStrength).toBe('STRONG');
    expect(result.confidence).toBe('MEDIUM');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('D10');
  });

  it('reports missing expression as supporting coverage, not as a challenge', () => {
    const result = synthesizeCareerFinal({ ...completeInput, expressionDirection: 'UNAVAILABLE', expressionStrength: undefined });
    expect(result.expressionStatus).toBe('UNAVAILABLE');
    expect(result.finalStrength).toBe('STRONG');
    expect(result.confidence).toBe('MEDIUM');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('EXPRESSION');
  });

  it('does not reduce confidence solely because optional transit evidence is absent', () => {
    const result = synthesizeCareerFinal({ ...completeInput, transitDirection: 'UNAVAILABLE' });
    expect(result.confidence).toBe('HIGH');
    expect(result.confidenceCoverage.missingOptionalLayers).toContain('TRANSIT');
    expect(result.confidenceReasons.some(reason => reason.code === 'OPTIONAL_LAYER_UNAVAILABLE' && reason.capApplied === null)).toBe(true);
  });

  it('applies explicit conflict caps and exposes the reason', () => {
    const result = synthesizeCareerFinal({
      ...completeInput,
      conflicts: [{
        source: 'D10',
        direction: 'CHALLENGE',
        severity: 'HIGH',
        evidenceIds: ['d10-conflict-1'],
        statement: 'Conflicting D10 evidence'
      }]
    });
    expect(result.confidence).toBe('LOW');
    expect(result.confidenceReasons.some(reason => reason.code === 'CONFLICT_HIGH_SEVERITY' && reason.capApplied === 'LOW')).toBe(true);
  });

  it('reports partial producer provenance and applies the documented MEDIUM cap', () => {
    const result = synthesizeCareerFinal({ ...completeInput, sourceIds: [], ruleIds: [] });
    expect(result.confidence).toBe('MEDIUM');
    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
    expect(result.confidenceReasons.some(reason => reason.code === 'PROVENANCE_PARTIAL')).toBe(true);
  });

  it('does not treat whitespace-only trace identifiers as supplied provenance', () => {
    const result = synthesizeCareerFinal({
      ...completeInput,
      evidenceIds: ['  '],
      sourceIds: [''],
      ruleIds: ['  ']
    });
    expect(result.confidenceCoverage.provenance).toBe('NOT_PROVIDED');
    expect(result.confidenceReasons.some(reason => reason.code === 'PROVENANCE_NOT_PROVIDED')).toBe(true);
  });

  it('is deterministic for identical inputs', () => {
    const first = synthesizeCareerFinal(completeInput);
    const second = synthesizeCareerFinal(completeInput);
    expect(second.confidence).toBe(first.confidence);
    expect(second.confidenceCoverage).toEqual(first.confidenceCoverage);
    expect(second.confidenceReasons).toEqual(first.confidenceReasons);
  });
});

describe('P3-07 C11 citation integrity', () => {
  const input = {
    natalDirection: 'SUPPORT', natalStrength: 'STRONG',
    sourceIds: ['occurrence'], ruleIds: ['rule'],
    availableEvidenceIdentities: ['semantic']
  } as const;

  it('reports malformed, repeated and unresolved citations without counting occurrences', () => {
    const evidenceIds = ['semantic', ' semantic ', 'occurrence', ' ', '__UNRESOLVED_IDENTITY__'];
    const result = synthesizeCareerFinal({ ...input, evidenceIds });
    // ' semantic ' violates the canonical reference format (whitespace) and is
    // preserved verbatim in malformedIds rather than trimmed into a duplicate
    // of 'semantic'.
    expect(result.evidenceIntegrity).toEqual({
      referencedIdentities: ['occurrence', 'semantic'],
      resolvedIdentities: ['semantic'], unresolvedIds: ['occurrence'],
      duplicateIds: [], malformedIds: [' ', ' semantic ', '__UNRESOLVED_IDENTITY__'],
      referenceState: 'INCOMPLETE_REFERENCES', complete: false
    });
    expect(Object.isFrozen(result.evidenceIntegrity?.unresolvedIds)).toBe(true);
    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
    expect(synthesizeCareerFinal({ ...input, evidenceIds: evidenceIds.reverse() }).evidenceIntegrity)
      .toEqual(result.evidenceIntegrity);
  });

  it('distinguishes NO_EVIDENCE_REFERENCED from INCOMPLETE_REFERENCES', () => {
    const none = synthesizeCareerFinal({ ...input, evidenceIds: [] });
    expect(none.evidenceIntegrity?.referenceState).toBe('NO_EVIDENCE_REFERENCED');
    expect(none.evidenceIntegrity?.complete).toBe(false);

    const resolved = synthesizeCareerFinal({ ...input, evidenceIds: ['semantic'] });
    expect(resolved.evidenceIntegrity?.referenceState).toBe('RESOLVED');
    expect(resolved.evidenceIntegrity?.complete).toBe(true);
  });

  it('cannot claim complete provenance from populated arrays without resolution', () => {
    const result = synthesizeCareerFinal({ ...input, availableEvidenceIdentities: [], evidenceIds: ['semantic'] });
    expect(result.evidenceIntegrity?.complete).toBe(false);
    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
  });
});

describe('P3-08 consistency with canonical inputs', () => {
  const natal: CareerFinalSynthesisInput = {
    natalDirection: 'SUPPORT', natalStrength: 'STRONG',
    expressionDirection: 'SUPPORTED', expressionStrength: 'STRONG',
    d10Direction: 'SUPPORT', d10Strength: 'STRONG',
    availableEvidenceIdentities: ['natal'], evidenceIds: ['natal'],
    sourceIds: ['occurrence'], ruleIds: ['rule']
  };

  it('retains strong natal support under a D10 challenge', () => {
    const result = synthesizeCareerFinal({ ...natal, d10Direction: 'CHALLENGE', d10Effect: 'WEAKENS' });
    expect(result).toMatchObject({
      natalDirection: 'SUPPORT', natalStrength: 'STRONG', d10Direction: 'CHALLENGE', finalStatus: 'SUPPORTED'
    });
  });

  it('does not promote a challenged natal promise on D10 support', () => {
    const result = synthesizeCareerFinal({ ...natal, natalDirection: 'CHALLENGE', natalStrength: 'WEAK' });
    expect(result).toMatchObject({
      natalDirection: 'CHALLENGE', natalStrength: 'WEAK', d10Direction: 'SUPPORT', finalStatus: 'CHALLENGED'
    });
  });

  it('reports missing Dasha as unavailable without a negative verdict', () => {
    const result = synthesizeCareerFinal(natal);
    expect(result.dashaDirection).toBe('UNAVAILABLE');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('DASHA');
    expect(result.finalStatus).toBe('SUPPORTED');
  });

  it('keeps contradictory evidence visible and applies the existing confidence cap', () => {
    const result = synthesizeCareerFinal({
      ...natal, dashaDirection: 'SUPPORT', dashaEffect: 'ACTIVATES',
      availableEvidenceIdentities: ['natal', 'challenge'], evidenceIds: ['natal', 'challenge'],
      d10Direction: 'CHALLENGE', conflicts: [{
        source: 'D10', direction: 'CHALLENGE', severity: 'HIGH',
        evidenceIds: ['challenge'], statement: 'D10 challenges natal support.'
      }]
    });
    expect(result.conflicts[0].evidenceIds).toEqual(['challenge']);
    expect(result.confidence).toBe('LOW');
    expect(result.natalDirection).toBe('SUPPORT');
  });

  it('distinguishes a resolved identity from complete producer provenance', () => {
    const result = synthesizeCareerFinal({ ...natal, ruleIds: [] });
    expect(result.evidenceIntegrity?.complete).toBe(true);
    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
    expect(result.confidenceReasons.map(reason => reason.code)).toContain('PROVENANCE_PARTIAL');
    expect(result.finalStrength).toBe('STRONG');
  });
});
