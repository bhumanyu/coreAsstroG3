/**
 * CAREER-FIX-01 versioned baseline expectation registry.
 *
 * Every value in this file was recorded from a REAL
 * `ProductAnalysisService.analyzeRun` execution against the named repository
 * fixture at the fixed `asOf` — never invented, never copied from reports.
 * Regenerate by running the focused baseline test locally; see
 * `docs/career/audit/CAREER-FIX-01-SOURCE-AUDIT.md` §6.
 *
 * Two deliberately separate sections per fixture:
 *
 * - `producers`: ARCHITECTURAL expectations. Which canonical artifacts the
 *   production path is contractually expected to emit for this input. These
 *   are not scores — they assert availability/failure boundaries only.
 * - `baseline`: INTENTIONALLY CHANGEABLE expectations. Semantic projections
 *   (C8/C9/C10/C11/B-series, selector outputs, occurrence counts) recorded at
 *   `registryVersion`. CAREER-FIX-02..11 are expected to change some of these;
 *   an intentional change requires a NEW registry version entry (or an
 *   in-place update with an audit-doc note), never a silent edit.
 *
 * This file contains no birth data beyond the repository fixture IDs it keys
 * on, and no private chart material.
 */

export const CAREER_BASELINE_REGISTRY_VERSION = 'career-fix-01-baseline-v3-fix09-projection' as const;

export type ProducerPresence = 'PRESENT' | 'ABSENT';

export interface CareerFixtureProducers {
  readonly c8ExpressionAnalysis: ProducerPresence;
  readonly c9DashaAnalysis: ProducerPresence;
  readonly c10D10Analysis: ProducerPresence;
  readonly b01AnalyticalAxes: ProducerPresence;
  readonly b02OutcomeAnalysis: ProducerPresence;
  readonly b04ProfessionAnalysis: ProducerPresence;
  /** Typed non-fatal failure channel; XOR with b04ProfessionAnalysis. */
  readonly b04ProfessionFailure: ProducerPresence;
  readonly b05PathwayPotential: ProducerPresence;
  readonly b06EventTimeline: ProducerPresence;
}

export interface CareerDashaLevelExpectation {
  readonly planet: string;
  readonly role: string;
  readonly effect: string;
  readonly direction: string;
  readonly strength: string;
  readonly conditionAssessment: string;
  readonly afflictionAssessed: boolean;
  readonly evidenceBasis: string;
  readonly expressionAnalysisStatus: string;
  readonly periodId: string;
}

