import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerPage } from '../CareerPage';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import * as careerViewModel from '../../product/analysis/careerViewModel';
import type { CareerOutcomeAnalysis } from '../../domain/career/careerOutcomeQualification/careerOutcomeTypes';
import { analyzeCareerPathways } from '../../domain/career/careerPathway';
import type { ProductCareerAnalyticalAxes, ProductCareerAxisStatus } from '../../product/analysis/productAnalysisTypes';

function careerAxes(riskStatus: ProductCareerAxisStatus): ProductCareerAnalyticalAxes {
  const axisBase = {
    supportingEvidenceOccurrenceIds: [],
    conflictingEvidenceOccurrenceIds: [],
    ruleIds: [],
    confidence: { status: 'NOT_ASSESSED' as const, reason: 'Test fixture.' },
    methodVersion: 'B01-test'
  };
  const coverage = (status: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT') => ({
    status,
    availableSources: [],
    missingSources: [],
    evidenceOccurrenceCount: 1
  });

  return {
    version: 'B01-test',
    promise: {
      ...axisBase,
      axis: 'PROMISE',
      status: 'AVAILABLE',
      result: { direction: 'SUPPORT', strength: 'STRONG' },
      coverage: coverage('COMPLETE')
    },
    activation: {
      ...axisBase,
      axis: 'ACTIVATION',
      status: 'AVAILABLE',
      result: { direction: 'SUPPORT', effect: 'ACTIVATES', strength: 'STRONG', dominantLevel: 'MD' },
      coverage: coverage('COMPLETE')
    },
    sustainability: {
      ...axisBase,
      axis: 'SUSTAINABILITY',
      status: 'UNAVAILABLE',
      result: { assessment: 'NOT_ASSESSED', requiredEvidenceFamily: 'CAREER_SUSTAINABILITY' },
      coverage: coverage('INSUFFICIENT')
    },
    risk: {
      ...axisBase,
      axis: 'RISK',
      status: riskStatus,
      result: { assessment: 'NO_ADVERSE_EVIDENCE_IN_AVAILABLE_SOURCES', conflictCount: 0, nonActivationOccurrences: [] },
      coverage: coverage(riskStatus === 'AVAILABLE' ? 'COMPLETE' : 'INSUFFICIENT')
    },
    timing: {
      ...axisBase,
      axis: 'TIMING',
      status: 'AVAILABLE',
      result: { candidateWindows: [], untimedLevels: [], guarantee: 'NONE' },
      coverage: coverage('COMPLETE')
    }
  };
}

