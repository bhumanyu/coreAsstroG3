import { beforeAll, describe, expect, it } from 'vitest';
import {
  createGoldenAcceptanceProductionPipeline,
  type GoldenAcceptanceFixtureKind,
  type GoldenAcceptanceProductionResult
} from '../../../acceptance/goldenAcceptanceProductionHarness';
import type { CareerNatalAnalysis } from '../../../domain/career/careerNatalAnalysis';
import { classifyReasoningEvidence } from '../../../domain/reasoning/reasoningHierarchy';
import { deduplicateReasoningEvidence } from '../../../domain/reasoning/deduplicateEvidence';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import { selectCareerViewModel, type CareerViewModel } from '../careerViewModel';
import {
  selectCareerInsightsViewModel,
  type CareerInsightsViewModel
} from '../careerInsightsViewModel';
import type { CareerIntegratedInterpretationResult } from '../../../domain/career/careerInterpretation/careerInterpretationTypes';
import type { CareerFinalSynthesisResult } from '../../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerProfessionAnalysis } from '../../../domain/career/careerProfession/careerProfessionTypes';
import {
  CAREER_INSIGHTS_STRING_FIELDS,
  NO_PRODUCER_TEXT_PARITY,
  projectCareerViewModelForLocaleParity,
  projectForLocaleParity
} from './careerLocaleFieldInventory';

const fixtureKinds: readonly GoldenAcceptanceFixtureKind[] = ['STANDARD', 'MISSING_EVIDENCE'];

/**
 * Runtime path map: producer conclusions live on conclusionData, product DTO
 * fields under productAnalysis.career, and all five axes on
 * CareerViewModel. Insights exposes only axes.timing and narrows d10/pathways;
 * this contract asserts full source detail at the Career VM boundary rather
 * than adding selector surface.
 */
const professionPattern =
  'CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:' +
  'RELATIONSHIPS:ASPECTS:PLANET:MARS\u2192HOUSE:11|ASPECTS:PLANET:MARS\u2192HOUSE:6|' +
  'OCCUPIES:PLANET:MARS\u2192HOUSE:8';
const PROFESSION_CANDIDATE_IDS = [
  `PROF:RESEARCH:ANALYTICAL_RESEARCH:EXPRESSION:RULE_PROFESSION_RESEARCH:${professionPattern}`,
] as const;

type ExpectedPeriod = {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly planet: string;
  readonly start: string;
  readonly end: string;
  readonly direction: string;
  readonly effect: string;
  readonly strength: string;
  readonly periodId: string;
  readonly conditionAssessment: string;
};

type ExpectedScenario = {
  readonly natalPromiseConfidence: string;
  readonly c11: {
    readonly finalStatus: string;
    readonly finalDirection: string;
    readonly finalStrength: string;
    readonly confidence: string;
    readonly natalDirection: string;
    readonly natalStrength: string;
    readonly coverage: string;
  };
  readonly c8: {
    readonly status: string;
    readonly expressions: readonly { readonly expressionType: string; readonly qualificationStatus: string }[];
  };
  readonly c9: {
    readonly overallEffect: string | null;
    readonly semanticStatus: string;
    readonly overallDirection: string;
    readonly overallStrength: string;
    readonly dominantLevel: string;
    readonly governingLevel: string;
    readonly resolutionStatus: string;
    readonly periods: readonly ExpectedPeriod[];
  };
  readonly c10: {
    readonly availability: string;
    readonly d10Effect: string;
    readonly d10Direction: string;
    readonly d10Strength: string;
    readonly qualifiedDirection: string;
    readonly qualifiedStrength: string;
    readonly natalPromisePreserved: boolean;
    readonly relationship: string;
  };
  readonly axes: readonly string[];
  readonly profession: { readonly status: string; readonly candidateIds: readonly string[] };
  readonly pathway: {
    readonly status: string;
    readonly verdict: string;
    readonly modeStatus: string;
    readonly candidateCount: number;
  };
  readonly b06: {
    readonly status: string;
    readonly diagnostics: readonly string[];
    readonly windows: readonly unknown[];
  };
  readonly events: readonly unknown[];
  readonly p4: {
    readonly availability: string;
    readonly claims: readonly (readonly [string, string])[];
  };
  readonly evidence: { readonly ids: readonly string[] };
  readonly currentActivation: string | null | undefined;
  readonly insightsEventTimelineState: string;
  readonly insightP4Flags: {
    readonly available: boolean;
    readonly explainable: boolean;
    readonly sourcesSufficient: boolean;
  };
};

