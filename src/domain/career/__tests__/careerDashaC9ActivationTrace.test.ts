import { describe, expect, it } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import {
  CANONICAL_BIRTH_DETAILS,
  VAISHALI_BIRTH_DETAILS,
  BOKARO_BIRTH_DETAILS,
  VARUN_BIRTH_DETAILS
} from '../../../test/fixtures/canonicalChart';
import { interpretCareerV2 } from '../CareerDomainInterpreterV2';
import { getCareerConclusionData } from '../../interpretation';
import { resolveCareerDashaActivation } from '../careerDasha/careerDashaActivation';
import {
  resolveCareerDashaPeriodReason,
  formatCareerDashaPeriodReason
} from '../careerDasha/careerDashaPeriodStatement';
import { Planet, AyanamsaType, type BirthDetails } from '../../../types';
import type {
  CareerDashaActivationContext,
  CareerDashaPlanetContext,
  CareerDashaTiming
} from '../careerDasha/careerDashaActivationTypes';
import type { CareerPlanetRelevance, CareerPlanetRole, CareerHouseAspectDetail } from '../careerPlanetaryRelevance';
import type { CareerPlanetaryCondition } from '../careerPlanetaryCondition';
import type { CareerExpression, CareerExpressionDirection } from '../careerExpression';
import type { CareerStructuralDirection, CareerStructuralStrength } from '../careerStructuralReasoning';
import type { CareerManifestationMode } from '../careerTypes';
import type { CareerDashaCanonicalLevel, CareerDashaCanonicalPeriod } from '../careerDasha/careerDashaCanonicalTypes';

const FIXED_AS_OF = '2026-11-14T00:00:00.000Z';
const LEVELS: readonly CareerDashaCanonicalLevel[] = ['MD', 'AD', 'PD'];

/**
 * Aries-lagna regression chart: Jupiter exalted in the 4th house aspecting
 * the 10th. 27 Jan 1979, 10:59 AM, Muzaffarpur (~26.12N, 85.36E), IST.
 */
const MUZAFFARPUR_BIRTH_DETAILS: BirthDetails = Object.freeze({
  name: 'Muzaffarpur Aries chart',
  placeOfBirth: 'Muzaffarpur, Bihar, India',
  latitude: 26.12,
  longitude: 85.36,
  timeZone: 'Asia/Kolkata',
  ayanamsa: AyanamsaType.LAHIRI,
  dateTimeStr: '1979-01-27T10:59:00+05:30'
} as const);

const ANALYSIS_METHODOLOGY = Object.freeze({
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
} as const);

interface ChartTraceReport {
  readonly chart: string;
  readonly levels: readonly {
    readonly level: CareerDashaCanonicalLevel;
    readonly planet?: string;
    readonly structural: {
      readonly direction?: string;
      readonly strength?: string;
      readonly primarySupport?: number;
      readonly primaryChallenge?: number;
    };
    readonly c5: unknown;
    readonly c6: unknown;
    readonly c8: unknown;
    readonly c9: {
      readonly activation: unknown;
      readonly traceLevel: unknown;
      readonly canonicalPeriod: unknown;
    };
    readonly reason?: unknown;
  }[];
}

