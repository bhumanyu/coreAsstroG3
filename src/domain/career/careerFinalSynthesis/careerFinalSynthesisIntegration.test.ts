import { describe, expect, it } from 'vitest';
import { assessCareerEvidenceScopes } from './careerEvidenceCoverage';
import { mapCanonicalCareerEvidence } from '../canonicalCareerEvidenceMapper';

import {
  buildCareerFinalAnalysis,
  deriveCareerProducerEvidenceQuality,
  type CareerProducerEvidenceProvenance
} from './careerFinalSynthesisIntegration';

import type {
  CareerFinalSynthesisIntegrationInput
} from './careerFinalSynthesisCanonicalTypes';

import {
  Planet
} from '../../../types';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import type {
  CareerExpressionAnalysis,
  CareerExpression
} from '../careerExpression';

import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaActivationHierarchy
} from '../careerDasha';

import type {
  CareerD10CanonicalAnalysis
} from '../careerD10';

import type {
  CareerTimingSynthesis
} from '../../timing/careerWealthTiming';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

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

import {
  buildCareerDashaAnalysis
} from '../careerDasha/careerDashaIntegration';
import { assessCareerDashaPeriod } from '../careerDasha/careerDashaPeriodAssessment';

import {
  buildCareerD10Analysis
} from '../careerD10/careerD10Integration';

// Test helpers

function makeFullyAssessedPeriod(level: 'MD' | 'AD' | 'PD') {
  const assessment = assessCareerDashaPeriod({ level });
  return Object.freeze({
    ...assessment,
    completeness: 'FULL' as const,
    linkageFamilyCoverage: Object.freeze([
      { family: 'C5_LORDSHIP' as const, status: 'ASSESSED' as const },
      { family: 'C5_OCCUPANCY' as const, status: 'ASSESSED' as const },
      { family: 'C5_QUALIFIED_ASPECT' as const, status: 'ASSESSED' as const },
      { family: 'C5_YOGA' as const, status: 'ASSESSED' as const },
      { family: 'C5_NATURAL_KARAKA' as const, status: 'ASSESSED' as const }
    ]),
    sourceCoverage: Object.freeze({
      relevance: 'FULL' as const,
      condition: 'FULL' as const,
      expression: 'FULL' as const,
      linkage: 'FULL' as const
    })
  });
}

function makeMinimalNatal(
  direction: CareerStructuralDirection = 'SUPPORT',
  strength: CareerStructuralStrength = 'STRONG',
  evidenceItems: readonly WeightedReasoningEvidence[] = Object.freeze([])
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
    }),
    relevance: Object.freeze([]),
    condition: Object.freeze([]),
    lordRelationships: Object.freeze([]),
    direction,
    strength,
    evidence: evidenceItems,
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
    expressions: expressions.map(row => row.evidence.length === 0 && row.direction !== 'UNAVAILABLE' && row.strength !== 'UNAVAILABLE'
      ? { ...row, evidence: row.supportingEvidenceIds.map(id => ({
        id, mode: row.mode, role: 'STRUCTURAL' as const, statement: 'Explicit synthetic expression source.', weight: 1, planets: [], houses: []
      })) }
      : row),
    statement: 'Expression analysis.'
  });
}

function makeMinimalDasha(
  overallDirection: 'SUPPORT' | 'CHALLENGE' | 'UNAVAILABLE' = 'SUPPORT',
  hierarchy?: CareerDashaActivationHierarchy,
  evidenceItems: readonly any[] = Object.freeze([])
): CareerDashaCanonicalAnalysis {
  return Object.freeze({
    semanticStatus: 'SUPPORTIVE',
    overallEffect: 'ACTIVATES',
    overallDirection,
    overallStrength: 'STRONG',
    dominantLevel: 'MD',
    resolutionStatus: 'RESOLVED',
    md: Object.freeze({
      level: 'MD',
      assessment: makeFullyAssessedPeriod('MD'),
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER',
      semanticStatus: 'SUPPORTIVE',
      effect: 'ACTIVATES',
      direction: overallDirection,
      strength: 'STRONG',
      start: '2020-01-01',
      end: '2025-01-01',
      statement: 'MD period.'
    }),
    ad: Object.freeze({
      level: 'AD',
      assessment: makeFullyAssessedPeriod('AD'),
      planet: Planet.JUPITER,
      role: 'MODIFIER',
      semanticStatus: 'SUPPORTIVE',
      effect: 'ACTIVATES',
      direction: overallDirection,
      strength: 'STRONG',
      start: '2020-01-01',
      end: '2022-01-01',
      statement: 'AD period.'
    }),
    pd: Object.freeze({
      level: 'PD',
      assessment: makeFullyAssessedPeriod('PD'),
      planet: Planet.MERCURY,
      role: 'REFINEMENT',
      semanticStatus: 'SUPPORTIVE',
      effect: 'ACTIVATES',
      direction: overallDirection,
      strength: 'STRONG',
      start: '2020-01-01',
      end: '2021-01-01',
      statement: 'PD period.'
    }),
    evidence: evidenceItems,
    rootEvidenceIds: Object.freeze([]),
    statement: 'Dasha analysis.',
    hierarchy
  });
}

function makeMinimalD10(
  d10Direction: 'SUPPORT' | 'CHALLENGE' | 'UNAVAILABLE' = 'SUPPORT',
  d10Strength: 'STRONG' | 'MODERATE' | 'WEAK' | 'VERY_STRONG' | 'VERY_WEAK' | 'UNDETERMINED' = 'STRONG',
  evidenceItems: readonly any[] = Object.freeze([])
): CareerD10CanonicalAnalysis {
  return Object.freeze({
    availability: 'AVAILABLE',
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG',
    d10Effect: 'REINFORCES',
    d10Direction,
    d10Strength,
    qualifiedDirection: d10Direction,
    qualifiedStrength: d10Strength,
    natalPromisePreserved: true,
    relationship: 'REINFORCES',
    evidence: evidenceItems,
    conflicts: Object.freeze([]),
    expressionQualifications: Object.freeze([]),
    rootEvidenceIds: Object.freeze([]),
    statement: 'D10 analysis.'
  });
}

function makeMinimalTiming(
  transitEffect: 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA' = 'SUPPORTS'
): CareerTimingSynthesis {
  return Object.freeze({
    natalPromise: 'STRONG',
    dashaEffect: 'SUPPORTS',
    transitEffect,
    overallEffect: 'ACTIVATES',
    confidence: 0.85,
    factors: Object.freeze([]),
    summary: 'Timing synthesis.'
  });
}

function makeInput(overrides: Partial<CareerFinalSynthesisIntegrationInput> = {}): CareerFinalSynthesisIntegrationInput {
  return Object.freeze({
    natal: makeMinimalNatal(),
    expression: makeMinimalExpression(),
    dasha: makeMinimalDasha(),
    d10: makeMinimalD10(),
    timing: makeMinimalTiming(),
    ...overrides
  });
}

