import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { buildCareerEventTimeline } from '../../../domain/career/careerEventTimeline/careerEventTimelineEngine';
import type { CareerEventTimelineInput } from '../../../domain/career/careerEventTimeline/careerEventTimelineTypes';
import type { CareerAnalyticalAxes } from '../../../domain/career/careerFinalSynthesis/careerAnalyticalAxes';
import type { CareerFinalSynthesisResult } from '../../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerEventsAnalysis, CareerEvent } from '../../../domain/career/careerEvents/careerEventTypes';
import type { CareerTrajectoryAnalysis } from '../../../domain/career/careerTrajectory/careerTrajectoryTypes';
import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalPeriod
} from '../../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerOutcomeAnalysis } from '../../../domain/career/careerOutcomeQualification/careerOutcomeTypes';
import { createProductAnalysis } from './testHelpers';
import { selectCareerViewModel } from '../careerViewModel';
import {
  selectCareerInsightsViewModel,
  type CareerInsightEventTimelineState
} from '../careerInsightsViewModel';
import type { ProductAnalysis } from '../productAnalysisTypes';

/**
 * B06 consumer-boundary coverage: real `buildCareerEventTimeline` output —
 * not a hand-built DTO — is fed through selectCareerViewModel ->
 * selectCareerInsightsViewModel and the derived `eventTimelineState` is
 * asserted for each producer diagnostic combination.
 *
 * The domain CareerEventTimelineAnalysis is structurally identical to the
 * product ProductCareerEventTimeline projection (mapCareerEventTimeline is a
 * field-for-field copy), so the engine result is assigned directly — the same
 * object reference the production mapper would emit.
 */

function opportunityEvent(eventId = 'event-opportunity', activationId = 'activation-support-1'): CareerEvent {
  return {
    eventId,
    eventType: 'CAREER_OPPORTUNITY_WINDOW',
    status: 'CANDIDATE',
    timing: { type: 'DASHA_PERIOD_WINDOW', start: '2027-01-01', end: '2027-12-31' },
    evidenceIds: ['natal-identity-1', activationId],
    ruleIds: ['P2-09B-EVT-01'],
    statement: 'Generic opportunity candidate window.',
    opportunityId: 'opportunity-1',
    activationId
  };
}

function challengeEvent(eventId = 'event-challenge', activationId = 'activation-challenge-1'): CareerEvent {
  return {
    eventId,
    eventType: 'CAREER_CHALLENGE_WINDOW',
    status: 'CANDIDATE',
    timing: { type: 'DASHA_PERIOD_WINDOW', start: '2028-01-01', end: '2028-06-30' },
    evidenceIds: [activationId],
    ruleIds: ['P2-09B-EVT-02'],
    statement: 'Generic challenge candidate window.',
    opportunityId: null,
    activationId
  };
}