function runCareerPipeline(birthDetails: BirthDetails, chartName: string): ChartTraceReport {
  const context = createAnalysisContext({
    asOf: FIXED_AS_OF,
    methodology: { ...ANALYSIS_METHODOLOGY }
  });
  const horoscope = calculateHoroscope(birthDetails, { asOf: FIXED_AS_OF });
  const temporalState = resolveAnalysisTemporalState(horoscope, context);
  const career = interpretCareerV2(horoscope, { context, temporalState });
  const conclusionData = getCareerConclusionData(career);
  const artifacts = conclusionData?.internalArtifacts;
  const canonicalDasha = artifacts?.canonicalDashaAnalysis;
  const natal = artifacts?.natal;
  const canonicalExpression = artifacts?.canonicalExpressionAnalysis ?? artifacts?.canonicalExpression;

  expect(canonicalDasha).toBeDefined();
  expect(natal).toBeDefined();

  const hierarchy = canonicalDasha!.hierarchy;
  const trace = hierarchy?.diagnosticTrace;

  const levels = LEVELS.map((level) => {
    const key = level.toLowerCase() as 'md' | 'ad' | 'pd';
    const period: CareerDashaCanonicalPeriod = canonicalDasha![key];
    const planet = period.planet;
    const traceLevel = trace?.levels.find((item) => item.level === level);
    const activation = hierarchy?.[key];
    const relevance = planet ? natal!.relevance.find((item) => item.planet === planet) : undefined;
    const condition = planet ? natal!.condition.find((item) => item.planet === planet) : undefined;

    return {
      level,
      planet,
      structural: {
        direction: natal!.structural.direction,
        strength: natal!.structural.strength,
        primarySupport: natal!.structural.primarySupport,
        primaryChallenge: natal!.structural.primaryChallenge,
        tracePrimarySupport: trace?.structuralPrimarySupport
      },
      c5: relevance
        ? {
            relevance: relevance.relevance,
            roles: relevance.roles,
            reasons: relevance.reasons,
            effect: relevance.effect,
            relatedHouses: relevance.relatedHouses,
            careerAspectFeedAvailability: relevance.careerAspectFeedAvailability ?? null,
            careerHouseAspects: (relevance.careerHouseAspects ?? []).map((aspect) => ({
              aspectType: aspect.aspectType,
              targetHouse: aspect.targetHouse,
              targetPlanet: aspect.targetPlanet,
              houseCategory: aspect.houseCategory,
              qualified: aspect.qualified,
              sourceNature: aspect.sourceNature,
              naturalNature: aspect.naturalNature ?? null,
              functionalNature: aspect.functionalNature ?? null
            }))
          }
        : null,
      c6: condition
        ? {
            dignity: condition.dignity,
            condition: condition.condition,
            assessment: condition.assessment ?? condition.assessmentDetails?.status ?? null,
            afflictionAssessed: condition.afflictionAssessed ?? null,
            affliction: condition.affliction,
            motion: condition.motion,
            combustion: condition.combustion,
            positiveFactors: condition.positiveFactors.map((factor) => ({
              type: factor.type,
              effect: factor.effect,
              statement: factor.statement
            })),
            negativeFactors: condition.negativeFactors.map((factor) => ({
              type: factor.type,
              effect: factor.effect,
              statement: factor.statement
            }))
          }
        : null,
      c8: {
        status: canonicalExpression?.status ?? null,
        expressionCount: canonicalExpression?.expressions.length ?? 0,
        expressionTrace: trace?.expressionTrace ?? null,
        expressions: (canonicalExpression?.expressions ?? []).map((expression) => ({
          expressionId: expression.expressionId,
          expressionType: expression.expressionType,
          status: expression.status,
          pathway: expression.pathway,
          mechanismTypes: expression.mechanismTypes,
          sourceMechanismIds: expression.sourceMechanismIds,
          evidenceIds: expression.evidence.map((item) => item.evidenceId),
          ruleIds: [...new Set(expression.evidence.map((item) => item.ruleId))]
        }))
      },
      c9: {
        activation: activation
          ? {
              role: activation.role,
              effect: activation.effect,
              direction: activation.direction,
              strength: activation.strength,
              conditionAssessment: activation.conditionAssessment ?? null,
              afflictionAssessed: activation.afflictionAssessed ?? null,
              expressionEvidenceCount: activation.expressionEvidenceCount ?? null,
              evidenceBasis: activation.evidenceBasis ?? null,
              expressionAnalysisStatus: activation.expressionAnalysisStatus ?? null,
              activationEligibility: activation.activationEligibility ?? null,
              diagnostics: activation.diagnostics ?? [],
              statement: activation.statement
            }
          : null,
        traceLevel: traceLevel
          ? {
              contextResolved: traceLevel.contextResolved,
              relevance: traceLevel.relevance ?? null,
              condition: traceLevel.condition ?? null,
              conditionAssessment: traceLevel.conditionAssessment ?? null,
              afflictionAssessed: traceLevel.afflictionAssessed ?? null,
              expressionAnalysisStatus: traceLevel.expressionAnalysisStatus ?? null,
              expressionCount: traceLevel.expressionCount ?? null,
              expressionEvidenceCount: traceLevel.expressionEvidenceCount ?? null,
              evidenceBasis: traceLevel.evidenceBasis ?? null,
              activationEligibility: traceLevel.activationEligibility ?? null,
              diagnostics: traceLevel.diagnostics ?? [],
              hasCareerPromise: traceLevel.hasCareerPromise ?? null,
              planetActivates: traceLevel.planetActivates ?? null,
              planetChallenges: traceLevel.planetChallenges ?? null,
              isRelevant: traceLevel.isRelevant ?? null,
              direction: traceLevel.direction,
              effect: traceLevel.effect
            }
          : null,
        canonicalPeriod: {
          effect: period.effect,
          direction: period.direction,
          strength: period.strength,
          conditionAssessment: period.conditionAssessment ?? null,
          expressionAnalysisStatus: period.expressionAnalysisStatus ?? null,
          evidenceBasis: period.evidenceBasis ?? null
        }
      },
      reason: period.reason ?? null
    };
  });

  return { chart: chartName, levels };
}

