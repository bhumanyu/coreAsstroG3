import type { ProductAnalysis } from '../productAnalysisTypes';
import type {
  CareerProductAnalysis,
  CareerExpressionProduct,
  D10ProductResult,
  ProductAvailability,
  ProductCareerAnalyticalAxes,
  ProductCareerAnalyticalAxis,
  ProductCareerEventTimeline,
  ProductCareerPathwayAnalysis,
  ProductCareerPathwayModeAssessment,
  ProductCareerProfessionRanking,
  ProductConfidence,
  ProductDashaPeriod,
  ProductDomainConfidenceMetadata,
  ProductEvidence
} from '../productAnalysisTypes';
import type { ProductCareerIntegratedInterpretation } from '../careerIntegratedInterpretationViewModel';
import { createProductAnalysis } from './testHelpers';
import { GOLDEN_C11_BASELINE } from '../../../test/fixtures/careerGoldenBaseline';

/**
 * Projection-only scenario factory. The default helper chart is synthetic;
 * never treat it as the golden chart or as a date-validation fixture.
 */
export function createPhase5bProjectionScenario(overrides?: Partial<ProductAnalysis>) {
  return createProductAnalysis(overrides);
}

/** Reference expectations, not a ProductAnalysis or a chart calculation. */
export const phase5bGoldenReference = GOLDEN_C11_BASELINE;

/**
 * Shared input boundary for an actual captured production aggregate.
 * Do not fill missing canonical fields with synthetic defaults.
 * Capture and validation of the report chart are pending domain review.
 */
export function createPhase5bCanonicalFixture(captured: ProductAnalysis) {
  return {
    analysis: captured,
    chartIdentity: {
      analysisId: captured.analysisId,
      birth: captured.birth,
      asOf: captured.asOf,
      methodology: captured.methodology,
      chart: captured.chart
    },
    career: captured.career,
    dasha: captured.dasha,
    evidence: captured.career.evidence
  };
}

import {
  createGoldenAcceptanceProductionPipeline,
  type GoldenAcceptanceProductionResult
} from '../../../acceptance/goldenAcceptanceProductionHarness';

export function buildPhase5bProductionFixture() {
  const production = createGoldenAcceptanceProductionPipeline('CAREER').run() as GoldenAcceptanceProductionResult;
  return {
    ...createPhase5bCanonicalFixture(production.productAnalysis),
    production,
    canonicalCareer: production.career,
    goldenReference: phase5bGoldenReference
  };
}

/* ------------------------------------------------------------------------ */
/* Typed scenario patch DSL                                                  */
/* ------------------------------------------------------------------------ */

/**
 * Explicit field-level patch. Replaces `Partial<ProductAnalysis>` overrides so
 * that ABSENT (field removed), EMPTY (executed with an empty collection) and
 * SET (explicit value) stay distinct — a missing field is never confused with
 * an executed-empty result.
 *
 * EMPTY contract: `EMPTY` applies to array fields only — it produces `[]`
 * ("executed, zero items"). On a non-array field (or a missing target) it
 * behaves as `ABSENT`: the field is removed rather than set to a placeholder,
 * because "empty" is meaningless for scalars/objects. Use `SET` with an
 * explicit value when a non-array field must be present.
 */
export type Phase5bPatch<T> =
  | { readonly kind: 'KEEP' }
  | { readonly kind: 'ABSENT' }
  | { readonly kind: 'EMPTY' }
  | { readonly kind: 'SET'; readonly value: T };

export const keep = <T>(): Phase5bPatch<T> => Object.freeze({ kind: 'KEEP' as const });
export const absent = <T>(): Phase5bPatch<T> => Object.freeze({ kind: 'ABSENT' as const });
/**
 * `EMPTY` = "the stage executed and produced an empty collection". Only valid
 * on array-valued fields; on non-array fields it degrades to `ABSENT` (see
 * `Phase5bPatch`).
 */
export const empty = <T>(): Phase5bPatch<T> => Object.freeze({ kind: 'EMPTY' as const });
export const set = <T>(value: T): Phase5bPatch<T> => Object.freeze({ kind: 'SET' as const, value });

/** A node patch: either a leaf Phase5bPatch or a nested record of child patches. */
export type Phase5bNodePatch<T> = Phase5bPatch<T> | {
  readonly [K in keyof T]?: Phase5bNodePatch<T[K]>;
};