describe('C11 Final Career Synthesis Integration', () => {
  it('E-02 ignores historical combined timing fields and confidence', () => {
    const timing: CareerTimingSynthesis = {
      natalPromise: 'STRONG', transitEffect: 'SUPPORTS', factors: [], summary: 'Independent transit.'
    };
    const input = makeInput({ timing });
    const baseline = buildCareerFinalAnalysis(input);
    expect(buildCareerFinalAnalysis({
      ...input,
      timing: { ...timing, dashaEffect: 'STRONGLY_CHALLENGES', overallEffect: 'CHALLENGES', confidence: 0 }
    })).toEqual(baseline);
    expect(baseline.dashaHierarchy).toBe(input.dasha.hierarchy);
  });

  describe('Test Group A: Basic chain returns C11 version and domain', () => {
    it('returns reasoningVersion === C11 and domain === CAREER', () => {
      const input = makeInput();
      const result = buildCareerFinalAnalysis(input);

      expect(result.reasoningVersion).toBe('C11');
      expect(result.domain).toBe('CAREER');
    });
  });

  describe('Test Group B: Natal authority - UNAVAILABLE with supportive layers', () => {
    it('natal UNAVAILABLE with supportive Dasha/D10/Expression → finalStatus INSUFFICIENT_DATA', () => {
      const input = makeInput({
        natal: makeMinimalNatal('UNAVAILABLE', 'UNDETERMINED'),
        dasha: makeMinimalDasha('SUPPORT'),
        d10: makeMinimalD10('SUPPORT', 'STRONG')
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(result.natalDirection).toBe('UNAVAILABLE');
    });
  });

  describe('Test Group C: Strong natal support preserved despite secondary challenges', () => {
    it('natal SUPPORT/VERY_STRONG with D10/Dasha/Transit CHALLENGE → natalDirection preserved', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'VERY_STRONG'),
        dasha: makeMinimalDasha('CHALLENGE'),
        d10: makeMinimalD10('CHALLENGE', 'STRONG'),
        timing: makeMinimalTiming('CHALLENGES')
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('VERY_STRONG');
      // Final direction should not be converted to CHALLENGE by secondary layers
      expect(result.finalDirection).not.toBe('CHALLENGE');
    });
  });

  describe('Test Group D: Missing Dasha hierarchy', () => {
    it('missing Dasha hierarchy → finalStatus SUPPORTED, dashaDirection UNAVAILABLE', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        dasha: makeMinimalDasha('UNAVAILABLE')
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.finalStatus).toBe('SUPPORTED');
      expect(result.dashaDirection).toBe('UNAVAILABLE');
    });
  });

  describe('Test Group E: Missing D10', () => {
    it('missing D10 → natal preserved, d10Direction UNAVAILABLE', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED')
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('STRONG');
      expect(result.d10Direction).toBe('UNAVAILABLE');
    });
  });

  describe('Test Group F: Missing timing', () => {
    it('missing timing (undefined) → transitDirection UNAVAILABLE', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        timing: undefined
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.transitDirection).toBe('UNAVAILABLE');
    });
  });

  describe('Test Group G: Dasha hierarchy authority', () => {
    it('hierarchy with MD SUPPORT/AD CHALLENGE/PD CHALLENGE but overallDirection SUPPORT → dashaDirection SUPPORT', () => {
      const hierarchy: CareerDashaActivationHierarchy = Object.freeze({
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT',
        overallStrength: 'STRONG',
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        statement: 'Dasha hierarchy with MD SUPPORT, AD/PD CHALLENGE.',
        md: Object.freeze({
          level: 'MD',
          planet: Planet.SATURN,
          effect: 'ACTIVATES',
          direction: 'SUPPORT',
          strength: 'STRONG',
          role: 'PRIMARY_DRIVER',
          evidence: Object.freeze([]),
          start: '2020-01-01',
          end: '2025-01-01',
          statement: 'MD SUPPORT',
          active: true,
          activatedPromiseEvidenceIds: Object.freeze([]),
          challengedPromiseEvidenceIds: Object.freeze([]),
          expressionEvidenceIds: Object.freeze([])
        }),
        ad: Object.freeze({
          level: 'AD',
          planet: Planet.JUPITER,
          effect: 'CHALLENGES',
          direction: 'CHALLENGE',
          strength: 'STRONG',
          role: 'MODIFIER',
          evidence: Object.freeze([]),
          start: '2020-01-01',
          end: '2022-01-01',
          statement: 'AD CHALLENGE',
          active: true,
          activatedPromiseEvidenceIds: Object.freeze([]),
          challengedPromiseEvidenceIds: Object.freeze([]),
          expressionEvidenceIds: Object.freeze([])
        }),
        pd: Object.freeze({
          level: 'PD',
          planet: Planet.MERCURY,
          effect: 'CHALLENGES',
          direction: 'CHALLENGE',
          strength: 'STRONG',
          role: 'REFINEMENT',
          evidence: Object.freeze([]),
          start: '2020-01-01',
          end: '2021-01-01',
          statement: 'PD CHALLENGE',
          active: true,
          activatedPromiseEvidenceIds: Object.freeze([]),
          challengedPromiseEvidenceIds: Object.freeze([]),
          expressionEvidenceIds: Object.freeze([])
        })
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        dasha: makeMinimalDasha('SUPPORT', hierarchy)
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.dashaDirection).toBe('SUPPORT');
    });
  });

  describe('Test Group H: D10 authority', () => {
    it('explicit d10Direction/Effect consumed exactly', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        d10: makeMinimalD10('CHALLENGE', 'VERY_STRONG')
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.d10Direction).toBe('CHALLENGE');
      expect(result.d10Effect).toBe('REINFORCES');
    });
  });

  describe('Test Group I: Transit timing-only', () => {
    it('same natal/C9/C10 with transit SUPPORT vs CHALLENGE → finalDirection/natalDirection unchanged', () => {
      const baseInput = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        dasha: makeMinimalDasha('SUPPORT'),
        d10: makeMinimalD10('SUPPORT', 'STRONG')
      });

      const resultSupport = buildCareerFinalAnalysis({
        ...baseInput,
        timing: makeMinimalTiming('SUPPORTS')
      });

      const resultChallenge = buildCareerFinalAnalysis({
        ...baseInput,
        timing: makeMinimalTiming('CHALLENGES')
      });

      // Final direction and natal direction should be unchanged
      expect(resultSupport.finalDirection).toBe(resultChallenge.finalDirection);
      expect(resultSupport.natalDirection).toBe(resultChallenge.natalDirection);
      expect(resultSupport.natalStrength).toBe(resultChallenge.natalStrength);

      // Transit direction should differ
      expect(resultSupport.transitDirection).toBe('SUPPORT');
      expect(resultChallenge.transitDirection).toBe('CHALLENGE');
    });
  });

  describe('Test Group J: Expression preservation', () => {
    it('two C8 expressions both present in result', () => {
      const expr1: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-1']),
        statement: 'Leadership.',
        conditional: false
      });

      const expr2: CareerExpression = Object.freeze({
        mode: 'ENTREPRENEURSHIP',
        direction: 'CONDITIONAL',
        strength: 'MODERATE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-2']),
        statement: 'Entrepreneurship.',
        conditional: true
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([expr1, expr2])
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.expressions).toHaveLength(2);
      // Expressions are sorted by mode for determinism
      const modes = result.expressions.map(e => e.mode);
      expect(modes).toContain('LEADERSHIP');
      expect(modes).toContain('ENTREPRENEURSHIP');
    });

    it('UNAVAILABLE expression has empty evidenceIds in C11 (matches canonical mapper exclusion)', () => {
      const exprUnavailable: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'UNAVAILABLE',
        strength: 'UNAVAILABLE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-unavailable-1', 'evidence-unavailable-2']),
        statement: 'Leadership unavailable.',
        conditional: false
      });

      const exprAvailable: CareerExpression = Object.freeze({
        mode: 'ENTREPRENEURSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-available-1']),
        statement: 'Entrepreneurship.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([exprUnavailable, exprAvailable])
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.expressions).toHaveLength(2);

      // Find the UNAVAILABLE expression
      const unavailableExpr = result.expressions.find(e => e.mode === 'LEADERSHIP');
      expect(unavailableExpr).toBeDefined();
      expect(unavailableExpr?.direction).toBe('UNAVAILABLE');
      expect(unavailableExpr?.strength).toBe('UNDETERMINED');
      // UNAVAILABLE expression should have empty evidenceIds (not the supportingEvidenceIds from C8)
      expect(unavailableExpr?.evidenceIds).toEqual([]);

      // Find the available expression
      const availableExpr = result.expressions.find(e => e.mode === 'ENTREPRENEURSHIP');
      expect(availableExpr).toBeDefined();
      expect(availableExpr?.direction).toBe('SUPPORT');
      expect(availableExpr?.strength).toBe('STRONG');
      // Available expression should have its evidenceIds
      expect(availableExpr?.evidenceIds).toEqual(['evidence-available-1']);

      // Overall C11 evidenceIds should only include the available expression's evidence
      expect(result.evidenceIds).toContain('evidence-available-1');
      expect(result.evidenceIds).not.toContain('evidence-unavailable-1');
      expect(result.evidenceIds).not.toContain('evidence-unavailable-2');
    });

    it('expression with UNAVAILABLE strength has empty evidenceIds in C11 (matches canonical mapper exclusion)', () => {
      const exprUnavailableStrength: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'UNAVAILABLE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-unavailable-strength']),
        statement: 'Leadership with unavailable strength.',
        conditional: false
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG'),
        expression: makeMinimalExpression([exprUnavailableStrength])
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.expressions).toHaveLength(1);

      const expr = result.expressions[0];
      expect(expr.mode).toBe('LEADERSHIP');
      expect(expr.direction).toBe('SUPPORT');
      expect(expr.strength).toBe('UNDETERMINED');
      // Expression with UNAVAILABLE strength should have empty evidenceIds
      expect(expr.evidenceIds).toEqual([]);

      // Overall C11 evidenceIds should not include the unavailable-strength expression's evidence
      expect(result.evidenceIds).not.toContain('evidence-unavailable-strength');
    });
  });

  describe('Test Group K: Evidence identity', () => {
    it('evidenceIds, sourceIds, and ruleIds are distinct arrays with separate semantic contracts', () => {
      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG')
      });

      const result = buildCareerFinalAnalysis(input);

      // evidenceIds, sourceIds, and ruleIds should be distinct arrays
      expect(result.evidenceIds).toBeDefined();
      expect(result.sourceIds).toBeDefined();
      expect(result.ruleIds).toBeDefined();

      // They are conceptually separate arrays representing different identity contracts
      expect(Array.isArray(result.evidenceIds)).toBe(true);
      expect(Array.isArray(result.sourceIds)).toBe(true);
      expect(Array.isArray(result.ruleIds)).toBe(true);

      // Verify they are separate array instances (not the same reference)
      expect(result.evidenceIds).not.toBe(result.sourceIds);
      expect(result.evidenceIds).not.toBe(result.ruleIds);
      expect(result.sourceIds).not.toBe(result.ruleIds);

      // Document the semantic relationship:
      // - evidenceIds: semantic identity IDs (one per evidence item)
      // - sourceIds: occurrence-level source IDs (multiple per evidence item, representing provenance)
      // These are distinct contracts - sourceIds trace back to original input evidence items,
      // while evidenceIds represent the deduplicated semantic facts.
      // The arrays may have overlapping content if an evidenceId equals a sourceId,
      // but they serve different purposes in the trace envelope.
    });
  });

  describe('Test Group L: Input-order independence', () => {
    it('reverse natal/expression/dasha/d10 evidence arrays → identical output', () => {
      // Create two distinct expressions
      const expr1: CareerExpression = Object.freeze({
        mode: 'LEADERSHIP',
        direction: 'SUPPORTED',
        strength: 'STRONG',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-1', 'evidence-2']),
        statement: 'Leadership.',
        conditional: false
      });

      const expr2: CareerExpression = Object.freeze({
        mode: 'ENTREPRENEURSHIP',
        direction: 'CONDITIONAL',
        strength: 'MODERATE',
        evidence: Object.freeze([]),
        supportingEvidenceIds: Object.freeze(['evidence-3', 'evidence-4']),
        statement: 'Entrepreneurship.',
        conditional: true
      });

      // Create two distinct natal evidence items
      const natalEvidence1: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'natal-evidence-1',
        evidenceId: 'natal-evidence-1',
        ruleId: 'rule-1',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 5,
        statement: 'Natal evidence 1.',
        relatedEvidenceIds: Object.freeze([]),
        sourceIds: Object.freeze(['source-1'])
      });

      const natalEvidence2: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'natal-evidence-2',
        evidenceId: 'natal-evidence-2',
        ruleId: 'rule-2',
        layer: 'SECONDARY_SUPPORT',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 3,
        statement: 'Natal evidence 2.',
        relatedEvidenceIds: Object.freeze([]),
        sourceIds: Object.freeze(['source-2'])
      });

      // Create two distinct Dasha evidence items
      const dashaEvidence1 = Object.freeze({
        identityKey: 'dasha-evidence-1',
        id: 'dasha-evidence-1',
        level: 'MD' as const,
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER' as const,
        effect: 'ACTIVATES' as const,
        direction: 'SUPPORT' as const,
        strength: 'STRONG' as const,
        statement: 'Dasha evidence 1.',
        sourceIds: Object.freeze(['dasha-source-1']),
        provenance: Object.freeze({
          source: 'C9_DASHA' as const,
          activationLevel: 'MD' as const,
          natalRootIds: Object.freeze([])
        })
      });

      const dashaEvidence2 = Object.freeze({
        identityKey: 'dasha-evidence-2',
        id: 'dasha-evidence-2',
        level: 'AD' as const,
        planet: Planet.JUPITER,
        role: 'MODIFIER' as const,
        effect: 'ACTIVATES' as const,
        direction: 'SUPPORT' as const,
        strength: 'STRONG' as const,
        statement: 'Dasha evidence 2.',
        sourceIds: Object.freeze(['dasha-source-2']),
        provenance: Object.freeze({
          source: 'C9_DASHA' as const,
          activationLevel: 'AD' as const,
          natalRootIds: Object.freeze([])
        })
      });

      // Create two distinct D10 evidence items
      const d10Evidence1 = Object.freeze({
        identityKey: 'd10-evidence-1',
        id: 'd10-evidence-1',
        role: 'PRIMARY' as const,
        direction: 'SUPPORT' as const,
        d10Effect: 'REINFORCES' as const,
        d10Strength: 'STRONG' as const,
        weight: 5,
        statement: 'D10 evidence 1.',
        sourceIds: Object.freeze(['d10-source-1']),
        provenance: Object.freeze({
          source: 'C10_D10' as const,
          ruleIds: Object.freeze(['rule-1']),
          sourceIds: Object.freeze(['d10-source-1']),
          natalRootIds: Object.freeze([])
        })
      });

      const d10Evidence2 = Object.freeze({
        identityKey: 'd10-evidence-2',
        id: 'd10-evidence-2',
        role: 'SUPPORTING' as const,
        direction: 'SUPPORT' as const,
        d10Effect: 'REINFORCES' as const,
        d10Strength: 'MODERATE' as const,
        weight: 3,
        statement: 'D10 evidence 2.',
        sourceIds: Object.freeze(['d10-source-2']),
        provenance: Object.freeze({
          source: 'C10_D10' as const,
          ruleIds: Object.freeze(['rule-2']),
          sourceIds: Object.freeze(['d10-source-2']),
          natalRootIds: Object.freeze([])
        })
      });

      // Input 1: expressions in forward order, evidence arrays in forward order
      const input1 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence1, natalEvidence2])),
        expression: makeMinimalExpression([expr1, expr2]),
        dasha: makeMinimalDasha('SUPPORT', undefined, Object.freeze([dashaEvidence1, dashaEvidence2])),
        d10: makeMinimalD10('SUPPORT', 'STRONG', Object.freeze([d10Evidence1, d10Evidence2]))
      });

      // Input 2: expressions in reversed order, evidence arrays in reversed order
      const input2 = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence2, natalEvidence1])),
        expression: makeMinimalExpression([expr2, expr1]),
        dasha: makeMinimalDasha('SUPPORT', undefined, Object.freeze([dashaEvidence2, dashaEvidence1])),
        d10: makeMinimalD10('SUPPORT', 'STRONG', Object.freeze([d10Evidence2, d10Evidence1]))
      });

      const result1 = buildCareerFinalAnalysis(input1);
      const result2 = buildCareerFinalAnalysis(input2);

      // Assert byte-identical output - the adapter should sort arrays deterministically
      expect(JSON.stringify(result1)).toBe(JSON.stringify(result2));
    });
  });

  describe('Test Group M: Immutability', () => {
    it('deep-freeze assertions on result and nested arrays', () => {
      const input = makeInput();
      const result = buildCareerFinalAnalysis(input);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.expressions)).toBe(true);
      expect(Object.isFrozen(result.conflicts)).toBe(true);
      expect(Object.isFrozen(result.evidenceIds)).toBe(true);
      expect(Object.isFrozen(result.sourceIds)).toBe(true);
      expect(Object.isFrozen(result.ruleIds)).toBe(true);
      expect(Object.isFrozen(result.evidenceTrace)).toBe(true);
    });
  });

  describe('Test Group N: No downstream leakage', () => {
    it('result has no horoscope/d10Planets/transit-calc fields', () => {
      const input = makeInput();
      const result = buildCareerFinalAnalysis(input);

      expect(result).not.toHaveProperty('horoscope');
      expect(result).not.toHaveProperty('d10Planets');
      expect(result).not.toHaveProperty('transitCalc');
    });
  });

  describe('P2-08D-03: Extended conflict coverage', () => {
    it('natal CHALLENGE vs D10 SUPPORT generates diagnostic conflict', () => {
      const d10Evidence1 = Object.freeze({
        identityKey: 'd10-evidence-1',
        id: 'd10-evidence-1',
        role: 'PRIMARY' as const,
        direction: 'SUPPORT' as const,
        d10Effect: 'REINFORCES' as const,
        d10Strength: 'STRONG' as const,
        weight: 5,
        statement: 'D10 evidence 1.',
        sourceIds: Object.freeze(['d10-source-1']),
        provenance: Object.freeze({
          source: 'C10_D10' as const,
          ruleIds: Object.freeze(['rule-1']),
          sourceIds: Object.freeze(['d10-source-1']),
          natalRootIds: Object.freeze([])
        })
      });

      const input = makeInput({
        natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
        d10: makeMinimalD10('SUPPORT', 'STRONG', Object.freeze([d10Evidence1]))
      });

      const result = buildCareerFinalAnalysis(input);

      // Should have a D10 conflict with direction SUPPORT
      const d10Conflict = result.conflicts.find(c => c.source === 'D10');
      expect(d10Conflict).toBeDefined();
      expect(d10Conflict?.direction).toBe('SUPPORT');
      expect(d10Conflict?.statement).toContain('supports career execution despite natal challenge');
    });
  });

  describe('Test Group O: Natal evidence identity resolution (FINDING 1 regression)', () => {
    it('natal evidence with identityKey≠evidenceId emits identityKey in C11 evidenceIds', () => {
      // Create natal evidence where identityKey differs from evidenceId
      // This tests the fix for collectNatalEvidenceIds emitting identityKey
      const natalEvidenceWithDistinctIdentity: WeightedReasoningEvidence = Object.freeze({
        identityKey: 'test-identity-key',
        evidenceId: 'evidence-occurrence-id',
        ruleId: 'rule-1',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 5,
        statement: 'Natal evidence with distinct identityKey and evidenceId.',
        relatedEvidenceIds: Object.freeze([]),
        sourceIds: Object.freeze(['source-1'])
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidenceWithDistinctIdentity]))
      });

      const result = buildCareerFinalAnalysis(input);

      // C11 should emit the identityKey, not the evidenceId
      expect(result.evidenceIds).toContain('test-identity-key');
      expect(result.evidenceIds).not.toContain('evidence-occurrence-id');
    });

    it('missing natal identity cannot promote an occurrence ID', () => {
      const natalEvidenceWithEmptyIdentityKey: WeightedReasoningEvidence = Object.freeze({
        identityKey: '',
        evidenceId: 'fallback-evidence-id',
        ruleId: 'rule-2',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 1,
        weight: 5,
        statement: 'Natal evidence with empty identityKey.',
        relatedEvidenceIds: Object.freeze([]),
        sourceIds: Object.freeze(['source-2'])
      });

      const input = makeInput({
        natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidenceWithEmptyIdentityKey]))
      });

      const result = buildCareerFinalAnalysis(input);

      expect(result.evidenceIds).not.toContain('fallback-evidence-id');
      expect(result.evidenceIntegrity?.malformedIds).toContain('');
    });
  });

  it('natal CHALLENGE vs Dasha SUPPORT generates diagnostic conflict', () => {
    const dashaEvidence1 = Object.freeze({
      identityKey: 'dasha-evidence-1',
      id: 'dasha-evidence-1',
      level: 'MD' as const,
      planet: Planet.JUPITER,
      role: 'PRIMARY_DRIVER' as const,
      effect: 'ACTIVATES' as const,
      direction: 'SUPPORT' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha evidence 1.',
      sourceIds: Object.freeze(['dasha-source-1']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', undefined, Object.freeze([dashaEvidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // Should have a Dasha conflict with direction SUPPORT
    const dashaConflict = result.conflicts.find(c => c.source === 'DASHA');
    expect(dashaConflict).toBeDefined();
    expect(dashaConflict?.direction).toBe('SUPPORT');
    expect(dashaConflict?.statement).toContain('provides timing support despite natal challenge');
  });

  it('missing layer does not generate conflict', () => {
    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      dasha: makeMinimalDasha('UNAVAILABLE')
    });

    const result = buildCareerFinalAnalysis(input);

    // Should not have conflicts for missing layers
    expect(result.conflicts).toHaveLength(0);
  });

  describe('C11 confidence policy: four cases', () => {
    it('no producer records → MEDIUM (provenance not supplied)', () => {
      const quality = deriveCareerProducerEvidenceQuality([]);
      expect(quality).toBe('MEDIUM');
    });

    it('missing provenance (no sourceIds or ruleIds) → LOW per C11 rule', () => {
      const records: readonly CareerProducerEvidenceProvenance[] = Object.freeze([
        { sourceIds: [], ruleIds: [] },
        { sourceIds: [], ruleIds: [] }
      ]);
      const quality = deriveCareerProducerEvidenceQuality(records);
      expect(quality).toBe('LOW');
    });

    it('partial provenance (some sourceIds or ruleIds present) → MEDIUM', () => {
      const records: readonly CareerProducerEvidenceProvenance[] = Object.freeze([
        { sourceIds: ['source-1'], ruleIds: [] }, // Partial: sourceIds only
        { sourceIds: [], ruleIds: ['rule-1'] } // Partial: ruleIds only
      ]);
      const quality = deriveCareerProducerEvidenceQuality(records);
      expect(quality).toBe('MEDIUM');
    });

    it('complete provenance (both sourceIds and ruleIds present) → HIGH', () => {
      const records: readonly CareerProducerEvidenceProvenance[] = Object.freeze([
        { sourceIds: ['source-1', 'source-2'], ruleIds: ['rule-1', 'rule-2'] },
        { sourceIds: ['source-3'], ruleIds: ['rule-3'] }
      ]);
      const quality = deriveCareerProducerEvidenceQuality(records);
      expect(quality).toBe('HIGH');
    });

    it('mixed provenance (some complete, some partial) → MEDIUM', () => {
      const records: readonly CareerProducerEvidenceProvenance[] = Object.freeze([
        { sourceIds: ['source-1'], ruleIds: ['rule-1'] }, // Complete
        { sourceIds: ['source-2'], ruleIds: [] } // Partial
      ]);
      const quality = deriveCareerProducerEvidenceQuality(records);
      expect(quality).toBe('MEDIUM');
    });
  });
});