describe('C9 activation trace diagnostic (report-only)', () => {
  const charts: ReadonlyArray<readonly [string, BirthDetails]> = [
    ['muzaffarpur-aries', MUZAFFARPUR_BIRTH_DETAILS],
    ['canonical-patna', CANONICAL_BIRTH_DETAILS],
    ['vaishali', VAISHALI_BIRTH_DETAILS],
    ['bokaro', BOKARO_BIRTH_DETAILS],
    ['varun-kolkata', VARUN_BIRTH_DETAILS]
  ];

  for (const [name, details] of charts) {
    it(`dumps C5-C9 inputs per level for ${name}`, () => {
      const report = runCareerPipeline(details, name);
      // Structural sanity: every level resolved a trace entry and a period.
      for (const level of report.levels) {
        expect(level.c9.traceLevel).not.toBeNull();
        expect(level.c9.canonicalPeriod).toBeDefined();
      }
      expect(report).toMatchSnapshot();
    });
  }
});

// ---------------------------------------------------------------------------
// Synthetic regression matrix — exercises resolveCareerDashaActivation
// directly so each C9 input combination is isolated. C9 consumes the C6
// outputs (condition/assessment/affliction flags), not raw dignity/motion —
// the case names record the upstream scenario that produces each input.
// ---------------------------------------------------------------------------

function makeTiming(planet: Planet, start: string, end: string): CareerDashaTiming {
  return Object.freeze({ planet, start, end });
}

function makePlanet(
  planet: Planet,
  relevance: CareerPlanetRelevance = 'PRIMARY',
  roles: readonly CareerPlanetRole[] = Object.freeze(['CAREER_LORD']),
  condition: CareerPlanetaryCondition = 'STRONG',
  expressions: readonly CareerExpression[] = Object.freeze([]),
  overrides: Partial<CareerDashaPlanetContext> = {}
): CareerDashaPlanetContext {
  return Object.freeze({
    planet,
    relevance,
    roles,
    condition,
    expressionAnalysisStatus: 'EXECUTED',
    expressions,
    relatedHouses: Object.freeze([10]),
    relatedPlanets: Object.freeze([]),
    ...overrides
  });
}

