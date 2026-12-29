/**
 * 5A–5G C11 Validation/Hardening Suite
 *
 * Audit notes (verified against production code):
 *
 * Call graph — CareerDomainInterpreterV2.interpretCareerV2:
 *   1. buildCareerDashaAnalysis (C9) and buildCareerD10Analysis (C10)
 *   2. Preliminary C11: buildCareerFinalAnalysis({...layers, timing: undefined})
 *      → feeds mapCanonicalCareerEvidence.finalSynthesis for reference validation ONLY
 *   3. mapCanonicalCareerEvidence → DomainEvidence[] + C11ValidationResult
 *   4. c11ValidationStatus typed projection (required missing → invalid-analysis status;
 *      default Gate D continuity validator still hard-fails on ERROR issues)
 *   5. careerTimingSynthesis built from canonical evidence
 *   6. Final C11: buildCareerFinalAnalysis({...same layers, timing}) →
 *      conclusionData.canonicalCareerFinalSynthesis AND
 *      conclusionData.internalArtifacts.canonicalCareerFinalSynthesis (same reference)
 *   7. Downstream consumers (trajectory/events/profession/AI/selected-period baseline)
 *      receive only the final result; the preliminary result never escapes.
 *
 * buildCareerFinalAnalysis authority rules pinned here:
 *   - natal.structural.direction/strength are authoritative for finalStatus/finalDirection/
 *     finalStrength; secondaries qualify or conflict but never manufacture a promise.
 *   - dasha.hierarchy.overall* wins over top-level dasha.overall* when present;
 *     top-level fallback exists for the production unavailable shape (hierarchy omitted,
 *     overallEffect null → INSUFFICIENT_DATA/UNKNOWN, never DOES_NOT_ACTIVATE).
 *   - conflicts are diagnostic only; they cap confidence but never set finalDirection.
 *   - coverage status/quality/provenance are independent of promise strength.
 */

import { describe, expect, it } from 'vitest';

import { Planet } from '../../../types';

import { synthesizeCareerFinal } from './careerFinalSynthesis';
import type {
  CareerFinalSynthesisInput,
  CareerFinalConflict,
  CareerFinalTimingStatus
} from './careerFinalSynthesisTypes';

import {
  buildCareerFinalAnalysis
} from './careerFinalSynthesisIntegration';
import type {
  CareerFinalSynthesisIntegrationInput
} from './careerFinalSynthesisCanonicalTypes';

import type {
  CareerNatalAnalysis
} from '../careerNatalAnalysis';

import type {
  CareerExpressionAnalysis,
  CareerExpression
} from '../careerExpression';

import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaActivationHierarchy,
  CareerDashaActivation,
  CareerDashaActivationEffect,
  CareerDashaActivationDirection,
  CareerDashaActivationStrength
} from '../careerDasha';

import { assessCareerDashaPeriod } from '../careerDasha/careerDashaPeriodAssessment';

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

// ---------------------------------------------------------------------------
// Fixture helpers (mirrors careerFinalSynthesisIntegration.test.ts conventions)
// ---------------------------------------------------------------------------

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