describe('CareerPage (P-UI-04)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('1. Loading state: renders CareerLoadingState when status is LOADING', () => {
    render(
      <CareerPage
        productAnalysisState={{
          status: 'LOADING'
        }}
      />
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Analyzing Vocational Trajectory')).toBeInTheDocument();
  });

  it('2. Unavailable state: renders CareerUnavailableState when analysis is absent', () => {
    render(
      <CareerPage
        productAnalysisState={{
          status: 'READY',
          analysis: undefined
        }}
      />
    );

    expect(screen.getByText('Career Analysis Unavailable')).toBeInTheDocument();
  });

  it('3. Error state: renders CareerErrorState with error message and handles retry', () => {
    const onRetry = vi.fn();
    render(
      <CareerPage
        productAnalysisState={{
          status: 'ERROR',
          error: 'Calculation engine failed'
        }}
        onRetry={onRetry}
      />
    );

    expect(screen.getByText('Career Analysis Computation Error')).toBeInTheDocument();
    expect(screen.getByText('Calculation engine failed')).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /recalculate/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('4. Rendered sections: renders all sections from canonical ProductAnalysis', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        integratedInterpretation: Object.freeze({
          availability: 'PARTIAL',
          headline: 'P4 headline suppressed in Insights',
          summary: 'P4 summary remains explanatory.',
          overallExplanation: 'P4 explanation remains subordinate to C11.',
          sections: Object.freeze([]),
          claims: Object.freeze([]),
          limitations: Object.freeze([Object.freeze({
            code: 'D10_UNAVAILABLE' as const,
            affectedAssessment: 'C10' as const,
            explanationCode: 'D10_UNAVAILABLE' as const,
            preventsClaims: Object.freeze([])
          })]),
          diagnostics: Object.freeze([]),
          sourcePresent: Object.freeze({
            c11: true, c8: true, c9: true, c10: true, transit: false
          }),
          sourceStatus: Object.freeze({
            c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const,
            c10: 'AVAILABLE' as const, transit: null
          })
        })
      }
    });
    render(
      <CareerPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
      />
    );

    const insightsTab = screen.getByRole('tab', { name: 'Insights' });
    expect(insightsTab).toHaveAttribute('aria-selected', 'true');
    const insights = screen.getByRole('tabpanel', { name: 'Insights' });
    expect(within(insights).getByRole('region', { name: 'Career overview' })).toBeInTheDocument();
    expect(within(insights).getByRole('heading', { name: 'Integrated Vocational Synthesis' })).toBeInTheDocument();
    expect(within(insights).getByText('Natal Vocational Promise')).toBeInTheDocument();
    expect(within(insights).getByText('Supporting context')).toBeInTheDocument();
    expect(within(insights).getByRole('heading', { name: 'Career Interpretation' })).toBeInTheDocument();
    expect(within(insights).getByText('P4 explanation remains subordinate to C11.')).toBeInTheDocument();
    expect(within(insights).getByText('D10 qualification is unavailable.')).toBeInTheDocument();
    expect(within(insights).queryByText('P4 headline suppressed in Insights')).not.toBeInTheDocument();
    expect(insights.querySelectorAll('[data-verdict-level-headline="true"]')).toHaveLength(1);
    expect(within(insights).queryByRole('region', { name: 'Career predictive report' })).not.toBeInTheDocument();

    const journey = screen.getByRole('navigation', { name: 'Guided career journey' });
    expect(within(journey).getByRole('link', { name: /Dasha analysis/ })).toBeInTheDocument();
    expect(within(journey).getByText(/separate from the B01 Activation axis/i)).toBeInTheDocument();

    // The summary layer keeps chart context and one C11 verdict.
    expect(screen.getByText('Career & Professional Trajectory')).toBeInTheDocument();
    expect(screen.getAllByText('Capricorn').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Leo')).toBeInTheDocument();
    expect(screen.getByText('Supportive outlook')).toBeInTheDocument();
    expect(
      screen.queryByText('High vocational promise across 10th lord and Lagna.')
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    const detailed = screen.getByRole('tabpanel', { name: 'Detailed analysis' });
    expect(within(detailed).getByText('Vocational Expression & Working Style')).toBeInTheDocument();
    expect(within(detailed).getByText('Strategic Leadership')).toBeInTheDocument();

    expect(within(detailed).getByText('Dasamsa (D10) Divisional Alignment')).toBeInTheDocument();
    expect(within(detailed).getByText('Confirms')).toBeInTheDocument();
    expect(within(detailed).getByRole('heading', { name: 'Profession Analysis Status' })).toBeInTheDocument();
    expect(within(detailed).getByRole('heading', { name: 'Corporate & Independent Pathways' })).toBeInTheDocument();
    expect(within(detailed).queryByText(/career\.profession\.candidates/)).not.toBeInTheDocument();

    expect(within(detailed).getByText('Career Timing & Vimshottari Dasha Hierarchy')).toBeInTheDocument();
    expect(within(detailed).getByText('Jupiter')).toBeInTheDocument();
    expect(within(detailed).getByText('Saturn')).toBeInTheDocument();
    expect(within(detailed).getByText('Mercury')).toBeInTheDocument();
    expect(within(detailed).getAllByText('Main factor').length).toBeGreaterThanOrEqual(1);
    expect(within(detailed).getAllByText('Modifying factor').length).toBeGreaterThanOrEqual(1);
    expect(within(detailed).getByText('Refining factor')).toBeInTheDocument();

    expect(within(detailed).getByText('Planetary Transits (Gochara)')).toBeInTheDocument();
    expect(within(detailed).getByText('A transit trigger is indicated')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const technical = screen.getByRole('tabpanel', { name: 'Technical evidence' });
    expect(within(technical).getByRole('region', { name: 'Evidence, confidence & limitations' })).toBeInTheDocument();
    expect(within(technical).getByText('D10 divisional confirmation')).toBeInTheDocument();
    expect(within(technical).getByText('Qualifications & Modifiers')).toBeInTheDocument();
    expect(within(technical).getByText('COMBUSTION')).toBeInTheDocument();

    expect(within(technical).getByRole('heading', { name: 'Profession Analysis Status' })).toBeInTheDocument();
    expect(within(technical).getAllByText('Insufficient data').length).toBeGreaterThan(0);
    expect(within(technical).getByText(/profession analysis could not be completed.*not a negative career prediction/i)).toBeInTheDocument();

    expect(within(technical).getByText('Evidential Reasoning Provenance')).toBeInTheDocument();
    const predictiveReport = within(technical).getByRole('region', { name: 'Career predictive report' });
    expect(within(predictiveReport).getByText('Report source references and provenance')).toBeInTheDocument();
    expect(within(predictiveReport).queryByText('Supportive career outlook')).not.toBeInTheDocument();
  });

  it('renders the Insights, Detailed Analysis, and Technical Evidence UI in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const t = i18n.getFixedT('hi', 'career');
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }} />);

    expect(screen.getByRole('tab', { name: t('ui.experienceLayer.insights') })).toBeInTheDocument();
    expect(screen.getByText(t('ui.promise.title'))).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: t('ui.experienceLayer.detailedAnalysis') }));
    expect(screen.getByText(t('ui.expression.title'))).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: t('ui.experienceLayer.technicalEvidence') }));
    expect(screen.getByRole('heading', { name: t('ui.predictiveReport.title') })).toBeInTheDocument();
  });

  it('keeps layer selection local and supports tab keyboard navigation', () => {
    const projectionSpy = vi.spyOn(careerViewModel, 'selectCareerViewModel');
    try {
      render(<CareerPage productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }} />);
      const insightsTab = screen.getByRole('tab', { name: 'Insights' });
      const initialProjectionCalls = projectionSpy.mock.calls.length;
      fireEvent.keyDown(insightsTab, { key: 'ArrowRight' });

      const detailedTab = screen.getByRole('tab', { name: 'Detailed analysis' });
      expect(detailedTab).toHaveAttribute('aria-selected', 'true');
      expect(document.activeElement).toBe(detailedTab);
      fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
      expect(projectionSpy).toHaveBeenCalledTimes(initialProjectionCalls);
    } finally {
      projectionSpy.mockRestore();
    }
  });

  it('keeps the layer selected and announces a conditionally absent Journey target', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      render(<CareerPage productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }} />);
      const target = document.getElementById('career-pathways');
      expect(target).not.toBeNull();
      target?.remove();

      fireEvent.click(screen.getByRole('link', { name: /Pathway comparison/ }));

      const detailedTab = screen.getByRole('tab', { name: 'Detailed analysis' });
      expect(detailedTab).toHaveAttribute('aria-selected', 'true');
      expect(document.activeElement).toBe(detailedTab);
      expect(document.activeElement?.closest('[hidden]')).toBeNull();
      expect(screen.getByRole('status')).toHaveTextContent(
        'The Pathway comparison section is not available in this analysis.'
      );
      expect(warn).toHaveBeenCalledWith('[CareerPage] Journey destination was not rendered', {
        stepId: 'career-pathways',
        layer: 'DETAILED_ANALYSIS'
      });
    } finally {
      warn.mockRestore();
    }
  });

  it('preserves D10 chart navigation from Detailed Analysis', () => {
    const onNavigate = vi.fn();
    render(
      <CareerPage
        productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }}
        onNavigate={onNavigate}
      />
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open D10 Chart' }));
    expect(onNavigate).toHaveBeenCalledWith('divisional', { varga: 'D10' });
  });

  it('uses neutral D10 Journey status while retaining the source relationship in findings', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        d10: { ...base.career.d10, relationship: 'CONFLICTS' }
      }
    });
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    const d10Step = screen.getByRole('link', { name: /D10 qualification/ });
    expect(d10Step).toHaveAttribute('data-navigation-indicator', 'ASSESSED');
    expect(d10Step).toHaveTextContent('Assessed');
    fireEvent.click(d10Step);
    expect(screen.getByRole('tab', { name: 'Detailed analysis' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Conflicts')).toBeInTheDocument();
  });

  it('4A. Outcome qualification: renders candidate windows and separate observed facts when supplied', () => {
    const analysis = {
      ...createProductAnalysis(),
      career: {
        ...createProductAnalysis().career,
        outcomeQualification: {
          reasoningVersion: 'B02' as const,
          methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
          status: 'CONDITIONAL' as const,
          candidateOutcomes: [],
          observedOutcomes: [{
            reportId: 'career-report-1',
            outcomeType: 'PROMOTION' as const,
            statement: 'User reported a promotion.',
            source: 'USER_REPORTED' as const,
            occurredAt: '2025-07-01'
          }],
          diagnostics: [],
          guaranteedOutcomeAvailable: false as const,
          numericProbabilityAvailable: false as const,
          statement: 'Outcome qualification remains conditional.'
        }
      }
    };
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    const detailedPanel = screen.getByRole('tabpanel');

    expect(within(detailedPanel).getByRole('heading', { name: 'Career Outcome Qualification' })).toBeInTheDocument();
    expect(within(detailedPanel).getByText('Outcome qualification remains conditional.')).toBeInTheDocument();
    expect(within(detailedPanel).getByRole('list', { name: 'User-reported observed career outcomes' })).toHaveTextContent('User reported a promotion.');
    expect(within(detailedPanel).getByText(/No outcome candidate is qualified/)).toBeInTheDocument();
    expect(within(detailedPanel).queryByText('career-report-1')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    expect(within(screen.getByRole('tabpanel')).getByText(/career-report-1/)).toBeInTheDocument();
  });

  it('4B. B06 timeline: renders generic windows and keeps specific taxonomy gated', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        eventTimeline: {
          reasoningVersion: 'B06' as const,
          methodVersion: 'B06-EVENT-SPECIFIC-TIMELINE-v1',
          status: 'GENERIC_WINDOWS_ONLY' as const,
          taxonomy: [{
            eventType: 'PROMOTION_ROLE_EXPANSION' as const,
            validationStatus: 'UNVALIDATED' as const,
            requiredEvidence: ['D1_NATAL_PROMISE', 'D10_SAME_EXPRESSION_QUALIFICATION'],
            validationGap: 'Authority expression does not prove a promotion.',
            releaseEnabled: false as const
          }],
          eventCandidates: [],
          genericWindows: [{
            windowId: 'B06_GENERIC_WINDOW:event-1',
            sourceEventId: 'event-1',
            genericType: 'CAREER_OPPORTUNITY_WINDOW' as const,
            status: 'GENERIC_CANDIDATE_WINDOW' as const,
            specificEventInference: 'NOT_MADE' as const,
            timing: { type: 'DASHA_PERIOD_WINDOW' as const, start: '2027-01-01', end: '2027-12-31' },
            opportunityId: 'opportunity-1',
            activationId: 'activation-1',
            qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION' as const,
            conditions: ['B02_CANDIDATE_OUTCOME_QUALIFIED'],
            counterEvidenceOccurrenceIds: [],
            evidence: {
              semanticIdentityIds: ['natal-identity-1', 'activation-1'],
              occurrenceIds: ['natal-occ-1', 'dasha-occ-1'],
              rootIdentityKeys: ['natal-root-1'],
              ruleIds: ['P2-09B-EVT-01']
            },
            limitations: ['This is a generic candidate window, not a specific career event.']
          }],
          observedOutcomeReportIds: [],
          diagnostics: ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED'],
          guaranteedEventsAvailable: false as const,
          numericProbabilityAvailable: false as const,
          statement: 'One generic window retained. No specific event inferred.'
        }
      }
    };
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    expect(screen.getByRole('link', { name: /Candidate timeline/ })).toHaveAttribute('data-navigation-indicator', 'AVAILABLE');
    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    const detailedPanel = screen.getByRole('tabpanel');
    expect(within(detailedPanel).getByRole('heading', { name: 'Career Event Timeline' })).toBeInTheDocument();
    expect(within(detailedPanel).getByRole('list', { name: 'Qualified generic career windows' })).toHaveTextContent('Career opportunity window');
    expect(within(detailedPanel).queryByRole('list', { name: 'Event-specific taxonomy validation status' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const technicalPanel = screen.getByRole('tabpanel');
    expect(within(technicalPanel).getByRole('list', { name: 'Event-specific taxonomy validation status' })).toHaveTextContent('Promotion or role expansion');
    expect(within(technicalPanel).getByText(/No explicit B02 user-reported outcome references/)).toBeInTheDocument();
  });

  it('D05: renders the ten-step guided journey and anchors each step to canonical sections', () => {
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }} />);
    const journey = screen.getByRole('navigation', { name: 'Guided career journey' });
    expect(within(journey).getAllByRole('link')).toHaveLength(10);
    expect(within(journey).getByRole('link', { name: /Natal promise/ })).toHaveAttribute('href', '#career-promise');
    expect(within(journey).getByRole('link', { name: /Candidate timeline/ })).toHaveAttribute('href', '#career-events');
  });

  it('labels an executed empty C8 result as no candidates, not absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        expression: { analysisStatus: 'EXECUTED', candidates: [] }
      }
    });

    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    const journey = screen.getByRole('navigation', { name: 'Guided career journey' });
    const expressions = within(journey).getByRole('link', { name: /Career expressions/ });
    expect(expressions).toHaveAttribute('data-navigation-indicator', 'EXECUTED_NO_CANDIDATES');
    expect(screen.getByRole('region', { name: 'Career overview' })).toBeInTheDocument();
    const expressionSection = document.getElementById('career-expressions');
    expect(expressionSection).not.toBeNull();
    const scrollIntoView = vi.fn();
    expressionSection!.scrollIntoView = scrollIntoView;
    fireEvent.click(expressions);
    expect(screen.getByRole('tab', { name: 'Detailed analysis' })).toHaveAttribute('aria-selected', 'true');
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(document.activeElement).toBe(expressionSection);
    expect(expressionSection!.closest('[hidden]')).toBeNull();
    expect(expressions).toHaveTextContent('Analysis ran; no candidates');
    expect(screen.getByText('The expression analysis completed without producing candidates.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    expect(screen.getByRole('region', { name: 'Career evidence and confidence' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Career Sustainability, Risk & Timing Context' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Corporate & Independent Pathways' })).toBeInTheDocument();
  });

  it('D05: missing Dasha, partial D10 and absent event timeline remain explicit', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        d10: { relationship: 'UNAVAILABLE' as const, statement: 'Partial D10 inputs are unavailable.' },
        activation: {
          ...base.career.activation,
          dasha: { status: 'UNAVAILABLE' as const, periods: [] }
        },
        eventTimeline: undefined
      }
    };
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);
    const journey = screen.getByRole('navigation', { name: 'Guided career journey' });
    expect(within(journey).getByRole('link', { name: /D10 qualification/ })).toHaveTextContent('Unavailable');
    expect(within(journey).getByRole('link', { name: /Dasha analysis/ })).toHaveTextContent('Unavailable');
    expect(within(journey).getByRole('link', { name: /Candidate timeline/ })).toHaveAttribute('data-navigation-indicator', 'ABSENT');
    expect(within(journey).getByRole('link', { name: /Candidate timeline/ })).toHaveTextContent('Absent');
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    expect(within(screen.getByRole('tabpanel')).getByText('B06 event timeline is unavailable. No event window is inferred by the page.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    expect(within(screen.getByRole('tabpanel')).getByText(/Vimshottari dasha timing calculations are currently unavailable/)).toBeInTheDocument();
  });

  it('distinguishes an executed B06 analysis with no source windows from unavailability', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        eventTimeline: {
          reasoningVersion: 'B06' as const,
          methodVersion: 'B06-EVENT-SPECIFIC-TIMELINE-v1',
          status: 'GENERIC_WINDOWS_ONLY' as const,
          taxonomy: [],
          eventCandidates: [],
          genericWindows: [],
          observedOutcomeReportIds: [],
          diagnostics: ['NO_P2_09B_SOURCE_WINDOWS_AVAILABLE'],
          guaranteedEventsAvailable: false as const,
          numericProbabilityAvailable: false as const,
          statement: 'B06 ran, but no source windows were supplied.'
        }
      }
    };

    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    const timelineStep = screen.getByRole('link', { name: /Candidate timeline/ });
    expect(timelineStep).toHaveAttribute('data-navigation-indicator', 'EXECUTED_NO_CANDIDATES');
    expect(timelineStep).toHaveTextContent('Analysis ran; no candidates');
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    expect(screen.getByRole('list', { name: 'Career event timeline diagnostics' }))
      .toHaveTextContent('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE');
  });

  it('aggregates assessed risk axes by coverage and keeps Sustainability NOT_ASSESSED separate', () => {
    const base = createProductAnalysis();
    const partialAnalysis = createProductAnalysis({
      career: { ...base.career, analyticalAxes: careerAxes('UNAVAILABLE') }
    });
    const completeAnalysis = createProductAnalysis({
      career: { ...base.career, analyticalAxes: careerAxes('AVAILABLE') }
    });
    const { rerender } = render(<CareerPage productAnalysisState={{ status: 'READY', analysis: partialAnalysis }} />);
    const risksStep = screen.getByRole('link', { name: /Risk & sustainability/ });

    expect(risksStep).toHaveAttribute('data-navigation-indicator', 'PARTIAL');
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    expect(within(screen.getByRole('tabpanel')).getByText(/Assessment: Not assessed/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Insights' }));
    rerender(<CareerPage productAnalysisState={{ status: 'READY', analysis: completeAnalysis }} />);
    expect(screen.getByRole('link', { name: /Risk & sustainability/ })).toHaveAttribute('data-navigation-indicator', 'AVAILABLE');
  });

  it('does not downgrade complete assessed-axis coverage for by-design NOT_ASSESSED sustainability', () => {
    const base = createProductAnalysis();
    const axes = careerAxes('AVAILABLE');
    const analysis = createProductAnalysis({
      career: { ...base.career, analyticalAxes: axes }
    });

    expect(axes.risk.status).toBe('AVAILABLE');
    expect(axes.sustainability.status).toBe('UNAVAILABLE');
    expect(axes.sustainability.result).toMatchObject({ assessment: 'NOT_ASSESSED' });
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    expect(screen.getByRole('link', { name: /Risk & sustainability/ }))
      .toHaveAttribute('data-navigation-indicator', 'AVAILABLE');
  });

  it('B05: dual pathway verdict is based on explicit canonical B02 candidates', () => {
    const base = createProductAnalysis();
    const outcomeQualification = {
      reasoningVersion: 'B02' as const,
      methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
      status: 'CANDIDATES_AVAILABLE' as const,
      candidateOutcomes: [
        {
          candidateId: 'employment-candidate',
          outcomeType: 'EMPLOYMENT_OR_SERVICE_OPPORTUNITY' as const,
          status: 'CANDIDATE' as const,
          qualification: 'SUPPORTED_CANDIDATE' as const,
          qualificationBasis: 'NATAL_PROMISE_AND_LINKED_DASHA_ACTIVATION' as const,
          sourceEventId: 'event-employment',
          opportunityId: 'opp-employment',
          activationId: 'activation-employment',
          timing: { type: 'UNTIMED' as const },
          supportingEvidence: { natalPromiseOccurrenceIds: ['natal-employment'], activationOccurrenceIds: ['activation-employment'], candidateEventEvidenceIds: [], ruleIds: ['rule-employment'] },
          executionConditions: { professionAnalysisStatus: 'PARTIAL' as const, d10Qualification: 'UNAVAILABLE' as const, practicalExecution: 'NOT_ASSESSED' as const, requiredChecks: ['SKILLS_AND_EXPERIENCE_FIT', 'REAL_WORLD_OPPORTUNITY', 'USER_ACTION_AND_EXECUTION', 'EMPLOYER_MARKET_AND_RESOURCE_CONSTRAINTS'] as const },
          counterIndications: { severity: 'NONE' as const, evidenceOccurrenceIds: [], conflicts: [] },
          guarantee: 'NONE' as const
        },
        {
          candidateId: 'business-candidate',
          outcomeType: 'INDEPENDENT_OR_BUSINESS_ACTIVITY' as const,
          status: 'CANDIDATE' as const,
          qualification: 'CONDITIONALLY_SUPPORTED_CANDIDATE' as const,
          qualificationBasis: 'NATAL_PROMISE_AND_LINKED_DASHA_ACTIVATION' as const,
          sourceEventId: 'event-business',
          opportunityId: 'opp-business',
          activationId: 'activation-business',
          timing: { type: 'UNTIMED' as const },
          supportingEvidence: { natalPromiseOccurrenceIds: ['natal-business'], activationOccurrenceIds: ['activation-business'], candidateEventEvidenceIds: [], ruleIds: ['rule-business'] },
          executionConditions: { professionAnalysisStatus: 'PARTIAL' as const, d10Qualification: 'PARTIAL' as const, practicalExecution: 'NOT_ASSESSED' as const, requiredChecks: ['SKILLS_AND_EXPERIENCE_FIT', 'REAL_WORLD_OPPORTUNITY', 'USER_ACTION_AND_EXECUTION', 'EMPLOYER_MARKET_AND_RESOURCE_CONSTRAINTS'] as const },
          counterIndications: { severity: 'NONE' as const, evidenceOccurrenceIds: [], conflicts: [] },
          guarantee: 'NONE' as const
        }
      ],
      observedOutcomes: [],
      diagnostics: [],
      guaranteedOutcomeAvailable: false as const,
      numericProbabilityAvailable: false as const,
      statement: 'Both pathway types are candidates only.'
    } as CareerOutcomeAnalysis;
    const pathwayPotential = analyzeCareerPathways({ outcomeAnalysis: outcomeQualification });
    const analysis = {
      ...base,
      career: { ...base.career, outcomeQualification, pathwayPotential }
    };

    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const comparison = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(comparison).getByText('Conditional dual potential')).toBeInTheDocument();
    expect(within(comparison).getByText('employment-candidate · Supported candidate')).toBeInTheDocument();
    expect(within(comparison).getByText('business-candidate · Conditionally supported candidate')).toBeInTheDocument();
    expect(within(comparison).getByText(/not a suitability verdict or recommendation/i)).toBeInTheDocument();
  });

  it('D05: no timeline candidates remain unavailable rather than inferred from Dasha alone', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        eventTimeline: {
          reasoningVersion: 'B06' as const,
          methodVersion: 'B06-test',
          status: 'UNAVAILABLE' as const,
          taxonomy: [],
          eventCandidates: [],
          genericWindows: [],
          observedOutcomeReportIds: [],
          diagnostics: ['NO_LINKED_EVENT_EVIDENCE'],
          guaranteedEventsAvailable: false as const,
          numericProbabilityAvailable: false as const,
          statement: 'No event-specific or generic window is qualified.'
        }
      }
    };
    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const timelineSection = screen.getByRole('region', { name: 'Career Event Timeline' });
    expect(within(timelineSection).getByText(/No event-specific or generic window is qualified/)).toBeInTheDocument();
    expect(within(timelineSection).getByText(/No generic window passed the B06 natal-linkage checks/)).toBeInTheDocument();
    expect(within(timelineSection).getByText(/These windows are indicative candidates, never guarantees/i)).toBeInTheDocument();
  });

  it('5. Navigation to reasoning: invokes onNavigate with reasoning', () => {
    const onNavigate = vi.fn();
    const analysis = createProductAnalysis();
    render(
      <CareerPage
        productAnalysisState={{
          status: 'READY',
          analysis
        }}
        onNavigate={onNavigate}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const exploreBtn = screen.getByRole('button', { name: /explore reasoning graph/i });
    fireEvent.click(exploreBtn);
    expect(onNavigate).toHaveBeenCalledWith('reasoning');

    fireEvent.click(screen.getByRole('tab', { name: 'Insights' }));
    const traceBtn = screen.getByRole('button', { name: /trace full evidential reasoning/i });
    fireEvent.click(traceBtn);
    expect(onNavigate).toHaveBeenCalledWith('reasoning');
  });

  it('P4-07 renders integrated interpretation after canonical conclusion and before analytical axes', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        integratedInterpretation: Object.freeze({
          availability: 'PARTIAL',
          headline: 'Integrated P4 headline',
          summary: 'Candidate expressions remain partial.',
          overallExplanation: 'Canonical C11 remains authoritative.',
          sections: Object.freeze([]),
          claims: Object.freeze([]),
          limitations: Object.freeze([]),
          diagnostics: Object.freeze([]),
          sourcePresent: Object.freeze({
            c11: true, c8: true, c9: true, c10: true, transit: false
          }),
          sourceStatus: Object.freeze({
            c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const,
            c10: 'AVAILABLE' as const, transit: null
          })
        })
      }
    });

    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    const integratedSection = document.getElementById('career-integrated-interpretation');
    const conclusionHeading = document.getElementById('career-conclusion-title');
    const conclusionSection = conclusionHeading?.closest('section') ?? null;
    const axesSection = document.getElementById('career-risks');

    expect(integratedSection).not.toBeNull();
    expect(conclusionSection).not.toBeNull();
    expect(axesSection).not.toBeNull();
    expect(conclusionSection!.compareDocumentPosition(integratedSection!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(integratedSection!.compareDocumentPosition(axesSection!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('P4-07 hides the integrated section when the product projection is absent', () => {
    render(
      <CareerPage
        productAnalysisState={{ status: 'READY', analysis: createProductAnalysis() }}
      />
    );
    expect(screen.queryByRole('heading', { name: 'Career Interpretation' })).not.toBeInTheDocument();
  });

  it('scopes evidence identity diagnostics to the Technical evidence layer only', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        evidence: [
          {
            id: 'ev_identity_conflict',
            title: 'Conflicting projection',
            statement: 'First projection.',
            direction: 'SUPPORT',
            role: 'PRIMARY',
            source: 'CAREER_ENGINE',
            ruleId: 'RULE_A'
          },
          {
            id: 'ev_identity_conflict',
            title: 'Conflicting projection',
            statement: 'Second projection.',
            direction: 'CHALLENGE',
            role: 'MODIFIER',
            source: 'CAREER_ENGINE',
            ruleId: 'RULE_B'
          },
          ...base.career.evidence
        ]
      }
    });

    render(<CareerPage productAnalysisState={{ status: 'READY', analysis }} />);

    // Insights is the default layer: diagnostics must never surface as
    // user-facing challenges or warnings there.
    const insights = screen.getByRole('tabpanel', { name: 'Insights' });
    expect(within(insights).queryByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).not.toBeInTheDocument();
    expect(within(insights).queryByText('Producer identity conflict')).not.toBeInTheDocument();
    expect(within(insights).queryByText('ruleId, direction, role')).not.toBeInTheDocument();

    // Detailed analysis does not render the evidence list either.
    fireEvent.click(screen.getByRole('tab', { name: 'Detailed analysis' }));
    const detailed = screen.getByRole('tabpanel', { name: 'Detailed analysis' });
    expect(within(detailed).queryByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).not.toBeInTheDocument();
    expect(within(detailed).queryByText('Producer identity conflict')).not.toBeInTheDocument();

    // Technical evidence resolves the diagnostic onto the surviving record.
    fireEvent.click(screen.getByRole('tab', { name: 'Technical evidence' }));
    const technical = screen.getByRole('tabpanel', { name: 'Technical evidence' });
    expect(within(technical).getAllByText('CAREER_EVIDENCE_IDENTITY_CONFLICT').length).toBeGreaterThan(0);
    expect(within(technical).getAllByText('Producer identity conflict').length).toBeGreaterThan(0);
    // The explorer repeats the conflicting-fields text alongside the narrative card.
    expect(within(technical).getAllByText('ruleId, direction, role').length).toBeGreaterThan(0);
    expect(within(technical).getAllByText('ev_identity_conflict').length).toBeGreaterThan(0);
  });

});