export interface Phase5bAnalysisPatch {
  readonly asOf?: Phase5bNodePatch<string>;
  readonly status?: Phase5bNodePatch<ProductAnalysis['status']>;
  readonly chart?: Phase5bNodePatch<ProductAnalysis['chart']>;
  readonly confidenceMetadata?: Phase5bNodePatch<ProductAnalysis['confidenceMetadata']>;
  readonly career?: Phase5bNodePatch<CareerProductAnalysis>;
  readonly wealth?: Phase5bNodePatch<ProductAnalysis['wealth']>;
  readonly dasha?: Phase5bNodePatch<ProductAnalysis['dasha']>;
}

type AnyRecord = Record<string, unknown>;

function isLeafPatch(value: unknown): value is Phase5bPatch<unknown> {
  return typeof value === 'object' && value !== null && 'kind' in value;
}

function applyNode<T>(target: T, patch: Phase5bNodePatch<T> | undefined): T {
  if (patch === undefined) return target;

  if (isLeafPatch(patch)) {
    switch (patch.kind) {
      case 'KEEP':
        return target;
      case 'ABSENT':
        return undefined as T;
      case 'EMPTY':
        return (Array.isArray(target) ? [] : undefined) as T;
      case 'SET':
        return patch.value as T;
    }
  }

  if (target === null || target === undefined || typeof target !== 'object' || Array.isArray(target)) {
    // Cannot deep-merge a structural patch into a non-object target; the
    // scenario is malformed, so leave the target untouched rather than
    // inventing structure.
    return target;
  }

  const source = target as AnyRecord;
  const next: AnyRecord = { ...source };
  for (const [key, childPatch] of Object.entries(patch as AnyRecord)) {
    if (isLeafPatch(childPatch) && childPatch.kind === 'ABSENT') {
      delete next[key];
      continue;
    }
    if (isLeafPatch(childPatch) && childPatch.kind === 'EMPTY' && !Array.isArray(source[key])) {
      delete next[key];
      continue;
    }
    const applied = applyNode(source[key], childPatch as Phase5bNodePatch<unknown>);
    if (applied === undefined) {
      delete next[key];
    } else {
      next[key] = applied;
    }
  }
  return next as T;
}

/** Applies a typed patch to a base ProductAnalysis without mutating it. */
export function applyPhase5bPatch(base: ProductAnalysis, patch: Phase5bAnalysisPatch): ProductAnalysis {
  const baseRecord = base as unknown as AnyRecord;
  const next: AnyRecord = { ...baseRecord };
  for (const [key, childPatch] of Object.entries(patch as AnyRecord)) {
    const applied = applyNode(baseRecord[key], childPatch as Phase5bNodePatch<unknown>);
    if (applied === undefined) {
      delete next[key];
    } else {
      next[key] = applied;
    }
  }
  return next as unknown as ProductAnalysis;
}

/* ------------------------------------------------------------------------ */
/* Scenario object factories (explicit presence, no synthetic claims)        */
/* ------------------------------------------------------------------------ */

export function makePhase5bConfidenceMetadata(
  careerCoverage: ProductDomainConfidenceMetadata['coverage'],
  careerConfidence: ProductConfidence = 'MEDIUM'
): NonNullable<ProductAnalysis['confidenceMetadata']> {
  const career: ProductDomainConfidenceMetadata = Object.freeze({
    confidence: careerConfidence,
    coverage: careerCoverage,
    layers: Object.freeze([
      Object.freeze({ id: 'NATAL_PROMISE', state: 'AVAILABLE' as const, required: true, evidenceIds: Object.freeze(['ev_career_1']) }),
      Object.freeze({ id: 'DASHA', state: 'AVAILABLE' as const, required: true, evidenceIds: Object.freeze(['ev_md_1']) }),
      Object.freeze({ id: 'D10', state: 'AVAILABLE' as const, required: false, evidenceIds: Object.freeze([]) }),
      Object.freeze({ id: 'TRANSIT', state: 'AVAILABLE' as const, required: false, evidenceIds: Object.freeze([]) })
    ]),
    reasons: Object.freeze(['Fixture metadata for projection scenarios only.']),
    diagnostics: Object.freeze([]),
    evidenceIds: Object.freeze(['ev_career_1', 'ev_career_2']),
    ruleIds: Object.freeze(['RULE_RUCHAKA']),
    owner: 'C11' as const,
    metadataSource: 'DOMAIN_CANONICAL' as const
  });
  return Object.freeze({ career, wealth: undefined });
}