describe('Test Group O: Real-engine test (full chain)', () => {
  it('real-engine chain produces coherent C11 result', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);

    // Run full C4→C5→C6→C7→CareerNatalAnalysis→C8→C9→C10→Timing→C11 chain
    const natal = buildCareerNatalAnalysis({ horoscope });
    const expression = buildCareerExpression({ natal });

    const dashaInput = Object.freeze({
      horoscope,
      natal,
      expression
    });
    const dasha = buildCareerDashaAnalysis(dashaInput);

    const d10Input = Object.freeze({
      horoscope,
      natal,
      expression
    });
    const d10 = buildCareerD10Analysis(d10Input);

    const timing: CareerTimingSynthesis = Object.freeze({
      natalPromise: natal.strength,
      dashaEffect: 'SUPPORTS',
      transitEffect: 'SUPPORTS',
      overallEffect: 'ACTIVATES',
      confidence: 0.85,
      factors: Object.freeze([]),
      summary: 'Timing synthesis.'
    });

    const c11Input: CareerFinalSynthesisIntegrationInput = Object.freeze({
      natal,
      expression,
      dasha,
      d10,
      timing
    });

    const result = buildCareerFinalAnalysis(c11Input);

    expect(result).toBeDefined();
    expect(result.reasoningVersion).toBe('C11');
    expect(result.domain).toBe('CAREER');
    expect(result).toHaveProperty('finalStatus');
    expect(result).toHaveProperty('finalDirection');
    expect(result).toHaveProperty('finalStrength');
    expect(result).toHaveProperty('confidence');
    expect(result).toHaveProperty('natalDirection');
    expect(result).toHaveProperty('natalStrength');
    expect(result).toHaveProperty('expressionStatus');
    expect(result).toHaveProperty('d10Direction');
    expect(result).toHaveProperty('d10Effect');
    expect(result).toHaveProperty('dashaEffect');
    expect(result).toHaveProperty('dashaDirection');
    expect(result).toHaveProperty('timingStatus');
    expect(result).toHaveProperty('transitDirection');
    expect(result).toHaveProperty('currentPressure');
    expect(result).toHaveProperty('expressions');
    expect(result).toHaveProperty('strongestExpressions');
    expect(result).toHaveProperty('challengedExpressions');
    expect(result).toHaveProperty('conflicts');
    expect(result).toHaveProperty('evidenceIds');
    expect(result).toHaveProperty('sourceIds');
    expect(result).toHaveProperty('ruleIds');
    expect(result).toHaveProperty('evidenceTrace');
    expect(result).toHaveProperty('statement');

    // Deterministic cross-layer semantic assertions
    expect(result.natalDirection).toBe(natal.structural.direction);
    expect(result.natalStrength).toBe(natal.structural.strength);
    // Expressions are sorted by mode for determinism, so compare as sets
    expect(new Set(result.expressions.map(e => e.mode))).toEqual(new Set(expression.expressions.map(e => e.mode)));
    expect(result.d10Direction).toBe(d10.d10Direction);
    expect(result.d10Effect).toBe(d10.d10Effect);
    // dashaStrength is not exposed in CareerFinalSynthesisResult
    // It's an internal field derived from the hierarchy

    // Determinism assertion: run twice and assert byte-identical output
    const result2 = buildCareerFinalAnalysis(c11Input);
    expect(JSON.stringify(result)).toBe(JSON.stringify(result2));

    // Assert result is frozen and has no leakage fields
    expect(Object.isFrozen(result)).toBe(true);
    expect(result).not.toHaveProperty('horoscope');
    expect(result).not.toHaveProperty('d10Planets');
    expect(result).not.toHaveProperty('transitCalc');
  });
});