function makeAxes(overrides: {
  activationConflicts?: string[];
  activationSupport?: string[];
  riskSupport?: string[];
  riskConflicts?: string[];
  promiseStatus?: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
  riskStatus?: 'AVAILABLE' | 'PARTIAL' | 'UNAVAILABLE' | 'INSUFFICIENT';
} = {}): CareerAnalyticalAxes {
  return {
    version: 'B01-AXIS-PROJECTION-v1',
    promise: {
      axis: 'PROMISE', status: overrides.promiseStatus ?? 'AVAILABLE', result: { direction: 'SUPPORT', strength: 'STRONG' },
      supportingEvidenceOccurrenceIds: ['natal-occ-1'], conflictingEvidenceOccurrenceIds: [],
      ruleIds: [], coverage: { status: 'COMPLETE', availableSources: ['C4_C7_NATAL'], missingSources: [], evidenceOccurrenceCount: 1 },
      confidence: { status: 'NOT_ASSESSED', reason: 'test' }, methodVersion: 'B01-AXIS-PROJECTION-v1'
    },
    activation: {
      axis: 'ACTIVATION', status: 'AVAILABLE', result: { direction: 'SUPPORT', effect: 'ACTIVATES', semanticStatus: 'SUPPORTIVE', strength: 'STRONG', dominantLevel: 'MD' },
      supportingEvidenceOccurrenceIds: overrides.activationSupport ?? ['dasha-occ-support'], conflictingEvidenceOccurrenceIds: overrides.activationConflicts ?? [],
      ruleIds: [], coverage: { status: 'COMPLETE', availableSources: ['C9_DASHA_EVIDENCE'], missingSources: [], evidenceOccurrenceCount: 1 },
      confidence: { status: 'NOT_ASSESSED', reason: 'test' }, methodVersion: 'B01-AXIS-PROJECTION-v1'
    },
    sustainability: {
      axis: 'SUSTAINABILITY', status: 'UNAVAILABLE', result: { assessment: 'NOT_ASSESSED', requiredEvidenceFamily: 'CAREER_SUSTAINABILITY' },
      supportingEvidenceOccurrenceIds: [], conflictingEvidenceOccurrenceIds: [], ruleIds: [],
      coverage: { status: 'INSUFFICIENT', availableSources: [], missingSources: ['CAREER_SUSTAINABILITY'], evidenceOccurrenceCount: 0 },
      confidence: { status: 'NOT_ASSESSED', reason: 'test' }, methodVersion: 'B01-AXIS-PROJECTION-v1'
    },
    risk: {
      axis: 'RISK', status: overrides.riskStatus ?? 'AVAILABLE', result: { assessment: 'ADVERSE_EVIDENCE_PRESENT', conflictCount: 1, nonActivationOccurrences: [] },
      supportingEvidenceOccurrenceIds: overrides.riskSupport ?? [], conflictingEvidenceOccurrenceIds: overrides.riskConflicts ?? [],
      ruleIds: [], coverage: { status: 'COMPLETE', availableSources: ['C4_C7_NATAL', 'C9_DASHA'], missingSources: [], evidenceOccurrenceCount: 1 },
      confidence: { status: 'NOT_ASSESSED', reason: 'test' }, methodVersion: 'B01-AXIS-PROJECTION-v1'
    },
    timing: {
      axis: 'TIMING', status: 'AVAILABLE', result: { candidateWindows: [], untimedLevels: [], guarantee: 'NONE' },
      supportingEvidenceOccurrenceIds: [], conflictingEvidenceOccurrenceIds: [], ruleIds: [],
      coverage: { status: 'COMPLETE', availableSources: ['C9_DASHA'], missingSources: [], evidenceOccurrenceCount: 1 },
      confidence: { status: 'NOT_ASSESSED', reason: 'test' }, methodVersion: 'B01-AXIS-PROJECTION-v1'
    }
  } as CareerAnalyticalAxes;
}

function activationEvidence(
  identityKey: string,
  id: string,
  effect: 'ACTIVATES' | 'CHALLENGES',
  direction: 'SUPPORT' | 'CHALLENGE',
  natalRootIds: string[] = ['natal-identity-1']
): CareerDashaCanonicalEvidence {
  return {
    identityKey,
    id,
    level: 'MD',
    periodIdentityScope: 'UNSCOPED',
    planet: Planet.SUN,
    role: 'PRIMARY_DRIVER',
    effect,
    direction,
    strength: 'STRONG',
    statement: 'Canonical C9 test evidence.',
    sourceIds: ['source-' + id],
    provenance: { source: 'C9_DASHA', activationLevel: 'MD', natalRootIds }
  };
}