export function makePhase5bP4Interpretation(
  overrides: Partial<ProductCareerIntegratedInterpretation> = {}
): ProductCareerIntegratedInterpretation {
  return Object.freeze({
    availability: 'PARTIAL',
    headline: 'Integrated career headline',
    summary: 'Integrated career summary',
    overallExplanation: 'Integrated career explanation.',
    sections: Object.freeze([
      Object.freeze({
        id: 'FOUNDATION',
        title: 'Foundation',
        status: 'PARTIAL' as const,
        headline: 'Partial foundation',
        paragraphs: Object.freeze(['Partial foundation paragraph.']),
        claimIds: Object.freeze(['CLAIM_FOUNDATION']),
        limitationCodes: Object.freeze([])
      })
    ]),
    claims: Object.freeze([
      Object.freeze({
        id: 'CLAIM_FOUNDATION',
        kind: 'FOUNDATION' as const,
        status: 'PARTIAL' as const,
        statementCode: 'FOUNDATION_PARTIAL',
        canonicalSourceReferences: Object.freeze([
          Object.freeze({ source: 'C11' as const, field: 'finalSynthesis' }),
          Object.freeze({ source: 'C8' as const, field: 'expressions' })
        ]),
        sourceAssessments: Object.freeze(['C11' as const, 'C8' as const]),
        evidenceIdentityKeys: Object.freeze(['CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false']),
        occurrenceIds: Object.freeze(['OCC_UNRESOLVED_1']),
        relationshipIds: Object.freeze(['REL_UNRESOLVED_1']),
        limitationCodes: Object.freeze([]),
        evidenceReferenceCount: 1,
        relationshipCount: 1
      })
    ]),
    limitations: Object.freeze([
      Object.freeze({
        code: 'C11_EVIDENCE_INCOMPLETE' as const,
        affectedAssessment: 'C11' as const,
        explanationCode: 'C11_EVIDENCE_INCOMPLETE' as const,
        preventsClaims: Object.freeze(['CLAIM_FOUNDATION'])
      })
    ]),
    diagnostics: Object.freeze(['P4_C11_EVIDENCE_INCOMPLETE' as const]),
    sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: true, transit: false }),
    sourceStatus: Object.freeze({ c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const, c10: 'AVAILABLE' as const, transit: null }),
    ...overrides
  });
}

function makeAxis<TResult>(
  axis: ProductCareerAnalyticalAxis<TResult>['axis'],
  result: TResult,
  status: ProductCareerAnalyticalAxis<TResult>['status'] = 'AVAILABLE'
): ProductCareerAnalyticalAxis<TResult> {
  return Object.freeze({
    axis,
    status,
    result,
    supportingEvidenceOccurrenceIds: Object.freeze(['OCC_AXIS_1']),
    conflictingEvidenceOccurrenceIds: Object.freeze([]),
    ruleIds: Object.freeze(['RULE_AXIS']),
    coverage: Object.freeze({
      status: 'COMPLETE' as const,
      availableSources: Object.freeze(['C11']),
      missingSources: Object.freeze([]),
      evidenceOccurrenceCount: 1
    }),
    confidence: Object.freeze({ status: 'NOT_ASSESSED' as const, reason: 'Axis confidence is not assessed.' }),
    methodVersion: 'B01-v1'
  });
}

export function makePhase5bAnalyticalAxes(): ProductCareerAnalyticalAxes {
  return Object.freeze({
    version: 'B01-v1',
    promise: makeAxis('PROMISE', { direction: 'SUPPORT', strength: 'STRONG' }),
    activation: makeAxis('ACTIVATION', {
      direction: 'SUPPORT',
      effect: 'ACTIVATES',
      strength: 'STRONG',
      dominantLevel: 'MD' as const
    }),
    sustainability: makeAxis('SUSTAINABILITY', {
      assessment: 'NOT_ASSESSED' as const,
      requiredEvidenceFamily: 'CAREER_SUSTAINABILITY' as const
    }, 'NOT_APPLICABLE'),
    risk: makeAxis('RISK', {
      assessment: 'NO_ADVERSE_EVIDENCE_IN_AVAILABLE_SOURCES' as const,
      conflictCount: 0,
      nonActivationOccurrences: Object.freeze([])
    }),
    timing: makeAxis('TIMING', {
      candidateWindows: Object.freeze([]),
      untimedLevels: Object.freeze([]),
      guarantee: 'NONE' as const
    })
  });
}