describe('Determinism guarantee (§32)', () => {
  it('run buildCareerFinalAnalysis twice on identical input → byte-identical output', () => {
    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT'),
      d10: makeMinimalD10('SUPPORT', 'STRONG'),
      timing: makeMinimalTiming('SUPPORTS')
    });

    const r1 = buildCareerFinalAnalysis(input);
    const r2 = buildCareerFinalAnalysis(input);

    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });
});

describe('P2-08D-04: Invariant tests - Strong natal + D10 challenge', () => {
  it('strong natal + D10 challenge → natal direction/strength intact, challenge retained in conflicts', () => {
    const d10Evidence1 = Object.freeze({
      identityKey: 'd10-evidence-1',
      id: 'd10-evidence-1',
      role: 'PRIMARY' as const,
      direction: 'CHALLENGE' as const,
      d10Effect: 'CHALLENGES' as const,
      d10Strength: 'STRONG' as const,
      weight: 5,
      statement: 'D10 evidence 1.',
      sourceIds: Object.freeze(['d10-source-1']),
      provenance: Object.freeze({
        source: 'C10_D10' as const,
        ruleIds: Object.freeze(['rule-1']),
        sourceIds: Object.freeze(['d10-source-1']),
        natalRootIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'VERY_STRONG'),
      d10: makeMinimalD10('CHALLENGE', 'STRONG', Object.freeze([d10Evidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // Natal direction and strength should be intact
    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('VERY_STRONG');
    // Final direction should not be CHALLENGE
    expect(result.finalDirection).not.toBe('CHALLENGE');
    // Challenge should be retained in conflicts
    expect(result.conflicts.length).toBeGreaterThan(0);
    expect(result.conflicts.some(c => c.source === 'D10')).toBe(true);
  });
});

describe('P2-08D-04: Invariant tests - Natal challenge + Dasha support', () => {
  it('natal challenge + Dasha support → Dasha does not reverse natal', () => {
    const input = makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT')
    });

    const result = buildCareerFinalAnalysis(input);

    // Natal direction should remain CHALLENGE
    expect(result.natalDirection).toBe('CHALLENGE');
    // Final direction should be CHALLENGE
    expect(result.finalDirection).toBe('CHALLENGE');
    // Dasha direction should be SUPPORT (separate field)
    expect(result.dashaDirection).toBe('SUPPORT');
  });
});

describe('P2-08D-04: Invariant tests - Conditional C8 expression', () => {
  it('conditional C8 expression stays distinguishable from challenge', () => {
    const expr: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'CONDITIONAL',
      strength: 'MODERATE',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['evidence-1']),
      statement: 'Leadership (conditional).',
      conditional: true
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expr])
    });

    const result = buildCareerFinalAnalysis(input);

    // Expression should be CONDITIONAL, not CHALLENGE
    const leadershipExpr = result.expressions.find(e => e.mode === 'LEADERSHIP');
    expect(leadershipExpr?.direction).toBe('CONDITIONAL');
    // Expression status should be CONDITIONAL
    expect(result.expressionStatus).toBe('CONDITIONAL');
    // Final status should reflect conditionality
    expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
  });
});

