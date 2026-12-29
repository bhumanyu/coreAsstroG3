import { hasOrderedCareerSourceDates, matchesCareerActivationPeriod } from '../careerEvents/careerTimingContinuity';
import type {
  CareerEventTimelineInput,
  CareerEventTimelineAnalysis,
  CareerEventTimelineWindow,
  CareerEventSpecificRuleContract
} from './careerEventTimelineTypes';
import type { CareerEvent } from '../careerEvents/careerEventTypes';

export const CAREER_EVENT_SPECIFIC_RULE_CATALOGUE: readonly CareerEventSpecificRuleContract[] = Object.freeze(([
  {
    eventType: 'CAREER_ENTRY_START',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'Current C11 expressions describe broad career modes, not an explicit first-entry/start event; no event-specific rule family or independently validated event fixture exists.',
    releaseEnabled: false
  },
  {
    eventType: 'JOB_CHANGE_TRANSITION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'LINKED_C9_SUPPORT_ACTIVATION', 'D10_SAME_EXPRESSION_QUALIFICATION'] as const),
    validationGap: 'No canonical D1 transition/mobility event rule is available. Employment/service or foreign/independent modes cannot be re-labelled as a job change.',
    releaseEnabled: false
  },
  {
    eventType: 'PROMOTION_ROLE_EXPANSION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'D10_SAME_EXPRESSION_QUALIFICATION', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'Authority/leadership expression is not evidence of a promotion. A validated promotion/role-expansion rule and same-expression D10 qualification are absent.',
    releaseEnabled: false
  },
  {
    eventType: 'LEADERSHIP_RESPONSIBILITY',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'D10_SAME_EXPRESSION_QUALIFICATION', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'Broad leadership/management expression does not establish an appointment or assignment of leadership responsibility.',
    releaseEnabled: false
  },
  {
    eventType: 'ENTREPRENEURSHIP_BUSINESS_INITIATION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'D10_SAME_EXPRESSION_QUALIFICATION', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'Independent/business manifestation modes do not prove business initiation; no event-specific initiation rule is validated.',
    releaseEnabled: false
  },
  {
    eventType: 'FOREIGN_REMOTE_OPPORTUNITY',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'D10_SAME_EXPRESSION_QUALIFICATION', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'Foreign/remote expression labels do not establish a concrete foreign or remote career opportunity; event-specific source evidence is not validated.',
    releaseEnabled: false
  },
  {
    eventType: 'CHALLENGE_INTERRUPTION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'C11_NATAL_COUNTER_INDICATION', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'LINKED_C9_CHALLENGE_ACTIVATION'] as const),
    validationGap: 'A Dasha challenge is not an interruption. A natal-linked, event-specific interruption rule and positive/negative fixtures are not present.',
    releaseEnabled: false
  },
  {
    eventType: 'RECOVERY_REENTRY',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'PRIOR_CHALLENGE_WINDOW', 'SUBSEQUENT_SUPPORT_ACTIVATION', 'SOURCE_DATED_TEMPORAL_ORDER'] as const),
    validationGap: 'No validated recovery/continuity evidence family or ordered challenge-to-recovery event rule exists; B01 Sustainability is explicitly NOT_ASSESSED.',
    releaseEnabled: false
  },
  {
    eventType: 'PEAK_CONSOLIDATION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'VALIDATED_SUSTAINABILITY_EVIDENCE', 'D10_SAME_EXPRESSION_QUALIFICATION', 'LINKED_C9_SUPPORT_ACTIVATION'] as const),
    validationGap: 'No validated sustainability/continuity evidence family exists; peak or consolidation cannot be inferred from strong promise or rank.',
    releaseEnabled: false
  },
  {
    eventType: 'RETIREMENT_TRANSITION',
    validationStatus: 'UNVALIDATED',
    requiredEvidence: Object.freeze(['D1_NATAL_PROMISE', 'EVENT_SPECIFIC_D1_EXPRESSION', 'EVENT_SPECIFIC_RULE_PROVENANCE', 'USER_CONFIRMED_ACTIVE_CAREER_CONTEXT', 'SOURCE_DATED_TEMPORAL_ORDER'] as const),
    validationGap: 'No retirement/exit rule or independently confirmed active-career context exists. Age or Dasha alone cannot establish retirement.',
    releaseEnabled: false
  }
] satisfies CareerEventSpecificRuleContract[]).map(rule => Object.freeze(rule)));