function makeExpression(
  mode: CareerExpression['mode'] = 'EMPLOYMENT',
  direction: CareerExpression['direction'] = 'SUPPORTED',
  strength: CareerExpression['strength'] = 'STRONG',
  supportingEvidenceIds: readonly string[] = Object.freeze([])
): CareerExpression {
  return Object.freeze({
    mode,
    direction,
    strength,
    evidence: Object.freeze(supportingEvidenceIds.map(id => ({ id, mode, role: 'STRUCTURAL' as const, statement: 'Synthetic producer record.', weight: 1, planets: [], houses: [] }))),
    supportingEvidenceIds,
    statement: 'Expression.',
    conditional: direction === 'CONDITIONAL'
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

function makeDashaActivation(
  level: 'MD' | 'AD' | 'PD',
  planet: Planet,
  role: 'PRIMARY_DRIVER' | 'MODIFIER' | 'REFINEMENT',
  effect: CareerDashaActivationEffect,
  direction: CareerDashaActivationDirection,
  strength: CareerDashaActivationStrength
): CareerDashaActivation {
  return Object.freeze({
    level,
    planet,
    role,
    effect,
    direction,
    strength,
    evidence: Object.freeze([]),
    statement: `${level} period.`,
    start: '2020-01-01',
    end: '2025-01-01',
    active: effect !== 'INSUFFICIENT_DATA' && effect !== 'UNKNOWN',
    activatedPromiseEvidenceIds: Object.freeze([]),
    challengedPromiseEvidenceIds: Object.freeze([]),
    expressionEvidenceIds: Object.freeze([])
  });
}

function makeHierarchy(
  overallEffect: CareerDashaActivationEffect | null,
  overallDirection: CareerDashaActivationDirection,
  overallStrength: CareerDashaActivationStrength = 'STRONG',
  levelEffect: CareerDashaActivationEffect = 'ACTIVATES',
  levelDirection: CareerDashaActivationDirection = 'SUPPORT'
): CareerDashaActivationHierarchy {
  return Object.freeze({
    md: makeDashaActivation('MD', Planet.SATURN, 'PRIMARY_DRIVER', levelEffect, levelDirection, overallStrength),
    ad: makeDashaActivation('AD', Planet.JUPITER, 'MODIFIER', levelEffect, levelDirection, 'MODERATE'),
    pd: makeDashaActivation('PD', Planet.MERCURY, 'REFINEMENT', levelEffect, levelDirection, 'WEAK'),
    overallEffect,
    overallDirection,
    overallStrength,
    dominantLevel: 'MD',
    resolutionStatus: 'RESOLVED',
    statement: 'Dasha hierarchy.'
  });
}

function makeMinimalDasha(
  overallDirection: 'SUPPORT' | 'CHALLENGE' | 'UNAVAILABLE' = 'SUPPORT',
  hierarchy?: CareerDashaActivationHierarchy,
  evidenceItems: readonly any[] = Object.freeze([]),
  overallEffect: 'ACTIVATES' | 'CHALLENGES' | 'PARTIALLY_ACTIVATES' | 'DOES_NOT_ACTIVATE' | 'INSUFFICIENT_DATA' = 'ACTIVATES'
): CareerDashaCanonicalAnalysis {
  return Object.freeze({
    semanticStatus: ({ ACTIVATES: 'SUPPORTIVE', CHALLENGES: 'CHALLENGING', PARTIALLY_ACTIVATES: 'MIXED', DOES_NOT_ACTIVATE: 'NEUTRAL', INSUFFICIENT_DATA: 'INSUFFICIENT' } as const)[overallEffect],
    overallEffect,
    overallDirection,
    overallStrength: 'STRONG',
    dominantLevel: 'MD',
    resolutionStatus: 'RESOLVED',
    md: Object.freeze({
      level: 'MD',
      assessment: makeFullyAssessedPeriod('MD'),
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER',
      semanticStatus: ({ ACTIVATES: 'SUPPORTIVE', CHALLENGES: 'CHALLENGING', PARTIALLY_ACTIVATES: 'MIXED', DOES_NOT_ACTIVATE: 'NEUTRAL', INSUFFICIENT_DATA: 'INSUFFICIENT' } as const)[overallEffect],
      effect: overallEffect,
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
      semanticStatus: ({ ACTIVATES: 'SUPPORTIVE', CHALLENGES: 'CHALLENGING', PARTIALLY_ACTIVATES: 'MIXED', DOES_NOT_ACTIVATE: 'NEUTRAL', INSUFFICIENT_DATA: 'INSUFFICIENT' } as const)[overallEffect],
      effect: overallEffect,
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
      semanticStatus: ({ ACTIVATES: 'SUPPORTIVE', CHALLENGES: 'CHALLENGING', PARTIALLY_ACTIVATES: 'MIXED', DOES_NOT_ACTIVATE: 'NEUTRAL', INSUFFICIENT_DATA: 'INSUFFICIENT' } as const)[overallEffect],
      effect: overallEffect,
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

/**
 * Mirrors the production unavailable shape produced by
 * createUnavailableCareerDashaAnalysis in careerDashaIntegration.ts:
 * hierarchy is omitted and top-level overall* fields carry the unavailable
 * verdict (overallEffect null, direction UNAVAILABLE, strength UNDETERMINED).
 */
function makeUnavailableDasha(): CareerDashaCanonicalAnalysis {
  const unavailablePeriod = (level: 'MD' | 'AD' | 'PD') => Object.freeze({
    level,
    assessment: assessCareerDashaPeriod({ level }),
    planet: undefined,
    role: level === 'MD' ? 'PRIMARY_DRIVER' as const : level === 'AD' ? 'MODIFIER' as const : 'REFINEMENT' as const,
    semanticStatus: 'INSUFFICIENT' as const,
    effect: 'INSUFFICIENT_DATA' as const,
    direction: 'UNAVAILABLE' as const,
    strength: 'UNDETERMINED' as const,
    start: undefined,
    end: undefined,
    statement: 'No current Dasha period available.'
  });
  return Object.freeze({
    semanticStatus: 'UNAVAILABLE',
    overallEffect: null,
    overallDirection: 'UNAVAILABLE',
    overallStrength: 'UNDETERMINED',
    dominantLevel: 'NONE',
    governingLevel: 'MD',
    resolutionStatus: 'UNAVAILABLE',
    subordinateRefinements: Object.freeze([]),
    diagnosticCodes: Object.freeze(['C9_DASHA_HIERARCHY_UNAVAILABLE']),
    md: unavailablePeriod('MD'),
    ad: unavailablePeriod('AD'),
    pd: unavailablePeriod('PD'),
    evidence: Object.freeze([]),
    rootEvidenceIds: Object.freeze([]),
    statement: 'Career Dasha activation is unavailable due to missing Dasha timing data.',
    hierarchy: undefined
  });
}

function makeMinimalD10(
  d10Direction: 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' | 'UNDETERMINED' | 'UNAVAILABLE' = 'SUPPORT',
  d10Strength: 'VERY_STRONG' | 'STRONG' | 'MODERATE' | 'WEAK' | 'VERY_WEAK' | 'UNDETERMINED' = 'STRONG',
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

// ---------------------------------------------------------------------------
// 5B — Authority matrix: natal direction × secondary-layer combinations
// ---------------------------------------------------------------------------

describe('5B C11 authority matrix', () => {
  it('CHALLENGE natal + all-supportive secondary layers → no manufactured promise', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG'),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    expect(result.finalStatus).toBe('CHALLENGED');
    expect(result.finalDirection).toBe('CHALLENGE');
    expect(result.finalDirection).not.toBe('SUPPORT');
    expect(result.natalDirection).toBe('CHALLENGE');
    // Natal strength remains authoritative on a challenged natal.
    expect(result.finalStrength).toBe('STRONG');
    // Supportive secondaries surface diagnostically, never as a promise.
    expect(result.conflicts.map(c => `${c.source}:${c.direction}`)).toEqual(
      expect.arrayContaining(['D10:SUPPORT', 'DASHA:SUPPORT'])
    );
  });

  it('UNAVAILABLE natal + all-supportive secondary layers → INSUFFICIENT_DATA', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('UNAVAILABLE', 'UNDETERMINED'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG'),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(result.finalDirection).toBe('UNAVAILABLE');
    expect(result.finalStrength).toBe('UNDETERMINED');
    expect(result.natalDirection).toBe('UNAVAILABLE');
  });

  it('SUPPORT natal + D10 CHALLENGE → promise retained and execution conflict surfaced', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('CHALLENGE', 'STRONG', [
        Object.freeze({
          identityKey: 'd10-challenge-ev',
          id: 'd10-challenge-occ',
          role: 'PRIMARY' as const,
          direction: 'CHALLENGE' as const,
          d10Effect: 'WEAKENS' as const,
          d10Strength: 'STRONG' as const,
          weight: 5,
          statement: 'D10 challenge evidence.',
          sourceIds: Object.freeze(['d10-src-1']),
          provenance: Object.freeze({
            source: 'C10_D10' as const,
            ruleIds: Object.freeze(['d10-rule-1']),
            sourceIds: Object.freeze(['d10-src-1']),
            natalRootIds: Object.freeze([])
          })
        })
      ]),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    // Promise retained: strong natal support survives a strong D10 challenge.
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalDirection).toBe('SUPPORT');
    expect(result.finalStrength).toBe('STRONG');
    expect(result.natalDirection).toBe('SUPPORT');

    // Execution conflict surfaced diagnostically.
    const d10Conflict = result.conflicts.find(c => c.source === 'D10');
    expect(d10Conflict).toBeDefined();
    expect(d10Conflict?.direction).toBe('CHALLENGE');
    expect(d10Conflict?.severity).toBe('HIGH');
    expect(d10Conflict?.evidenceIds).toContain('d10-challenge-ev');
  });

  it('SUPPORT natal MODERATE + strong D10 CHALLENGE → MIXED (documented downgrade)', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'MODERATE'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('CHALLENGE', 'STRONG')
    }));

    // Moderate natal support + any challenge → MIXED per deriveFinalStatus.
    expect(result.finalStatus).toBe('MIXED');
    expect(result.finalDirection).toBe('MIXED');
    expect(result.finalStrength).toBe('MIXED');
    expect(result.natalDirection).toBe('SUPPORT');
  });

  it('SUPPORT natal + Dasha CHALLENGE only → status untouched, timing challenged', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('CHALLENGE', makeHierarchy('CHALLENGES', 'CHALLENGE', 'STRONG', 'CHALLENGES', 'CHALLENGE')),
      d10: makeMinimalD10('SUPPORT', 'STRONG'),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    // C11-INV-07: dasha challenge modifies timing, never natal direction or status.
    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalDirection).toBe('SUPPORT');
    expect(result.natalDirection).toBe('SUPPORT');
    expect(result.timingStatus).toBe('CHALLENGED');
    expect(result.conflicts.some(c => c.source === 'DASHA' && c.direction === 'CHALLENGE')).toBe(true);
  });

  it('SUPPORT natal + expression CONDITIONAL → CONDITIONALLY_SUPPORTED preserved', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'CONDITIONAL', 'MODERATE', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    }));

    expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');
    expect(result.finalDirection).toBe('CONDITIONAL');
    // Strength downgraded one notch by the conditional qualification.
    expect(result.finalStrength).toBe('MODERATE');
  });

  it('MIXED natal → MIXED regardless of supportive secondaries', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('MIXED', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    }));

    expect(result.finalStatus).toBe('MIXED');
    expect(result.finalDirection).toBe('MIXED');
    expect(result.finalStrength).toBe('MIXED');
  });

  it('NEUTRAL natal → INSUFFICIENT_DATA regardless of secondary layers', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('NEUTRAL', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    }));

    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(result.finalDirection).toBe('UNAVAILABLE');
    expect(result.finalStrength).toBe('UNDETERMINED');
  });

  it('SUPPORT natal direction with UNDETERMINED strength → INSUFFICIENT_DATA (strength gate)', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'UNDETERMINED'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    }));

    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(result.natalDirection).toBe('SUPPORT');
  });

  it('CHALLENGE natal direction with UNDETERMINED strength → INSUFFICIENT_DATA (edge pin)', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'UNDETERMINED'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG')
    }));

    // deriveFinalStatus gates on strength UNDETERMINED before direction is consulted.
    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
  });

  it('CHALLENGE natal + all-missing secondary layers → CHALLENGED, no conflicts', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
      expression: makeMinimalExpression(),
      dasha: makeUnavailableDasha(),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      timing: undefined
    }));

    expect(result.finalStatus).toBe('CHALLENGED');
    expect(result.finalDirection).toBe('CHALLENGE');
    expect(result.conflicts).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 5C — Strength ceiling: natal strength is authoritative