// These values were captured from the actual STANDARD and MISSING_EVIDENCE
// production-pipeline outputs, then pinned here independently of the selector.
const EXPECTATIONS = {
  STANDARD: {
    natalPromiseConfidence: 'MEDIUM',
    c11: {
      finalStatus: 'MIXED',
      finalDirection: 'MIXED',
      finalStrength: 'MIXED',
      confidence: 'MEDIUM',
      natalDirection: 'MIXED',
      natalStrength: 'STRONG',
      coverage: 'PARTIAL'
    },
    c8: {
      status: 'COMPLETE',
      expressions: [
        { expressionType: 'CRISIS_MANAGEMENT_WORK', qualificationStatus: 'CANDIDATE' },
        { expressionType: 'ISOLATED_WORK_EXPRESSION', qualificationStatus: 'CANDIDATE' },
        { expressionType: 'RESEARCH_WORK', qualificationStatus: 'CANDIDATE' },
        { expressionType: 'SERVICE_WORK', qualificationStatus: 'CANDIDATE' }
      ]
    },
    c9: {
      overallEffect: null,
      semanticStatus: 'UNAVAILABLE',
      overallDirection: 'UNAVAILABLE',
      overallStrength: 'UNDETERMINED',
      dominantLevel: 'NONE',
      governingLevel: 'MD',
      resolutionStatus: 'NOT_ASSESSED',
      periods: [
        {
          level: 'MD',
          planet: 'JUPITER',
          start: '2021-07-23T23:45:01.237Z',
          end: '2037-07-23T23:45:01.237Z',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          strength: 'STRONG',
          periodId: 'DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z',
          conditionAssessment: 'FULL'
        },
        {
          level: 'AD',
          planet: 'SATURN',
          start: '2023-09-11T04:33:01.237Z',
          end: '2026-03-24T11:45:01.237Z',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          strength: 'MODERATE',
          periodId: 'DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z',
          conditionAssessment: 'PARTIAL'
        },
        {
          level: 'PD',
          planet: 'SATURN',
          start: '2023-09-11T04:33:01.237Z',
          end: '2024-02-04T16:41:25.237Z',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          strength: 'MODERATE',
          periodId: 'DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z',
          conditionAssessment: 'PARTIAL'
        }
      ]
    },
    c10: {
      availability: 'AVAILABLE',
      d10Effect: 'WEAKENS',
      d10Direction: 'CHALLENGE',
      d10Strength: 'VERY_WEAK',
      qualifiedDirection: 'CHALLENGE',
      qualifiedStrength: 'VERY_WEAK',
      natalPromisePreserved: true,
      relationship: 'MODIFIES'
    },
    axes: ['AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'AVAILABLE', 'AVAILABLE'],
    profession: { status: 'PARTIAL', candidateIds: PROFESSION_CANDIDATE_IDS },
    pathway: {
      status: 'PARTIAL',
      verdict: 'NO_MODE_CANDIDATE',
      modeStatus: 'NOT_IDENTIFIED',
      candidateCount: 0
    },
    b06: {
      status: 'UNAVAILABLE',
      diagnostics: [
        'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
        'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE',
        'NO_P2_09B_SOURCE_WINDOWS_AVAILABLE',
        'P2_09B_NON_ACTIVATION',
        'P2_09B_QUALIFIED_OPPORTUNITY_MISSING'
      ],
      windows: []
    },
    events: [],
    p4: {
      availability: 'PARTIAL',
      claims: [
        ['FOUNDATION', 'PARTIAL'],
        ['OVERALL_CONCLUSION', 'ESTABLISHED'],
        ['REL:TRANSIT_CONTEXT', 'PARTIAL'],
        ['TIMING', 'ESTABLISHED'],
        ['LIMITATION:D10_NATAL', 'PARTIAL'],
        ['LIMITATION:DASHA_EXPRESSION', 'UNAVAILABLE'],
        ['LIMITATION:EXPRESSION_NATAL', 'PARTIAL']
      ]
    },
    evidence: {
      ids: [
        'CAREER_STRUCTURAL:COMMON_LORD:5:12:VENUS:VENUS:::CAREER',
        'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::ADVERSITY_DISPUTE',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER","CAREER_STRUCTURAL:COMMON_LORD:7:10:JUPITER:JUPITER:::CAREER:CHALLENGING"]:CHALLENGING',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_COMMON_LORD_7_10_JUPITER_JUPITER___CAREER","CAREER_STRUCTURAL:COMMON_LORD:7:10:JUPITER:JUPITER:::CAREER:CHALLENGING"]:SUPPORTING',
        'CAREER_STRUCTURAL:COMMON_LORD:8:9:SATURN:SATURN:::CAREER',
        'CAREER_STRUCTURAL:EXCHANGE:1:12:MERCURY:VENUS:1:12:CAREER',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:1:8:MERCURY:SATURN:7:12:CAREER',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:1:9:MERCURY:SATURN:12:7:CONTEXT',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:3:10:JUPITER:SUN:11:11:CAREER',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:3:11:MARS:SUN:8:11:CAREER',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:3:7:JUPITER:SUN:11:11:CONTEXT',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:5:7:JUPITER:VENUS:1:11:CONTEXT',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:ADVERSITY_DISPUTE',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:7:10:JUPITER:JUPITER:11:11:CAREER:CHALLENGING"]:CHALLENGING',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_HOUSE_ASPECT_7_10_JUPITER_JUPITER_11_11_CAREER","CAREER_STRUCTURAL:HOUSE_ASPECT:7:10:JUPITER:JUPITER:11:11:CAREER:CHALLENGING"]:SUPPORTING',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:7:12:JUPITER:VENUS:1:11:CAREER',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:8:9:SATURN:SATURN:7:7:CAREER',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:CHALLENGING',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:SUPPORTING',
        'CAREER_STRUCTURAL:LORD_ASPECT:3:11:MARS:SUN:8:11:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:3:6:MARS:SUN:8:11:ADVERSITY_DISPUTE',
        'CAREER_STRUCTURAL:LORD_ASPECT:5:8:SATURN:VENUS:7:1:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:5:9:SATURN:VENUS:1:7:CONTEXT',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:ADVERSITY_DISPUTE:CHALLENGING"]:CHALLENGING',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_SIXTH_HOUSE","CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:ADVERSITY_DISPUTE:CHALLENGING"]:SUPPORTING',
        'CAREER_STRUCTURAL:LORD_ASPECT:6:7:JUPITER:MARS:8:11:ADVERSITY_DISPUTE',
        'CAREER_STRUCTURAL:LORD_ASPECT:7:11:JUPITER:MARS:8:11:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:7:8:JUPITER:SATURN:7:11:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:7:9:JUPITER:SATURN:11:7:CONTEXT',
        'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:9:10:JUPITER:SATURN:11:7:CAREER',
        'CAREER_STRUCTURAL:LORD_ASPECT:9:12:SATURN:VENUS:1:7:CAREER',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:CAREER',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:ADVERSITY_DISPUTE',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:3:10:JUPITER:SUN:11:11:CAREER',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:3:7:JUPITER:SUN:11:11:CONTEXT',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:1:5:MERCURY:VENUS:12:1:CONTEXT',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:CHALLENGING',
        'CAREER_NATAL_MIXED:["CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_CAREER","CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:CAREER:CHALLENGING"]:SUPPORTING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:CAREER',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:3:11:MARS:SUN:8:11:CAREER',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:ADVERSITY_DISPUTE',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:7:11:JUPITER:MARS:8:11:CAREER',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:7:8:JUPITER:SATURN:7:11:CAREER',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:7:9:JUPITER:SATURN:11:7:CONTEXT',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:CAREER',
        'CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_CRISIS_MANAGEMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:CRISIS_MANAGEMENT:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]',
        'CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_ISOLATED_ENVIRONMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:ISOLATED_ENVIRONMENT:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]',
        'CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_RESEARCH:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:RESEARCH:PLANET:MARS:RELATIONSHIP:P[]:R[OCCUPIES:PLANET:MARS→HOUSE:8],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:OCCUPIES:PLANET:MARS→HOUSE:8]',
        'CAREER_EXPRESSION_EVIDENCE:RULE_EXPRESSION_SERVICE_EMPLOYMENT:SM[CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS]:SE[CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:PARTICIPANT_ROLE:P[PLANET:MARS]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:PATTERN:P[]:R[],CAREER_MECHANISM_EVIDENCE:CAREER_MECHANISM_CANDIDATE:CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:ASPECTS:PLANET:MARS→HOUSE:11|ASPECTS:PLANET:MARS→HOUSE:6|OCCUPIES:PLANET:MARS→HOUSE:8:SERVICE_EMPLOYMENT:PLANET:MARS:RELATIONSHIP:P[]:R[ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6],P2-03-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:ASPECTS:PLANET:MARS→HOUSE:11,P2-06D-EVIDENCE:RULE_GENERIC:6,8,11:STAR:BIDIRECTIONAL:ASPECTS:PLANET:MARS→HOUSE:11,ASPECTS:PLANET:MARS→HOUSE:6,LORD_OF:PLANET:MARS→HOUSE:11,LORD_OF:PLANET:MARS→HOUSE:6,OCCUPIES:PLANET:JUPITER→HOUSE:11,OCCUPIES:PLANET:MARS→HOUSE:8,OCCUPIES:PLANET:MOON→HOUSE:8:ASPECTS:PLANET:MARS→HOUSE:6]',
        'CAREER_DASHA:AD:DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z:SATURN:MODIFIER:DOES_NOT_ACTIVATE',
        'CAREER_DASHA:MD:DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z:JUPITER:PRIMARY_DRIVER:ACTIVATES',
        'CAREER_DASHA:PD:DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z:SATURN:REFINEMENT:DOES_NOT_ACTIVATE',
        'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING:CHALLENGE:WEAKENS:VERY_WEAK'
      ]
    },
    currentActivation: 'UNKNOWN',
    insightsEventTimelineState: 'UNAVAILABLE',
    insightP4Flags: { available: false, explainable: false, sourcesSufficient: true }
  },
  MISSING_EVIDENCE: {
    natalPromiseConfidence: 'LOW',
    c11: {
      finalStatus: 'INSUFFICIENT_DATA',
      finalDirection: 'UNAVAILABLE',
      finalStrength: 'UNDETERMINED',
      confidence: 'LOW',
      natalDirection: 'UNAVAILABLE',
      natalStrength: 'UNDETERMINED',
      coverage: 'INSUFFICIENT'
    },
    c8: { status: 'INSUFFICIENT_DATA', expressions: [] },
    c9: {
      overallEffect: null,
      semanticStatus: 'UNAVAILABLE',
      overallDirection: 'UNAVAILABLE',
      overallStrength: 'UNDETERMINED',
      dominantLevel: 'NONE',
      governingLevel: 'MD',
      resolutionStatus: 'INSUFFICIENT_DATA',
      periods: [
        {
          level: 'MD',
          planet: 'JUPITER',
          start: '2021-07-23T23:45:01.237Z',
          end: '2037-07-23T23:45:01.237Z',
          direction: 'UNAVAILABLE',
          effect: 'INSUFFICIENT_DATA',
          strength: 'UNDETERMINED',
          periodId: 'DASHA:V1:MAHADASHA:JUPITER:2021-07-23T23:45:01.237Z:2037-07-23T23:45:01.237Z',
          conditionAssessment: 'UNAVAILABLE'
        },
        {
          level: 'AD',
          planet: 'SATURN',
          start: '2023-09-11T04:33:01.237Z',
          end: '2026-03-24T11:45:01.237Z',
          direction: 'UNAVAILABLE',
          effect: 'INSUFFICIENT_DATA',
          strength: 'UNDETERMINED',
          periodId: 'DASHA:V1:ANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2026-03-24T11:45:01.237Z',
          conditionAssessment: 'UNAVAILABLE'
        },
        {
          level: 'PD',
          planet: 'SATURN',
          start: '2023-09-11T04:33:01.237Z',
          end: '2024-02-04T16:41:25.237Z',
          direction: 'UNAVAILABLE',
          effect: 'INSUFFICIENT_DATA',
          strength: 'UNDETERMINED',
          periodId: 'DASHA:V1:PRATYANTARDASHA:SATURN:2023-09-11T04:33:01.237Z:2024-02-04T16:41:25.237Z',
          conditionAssessment: 'UNAVAILABLE'
        }
      ]
    },
    c10: {
      availability: 'UNAVAILABLE',
      d10Effect: 'UNAVAILABLE',
      d10Direction: 'UNAVAILABLE',
      d10Strength: 'UNDETERMINED',
      qualifiedDirection: 'UNAVAILABLE',
      qualifiedStrength: 'UNDETERMINED',
      natalPromisePreserved: true,
      relationship: 'UNAVAILABLE'
    },
    axes: ['INSUFFICIENT', 'PARTIAL', 'UNAVAILABLE', 'PARTIAL', 'INSUFFICIENT'],
    profession: { status: 'INSUFFICIENT_DATA', candidateIds: [] },
    pathway: {
      status: 'PARTIAL',
      verdict: 'NO_MODE_CANDIDATE',
      modeStatus: 'NOT_IDENTIFIED',
      candidateCount: 0
    },
    b06: {
      status: 'UNAVAILABLE',
      diagnostics: [
        'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
        'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE',
        'NO_P2_09B_SOURCE_WINDOWS_AVAILABLE',
        'P2_09B_PERIOD_EVIDENCE_UNAVAILABLE'
      ],
      windows: []
    },
    events: [],
    p4: {
      availability: 'INSUFFICIENT',
      claims: [
        ['FOUNDATION', 'INSUFFICIENT'],
        ['OVERALL_CONCLUSION', 'INSUFFICIENT'],
        ['REL:TRANSIT_CONTEXT', 'PARTIAL'],
        ['TIMING', 'ESTABLISHED'],
        ['LIMITATION:D10_NATAL', 'UNAVAILABLE'],
        ['LIMITATION:DASHA_EXPRESSION', 'UNAVAILABLE'],
        ['LIMITATION:EXPRESSION_NATAL', 'PARTIAL']
      ]
    },
    evidence: { ids: [] },
    currentActivation: undefined,
    insightsEventTimelineState: 'UNAVAILABLE',
    insightP4Flags: { available: false, explainable: false, sourcesSufficient: true }
  }
} as const satisfies Readonly<Record<GoldenAcceptanceFixtureKind, ExpectedScenario>>;