function makePathwayMode(
  mode: 'EMPLOYMENT_SERVICE' | 'INDEPENDENT_BUSINESS'
): ProductCareerPathwayModeAssessment {
  return Object.freeze({
    mode,
    status: 'NOT_IDENTIFIED' as const,
    candidates: Object.freeze([]),
    candidateCount: 0,
    supportedCandidateCount: 0,
    conditionalCandidateCount: 0,
    supportingEvidenceOccurrenceIds: Object.freeze([]),
    ruleIds: Object.freeze([]),
    counterEvidenceOccurrenceIds: Object.freeze([]),
    practicalExecution: 'NOT_ASSESSED' as const,
    financialReadiness: 'NOT_ASSESSED' as const,
    personalPreference: 'NOT_ASSESSED' as const
  });
}

export function makePhase5bEmptyPathway(): ProductCareerPathwayAnalysis {
  return Object.freeze({
    reasoningVersion: 'B05' as const,
    methodVersion: 'B05-DUAL-POTENTIAL-v1',
    sourceReasoningVersion: 'B02' as const,
    sourceMethodVersion: 'B02-v1',
    status: 'UNRESOLVED' as const,
    verdict: 'NO_MODE_CANDIDATE' as const,
    employment: makePathwayMode('EMPLOYMENT_SERVICE'),
    independent: makePathwayMode('INDEPENDENT_BUSINESS'),
    confidence: Object.freeze({ status: 'NOT_ASSESSED' as const, reason: 'Pathway confidence is not assessed.' }),
    guaranteedOutcomeAvailable: false as const,
    numericProbabilityAvailable: false as const,
    suitabilityAvailable: false as const,
    diagnostics: Object.freeze(['NO_B02_OUTCOME_CANDIDATES']),
    statement: 'No employment/service or independent/business candidates were identified.',
    limitations: Object.freeze(['B02 produced no outcome candidates.'])
  });
}

export function makePhase5bUnavailableEventTimeline(): ProductCareerEventTimeline {
  return Object.freeze({
    reasoningVersion: 'B06' as const,
    methodVersion: 'B06-v1',
    status: 'UNAVAILABLE' as const,
    taxonomy: Object.freeze([]),
    eventCandidates: Object.freeze([]),
    genericWindows: Object.freeze([]),
    observedOutcomeReportIds: Object.freeze([]),
    diagnostics: Object.freeze(['NO_B02_OR_B01_SOURCE_WINDOWS']),
    guaranteedEventsAvailable: false as const,
    numericProbabilityAvailable: false as const,
    statement: 'No generic career windows are available.'
  });
}

function makeProfessionCandidate(family: string, candidateId: string) {
  return Object.freeze({
    candidateId,
    domain: 'MANAGEMENT',
    family,
    basis: 'NATAL_PROMISE',
    expressionTypes: Object.freeze(['LEADERSHIP_EXPRESSION']),
    mechanismTypes: Object.freeze(['CAREER_HOUSE_NETWORK']),
    patternIds: Object.freeze(['CAREER_HOUSE_NETWORK:6,8,11']),
    d10Status: 'QUALIFIED',
    evidenceOccurrenceIds: Object.freeze(['OCC_PROF_1']),
    semanticIdentityKeys: Object.freeze(['SEM_PROF_1']),
    rootIdentityKeys: Object.freeze(['ROOT_PROF_1']),
    evidence: Object.freeze([Object.freeze({
      evidenceId: 'ev_prof_1',
      basis: 'NATAL_PROMISE',
      sourceIds: Object.freeze(['SRC_PROF_1']),
      ruleId: 'RULE_PROF_1',
      statement: 'Profession evidence statement.'
    })]),
    domainEvidenceIds: Object.freeze(['ev_prof_1']),
    relatedEvidenceIds: Object.freeze([]),
    ruleId: 'RULE_PROF_1'
  });
}