// ---------------------------------------------------------------------------

describe('5C C11 strength ceiling', () => {
  it('natal STRONG + D10 VERY_STRONG SUPPORT → finalStrength stays STRONG', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('STRONG');
  });

  it('natal VERY_STRONG + D10 VERY_STRONG SUPPORT → finalStrength stays VERY_STRONG', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'VERY_STRONG'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.finalStrength).toBe('VERY_STRONG');
  });

  it('natal WEAK + D10 VERY_STRONG SUPPORT → finalStrength stays WEAK', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'WEAK'),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('WEAK');
  });

  it('missing D10 and Dasha do not downgrade natal strength', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeUnavailableDasha(),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      timing: undefined
    }));

    expect(result.finalStatus).toBe('SUPPORTED');
    expect(result.finalStrength).toBe('STRONG');
    expect(result.natalStrength).toBe('STRONG');
  });

  it('MIXED natal strength passes through as MIXED (deferred: passthrough semantics unresolved)', () => {
    // DEFERRED per PR scope: the MIXED-strength passthrough is recorded, not resolved.
    // Current behavior: natalStrength MIXED forces finalStatus MIXED and finalStrength MIXED
    // regardless of secondary layers.
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'MIXED'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'VERY_STRONG')
    }));

    expect(result.finalStatus).toBe('MIXED');
    expect(result.finalStrength).toBe('MIXED');
  });
});