export interface CareerBaselineExpectation {
  readonly registryVersion: typeof CAREER_BASELINE_REGISTRY_VERSION;
  readonly fixtureId: string;
  readonly asOf: string;
  readonly producers: CareerFixtureProducers;
  readonly baseline: {
    readonly productStatus: string;
    readonly c11: {
      readonly finalStatus: string;
      readonly finalDirection: string;
      readonly finalStrength: string;
      readonly confidence: string;
      readonly confidenceCoverage: string;
      readonly natalDirection: string;
      readonly natalStrength: string;
      readonly expressionStatus: string;
      readonly d10Direction: string;
      readonly d10Effect: string;
      readonly dashaEffect: string;
      readonly dashaResolutionStatus: string;
      readonly dashaDirection: string;
      readonly timingStatus: string;
      readonly transitDirection: string;
      readonly currentPressure: string;
      readonly evidenceIdCount: number;
      readonly expressionCount: number;
      readonly strongestExpressionCount: number;
      readonly challengedExpressionCount: number;
      readonly confidenceReasonCodes: readonly string[];
    };
    readonly c9: {
      readonly resolutionStatus: string;
      readonly overallEffect: string | null;
      readonly overallDirection: string;
      readonly overallStrength: string;
      readonly dominantLevel: string;
      readonly governingLevel: string;
      readonly semanticStatus: string;
      readonly diagnosticCodes: readonly string[];
      readonly levels: {
        readonly md: CareerDashaLevelExpectation;
        readonly ad: CareerDashaLevelExpectation;
        readonly pd: CareerDashaLevelExpectation;
      };
    };
    readonly c10: {
      readonly availability: string;
      readonly relationship: string;
      readonly natalDirection: string;
      readonly natalStrength: string;
      readonly d10Effect: string;
      readonly d10Direction: string;
      readonly d10Strength: string;
      readonly qualifiedDirection: string;
      readonly qualifiedStrength: string;
      readonly natalPromisePreserved: boolean;
      readonly expressionQualificationCount: number;
      readonly diagnostics: readonly string[];
    };
    readonly c8: {
      readonly status: string;
      readonly expressions: readonly {
        readonly expressionType: string;
        readonly qualificationStatus: string;
      }[];
    };
    readonly b01: {
      readonly version: string;
      readonly promise: string;
      readonly activation: string;
      readonly sustainability: string;
      readonly risk: string;
      readonly timing: string;
    };
    readonly b02: {
      readonly status: string;
      readonly candidateOutcomeCount: number;
      readonly observedOutcomeCount: number;
      readonly diagnostics: readonly string[];
      readonly guaranteedOutcomeAvailable: boolean;
      readonly numericProbabilityAvailable: boolean;
    };
    readonly b04: {
      readonly status: string;
      readonly diagnostics: readonly string[];
      readonly stageCounts: {
        readonly inputExpressions: number;
        readonly examinedExpressions: number;
        readonly d10ProcessedCandidates: number;
        readonly retainedCandidates: number;
        readonly deduplicatedCandidates: number;
        readonly uniqueCandidateFamilies: number;
        readonly promotedCandidates: number;
        readonly rankedUniqueFamilies: number;
        readonly matchedRules: number;
        readonly generatedCandidates: number;
        readonly d10QualifiedCandidates: number;
        readonly d10RemovedCandidates: number;
        readonly rankingEligibleCandidates: number;
        readonly rankedCandidates: number;
      };
      readonly candidates: readonly {
        readonly domain: string;
        readonly family: string;
        readonly d10Status: string;
        readonly basis: string;
        readonly ruleId: string;
      }[];
      readonly mappedTypes: readonly string[];
      readonly unresolvedExpressionTypes: readonly string[];
      readonly missingInputs: readonly string[];
      readonly ranking: {
        readonly policyVersion: string;
        readonly status: string;
        readonly rankedCandidateCount: number;
        readonly diagnostics: readonly string[];
      };
    };
    readonly b05: {
      readonly status: string;
      readonly verdict: string;
      readonly employmentStatus: string;
      readonly independentStatus: string;
    };
    readonly b06: {
      readonly status: string;
      readonly eventCandidateCount: number;
      readonly genericWindowCount: number;
      readonly observedOutcomeReportIdCount: number;
      readonly allTaxonomyReleaseDisabled: boolean;
      readonly guaranteedEventsAvailable: boolean;
      readonly diagnostics: readonly string[];
    };
    readonly counts: {
      readonly canonicalOccurrenceCount: number;
      readonly uniqueCanonicalOccurrenceIds: number;
      readonly uniqueResolvedCanonicalIdentities: number;
      readonly productOccurrenceRowCount: number;
      readonly explorerOccurrenceRowCount: number;
      readonly technicalStages: Readonly<Record<string, number>>;
    };
    readonly selectors: {
      readonly viewConclusion: {
        readonly confidence: string;
        readonly confidenceSource: string;
        readonly headlineSource: string;
        readonly integratedSynthesisAvailable: boolean;
        readonly primaryEvidenceCount: number;
        readonly supportingEvidenceCount: number;
        readonly challengingEvidenceCount: number;
      };
      readonly insights: {
        readonly strengthFactorCount: number;
        readonly challengeFactorCount: number;
        readonly strengthsHasSuppressed: boolean;
        readonly challengesHasSuppressed: boolean;
        readonly riskAssessment: string;
        readonly manifestationCount: number;
        readonly expressionStatus: string;
        readonly expressionCandidateCount: number;
        readonly d10Relationship: string;
        readonly professionStatus: string;
        readonly professionD10Status: string;
        readonly professionRankingStatus: string;
        readonly professionCandidateCount: number;
        readonly pathwayVerdict: string;
        readonly pathwayStatus: string;
        readonly employmentStatus: string;
        readonly independentStatus: string;
        readonly dashaStatus: string;
        readonly dashaCurrentActivation: string;
        readonly dashaCurrentPressure: string;
        readonly dashaPeriods: readonly {
          readonly level: string;
          readonly planet: string;
          readonly direction: string;
          readonly effect: string;
          readonly conditionAssessment: string;
        }[];
        readonly transitPresent: boolean;
        readonly transitStatus: string;
        readonly transitEffect: string;
        readonly timingAxisStatus: string;
        readonly timingCandidateWindowCount: number;
        readonly eventTimelineStatus: string;
        readonly eventTimelineWindowCount: number;
        readonly eventTimelineState: string;
        readonly suppressionDiagnosticCount: number;
        readonly p4Limitations: readonly string[];
      };
      readonly report: {
        readonly finalStatus: string;
        readonly finalDirection: string;
        readonly finalStrength: string;
        readonly confidence: string;
        readonly promiseStrength: string;
        readonly professionStatus: string;
        readonly professionFamilyCount: number;
        readonly pathwayVerdict: string;
        readonly pathwayStatus: string;
        readonly periodStatus: string;
        readonly periodHierarchyStatus: string;
        readonly periodItemCount: number;
        readonly supportingFactorCount: number;
        readonly challengingFactorCount: number;
        readonly eventStatus: string;
        readonly eventWindowCount: number;
        readonly limitationKeys: readonly string[];
      };
    };
  };
}

