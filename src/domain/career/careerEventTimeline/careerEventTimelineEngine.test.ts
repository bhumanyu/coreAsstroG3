import { Planet } from '../../../types';
import { describe, expect, it } from 'vitest';
import { buildCareerEventTimeline, CAREER_EVENT_SPECIFIC_RULE_CATALOGUE } from './careerEventTimelineEngine';
import type {
  CareerEventTimelineInput
} from './careerEventTimelineTypes';
import type { CareerAnalyticalAxes } from '../careerFinalSynthesis/careerAnalyticalAxes';
import type { CareerFinalSynthesisResult } from '../careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerEventsAnalysis, CareerEvent } from '../careerEvents/careerEventTypes';
import type { CareerTrajectoryAnalysis } from '../careerTrajectory/careerTrajectoryTypes';
import type { CareerDashaCanonicalAnalysis } from '../careerDasha/careerDashaCanonicalTypes';
import type { CareerOutcomeAnalysis } from '../careerOutcomeQualification/careerOutcomeTypes';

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

function makeDasha(evidence: readonly Record<string, unknown>[]): CareerDashaCanonicalAnalysis {
  const period = (level: 'MD' | 'AD' | 'PD', start: string, end: string) => {
    const activation = evidence.find(item => item.level === level);
    return { level, planet: activation?.planet, role: activation?.role, effect: activation?.effect, direction: activation?.direction, start, end };
  };
  return {
    evidence,
    md: period('MD', '2027-01-01', '2027-12-31'),
    ad: period('AD', '2028-01-01', '2028-06-30'),
    pd: period('PD', '2027-06-01', '2027-07-01')
  } as unknown as CareerDashaCanonicalAnalysis;
}

function activationEvidence(
  identityKey: string,
  id: string,
  effect: 'ACTIVATES' | 'CHALLENGES',
  direction: 'SUPPORT' | 'CHALLENGE',
  natalRootIds: string[] = ['natal-identity-1']
): Record<string, unknown> {
  return {
    identityKey,
    id,
    level: effect === 'CHALLENGES' ? 'AD' : 'MD',
    periodIdentityScope: 'UNSCOPED',
    planet: Planet.SUN,
    role: 'PRIMARY_DRIVER',
    effect,
    direction,
    strength: 'STRONG',
    statement: 'Canonical C9 test evidence.',
    sourceIds: ['source-' + id],
    provenance: { source: 'C9_DASHA', activationLevel: effect === 'CHALLENGES' ? 'AD' : 'MD', natalRootIds }
  };
}