describe('P2-08D-04: Invariant tests - Dasha hierarchy consumed not reconstructed', () => {
  it('dasha hierarchy consumed directly, not reconstructed from individual periods', () => {
    const hierarchy: CareerDashaActivationHierarchy = Object.freeze({
      overallEffect: 'ACTIVATES',
      overallDirection: 'SUPPORT',
      overallStrength: 'STRONG',
      dominantLevel: 'MD',
      resolutionStatus: 'RESOLVED',
      statement: 'Dasha hierarchy with MD SUPPORT, AD/PD CHALLENGE.',
      md: Object.freeze({
        level: 'MD',
        planet: Planet.SATURN,
        effect: 'ACTIVATES',
        direction: 'SUPPORT',
        strength: 'STRONG',
        role: 'PRIMARY_DRIVER',
        evidence: Object.freeze([]),
        start: '2020-01-01',
        end: '2025-01-01',
        statement: 'MD SUPPORT',
        active: true,
        activatedPromiseEvidenceIds: Object.freeze([]),
        challengedPromiseEvidenceIds: Object.freeze([]),
        expressionEvidenceIds: Object.freeze([])
      }),
      ad: Object.freeze({
        level: 'AD',
        planet: Planet.JUPITER,
        effect: 'CHALLENGES',
        direction: 'CHALLENGE',
        strength: 'STRONG',
        role: 'MODIFIER',
        evidence: Object.freeze([]),
        start: '2020-01-01',
        end: '2022-01-01',
        statement: 'AD CHALLENGE',
        active: true,
        activatedPromiseEvidenceIds: Object.freeze([]),
        challengedPromiseEvidenceIds: Object.freeze([]),
        expressionEvidenceIds: Object.freeze([])
      }),
      pd: Object.freeze({
        level: 'PD',
        planet: Planet.MERCURY,
        effect: 'CHALLENGES',
        direction: 'CHALLENGE',
        strength: 'STRONG',
        role: 'REFINEMENT',
        evidence: Object.freeze([]),
        start: '2020-01-01',
        end: '2021-01-01',
        statement: 'PD CHALLENGE',
        active: true,
        activatedPromiseEvidenceIds: Object.freeze([]),
        challengedPromiseEvidenceIds: Object.freeze([]),
        expressionEvidenceIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', hierarchy)
    });

    const result = buildCareerFinalAnalysis(input);

    // Should use hierarchy's overall values, not reconstruct from individual periods
    expect(result.dashaEffect).toBe('ACTIVATES');
    expect(result.dashaDirection).toBe('SUPPORT');
    // Note: C11 does not have a dashaStrength field - dashaDirection and dashaEffect are sufficient
  });
});

describe('P2-08D-04: Invariant tests - Transit invariance', () => {
  it('transit-only change cannot alter natal direction/strength', () => {
    const baseInput = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT'),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    });

    const resultSupport = buildCareerFinalAnalysis({
      ...baseInput,
      timing: makeMinimalTiming('SUPPORTS')
    });

    const resultChallenge = buildCareerFinalAnalysis({
      ...baseInput,
      timing: makeMinimalTiming('CHALLENGES')
    });

    // Natal direction and strength should be unchanged
    expect(resultSupport.natalDirection).toBe(resultChallenge.natalDirection);
    expect(resultSupport.natalStrength).toBe(resultChallenge.natalStrength);
    // Final direction should be unchanged
    expect(resultSupport.finalDirection).toBe(resultChallenge.finalDirection);
    // Transit direction should differ
    expect(resultSupport.transitDirection).toBe('SUPPORT');
    expect(resultChallenge.transitDirection).toBe('CHALLENGE');
  });
});

describe('P2-08D-04: Invariant tests - Conflicting layers survive in conflicts', () => {
  it('conflicting layers survive in conflicts with provenance', () => {
    const d10Evidence1 = Object.freeze({
      identityKey: 'd10-evidence-1',
      id: 'd10-evidence-1',
      role: 'PRIMARY' as const,
      direction: 'CHALLENGE' as const,
      d10Effect: 'CHALLENGES' as const,
      d10Strength: 'STRONG' as const,
      weight: 5,
      statement: 'D10 evidence 1.',
      sourceIds: Object.freeze(['d10-source-1']),
      provenance: Object.freeze({
        source: 'C10_D10' as const,
        ruleIds: Object.freeze(['rule-1']),
        sourceIds: Object.freeze(['d10-source-1']),
        natalRootIds: Object.freeze([])
      })
    });

    const dashaEvidence1 = Object.freeze({
      identityKey: 'dasha-evidence-1',
      id: 'dasha-evidence-1',
      level: 'MD' as const,
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER' as const,
      effect: 'CHALLENGES' as const,
      direction: 'CHALLENGE' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha evidence 1.',
      sourceIds: Object.freeze(['dasha-source-1']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('CHALLENGE', 'STRONG', Object.freeze([d10Evidence1])),
      dasha: makeMinimalDasha('CHALLENGE', undefined, Object.freeze([dashaEvidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // Both conflicts should be present
    expect(result.conflicts.length).toBeGreaterThanOrEqual(2);
    // D10 conflict should have evidence IDs
    const d10Conflict = result.conflicts.find(c => c.source === 'D10');
    expect(d10Conflict).toBeDefined();
    expect(d10Conflict?.evidenceIds).toContain('d10-evidence-1');
    // Dasha conflict should have evidence IDs
    const dashaConflict = result.conflicts.find(c => c.source === 'DASHA');
    expect(dashaConflict).toBeDefined();
    expect(dashaConflict?.evidenceIds).toContain('dasha-evidence-1');
  });
});

describe('P2-09A: Evidence ID namespace consistency', () => {
  it('C11 evidenceIds match canonicalCareerEvidenceMapper identityKey for Dasha evidence', () => {
    // Create Dasha evidence with distinct identityKey and id
    const dashaEvidence1 = Object.freeze({
      identityKey: 'dasha-semantic-key-1',
      id: 'dasha-occurrence-id-1',
      level: 'MD' as const,
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER' as const,
      effect: 'ACTIVATES' as const,
      direction: 'SUPPORT' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha evidence 1.',
      sourceIds: Object.freeze(['dasha-source-1']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([])
      })
    });

    const dashaEvidence2 = Object.freeze({
      identityKey: 'dasha-semantic-key-2',
      id: 'dasha-occurrence-id-2',
      level: 'AD' as const,
      planet: Planet.JUPITER,
      role: 'MODIFIER' as const,
      effect: 'ACTIVATES' as const,
      direction: 'SUPPORT' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha evidence 2.',
      sourceIds: Object.freeze(['dasha-source-2']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'AD' as const,
        natalRootIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', undefined, Object.freeze([dashaEvidence1, dashaEvidence2]))
    });

    const result = buildCareerFinalAnalysis(input);

    // C11 evidenceIds should contain the semantic identityKey, NOT the occurrence id
    expect(result.evidenceIds).toContain('dasha-semantic-key-1');
    expect(result.evidenceIds).toContain('dasha-semantic-key-2');
    // Should NOT contain occurrence IDs
    expect(result.evidenceIds).not.toContain('dasha-occurrence-id-1');
    expect(result.evidenceIds).not.toContain('dasha-occurrence-id-2');
  });

  it('C11 evidenceIds match canonicalCareerEvidenceMapper identityKey for D10 evidence', () => {
    // Create D10 evidence with distinct identityKey and id
    const d10Evidence1 = Object.freeze({
      identityKey: 'd10-semantic-key-1',
      id: 'd10-occurrence-id-1',
      role: 'PRIMARY' as const,
      direction: 'SUPPORT' as const,
      d10Effect: 'REINFORCES' as const,
      d10Strength: 'STRONG' as const,
      weight: 5,
      statement: 'D10 evidence 1.',
      sourceIds: Object.freeze(['d10-source-1']),
      provenance: Object.freeze({
        source: 'C10_D10' as const,
        ruleIds: Object.freeze(['rule-1']),
        sourceIds: Object.freeze(['d10-source-1']),
        natalRootIds: Object.freeze([])
      })
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('SUPPORT', 'STRONG', Object.freeze([d10Evidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // C11 evidenceIds should contain the semantic identityKey, NOT the occurrence id
    expect(result.evidenceIds).toContain('d10-semantic-key-1');
    // Should NOT contain occurrence ID
    expect(result.evidenceIds).not.toContain('d10-occurrence-id-1');
  });

  it('C11 evidenceIds use expression evidence.id as semantic identity (no separate identityKey in C8)', () => {
    // Expression evidence uses id as its semantic identity (no separate identityKey field)
    const expr: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([
        Object.freeze({
          id: 'expr-evidence-id-1',
          mode: 'LEADERSHIP',
          role: 'PLANETARY' as const,
          statement: 'Expression evidence 1.',
          weight: 2,
          planets: Object.freeze([Planet.SUN]),
          houses: Object.freeze([10])
        })
      ]),
      supportingEvidenceIds: Object.freeze(['expr-evidence-id-1']),
      statement: 'Leadership.',
      conditional: false
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expr])
    });

    const result = buildCareerFinalAnalysis(input);

    // C11 evidenceIds should contain the expression evidence id (which is its semantic identity)
    expect(result.evidenceIds).toContain('expr-evidence-id-1');
  });

  it('C11 evidenceIds use natal evidenceId as semantic identity', () => {
    const natalEvidence1: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'natal-semantic-key-1',
      evidenceId: 'natal-semantic-key-1',
      ruleId: 'rule-1',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 5,
      statement: 'Natal evidence 1.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['source-1'])
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // C11 evidenceIds should contain the natal evidenceId (which is the semantic identity)
    expect(result.evidenceIds).toContain('natal-semantic-key-1');
  });
});

describe('P2-08D-04: Invariant tests - Expression independence', () => {
  it('expression independence - multiple expressions preserved independently', () => {
    const expr1: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['evidence-1']),
      statement: 'Leadership.',
      conditional: false
    });

    const expr2: CareerExpression = Object.freeze({
      mode: 'ENTREPRENEURSHIP',
      direction: 'CONDITIONAL',
      strength: 'MODERATE',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['evidence-2']),
      statement: 'Entrepreneurship.',
      conditional: true
    });

    const expr3: CareerExpression = Object.freeze({
      mode: 'SERVICE_EMPLOYMENT',
      direction: 'SUPPORTED',
      strength: 'WEAK',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['evidence-3']),
      statement: 'Service.',
      conditional: false
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expr1, expr2, expr3])
    });

    const result = buildCareerFinalAnalysis(input);

    // All three expressions should be present
    expect(result.expressions).toHaveLength(3);
    // Each should preserve its own direction and strength
    const leadership = result.expressions.find(e => e.mode === 'LEADERSHIP');
    expect(leadership?.direction).toBe('SUPPORT');
    expect(leadership?.strength).toBe('STRONG');

    const entrepreneurship = result.expressions.find(e => e.mode === 'ENTREPRENEURSHIP');
    expect(entrepreneurship?.direction).toBe('CONDITIONAL');
    expect(entrepreneurship?.strength).toBe('MODERATE');

    const service = result.expressions.find(e => e.mode === 'SERVICE_EMPLOYMENT');
    expect(service?.direction).toBe('SUPPORT');
    expect(service?.strength).toBe('WEAK');
  });
});

describe('P2-08D-04: Invariant tests - Evidence-identity determinism', () => {
  it('array-order invariance → deterministically sorted/deduped IDs', () => {
    const natalEvidence1: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'natal-evidence-1',
      evidenceId: 'natal-evidence-1',
      ruleId: 'rule-1',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 5,
      statement: 'Natal evidence 1.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['source-1'])
    });

    const natalEvidence2: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'natal-evidence-2',
      evidenceId: 'natal-evidence-2',
      ruleId: 'rule-2',
      layer: 'SECONDARY_SUPPORT',
      direction: 'SUPPORT',
      strength: 'MODERATE',
      priority: 2,
      weight: 3,
      statement: 'Natal evidence 2.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['source-2'])
    });

    // Input 1: evidence in forward order
    const input1 = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence1, natalEvidence2]))
    });

    // Input 2: evidence in reverse order
    const input2 = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence2, natalEvidence1]))
    });

    const result1 = buildCareerFinalAnalysis(input1);
    const result2 = buildCareerFinalAnalysis(input2);

    // Evidence IDs should be sorted deterministically
    expect(result1.evidenceIds).toEqual(result2.evidenceIds);
    expect(result1.evidenceIds).toEqual(['natal-evidence-1', 'natal-evidence-2']);
  });
});