// ---------------------------------------------------------------------------
// 5D — Timing isolation: dasha effect → timingStatus; transit is separate
// ---------------------------------------------------------------------------

describe('5D C11 timing isolation', () => {
  it.each([
    { effect: 'ACTIVATES' as const, direction: 'SUPPORT' as const, expected: 'ACTIVE' as const },
    { effect: 'PARTIALLY_ACTIVATES' as const, direction: 'SUPPORT' as const, expected: 'PARTIALLY_ACTIVE' as const },
    { effect: 'CHALLENGES' as const, direction: 'CHALLENGE' as const, expected: 'CHALLENGED' as const },
    { effect: 'DOES_NOT_ACTIVATE' as const, direction: 'NEUTRAL' as const, expected: 'NOT_ACTIVE' as const },
    { effect: 'INSUFFICIENT_DATA' as const, direction: 'UNAVAILABLE' as const, expected: 'UNKNOWN' as const }
  ])('dashaEffect $effect → timingStatus $expected', ({ effect, direction, expected }) => {
    const result = synthesizeCareerFinal({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      dashaEffect: effect,
      dashaDirection: direction
    });

    expect(result.timingStatus).toBe(expected);
  });

  it('missing dasha input → timingStatus UNKNOWN, never NOT_ACTIVE', () => {
    const result = synthesizeCareerFinal({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG'
    });

    expect(result.timingStatus).toBe('UNKNOWN');
    expect(result.dashaEffect).toBe('INSUFFICIENT_DATA');
    expect(result.dashaDirection).toBe('UNAVAILABLE');
  });

  it('adapter: production unavailable dasha shape → UNKNOWN timing, not DOES_NOT_ACTIVATE', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeUnavailableDasha(),
      timing: undefined
    }));

    // overallEffect null → adapter passes undefined → engine reports INSUFFICIENT_DATA/UNKNOWN.
    expect(result.dashaEffect).toBe('INSUFFICIENT_DATA');
    expect(result.dashaDirection).toBe('UNAVAILABLE');
    expect(result.timingStatus).toBe('UNKNOWN');
    expect(result.timingStatus).not.toBe('NOT_ACTIVE');
    expect(result.dashaResolutionStatus).toBe('UNAVAILABLE');
  });

  it('adapter: missing timing → transitDirection UNAVAILABLE and no transit pressure', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG'),
      timing: undefined
    }));

    expect(result.transitDirection).toBe('UNAVAILABLE');
    expect(result.timingStatus).toBe('ACTIVE');
    expect(result.currentPressure).toBe('NONE');
  });

  it('adapter: transit CHALLENGES → PARTIALLY_ACTIVE timing, never CHALLENGED by transit alone', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'STRONG'),
      timing: makeMinimalTiming('CHALLENGES')
    }));

    expect(result.transitDirection).toBe('CHALLENGE');
    expect(result.timingStatus).toBe('PARTIALLY_ACTIVE');
    expect(result.currentPressure).toBe('LOW');
  });

  it('adapter: dasha hierarchy overrides divergent top-level overall fields', () => {
    // Top-level says ACTIVATES/SUPPORT but the canonical hierarchy says
    // CHALLENGES/CHALLENGE — the hierarchy is authoritative (C11-INV-02).
    const dasha = Object.freeze({
      ...makeMinimalDasha('SUPPORT', makeHierarchy('CHALLENGES', 'CHALLENGE', 'STRONG', 'CHALLENGES', 'CHALLENGE')),
      overallEffect: 'ACTIVATES' as const,
      overallDirection: 'SUPPORT' as const
    });
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha
    }));

    expect(result.dashaEffect).toBe('CHALLENGES');
    expect(result.dashaDirection).toBe('CHALLENGE');
    expect(result.timingStatus).toBe('CHALLENGED');
    expect(result.finalDirection).toBe('SUPPORT');
  });
});