function makeOutcomeCandidate(
  event: CareerEvent,
  activationOccurrenceIds: readonly string[] = ['dasha-occ-support']
): Record<string, unknown> {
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
      activationOccurrenceIds: [...activationOccurrenceIds],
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
  dashaEvidence?: readonly Record<string, unknown>[];
  outcomeCandidates?: readonly Record<string, unknown>[];
  observedOutcomes?: readonly Record<string, unknown>[];
  axes?: CareerAnalyticalAxes;
  conflicts?: readonly Record<string, unknown>[];
  synthesis?: Record<string, unknown>;
} = {}): CareerEventTimelineInput {
  const events = params.events ?? [opportunityEvent()];
  return {
    axes: params.axes ?? makeAxes(),
    finalSynthesis: {
      reasoningVersion: 'C11',
      domain: 'CAREER',
      finalStatus: 'SUPPORTED',
      finalDirection: 'SUPPORT',
      evidenceIds: ['natal-identity-1'],
      conflicts: params.conflicts ?? [],
      natalDirection: 'SUPPORT',
      ...(params.synthesis ?? {})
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
    dasha: makeDasha(params.dashaEvidence ?? [
      activationEvidence('activation-support-1', 'dasha-occ-support', 'ACTIVATES', 'SUPPORT')
    ]),
    outcomeAnalysis: {
      reasoningVersion: 'B02',
      methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
      status: 'CANDIDATES_AVAILABLE',
      candidateOutcomes: params.outcomeCandidates ?? events
        .filter(event => event.eventType === 'CAREER_OPPORTUNITY_WINDOW' || event.eventType === 'CAREER_CONDITIONAL_WINDOW')
        .map(event => makeOutcomeCandidate(event)),
      observedOutcomes: params.observedOutcomes ?? [],
      diagnostics: [],
      guaranteedOutcomeAvailable: false,
      numericProbabilityAvailable: false,
      statement: 'B02 fixture'
    } as unknown as CareerOutcomeAnalysis
  };
}

describe('B06 Career Event-Specific Timeline', () => {
  it('retains an opportunity as a generic window only when B02 confirms natal promise and linked activation', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({ events: [event] }));

    expect(result.status).toBe('GENERIC_WINDOWS_ONLY');
    expect(result.genericWindows).toHaveLength(1);
    expect(result.genericWindows[0].sourceEventId).toBe(event.eventId);
    expect(result.genericWindows[0].specificEventInference).toBe('NOT_MADE');
    expect(result.genericWindows[0].qualificationBasis).toBe('B02_NATAL_PROMISE_AND_LINKED_ACTIVATION');
    expect(result.genericWindows[0].conditions).toContain('B02_CANDIDATE_OUTCOME_QUALIFIED');
    expect(result.genericWindows[0].counterEvidenceOccurrenceIds).toEqual(['counter-occ-1']);
    expect(result.eventCandidates).toEqual([]);
  });

  it('does not emit or retain an opportunity from Dasha activation without B02 natal promise qualification', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({ events: [event], outcomeCandidates: [] }));

    expect(result.genericWindows).toEqual([]);
    expect(result.status).toBe('PARTIAL');
    expect(result.diagnostics).toContain('NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE');
  });

  it('does not treat natal promise without linked activation as a timeline window', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [],
      outcomeCandidates: []
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.eventCandidates).toEqual([]);
  });

  it('suppresses a Dasha challenge when no matching natal C11 counter-indication is linked', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE')],
      axes: makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'] })
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toContain('UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED');
  });

  it('retains a generic challenge window only with linked C11 natal counter-evidence and B01 risk/activation provenance', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity'])],
      axes: makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'], riskConflicts: ['dasha-risk-counter'] }),
      conflicts: [{
        source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
        evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
      }]
    }));

    expect(result.genericWindows).toHaveLength(1);
    expect(result.genericWindows[0].genericType).toBe('CAREER_CHALLENGE_WINDOW');
    expect(result.genericWindows[0].qualificationBasis).toBe('B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION');
    expect(result.genericWindows[0].evidence.rootIdentityKeys).toEqual(['natal-risk-identity']);
    expect(result.genericWindows[0].conditions).toContain('C9_CHALLENGE_ACTIVATION_RESOLVED');
    expect(result.genericWindows[0].counterEvidenceOccurrenceIds).toEqual(['dasha-risk-counter']);
    expect(result.eventCandidates).toEqual([]);
  });

  it('suppresses challenge windows when canonical Dasha activation evidence is missing', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [],
      axes: makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'] }),
      conflicts: [{ source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH', evidenceIds: ['natal-risk-identity'], statement: 'fixture' }]
    }));

    expect(result.genericWindows).toEqual([]);
  });

  it('rejects a changed interval even when the activation and natal evidence match', () => {
    const first = opportunityEvent('event-overlap-1');
    const second = { ...opportunityEvent('event-overlap-2'), timing: { type: 'DASHA_PERIOD_WINDOW' as const, start: '2027-06-01', end: '2028-03-01' } };
    const result = buildCareerEventTimeline(makeInput({ events: [first, second] }));
    expect(result.genericWindows.map(item => item.sourceEventId)).toEqual([first.eventId]);
    expect(result.diagnostics).toContain('B06_SOURCE_TIMING_UNRESOLVED');
  });

  it('retains the proposed taxonomy as unvalidated and emits no unsupported specific event type', () => {
    const result = buildCareerEventTimeline(makeInput());

    expect(CAREER_EVENT_SPECIFIC_RULE_CATALOGUE).toHaveLength(10);
    expect(CAREER_EVENT_SPECIFIC_RULE_CATALOGUE.every(rule => Object.isFrozen(rule) && Object.isFrozen(rule.requiredEvidence))).toBe(true);
    expect(result.taxonomy.every(item => item.validationStatus === 'UNVALIDATED' && item.releaseEnabled === false)).toBe(true);
    expect(result.eventCandidates).toEqual([]);
    expect(result.diagnostics).toContain('EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED');
  });

  it('references only explicitly supplied B02 observed facts and never converts them into chart event candidates', () => {
    const result = buildCareerEventTimeline(makeInput({
      observedOutcomes: [{
        reportId: 'user-report-1',
        outcomeType: 'PROMOTION',
        statement: 'User explicitly reported a promotion.',
        source: 'USER_REPORTED'
      }]
    }));

    expect(result.observedOutcomeReportIds).toEqual(['user-report-1']);
    expect(result.eventCandidates).toEqual([]);
    expect(result.genericWindows[0].specificEventInference).toBe('NOT_MADE');
  });

  it('is deterministic under permutation of input event order', () => {
    const first = opportunityEvent('event-stable-a');
    const second = opportunityEvent('event-stable-b');
    const inputA = makeInput({ events: [first, second] });
    const inputB = makeInput({ events: [second, first] });

    expect(buildCareerEventTimeline(inputA)).toEqual(buildCareerEventTimeline(inputB));
  });

  // 6B: C9 activation linkage — opportunityOutcome requires the activationId to
  // resolve to exactly one dasha.evidence record present on BOTH
  // axes.activation.supportingEvidenceOccurrenceIds and the B02 candidate's
  // activationOccurrenceIds.
  it('suppresses an opportunity window when the activation identity resolves to more than one linked C9 SUPPORT record', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [
        activationEvidence('activation-support-1', 'dasha-occ-support-a', 'ACTIVATES', 'SUPPORT'),
        activationEvidence('activation-support-1', 'dasha-occ-support-b', 'ACTIVATES', 'SUPPORT')
      ],
      axes: makeAxes({ activationSupport: ['dasha-occ-support-a', 'dasha-occ-support-b'] }),
      outcomeCandidates: [makeOutcomeCandidate(event, ['dasha-occ-support-a', 'dasha-occ-support-b'])]
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.status).toBe('PARTIAL');
    expect(result.diagnostics).toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
    expect(result.diagnostics).toContain('NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE');
  });

  it('suppresses an opportunity window when the linked C9 occurrence is absent from the B02 candidate activation provenance', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      outcomeCandidates: [makeOutcomeCandidate(event, ['dasha-occ-unrelated'])]
    }));

    expect(result.genericWindows).toEqual([]);
    // Absent linkage is distinct from ambiguous linkage: no ambiguity diagnostic.
    expect(result.diagnostics).not.toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
  });

  it('suppresses an opportunity window when the linked C9 occurrence is absent from B01 activation supporting occurrences', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      axes: makeAxes({ activationSupport: ['dasha-occ-other'] }),
      outcomeCandidates: [makeOutcomeCandidate(event, ['dasha-occ-support'])]
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).not.toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
  });

  it('suppresses a challenge window when the activation identity resolves to more than one matching CHALLENGES record', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [
        activationEvidence('activation-challenge-1', 'dasha-occ-challenge-a', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity']),
        activationEvidence('activation-challenge-1', 'dasha-occ-challenge-b', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity'])
      ],
      axes: makeAxes({
        activationConflicts: ['dasha-occ-challenge-a', 'dasha-occ-challenge-b'],
        riskSupport: ['dasha-occ-challenge-a', 'dasha-occ-challenge-b']
      }),
      conflicts: [{
        source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
        evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
      }]
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
  });

  it('suppresses a challenge window when the matching C9 record has empty natalRootIds', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', [])],
      axes: makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'] }),
      conflicts: [{
        source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
        evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
      }]
    }));

    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).not.toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
  });

  it('suppresses a challenge window when the natal root is only linked to a non-NATAL or non-challenge C11 conflict', () => {
    const event = challengeEvent();
    const dashaEvidence = [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity'])];
    const axes = makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'] });

    for (const conflicts of [
      [{ source: 'DASHA', direction: 'CHALLENGE', severity: 'HIGH', evidenceIds: ['natal-risk-identity'], statement: 'fixture' }],
      [{ source: 'NATAL', direction: 'SUPPORT', severity: 'HIGH', evidenceIds: ['natal-risk-identity'], statement: 'fixture' }],
      [{ source: 'NATAL', direction: 'MIXED', severity: 'HIGH', evidenceIds: ['unrelated-identity'], statement: 'fixture' }]
    ]) {
      const result = buildCareerEventTimeline(makeInput({ events: [event], dashaEvidence, axes, conflicts }));
      expect(result.genericWindows).toEqual([]);
      expect(result.diagnostics).not.toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
    }
  });

  // 6C: B02 separation — observedOutcomeReportIds contains only USER_REPORTED
  // outcomes, and opportunity windows require the C11 synthesis to be in the
  // SUPPORT/CONDITIONAL family on natal direction, final direction and status.
  it('carries only USER_REPORTED observed outcomes into observedOutcomeReportIds', () => {
    const result = buildCareerEventTimeline(makeInput({
      observedOutcomes: [
        { reportId: 'user-report-1', outcomeType: 'PROMOTION', statement: 'User reported a promotion.', source: 'USER_REPORTED' },
        { reportId: 'chart-derived-1', outcomeType: 'PROMOTION', statement: 'Chart-derived fact must not leak.', source: 'CHART_DERIVED' }
      ]
    }));

    expect(result.observedOutcomeReportIds).toEqual(['user-report-1']);
    expect(result.diagnostics).toContain('OBSERVED_OUTCOMES_RETAINED_AS_EXPLICIT_B02_FACTS');
  });

  it.each([
    ['natalDirection', { natalDirection: 'CHALLENGE' }],
    ['natalDirection', { natalDirection: 'MIXED' }],
    ['finalDirection', { finalDirection: 'CHALLENGE' }],
    ['finalDirection', { finalDirection: 'NEUTRAL' }],
    ['finalStatus', { finalStatus: 'CHALLENGED' }],
    ['finalStatus', { finalStatus: 'INSUFFICIENT_DATA' }]
  ])('suppresses an opportunity window when C11 %s leaves the SUPPORT/CONDITIONAL family', (_field, synthesis) => {
    const result = buildCareerEventTimeline(makeInput({ synthesis }));

    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).not.toContain('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
  });

  it('retains an opportunity window when the C11 synthesis is in the CONDITIONAL support family', () => {
    const result = buildCareerEventTimeline(makeInput({
      synthesis: {
        natalDirection: 'CONDITIONAL',
        finalDirection: 'CONDITIONAL',
        finalStatus: 'CONDITIONALLY_SUPPORTED'
      }
    }));

    expect(result.genericWindows).toHaveLength(1);
    expect(result.genericWindows[0].qualificationBasis).toBe('B02_NATAL_PROMISE_AND_LINKED_ACTIVATION');
  });

  // 6D: timing is copied verbatim from the source event, windowId ordering is
  // deterministic, and overlapping windows are both retained.
  it('copies window timing verbatim from the source event without inference', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({ events: [event] }));
    const window = result.genericWindows[0];

    expect(window.timing).toEqual(event.timing);
    expect(window.timing).not.toBe(event.timing);
    expect(window.timing.start).toBe('2027-01-01');
    expect(window.timing.end).toBe('2027-12-31');
  });

  it('collapses alias windows deterministically regardless of input event order', () => {
    const first = opportunityEvent('event-sort-b');
    const second = opportunityEvent('event-sort-a');
    const result = buildCareerEventTimeline(makeInput({ events: [first, second] }));

    expect(result.genericWindows.map(item => item.windowId)).toEqual([
      'B06_GENERIC_WINDOW:event-sort-a'
    ]);
  });

  it('retains genuinely distinct nested canonical periods without merging dates', () => {
    const first = opportunityEvent('event-overlap-a');
    const second = { ...opportunityEvent('event-overlap-b', 'activation-support-pd'),
      timing: { type: 'DASHA_PERIOD_WINDOW' as const, start: '2027-06-01', end: '2027-07-01' } };
    const pd = { ...activationEvidence('activation-support-pd', 'dasha-occ-pd', 'ACTIVATES', 'SUPPORT'),
      level: 'PD', provenance: { source: 'C9_DASHA', activationLevel: 'PD', natalRootIds: ['natal-identity-1'] } };
    const result = buildCareerEventTimeline(makeInput({
      events: [first, second],
      dashaEvidence: [activationEvidence('activation-support-1', 'dasha-occ-support', 'ACTIVATES', 'SUPPORT'), pd],
      axes: makeAxes({ activationSupport: ['dasha-occ-support', 'dasha-occ-pd'] }),
      outcomeCandidates: [makeOutcomeCandidate(first), makeOutcomeCandidate(second, ['dasha-occ-pd'])]
    }));
    expect(result.genericWindows.map(item => item.timing)).toEqual([first.timing, second.timing]);
  });

  it.each([
    { type: 'UNTIMED' as const },
    { type: 'DASHA_PERIOD_WINDOW' as const, start: '2027-02-31', end: '2027-12-31' },
    { type: 'DASHA_PERIOD_WINDOW' as const, start: '2027-12-31', end: '2027-01-01' }
  ])('withholds unverified or invalid source intervals: %o', timing => {
    const event = { ...opportunityEvent(), timing };
    const result = buildCareerEventTimeline(makeInput({ events: [event] }));
    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toContain('B06_SOURCE_TIMING_UNRESOLVED');
  });

  it('withholds conflicting duplicate event IDs and collapses exact duplicates', () => {
    const event = opportunityEvent();
    const valid = makeInput({ events: [event, event], outcomeCandidates: [makeOutcomeCandidate(event)] });
    const collapsed = buildCareerEventTimeline(valid);
    expect(collapsed.genericWindows).toHaveLength(1);
    expect(collapsed.status).toBe('GENERIC_WINDOWS_ONLY');
    expect(collapsed.diagnostics).toContain('B06_DUPLICATE_WINDOW_COLLAPSED');
    const conflicting = buildCareerEventTimeline(makeInput({ events: [event, { ...event, ruleIds: ['invalid'] }] }));
    expect(conflicting.genericWindows).toEqual([]);
    expect(conflicting.diagnostics).toContain('B06_DUPLICATE_SOURCE_CONFLICT');
  });

  it('withholds a candidate whose B02 timing is inconsistent with its verified source', () => {
    const event = opportunityEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event], outcomeCandidates: [{ ...makeOutcomeCandidate(event), timing: { type: 'UNTIMED' } }]
    }));
    expect(result.genericWindows).toEqual([]);
  });

  it('preserves producer blockers when no source windows exist', () => {
    const input = makeInput({ events: [] });
    const result = buildCareerEventTimeline({ ...input, events: { ...input.events, diagnostics: ['P2_09B_QUALIFIED_OPPORTUNITY_MISSING'] } });
    expect(result.diagnostics).toContain('P2_09B_QUALIFIED_OPPORTUNITY_MISSING');
  });

  // 6E: missing/partial evidence status and diagnostics.
  it('reports UNAVAILABLE with a no-source-windows diagnostic when events.events is empty', () => {
    const result = buildCareerEventTimeline(makeInput({ events: [] }));

    expect(result.status).toBe('UNAVAILABLE');
    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toContain('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE');
    expect(result.diagnostics).toContain('NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE');
  });

  it('reports PARTIAL when a retained window coexists with suppressed windows or partial axes', () => {
    const retained = challengeEvent();
    const suppressed = opportunityEvent('event-suppressed', 'activation-missing');
    const result = buildCareerEventTimeline(makeInput({
      events: [retained, suppressed],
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
    }));

    expect(result.status).toBe('PARTIAL');
    expect(result.genericWindows).toHaveLength(1);
    expect(result.diagnostics).toContain('UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED');
  });

  it('reports PARTIAL when a natal-linked challenge window is retained under partial B01 axis coverage', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity'])],
      axes: makeAxes({
        activationConflicts: ['dasha-occ-challenge'],
        riskSupport: ['dasha-occ-challenge'],
        promiseStatus: 'PARTIAL'
      }),
      conflicts: [{
        source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
        evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
      }]
    }));

    expect(result.genericWindows).toHaveLength(1);
    expect(result.status).toBe('PARTIAL');
  });

  // 6H: deterministic golden fixture covering (a) one qualified opportunity
  // window, (b) one qualified challenge window, (c) one suppressed unlinked
  // event, and (d) observed outcomes. Output must be invariant under input
  // permutation.
  function makeGoldenTimelineInput(): CareerEventTimelineInput {
    const opportunity = opportunityEvent('golden-event-opportunity', 'activation-support-1');
    const challenge = challengeEvent('golden-event-challenge', 'activation-challenge-1');
    const suppressed = opportunityEvent('golden-event-suppressed', 'activation-unlinked');
    return makeInput({
      events: [opportunity, challenge, suppressed],
      dashaEvidence: [
        activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE', ['natal-risk-identity']),
        activationEvidence('activation-support-1', 'dasha-occ-support', 'ACTIVATES', 'SUPPORT')
      ],
      axes: makeAxes({
        activationConflicts: ['dasha-occ-challenge'],
        riskSupport: ['dasha-occ-challenge']
      }),
      conflicts: [
        {
          source: 'NATAL', direction: 'MIXED', severity: 'LOW',
          evidenceIds: ['unrelated-natal-identity'], statement: 'Unrelated natal conflict fixture.'
        },
        {
          source: 'NATAL', direction: 'CHALLENGE', severity: 'HIGH',
          evidenceIds: ['natal-risk-identity'], statement: 'Natal counter-indication fixture.'
        }
      ],
      outcomeCandidates: [makeOutcomeCandidate(opportunity)],
      observedOutcomes: [
        { reportId: 'golden-user-report-2', outcomeType: 'JOB_CHANGE', statement: 'User reported a job change.', source: 'USER_REPORTED' },
        { reportId: 'golden-user-report-1', outcomeType: 'PROMOTION', statement: 'User explicitly reported a promotion.', source: 'USER_REPORTED' }
      ]
    });
  }

  it('golden fixture retains qualified opportunity and challenge windows, suppresses the unlinked event, and references observed outcomes', () => {
    const result = buildCareerEventTimeline(makeGoldenTimelineInput());

    expect(result.status).toBe('PARTIAL');
    expect(result.eventCandidates).toEqual([]);
    expect(result.genericWindows).toHaveLength(2);
    expect(result.genericWindows.map(item => item.sourceEventId)).toEqual([
      'golden-event-challenge',
      'golden-event-opportunity'
    ]);

    const opportunityWindow = result.genericWindows.find(item => item.sourceEventId === 'golden-event-opportunity');
    expect(opportunityWindow?.genericType).toBe('CAREER_OPPORTUNITY_WINDOW');
    expect(opportunityWindow?.qualificationBasis).toBe('B02_NATAL_PROMISE_AND_LINKED_ACTIVATION');
    expect(opportunityWindow?.specificEventInference).toBe('NOT_MADE');

    const challengeWindow = result.genericWindows.find(item => item.sourceEventId === 'golden-event-challenge');
    expect(challengeWindow?.genericType).toBe('CAREER_CHALLENGE_WINDOW');
    expect(challengeWindow?.qualificationBasis).toBe('B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION');
    expect(challengeWindow?.evidence.rootIdentityKeys).toEqual(['natal-risk-identity']);

    expect(result.genericWindows.some(item => item.sourceEventId === 'golden-event-suppressed')).toBe(false);
    expect(result.diagnostics).toContain('UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED');
    expect(result.observedOutcomeReportIds).toEqual(['golden-user-report-1', 'golden-user-report-2']);
    expect(result.guaranteedEventsAvailable).toBe(false);
    expect(result.numericProbabilityAvailable).toBe(false);
  });

  it('golden fixture output is deterministic under permutation of events, dasha evidence, conflicts and observed outcomes', () => {
    const base = makeGoldenTimelineInput();
    const expected = buildCareerEventTimeline(base);

    const reversed = <T>(items: readonly T[]): T[] => [...items].reverse();
    const permutations: CareerEventTimelineInput[] = [
      { ...base, events: { ...base.events, events: reversed(base.events.events) } },
      { ...base, dasha: { ...base.dasha, evidence: reversed(base.dasha.evidence) } },
      { ...base, finalSynthesis: { ...base.finalSynthesis, conflicts: reversed(base.finalSynthesis.conflicts) } },
      { ...base, outcomeAnalysis: { ...base.outcomeAnalysis, observedOutcomes: reversed(base.outcomeAnalysis.observedOutcomes) } },
      {
        ...base,
        events: { ...base.events, events: reversed(base.events.events) },
        dasha: { ...base.dasha, evidence: reversed(base.dasha.evidence) },
        outcomeAnalysis: { ...base.outcomeAnalysis, observedOutcomes: reversed(base.outcomeAnalysis.observedOutcomes) }
      }
    ];

    for (const permutation of permutations) {
      expect(buildCareerEventTimeline(permutation)).toEqual(expected);
    }
  });
});