function makeExpression(
  mode: CareerManifestationMode,
  direction: CareerExpressionDirection = 'SUPPORTED',
  evidenceIds: readonly string[] = Object.freeze(['ev-1'])
): CareerExpression {
  const evidence = evidenceIds.map((id) =>
    Object.freeze({
      id,
      mode,
      role: 'PLANETARY' as const,
      statement: `${mode} evidence.`,
      weight: 1,
      planets: Object.freeze([Planet.JUPITER]),
      houses: Object.freeze([10])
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

function makeContext(
  overrides: Partial<CareerDashaActivationContext> = {}
): CareerDashaActivationContext {
  return Object.freeze({
    structuralDirection: 'SUPPORT' as CareerStructuralDirection,
    structuralStrength: 'STRONG' as CareerStructuralStrength,
    structuralPrimarySupport: 5,
    structuralPrimaryChallenge: 0,
    planetContexts: Object.freeze([]),
    mdTiming: makeTiming(Planet.JUPITER, '2020-01-01', '2025-01-01'),
    adTiming: makeTiming(Planet.JUPITER, '2025-01-01', '2027-01-01'),
    pdTiming: makeTiming(Planet.JUPITER, '2027-01-01', '2028-01-01'),
    ...overrides
  });
}

const QUALIFIED_BENEFIC_ASPECT: CareerHouseAspectDetail = Object.freeze({
  aspectType: 'FULL_7TH',
  targetHouse: 10,
  targetPlanet: Planet.SATURN,
  houseCategory: 'PRIMARY' as const,
  qualified: true,
  sourceNature: 'NATURAL_BENEFIC' as const
});

interface SyntheticCase {
  readonly name: string;
  readonly context: CareerDashaActivationContext;
  readonly expectReasonCode?: string;
}

const SYNTHETIC_MATRIX: readonly SyntheticCase[] = [
  {
    // Exalted Jupiter, C6 resolves STRONG condition; PRIMARY relevance.
    name: 'exalted-primary-strong',
    context: makeContext({
      planetContexts: Object.freeze([makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')])
    })
  },
  {
    // Exalted Jupiter, SUPPORTING relevance, qualified benefic 10H aspect.
    name: 'exalted-supporting-qualified-aspect',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'SUPPORTING', Object.freeze(['HOUSE_ASPECTOR']), 'STRONG', Object.freeze([]), {
          careerHouseAspects: Object.freeze([QUALIFIED_BENEFIC_ASPECT]),
          careerAspectFeedAvailability: 'AVAILABLE'
        })
      ])
    }),
    expectReasonCode: 'QUALIFIED_ASPECT_SUPPORT'
  },
  {
    // Exalted Jupiter, SUPPORTING relevance, no qualified aspect evidence.
    name: 'exalted-supporting-no-aspect',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'SUPPORTING', Object.freeze(['HOUSE_ASPECTOR']), 'STRONG')
      ])
    })
  },
  {
    // Own-sign Jupiter — C9 sees the same resolved STRONG condition as exalted;
    // dignity itself is upstream C6 evidence, never a C9 input.
    name: 'own-sign-primary-strong',
    context: makeContext({
      planetContexts: Object.freeze([makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')])
    })
  },
  {
    // Debilitated Jupiter — C6 resolves WEAK condition.
    name: 'debilitated-primary-weak',
    context: makeContext({
      planetContexts: Object.freeze([makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'WEAK')])
    })
  },
  {
    // Combust-with-dignity: STRONG condition upstream, combustion recorded on
    // the planet context; C9 verdict reported as-is.
    name: 'combust-with-dignity',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG', Object.freeze([]), {
          combustion: 'COMBUST'
        })
      ])
    })
  },
  {
    // Retrograde-exalted: STRONG dignity resolved upstream but C6 condition
    // assessment is PARTIAL (motion evidence degraded).
    name: 'retrograde-exalted-partial-assessment',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG', Object.freeze([]), {
          conditionAssessment: 'PARTIAL',
          afflictionAssessed: false
        })
      ])
    })
  },
  {
    // Qualified-aspect fallback with degraded feed — PARTIAL is missing
    // evidence, never negative evidence, so no CONDITIONAL_ASPECT eligibility.
    name: 'qualified-aspect-feed-partial',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'SUPPORTING', Object.freeze(['HOUSE_ASPECTOR']), 'STRONG', Object.freeze([]), {
          careerHouseAspects: Object.freeze([QUALIFIED_BENEFIC_ASPECT]),
          careerAspectFeedAvailability: 'PARTIAL'
        })
      ])
    })
  },
  {
    // C6 condition unresolved — missing evidence must not read as negative.
    name: 'condition-unavailable',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'UNAVAILABLE', Object.freeze([]), {
          conditionAssessment: 'UNAVAILABLE',
          afflictionAssessed: false
        })
      ])
    }),
    expectReasonCode: 'CONDITION_UNRESOLVED'
  },
  {
    // No established career promise — structural direction UNAVAILABLE.
    name: 'no-career-promise',
    context: makeContext({
      structuralDirection: 'UNAVAILABLE' as CareerStructuralDirection,
      structuralPrimarySupport: 0,
      planetContexts: Object.freeze([makePlanet(Planet.JUPITER, 'PRIMARY', Object.freeze(['CAREER_LORD']), 'STRONG')])
    }),
    expectReasonCode: 'NO_CAREER_PROMISE'
  },
  {
    // Relevant planet, adequate condition, supported expression present.
    name: 'primary-with-expression',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(
          Planet.JUPITER,
          'PRIMARY',
          Object.freeze(['CAREER_LORD']),
          'STRONG',
          Object.freeze([makeExpression('LEADERSHIP' as CareerManifestationMode, 'SUPPORTED')])
        )
      ])
    })
  },
  {
    // NEUTRAL relevance — planet has no career connection at all.
    name: 'neutral-relevance',
    context: makeContext({
      planetContexts: Object.freeze([
        makePlanet(Planet.VENUS, 'NEUTRAL', Object.freeze([]), 'STRONG')
      ]),
      mdTiming: makeTiming(Planet.VENUS, '2020-01-01', '2025-01-01'),
      adTiming: makeTiming(Planet.VENUS, '2025-01-01', '2027-01-01'),
      pdTiming: makeTiming(Planet.VENUS, '2027-01-01', '2028-01-01')
    })
  }
];