describe('P2-08D-04: Invariant tests - Provenance distinction', () => {
  it('evidenceIds/sourceIds/ruleIds remain distinct arrays', () => {
    const natalEvidence1: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'natal-evidence-1',
      evidenceId: 'natal-evidence-1',
      ruleId: 'rule-1',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 5,
      statement: 'Natal evidence 1.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['source-1', 'source-2']) // Multiple source IDs
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', Object.freeze([natalEvidence1]))
    });

    const result = buildCareerFinalAnalysis(input);

    // All three arrays should be present
    expect(result.evidenceIds).toBeDefined();
    expect(result.sourceIds).toBeDefined();
    expect(result.ruleIds).toBeDefined();

    // They should be separate array instances
    expect(result.evidenceIds).not.toBe(result.sourceIds);
    expect(result.evidenceIds).not.toBe(result.ruleIds);
    expect(result.sourceIds).not.toBe(result.ruleIds);

    // evidenceTrace should have all three
    expect(result.evidenceTrace.evidenceIds).toBeDefined();
    expect(result.evidenceTrace.sourceIds).toBeDefined();
    expect(result.evidenceTrace.ruleIds).toBeDefined();
  });
});

describe('P2-08D-04: Invariant tests - Nested immutability', () => {
  it('Object.isFrozen on result, arrays, nested conflict/expression/evidenceTrace objects', () => {
    const expr: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'SUPPORTED',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['evidence-1']),
      statement: 'Leadership.',
      conditional: false
    });

    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([expr])
    });

    const result = buildCareerFinalAnalysis(input);

    // Result should be frozen
    expect(Object.isFrozen(result)).toBe(true);

    // Top-level arrays should be frozen
    expect(Object.isFrozen(result.expressions)).toBe(true);
    expect(Object.isFrozen(result.conflicts)).toBe(true);
    expect(Object.isFrozen(result.evidenceIds)).toBe(true);
    expect(Object.isFrozen(result.sourceIds)).toBe(true);
    expect(Object.isFrozen(result.ruleIds)).toBe(true);

    // Nested objects should be frozen
    expect(Object.isFrozen(result.evidenceTrace)).toBe(true);
    expect(Object.isFrozen(result.evidenceTrace.evidenceIds)).toBe(true);
    expect(Object.isFrozen(result.evidenceTrace.sourceIds)).toBe(true);
    expect(Object.isFrozen(result.evidenceTrace.ruleIds)).toBe(true);

    // Expression objects should be frozen
    if (result.expressions.length > 0) {
      expect(Object.isFrozen(result.expressions[0])).toBe(true);
      expect(Object.isFrozen(result.expressions[0].evidenceIds)).toBe(true);
    }

    // Conflict objects should be frozen
    if (result.conflicts.length > 0) {
      expect(Object.isFrozen(result.conflicts[0])).toBe(true);
      expect(Object.isFrozen(result.conflicts[0].evidenceIds)).toBe(true);
    }
  });
});