// ---------------------------------------------------------------------------
// 5E — Conflicts: diagnostic only, deterministic, never set final direction
// ---------------------------------------------------------------------------

describe('5E C11 conflicts', () => {
  it('emits D10 then DASHA conflicts in deterministic order with valid evidenceIds', () => {
    const d10Evidence = Object.freeze({
      identityKey: 'd10-conflict-ev',
      id: 'd10-conflict-occ',
      role: 'PRIMARY' as const,
      direction: 'CHALLENGE' as const,
      d10Effect: 'WEAKENS' as const,
      d10Strength: 'STRONG' as const,
      weight: 5,
      statement: 'D10 challenge.',
      sourceIds: Object.freeze(['d10-src-1']),
      provenance: Object.freeze({
        source: 'C10_D10' as const,
        ruleIds: Object.freeze(['d10-rule-1']),
        sourceIds: Object.freeze(['d10-src-1']),
        natalRootIds: Object.freeze([])
      })
    });
    const dashaEvidence = Object.freeze({
      identityKey: 'dasha-conflict-ev',
      id: 'dasha-conflict-occ',
      level: 'MD' as const,
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER' as const,
      effect: 'CHALLENGES' as const,
      direction: 'CHALLENGE' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha challenge.',
      sourceIds: Object.freeze(['dasha-src-1']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([])
      })
    });

    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('CHALLENGE', makeHierarchy('CHALLENGES', 'CHALLENGE', 'STRONG', 'CHALLENGES', 'CHALLENGE'), [dashaEvidence]),
      d10: makeMinimalD10('CHALLENGE', 'STRONG', [d10Evidence])
    }));

    expect(result.conflicts.map(c => c.source)).toEqual(['D10', 'DASHA']);
    const [d10Conflict, dashaConflict] = result.conflicts;
    expect(d10Conflict.severity).toBe('HIGH');
    expect(d10Conflict.direction).toBe('CHALLENGE');
    expect(dashaConflict.severity).toBe('MODERATE');
    expect(dashaConflict.direction).toBe('CHALLENGE');

    // Every conflict evidenceId resolves inside the merged C11 evidenceIds.
    const evidenceIdSet = new Set(result.evidenceIds);
    for (const conflict of result.conflicts) {
      for (const id of conflict.evidenceIds) {
        expect(evidenceIdSet.has(id)).toBe(true);
      }
    }
    expect(d10Conflict.evidenceIds).toContain('d10-conflict-ev');
    expect(dashaConflict.evidenceIds).toContain('dasha-conflict-ev');

    // Conflicts never set final direction: natal SUPPORT survives both challenges.
    expect(result.finalDirection).toBe('SUPPORT');
    expect(result.finalStatus).toBe('SUPPORTED');
  });

  it.each([
    { strength: 'VERY_STRONG' as const, expected: 'HIGH' as const },
    { strength: 'STRONG' as const, expected: 'HIGH' as const },
    { strength: 'MODERATE' as const, expected: 'MODERATE' as const },
    { strength: 'WEAK' as const, expected: 'LOW' as const },
    { strength: 'VERY_WEAK' as const, expected: 'LOW' as const },
    { strength: 'UNDETERMINED' as const, expected: 'LOW' as const }
  ])('D10 CHALLENGE severity for d10Strength $strength → $expected', ({ strength, expected }) => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('CHALLENGE', strength)
    }));

    const d10Conflict = result.conflicts.find(c => c.source === 'D10');
    expect(d10Conflict?.severity).toBe(expected);
  });

  it('natal CHALLENGE + D10 SUPPORT + Dasha SUPPORT → SUPPORT-direction conflicts', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('CHALLENGE', 'STRONG'),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('SUPPORT', 'MODERATE')
    }));

    expect(result.conflicts.map(c => `${c.source}:${c.direction}:${c.severity}`)).toEqual([
      'D10:SUPPORT:MODERATE',
      'DASHA:SUPPORT:MODERATE'
    ]);
    // Conflicts do not soften the natal challenge.
    expect(result.finalStatus).toBe('CHALLENGED');
    expect(result.finalDirection).toBe('CHALLENGE');
  });

  it('missing secondary layers never create conflicts', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression(),
      dasha: makeUnavailableDasha(),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      timing: undefined
    }));

    expect(result.conflicts).toEqual([]);
  });

  it('engine: injected conflicts affect confidence only, never direction or status', () => {
    const base: CareerFinalSynthesisInput = {
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      dashaEffect: 'ACTIVATES',
      dashaDirection: 'SUPPORT',
      d10Direction: 'SUPPORT',
      d10Strength: 'STRONG',
      evidenceIds: ['ev-1'],
      sourceIds: ['src-1'],
      ruleIds: ['rule-1']
    };
    const conflict: CareerFinalConflict = Object.freeze({
      source: 'D10',
      direction: 'CHALLENGE',
      severity: 'HIGH',
      evidenceIds: Object.freeze(['ev-1']),
      statement: 'Injected conflict.'
    });

    const withoutConflict = synthesizeCareerFinal(base);
    const withConflict = synthesizeCareerFinal({ ...base, conflicts: [conflict] });

    expect(withConflict.finalStatus).toBe(withoutConflict.finalStatus);
    expect(withConflict.finalDirection).toBe(withoutConflict.finalDirection);
    expect(withConflict.finalStrength).toBe(withoutConflict.finalStrength);
    expect(withConflict.natalDirection).toBe(withoutConflict.natalDirection);
    expect(withConflict.conflicts).toEqual([conflict]);
    // HIGH-severity conflict caps confidence at LOW.
    expect(withConflict.confidence).toBe('LOW');
    expect(withoutConflict.confidence).not.toBe('LOW');
  });
});

