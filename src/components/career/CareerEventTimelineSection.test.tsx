import React from 'react';
import i18n from '../../i18n/i18n';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CareerEventTimelineSection } from './CareerEventTimelineSection';
import type { ProductCareerEventTimeline } from '../../product/analysis/productAnalysisTypes';

function timeline(overrides: Partial<ProductCareerEventTimeline> = {}): ProductCareerEventTimeline {
  return {
    reasoningVersion: 'B06',
    methodVersion: 'B06-EVENT-SPECIFIC-TIMELINE-v1',
    status: 'GENERIC_WINDOWS_ONLY',
    taxonomy: [{
      eventType: 'PROMOTION_ROLE_EXPANSION',
      validationStatus: 'UNVALIDATED',
      requiredEvidence: ['D1_NATAL_PROMISE', 'D10_SAME_EXPRESSION_QUALIFICATION'],
      validationGap: 'Leadership expression is not evidence of a promotion.',
      releaseEnabled: false
    }],
    eventCandidates: [],
    genericWindows: [{
      windowId: 'B06_GENERIC_WINDOW:event-1',
      sourceEventId: 'event-1',
      genericType: 'CAREER_OPPORTUNITY_WINDOW',
      status: 'GENERIC_CANDIDATE_WINDOW',
      specificEventInference: 'NOT_MADE',
      timing: { type: 'DASHA_PERIOD_WINDOW', start: '2027-01-01', end: '2027-12-31' },
      opportunityId: 'opportunity-1',
      activationId: 'activation-1',
      qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
      conditions: ['B02_CANDIDATE_OUTCOME_QUALIFIED'],
      counterEvidenceOccurrenceIds: ['counter-occ-1'],
      evidence: {
        semanticIdentityIds: ['natal-identity-1', 'activation-1'],
        occurrenceIds: ['natal-occ-1', 'dasha-occ-1'],
        rootIdentityKeys: ['natal-root-1'],
        ruleIds: ['P2-09B-EVT-01']
      },
      limitations: ['This is a generic candidate window, not a specific career event.']
    }],
    observedOutcomeReportIds: ['user-report-1'],
    diagnostics: ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED'],
    guaranteedEventsAvailable: false,
    numericProbabilityAvailable: false,
    statement: 'One generic window retained. No specific event inferred.',
    ...overrides
  };
}