function sortedUnique(values: readonly string[]): readonly string[] {
  return Object.freeze(
    [...new Set(values.filter(value => typeof value === 'string' && value.trim().length > 0))]
      .sort((a, b) => a < b ? -1 : a > b ? 1 : 0)
  );
}

function compareCodePoints(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const C9_ACTIVATION_IDENTITY_AMBIGUOUS = 'C9_ACTIVATION_IDENTITY_AMBIGUOUS';

function isNatalLinkedChallenge(
  event: CareerEvent,
  input: CareerEventTimelineInput
): { readonly valid: boolean; readonly occurrenceIds: readonly string[]; readonly rootIds: readonly string[] } {
  if (event.eventType !== 'CAREER_CHALLENGE_WINDOW' || !event.activationId || event.opportunityId !== null) {
    return { valid: false, occurrenceIds: [], rootIds: [] };
  }
  const matching = input.dasha.evidence.filter(item =>
    item.identityKey === event.activationId &&
    item.effect === 'CHALLENGES' &&
    item.direction === 'CHALLENGE' &&
    item.provenance.natalRootIds.length > 0
  );
  if (matching.length !== 1) return { valid: false, occurrenceIds: [], rootIds: [] };
  if ((input.axes.activation.status !== 'AVAILABLE' && input.axes.activation.status !== 'PARTIAL') ||
      (input.axes.risk.status !== 'AVAILABLE' && input.axes.risk.status !== 'PARTIAL')) {
    return { valid: false, occurrenceIds: [], rootIds: [] };
  }
  const activation = matching[0];
  if (!event.evidenceIds.includes(activation.identityKey) || event.evidenceIds.some(id => id !== activation.identityKey)) {
    return { valid: false, occurrenceIds: [], rootIds: [] };
  }
  if (!input.axes.activation.conflictingEvidenceOccurrenceIds.includes(activation.id) ||
      !input.axes.risk.supportingEvidenceOccurrenceIds.includes(activation.id)) {
    return { valid: false, occurrenceIds: [], rootIds: [] };
  }
  const roots = new Set(activation.provenance.natalRootIds);
  const natalConflictRoots = input.finalSynthesis.conflicts
    .filter(conflict => conflict.source === 'NATAL' && (conflict.direction === 'CHALLENGE' || conflict.direction === 'MIXED'))
    .flatMap(conflict => conflict.evidenceIds)
    .filter(identity => roots.has(identity));
  const linkedRoots = sortedUnique(natalConflictRoots);
  if (linkedRoots.length === 0) return { valid: false, occurrenceIds: [], rootIds: [] };
  return { valid: true, occurrenceIds: [activation.id], rootIds: linkedRoots };
}

function opportunityOutcome(
  event: CareerEvent,
  input: CareerEventTimelineInput
): CareerOutcomeTimelineLink | undefined {
  if (event.eventType !== 'CAREER_OPPORTUNITY_WINDOW' && event.eventType !== 'CAREER_CONDITIONAL_WINDOW') return undefined;
  if (!event.activationId || !event.opportunityId) return undefined;

  const candidates = input.outcomeAnalysis.candidateOutcomes.filter(item => item.sourceEventId === event.eventId);
  if (candidates.length !== 1) return undefined;
  const candidate = candidates.find(item =>
    item.sourceEventId === event.eventId &&
    item.opportunityId === event.opportunityId &&
    item.activationId === event.activationId &&
    item.status === 'CANDIDATE' &&
    item.guarantee === 'NONE' &&
    item.timing.type === event.timing.type && item.timing.start === event.timing.start && item.timing.end === event.timing.end &&
    item.supportingEvidence.candidateEventEvidenceIds.length === event.evidenceIds.length &&
    event.evidenceIds.every(id => item.supportingEvidence.candidateEventEvidenceIds.includes(id)) &&
    event.ruleIds.every(id => item.supportingEvidence.ruleIds.includes(id)) &&
    item.supportingEvidence.natalPromiseOccurrenceIds.length > 0 &&
    item.supportingEvidence.activationOccurrenceIds.length > 0
  );
  if (!candidate) return undefined;
  if (input.axes.promise.status !== 'AVAILABLE' || input.axes.activation.status !== 'AVAILABLE') return undefined;
  if (input.finalSynthesis.natalDirection !== 'SUPPORT' && input.finalSynthesis.natalDirection !== 'CONDITIONAL') return undefined;
  if (input.finalSynthesis.finalDirection !== 'SUPPORT' && input.finalSynthesis.finalDirection !== 'CONDITIONAL') return undefined;
  if (input.finalSynthesis.finalStatus !== 'SUPPORTED' && input.finalSynthesis.finalStatus !== 'CONDITIONALLY_SUPPORTED') return undefined;

  // Re-check the B02 links at the B06 boundary: the natal occurrences must be
  // present on B01 Promise, and the exact canonical C9 occurrence must be
  // present on both B01 Activation and the B02 candidate.
  const promiseOccurrenceIds = candidate.supportingEvidence.natalPromiseOccurrenceIds
    .filter(id => input.axes.promise.supportingEvidenceOccurrenceIds.includes(id));
  if (promiseOccurrenceIds.length === 0) return undefined;

  const activationRecords = input.dasha.evidence.filter(item =>
    item.identityKey === candidate.activationId &&
    item.direction === 'SUPPORT' &&
    (item.effect === 'ACTIVATES' || item.effect === 'PARTIALLY_ACTIVATES') &&
    input.axes.activation.supportingEvidenceOccurrenceIds.includes(item.id) &&
    candidate.supportingEvidence.activationOccurrenceIds.includes(item.id)
  );
  if (activationRecords.length !== 1) return undefined;
  const activation = activationRecords[0];

  const opportunities = input.trajectory.opportunities.filter(item => item.opportunityId === candidate.opportunityId);
  const opportunity = opportunities.length === 1 ? opportunities[0] : undefined;
  if (!opportunity || !opportunity.qualified ||
      (opportunity.direction !== 'SUPPORT' && opportunity.direction !== 'CONDITIONAL') ||
      opportunity.evidenceIds.length === 0) return undefined;

  const rootIds = sortedUnique(activation.provenance.natalRootIds.filter(root => opportunity.evidenceIds.includes(root) && event.evidenceIds.includes(root) && input.finalSynthesis.evidenceIds.includes(root)));
  if (rootIds.length === 0) return undefined;
  if (!event.evidenceIds.includes(activation.identityKey) ||
      event.evidenceIds.some(id => id !== activation.identityKey && !opportunity.evidenceIds.includes(id)) ||
      !opportunity.evidenceIds.some(id => event.evidenceIds.includes(id))) return undefined;

  return {
    occurrenceIds: sortedUnique([
      ...promiseOccurrenceIds,
      activation.id
    ]),
    rootIds,
    counterEvidenceOccurrenceIds: sortedUnique(candidate.counterIndications.evidenceOccurrenceIds),
    conditions: Object.freeze([
      'C11_D1_NATAL_PROMISE_CONFIRMED',
      'B01_PROMISE_AND_ACTIVATION_AXES_AVAILABLE',
      'C9_SUPPORT_ACTIVATION_LINKED_TO_NATAL_ROOT',
      'B02_CANDIDATE_OUTCOME_QUALIFIED',
      'PRACTICAL_EXECUTION_NOT_ASSESSED'
    ])
  };
}
interface CareerOutcomeTimelineLink {
  readonly occurrenceIds: readonly string[];
  readonly rootIds: readonly string[];
  readonly counterEvidenceOccurrenceIds: readonly string[];
  readonly conditions: readonly string[];
}

function buildGenericWindow(
  event: CareerEvent,
  input: CareerEventTimelineInput,
  diagnostics: string[]
): CareerEventTimelineWindow | undefined {
  if (event.status !== 'CANDIDATE' || event.evidenceIds.length === 0 || event.ruleIds.length === 0) {
    diagnostics.push('B06_EVENT_PROVENANCE_UNRESOLVED');
    return undefined;
  }
  if (!event.activationId) {
    diagnostics.push('B06_ACTIVATION_LINK_UNRESOLVED');
    return undefined;
  }
  const records = input.dasha.evidence.filter(item => item.identityKey === event.activationId);
  if (records.length !== 1) {
    diagnostics.push(records.length > 1 ? C9_ACTIVATION_IDENTITY_AMBIGUOUS : 'B06_ACTIVATION_LINK_UNRESOLVED');
    return undefined;
  }
  const activation = records[0];
  const period = [input.dasha.md, input.dasha.ad, input.dasha.pd].find(item =>
    item && matchesCareerActivationPeriod(activation, item));
  if (!period) {
    diagnostics.push('B06_ACTIVATION_LINK_UNRESOLVED');
    return undefined;
  }
  if (event.timing.type !== 'DASHA_PERIOD_WINDOW' ||
      !hasOrderedCareerSourceDates(period.start, period.end) ||
      event.timing.start !== period.start || event.timing.end !== period.end) {
    diagnostics.push('B06_SOURCE_TIMING_UNRESOLVED');
    return undefined;
  }
  const expectedRule = event.eventType === 'CAREER_CHALLENGE_WINDOW' ? 'P2-09B-EVT-02' : 'P2-09B-EVT-01';
  if (!event.ruleIds.includes(expectedRule) || event.ruleIds.some(rule => rule !== expectedRule)) {
    diagnostics.push('B06_EVENT_PROVENANCE_UNRESOLVED');
    return undefined;
  }
  const opportunity = opportunityOutcome(event, input);
  const challenge = isNatalLinkedChallenge(event, input);
  if (!opportunity && !challenge.valid) {
    diagnostics.push(event.eventType === 'CAREER_CHALLENGE_WINDOW'
      ? 'B06_NATAL_CHALLENGE_LINK_UNRESOLVED' : 'B06_B02_OUTCOME_LINK_UNRESOLVED');
    return undefined;
  }
  const link = opportunity ?? {
    occurrenceIds: challenge.occurrenceIds,
    rootIds: challenge.rootIds,
    counterEvidenceOccurrenceIds: sortedUnique(input.axes.risk.conflictingEvidenceOccurrenceIds),
    conditions: Object.freeze([
      'C11_NATAL_COUNTER_INDICATION_LINKED_TO_C9_ROOT',
      'B01_RISK_AND_ACTIVATION_OCCURRENCES_LINKED',
      'C9_CHALLENGE_ACTIVATION_RESOLVED',
      'SPECIFIC_INTERRUPTION_NOT_INFERRED'
    ])
  };
  const basis = opportunity
    ? 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION'
    : 'B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION';
  return Object.freeze({
    windowId: `B06_GENERIC_WINDOW:${event.eventId}`,
    sourceEventId: event.eventId,
    genericType: event.eventType,
    status: 'GENERIC_CANDIDATE_WINDOW',
    specificEventInference: 'NOT_MADE',
    timing: Object.freeze({ ...event.timing }),
    opportunityId: event.opportunityId,
    activationId: event.activationId,
    qualificationBasis: basis,
    conditions: Object.freeze([...link.conditions]),
    counterEvidenceOccurrenceIds: Object.freeze([...link.counterEvidenceOccurrenceIds]),
    evidence: Object.freeze({
      semanticIdentityIds: sortedUnique(event.evidenceIds),
      occurrenceIds: sortedUnique(link.occurrenceIds),
      rootIdentityKeys: sortedUnique(link.rootIds),
      ruleIds: sortedUnique(event.ruleIds)
    }),
    limitations: Object.freeze([
      'This is a generic candidate window, not a specific career event.',
      'Timing is copied from the canonical source Dasha period; no dates are inferred or extended.',
      'No promotion, job change, business launch, interruption, recovery, peak, or retirement is asserted.',
      'No guarantee or numeric probability is available.'
    ])
  });
}

function validateInput(input: CareerEventTimelineInput): void {
  if (input.axes.version !== 'B01-AXIS-PROJECTION-v1') throw new Error('B06 requires B01 analytical axes');
  if (input.finalSynthesis.reasoningVersion !== 'C11' || input.finalSynthesis.domain !== 'CAREER') throw new Error('B06 requires canonical C11 Career synthesis');
  if (input.trajectory.reasoningVersion !== 'P2-09A' || input.trajectory.domain !== 'CAREER') throw new Error('B06 requires P2-09A Career trajectory');
  if (input.events.reasoningVersion !== 'P2-09B' || input.events.domain !== 'CAREER' || input.events.guaranteedEventsAvailable !== false) throw new Error('B06 requires candidate-only P2-09B events');
  if (input.outcomeAnalysis.reasoningVersion !== 'B02' || input.outcomeAnalysis.guaranteedOutcomeAvailable !== false || input.outcomeAnalysis.numericProbabilityAvailable !== false) throw new Error('B06 requires B02 non-guaranteed outcome qualification');
  if (!Array.isArray(input.dasha.evidence)) throw new Error('B06 requires canonical C9 Dasha evidence');
}

export function buildCareerEventTimeline(input: CareerEventTimelineInput): CareerEventTimelineAnalysis {
  validateInput(input);
  const windowDiagnostics: string[] = [];
  const groups = new Map<string, CareerEvent[]>();
  for (const event of input.events.events) {
    const group = groups.get(event.eventId) ?? [];
    group.push(event);
    groups.set(event.eventId, group);
  }
  const genericWindows: CareerEventTimelineWindow[] = [];
  const seen = new Set<string>();
  let suppressedCount = 0;
  for (const [, group] of [...groups].sort(([a], [b]) => compareCodePoints(a, b))) {
    const event = group[0];
    const fingerprint = (item: CareerEvent) => JSON.stringify([
      item.eventType, item.status, item.timing.type, item.timing.start, item.timing.end,
      item.activationId, item.opportunityId, sortedUnique(item.evidenceIds), sortedUnique(item.ruleIds)
    ]);
    if (group.some(item => fingerprint(item) !== fingerprint(event))) {
      windowDiagnostics.push('B06_DUPLICATE_SOURCE_CONFLICT');
      suppressedCount += group.length;
      continue;
    }
    if (group.length > 1) windowDiagnostics.push('B06_DUPLICATE_WINDOW_COLLAPSED');
    const window = buildGenericWindow(event, input, windowDiagnostics);
    if (!window) {
      suppressedCount += group.length;
      continue;
    }
    const key = JSON.stringify([window.genericType, window.activationId, window.opportunityId, window.timing.start, window.timing.end]);
    if (seen.has(key)) {
      windowDiagnostics.push('B06_DUPLICATE_WINDOW_COLLAPSED');
      continue;
    }
    seen.add(key);
    genericWindows.push(window);
  }
  const sourceCount = input.events.events.length;
  const hasPartialRiskCoverage = genericWindows.some(window =>
    window.genericType === 'CAREER_CHALLENGE_WINDOW'
  ) && input.axes.risk.status === 'PARTIAL';
  const diagnostics = [
    'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED',
    ...windowDiagnostics,
    ...(input.events.diagnostics ?? []),
    ...(suppressedCount > 0 ? ['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED'] : []),
    ...(genericWindows.length === 0 ? ['NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE'] : []),
    ...(sourceCount === 0 ? ['NO_P2_09B_SOURCE_WINDOWS_AVAILABLE'] : []),
    ...(input.outcomeAnalysis.observedOutcomes.some(item => item.source === 'USER_REPORTED') ? ['OBSERVED_OUTCOMES_RETAINED_AS_EXPLICIT_B02_FACTS'] : [])
  ];
  const status = sourceCount === 0
    ? 'UNAVAILABLE'
    : suppressedCount > 0 || input.axes.promise.status === 'PARTIAL' ||
      input.axes.activation.status === 'PARTIAL' || hasPartialRiskCoverage
      ? 'PARTIAL'
      : genericWindows.length > 0 ? 'GENERIC_WINDOWS_ONLY' : 'PARTIAL';

  return Object.freeze({
    reasoningVersion: 'B06',
    methodVersion: 'B06-EVENT-SPECIFIC-TIMELINE-v1',
    status,
    taxonomy: CAREER_EVENT_SPECIFIC_RULE_CATALOGUE,
    eventCandidates: Object.freeze([]),
    genericWindows: Object.freeze(genericWindows),
    // B02 already rejects non-USER_REPORTED sources; the filter is a defensive
    // boundary so chart-derived facts can never leak into observed references.
    observedOutcomeReportIds: sortedUnique(
      input.outcomeAnalysis.observedOutcomes
        .filter(item => item.source === 'USER_REPORTED')
        .map(item => item.reportId)
    ),
    diagnostics: sortedUnique(diagnostics),
    guaranteedEventsAvailable: false,
    numericProbabilityAvailable: false,
    statement: `B06 retained ${genericWindows.length} generic natal-linked career window(s). No event-specific taxonomy type is validated; no specific outcome is inferred or guaranteed.`
  });
}
