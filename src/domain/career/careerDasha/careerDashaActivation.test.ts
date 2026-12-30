import {
  resolveCareerDashaActivation
} from './careerDashaActivation';

import {
  assertDeepFrozen,
  createCanonicalEvidenceKey,
  hasQualifiedCareerAspectEligibility,
  resolveCareerDashaStrength
} from './careerDashaActivationRules';

import type {
  CareerDashaActivationContext,
  CareerDashaPlanetContext,
  CareerDashaTiming
} from './careerDashaActivationTypes';
import type { CareerDashaLinkageAssessment } from './careerDashaLinkageTypes';

import {
  Planet
} from '../../../types';
import { assessDashaLordRelationship } from '../../reasoning/dashaRelationshipAssessment';
import { buildDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';

import type {
  CareerPlanetRelevance,
  CareerPlanetRole,
  CareerHouseAspectDetail
} from '../careerPlanetaryRelevance';

import type {
  CareerPlanetaryCondition
} from '../careerPlanetaryCondition';

import type {
  CareerExpression,
  CareerExpressionDirection
} from '../careerExpression';

import type {
  CareerStructuralDirection,
  CareerStructuralStrength
} from '../careerStructuralReasoning';

import type {
  CareerManifestationMode
} from '../careerTypes';

function makeContext(
  overrides: Partial<CareerDashaActivationContext> = {}
): CareerDashaActivationContext {
  return Object.freeze({
    structuralDirection: 'SUPPORT',
    structuralStrength: 'STRONG',
    structuralPrimarySupport: 5,
    structuralPrimaryChallenge: 0,
    planetContexts: Object.freeze([]),
    mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
    adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
    pdTiming: makeTiming(Planet.MERCURY, '2020-01-01', '2021-01-01'),
    ...overrides
  });
}

function makeTiming(
  planet: Planet,
  start: string,
  end: string
): CareerDashaTiming {
  return Object.freeze({
    planet,
    start,
    end
  });
}

function makePlanet(
  planet: Planet,
  relevance: CareerPlanetRelevance = 'PRIMARY',
  roles: readonly CareerPlanetRole[] = Object.freeze(['CAREER_LORD']),
  condition: CareerPlanetaryCondition = 'STRONG',
  expressions: readonly CareerExpression[] = Object.freeze([])
): CareerDashaPlanetContext {
  return Object.freeze({
    planet,
    relevance,
    roles,
    condition,
    expressionAnalysisStatus: 'EXECUTED',
    expressions: Object.freeze(expressions.map(expression => Object.freeze({
      ...expression, evidence: Object.freeze(expression.evidence.map(item => Object.freeze({
        ...item, planets: item.planets.length > 0 ? item.planets : Object.freeze([planet])
      })))
    }))),
    relatedHouses: Object.freeze([10]),
    relatedPlanets: Object.freeze([])
  });
}

function makeExpression(
  mode: CareerManifestationMode,
  direction: CareerExpressionDirection = 'SUPPORTED',
  evidenceIds: readonly string[] = Object.freeze([])
): CareerExpression {
  const evidence = evidenceIds.map(id =>
    Object.freeze({
      id,
      mode,
      role: 'PLANETARY' as const,
      statement: `${mode} evidence.`,
      weight: 1,
      planets: Object.freeze([]),
      houses: Object.freeze([])
    })
  );

  return Object.freeze({
    mode,
    direction,
    strength: 'STRONG',
    evidence: Object.freeze(evidence),
    supportingEvidenceIds: evidenceIds,
    statement: `${mode} expression.`,
    conditional: direction === 'CONDITIONAL'
  });
}

function makeActivation(
  level: string,
  planet: Planet,
  effect: string,
  direction: string,
  strength: string
) {
  return {
    level,
    planet,
    role: expect.any(String),
    effect,
    direction,
    strength,
    evidence: expect.any(Array),
    statement: expect.any(String),
    start: expect.any(String),
    end: expect.any(String)
  };
}

describe('Career Dasha Activation', () => {
  it('preserves the canonical hierarchy resolver rationale', () => {
    const result = resolveCareerDashaActivation(makeContext());

    expect(result.resolutionStatus).toBe('INSUFFICIENT_DATA');
    expect(result.rationale).toBe(
      'MD evidence is insufficient; lower levels are preserved but cannot resolve the hierarchy.'
    );
  });

  it('carries linkage assessments without changing existing activation effects', () => {
    const linkageAssessment: CareerDashaLinkageAssessment = Object.freeze({
      level: 'MD',
      planet: Planet.SATURN,
      status: 'NOT_ASSESSED',
      assessmentState: 'PARTIAL',
      evidence: Object.freeze([]),
      supportingEvidence: Object.freeze([]),
      challengingEvidence: Object.freeze([]),
      contextEvidence: Object.freeze([]),
      familyCoverage: Object.freeze([
        { family: 'C5_LORDSHIP', status: 'UNAVAILABLE' },
        { family: 'C5_OCCUPANCY', status: 'UNAVAILABLE' },
        { family: 'C5_QUALIFIED_ASPECT', status: 'UNAVAILABLE' },
        { family: 'C5_YOGA', status: 'UNAVAILABLE' },
        { family: 'C5_NATURAL_KARAKA', status: 'UNAVAILABLE' },
        { family: 'C4_CAREER_RELATIONSHIP', status: 'UNAVAILABLE' },
        { family: 'C7_LORD_RELATIONSHIP', status: 'UNAVAILABLE' },
        { family: 'C8_EXPRESSION_CONTEXT', status: 'UNAVAILABLE' }
      ] as const),
      diagnostics: Object.freeze(['CAREER_LINKAGE_RULE_APPROVAL_PENDING' as const])
    });
    const baseline = resolveCareerDashaActivation(makeContext());
    const withLinkage = resolveCareerDashaActivation(makeContext({
      linkageAssessments: Object.freeze([linkageAssessment])
    }));

    expect(withLinkage.linkageAssessments).toEqual([linkageAssessment]);
    expect(withLinkage.md.effect).toBe(baseline.md.effect);
    expect(withLinkage.ad.effect).toBe(baseline.ad.effect);
    expect(withLinkage.pd.effect).toBe(baseline.pd.effect);
    expect(withLinkage.overallEffect).toBe(baseline.overallEffect);
  });

  it('MODERATE + CHALLENGE strength is WEAK, never VERY_WEAK', () => {
    expect(resolveCareerDashaStrength('MODERATE', 'CHALLENGE')).toBe('WEAK');
  });

  describe('Test 1: No career promise → INSUFFICIENT_DATA', () => {
    it('returns INSUFFICIENT_DATA when structural direction is UNAVAILABLE', () => {
      const context = makeContext({
        structuralDirection: 'UNAVAILABLE',
        structuralPrimarySupport: 0,
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('INSUFFICIENT_DATA');
      expect(result.ad.effect).toBe('INSUFFICIENT_DATA');
      expect(result.pd.effect).toBe('INSUFFICIENT_DATA');
    });

    it('returns INSUFFICIENT_DATA when structural direction is CHALLENGE-only', () => {
      const context = makeContext({
        structuralDirection: 'CHALLENGE',
        structuralPrimarySupport: 0,
        structuralPrimaryChallenge: 5,
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('INSUFFICIENT_DATA');
    });
  });

  describe('Test 2: Primary lord activates', () => {
    it('ACTIVATES when PRIMARY lord with STRONG condition and SUPPORTED expressions', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.direction).toBe('SUPPORT');
      expect(result.md.strength).toBe('VERY_STRONG');
    });
  });

  describe('Test 3: Natural Karaka alone does NOT activate (golden C6 guardrail)', () => {
    it('does NOT activate when planet has only NATURAL_KARAKA role', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'SECONDARY',
            Object.freeze(['NATURAL_KARAKA']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      // Assessed but not career-relevant: NEUTRAL direction with a real
      // strength derived from condition — UNAVAILABLE is reserved for
      // unassessed condition evidence.
      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.strength).toBe('MODERATE');
    });

    it('INSUFFICIENT_DATA when only NATURAL_KARAKA with no career promise', () => {
      const context = makeContext({
        structuralDirection: 'NEUTRAL',
        structuralPrimarySupport: 0,
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'SECONDARY',
            Object.freeze(['NATURAL_KARAKA']),
            'STRONG'
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('INSUFFICIENT_DATA');
    });
  });

  describe('Test 4: Challenging relevant planet → CHALLENGES', () => {
    it('CHALLENGES when PRIMARY lord with WEAK/AFFLICTED condition', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('CHALLENGES');
      expect(result.md.direction).toBe('CHALLENGE');
      expect(result.md.strength).toBe('VERY_WEAK');
    });
  });

  describe('Test 5: unsupported MD activation + AD challenge remains unresolved', () => {
    it('does not apply an unapproved MD ACTIVATES + AD CHALLENGES row', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.MARS,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        adTiming: makeTiming(Planet.MARS, '2020-01-01', '2022-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.ad.effect).toBe('CHALLENGES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.overallDirection).toBe('UNAVAILABLE');
      expect(result.dominantLevel).toBe('NONE');
    });
  });

  describe('Test 6: relationship-qualified MD challenge + AD support', () => {
    it('resolves bounded partial activation when the supplied relationship is favourable', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
        relationshipAssessment: assessDashaLordRelationship({
          mdPlanet: Planet.SATURN,
          adPlanet: Planet.JUPITER,
          mdLordHouse: 1,
          adLordHouse: 4,
          positionCompleteness: 'COMPLETE',
          sourceEvidenceIds: ['MD_POSITION', 'AD_POSITION']
        })
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('CHALLENGES');
      expect(result.ad.effect).toBe('ACTIVATES');
      expect(result.overallEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.overallDirection).toBe('MIXED');
      expect(result.resolutionStatus).toBe('RESOLVED');
      expect(result.dominantLevel).toBe('AD');
    });
  });

  describe('Test 7: MD+AD support compatibility baseline', () => {
    it('leaves the unapproved MD ACTIVATES + AD ACTIVATES row unresolved', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ]),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.ad.effect).toBe('ACTIVATES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.overallDirection).toBe('UNAVAILABLE');
      expect(result.overallStrength).toBe('UNDETERMINED');
      expect(result.dominantLevel).toBe('NONE');
    });
  });

  describe('Test 8: unsupported MD activation remains unresolved despite lower-level evidence', () => {
    it('preserves PD challenge without applying an unapproved MD/AD row', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.MARS,
            'SUPPORTING',
            Object.freeze(['SUPPORTING_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2020-01-01', '2021-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.ad.effect).toBe('ACTIVATES');
      expect(result.pd.effect).toBe('CHALLENGES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.overallDirection).toBe('UNAVAILABLE');
      expect(result.dominantLevel).toBe('NONE');
    });
  });

  describe('Test 9: Missing planet context → INSUFFICIENT_DATA/UNAVAILABLE', () => {
    it('returns INSUFFICIENT_DATA when planet context is missing', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('INSUFFICIENT_DATA');
      expect(result.md.direction).toBe('UNAVAILABLE');
      expect(result.md.strength).toBe('UNDETERMINED');
      expect(result.diagnosticTrace?.levels[0]).toMatchObject({
        level: 'MD',
        contextResolved: false,
        direction: 'UNAVAILABLE',
        effect: 'INSUFFICIENT_DATA'
      });
    });

    it('preserves period identity on both resolved and unresolved activation paths', () => {
      const mdPeriodId = buildDashaPeriodId(
        'MAHADASHA',
        Planet.SATURN,
        '2020-01-01T00:00:00.000Z',
        '2025-01-01T00:00:00.000Z'
      );
      const adPeriodId = buildDashaPeriodId(
        'ANTARDASHA',
        Planet.JUPITER,
        '2020-01-01T00:00:00.000Z',
        '2022-01-01T00:00:00.000Z'
      );
      const pdPeriodId = buildDashaPeriodId(
        'PRATYANTARDASHA',
        Planet.MERCURY,
        '2020-01-01T00:00:00.000Z',
        '2021-01-01T00:00:00.000Z'
      );
      const timings = {
        mdTiming: Object.freeze({
          ...makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
          periodId: mdPeriodId
        }),
        adTiming: Object.freeze({
          ...makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
          periodId: adPeriodId,
          parentPeriodId: mdPeriodId
        }),
        pdTiming: Object.freeze({
          ...makeTiming(Planet.MERCURY, '2020-01-01', '2021-01-01'),
          periodId: pdPeriodId,
          parentPeriodId: adPeriodId
        })
      };

      const unresolved = resolveCareerDashaActivation(makeContext(timings));
      expect(unresolved.md.periodId).toBe(mdPeriodId);
      expect(unresolved.md).not.toHaveProperty('parentPeriodId');
      expect(unresolved.ad).toMatchObject({
        periodId: adPeriodId,
        parentPeriodId: mdPeriodId
      });
      expect(unresolved.pd).toMatchObject({
        periodId: pdPeriodId,
        parentPeriodId: adPeriodId
      });

      const resolved = resolveCareerDashaActivation(makeContext({
        ...timings,
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN),
          makePlanet(Planet.JUPITER),
          makePlanet(Planet.MERCURY)
        ])
      }));
      expect(resolved.md.periodId).toBe(mdPeriodId);
      expect(resolved.md).not.toHaveProperty('parentPeriodId');
      expect(resolved.ad).toMatchObject({
        periodId: adPeriodId,
        parentPeriodId: mdPeriodId
      });
      expect(resolved.pd).toMatchObject({
        periodId: pdPeriodId,
        parentPeriodId: adPeriodId
      });
    });
  });

  it('keeps INSUFFICIENT_DATA conditions unavailable rather than neutral or challenging', () => {
    const result = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'INSUFFICIENT_DATA')
      ])
    }));

    expect(result.md.direction).toBe('UNAVAILABLE');
    expect(result.md.effect).not.toBe('CHALLENGES');
    expect(result.md.effect).not.toBe('ACTIVATES');
    expect(result.md.conditionAssessment).toBe('UNAVAILABLE');
  });

  it('uses a partially assessed condition and records that affliction was not assessed', () => {
    const planetContext = Object.freeze({
      ...makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG'),
      conditionAssessment: 'PARTIAL' as const,
      afflictionAssessed: false
    });
    const result = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([planetContext])
    }));

    expect(result.md.direction).toBe('SUPPORT');
    expect(result.md.effect).toBe('ACTIVATES');
    expect(result.md.statement).toContain('Affliction was not assessed');
    expect(result.md.evidence.find(item => item.role === 'PLANETARY_CONDITION')?.statement)
      .toContain('(partially assessed; affliction not evaluated)');
    expect(result.diagnosticTrace?.levels[0]).toMatchObject({
      contextResolved: true,
      conditionAssessment: 'PARTIAL',
      afflictionAssessed: false,
      direction: 'SUPPORT',
      effect: 'ACTIVATES'
    });
  });

  it('defaults absent condition assessment metadata to unavailable and affliction-not-assessed', () => {
    const result = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
      ])
    }));

    expect(result.md.conditionAssessment).toBe('UNAVAILABLE');
    expect(result.md.afflictionAssessed).toBe(false);
    expect(result.md.statement).toContain('Affliction was not assessed');
    expect(result.diagnosticTrace?.levels[0]).toMatchObject({
      conditionAssessment: 'UNAVAILABLE',
      afflictionAssessed: false
    });
  });

  it('keeps diagnostic condition metadata identical to the resolved level result', () => {
    const result = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([
        Object.freeze({
          ...makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG'),
          conditionAssessment: 'PARTIAL' as const,
          afflictionAssessed: false
        })
      ])
    }));
    const diagnostic = result.diagnosticTrace?.levels[0];

    expect(diagnostic?.conditionAssessment).toBe(result.md.conditionAssessment);
    expect(diagnostic?.afflictionAssessed).toBe(result.md.afflictionAssessed);
  });

  it('preserves partial versus full condition assessment for the same weak-condition challenge', () => {
    const partialPlanet = Object.freeze({
      ...makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'WEAK'),
      conditionAssessment: 'PARTIAL' as const,
      afflictionAssessed: false
    });
    const fullPlanet = Object.freeze({
      ...makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'WEAK'),
      conditionAssessment: 'FULL' as const,
      afflictionAssessed: true
    });
    const partialResult = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([partialPlanet])
    }));
    const fullResult = resolveCareerDashaActivation(makeContext({
      planetContexts: Object.freeze([fullPlanet])
    }));
    const partial = partialResult.md;
    const full = fullResult.md;
    const partialConditionEvidence = partial.evidence.find(item => item.role === 'PLANETARY_CONDITION');
    const fullConditionEvidence = full.evidence.find(item => item.role === 'PLANETARY_CONDITION');

    expect(partial.direction).toBe('CHALLENGE');
    expect(partial.effect).toBe('CHALLENGES');
    expect(partial.conditionAssessment).toBe('PARTIAL');
    expect(partialResult.conditionAssessment).toBe('PARTIAL');
    expect(partialResult.diagnostics).toContain('C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT');
    expect(partial.afflictionAssessed).toBe(false);
    expect(partial.diagnostics).toContain('C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT');
    expect(full.direction).toBe(partial.direction);
    expect(full.effect).toBe(partial.effect);
    expect(full.conditionAssessment).toBe('FULL');
    expect(fullResult.conditionAssessment).toBe('FULL');
    expect(full.diagnostics).not.toContain('C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT');
    expect(partialConditionEvidence?.statement)
      .toBe('Planet SATURN has weak condition (partially assessed; affliction not evaluated).');
    expect(fullConditionEvidence?.statement)
      .toBe('Planet SATURN has weak condition (fully assessed).');
  });

  describe('Test 10: Only C8 expressions activate', () => {
    it('only activates based on C8-established expressions', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', ['c8-expression-evidence'])])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.evidence.some(e => e.role === 'EXPRESSION')).toBe(true);
      expect(result.md.expressionEvidenceCount).toBe(1);
      expect(result.md.evidenceBasis).toBe('CONDITION_RELEVANCE_AND_C8_EXPRESSION');
    });
  });

  describe('Test 11: CONDITIONAL stays conditional', () => {
    it('CONDITIONAL expression does not upgrade to full support', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'MODERATE',
            Object.freeze([makeExpression('MANAGEMENT', 'CONDITIONAL')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('PARTIALLY_ACTIVATES');
      expect(result.md.direction).toBe('SUPPORT');
    });
  });

  describe('Test 12: Deterministic ordering (toEqual on repeat)', () => {
    it('produces identical results on repeated calls', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ])
      });

      const result1 = resolveCareerDashaActivation(context);
      const result2 = resolveCareerDashaActivation(context);

      expect(result1).toEqual(result2);
    });
  });

  describe('Test 13: Frozen outputs', () => {
    it('returns frozen objects', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.md)).toBe(true);
      expect(Object.isFrozen(result.ad)).toBe(true);
      expect(Object.isFrozen(result.pd)).toBe(true);
      expect(Object.isFrozen(result.md.evidence)).toBe(true);
    });
  });

  describe('Test 14: Canonical Dasha dates preserved', () => {
    it('preserves canonical Dasha start/end dates verbatim', () => {
      const startDate = '2020-01-01';
      const endDate = '2025-01-01';

      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ]),
        mdTiming: makeTiming(Planet.SATURN, startDate, endDate)
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.start).toBe(startDate);
      expect(result.md.end).toBe(endDate);
    });
  });

  describe('Test 15: Changing MD planet changes result', () => {
    it('different MD planet produces different activation', () => {
      const context1 = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01')
      });

      const context2 = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01')
      });

      const result1 = resolveCareerDashaActivation(context1);
      const result2 = resolveCareerDashaActivation(context2);

      expect(result1.md.planet).toBe(Planet.SATURN);
      expect(result2.md.planet).toBe(Planet.JUPITER);
      expect(result1.md.effect).not.toBe(result2.md.effect);
    });
  });

  describe('Test 16: Canonical hierarchy invariants', () => {
    it('MD ACTIVATES + AD CHALLENGES remains NOT_ASSESSED pending approval', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.MARS,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        adTiming: makeTiming(Planet.MARS, '2020-01-01', '2022-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.ad.effect).toBe('CHALLENGES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.dominantLevel).toBe('NONE');
    });

    it('MD CHALLENGES + AD ACTIVATES requires an explicit relationship assessment', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('CHALLENGES');
      expect(result.ad.effect).toBe('ACTIVATES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('UNAVAILABLE');
      expect(result.dominantLevel).toBe('NONE');
    });

    it('MD ACTIVATES + AD ACTIVATES + PD CHALLENGES remains unresolved', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          ),
          makePlanet(
            Planet.MARS,
            'SUPPORTING',
            Object.freeze(['SUPPORTING_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ]),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2020-01-01', '2021-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.ad.effect).toBe('ACTIVATES');
      expect(result.pd.effect).toBe('CHALLENGES');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.dominantLevel).toBe('NONE');
    });
  });

  describe('Test 17: MD ACTIVATES compatibility baseline', () => {
    it('preserves the level assessment without approving the unresolved hierarchy row', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([]) // No C8 expressions
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.direction).toBe('SUPPORT');
      expect(result.overallEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.md.diagnostics).not.toContain(
        'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
      );
    });

    it('does not use the empty-expression fallback when C8 analysis is unavailable', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          Object.freeze({
            ...makePlanet(
              Planet.SATURN,
              'PRIMARY',
              Object.freeze(['CAREER_LORD']),
              'STRONG',
              Object.freeze([])
            ),
            expressionAnalysisStatus: 'UNAVAILABLE' as const
          })
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.md.diagnostics).toContain(
        'C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE'
      );
      expect(result.diagnosticTrace?.levels[0]).toMatchObject({
        expressionAnalysisStatus: 'UNAVAILABLE'
      });
    });
  });

  describe('Test 18: P2-08B Golden Tests - Evidence IDs and Deep Freeze', () => {
    it('active is false when effect is INSUFFICIENT_DATA', () => {
      const context = makeContext({
        structuralDirection: 'UNAVAILABLE',
        structuralPrimarySupport: 0,
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.active).toBe(false);
      // activatedPromiseEvidenceIds is empty when structural direction is UNAVAILABLE
      expect(result.md.activatedPromiseEvidenceIds).toEqual(Object.freeze([]));
      expect(result.md.challengedPromiseEvidenceIds).toEqual(Object.freeze([]));
      expect(result.md.expressionEvidenceIds).toEqual(Object.freeze([]));
    });

    it('active is true when planet activates career promise', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', Object.freeze(['expr1']))])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.active).toBe(true);
      expect(result.md.activatedPromiseEvidenceIds.length).toBeGreaterThan(0);
      // expressionEvidenceIds contains canonical evidence keys for EXPRESSION rows, not raw C8 IDs
      expect(result.md.expressionEvidenceIds.length).toBeGreaterThan(0);
    });

    it('expressionEvidenceIds carries canonical EXPRESSION evidence keys', () => {
      const exprIds = Object.freeze(['expr_a', 'expr_b', 'expr_c']);
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', exprIds)])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      // expressionEvidenceIds contains canonical evidence keys for EXPRESSION rows
      expect(result.md.expressionEvidenceIds.length).toBeGreaterThan(0);
      // The EXPRESSION evidence row itself contains the raw C8 IDs in its expressionEvidenceIds field
      const exprEvidence = result.md.evidence.find(e => e.role === 'EXPRESSION');
      expect(exprEvidence).toBeDefined();
      expect(exprEvidence?.expressionEvidenceIds).toEqual(expect.arrayContaining(['expr_a', 'expr_b', 'expr_c']));
    });

    it('CONDITIONAL expression never produces ACTIVATES effect (§25 invariant)', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'MODERATE',
            Object.freeze([makeExpression('MANAGEMENT', 'CONDITIONAL')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).not.toBe('ACTIVATES');
      expect(result.md.effect).toBe('PARTIALLY_ACTIVATES');
    });

    it('evidence objects include new fields: level, relatedPlanetIds, relevanceEvidenceIds, conditionEvidenceIds, expressionEvidenceIds, activationRuleIds, sourceIds', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', Object.freeze(['expr1']))])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      result.md.evidence.forEach(ev => {
        expect(ev).toHaveProperty('level');
        expect(ev).toHaveProperty('relatedPlanetIds');
        expect(ev).toHaveProperty('relevanceEvidenceIds');
        expect(ev).toHaveProperty('conditionEvidenceIds');
        expect(ev).toHaveProperty('expressionEvidenceIds');
        expect(ev).toHaveProperty('activationRuleIds');
        expect(ev).toHaveProperty('sourceIds');
      });
    });

    it('canonical evidence key format is level:planet:role:direction:id', () => {
      const key = createCanonicalEvidenceKey('MD', Planet.SATURN, 'PRIMARY_DRIVER', 'SUPPORT', 'STRUCTURAL');
      expect(key).toBe('MD:SATURN:PRIMARY_DRIVER:SUPPORT:STRUCTURAL');
    });

    it('deep freeze: all objects and nested arrays are frozen', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED')])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      // Assert deep freeze using the utility function
      expect(() => assertDeepFrozen(result)).not.toThrow();
      expect(() => assertDeepFrozen(result.md)).not.toThrow();
      expect(() => assertDeepFrozen(result.md.evidence)).not.toThrow();
    });

    it('planet-evidence isolation: each planet has independent evidence', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', Object.freeze(['saturn_expr']))])
          ),
          makePlanet(
            Planet.JUPITER,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            Object.freeze([makeExpression('MANAGEMENT', 'SUPPORTED', Object.freeze(['jupiter_expr']))])
          )
        ]),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      // MD evidence should have independent expression evidence
      const mdExprEvidence = result.md.evidence.find(e => e.role === 'EXPRESSION');
      expect(mdExprEvidence).toBeDefined();
      expect(mdExprEvidence?.expressionEvidenceIds).toContain('saturn_expr');

      // AD evidence should have independent expression evidence
      const adExprEvidence = result.ad.evidence.find(e => e.role === 'EXPRESSION');
      expect(adExprEvidence).toBeDefined();
      expect(adExprEvidence?.expressionEvidenceIds).toContain('jupiter_expr');
    });

    it('MD/AD/PD independence: changing one level does not affect others', () => {
      const context1 = makeContext({
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG'),
          makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'AFFLICTED'),
          makePlanet(Planet.MARS, 'SUPPORTING', Object.freeze(['SUPPORTING_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2020-01-01', '2021-01-01')
      });

      const context2 = makeContext({
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG'),
          makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'AFFLICTED'),
          makePlanet(Planet.MARS, 'SUPPORTING', Object.freeze(['SUPPORTING_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'), // Changed MD planet
        adTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2022-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2020-01-01', '2021-01-01')
      });

      const result1 = resolveCareerDashaActivation(context1);
      const result2 = resolveCareerDashaActivation(context2);

      // MD should change
      expect(result1.md.planet).toBe(Planet.SATURN);
      expect(result2.md.planet).toBe(Planet.JUPITER);
      expect(result1.md.effect).not.toBe(result2.md.effect);

      // AD and PD should remain the same
      expect(result1.ad.planet).toBe(result2.ad.planet);
      expect(result1.ad.effect).toBe(result2.ad.effect);
      expect(result1.pd.planet).toBe(result2.pd.planet);
      expect(result1.pd.effect).toBe(result2.pd.effect);
    });

    it('AFFLICTED challenger planet populates challengedPromiseEvidenceIds', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'AFFLICTED',
            Object.freeze([])
          )
        ])
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.effect).toBe('CHALLENGES');
      expect(result.md.challengedPromiseEvidenceIds.length).toBeGreaterThan(0);
      // Verify that the PLANETARY_CONDITION evidence has direction: 'CHALLENGE'
      const conditionEvidence = result.md.evidence.find(e => e.role === 'PLANETARY_CONDITION');
      expect(conditionEvidence).toBeDefined();
      expect(conditionEvidence?.direction).toBe('CHALLENGE');
    });
  });

  describe('CW-05D — qualified career-house aspect conditional eligibility', () => {
    const QUALIFIED_BENEFIC_ASPECT = Object.freeze({
      aspectType: 'FULL_7TH',
      targetHouse: 10,
      targetPlanet: Planet.SATURN,
      houseCategory: 'PRIMARY' as const,
      qualified: true,
      sourceNature: 'NATURAL_BENEFIC' as const
    });

    function supportingPlanet(
      planet: Planet,
      careerHouseAspects?: CareerDashaPlanetContext['careerHouseAspects'],
      condition: CareerPlanetaryCondition = 'STRONG',
      careerAspectFeedAvailability: CareerDashaPlanetContext['careerAspectFeedAvailability'] = 'AVAILABLE'
    ): CareerDashaPlanetContext {
      return Object.freeze({
        ...makePlanet(planet, 'SUPPORTING', Object.freeze(['HOUSE_ASPECTOR']), condition),
        careerAspectFeedAvailability,
        ...(careerHouseAspects !== undefined ? { careerHouseAspects } : {})
      });
    }

    it('SUPPORTING + qualified benefic primary-house aspect + adequate condition → SUPPORT with CONDITIONAL_ASPECT eligibility', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT]))
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('SUPPORT');
      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.activationEligibility).toBe('CONDITIONAL_ASPECT');
      expect(result.md.diagnostics).toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
    });

    it('SUPPORTING without qualified aspects → NEUTRAL, DOES_NOT_ACTIVATE, eligibility NONE', () => {
      const context = makeContext({
        planetContexts: Object.freeze([supportingPlanet(Planet.JUPITER)]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.md.activationEligibility).toBe('NONE');
      expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
      // Same verdict at every level — eligibility is not inherited.
      expect(result.ad.direction).toBe('NEUTRAL');
      expect(result.ad.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.pd.direction).toBe('NEUTRAL');
      expect(result.pd.effect).toBe('DOES_NOT_ACTIVATE');
    });

    it('SUPPORTING + non-qualified (supporting-house) aspect → no fallback', () => {
      const supportingHouseAspect = Object.freeze({
        aspectType: 'FULL_7TH',
        targetHouse: 2,
        targetPlanet: Planet.SATURN,
        houseCategory: 'SUPPORTING' as const,
        qualified: false,
        sourceNature: 'NATURAL_BENEFIC' as const
      });
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.JUPITER, Object.freeze([supportingHouseAspect]))
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.md.activationEligibility).toBe('NONE');
    });

    it('SUPPORTING + qualified malefic aspect without functional benefic → no auto-eligibility', () => {
      const maleficAspect = Object.freeze({
        ...QUALIFIED_BENEFIC_ASPECT,
        sourceNature: 'NATURAL_MALEFIC' as const,
        functionalNature: 'MALEFIC' as const
      });
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.MARS, Object.freeze([maleficAspect]))
        ]),
        mdTiming: makeTiming(Planet.MARS, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.MARS, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.md.activationEligibility).toBe('NONE');
    });

    it('SUPPORTING + qualified malefic-natured aspect with functional BENEFIC → eligible via condition + functional nature', () => {
      const functionallyBeneficAspect = Object.freeze({
        ...QUALIFIED_BENEFIC_ASPECT,
        sourceNature: 'NATURAL_MALEFIC' as const,
        functionalNature: 'BENEFIC' as const
      });
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.MARS, Object.freeze([functionallyBeneficAspect]))
        ]),
        mdTiming: makeTiming(Planet.MARS, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.MARS, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.MARS, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('SUPPORT');
      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.activationEligibility).toBe('CONDITIONAL_ASPECT');
    });

    it('SUPPORTING + qualified aspect but WEAK condition → no SUPPORT fallback (existing CHALLENGE path)', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT]), 'WEAK')
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      // WEAK condition without supported expressions resolves through the
      // pre-existing CHALLENGE rule — the qualified-aspect fallback requires
      // adequate (STRONG/MODERATE) condition and never fires here.
      expect(result.md.direction).toBe('CHALLENGE');
      expect(result.md.effect).toBe('CHALLENGES');
      expect(result.md.activationEligibility).toBe('DIRECT');
      expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
    });

    it('PRIMARY fallback remains DIRECT — qualified-aspect marker is SUPPORTING-only', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.SATURN, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.SATURN, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('SUPPORT');
      expect(result.md.effect).toBe('ACTIVATES');
      expect(result.md.activationEligibility).toBe('DIRECT');
      expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
    });

    it('eligibility is evaluated per level — MD conditional does not leak into AD/PD', () => {
      const context = makeContext({
        planetContexts: Object.freeze([
          supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT])),
          makePlanet(Planet.SATURN, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.SATURN, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.activationEligibility).toBe('CONDITIONAL_ASPECT');
      expect(result.ad.activationEligibility).toBe('DIRECT');
      // PD re-evaluates Jupiter independently — same context, same verdict.
      expect(result.pd.activationEligibility).toBe('CONDITIONAL_ASPECT');
      expect(result.pd.diagnostics).toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
    });

    it('planet with no career connection → DOES_NOT_ACTIVATE regardless of aspect detail', () => {
      const neutral = Object.freeze({
        ...makePlanet(Planet.VENUS, 'NEUTRAL', Object.freeze([]), 'STRONG'),
        careerHouseAspects: Object.freeze([QUALIFIED_BENEFIC_ASPECT])
      });
      const context = makeContext({
        planetContexts: Object.freeze([neutral]),
        mdTiming: makeTiming(Planet.VENUS, '2020-01-01', '2025-01-01'),
        adTiming: makeTiming(Planet.VENUS, '2025-01-01', '2027-01-01'),
        pdTiming: makeTiming(Planet.VENUS, '2027-01-01', '2028-01-01')
      });

      const result = resolveCareerDashaActivation(context);

      expect(result.md.direction).toBe('NEUTRAL');
      expect(result.md.strength).toBe('MODERATE');
      expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
      expect(result.md.activationEligibility).toBe('NONE');
    });

    function makeAspect(
      overrides: Partial<CareerHouseAspectDetail> = {}
    ): CareerHouseAspectDetail {
      return Object.freeze({
        aspectType: 'FULL_7TH',
        targetHouse: 10,
        targetPlanet: Planet.SATURN,
        houseCategory: 'PRIMARY' as const,
        qualified: true,
        sourceNature: 'NATURAL_BENEFIC' as const,
        ...overrides
      });
    }

    function eligibilityFor(
      aspect: CareerHouseAspectDetail,
      condition: CareerPlanetaryCondition = 'STRONG'
    ): boolean {
      return hasQualifiedCareerAspectEligibility(
        supportingPlanet(Planet.JUPITER, Object.freeze([aspect]), condition)
      );
    }

    describe('aspect classification matrix — only resolved classifications yield eligibility', () => {
      it.each([
        ['NATURAL_BENEFIC + functional BENEFIC',
          { sourceNature: 'NATURAL_BENEFIC', naturalNature: 'BENEFIC', functionalNature: 'BENEFIC' } as const, true],
        ['NATURAL_BENEFIC with no carried functional evidence',
          { sourceNature: 'NATURAL_BENEFIC' } as const, true],
        ['NATURAL_BENEFIC contradicted by functional MALEFIC',
          { sourceNature: 'NATURAL_BENEFIC', naturalNature: 'BENEFIC', functionalNature: 'MALEFIC' } as const, false],
        ['NATURAL_BENEFIC contradicted by functional MIXED',
          { sourceNature: 'NATURAL_BENEFIC', naturalNature: 'BENEFIC', functionalNature: 'MIXED' } as const, false],
        ['FUNCTIONAL_BENEFIC + functional BENEFIC',
          { sourceNature: 'FUNCTIONAL_BENEFIC', functionalNature: 'BENEFIC' } as const, true],
        ['FUNCTIONAL_BENEFIC contradicted by natural MALEFIC',
          { sourceNature: 'FUNCTIONAL_BENEFIC', naturalNature: 'MALEFIC', functionalNature: 'BENEFIC' } as const, false],
        ['FUNCTIONAL_BENEFIC without BENEFIC functional evidence',
          { sourceNature: 'FUNCTIONAL_BENEFIC', functionalNature: 'NEUTRAL' } as const, false],
        ['FUNCTIONAL_BENEFIC with missing functional evidence',
          { sourceNature: 'FUNCTIONAL_BENEFIC' } as const, false],
        ['MIXED classification',
          { sourceNature: 'MIXED', naturalNature: 'BENEFIC', functionalNature: 'MALEFIC' } as const, false],
        ['UNASSESSED classification',
          { sourceNature: 'UNASSESSED' } as const, false],
        ['NATURAL_MALEFIC + functional BENEFIC (functional path)',
          { sourceNature: 'NATURAL_MALEFIC', naturalNature: 'MALEFIC', functionalNature: 'BENEFIC' } as const, true],
        ['NATURAL_MALEFIC + functional MALEFIC',
          { sourceNature: 'NATURAL_MALEFIC', naturalNature: 'MALEFIC', functionalNature: 'MALEFIC' } as const, false],
        ['FUNCTIONAL_MALEFIC contradicted by natural BENEFIC',
          { sourceNature: 'FUNCTIONAL_MALEFIC', naturalNature: 'BENEFIC', functionalNature: 'BENEFIC' } as const, false]
      ])('%s → eligibility %s', (_label, overrides, expected) => {
        expect(eligibilityFor(makeAspect(overrides))).toBe(expected);
      });

      it('unqualified (non-primary-house) aspect never counts even when benefic', () => {
        expect(eligibilityFor(makeAspect({ qualified: false }))).toBe(false);
      });
    });

    describe('condition evidence must be resolved before aspect eligibility counts', () => {
      it.each(['UNAVAILABLE', 'INSUFFICIENT_DATA'] as const)(
        'planet condition %s → no qualified-aspect eligibility',
        (condition) => {
          expect(eligibilityFor(makeAspect(), condition)).toBe(false);
        }
      );

      it.each(['STRONG', 'MODERATE', 'NEUTRAL', 'WEAK', 'AFFLICTED'] as const)(
        'resolved planet condition %s still resolves through the predicate (adequacy is the caller gate)',
        (condition) => {
          expect(eligibilityFor(makeAspect(), condition)).toBe(true);
        }
      );
    });

    describe('C9 fallback condition matrix (end-to-end)', () => {
      function fallbackContext(
        condition: CareerPlanetaryCondition,
        expressionAnalysisStatus: CareerDashaPlanetContext['expressionAnalysisStatus'] = 'EXECUTED'
      ): CareerDashaActivationContext {
        const planet = Object.freeze({
          ...supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT]), condition),
          expressionAnalysisStatus
        });
        return makeContext({
          planetContexts: Object.freeze([planet]),
          mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
          adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
          pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
        });
      }

      it.each(['STRONG', 'MODERATE'] as const)(
        '%s condition + qualified benefic aspect + EXECUTED empty C8 → CONDITIONAL_ASPECT',
        (condition) => {
          const result = resolveCareerDashaActivation(fallbackContext(condition));
          expect(result.md.direction).toBe('SUPPORT');
          expect(result.md.effect).toBe('ACTIVATES');
          expect(result.md.activationEligibility).toBe('CONDITIONAL_ASPECT');
          expect(result.md.diagnostics).toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
        }
      );

      it.each(['NEUTRAL', 'WEAK', 'AFFLICTED'] as const)(
        '%s condition + qualified benefic aspect → no qualified-aspect fallback',
        (condition) => {
          const result = resolveCareerDashaActivation(fallbackContext(condition));
          expect(result.md.activationEligibility).not.toBe('CONDITIONAL_ASPECT');
          expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
        }
      );

      it.each(['PARTIAL', 'FAILED', 'UNAVAILABLE'] as const)(
        'C8 expression analysis %s (not EXECUTED-empty) → no qualified-aspect fallback',
        (status) => {
          const result = resolveCareerDashaActivation(fallbackContext('STRONG', status));
          expect(result.md.direction).toBe('NEUTRAL');
          expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
          expect(result.md.activationEligibility).toBe('NONE');
          expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
        }
      );
    });

    describe('MD/AD/PD eligibility independence (no inheritance across levels)', () => {
      it('conditional-eligible MD with ineligible AD and PD', () => {
        const context = makeContext({
          planetContexts: Object.freeze([
            supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT])),
            supportingPlanet(Planet.SATURN),
            supportingPlanet(Planet.MERCURY)
          ]),
          mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
          adTiming: makeTiming(Planet.SATURN, '2025-01-01', '2027-01-01'),
          pdTiming: makeTiming(Planet.MERCURY, '2027-01-01', '2028-01-01')
        });

        const result = resolveCareerDashaActivation(context);

        expect(result.md.activationEligibility).toBe('CONDITIONAL_ASPECT');
        expect(result.ad.activationEligibility).toBe('NONE');
        expect(result.ad.effect).toBe('DOES_NOT_ACTIVATE');
        expect(result.pd.activationEligibility).toBe('NONE');
        expect(result.pd.effect).toBe('DOES_NOT_ACTIVATE');
      });

      it('ineligible MD with conditional-eligible AD and ineligible PD', () => {
        const context = makeContext({
          planetContexts: Object.freeze([
            supportingPlanet(Planet.SATURN),
            supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT])),
            supportingPlanet(Planet.MERCURY)
          ]),
          mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01'),
          adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
          pdTiming: makeTiming(Planet.MERCURY, '2027-01-01', '2028-01-01')
        });

        const result = resolveCareerDashaActivation(context);

        expect(result.md.activationEligibility).toBe('NONE');
        expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
        expect(result.ad.activationEligibility).toBe('CONDITIONAL_ASPECT');
        expect(result.ad.effect).toBe('ACTIVATES');
        expect(result.pd.activationEligibility).toBe('NONE');
        expect(result.pd.effect).toBe('DOES_NOT_ACTIVATE');
      });
    });

    describe('C5→C9 aspect-feed availability gate', () => {
      function jupiterDashaContext(
        planetContext: CareerDashaPlanetContext
      ): CareerDashaActivationContext {
        return makeContext({
          planetContexts: Object.freeze([planetContext]),
          mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
          adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
          pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
        });
      }

      it.each(['PARTIAL', 'UNAVAILABLE'] as const)(
        '(b/d) feed availability %s with valid qualified aspect records → no eligibility, no fallback',
        (availability) => {
          const context = jupiterDashaContext(
            supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT]), 'STRONG', availability)
          );

          const result = resolveCareerDashaActivation(context);

          expect(result.md.direction).toBe('NEUTRAL');
          expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
          expect(result.md.activationEligibility).toBe('NONE');
          expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
        }
      );

      it('missing feed assessment → no eligibility (missing evidence, never negative)', () => {
        const planet = Object.freeze({
          ...makePlanet(Planet.JUPITER, 'SUPPORTING', Object.freeze(['HOUSE_ASPECTOR']), 'STRONG'),
          careerHouseAspects: Object.freeze([QUALIFIED_BENEFIC_ASPECT])
          // careerAspectFeedAvailability deliberately absent
        });
        const result = resolveCareerDashaActivation(jupiterDashaContext(planet));

        expect(result.md.direction).toBe('NEUTRAL');
        expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
        expect(result.md.activationEligibility).toBe('NONE');
        expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
      });

      it('(e) AVAILABLE feed with only MIXED/UNASSESSED qualified-house aspects → not eligible', () => {
        const mixedAspect = makeAspect({
          sourceNature: 'MIXED',
          naturalNature: 'BENEFIC',
          functionalNature: 'MALEFIC'
        });
        const unassessedAspect = makeAspect({ sourceNature: 'UNASSESSED' });
        const planet = supportingPlanet(
          Planet.JUPITER,
          Object.freeze([mixedAspect, unassessedAspect]),
          'STRONG',
          'AVAILABLE'
        );

        expect(hasQualifiedCareerAspectEligibility(planet)).toBe(false);

        const result = resolveCareerDashaActivation(jupiterDashaContext(planet));
        expect(result.md.direction).toBe('NEUTRAL');
        expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
        expect(result.md.activationEligibility).toBe('NONE');
      });

      it.each([
        [2, 'SUPPORTING'],
        [6, 'SUPPORTING'],
        [11, 'SUPPORTING'],
        [8, 'CHALLENGING'],
        [12, 'CHALLENGING']
      ] as const)(
        '(f) valid benefic aspect to house %i (%s) → not qualified, no eligibility',
        (targetHouse, houseCategory) => {
          const aspect = makeAspect({
            targetHouse,
            houseCategory: houseCategory as CareerHouseAspectDetail['houseCategory'],
            qualified: false
          });
          expect(
            hasQualifiedCareerAspectEligibility(
              supportingPlanet(Planet.JUPITER, Object.freeze([aspect]))
            )
          ).toBe(false);
        }
      );

      it('(h) multiple aspects — one eligible + one unresolved → eligibility follows feed availability', () => {
        const unresolvedAspect = makeAspect({
          targetHouse: 11,
          houseCategory: 'SUPPORTING',
          qualified: false,
          sourceNature: 'UNASSESSED'
        });
        const aspects = Object.freeze([QUALIFIED_BENEFIC_ASPECT, unresolvedAspect]);

        expect(
          hasQualifiedCareerAspectEligibility(
            supportingPlanet(Planet.JUPITER, aspects, 'STRONG', 'AVAILABLE')
          )
        ).toBe(true);
        expect(
          hasQualifiedCareerAspectEligibility(
            supportingPlanet(Planet.JUPITER, aspects, 'STRONG', 'PARTIAL')
          )
        ).toBe(false);
        expect(
          hasQualifiedCareerAspectEligibility(
            supportingPlanet(Planet.JUPITER, aspects, 'STRONG', 'UNAVAILABLE')
          )
        ).toBe(false);
      });
    });

    describe('P2 regression — CONDITIONAL_ASPECT cannot contradict INSUFFICIENT_DATA', () => {
      it('SUPPORT direction via qualified-aspect fallback with no established career promise → INSUFFICIENT_DATA, no CONDITIONAL_ASPECT, no fallback diagnostic', () => {
        const context = makeContext({
          structuralDirection: 'SUPPORT',
          structuralPrimarySupport: 0,
          planetContexts: Object.freeze([
            supportingPlanet(Planet.JUPITER, Object.freeze([QUALIFIED_BENEFIC_ASPECT]), 'STRONG', 'AVAILABLE')
          ]),
          mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
          adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
          pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01')
        });

        const result = resolveCareerDashaActivation(context);

        // The qualified-aspect fallback resolves direction SUPPORT, but with
        // structuralPrimarySupport 0 there is no established career promise,
        // so the effect is INSUFFICIENT_DATA — missing evidence, not a
        // conditional activation.
        expect(result.md.direction).toBe('SUPPORT');
        expect(result.md.effect).toBe('INSUFFICIENT_DATA');
        expect(result.md.activationEligibility).not.toBe('CONDITIONAL_ASPECT');
        expect(result.md.activationEligibility).toBe('NONE');
        expect(result.md.diagnostics).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');
      });
    });
  });

  describe('C9 provenance diagnostic — upstream evidence IDs', () => {
    const PROVENANCE_DIAGNOSTIC = 'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE' as const;
    const upstreamEvidenceMatrix = [false, true].flatMap(relevancePresent =>
      [false, true].flatMap(conditionPresent =>
        [false, true].flatMap(expressionPresent =>
          [false, true].map(mechanismSourcePresent => {
            const pathway = expressionPresent
              ? 'CONDITION_RELEVANCE_AND_C8_EXPRESSION'
              : 'CONDITION_AND_RELEVANCE';
            const missingRequiredCollection = !relevancePresent
              ? 'relevance'
              : !conditionPresent
                ? 'condition'
                : undefined;

            return {
              label: [
                pathway,
                `relevance ${relevancePresent ? 'present' : 'absent'}`,
                `condition ${conditionPresent ? 'present' : 'absent'}`,
                `expression ${expressionPresent ? 'present' : 'absent'}`,
                `mechanism source ${mechanismSourcePresent ? 'present' : 'absent'}`
              ].join('; '),
              relevancePresent,
              conditionPresent,
              expressionPresent,
              mechanismSourcePresent,
              expectedDiagnostic: missingRequiredCollection !== undefined,
              rationale: missingRequiredCollection
                ? `${pathway} requires ${missingRequiredCollection} IDs, which are absent.`
                : `All required ${pathway} IDs are present; mechanism-source IDs are supplementary.`,
              pathway
            };
          })
        )
      )
    );

    it('emits the diagnostic when planet context is missing', () => {
      const result = resolveCareerDashaActivation(makeContext({
        planetContexts: Object.freeze([
          makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')
        ]),
        mdTiming: makeTiming(Planet.SATURN, '2020-01-01', '2025-01-01')
      }));

      expect(result.md.effect).toBe('INSUFFICIENT_DATA');
      expect(result.md.diagnostics).toEqual([PROVENANCE_DIAGNOSTIC]);
    });

    it.each(upstreamEvidenceMatrix)(
      '$label — $rationale',
      ({
        relevancePresent,
        conditionPresent,
        expressionPresent,
        mechanismSourcePresent,
        expectedDiagnostic,
        pathway
      }) => {
        const planet = Object.freeze({
          ...makePlanet(
            Planet.SATURN,
            'PRIMARY',
            Object.freeze(['CAREER_LORD']),
            'STRONG',
            expressionPresent
              ? Object.freeze([
                  makeExpression('MANAGEMENT', 'SUPPORTED', ['expr-ev-1'])
                ])
              : Object.freeze([])
          ),
          relevanceEvidenceIds: relevancePresent ? Object.freeze(['rel-ev-1']) : Object.freeze([]),
          conditionEvidenceIds: conditionPresent ? Object.freeze(['cond-ev-1']) : Object.freeze([]),
          mechanismSourceEvidenceIds: mechanismSourcePresent
            ? Object.freeze(['mech-ev-1'])
            : Object.freeze([])
        });
        const completePlanet = Object.freeze({
          ...planet,
          relevanceEvidenceIds: Object.freeze(['rel-ev-complete']),
          conditionEvidenceIds: Object.freeze(['cond-ev-complete'])
        });
        const incompleteResult = resolveCareerDashaActivation(makeContext({
          planetContexts: Object.freeze([planet])
        }));
        const completeResult = resolveCareerDashaActivation(makeContext({
          planetContexts: Object.freeze([completePlanet])
        }));

        expect(incompleteResult.md.evidenceBasis).toBe(pathway);
        expect(incompleteResult.md.diagnostics?.includes(PROVENANCE_DIAGNOSTIC) ?? false)
          .toBe(expectedDiagnostic);
        expect(completeResult.md.diagnostics).not.toContain(PROVENANCE_DIAGNOSTIC);
        expect({
          effect: incompleteResult.md.effect,
          direction: incompleteResult.md.direction,
          strength: incompleteResult.md.strength,
          activationEligibility: incompleteResult.md.activationEligibility
        }).toEqual({
          effect: completeResult.md.effect,
          direction: completeResult.md.direction,
          strength: completeResult.md.strength,
          activationEligibility: completeResult.md.activationEligibility
        });
      }
    );

    it('keeps a valid occurrence ID in condition provenance when the aspect source record is malformed', () => {
      const result = resolveCareerDashaActivation(makeContext({
        planetContexts: Object.freeze([
          Object.freeze({
            ...makePlanet(Planet.SATURN),
            relevanceEvidenceIds: Object.freeze(['relevance-ev-1']),
            conditionEvidenceIds: Object.freeze(['aspect-occurrence-1']),
            careerHouseAspects: Object.freeze([
              Object.freeze({
                aspectType: 'MALFORMED_ASPECT_TYPE',
                targetHouse: 10,
                targetPlanet: Planet.JUPITER,
                occurrenceId: 'aspect-occurrence-1',
                houseCategory: 'PRIMARY' as const,
                qualified: true,
                sourceNature: 'UNASSESSED' as const
              })
            ])
          })
        ])
      }));

      expect(result.md.diagnostics).not.toContain(PROVENANCE_DIAGNOSTIC);
      const conditionEvidence = result.md.evidence.find(item => item.role === 'PLANETARY_CONDITION');
      expect(conditionEvidence?.conditionEvidenceIds).toContain('aspect-occurrence-1');
      expect(conditionEvidence?.sourceIds).toContain('aspect-occurrence-1');
    });
  });
});