export function makePhase5bProfession(
  candidates: ReturnType<typeof makeProfessionCandidate>[] = [makeProfessionCandidate('EXECUTIVE_LEADERSHIP', 'cand_1')]
): NonNullable<CareerProductAnalysis['profession']> {
  const ranking: ProductCareerProfessionRanking = Object.freeze({
    policyVersion: 'B04-PROFESSION-RANKING-v1' as const,
    status: 'AVAILABLE' as const,
    rankedCandidates: Object.freeze([]),
    diagnostics: Object.freeze([])
  });
  return Object.freeze({
    available: true,
    status: 'COMPLETE' as const,
    candidates: Object.freeze(candidates),
    unresolvedExpressionTypes: Object.freeze([]),
    mappedTypes: Object.freeze(['LEADERSHIP_EXPRESSION']),
    missingInputs: Object.freeze([]),
    diagnostics: Object.freeze([]),
    d10Status: 'QUALIFIED',
    stageCounts: Object.freeze({
      inputExpressions: 1,
      matchedRules: 1,
      generatedCandidates: candidates.length,
      d10QualifiedCandidates: candidates.length,
      d10RemovedCandidates: 0,
      rankingEligibleCandidates: candidates.length,
      rankedCandidates: candidates.length
    }),
    ranking
  });
}

/* ------------------------------------------------------------------------ */
/* Twelve review scenarios                                                    */
/* ------------------------------------------------------------------------ */

export const PHASE5B_SCENARIO_IDS = Object.freeze([
  'C11_VERDICT_ABSENT',
  'C11_PARTIAL_COVERAGE',
  'CONFIDENCE_MISMATCH',
  'C8_CANDIDATE_VS_QUALIFIED',
  'B04_DUPLICATE_FAMILIES',
  'B05_EMPTY',
  'C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE',
  'C10_CHALLENGING',
  'B01_AVAILABLE_B06_UNAVAILABLE',
  'DUPLICATE_EVIDENCE_IDENTITIES',
  'P4_UNRESOLVED_REFS',
  'MISSING_TECHNICAL_STAGES'
] as const);

export type Phase5bScenarioId = (typeof PHASE5B_SCENARIO_IDS)[number];

function datedPeriod(
  level: 'MD' | 'AD' | 'PD',
  planet: string,
  start: string,
  end: string
): ProductDashaPeriod {
  return Object.freeze({
    level,
    planet,
    role: level === 'MD' ? 'PRIMARY' as const : level === 'AD' ? 'MODIFIER' as const : 'REFINEMENT' as const,
    direction: 'SUPPORT' as const,
    effect: 'ACTIVATES',
    evidenceIds: Object.freeze([`ev_${level.toLowerCase()}`]),
    statement: `${planet} ${level} period.`,
    start,
    end
  });
}

/**
 * Builds one named review scenario on top of a base ProductAnalysis.
 * Every scenario is a pure projection variant — never an astronomical
 * recalculation.
 */