const ALL_PRODUCERS_PRESENT: CareerFixtureProducers = Object.freeze({
  c8ExpressionAnalysis: 'PRESENT',
  c9DashaAnalysis: 'PRESENT',
  c10D10Analysis: 'PRESENT',
  b01AnalyticalAxes: 'PRESENT',
  b02OutcomeAnalysis: 'PRESENT',
  b04ProfessionAnalysis: 'PRESENT',
  b04ProfessionFailure: 'ABSENT',
  b05PathwayPotential: 'PRESENT',
  b06EventTimeline: 'PRESENT'
});

function level(
  planet: string,
  role: string,
  effect: string,
  direction: string,
  strength: string,
  conditionAssessment: string,
  expressionAnalysisStatus: string,
  periodId: string,
  evidenceBasis: string = 'CONDITION_AND_RELEVANCE'
): CareerDashaLevelExpectation {
  return Object.freeze({
    planet, role, effect, direction, strength,
    conditionAssessment,
    afflictionAssessed: false,
    evidenceBasis,
    expressionAnalysisStatus,
    periodId
  });
}

const C9_DIAGNOSTIC_BASE = 'DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE';
const C9_PARTIAL = 'C9_SEMANTIC_PARTIAL_COVERAGE';
const C9_REQUIRED_UNAVAILABLE = 'C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE';

const B01_BASELINE = Object.freeze({
  version: 'B01-AXIS-PROJECTION-v1',
  promise: 'AVAILABLE',
  activation: 'PARTIAL',
  sustainability: 'UNAVAILABLE',
  risk: 'AVAILABLE',
  timing: 'AVAILABLE'
});

const B02_BASELINE = Object.freeze({
  status: 'PARTIAL',
  candidateOutcomeCount: 0,
  observedOutcomeCount: 0,
  diagnostics: Object.freeze([
    'C11_FINAL_CONCLUSION_NOT_SUPPORTIVE',
    'DASHA_ACTIVATION_NOT_ESTABLISHED',
    'NATAL_PROMISE_NOT_ESTABLISHED'
  ]),
  guaranteedOutcomeAvailable: false,
  numericProbabilityAvailable: false
});

const B05_BASELINE = Object.freeze({
  status: 'PARTIAL',
  verdict: 'NO_MODE_CANDIDATE',
  employmentStatus: 'NOT_IDENTIFIED',
  independentStatus: 'NOT_IDENTIFIED'
});

const B04_EMPTY_BASELINE = Object.freeze({
  status: 'INSUFFICIENT_DATA',
  diagnostics: Object.freeze(['NO_PROFESSION_CANDIDATES_AVAILABLE']),
  stageCounts: Object.freeze({
    inputExpressions: 0,
    examinedExpressions: 0,
    matchedRules: 0,
    generatedCandidates: 0,
    d10ProcessedCandidates: 0,
    retainedCandidates: 0,
    deduplicatedCandidates: 0,
    uniqueCandidateFamilies: 0,
    promotedCandidates: 0,
    rankedUniqueFamilies: 0,
    d10QualifiedCandidates: 0,
    d10RemovedCandidates: 0,
    rankingEligibleCandidates: 0,
    rankedCandidates: 0
  }),
  candidates: Object.freeze([]),
  mappedTypes: Object.freeze([]),
  unresolvedExpressionTypes: Object.freeze([]),
  missingInputs: Object.freeze([]),
  ranking: Object.freeze({
    policyVersion: 'B04-PROFESSION-RANKING-v1',
    status: 'UNAVAILABLE',
    rankedCandidateCount: 0,
    diagnostics: Object.freeze(['D1_NATAL_PROMISE_MIXED_CONTESTED'])
  })
});

const B06_PARTIAL_BASELINE = Object.freeze({
  status: 'PARTIAL',
  eventCandidateCount: 0,
  genericWindowCount: 0,
  observedOutcomeReportIdCount: 0,
  allTaxonomyReleaseDisabled: true,
  guaranteedEventsAvailable: false,
  diagnostics: Object.freeze([
    'B06_NATAL_CHALLENGE_LINK_UNRESOLVED',
    'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
    'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE',
    'P2_09B_NON_ACTIVATION',
    'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED'
  ])
});