// ---------------------------------------------------------------------------
// 5F — Confidence: coverage/quality/provenance independent of strength
// ---------------------------------------------------------------------------

describe('5F C11 confidence independence', () => {
  it('strong natal + missing D10 keeps strength but drops coverage to PARTIAL', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-ev-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT')),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    expect(result.finalStrength).toBe('STRONG');
    expect(result.confidenceCoverage.status).toBe('PARTIAL');
    expect(result.confidenceCoverage.missingSupportingLayers).toContain('D10');
    expect(result.confidence).not.toBe('HIGH');
  });

  it('two missing supporting layers cap confidence at LOW while strength is unchanged', () => {
    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG'),
      expression: makeMinimalExpression(),
      dasha: makeUnavailableDasha(),
      d10: makeMinimalD10('UNAVAILABLE', 'UNDETERMINED'),
      timing: makeMinimalTiming('SUPPORTS')
    }));

    expect(result.finalStrength).toBe('STRONG');
    expect(result.confidenceCoverage.status).toBe('PARTIAL');
    expect(result.confidenceCoverage.missingSupportingLayers).toEqual(
      expect.arrayContaining(['DASHA', 'D10', 'EXPRESSION'])
    );
    expect(result.confidence).toBe('LOW');
  });

  it('evidenceQuality undefined + complete provenance → HIGH-quality fallback (G01 finding)', () => {
    // Reuses the earlier C11 golden fix: when the producer does not supply an
    // explicit evidenceQuality, complete provenance falls back to HIGH quality
    // rather than silently degrading.
    const result = synthesizeCareerFinal({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionDirection: 'SUPPORTED',
      expressionStrength: 'STRONG',
      dashaEffect: 'ACTIVATES',
      dashaDirection: 'SUPPORT',
      d10Direction: 'SUPPORT',
      d10Strength: 'STRONG',
      availableEvidenceIdentities: ['ev-1', 'ev-2'],
      evidenceIds: ['ev-1', 'ev-2'],
      sourceIds: ['src-1'],
      ruleIds: ['rule-1']
    });

    expect(result.confidenceCoverage.provenance).toBe('COMPLETE');
    expect(result.confidenceCoverage.quality).toBe('HIGH');
    expect(result.confidence).toBe('HIGH');
    expect(result.finalStrength).toBe('STRONG');
  });

  it('evidenceQuality undefined + partial provenance → MEDIUM quality fallback', () => {
    const result = synthesizeCareerFinal({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionDirection: 'SUPPORTED',
      expressionStrength: 'STRONG',
      dashaEffect: 'ACTIVATES',
      dashaDirection: 'SUPPORT',
      d10Direction: 'SUPPORT',
      d10Strength: 'STRONG',
      evidenceIds: ['ev-1']
      // sourceIds/ruleIds absent → provenance PARTIAL → quality MEDIUM
    });

    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
    expect(result.confidenceCoverage.quality).toBe('MEDIUM');
    expect(result.confidence).toBe('MEDIUM');
  });

  it('supplied evidenceQuality HIGH does not override PARTIAL provenance cap', () => {
    const result = synthesizeCareerFinal({
      natalDirection: 'SUPPORT',
      natalStrength: 'STRONG',
      expressionDirection: 'SUPPORTED',
      expressionStrength: 'STRONG',
      dashaEffect: 'ACTIVATES',
      dashaDirection: 'SUPPORT',
      d10Direction: 'SUPPORT',
      d10Strength: 'STRONG',
      evidenceQuality: 'HIGH',
      evidenceIds: ['ev-1']
    });

    // Quality reports the supplied assessment...
    expect(result.confidenceCoverage.quality).toBe('HIGH');
    expect(result.confidenceCoverage.provenance).toBe('PARTIAL');
    // ...but confidence is still capped by the provenance policy.
    expect(result.confidence).toBe('MEDIUM');
    expect(result.finalStrength).toBe('STRONG');
  });

  it('missing natal layer → coverage INSUFFICIENT and confidence LOW regardless of strength fields', () => {
    const result = synthesizeCareerFinal({
      natalDirection: 'UNAVAILABLE',
      natalStrength: 'UNDETERMINED',
      dashaEffect: 'ACTIVATES',
      dashaDirection: 'SUPPORT',
      evidenceIds: ['ev-1'],
      sourceIds: ['src-1'],
      ruleIds: ['rule-1']
    });

    expect(result.confidenceCoverage.status).toBe('INSUFFICIENT');
    expect(result.confidenceCoverage.missingRequiredLayers).toContain('NATAL');
    expect(result.confidence).toBe('LOW');
    expect(result.finalStatus).toBe('INSUFFICIENT_DATA');
  });
});