describe('C9 activation synthetic regression matrix', () => {
  for (const testCase of SYNTHETIC_MATRIX) {
    it(`reports verdict + reason for ${testCase.name}`, () => {
      const result = resolveCareerDashaActivation(testCase.context);
      const levels = (['MD', 'AD', 'PD'] as const).map((level) => {
        const key = level.toLowerCase() as 'md' | 'ad' | 'pd';
        const activation = result[key];
        const traceLevel = result.diagnosticTrace?.levels.find((item) => item.level === level);
        const reason = resolveCareerDashaPeriodReason(traceLevel);
        return {
          level,
          planet: activation.planet,
          verdict: {
            effect: activation.effect,
            direction: activation.direction,
            strength: activation.strength,
            activationEligibility: activation.activationEligibility ?? null,
            diagnostics: activation.diagnostics ?? []
          },
          inputs: traceLevel
            ? {
                relevance: traceLevel.relevance ?? null,
                condition: traceLevel.condition ?? null,
                conditionAssessment: traceLevel.conditionAssessment ?? null,
                expressionAnalysisStatus: traceLevel.expressionAnalysisStatus ?? null,
                expressionCount: traceLevel.expressionCount ?? null,
                hasCareerPromise: traceLevel.hasCareerPromise ?? null,
                planetActivates: traceLevel.planetActivates ?? null,
                planetChallenges: traceLevel.planetChallenges ?? null,
                isRelevant: traceLevel.isRelevant ?? null,
                direction: traceLevel.direction,
                effect: traceLevel.effect
              }
            : null,
          reason: reason
            ? { code: reason.code, reasonText: formatCareerDashaPeriodReason(reason) }
            : null
        };
      });

      if (testCase.expectReasonCode !== undefined) {
        expect(levels[0].reason?.code).toBe(testCase.expectReasonCode);
      }
      expect({ case: testCase.name, levels }).toMatchSnapshot();
    });
  }
});