describe('A07 producer evidence quality', () => {
  it('returns HIGH only when every producer record has source and rule provenance', () => {
    expect(deriveCareerProducerEvidenceQuality([
      { sourceIds: ['SRC-1'], ruleIds: ['RULE-1'] },
      { sourceIds: ['SRC-2'], ruleIds: ['RULE-2'] }
    ])).toBe('HIGH');
  });

  it('returns MEDIUM when producer diagnostics are partial', () => {
    expect(deriveCareerProducerEvidenceQuality([
      { sourceIds: ['SRC-1'], ruleIds: ['RULE-1'] },
      { sourceIds: ['SRC-2'], ruleIds: [] }
    ])).toBe('MEDIUM');
  });

  it('returns LOW when producer records contain no provenance', () => {
    expect(deriveCareerProducerEvidenceQuality([
      { sourceIds: [], ruleIds: [] },
      { sourceIds: [], ruleIds: [] }
    ])).toBe('LOW');
  });

  it('returns MEDIUM when no producer records are supplied', () => {
    expect(deriveCareerProducerEvidenceQuality([])).toBe('MEDIUM');
  });

  it('treats whitespace-only provenance identifiers as absent', () => {
    expect(deriveCareerProducerEvidenceQuality([
      { sourceIds: ['  '], ruleIds: ['  '] }
    ])).toBe('LOW');
    expect(deriveCareerProducerEvidenceQuality([
      { sourceIds: ['SRC-1'], ruleIds: ['RULE-1'] },
      { sourceIds: ['  '], ruleIds: ['  '] }
    ])).toBe('MEDIUM');
  });
});

describe('B03 D1/D10 hierarchy acceptance at C11 boundary', () => {
  it('keeps a strong D1 promise supported when D10 challenge is weak', () => {
    const d10 = Object.freeze({
      ...makeMinimalD10('CHALLENGE', 'WEAK'),
      d10Effect: 'WEAKENS' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.d10Direction).toBe('CHALLENGE');
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('STRONG');
  });

  it('retains a weak but valid D1 support promise when D10 strongly reinforces it', () => {
    const d10 = Object.freeze({
      ...makeMinimalD10('SUPPORT', 'VERY_STRONG'),
      d10Effect: 'REINFORCES' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'WEAK'),
      d10
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('WEAK');
    expect(result.finalStatus).toBe('SUPPORTED');
    // C11 reports the D1 strength; D10 does not promote the natal promise itself.
    expect(result.finalStrength).toBe('WEAK');
  });

  it('does not let strong D10 create a promise when D1 is neutral/unresolved', () => {
    const d10 = Object.freeze({
      ...makeMinimalD10('SUPPORT', 'VERY_STRONG'),
      d10Effect: 'INSUFFICIENT_DATA' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('NEUTRAL', 'UNDETERMINED'),
      d10
    }));

    expect(result.natalDirection).toBe('NEUTRAL');
    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(result.finalDirection).toBe('UNAVAILABLE');
    expect(result.finalStrength).toBe('UNDETERMINED');
  });

  it('keeps mixed D1 promise mixed even when D10 is strongly supportive', () => {
    const d10 = Object.freeze({
      ...makeMinimalD10('SUPPORT', 'VERY_STRONG'),
      d10Effect: 'QUALIFIES' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('MIXED', 'MIXED'),
      d10
    }));

    expect(result.natalDirection).toBe('MIXED');
    expect(result.natalStrength).toBe('MIXED');
    expect(result.finalStatus).toBe('MIXED');
    expect(result.finalDirection).toBe('MIXED');
  });

  it('keeps missing D10 visibly unavailable while preserving D1 promise', () => {
    const d10 = Object.freeze({
      ...makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      availability: 'UNAVAILABLE' as const,
      d10Effect: 'UNAVAILABLE' as const,
      relationship: 'UNAVAILABLE' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.confidenceCoverage.status).toBe('PARTIAL');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('D10');
  });

  it('is byte-stable for the same D1/D10 hierarchy input', () => {
    const input = makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('CHALLENGE', 'WEAK')
    });
    expect(JSON.stringify(buildCareerFinalAnalysis(input))).toBe(JSON.stringify(buildCareerFinalAnalysis(input)));
  });
});

describe('B03-PR4 4F: C11 D1-authority hardening', () => {
  it('F1: D10 SUPPORT/VERY_STRONG does not promote natal SUPPORT/STRONG strength', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('STRONG');
  });

  it('F2: D10 SUPPORT/VERY_STRONG does not promote natal SUPPORT/WEAK strength', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'WEAK'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('WEAK');
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('WEAK');
  });

  it('F3: D10 SUPPORT cannot reverse a natal CHALLENGE promise', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'MODERATE'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.natalDirection).toBe('CHALLENGE');
    expect(result.finalStatus).toBe('CHALLENGED');
    expect(result.finalDirection).toBe('CHALLENGE');
    expect(result.finalStrength).not.toBe('VERY_STRONG');
  });

  it('F4: strong D10 challenge + conditional expression yields CONDITIONALLY_SUPPORTED with natal preserved', () => {
    const conditionalExpression: CareerExpression = Object.freeze({
      mode: 'LEADERSHIP',
      direction: 'CONDITIONAL',
      strength: 'STRONG',
      evidence: Object.freeze([]),
      supportingEvidenceIds: Object.freeze(['cond-1']),
      statement: 'Conditional leadership.',
      conditional: true
    });

    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([conditionalExpression]),
      d10: Object.freeze({
        ...makeMinimalD10('CHALLENGE', 'STRONG'),
        d10Effect: 'WEAKENS' as const
      })
    }));

    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('STRONG');
    expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
  });

  it('F5: missing D10 contributes PARTIAL confidence coverage and no D10 conflict', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('UNAVAILABLE'),
      d10: Object.freeze({
        ...makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
        availability: 'UNAVAILABLE' as const,
        d10Effect: 'UNAVAILABLE' as const,
        relationship: 'UNAVAILABLE' as const
      })
    }));

    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.confidenceCoverage.status).toBe('PARTIAL');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('D10');
    expect(result.conflicts.every(c => c.source !== 'D10')).toBe(true);
  });

  it('F6: D10 UNAVAILABLE never produces a D10 conflict entry', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: Object.freeze({
        ...makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
        availability: 'UNAVAILABLE' as const,
        d10Effect: 'UNAVAILABLE' as const,
        relationship: 'UNAVAILABLE' as const
      })
    }));

    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result.conflicts.filter(c => c.source === 'D10')).toEqual([]);
  });

  it('F7: D10 challenge on strong D1 surfaces a D10 conflict without changing final direction', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: Object.freeze({
        ...makeMinimalD10('CHALLENGE', 'WEAK'),
        d10Effect: 'WEAKENS' as const
      })
    }));

    const d10Conflicts = result.conflicts.filter(c => c.source === 'D10');
    expect(d10Conflicts).toHaveLength(1);
    expect(d10Conflicts[0].direction).toBe('CHALLENGE');
    expect(d10Conflicts[0].severity).toBe('LOW');
    expect(result.finalDirection).toBe('SUPPORT');
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.natalStrength).toBe('STRONG');
  });

  it('F8: weak-but-valid D1 + missing D10 stays SUPPORTED with partial coverage', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'WEAK'),
      d10: Object.freeze({
        ...makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
        availability: 'UNAVAILABLE' as const,
        d10Effect: 'UNAVAILABLE' as const,
        relationship: 'UNAVAILABLE' as const
      })
    }));

    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('WEAK');
    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.natalStrength).toBe('WEAK');
    expect(result.confidenceCoverage.status).toBe('PARTIAL');
  });
});

it('P3-05 proposed C11 regression preserves WEAKENS independently of MODIFIES', () => {
  const input = makeInput({
    d10: { ...makeMinimalD10('CHALLENGE'), d10Effect: 'WEAKENS', relationship: 'MODIFIES' }
  });
  const result = buildCareerFinalAnalysis(input);
  expect(result.d10Effect).toBe('WEAKENS');
  expect(result.d10Direction).toBe('CHALLENGE');
  expect(result.natalDirection).toBe(input.natal.structural.direction);
});

describe('P3-06 C10 classification boundary', () => {
  it('returns an explicit missing D10 qualification result without throwing', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      d10: undefined
    }));

    expect(result.d10QualificationValidation).toEqual({
      status: 'MISSING',
      invalidFields: []
    });
    expect(result.d10Effect).toBe('UNAVAILABLE');
    expect(result.d10Direction).toBe('UNAVAILABLE');
    expect(result).not.toHaveProperty('d10ExpressionAssessmentCoverage');
  });

  it.each([
    [makeMinimalD10(), 'VALID'],
    [undefined, 'MISSING'],
    [{ ...makeMinimalD10(), d10Effect: 'MODIFIES' }, 'MALFORMED'],
    [{ ...makeMinimalD10(), relationship: 'WEAKENS' }, 'MALFORMED'],
    [{ ...makeMinimalD10(), evidence: [null] }, 'MALFORMED'],
    [{ ...makeMinimalD10(), availability: 'UNAVAILABLE' }, 'UNAVAILABLE']
  ] as const)('diagnoses qualification %# as %s', (d10, status) => {
    const result = buildCareerFinalAnalysis(makeInput({ d10: d10 as CareerD10CanonicalAnalysis }));
    expect(result.d10QualificationValidation?.status).toBe(status);
    expect(Object.isFrozen(result.d10QualificationValidation?.invalidFields)).toBe(true);
    if (status !== 'VALID') expect(result.d10Direction).toBe('UNAVAILABLE');
  });
});