// ---------------------------------------------------------------------------
// 5G — Evidence identity: semantic identityKeys, distinct provenance arrays
// ---------------------------------------------------------------------------

describe('5G C11 evidence identity', () => {
  it('evidenceIds carry semantic identityKeys, never occurrence IDs', () => {
    const natalEvidence: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'natal-semantic-1',
      evidenceId: 'natal-occurrence-1',
      ruleId: 'natal-rule-1',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 5,
      statement: 'Natal semantic evidence.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['natal-src-1'])
    });
    const dashaEvidence = Object.freeze({
      identityKey: 'dasha-semantic-1',
      id: 'dasha-occurrence-1',
      level: 'MD' as const,
      planet: Planet.SATURN,
      role: 'PRIMARY_DRIVER' as const,
      effect: 'ACTIVATES' as const,
      direction: 'SUPPORT' as const,
      strength: 'STRONG' as const,
      statement: 'Dasha semantic evidence.',
      sourceIds: Object.freeze(['dasha-src-1']),
      provenance: Object.freeze({
        source: 'C9_DASHA' as const,
        activationLevel: 'MD' as const,
        natalRootIds: Object.freeze([]),
        ruleIds: Object.freeze(['dasha-rule-1'])
      })
    });
    const d10Evidence = Object.freeze({
      identityKey: 'd10-semantic-1',
      id: 'd10-occurrence-1',
      role: 'PRIMARY' as const,
      direction: 'SUPPORT' as const,
      d10Effect: 'REINFORCES' as const,
      d10Strength: 'STRONG' as const,
      weight: 5,
      statement: 'D10 semantic evidence.',
      sourceIds: Object.freeze(['d10-src-1']),
      provenance: Object.freeze({
        source: 'C10_D10' as const,
        ruleIds: Object.freeze(['d10-rule-1']),
        sourceIds: Object.freeze(['d10-src-1']),
        natalRootIds: Object.freeze([])
      })
    });

    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', [natalEvidence]),
      expression: makeMinimalExpression([makeExpression('EMPLOYMENT', 'SUPPORTED', 'STRONG', ['expr-semantic-1'])]),
      dasha: makeMinimalDasha('SUPPORT', makeHierarchy('ACTIVATES', 'SUPPORT'), [dashaEvidence]),
      d10: makeMinimalD10('SUPPORT', 'STRONG', [d10Evidence])
    }));

    // Semantic identityKeys are present.
    expect(result.evidenceIds).toEqual(expect.arrayContaining([
      'natal-semantic-1',
      'dasha-semantic-1',
      'd10-semantic-1',
      'expr-semantic-1'
    ]));

    // Occurrence IDs are never emitted as semantic identity.
    expect(result.evidenceIds).not.toContain('natal-occurrence-1');
    expect(result.evidenceIds).not.toContain('dasha-occurrence-1');
    expect(result.evidenceIds).not.toContain('d10-occurrence-1');

    // evidenceIds / sourceIds / ruleIds remain distinct contracts.
    expect(result.sourceIds).toEqual(expect.arrayContaining([
      'natal-src-1', 'dasha-src-1', 'd10-src-1'
    ]));
    expect(result.ruleIds).toEqual(expect.arrayContaining([
      'natal-rule-1', 'dasha-rule-1', 'd10-rule-1'
    ]));
    expect(result.evidenceIds).not.toContain('natal-src-1');
    expect(result.sourceIds).not.toContain('natal-semantic-1');

    // Deterministic: sorted and deduplicated.
    expect(result.evidenceIds).toEqual([...result.evidenceIds].sort((a, b) => a.localeCompare(b)));
    expect(new Set(result.evidenceIds).size).toBe(result.evidenceIds.length);
  });

  it('duplicate semantic identityKeys collapse to a single C11 evidenceId', () => {
    const dupA: WeightedReasoningEvidence = Object.freeze({
      identityKey: 'shared-semantic',
      evidenceId: 'occ-a',
      ruleId: 'rule-a',
      layer: 'PRIMARY_PROMISE',
      direction: 'SUPPORT',
      strength: 'STRONG',
      priority: 1,
      weight: 5,
      statement: 'A.',
      relatedEvidenceIds: Object.freeze([]),
      sourceIds: Object.freeze(['src-a'])
    });
    const dupB: WeightedReasoningEvidence = Object.freeze({
      ...dupA,
      evidenceId: 'occ-b',
      sourceIds: Object.freeze(['src-b'])
    });

    const result = buildCareerFinalAnalysis(makeInput({
      natal: makeMinimalNatal('SUPPORT', 'STRONG', [dupA, dupB])
    }));

    expect(result.evidenceIds.filter(id => id === 'shared-semantic')).toHaveLength(1);
  });
});