function canonicalPeriod(
  level: CareerDashaCanonicalPeriod['level'],
  evidence?: CareerDashaCanonicalEvidence,
  start?: string,
  end?: string
): CareerDashaCanonicalPeriod {
  const available = evidence !== undefined;
  return {
    level,
    assessment: {
      level,
      completeness: available ? 'FULL' : 'UNAVAILABLE',
      sourceCoverage: {
        relevance: available ? 'FULL' : 'UNAVAILABLE',
        condition: available ? 'FULL' : 'UNAVAILABLE',
        expression: available ? 'FULL' : 'UNAVAILABLE',
        linkage: available ? 'FULL' : 'UNAVAILABLE'
      },
      linkageFamilyCoverage: [],
      diagnostics: []
    },
    semanticStatus: evidence?.direction === 'SUPPORT' ? 'SUPPORTIVE'
      : evidence?.direction === 'CHALLENGE' ? 'CHALLENGING'
      : 'UNAVAILABLE',
    ...(evidence ? { planet: Planet.SUN } : {}),
    role: evidence?.role ?? (level === 'MD' ? 'PRIMARY_DRIVER' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT'),
    effect: evidence?.effect ?? 'UNKNOWN',
    direction: evidence?.direction ?? 'UNAVAILABLE',
    strength: evidence?.strength ?? 'UNDETERMINED',
    start,
    end,
    statement: evidence?.statement ?? `${level} period unavailable.`
  };
}

function makeOutcomeCandidate(event: CareerEvent): Record<string, unknown> {
  return {
    candidateId: 'b02-' + event.eventId,
    outcomeType: 'GENERAL_CAREER_OPPORTUNITY',
    status: 'CANDIDATE',
    qualification: 'SUPPORTED_CANDIDATE',
    qualificationBasis: 'NATAL_PROMISE_AND_LINKED_DASHA_ACTIVATION',
    sourceEventId: event.eventId,
    opportunityId: event.opportunityId,
    activationId: event.activationId,
    timing: event.timing,
    supportingEvidence: {
      natalPromiseOccurrenceIds: ['natal-occ-1'],
      activationOccurrenceIds: ['dasha-occ-support'],
      candidateEventEvidenceIds: [...event.evidenceIds],
      ruleIds: [...event.ruleIds]
    },
    executionConditions: {
      professionAnalysisStatus: 'COMPLETE',
      d10Qualification: 'QUALIFIED',
      practicalExecution: 'NOT_ASSESSED',
      requiredChecks: ['SKILLS_AND_EXPERIENCE_FIT', 'REAL_WORLD_OPPORTUNITY', 'USER_ACTION_AND_EXECUTION', 'EMPLOYER_MARKET_AND_RESOURCE_CONSTRAINTS']
    },
    counterIndications: { severity: 'LOW', evidenceOccurrenceIds: ['counter-occ-1'], conflicts: [] },
    guarantee: 'NONE'
  };
}

function makeInput(params: {
  events?: readonly CareerEvent[];
  dashaEvidence?: readonly CareerDashaCanonicalEvidence[];
  outcomeCandidates?: readonly Record<string, unknown>[];
  axes?: CareerAnalyticalAxes;
  conflicts?: readonly Record<string, unknown>[];
} = {}): CareerEventTimelineInput {
  const events = params.events ?? [opportunityEvent()];
  const dashaEvidence = params.dashaEvidence ?? [
    activationEvidence('activation-support-1', 'dasha-occ-support', 'ACTIVATES', 'SUPPORT')
  ];
  const linkedEvent = events.find(event => dashaEvidence.some(item => item.identityKey === event.activationId));
  const linkedActivation = linkedEvent
    ? dashaEvidence.find(item => item.identityKey === linkedEvent.activationId)
    : dashaEvidence[0];
  const md = canonicalPeriod('MD', linkedActivation,
    linkedEvent?.timing.start ?? '2027-01-01', linkedEvent?.timing.end ?? '2027-12-31');
  return {
    axes: params.axes ?? makeAxes(),
    finalSynthesis: {
      reasoningVersion: 'C11',
      domain: 'CAREER',
      finalStatus: 'SUPPORTED',
      finalDirection: 'SUPPORT',
      evidenceIds: ['natal-identity-1'],
      conflicts: params.conflicts ?? [],
      natalDirection: 'SUPPORT'
    } as unknown as CareerFinalSynthesisResult,
    trajectory: {
      reasoningVersion: 'P2-09A',
      domain: 'CAREER',
      opportunities: [{
        mode: 'MANAGEMENT', direction: 'SUPPORT', strength: 'STRONG', qualified: true,
        evidenceIds: ['natal-identity-1'], opportunityId: 'opportunity-1'
      }]
    } as unknown as CareerTrajectoryAnalysis,
    events: {
      reasoningVersion: 'P2-09B',
      domain: 'CAREER',
      guaranteedEventsAvailable: false,
      events,
      evidenceIds: events.flatMap(event => event.evidenceIds),
      statement: 'fixture'
    } as CareerEventsAnalysis,
    dasha: {
      md,
      ad: canonicalPeriod('AD'),
      pd: canonicalPeriod('PD'),
      evidence: dashaEvidence
    } as CareerDashaCanonicalAnalysis,
    outcomeAnalysis: {
      reasoningVersion: 'B02',
      methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
      status: 'CANDIDATES_AVAILABLE',
      candidateOutcomes: params.outcomeCandidates ?? events
        .filter(event => event.eventType === 'CAREER_OPPORTUNITY_WINDOW' || event.eventType === 'CAREER_CONDITIONAL_WINDOW')
        .map(event => makeOutcomeCandidate(event)),
      observedOutcomes: [],
      diagnostics: [],
      guaranteedOutcomeAvailable: false,
      numericProbabilityAvailable: false,
      statement: 'B02 fixture'
    } as unknown as CareerOutcomeAnalysis
  };
}

function insightsForTimeline(timeline: ReturnType<typeof buildCareerEventTimeline>) {
  const base = createProductAnalysis();
  const analysis: ProductAnalysis = createProductAnalysis({
    career: { ...base.career, eventTimeline: timeline }
  });
  const vm = selectCareerViewModel(analysis);
  return { vm, model: selectCareerInsightsViewModel(analysis, vm) };
}

describe('B06 eventTimeline consumer boundary (real engine output)', () => {
  // Retained windows remain visible when a sibling source is suppressed.
  // Real B06 output can reach UNAVAILABLE, SUPPRESSED, or WINDOWS_AVAILABLE;
  // EXECUTED_EMPTY and ABSENT remain covered by selector-level matrix tests.
  const cases: readonly {
    readonly label: string;
    readonly input: () => CareerEventTimelineInput;
    readonly expectedStatus: 'PARTIAL' | 'UNAVAILABLE';
    readonly expectedState: CareerInsightEventTimelineState;
    readonly expectedWindows: number;
  }[] = [
    {
      label: 'suppressed-only: challenge window fails natal counter-evidence linkage',
      input: () => makeInput({
        events: [challengeEvent()],
        dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE')],
        axes: makeAxes({
          activationConflicts: ['dasha-occ-challenge'],
          riskSupport: ['dasha-occ-challenge']
        })
      }),
      expectedStatus: 'PARTIAL' as const,
      expectedState: 'SUPPRESSED' as const,
      expectedWindows: 0
    },
    {
      label: 'no-natal-only: opportunity window fails B02 natal-promise qualification',
      input: () => makeInput({ events: [opportunityEvent()], outcomeCandidates: [] }),
      expectedStatus: 'PARTIAL' as const,
      expectedState: 'SUPPRESSED' as const,
      expectedWindows: 0
    },
    {
      label: 'mixed retained+suppressed: qualified challenge window coexists with an unlinked event',
      input: () => makeInput({
        events: [challengeEvent(), opportunityEvent('event-suppressed', 'activation-missing')],
        dashaEvidence: [
          activationEvidence('activation-support-1', 'dasha-occ-support', 'ACTIVATES', 'SUPPORT'),
          activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity'])
        ],
        axes: makeAxes({
          activationConflicts: ['dasha-occ-challenge'],
          riskSupport: ['dasha-occ-challenge']
        }),
        conflicts: [{
          source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
          evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
        }],
        outcomeCandidates: []
      }),
      expectedStatus: 'PARTIAL' as const,
      expectedState: 'WINDOWS_AVAILABLE' as const,
      expectedWindows: 1
    },
    {
      label: 'empty-source: no P2-09B source windows',
      input: () => makeInput({ events: [] }),
      expectedStatus: 'UNAVAILABLE' as const,
      expectedState: 'UNAVAILABLE' as const,
      expectedWindows: 0
    }
  ];

  it.each(cases)('$label -> $expectedState', ({ input, expectedStatus, expectedState, expectedWindows }) => {
    const timeline = buildCareerEventTimeline(input());
    expect(timeline.status).toBe(expectedStatus);
    expect(timeline.genericWindows).toHaveLength(expectedWindows);

    const { vm, model } = insightsForTimeline(timeline);
    // The view model carries the engine result through unmodified; the
    // Insights selector derives state from it without re-deriving windows.
    expect(vm.eventTimeline).toBe(timeline);
    expect(vm.eventTimelineDiagnostics).toEqual(timeline.diagnostics);
    expect(model.eventTimelineState).toBe(expectedState);
    expect(model.eventTimeline?.status).toBe(timeline.status);
    expect(model.eventTimeline?.genericWindows).toEqual(
      expectedState === 'WINDOWS_AVAILABLE'
        ? timeline.genericWindows.map(window => ({
            genericType: window.genericType,
            timing: window.timing
          }))
        : []
    );
    expect(model).not.toHaveProperty('eventTimelineDiagnostics');
    expect(model.eventTimeline).not.toHaveProperty('diagnostics');
  });
});
