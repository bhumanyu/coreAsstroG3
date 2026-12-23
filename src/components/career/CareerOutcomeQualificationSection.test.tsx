import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CareerOutcomeQualificationSection } from './CareerOutcomeQualificationSection';
import type { ProductCareerOutcomeAnalysis } from '../../product/analysis/productAnalysisTypes';

function analysis(overrides: Partial<ProductCareerOutcomeAnalysis> = {}): ProductCareerOutcomeAnalysis {
  return {
    reasoningVersion: 'B02',
    methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
    status: 'CANDIDATES_AVAILABLE',
    candidateOutcomes: [{
      candidateId: 'candidate-1',
      outcomeType: 'ROLE_OR_AUTHORITY_EXPANSION',
      status: 'CANDIDATE',
      qualification: 'CONDITIONALLY_SUPPORTED_CANDIDATE',
      qualificationBasis: 'NATAL_PROMISE_AND_LINKED_DASHA_ACTIVATION',
      sourceEventId: 'event-1',
      opportunityId: 'opportunity-1',
      activationId: 'activation-1',
      timing: { type: 'DASHA_PERIOD_WINDOW', start: '2026-01-01', end: '2026-12-31' },
      supportingEvidence: {
        natalPromiseOccurrenceIds: ['natal-occ-1'],
        activationOccurrenceIds: ['dasha-occ-1'],
        candidateEventEvidenceIds: ['natal-semantic-1', 'dasha-semantic-1'],
        ruleIds: ['B02-OUTCOME-QUALIFICATION-01']
      },
      executionConditions: {
        professionAnalysisStatus: 'PARTIAL',
        d10Qualification: 'PARTIAL',
        practicalExecution: 'NOT_ASSESSED',
        requiredChecks: ['SKILLS_AND_EXPERIENCE_FIT', 'REAL_WORLD_OPPORTUNITY', 'USER_ACTION_AND_EXECUTION', 'EMPLOYER_MARKET_AND_RESOURCE_CONSTRAINTS']
      },
      counterIndications: {
        severity: 'HIGH',
        evidenceOccurrenceIds: ['risk-occ-1'],
        conflicts: [{
          source: 'D10',
          direction: 'CHALLENGE',
          severity: 'HIGH',
          evidenceIdentityIds: ['d10-conflict-1']
        }]
      },
      guarantee: 'NONE'
    }],
    observedOutcomes: [],
    diagnostics: [],
    guaranteedOutcomeAvailable: false,
    numericProbabilityAvailable: false,
    statement: 'One candidate; practical execution is not assessed.',
    ...overrides
  };
}

describe('CareerOutcomeQualificationSection', () => {
  it('labels candidate windows as candidates and never as observed outcomes', () => {
    render(<CareerOutcomeQualificationSection outcomeQualification={analysis()} />);

    expect(screen.getByRole('heading', { name: 'Career Outcome Qualification' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Career outcome candidates' })).toHaveTextContent('Role or authority expansion');
    expect(screen.getByText(/Candidate only · No guaranteed outcome/)).toBeInTheDocument();
    expect(screen.getByText('Practical execution has not been assessed; the real-world checks below remain to be considered.')).toBeInTheDocument();
    expect(screen.getByText('Substantial counter-indications qualify this candidate; they do not determine the outcome by themselves.')).toBeInTheDocument();
    expect(screen.queryByText(/D10: Challenging|Direction: Challenging|Severity: High/)).not.toBeInTheDocument();
    expect(screen.queryByText(/d10-conflict-1/)).not.toBeInTheDocument();
    expect(screen.getByText(/Candidate windows are not recorded as observed events/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'User-reported observed career outcomes' })).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Career outcome candidates' })).not.toHaveTextContent('candidate-1');
    expect(screen.getByRole('list', { name: 'Career outcome candidates' })).not.toHaveTextContent('natal-occ-1');
  });

  it('renders explicit user-reported outcomes in a separate section', () => {
    const value = analysis({
      observedOutcomes: [{
        reportId: 'report-1',
        outcomeType: 'PROMOTION',
        statement: 'User reported a promotion.',
        source: 'USER_REPORTED',
        occurredAt: '2025-07-01'
      }]
    });
    render(<CareerOutcomeQualificationSection outcomeQualification={value} />);

    const observed = screen.getByRole('list', { name: 'User-reported observed career outcomes' });
    expect(observed).toHaveTextContent('Promotion');
    expect(observed).toHaveTextContent('User reported a promotion.');
    expect(observed).toHaveTextContent('User reported');
    expect(observed).not.toHaveTextContent('candidate-1');
    expect(observed).not.toHaveTextContent('report-1');
  });

  it('exposes candidate, rule, evidence, and report references only in technical mode', () => {
    render(<CareerOutcomeQualificationSection outcomeQualification={analysis({
      observedOutcomes: [{
        reportId: 'report-1',
        outcomeType: 'PROMOTION',
        statement: 'User reported a promotion.',
        source: 'USER_REPORTED',
        occurredAt: '2025-07-01'
      }]
    })} displayMode="TECHNICAL" />);

    expect(screen.getByText(/candidate-1/)).toBeInTheDocument();
    expect(screen.getByText(/B02-OUTCOME-QUALIFICATION-01/)).toBeInTheDocument();
    expect(screen.getByText(/natal-occ-1/)).toBeInTheDocument();
    expect(screen.getByText(/report-1/)).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Counter-indications for candidate-1' }))
      .toHaveTextContent('Source: D10 chart · Direction: Challenging · Counter-indication severity: High · Evidence identity references: d10-conflict-1');
  });

  it('uses explanatory fallback copy for an unmapped counter-indication level', () => {
    const base = analysis();
    const outcomeQualification = analysis({
      candidateOutcomes: [{
        ...base.candidateOutcomes[0]!,
        counterIndications: {
          severity: 'FUTURE_SEVERITY' as never,
          evidenceOccurrenceIds: [],
          conflicts: []
        }
      }]
    });
    const { container } = render(<CareerOutcomeQualificationSection outcomeQualification={outcomeQualification} />);

    expect(container).toHaveTextContent('Counter-indications qualify this candidate, but their level is not described.');
    expect(container).not.toHaveTextContent('FUTURE_SEVERITY');
  });

  it('renders an unresolved state without manufacturing candidate outcomes', () => {
    render(<CareerOutcomeQualificationSection outcomeQualification={analysis({
      status: 'UNRESOLVED',
      candidateOutcomes: [],
      statement: 'Required activation evidence is missing.'
    })} />);

    expect(screen.getByText(/No outcome candidate is qualified/)).toBeInTheDocument();
    expect(screen.getByText('Required activation evidence is missing.')).toBeInTheDocument();
  });
});