type AxisStatusShape = {
  readonly promise: { readonly status: string };
  readonly activation: { readonly status: string };
  readonly sustainability: { readonly status: string };
  readonly risk: { readonly status: string };
  readonly timing: { readonly status: string };
};

function axisStatuses(axes: AxisStatusShape | null | undefined): readonly string[] | undefined {
  return axes
    ? [axes.promise.status, axes.activation.status, axes.sustainability.status, axes.risk.status, axes.timing.status]
    : undefined;
}

type PeriodShape = {
  readonly level: string;
  readonly planet?: string;
  readonly start?: string;
  readonly end?: string;
  readonly direction: string;
  readonly effect: string;
  readonly strength?: string;
  readonly periodId?: string;
  readonly conditionAssessment?: string;
};

function periodPresentation(periods: readonly PeriodShape[] | undefined) {
  return (periods ?? []).map(({ level, planet, start, end, direction, effect, conditionAssessment }) => ({
    level, planet, start, end, direction, effect, conditionAssessment
  }));
}

function expressionRows(
  expressions: readonly { readonly expressionType: string; readonly qualificationStatus: string }[] | undefined
) {
  return (expressions ?? []).map(({ expressionType, qualificationStatus }) => ({ expressionType, qualificationStatus }));
}

function requireValue<T>(value: T | null | undefined, label: string): T {
  if (value === null || value === undefined) throw new Error(`Expected canonical ${label} to be present`);
  return value;
}