describe('B06 suppression diagnostic literals (selector contract)', () => {
  // isB06SuppressedWindows / deriveEventTimelineState in
  // src/product/analysis/careerInsightsViewModel.ts recognize exactly these
  // two producer literals. A string drift on either side silently disables
  // suppression, so the emitted diagnostics are pinned byte-for-byte here.
  const SUPPRESSED_LITERAL = 'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED';
  const NO_NATAL_LITERAL = 'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE';

  it('emits both suppression literals when a source window fails natal counter-evidence linkage', () => {
    const event = challengeEvent();
    const result = buildCareerEventTimeline(makeInput({
      events: [event],
      dashaEvidence: [activationEvidence('activation-challenge-1', 'dasha-occ-challenge', 'CHALLENGES', 'CHALLENGE')],
      axes: makeAxes({ activationConflicts: ['dasha-occ-challenge'], riskSupport: ['dasha-occ-challenge'] })
    }));

    expect(result.status).toBe('PARTIAL');
    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toEqual([
      'B06_NATAL_CHALLENGE_LINK_UNRESOLVED',
      'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
      NO_NATAL_LITERAL,
      SUPPRESSED_LITERAL
    ]);
  });

  it('emits both suppression literals when a source window fails B02 natal-promise qualification', () => {
    const result = buildCareerEventTimeline(makeInput({
      events: [opportunityEvent()],
      outcomeCandidates: []
    }));

    expect(result.status).toBe('PARTIAL');
    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toEqual([
      'B06_B02_OUTCOME_LINK_UNRESOLVED',
      'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
      NO_NATAL_LITERAL,
      SUPPRESSED_LITERAL
    ]);
  });

  it('emits only the suppressed-windows literal when qualified windows coexist with suppressed ones', () => {
    const retained = challengeEvent();
    const suppressed = opportunityEvent('event-suppressed', 'activation-missing');
    const result = buildCareerEventTimeline(makeInput({
      events: [retained, suppressed],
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
    }));

    expect(result.status).toBe('PARTIAL');
    expect(result.genericWindows).toHaveLength(1);
    expect(result.diagnostics).toEqual([
      'B06_ACTIVATION_LINK_UNRESOLVED',
      'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
      SUPPRESSED_LITERAL
    ]);
  });

  it('does not emit the suppressed-windows literal when no P2-09B source windows exist', () => {
    const result = buildCareerEventTimeline(makeInput({ events: [] }));

    expect(result.status).toBe('UNAVAILABLE');
    expect(result.genericWindows).toEqual([]);
    expect(result.diagnostics).toEqual([
      'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
      NO_NATAL_LITERAL,
      'NO_P2_09B_SOURCE_WINDOWS_AVAILABLE'
    ]);
    expect(result.diagnostics).not.toContain(SUPPRESSED_LITERAL);
  });
});