describe('FIX-09A/B scoped expression evidence', () => {
  it('retains a structural context identity separately from assessed expressions and traces the unchanged cap', () => {
    const row: CareerExpression = {
      mode: 'EMPLOYMENT', direction: 'UNAVAILABLE', strength: 'UNAVAILABLE', conditional: false,
      statement: 'Candidate only.', supportingEvidenceIds: ['structural-context'],
      evidence: [{ id: 'structural-context', mode: 'EMPLOYMENT', role: 'STRUCTURAL', statement: 'Source record.', weight: 1, planets: [], houses: [] }]
    };
    const input = makeInput({ expression: makeMinimalExpression([row]), availableEvidenceIdentities: ['structural-context'] });
    const result = buildCareerFinalAnalysis(input);
    expect(result.expressionContextEvidenceIds).toEqual(['structural-context']);
    const mapped = mapCanonicalCareerEvidence({ ...input, d10: input.d10!, finalSynthesis: result });
    expect(mapped.evidence.find(item => item.identityKey === 'structural-context')).toMatchObject({ polarity: 'NEUTRAL', source: 'D1' });
    expect(mapped.accounting.map(item => item.identityKey)).toContain('structural-context');
    expect(result.expressions[0].qualified).toBe(false);
    expect(result.evidenceIds).not.toContain('structural-context');
    expect(result.evidenceScopeCoverage?.find(item => item.scope === 'EXPRESSION')).toMatchObject({
      state: 'CANDIDATES_ONLY', candidateCount: 1, qualifiedCount: 0, confidenceAvailability: 'UNAVAILABLE'
    });
    expect(result.confidenceReasons).toContainEqual(expect.objectContaining({
      layer: 'EXPRESSION', code: 'SUPPORTING_LAYER_UNAVAILABLE', capApplied: 'MEDIUM'
    }));
  });
  it('does not manufacture an evidence identity from a dangling declaration', () => {
    const row: CareerExpression = {
      mode: 'EMPLOYMENT', direction: 'SUPPORTED', strength: 'STRONG', conditional: false,
      statement: 'Unlinked.', supportingEvidenceIds: ['ghost'], evidence: []
    };
    const result = buildCareerFinalAnalysis(makeInput({ expression: { expressions: [row], statement: 'Unlinked.' } }));
    expect(result.evidenceIds).not.toContain('ghost');
    expect(result.evidenceScopeCoverage?.find(item => item.scope === 'EXPRESSION')).toMatchObject({
      state: 'INVALID_SOURCE', excludedIdentityIds: ['ghost'], confidenceAvailability: 'UNAVAILABLE'
    });
  });
});

describe('FIX-09B evidence scope coverage distinctions', () => {
  const evidence = { id: 'assessed-expression', mode: 'EMPLOYMENT' as const, role: 'STRUCTURAL' as const,
    statement: 'Explicit source.', weight: 1, planets: [], houses: [] };
  const qualified: CareerExpression = { mode: 'EMPLOYMENT', direction: 'SUPPORTED', strength: 'STRONG', conditional: false,
    statement: 'Assessed expression.', supportingEvidenceIds: [evidence.id], evidence: [evidence] };
  const scope = (expression: CareerExpressionAnalysis, availableEvidenceIdentities?: readonly string[]) =>
    buildCareerFinalAnalysis(makeInput({ expression, availableEvidenceIdentities })).evidenceScopeCoverage!
      .find(row => row.scope === 'EXPRESSION')!;
  it('separates absent, executed-empty, qualified, partial, and unprojected source', () => {
    expect(scope({ expressions: [], statement: '', analysisStatus: 'UNAVAILABLE' }).state).toBe('NOT_PROVIDED');
    expect(scope({ expressions: [], statement: '', analysisStatus: 'EXECUTED' }).state).toBe('NO_CANDIDATES');
    expect(scope({ expressions: [qualified], primaryExpression: qualified, statement: '', analysisStatus: 'EXECUTED' }, [evidence.id]))
      .toMatchObject({ state: 'QUALIFIED', qualifiedCount: 1, confidenceAvailability: 'AVAILABLE' });
    expect(scope({ expressions: [qualified], primaryExpression: qualified, statement: '', analysisStatus: 'PARTIAL' }, [evidence.id]).state).toBe('PARTIALLY_QUALIFIED');
    expect(scope({ expressions: [qualified], primaryExpression: qualified, statement: '', analysisStatus: 'EXECUTED' }, []))
      .toMatchObject({ state: 'INVALID_SOURCE', qualifiedCount: 0, confidenceAvailability: 'UNAVAILABLE', excludedIdentityIds: [evidence.id] });
  });
});

describe('FIX-09 review: scope coverage is not favorability', () => {
  it('keeps assessed mixed natal and Dasha directions qualified without explicit conflicts', () => {
    const evidence: WeightedReasoningEvidence = {
      identityKey: 'natal-resolved', evidenceId: 'natal-occurrence', ruleId: 'natal-rule',
      layer: 'PRIMARY_PROMISE', direction: 'SUPPORT', strength: 'STRONG', weight: 1, priority: 1,
      statement: 'Source evidence.', sourceIds: ['natal-occurrence'], relatedEvidenceIds: []
    };
    const dasha = { ...makeMinimalDasha(), overallDirection: 'MIXED' as const };
    const input = makeInput({ natal: makeMinimalNatal('MIXED', 'STRONG', [evidence]), dasha,
      availableEvidenceIdentities: ['natal-resolved'] });
    const coverage = assessCareerEvidenceScopes(input, { status: 'VALID', invalidFields: [] }, [], {});
    expect(coverage.find(row => row.scope === 'NATAL')).toMatchObject({ state: 'QUALIFIED', qualifiedCount: 1 });
    expect(coverage.find(row => row.scope === 'DASHA')).toMatchObject({ state: 'QUALIFIED', qualifiedCount: 3 });
    const conflict = { direction: 'MIXED' as const, severity: 'MODERATE' as const, evidenceIds: ['natal-resolved'], statement: 'Explicit assessment conflict.' };
    const conflicted = assessCareerEvidenceScopes(input, { status: 'VALID', invalidFields: [] },
      [{ ...conflict, source: 'NATAL' }, { ...conflict, source: 'DASHA' }], {});
    expect(conflicted.find(row => row.scope === 'NATAL')?.state).toBe('CONFLICTED');
    expect(conflicted.find(row => row.scope === 'DASHA')?.state).toBe('CONFLICTED');
  });

  it('counts only fully covered expressions and retains every missing ID even when one row resolves', () => {
    const evidence = ['retained-a', 'retained-b'].map(id => ({
      id, mode: 'EMPLOYMENT' as const, role: 'STRUCTURAL' as const, statement: 'Source record.', weight: 1, planets: [], houses: []
    }));
    const row: CareerExpression = { mode: 'EMPLOYMENT', direction: 'SUPPORTED', strength: 'STRONG', conditional: false,
      statement: 'Upstream qualified.', supportingEvidenceIds: evidence.map(item => item.id), evidence };
    const first = makeInput({ expression: { expressions: [row], primaryExpression: row, statement: 'Assessed.' }, availableEvidenceIdentities: ['retained-a'] });
    const synthesis = buildCareerFinalAnalysis(first);
    expect(synthesis.evidenceScopeCoverage?.find(item => item.scope === 'EXPRESSION')).toMatchObject({
      state: 'INVALID_SOURCE', candidateCount: 1, qualifiedCount: 0, excludedIdentityIds: ['retained-b']
    });
    // Coverage does not rewrite the producer's qualification or C11 confidence policy.
    expect(synthesis.expressions[0].qualified).toBe(true);
    const complete = buildCareerFinalAnalysis({ ...first, availableEvidenceIdentities: ['retained-a','retained-b'] });
    expect(complete.evidenceScopeCoverage?.find(item => item.scope === 'EXPRESSION')).toMatchObject({
      state: 'QUALIFIED', qualifiedCount: 1, excludedIdentityIds: []
    });
    const dangling = { ...row, supportingEvidenceIds: ['retained-a','retained-b','ghost'] };
    const invalid = buildCareerFinalAnalysis({ ...first, expression: { expressions: [dangling], primaryExpression: dangling, statement: 'Assessed.' },
      availableEvidenceIdentities: ['retained-a','retained-b'] });
    expect(invalid.evidenceScopeCoverage?.find(item => item.scope === 'EXPRESSION')).toMatchObject({
      state: 'INVALID_SOURCE', qualifiedCount: 0, excludedIdentityIds: ['ghost']
    });
  });
});