const INTERPRETATION_AVAILABILITIES = ['AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'INSUFFICIENT'] as const;

/**
 * P4 must preserve C11 verdict authority: the canonical conclusion object is
 * carried by reference, the OVERALL_CONCLUSION claim restates only C11-owned
 * parameters, every canonical source reference cites C11, the OVERALL
 * narrative section lists the claim, and no natal-authority diagnostic fires.
 */
function assertP4PreservesC11Authority(
  c11: CareerFinalSynthesisResult,
  p4: CareerIntegratedInterpretationResult
): void {
  expect(p4.canonicalConclusion).toBe(c11);

  const claim = requireValue(
    p4.claims.find(candidate => candidate.id === 'OVERALL_CONCLUSION'),
    'P4 OVERALL_CONCLUSION claim'
  );
  expect(claim.kind).toBe('OVERALL_CONCLUSION');
  expect(claim.status).toBe(c11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'ESTABLISHED');
  expect(claim.statementCode).toBe('OVERALL_CANONICAL');
  expect(claim.parameters).toMatchObject({
    finalStatus: c11.finalStatus,
    finalDirection: c11.finalDirection,
    finalStrength: c11.finalStrength,
    confidence: c11.confidence
  });
  expect(claim.parameters.confidence).toBe(c11.confidence);

  const references = claim.canonicalSourceReferences;
  expect(references.length).toBeGreaterThan(0);
  expect(references.every(reference => reference.source === 'C11')).toBe(true);
  for (const field of ['finalStatus', 'finalDirection', 'finalStrength', 'confidence']) {
    expect(references).toContainEqual({ source: 'C11', field });
  }

  const section = requireValue(
    p4.narrative.sections.find(candidate => candidate.sectionId === 'OVERALL'),
    'P4 OVERALL narrative section'
  );
  expect(INTERPRETATION_AVAILABILITIES).toContain(section.status);
  expect(section.status).toBe(c11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'AVAILABLE');
  expect(section.claimIds).toContain('OVERALL_CONCLUSION');

  expect(p4.diagnostics).not.toContain('P4_NATAL_AUTHORITY_PROTECTED');
}

function structuredViewModel(vm: CareerViewModel) {
  return {
    conclusion: {
      confidence: vm.conclusion.confidence,
      confidenceSource: vm.conclusion.confidenceSource,
      headlineSource: vm.conclusion.headlineSource,
      integratedSynthesisAvailable: vm.conclusion.integratedSynthesisAvailable
    },
    axes: axisStatuses(vm.analyticalAxes),
    dasha: {
      currentActivation: vm.dasha.currentActivation,
      periods: periodPresentation(vm.dasha.periods)
    },
    profession: vm.profession.candidates.map(({ candidateId, family, d10Status }) => ({
      candidateId, family, d10Status
    })),
    pathways: vm.pathwayPotential && {
      status: vm.pathwayPotential.status,
      verdict: vm.pathwayPotential.verdict,
      employment: { status: vm.pathwayPotential.employment.status, candidateCount: vm.pathwayPotential.employment.candidateCount },
      independent: { status: vm.pathwayPotential.independent.status, candidateCount: vm.pathwayPotential.independent.candidateCount }
    },
    evidence: vm.evidence.map(({ id, direction, role, technical }) => ({
      id, direction, role, source: technical.source, ruleId: technical.ruleId
    }))
  };
}

function structuredInsights(model: CareerInsightsViewModel) {
  return {
    outlook: {
      verdictExists: model.outlook.verdictExists,
      finalStatus: model.outlook.finalStatus,
      finalDirection: model.outlook.finalDirection,
      finalStrength: model.outlook.finalStrength,
      confidence: model.outlook.confidence,
      confidenceSource: model.outlook.confidenceSource,
      natalStrength: model.outlook.natalStrength,
      natalConfidence: model.outlook.natalConfidence
    },
    expression: model.expression.candidates,
    d10: model.d10.relationship,
    profession: model.profession.candidates.map(({ candidateId, family, d10Status, rankingEligibility }) => ({
      candidateId, family, d10Status, rankingEligibility
    })),
    pathways: model.pathways && {
      status: model.pathways.status,
      verdict: model.pathways.verdict,
      employment: model.pathways.employment.status,
      independent: model.pathways.independent.status
    },
    timing: {
      status: model.axes?.timing.status,
      windows: model.axes?.timing.result?.candidateWindows
    },
    dasha: {
      currentActivation: model.dasha.currentActivation,
      periods: periodPresentation(model.dasha.periods)
    },
    eventTimeline: {
      state: model.eventTimelineState,
      status: model.eventTimeline?.status,
      windows: model.eventTimeline?.genericWindows
    },
    factorIds: {
      strengths: model.strengths.factors.map(({ evidence, eligibility }) => [evidence.id, eligibility]),
      challenges: model.challenges.factors.map(({ evidence, eligibility }) => [evidence.id, eligibility])
    }
  };
}

describe.each(fixtureKinds)('Phase 5B canonical production acceptance: %s', fixtureKind => {
  const expected = EXPECTATIONS[fixtureKind];
  let production: GoldenAcceptanceProductionResult;

  beforeAll(() => {
    production = createGoldenAcceptanceProductionPipeline('CAREER', fixtureKind).run() as GoldenAcceptanceProductionResult;
  });

  it('pins canonical C11/C8/C9/C10, B01/B04/B05/B06 and P4 producer outputs', () => {
    const conclusionData = requireValue(production.career.conclusionData, 'conclusionData');
    const artifacts = requireValue(conclusionData.internalArtifacts, 'internalArtifacts');
    const c11 = requireValue(conclusionData.canonicalCareerFinalSynthesis, 'C11');
    const c8 = requireValue(artifacts.canonicalExpressionAnalysis, 'C8');
    const c9 = requireValue(artifacts.canonicalDashaAnalysis, 'C9');
    const c10 = requireValue(artifacts.canonicalD10Analysis, 'C10');
    const profession = requireValue<CareerProfessionAnalysis>(conclusionData.careerProfessionAnalysis, 'B04');
    const timeline = requireValue(conclusionData.careerEventTimeline, 'B06');
    const p4 = requireValue<CareerIntegratedInterpretationResult>(
      conclusionData.careerIntegratedInterpretation,
      'P4'
    );

    expect({
      finalStatus: c11.finalStatus,
      finalDirection: c11.finalDirection,
      finalStrength: c11.finalStrength,
      confidence: c11.confidence,
      natalDirection: c11.natalDirection,
      natalStrength: c11.natalStrength,
      coverage: c11.confidenceCoverage.status
    }).toEqual(expected.c11);
    expect({
      status: c8.status,
      expressions: expressionRows(c8.expressions)
    }).toEqual(expected.c8);
    expect({
      overallEffect: c9.overallEffect,
      semanticStatus: c9.semanticStatus,
      overallDirection: c9.overallDirection,
      overallStrength: c9.overallStrength,
      dominantLevel: c9.dominantLevel,
      governingLevel: c9.governingLevel,
      resolutionStatus: c9.resolutionStatus,
      periods: [c9.md, c9.ad, c9.pd].map(period => ({
        level: period.level,
        planet: period.planet,
        start: period.start,
        end: period.end,
        direction: period.direction,
        effect: period.effect,
        strength: period.strength,
        periodId: period.periodId,
        conditionAssessment: period.conditionAssessment
      }))
    }).toEqual(expected.c9);
    expect({
      availability: c10.availability,
      d10Effect: c10.d10Effect,
      d10Direction: c10.d10Direction,
      d10Strength: c10.d10Strength,
      qualifiedDirection: c10.qualifiedDirection,
      qualifiedStrength: c10.qualifiedStrength,
      natalPromisePreserved: c10.natalPromisePreserved,
      relationship: c10.relationship
    }).toEqual(expected.c10);
    expect(axisStatuses(conclusionData.careerAnalyticalAxes)).toEqual(expected.axes);
    expect({
      status: profession.status,
      candidateIds: profession.candidates.map(candidate => candidate.candidateId)
    }).toEqual(expected.profession);
    expect({
      status: timeline.status,
      diagnostics: timeline.diagnostics,
      windows: timeline.genericWindows
    }).toEqual(expected.b06);

    expect(conclusionData.careerEvents).toBeDefined();
    expect(conclusionData.careerEvents?.events).toEqual(expected.events);
    expect({
      availability: p4.availability,
      claims: p4.claims.map(({ id, status }) => [id, status] as const)
    }).toEqual(expected.p4);
    assertP4PreservesC11Authority(c11, p4);
  });

  it('pins the ProductAnalysis projection against the canonical expectations', () => {
    const career = production.productAnalysis.career;
    expect(career.synthesis).toMatchObject({
      finalStatus: expected.c11.finalStatus,
      finalDirection: expected.c11.finalDirection,
      finalStrength: expected.c11.finalStrength,
      confidence: expected.c11.confidence,
      natalDirection: expected.c11.natalDirection,
      natalStrength: expected.c11.natalStrength
    });
    expect(expressionRows(career.expression?.candidates)).toEqual(expected.c8.expressions);
    expect(career.d10.relationship).toBe(expected.c10.relationship);
    expect(axisStatuses(career.analyticalAxes)).toEqual(expected.axes);
    expect({
      status: career.profession?.status,
      candidateIds: career.profession?.candidates.map(candidate => candidate.candidateId)
    }).toEqual(expected.profession);

    const pathways = requireValue(career.pathwayPotential, 'B05 ProductAnalysis projection');
    expect(pathways).toMatchObject({
      status: expected.pathway.status,
      verdict: expected.pathway.verdict,
      employment: { status: expected.pathway.modeStatus, candidateCount: expected.pathway.candidateCount },
      independent: { status: expected.pathway.modeStatus, candidateCount: expected.pathway.candidateCount }
    });
    expect(career.eventTimeline).toMatchObject({
      status: expected.b06.status,
      genericWindows: expected.b06.windows
    });
    expect(career.promise.confidence).toBe(expected.natalPromiseConfidence);
    expect(career.activation.dasha.periods.map(period => ({
      level: period.level,
      planet: period.planet,
      start: period.start,
      end: period.end,
      direction: period.direction,
      effect: period.effect,
      periodId: period.periodId,
      conditionAssessment: period.conditionAssessment
    }))).toEqual(expected.c9.periods.map(({ strength: _strength, ...period }) => period));
  });

  it('pins the Career and Insights selectors, keeping C11 confidence authoritative', () => {
    const vm = selectCareerViewModel(production.productAnalysis);
    const insights = selectCareerInsightsViewModel(production.productAnalysis, vm, { language: 'en' });
    const expectedPeriods = expected.c9.periods.map(({ periodId: _id, strength: _strength, ...period }) => period);
    const canonicalC11 = requireValue(
      production.career.conclusionData?.canonicalCareerFinalSynthesis,
      'canonical C11'
    );
    const natalPromise = production.productAnalysis.career.promise;

    expect(canonicalC11.confidence).toBe(expected.c11.confidence);
    expect(vm.conclusion).toMatchObject({
      confidence: expected.c11.confidence,
      confidenceSource: 'C11_SYNTHESIS',
      headlineSource: 'C11_SYNTHESIS',
      integratedSynthesisAvailable: true
    });
    expect(vm.conclusion.confidence).toBe(canonicalC11.confidence);
    expect(vm.conclusion.confidence).toBe(production.productAnalysis.career.synthesis?.confidence);
    expect(natalPromise.confidence).toBe(expected.natalPromiseConfidence);
    expect(vm.promise.confidence).toBe(expected.natalPromiseConfidence);
    expect(vm.promise.confidence).toBe(natalPromise.confidence);
    expect(expressionRows(vm.expression.candidates)).toEqual(expected.c8.expressions);
    expect(vm.d10.relationship).toBe(expected.c10.relationship);
    expect(axisStatuses(vm.analyticalAxes)).toEqual(expected.axes);
    expect(vm.profession.candidates.map(candidate => candidate.candidateId)).toEqual(expected.profession.candidateIds);
    expect(vm.pathwayPotential).toMatchObject({
      status: expected.pathway.status,
      verdict: expected.pathway.verdict,
      employment: { status: expected.pathway.modeStatus, candidateCount: expected.pathway.candidateCount },
      independent: { status: expected.pathway.modeStatus, candidateCount: expected.pathway.candidateCount }
    });
    expect(vm.dasha.currentActivation).toBe(expected.currentActivation);
    expect(periodPresentation(vm.dasha.periods)).toEqual(expectedPeriods);
    expect(vm.eventTimeline).toMatchObject({ status: expected.b06.status, genericWindows: expected.b06.windows });

    expect(insights.outlook).toMatchObject({
      verdictExists: true,
      finalStatus: expected.c11.finalStatus,
      finalDirection: expected.c11.finalDirection,
      finalStrength: expected.c11.finalStrength,
      confidence: expected.c11.confidence,
      confidenceSource: 'C11_SYNTHESIS',
      natalStrength: expected.c11.natalStrength,
      natalConfidence: expected.natalPromiseConfidence,
      p4Available: expected.insightP4Flags.available,
      p4Explainable: expected.insightP4Flags.explainable,
      p4SourcesSufficient: expected.insightP4Flags.sourcesSufficient
    });
    expect(insights.outlook.confidence).toBe(production.productAnalysis.career.synthesis?.confidence);
    expect(insights.outlook.natalConfidence).toBe(expected.natalPromiseConfidence);
    expect(insights.outlook.natalConfidence).toBe(production.productAnalysis.career.promise.confidence);
    expect(insights.outlook.natalConfidence).toBe(vm.promise.confidence);
    expect(expressionRows(insights.expression.candidates)).toEqual(expected.c8.expressions);
    expect(insights.d10.relationship).toBe(expected.c10.relationship);
    expect(insights.profession.candidates.map(candidate => candidate.candidateId)).toEqual(expected.profession.candidateIds);
    expect(insights.pathways).toMatchObject({
      status: expected.pathway.status,
      verdict: expected.pathway.verdict,
      employment: { status: expected.pathway.modeStatus },
      independent: { status: expected.pathway.modeStatus }
    });
    expect(insights.axes?.timing.status).toBe(expected.axes[4]);
    expect(insights.dasha.currentActivation).toBe(expected.currentActivation ?? undefined);
    expect(periodPresentation(insights.dasha.periods)).toEqual(expectedPeriods);
    expect(insights.eventTimelineState).toBe(expected.insightsEventTimelineState);
    expect(insights.eventTimeline?.genericWindows).toEqual(expected.b06.windows);

    // P4 selector projection: the product boundary drops claim parameters, so
    // C11 authority is asserted on kind/status/statementCode/references here.
    const p4Projection = requireValue(vm.integratedInterpretation, 'P4 CareerViewModel projection');
    expect(p4Projection.availability).toBe(expected.p4.availability);
    expect(p4Projection.sourcePresent.c11).toBe(true);
    expect(p4Projection.sourceStatus.c11).toBe(expected.c11.coverage);
    expect(p4Projection.diagnostics).not.toContain('P4_NATAL_AUTHORITY_PROTECTED');
    const projectedOverall = requireValue(
      p4Projection.claims.find(claim => claim.id === 'OVERALL_CONCLUSION'),
      'P4 OVERALL_CONCLUSION selector claim'
    );
    expect(projectedOverall).toMatchObject({
      kind: 'OVERALL_CONCLUSION',
      status: canonicalC11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'ESTABLISHED',
      statementCode: 'OVERALL_CANONICAL',
      sourceAssessments: ['C11']
    });
    const projectedReferences = projectedOverall.canonicalSourceReferences;
    expect(projectedReferences.length).toBeGreaterThan(0);
    expect(projectedReferences.every(reference => reference.source === 'C11')).toBe(true);
    for (const field of ['finalStatus', 'finalDirection', 'finalStrength', 'confidence']) {
      expect(projectedReferences).toContainEqual({ source: 'C11', field });
    }
    const projectedSection = requireValue(
      p4Projection.sections.find(section => section.id === 'OVERALL'),
      'P4 OVERALL selector section'
    );
    expect(INTERPRETATION_AVAILABILITIES).toContain(projectedSection.status);
    expect(projectedSection.status).toBe(canonicalC11.finalStatus === 'INSUFFICIENT_DATA' ? 'INSUFFICIENT' : 'AVAILABLE');
    expect(projectedSection.claimIds).toContain('OVERALL_CONCLUSION');
  });

  it('preserves distinct structural facets and one semantic vote per natal identity', () => {
    const natal = requireValue<CareerNatalAnalysis>(production.career.conclusionData?.internalArtifacts?.natal, 'C4-C7 natal');
    const structural = natal.structural.evidence;
    const expectedNatalIds = expected.evidence.ids.filter(id =>
      id.startsWith('CAREER_STRUCTURAL:') || id.startsWith('CAREER_NATAL_MIXED:'));
    const rows = production.career.evidence.filter(row => row.phase === 'NATAL_PROMISE');
    expect(rows.map(row => row.id)).toEqual(expectedNatalIds);
    expect(new Set(rows.map(row => row.id)).size).toBe(rows.length);

    // C4 facets have unique occurrence IDs. The correlated sixth-house facets
    // may share a semantic owner but must never appear as two weighted votes.
    expect(new Set(structural.map(row => row.id)).size).toBe(structural.length);
    expect(new Set(natal.evidence.map(row => row.identityKey)).size).toBe(natal.evidence.length);
    const structuralIds = new Set(structural.map(row => row.id));
    const ownerIds = natal.evidence.flatMap(row => row.sourceIds.filter(id => structuralIds.has(id)));
    expect(new Set(ownerIds).size).toBe(ownerIds.length);
    expect([...ownerIds].sort()).toEqual([...structuralIds].sort());

    const weighted = classifyReasoningEvidence(rows);
    const canonical = deduplicateReasoningEvidence(weighted);
    expect(canonical.map(row => row.identityKey).sort()).toEqual(natal.evidence.map(row => row.identityKey).sort());
    for (const source of natal.evidence) {
      const occurrences = rows.filter(row => row.identityKey === source.identityKey);
      expect(occurrences.every(row => row.ruleId === source.ruleId)).toBe(true);
      if (source.direction === 'MIXED') {
        expect(occurrences.map(row => row.polarity).sort()).toEqual(['CHALLENGING', 'SUPPORTING']);
        const semantic = requireValue(canonical.find(row => row.identityKey === source.identityKey), 'MIXED semantic owner');
        expect(semantic.direction).toBe('MIXED');
        expect(semantic.sourceIds).toEqual(occurrences.map(row => row.id).sort());
        expect(semantic.weight).toBe(Math.max(...weighted.filter(row => row.identityKey === source.identityKey).map(row => row.weight)));
      } else {
        expect(occurrences).toHaveLength(1);
      }
    }
    const raw = production.productAnalysis.career.evidence.filter(row =>
      row.id.startsWith('CAREER_STRUCTURAL:') || row.id.startsWith('CAREER_NATAL_MIXED:'));
    const displayed = selectCareerViewModel(production.productAnalysis).evidence.filter(row =>
      row.id.startsWith('CAREER_STRUCTURAL:') || row.id.startsWith('CAREER_NATAL_MIXED:'));
    expect(raw.map(row => row.id)).toEqual(expectedNatalIds);
    expect(displayed.map(row => row.id)).toEqual(expectedNatalIds);
  });

  it('preserves canonical evidence occurrence identity and first-wins mapping', () => {
    const producerEvidence = production.career.evidence;
    const raw = production.productAnalysis.career.evidence;
    const vm = selectCareerViewModel(production.productAnalysis);
    const firstOccurrences = raw.filter((item, index) => raw.findIndex(other => other.id === item.id) === index);

    expect(producerEvidence.map(item => item.id)).toEqual(expected.evidence.ids);
    expect(raw.map(item => item.id)).toEqual(expected.evidence.ids);
    expect(vm.evidence.map(item => item.id)).toEqual(firstOccurrences.map(item => item.id));
    expect(vm.evidence.map(item => item.id)).toEqual(expected.evidence.ids);
    expect(new Set(vm.evidence.map(item => item.id)).size).toBe(vm.evidence.length);
    for (const mapped of vm.evidence) {
      const first = firstOccurrences.find(item => item.id === mapped.id);
      expect(first).toBeDefined();
      expect(mapped.direction).toBe(first?.direction);
      expect(mapped.role).toBe(first?.role);
      expect(mapped.technical.source).toBe(first?.source);
      expect(mapped.technical.ruleId).toBe(first?.ruleId);
    }
  });

  it('preserves structured contract values across EN/HI projections', () => {
    const analysis = production.productAnalysis;
    const enVm = selectCareerViewModel(analysis, resolveUserFacingCopy('en'));
    const hiVm = selectCareerViewModel(analysis, resolveUserFacingCopy('hi'));
    const en = selectCareerInsightsViewModel(analysis, enVm, { language: 'en' });
    const hi = selectCareerInsightsViewModel(analysis, hiVm, { language: 'hi' });

    expect(projectCareerViewModelForLocaleParity(hiVm)).toEqual(projectCareerViewModelForLocaleParity(enVm));
    expect(projectForLocaleParity(hi, CAREER_INSIGHTS_STRING_FIELDS, NO_PRODUCER_TEXT_PARITY))
      .toEqual(projectForLocaleParity(en, CAREER_INSIGHTS_STRING_FIELDS, NO_PRODUCER_TEXT_PARITY));

    // Direct structured assertions supplement the inventory projection so
    // enum, identity, period and evidence contracts remain explicit here.
    expect(structuredViewModel(hiVm)).toEqual(structuredViewModel(enVm));
    expect(structuredInsights(hi)).toEqual(structuredInsights(en));
  });
});

/**
 * Fixture limits: the production harness exposes only STANDARD and
 * MISSING_EVIDENCE. These cover C11 PARTIAL and INSUFFICIENT confidence
 * coverage; canonical absent-verdict and COMPLETE-coverage cases require a
 * new approved fixture. C8 qualified-vs-candidate, B05 absent-vs-executed-
 * empty, and B06 non-UNAVAILABLE states remain covered at the synthetic or
 * engine/selector boundary by the unchanged Phase 5B and B06 tests. This
 * canonical test asserts only states emitted by the harness.
 */