describe('CareerEventTimelineSection', () => {
  it('labels generic windows as indicative candidates and displays event-specific validation gaps', () => {
    render(<CareerEventTimelineSection eventTimeline={timeline()} displayMode="TECHNICAL" />);

    expect(screen.getByRole('heading', { name: 'Career Event Timeline' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Qualified generic career windows' })).toHaveTextContent('Career opportunity window');
    expect(screen.getByText('These windows do not identify a specific event, guarantee an outcome, or calculate a probability.')).toBeInTheDocument();
    expect(screen.getByText(/Conditions: B02 CANDIDATE OUTCOME QUALIFIED/)).toBeInTheDocument();
    expect(screen.getByText(/Counter-evidence occurrences: counter-occ-1/)).toBeInTheDocument();
    expect(screen.getByText(/not a specific career event/i)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Event-specific taxonomy validation status' })).toHaveTextContent('Promotion or role expansion');
    expect(screen.getByText('Leadership expression is not evidence of a promotion.')).toBeInTheDocument();
    expect(screen.getByText(
      /Event-specific predictions are disabled until each event type has its own validated natal and activation evidence rules/
    )).toBeInTheDocument();
  });

  it('keeps retained windows visible alongside localized qualification limitations', async () => {
    const value = timeline({ status: 'PARTIAL', diagnostics: ['B06_SOURCE_TIMING_UNRESOLVED'] });
    const { unmount } = render(<CareerEventTimelineSection eventTimeline={value} displayMode="FINDINGS" />);
    expect(screen.getByRole('list', { name: 'Qualified generic career windows' })).toHaveTextContent('Career opportunity window');
    expect(screen.getByText('Some source candidates or evidence remain unresolved; retained windows are shown separately.')).toBeInTheDocument();
    expect(screen.getByText('A candidate lacks verified source dates or its dates do not match the canonical period.')).toBeInTheDocument();
    unmount();
    await i18n.changeLanguage('hi');
    try {
      render(<CareerEventTimelineSection eventTimeline={value} displayMode="FINDINGS" />);
      expect(screen.getByText('उम्मीदवार की स्रोत तिथियाँ सत्यापित नहीं हैं या प्रामाणिक दशा से मेल नहीं खातीं।')).toBeInTheDocument();
    } finally {
      await i18n.changeLanguage('en');
    }
  });

  it('does not fabricate observed outcomes when no B02 report references exist', () => {
    render(<CareerEventTimelineSection eventTimeline={timeline({ observedOutcomeReportIds: [] })} />);
    expect(screen.getByText(/No explicit B02 user-reported outcome references/)).toBeInTheDocument();
    expect(screen.queryByText('PROMOTION')).not.toBeInTheDocument();
  });

  it('renders generic windows, observed outcome references and diagnostics without implying specific events', () => {
    render(<CareerEventTimelineSection eventTimeline={timeline({
      diagnostics: ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED', 'C9_ACTIVATION_IDENTITY_AMBIGUOUS']
    })} displayMode="TECHNICAL" />);

    expect(screen.getByRole('list', { name: 'Qualified generic career windows' })).toBeInTheDocument();
    expect(screen.getByText(/1 explicitly user-reported outcome reference/)).toBeInTheDocument();
    expect(screen.getByText(/user-report-1/)).toBeInTheDocument();
    expect(screen.getByText(/These are separate from chart-derived candidate windows/)).toBeInTheDocument();
    const diagnosticsList = screen.getByRole('list', { name: 'Career event timeline diagnostics' });
    expect(diagnosticsList).toHaveTextContent('EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED');
    expect(diagnosticsList).toHaveTextContent('C9_ACTIVATION_IDENTITY_AMBIGUOUS');
    // Diagnostics and observed references never assert a specific event type.
    expect(screen.getByText('These windows do not identify a specific event, guarantee an outcome, or calculate a probability.')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Validated event-specific career candidates' })).not.toBeInTheDocument();
  });

  it('keeps event IDs, diagnostics, and taxonomy trace out of findings', () => {
    render(<CareerEventTimelineSection eventTimeline={timeline()} displayMode="FINDINGS" />);

    expect(screen.getByRole('list', { name: 'Qualified generic career windows' })).toBeInTheDocument();
    expect(screen.getByText('These windows do not identify a specific event, guarantee an outcome, or calculate a probability.')).toBeInTheDocument();
    expect(screen.getByText('User-reported outcomes are listed separately from chart-derived candidate windows.')).toBeInTheDocument();
    expect(screen.queryByText(/NOT MADE|1 explicitly user-reported outcome reference/)).not.toBeInTheDocument();
    expect(screen.queryByText('B06_GENERIC_WINDOW:event-1')).not.toBeInTheDocument();
    expect(screen.queryByText('user-report-1')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Event-specific taxonomy validation status' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Career event timeline diagnostics' })).not.toBeInTheDocument();
  });

  it('shows an unavailable state without converting missing evidence into a negative prediction', () => {
    render(<CareerEventTimelineSection eventTimeline={timeline({
      status: 'UNAVAILABLE',
      genericWindows: [],
      statement: 'No natal-linked generic window is available.'
    })} />);
    expect(screen.getByText(/No generic window passed the B06 natal-linkage checks/)).toBeInTheDocument();
    expect(screen.getByText('No natal-linked generic window is available.')).toBeInTheDocument();
  });

  it('keeps technical occurrence and rule identifiers out of Findings and inside Technical only', () => {
    const value = timeline({
      eventCandidates: [{
        candidateId: 'event-candidate-1',
        eventType: 'PROMOTION_ROLE_EXPANSION',
        status: 'CANDIDATE',
        sourceWindowId: 'B06_GENERIC_WINDOW:event-1',
        timing: { type: 'DASHA_PERIOD_WINDOW', start: '2027-01-01', end: '2027-12-31' },
        evidenceOccurrenceIds: ['candidate-occ-1'],
        semanticIdentityIds: ['candidate-identity-1'],
        rootIdentityKeys: ['candidate-root-1'],
        ruleIds: ['P2-09B-EVT-02'],
        counterEvidenceOccurrenceIds: ['candidate-counter-1'],
        limitations: [],
        guarantee: 'NONE',
        numericProbabilityAvailable: false
      }]
    });
    const identifiers = [
      'counter-occ-1',
      'natal-occ-1',
      'dasha-occ-1',
      'P2-09B-EVT-01',
      'natal-identity-1',
      'natal-root-1',
      'candidate-occ-1',
      'candidate-counter-1',
      'P2-09B-EVT-02'
    ];

    const findings = render(<CareerEventTimelineSection eventTimeline={value} displayMode="FINDINGS" />);
    for (const id of identifiers) {
      expect(screen.queryByText(new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).not.toBeInTheDocument();
    }
    findings.unmount();

    render(<CareerEventTimelineSection eventTimeline={value} displayMode="TECHNICAL" />);
    for (const id of identifiers) {
      expect(screen.getByText(new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument();
    }
  });

  it('shows the localized fallback for English-only narrative in Hindi and preserves originals in Technical', async () => {
    await i18n.changeLanguage('hi');
    try {
      const value = timeline();
      const findings = render(<CareerEventTimelineSection eventTimeline={value} displayMode="FINDINGS" />);
      expect(screen.getAllByText('हिंदी में व्याख्या उपलब्ध नहीं है').length).toBeGreaterThan(0);
      expect(screen.queryByText('This is a generic candidate window, not a specific career event.')).not.toBeInTheDocument();
      findings.unmount();

      render(<CareerEventTimelineSection eventTimeline={value} displayMode="TECHNICAL" />);
      expect(screen.getAllByText('मूल पाठ (अंग्रेज़ी)').length).toBeGreaterThan(0);
      const original = screen.getByText('This is a generic candidate window, not a specific career event.');
      expect(original.closest('details')).not.toBeNull();
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