export function buildPhase5bScenario(base: ProductAnalysis, id: Phase5bScenarioId): ProductAnalysis {
  const career = base.career;
  switch (id) {
    case 'C11_VERDICT_ABSENT':
      return applyPhase5bPatch(base, {
        career: { synthesis: absent() },
        confidenceMetadata: absent()
      });

    case 'C11_PARTIAL_COVERAGE':
      return applyPhase5bPatch(base, {
        confidenceMetadata: set(makePhase5bConfidenceMetadata('PARTIAL', 'MEDIUM'))
      });

    case 'CONFIDENCE_MISMATCH':
      return applyPhase5bPatch(base, {
        career: {
          promise: { confidence: set<ProductConfidence>('LOW') },
          synthesis: {
            confidence: set('HIGH' as const)
          }
        }
      });

    case 'C8_CANDIDATE_VS_QUALIFIED': {
      const expression: CareerExpressionProduct = Object.freeze({
        ...career.expression,
        analysisStatus: 'EXECUTED' as const,
        primaryStyle: 'Strategic Leadership',
        candidates: Object.freeze([
          Object.freeze({ expressionId: 'expr_qualified', expressionType: 'LEADERSHIP_EXPRESSION', qualificationStatus: 'QUALIFIED' as const }),
          Object.freeze({ expressionId: 'expr_candidate', expressionType: 'RESEARCH_WORK', qualificationStatus: 'CANDIDATE' as const })
        ])
      });
      return applyPhase5bPatch(base, { career: { expression: set(expression) } });
    }

    case 'B04_DUPLICATE_FAMILIES': {
      const profession = makePhase5bProfession([
        makeProfessionCandidate('EXECUTIVE_LEADERSHIP', 'cand_family_a'),
        makeProfessionCandidate('EXECUTIVE_LEADERSHIP', 'cand_family_b')
      ]);
      return applyPhase5bPatch(base, { career: { profession: set(profession) } });
    }

    case 'B05_EMPTY':
      return applyPhase5bPatch(base, {
        career: { pathwayPotential: set(makePhase5bEmptyPathway()) }
      });

    case 'C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE':
      return applyPhase5bPatch(base, {
        career: {
          activation: {
            dasha: {
              status: set<ProductAvailability>('AVAILABLE'),
              currentActivation: set<string | undefined>('UNKNOWN'),
              periods: set<readonly ProductDashaPeriod[]>(Object.freeze([
                datedPeriod('MD', 'Jupiter', '2021-07-23T23:45:01.237Z', '2037-07-23T23:45:01.237Z'),
                datedPeriod('AD', 'Mercury', '2026-03-24T11:45:01.237Z', '2027-12-11T00:00:00.000Z'),
                datedPeriod('PD', 'Venus', '2026-11-30T00:00:00.000Z', '2027-02-10T00:00:00.000Z')
              ]))
            }
          }
        }
      });

    case 'C10_CHALLENGING': {
      const d10: D10ProductResult = Object.freeze({
        relationship: 'CONFLICTS',
        statement: 'Dasamsa conflicts with the D1 career indication.'
      });
      return applyPhase5bPatch(base, { career: { d10: set(d10) } });
    }

    case 'B01_AVAILABLE_B06_UNAVAILABLE':
      return applyPhase5bPatch(base, {
        career: {
          analyticalAxes: set(makePhase5bAnalyticalAxes()),
          eventTimeline: set(makePhase5bUnavailableEventTimeline())
        }
      });

    case 'DUPLICATE_EVIDENCE_IDENTITIES': {
      const evidence: readonly ProductEvidence[] = Object.freeze([
        Object.freeze({
          id: 'ev_duplicate_identity',
          title: 'Shared identifier — supporting record',
          statement: 'First record with shared identifier.',
          direction: 'SUPPORT' as const,
          role: 'PRIMARY' as const,
          source: 'CAREER_ENGINE',
          ruleId: 'RULE_SHARED'
        }),
        Object.freeze({
          id: 'ev_duplicate_identity',
          title: 'Shared identifier — challenging record',
          statement: 'Second record reusing the same identifier with a different direction.',
          direction: 'CHALLENGE' as const,
          role: 'MODIFIER' as const,
          source: 'CAREER_ENGINE',
          ruleId: 'RULE_SHARED_ALT'
        })
      ]);
      return applyPhase5bPatch(base, { career: { evidence: set(evidence) } });
    }

    case 'P4_UNRESOLVED_REFS':
      return applyPhase5bPatch(base, {
        career: {
          integratedInterpretation: set(makePhase5bP4Interpretation({
            availability: 'PARTIAL',
            sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: false, transit: false }),
            sourceStatus: Object.freeze({ c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const, c10: null, transit: null })
          }))
        }
      });

    case 'MISSING_TECHNICAL_STAGES': {
      const profession = {
        ...makePhase5bProfession([makeProfessionCandidate('EXECUTIVE_LEADERSHIP', 'cand_tech')])
      } as Record<string, unknown>;
      // Technical-stage fields are optional on the DTO; removing them models a
      // producer that did not execute/report those stages (absent), which is
      // distinct from an executed stage reporting zero counts.
      delete profession.stageCounts;
      delete profession.diagnostics;
      delete profession.patternQualifications;
      return applyPhase5bPatch(base, {
        career: {
          profession: set(profession as NonNullable<CareerProductAnalysis['profession']>)
        }
      });
    }
  }
}

/** Builds all twelve named review scenarios over the same base analysis. */
export function buildPhase5bScenarios(base: ProductAnalysis): Record<Phase5bScenarioId, ProductAnalysis> {
  return Object.freeze(Object.fromEntries(
    PHASE5B_SCENARIO_IDS.map(id => [id, buildPhase5bScenario(base, id)])
  ) as Record<Phase5bScenarioId, ProductAnalysis>);
}