const C11_CONFIDENCE_REASONS = Object.freeze(['SUPPORTING_LAYER_UNAVAILABLE']);
const P4_LIMITATIONS_FULL = Object.freeze([
  'NATAL_ASSESSMENT_PARTIAL',
  'EXPRESSION_ASSESSMENT_INCOMPLETE',
  'DASHA_ACTIVATION_INCOMPLETE',
  'D10_ASSESSMENT_PARTIAL',
  'EVIDENCE_CLASSIFICATION_CONFLICT'
]);
const P4_LIMITATIONS_NO_D10 = Object.freeze([
  'NATAL_ASSESSMENT_PARTIAL',
  'EXPRESSION_ASSESSMENT_INCOMPLETE',
  'DASHA_ACTIVATION_INCOMPLETE',
  'EVIDENCE_CLASSIFICATION_CONFLICT'
]);

export const CAREER_BASELINE_EXPECTATIONS: Readonly<Record<string, CareerBaselineExpectation>> = Object.freeze({
  'existing-chart-a': Object.freeze({
    registryVersion: CAREER_BASELINE_REGISTRY_VERSION,
    fixtureId: 'existing-chart-a',
    asOf: '2040-01-01T00:00:00.000Z',
    producers: ALL_PRODUCERS_PRESENT,
    baseline: {
      productStatus: 'READY',
      c11: {
        finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED',
        confidence: 'MEDIUM', confidenceCoverage: 'PARTIAL',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'MIXED', d10Effect: 'INSUFFICIENT_DATA',
        dashaEffect: 'INSUFFICIENT_DATA', dashaResolutionStatus: 'NOT_ASSESSED',
        dashaDirection: 'UNAVAILABLE', timingStatus: 'UNKNOWN',
        transitDirection: 'SUPPORT', currentPressure: 'NONE',
        evidenceIdCount: 45, expressionCount: 0,
        strongestExpressionCount: 0, challengedExpressionCount: 0,
        confidenceReasonCodes: C11_CONFIDENCE_REASONS
      },
      c9: {
        resolutionStatus: 'NOT_ASSESSED', overallEffect: null,
        overallDirection: 'UNAVAILABLE', overallStrength: 'UNDETERMINED',
        dominantLevel: 'NONE', governingLevel: 'MD', semanticStatus: 'UNAVAILABLE',
        diagnosticCodes: Object.freeze([
          C9_DIAGNOSTIC_BASE,
          'DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE',
          C9_PARTIAL,
          C9_REQUIRED_UNAVAILABLE
        ]),
        levels: Object.freeze({
          md: level('MERCURY', 'PRIMARY_DRIVER', 'CHALLENGES', 'CHALLENGE', 'VERY_WEAK', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:MAHADASHA:MERCURY:2023-04-04T13:13:03.349Z:2040-04-03T19:13:03.349Z'),
          ad: level('SATURN', 'MODIFIER', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:ANTARDASHA:SATURN:2037-07-25T16:04:03.349Z:2040-04-03T19:13:03.349Z'),
          pd: level('JUPITER', 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:PRATYANTARDASHA:JUPITER:2039-11-24T17:11:51.349Z:2040-04-03T19:13:03.349Z')
        })
      },
      c10: {
        availability: 'AVAILABLE', relationship: 'PRESERVES',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        d10Effect: 'INSUFFICIENT_DATA', d10Direction: 'MIXED', d10Strength: 'MODERATE',
        qualifiedDirection: 'UNDETERMINED', qualifiedStrength: 'UNDETERMINED',
        natalPromisePreserved: true, expressionQualificationCount: 0, diagnostics: Object.freeze([])
      },
      c8: { status: 'INSUFFICIENT_DATA', expressions: Object.freeze([]) },
      b01: B01_BASELINE,
      b02: B02_BASELINE,
      b04: B04_EMPTY_BASELINE,
      b05: B05_BASELINE,
      b06: B06_PARTIAL_BASELINE,
      counts: {
        canonicalOccurrenceCount: 53,
        uniqueCanonicalOccurrenceIds: 53,
        uniqueResolvedCanonicalIdentities: 45,
        productOccurrenceRowCount: 53,
        explorerOccurrenceRowCount: 53,
        technicalStages: Object.freeze({
          C4_C7: 43, C8: 0, C9: 3, C10: 7, C11: 0,
          B01: 0, B02: 0, B04: 0, B05: 0, B06: 0, OTHER: 0
        })
      },
      selectors: {
        viewConclusion: {
          confidence: 'MEDIUM', confidenceSource: 'C11_SYNTHESIS',
          headlineSource: 'C11_SYNTHESIS', integratedSynthesisAvailable: true,
          primaryEvidenceCount: 14, supportingEvidenceCount: 0, challengingEvidenceCount: 9
        },
        insights: {
          strengthFactorCount: 0, challengeFactorCount: 0,
          strengthsHasSuppressed: false, challengesHasSuppressed: false,
          riskAssessment: 'ADVERSE_EVIDENCE_PRESENT', manifestationCount: 0,
          expressionStatus: 'EXECUTED_NO_CANDIDATES', expressionCandidateCount: 0,
          d10Relationship: 'PARTIALLY_CONFIRMS',
          professionStatus: 'INSUFFICIENT_DATA', professionD10Status: 'NOT_PROVIDED',
          professionRankingStatus: 'UNAVAILABLE', professionCandidateCount: 0,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          employmentStatus: 'NOT_IDENTIFIED', independentStatus: 'NOT_IDENTIFIED',
          dashaStatus: 'AVAILABLE', dashaCurrentActivation: 'UNKNOWN', dashaCurrentPressure: 'NONE',
          dashaPeriods: Object.freeze([
            Object.freeze({ level: 'MD', planet: 'MERCURY', direction: 'CHALLENGE', effect: 'CHALLENGES', conditionAssessment: 'FULL' }),
            Object.freeze({ level: 'AD', planet: 'SATURN', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' }),
            Object.freeze({ level: 'PD', planet: 'JUPITER', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' })
          ]),
          transitPresent: true, transitStatus: 'AVAILABLE', transitEffect: 'NO_MATERIAL_TRIGGER',
          timingAxisStatus: 'AVAILABLE', timingCandidateWindowCount: 1,
          eventTimelineStatus: 'PARTIAL', eventTimelineWindowCount: 0,
          eventTimelineState: 'SUPPRESSED', suppressionDiagnosticCount: 0,
          p4Limitations: P4_LIMITATIONS_FULL
        },
        report: {
          finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED', confidence: 'MEDIUM',
          promiseStrength: 'MIXED',
          professionStatus: 'UNAVAILABLE', professionFamilyCount: 0,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          periodStatus: 'AVAILABLE', periodHierarchyStatus: 'UNKNOWN', periodItemCount: 3,
          supportingFactorCount: 0, challengingFactorCount: 9,
          eventStatus: 'PARTIAL', eventWindowCount: 0,
          limitationKeys: Object.freeze(['professionIncomplete', 'eventUnavailable'])
        }
      }
    }
  }),

  'existing-chart-b': Object.freeze({
    registryVersion: CAREER_BASELINE_REGISTRY_VERSION,
    fixtureId: 'existing-chart-b',
    asOf: '2026-01-01T00:00:00.000Z',
    producers: ALL_PRODUCERS_PRESENT,
    baseline: {
      productStatus: 'READY',
      c11: {
        finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED',
        confidence: 'MEDIUM', confidenceCoverage: 'PARTIAL',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'SUPPORT', d10Effect: 'QUALIFIES',
        dashaEffect: 'INSUFFICIENT_DATA', dashaResolutionStatus: 'NOT_ASSESSED',
        dashaDirection: 'UNAVAILABLE', timingStatus: 'UNKNOWN',
        transitDirection: 'SUPPORT', currentPressure: 'NONE',
        evidenceIdCount: 48, expressionCount: 0,
        strongestExpressionCount: 0, challengedExpressionCount: 0,
        confidenceReasonCodes: C11_CONFIDENCE_REASONS
      },
      c9: {
        resolutionStatus: 'NOT_ASSESSED', overallEffect: null,
        overallDirection: 'UNAVAILABLE', overallStrength: 'UNDETERMINED',
        dominantLevel: 'NONE', governingLevel: 'MD', semanticStatus: 'UNAVAILABLE',
        diagnosticCodes: Object.freeze([
          C9_DIAGNOSTIC_BASE,
          'DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CHALLENGES_NOT_APPROVED',
          C9_PARTIAL,
          C9_REQUIRED_UNAVAILABLE
        ]),
        levels: Object.freeze({
          md: level('RAHU', 'PRIMARY_DRIVER', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:MAHADASHA:RAHU:2011-07-27T05:52:15.352Z:2029-07-26T17:52:15.352Z'),
          ad: level('VENUS', 'MODIFIER', 'CHALLENGES', 'CHALLENGE', 'VERY_WEAK', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:ANTARDASHA:VENUS:2023-02-12T21:10:15.352Z:2026-02-12T15:10:15.352Z'),
          pd: level('KETU', 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'UNAVAILABLE',
            'DASHA:V1:PRATYANTARDASHA:KETU:2025-12-10T17:07:15.352Z:2026-02-12T15:10:15.352Z')
        })
      },
      c10: {
        availability: 'AVAILABLE', relationship: 'QUALIFIES',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        d10Effect: 'QUALIFIES', d10Direction: 'SUPPORT', d10Strength: 'WEAK',
        qualifiedDirection: 'SUPPORT', qualifiedStrength: 'WEAK',
        natalPromisePreserved: true, expressionQualificationCount: 0, diagnostics: Object.freeze([])
      },
      c8: { status: 'INSUFFICIENT_DATA', expressions: Object.freeze([]) },
      b01: B01_BASELINE,
      b02: B02_BASELINE,
      b04: B04_EMPTY_BASELINE,
      b05: B05_BASELINE,
      b06: B06_PARTIAL_BASELINE,
      counts: {
        canonicalOccurrenceCount: 55,
        uniqueCanonicalOccurrenceIds: 55,
        uniqueResolvedCanonicalIdentities: 48,
        productOccurrenceRowCount: 55,
        explorerOccurrenceRowCount: 55,
        technicalStages: Object.freeze({
          C4_C7: 48, C8: 0, C9: 3, C10: 4, C11: 0,
          B01: 0, B02: 0, B04: 0, B05: 0, B06: 0, OTHER: 0
        })
      },
      selectors: {
        viewConclusion: {
          confidence: 'MEDIUM', confidenceSource: 'C11_SYNTHESIS',
          headlineSource: 'C11_SYNTHESIS', integratedSynthesisAvailable: true,
          primaryEvidenceCount: 13, supportingEvidenceCount: 4, challengingEvidenceCount: 8
        },
        insights: {
          strengthFactorCount: 0, challengeFactorCount: 0,
          strengthsHasSuppressed: true, challengesHasSuppressed: false,
          riskAssessment: 'ADVERSE_EVIDENCE_PRESENT', manifestationCount: 0,
          expressionStatus: 'EXECUTED_NO_CANDIDATES', expressionCandidateCount: 0,
          d10Relationship: 'PARTIALLY_CONFIRMS',
          professionStatus: 'INSUFFICIENT_DATA', professionD10Status: 'NOT_PROVIDED',
          professionRankingStatus: 'UNAVAILABLE', professionCandidateCount: 0,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          employmentStatus: 'NOT_IDENTIFIED', independentStatus: 'NOT_IDENTIFIED',
          dashaStatus: 'AVAILABLE', dashaCurrentActivation: 'UNKNOWN', dashaCurrentPressure: 'NONE',
          dashaPeriods: Object.freeze([
            Object.freeze({ level: 'MD', planet: 'RAHU', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' }),
            Object.freeze({ level: 'AD', planet: 'VENUS', direction: 'CHALLENGE', effect: 'CHALLENGES', conditionAssessment: 'FULL' }),
            Object.freeze({ level: 'PD', planet: 'KETU', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' })
          ]),
          transitPresent: true, transitStatus: 'AVAILABLE', transitEffect: 'NO_MATERIAL_TRIGGER',
          timingAxisStatus: 'AVAILABLE', timingCandidateWindowCount: 1,
          eventTimelineStatus: 'PARTIAL', eventTimelineWindowCount: 0,
          eventTimelineState: 'SUPPRESSED', suppressionDiagnosticCount: 4,
          p4Limitations: P4_LIMITATIONS_NO_D10
        },
        report: {
          finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED', confidence: 'MEDIUM',
          promiseStrength: 'MIXED',
          professionStatus: 'UNAVAILABLE', professionFamilyCount: 0,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          periodStatus: 'AVAILABLE', periodHierarchyStatus: 'UNKNOWN', periodItemCount: 3,
          supportingFactorCount: 4, challengingFactorCount: 8,
          eventStatus: 'PARTIAL', eventWindowCount: 0,
          limitationKeys: Object.freeze(['professionIncomplete', 'eventUnavailable'])
        }
      }
    }
  }),

  'existing-chart-c': Object.freeze({
    registryVersion: CAREER_BASELINE_REGISTRY_VERSION,
    fixtureId: 'existing-chart-c',
    asOf: '2026-01-01T00:00:00.000Z',
    producers: ALL_PRODUCERS_PRESENT,
    baseline: {
      productStatus: 'PARTIAL',
      c11: {
        finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED',
        confidence: 'MEDIUM', confidenceCoverage: 'PARTIAL',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        expressionStatus: 'UNAVAILABLE',
        d10Direction: 'CHALLENGE', d10Effect: 'WEAKENS',
        dashaEffect: 'INSUFFICIENT_DATA', dashaResolutionStatus: 'NOT_ASSESSED',
        dashaDirection: 'UNAVAILABLE', timingStatus: 'UNKNOWN',
        transitDirection: 'SUPPORT', currentPressure: 'LOW',
        evidenceIdCount: 50, expressionCount: 4,
        strongestExpressionCount: 0, challengedExpressionCount: 0,
        confidenceReasonCodes: C11_CONFIDENCE_REASONS
      },
      c9: {
        resolutionStatus: 'NOT_ASSESSED', overallEffect: null,
        overallDirection: 'UNAVAILABLE', overallStrength: 'UNDETERMINED',
        dominantLevel: 'NONE', governingLevel: 'MD', semanticStatus: 'UNAVAILABLE',
        diagnosticCodes: Object.freeze([
          C9_DIAGNOSTIC_BASE,
          'DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED',
          C9_PARTIAL
        ]),
        levels: Object.freeze({
          md: level('JUPITER', 'PRIMARY_DRIVER', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'EXECUTED',
            'DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z',
            'CONDITION_RELEVANCE_AND_C8_EXPRESSION'),
          ad: level('SATURN', 'MODIFIER', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'PARTIAL', 'EXECUTED',
            'DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z'),
          pd: level('JUPITER', 'REFINEMENT', 'DOES_NOT_ACTIVATE', 'NEUTRAL', 'MODERATE', 'FULL', 'EXECUTED',
            'DASHA:V1:PRATYANTARDASHA:JUPITER:2025-11-21T02:47:25.237Z:2026-03-24T11:45:01.237Z',
            'CONDITION_RELEVANCE_AND_C8_EXPRESSION')
        })
      },
      c10: {
        availability: 'AVAILABLE', relationship: 'MODIFIES',
        natalDirection: 'MIXED', natalStrength: 'MIXED',
        d10Effect: 'WEAKENS', d10Direction: 'CHALLENGE', d10Strength: 'VERY_WEAK',
        qualifiedDirection: 'CHALLENGE', qualifiedStrength: 'VERY_WEAK',
        natalPromisePreserved: true, expressionQualificationCount: 4, diagnostics: Object.freeze([])
      },
      c8: {
        status: 'COMPLETE',
        expressions: Object.freeze([
          Object.freeze({ expressionType: 'FOREIGN_WORK_EXPRESSION', qualificationStatus: 'CANDIDATE' }),
          Object.freeze({ expressionType: 'INSTITUTIONAL_WORK_EXPRESSION', qualificationStatus: 'CANDIDATE' }),
          Object.freeze({ expressionType: 'ISOLATED_WORK_EXPRESSION', qualificationStatus: 'CANDIDATE' }),
          Object.freeze({ expressionType: 'REMOTE_WORK_EXPRESSION', qualificationStatus: 'CANDIDATE' })
        ])
      },
      b01: Object.freeze({
        version: 'B01-AXIS-PROJECTION-v1',
        promise: 'AVAILABLE',
        activation: 'PARTIAL',
        sustainability: 'UNAVAILABLE',
        risk: 'AVAILABLE',
        timing: 'NOT_APPLICABLE'
      }),
      b02: B02_BASELINE,
      b04: {
        status: 'PARTIAL',
        diagnostics: Object.freeze(['PROFESSION_SECTOR_MAPPING_WITHHELD', 'PROFESSION_RANKING_REJECTED_BY_D1_GATE']),
        stageCounts: Object.freeze({
          inputExpressions: 4,
          examinedExpressions: 4,
          matchedRules: 2,
          generatedCandidates: 2,
          d10ProcessedCandidates: 2,
          retainedCandidates: 2,
          deduplicatedCandidates: 0,
          uniqueCandidateFamilies: 2,
          d10QualifiedCandidates: 0,
          d10RemovedCandidates: 0,
          rankingEligibleCandidates: 2,
          promotedCandidates: 0,
          rankedUniqueFamilies: 0,
          rankedCandidates: 0
        }),
        candidates: Object.freeze([
          Object.freeze({ domain: 'FOREIGN', family: 'INTERNATIONAL_BUSINESS', d10Status: 'UNAVAILABLE', basis: 'EXPRESSION', ruleId: 'RULE_PROFESSION_FOREIGN' }),
          Object.freeze({ domain: 'REMOTE', family: 'DISTRIBUTED_TEAMWORK', d10Status: 'UNAVAILABLE', basis: 'EXPRESSION', ruleId: 'RULE_PROFESSION_REMOTE' }),
        ]),
        mappedTypes: Object.freeze(['FOREIGN_WORK_EXPRESSION', 'REMOTE_WORK_EXPRESSION']),
        unresolvedExpressionTypes: Object.freeze(['INSTITUTIONAL_WORK_EXPRESSION', 'ISOLATED_WORK_EXPRESSION']),
        missingInputs: Object.freeze([]),
        ranking: Object.freeze({
          policyVersion: 'B04-PROFESSION-RANKING-v1',
          status: 'UNAVAILABLE',
          rankedCandidateCount: 0,
          diagnostics: Object.freeze(['D1_NATAL_PROMISE_MIXED_CONTESTED'])
        })
      },
      b05: B05_BASELINE,
      b06: Object.freeze({
        status: 'UNAVAILABLE',
        eventCandidateCount: 0,
        genericWindowCount: 0,
        observedOutcomeReportIdCount: 0,
        allTaxonomyReleaseDisabled: true,
        guaranteedEventsAvailable: false,
        diagnostics: Object.freeze([
          'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
          'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE',
          'NO_P2_09B_SOURCE_WINDOWS_AVAILABLE',
          'P2_09B_NON_ACTIVATION',
        ])
      }),
      counts: {
        canonicalOccurrenceCount: 59,
        uniqueCanonicalOccurrenceIds: 59,
        uniqueResolvedCanonicalIdentities: 54,
        productOccurrenceRowCount: 59,
        explorerOccurrenceRowCount: 59,
        technicalStages: Object.freeze({
          C4_C7: 48, C8: 4, C9: 3, C10: 4, C11: 0,
          B01: 0, B02: 0, B04: 0, B05: 0, B06: 0, OTHER: 0
        })
      },
      selectors: {
        viewConclusion: {
          confidence: 'MEDIUM', confidenceSource: 'C11_SYNTHESIS',
          headlineSource: 'C11_SYNTHESIS', integratedSynthesisAvailable: true,
          primaryEvidenceCount: 14, supportingEvidenceCount: 4, challengingEvidenceCount: 9
        },
        insights: {
          strengthFactorCount: 4, challengeFactorCount: 0,
          strengthsHasSuppressed: false, challengesHasSuppressed: true,
          riskAssessment: 'ADVERSE_EVIDENCE_PRESENT', manifestationCount: 0,
          expressionStatus: 'AVAILABLE', expressionCandidateCount: 4,
          d10Relationship: 'MODIFIES',
          professionStatus: 'PARTIAL', professionD10Status: 'UNAVAILABLE',
          professionRankingStatus: 'UNAVAILABLE', professionCandidateCount: 2,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          employmentStatus: 'NOT_IDENTIFIED', independentStatus: 'NOT_IDENTIFIED',
          dashaStatus: 'AVAILABLE', dashaCurrentActivation: 'UNKNOWN', dashaCurrentPressure: 'LOW',
          dashaPeriods: Object.freeze([
            Object.freeze({ level: 'MD', planet: 'JUPITER', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' }),
            Object.freeze({ level: 'AD', planet: 'SATURN', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'PARTIAL' }),
            Object.freeze({ level: 'PD', planet: 'JUPITER', direction: 'NEUTRAL', effect: 'DOES_NOT_ACTIVATE', conditionAssessment: 'FULL' })
          ]),
          transitPresent: true, transitStatus: 'AVAILABLE', transitEffect: 'NO_MATERIAL_TRIGGER',
          timingAxisStatus: 'NOT_APPLICABLE', timingCandidateWindowCount: 0,
          eventTimelineStatus: 'UNAVAILABLE', eventTimelineWindowCount: 0,
          eventTimelineState: 'UNAVAILABLE', suppressionDiagnosticCount: 4,
          p4Limitations: P4_LIMITATIONS_FULL
        },
        report: {
          finalStatus: 'MIXED', finalDirection: 'MIXED', finalStrength: 'MIXED', confidence: 'MEDIUM',
          promiseStrength: 'MIXED',
          professionStatus: 'UNAVAILABLE', professionFamilyCount: 2,
          pathwayVerdict: 'NO_MODE_CANDIDATE', pathwayStatus: 'PARTIAL',
          periodStatus: 'AVAILABLE', periodHierarchyStatus: 'UNKNOWN', periodItemCount: 3,
          supportingFactorCount: 4, challengingFactorCount: 9,
          eventStatus: 'UNAVAILABLE', eventWindowCount: 0,
          limitationKeys: Object.freeze([
            'professionIncomplete', 'eventUnavailable',
            'expressionTypeUnresolved', 'expressionTypeUnresolved',
            'sourceWarning'
          ])
        }
      }
    }
  })
});

export function getCareerBaselineExpectation(fixtureId: string): CareerBaselineExpectation {
  const expectation = CAREER_BASELINE_EXPECTATIONS[fixtureId];
  if (!expectation) {
    throw new Error(`CAREER-FIX-01 baseline: no registry entry for fixture '${fixtureId}'`);
  }
  return expectation;
}
