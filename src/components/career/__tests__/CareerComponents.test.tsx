import React from 'react';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import i18n from '../../../i18n/i18n';
import {
  CareerHero,
  CareerPromiseSection,
  CareerExpressionSection,
  CareerD10Section,
  CareerDashaSection,
  CareerTransitSection,
  CareerQualificationsSection,
  CareerEvidenceSection,
  CareerConclusionSection
} from '../index';
import { formatClassificationLabel, ENGLISH_USER_FACING_COPY, USER_FACING_COPY_PROVIDERS } from '../../../product/life-analysis/userFacingInterpretation';
import { buildUserFacingEvidence } from '../../../product/life-analysis/evidencePresentation';
import type { EvidenceSource } from '../../../domain/careerWealth/provenance/evidenceProvenance';
import type {
  ActivationEffect,
  TransitEffect,
  ProductAvailability,
  ProductEvidenceRole
} from '../../../product/analysis/productAnalysisTypes';
import type {
  CareerHeroViewModel,
  CareerPromiseViewModel,
  CareerExpressionViewModel,
  CareerD10ViewModel,
  CareerDashaViewModel,
  CareerTransitViewModel,
  CareerQualificationViewModel,
  CareerEvidenceViewModel,
  CareerConclusionViewModel,
  CareerEvidenceDiagnostic
} from '../../../product/analysis/careerViewModel';

const dashaRoleValues = {
  PRIMARY: true,
  SUPPORTING: true,
  CHALLENGING: true,
  MODIFIER: true,
  REFINEMENT: true,
  CONFLICTING: true,
  NEUTRAL: true
} as const satisfies Record<ProductEvidenceRole, true>;

const availabilityValues = {
  AVAILABLE: true,
  UNAVAILABLE: true,
  CONDITIONAL: true,
  PARTIAL: true
} as const satisfies Record<ProductAvailability, true>;

const activationEffectValues = {
  ACTIVATES: true,
  PARTIALLY_ACTIVATES: true,
  DOES_NOT_ACTIVATE: true,
  CHALLENGES: true,
  STRONGLY_SUPPORTS: true,
  SUPPORTS: true,
  CONTRADICTS: true,
  UNKNOWN: true,
  INSUFFICIENT_DATA: true,
  UNAVAILABLE: true
} as const satisfies Record<ActivationEffect, true>;

const transitEffectValues = {
  TRIGGER: true,
  MODIFIER: true,
  CHALLENGE: true,
  NO_MATERIAL_TRIGGER: true,
  UNKNOWN: true,
  INSUFFICIENT_DATA: true,
  UNAVAILABLE: true
} as const satisfies Record<TransitEffect, true>;

describe('Career Section Components Suite (P-UI-04)', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });



  describe('Career evidence source coverage', () => {
    const evidenceSources = [
      'D1', 'D2', 'D10', 'DASHA', 'TRANSIT', 'C4_STRUCTURAL_REASONING'
    ] satisfies EvidenceSource[];

    it.each(USER_FACING_COPY_PROVIDERS)('covers the complete EvidenceSource union for each language', copy => {
      expect(Object.keys(copy.evidenceSourceLabels).sort()).toEqual([...evidenceSources].sort());
    });

    it('uses the unknown-source fallback for extension source values', () => {
      const projected = buildUserFacingEvidence({
        id: 'evidence-unknown-source',
        title: 'Extension source evidence',
        statement: 'Evidence from an extension source.',
        role: 'PRIMARY',
        direction: 'SUPPORT',
        source: 'CAREER_ENGINE'
      }, ENGLISH_USER_FACING_COPY);

      expect(projected.sourceLabel).toBe(ENGLISH_USER_FACING_COPY.unknownEvidenceSourceLabel);
    });
  });

  describe('Career presentation classification labels', () => {
    it.each(USER_FACING_COPY_PROVIDERS)('covers every availability value in each language', copy => {
      for (const value of Object.keys(availabilityValues) as (keyof typeof availabilityValues)[]) {
        const label = formatClassificationLabel(value, copy);
        expect(label).not.toBe(copy.notAssessed);
        expect(label.trim()).not.toBe('');
      }
    });

    it.each(USER_FACING_COPY_PROVIDERS)('covers every activation effect in each language', copy => {
      for (const value of Object.keys(activationEffectValues) as (keyof typeof activationEffectValues)[]) {
        const label = formatClassificationLabel(value, copy);
        expect(label).not.toBe(copy.notAssessed);
        expect(label.trim()).not.toBe('');
      }
    });

    it.each(USER_FACING_COPY_PROVIDERS)('covers every transit effect in each language', copy => {
      for (const value of Object.keys(transitEffectValues) as (keyof typeof transitEffectValues)[]) {
        const label = formatClassificationLabel(value, copy);
        expect(label).not.toBe(copy.notAssessed);
        expect(label.trim()).not.toBe('');
      }
    });

    it.each(USER_FACING_COPY_PROVIDERS)('provides a non-empty label for every Dasha role', copy => {
      for (const role of Object.keys(dashaRoleValues) as ProductEvidenceRole[]) {
        expect(copy.evidenceRoleLabels[role].trim(), role).not.toBe('');
      }
    });

    it.each(USER_FACING_COPY_PROVIDERS)('does not expose an unknown future classification value', copy => {
      const unknownValue = 'NEW_UNRECOGNIZED_VALUE';
      const label = formatClassificationLabel(unknownValue, copy);
      expect(label).toBe(copy.notAssessed);
      expect(label).not.toContain(unknownValue);
    });
  });

  describe('CareerHero', () => {
    it('renders heading, chart sign chips, confidence, and notice badge', () => {
      const hero: CareerHeroViewModel = {
        ascendantSign: 'Capricorn',
        moonSign: 'Leo',
        sunSign: 'Capricorn',
        moonNakshatra: 'Magha',
        status: 'READY',
        confidence: 'HIGH',
        warnings: [
          {
            domain: 'CAREER',
            code: 'WARN_1',
            severity: 'INFO',
            message: 'Sample advisory'
          }
        ]
      };

      render(<CareerHero hero={hero} />);

      expect(screen.getByText('Career & Professional Trajectory')).toBeInTheDocument();
      expect(screen.getAllByText('Capricorn').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Leo')).toBeInTheDocument();
      expect(screen.getByText('Magha')).toBeInTheDocument();
      expect(screen.getByText('High Confidence')).toBeInTheDocument();
      expect(screen.getByText('1 Notice')).toBeInTheDocument();
    });
  });

  describe('CareerPromiseSection', () => {
    it('renders strength, confidence, headline, statement, and manifestations', () => {
      const promise: CareerPromiseViewModel = {
        strength: 'STRONG',
        confidence: 'HIGH',
        headline: 'Executive Trajectory',
        statement: 'High vocational promise across 10th lord and Lagna.',
        manifestations: ['Corporate Leadership', 'Strategic Operations']
      };

      render(<CareerPromiseSection promise={promise} />);

      expect(screen.getByText('Natal Vocational Promise')).toBeInTheDocument();
      expect(screen.getByText('Strong')).toBeInTheDocument();
      expect(screen.getByText('High Confidence')).toBeInTheDocument();
      expect(screen.getByText('Executive Trajectory')).toBeInTheDocument();
      expect(
        screen.getByText('High vocational promise across 10th lord and Lagna.')
      ).toBeInTheDocument();
      expect(screen.getByText('Corporate Leadership')).toBeInTheDocument();
      expect(screen.getByText('Strategic Operations')).toBeInTheDocument();
    });
  });

  describe('CareerExpressionSection', () => {
    it('does not attribute a stage when C8 diagnostics are partial', () => {
      render(<CareerExpressionSection expression={{
        available: false,
        status: 'EXECUTED_NO_CANDIDATES',
        coverageSummary: {
          mechanismCandidateCount: 0,
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 1,
          eligiblePatternCount: 1,
          invalidRolePatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED',
          expressionCount: 0,
          expressionsWithEvidenceCount: 0,
          evidenceCount: 0,
          evidenceWithPlanetAttributionCount: 0
        },
        candidates: []
      }} />);

      expect(screen.getByText('No canonical career expression candidates are available for this profile.')).toBeInTheDocument();
      expect(screen.queryByText('Career mechanisms could not be resolved from the qualified patterns.')).not.toBeInTheDocument();
    });

    it('does not infer a failing stage when candidate or qualification records were quarantined', () => {
      render(<CareerExpressionSection expression={{
        available: false,
        status: 'EXECUTED_NO_CANDIDATES',
        coverageSummary: {
          mechanismCandidateCount: 0,
          patternCandidateCount: 0,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 1,
          conflictedCandidateCount: 1,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 0,
          eligiblePatternCount: 0,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 1,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'NOT_REQUIRED',
          expressionCount: 0,
          expressionsWithEvidenceCount: 0,
          evidenceCount: 0,
          evidenceWithPlanetAttributionCount: 0
        },
        candidates: []
      }} />);

      expect(screen.getByText('The expression analysis completed without producing candidates.')).toBeInTheDocument();
      expect(screen.queryByText('No career patterns were discovered.')).not.toBeInTheDocument();
      expect(screen.queryByText(/none passed qualification/)).not.toBeInTheDocument();
    });

    it.each([
      [
        'no discovered patterns',
        {
          patternCandidateCount: 0,
          patternCandidateRecordCount: 0,
          distinctCandidateIdCount: 0,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 0,
          eligiblePatternCount: 0,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'NOT_REQUIRED' as const
        },
        'No career patterns were discovered.'
      ],
      [
        'failed qualification',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 0,
          eligiblePatternCount: 0,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED' as const
        },
        'Career patterns were identified, but none passed qualification.'
      ],
      [
        'participant role errors',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 2,
          eligiblePatternCount: 2,
          invalidRolePatternCount: 1,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED' as const
        },
        'Career patterns passed qualification, but participant roles could not be assigned.'
      ],
      [
        'missing network evidence',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 2,
          eligiblePatternCount: 2,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'MISSING' as const
        },
        'Required career network evidence was missing.'
      ],
      [
        'incomplete network evidence',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 2,
          eligiblePatternCount: 2,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'INCOMPLETE' as const
        },
        'Career network or qualification evaluation was incomplete.'
      ],
      [
        'mechanism resolver',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 2,
          eligiblePatternCount: 2,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED' as const
        },
        'No mechanism rule matched the eligible career patterns.'
      ],
      [
        'skipped role assignment',
        {
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 1,
          eligiblePatternCount: 2,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 1,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED' as const
        },
        'Some career patterns were skipped during participant-role assignment because qualification was unavailable.'
      ]
    ])('attributes zero candidates to %s', (_name, diagnostics, expectedMessage) => {
      render(<CareerExpressionSection expression={{
        available: false,
        status: 'EXECUTED_NO_CANDIDATES',
        coverageSummary: {
          mechanismCandidateCount: 0,
          ...diagnostics,
          expressionCount: 0,
          expressionsWithEvidenceCount: 0,
          evidenceCount: 0,
          evidenceWithPlanetAttributionCount: 0
        },
        candidates: []
      }} />);

      expect(screen.getByText(expectedMessage)).toBeInTheDocument();
      expect(screen.getByText('The expression analysis completed without producing candidates.')).toBeInTheDocument();
    });

    it('attributes eligible insufficient-data patterns to mechanism matching, not qualification rejection', () => {
      render(<CareerExpressionSection expression={{
        available: false,
        status: 'EXECUTED_NO_CANDIDATES',
        coverageSummary: {
          mechanismCandidateCount: 0,
          patternCandidateCount: 1,
          patternCandidateRecordCount: 1,
          distinctCandidateIdCount: 1,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 0,
          qualifiedPatternCount: 0,
          eligiblePatternCount: 1,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'RESOLVED',
          expressionCount: 0,
          expressionsWithEvidenceCount: 0,
          evidenceCount: 0,
          evidenceWithPlanetAttributionCount: 0
        },
        candidates: []
      }} />);

      expect(screen.getByText('No mechanism rule matched the eligible career patterns.')).toBeInTheDocument();
      expect(screen.queryByText('Career patterns were identified, but none passed qualification.')).not.toBeInTheDocument();
    });

    it('attributes missing qualification results without inferring that patterns failed qualification', () => {
      render(<CareerExpressionSection expression={{
        available: false,
        status: 'EXECUTED_NO_CANDIDATES',
        coverageSummary: {
          mechanismCandidateCount: 0,
          patternCandidateCount: 2,
          patternCandidateRecordCount: 2,
          distinctCandidateIdCount: 2,
          conflictedCandidateCount: 0,
          conflictedQualificationCount: 0,
          qualificationResultMissingCount: 1,
          qualifiedPatternCount: 0,
          eligiblePatternCount: 0,
          invalidRolePatternCount: 0,
          roleAssignmentSkippedPatternCount: 0,
          resolvedMechanismCount: 0,
          networkResolutionStatus: 'INCOMPLETE',
          expressionCount: 0,
          expressionsWithEvidenceCount: 0,
          evidenceCount: 0,
          evidenceWithPlanetAttributionCount: 0
        },
        candidates: []
      }} />);

      expect(screen.getByText('Some identified career patterns have no qualification result, so their eligibility cannot be determined.')).toBeInTheDocument();
      expect(screen.queryByText('Career patterns were identified, but none passed qualification.')).not.toBeInTheDocument();
    });

    it('renders primary style, leadership potential, and secondary competencies when available', () => {
      const expression: CareerExpressionViewModel = {
        available: true,
        status: 'AVAILABLE',
        primaryStyle: 'Strategic Leadership',
        leadershipPotential: 'HIGH',
        secondaryTraits: ['Analytical Reasoning', 'Organizational Governance'],
        candidates: [{
          expressionId: 'expr-candidate',
          expressionType: 'LEADERSHIP_EXPRESSION',
          qualificationStatus: 'CANDIDATE'
        }]
      };

      render(<CareerExpressionSection expression={expression} />);

      expect(screen.getByText('Vocational Expression & Working Style')).toBeInTheDocument();
      expect(screen.getByText('Strategic Leadership')).toBeInTheDocument();
      expect(screen.getByText('HIGH')).toBeInTheDocument();
      expect(screen.getByText('Analytical Reasoning')).toBeInTheDocument();
      expect(screen.getByText('Organizational Governance')).toBeInTheDocument();
      expect(screen.getByText('Leadership expression')).toBeInTheDocument();
      expect(screen.getByText('Candidate')).toBeInTheDocument();
    });

    it('renders clean fallback when expression data is unavailable', () => {
      const expression: CareerExpressionViewModel = {
        available: false,
        status: 'ABSENT',
        secondaryTraits: [],
        candidates: []
      };

      render(<CareerExpressionSection expression={expression} />);
      expect(
        screen.getByText('Vocational expression nuances unavailable for this profile.')
      ).toBeInTheDocument();
    });

    it('shows the explicit localized fallback for English-only narrative in Hindi', async () => {
      await i18n.changeLanguage('hi');
      try {
        render(<CareerExpressionSection expression={{
          available: true,
          status: 'AVAILABLE',
          primaryStyle: 'Strategic Leadership',
          leadershipPotential: 'High potential for team leadership.',
          secondaryTraits: ['Analytical Reasoning', 'Organizational Governance'],
          candidates: []
        }} />);

        // English-only producer prose must not render as Hindi prose; the
        // localized not-available fallback replaces it instead.
        expect(screen.queryByText('Strategic Leadership')).not.toBeInTheDocument();
        expect(screen.getAllByText('हिंदी में व्याख्या उपलब्ध नहीं है').length).toBeGreaterThan(0);
      } finally {
        await i18n.changeLanguage('en');
      }
    });
  });

  describe('CareerD10Section', () => {
    it.each([
      ['CONFIRMS', 'Confirms'],
      ['PARTIALLY_CONFIRMS', 'Partially Confirms'],
      ['MODIFIES', 'Modifies'],
      ['CONFLICTS', 'Conflicts']
    ])('renders %s relationship badge correctly', (relationship, expectedBadge) => {
      const d10: CareerD10ViewModel = {
        relationship,
        statement: `Dasamsa ${expectedBadge.toLowerCase()} vocational elevation.`
      };

      render(<CareerD10Section d10={d10} />);

      expect(screen.getByText('Dasamsa (D10) Divisional Alignment')).toBeInTheDocument();
      expect(screen.getByText(expectedBadge)).toBeInTheDocument();
      expect(screen.getByText(`Dasamsa ${expectedBadge.toLowerCase()} vocational elevation.`)).toBeInTheDocument();
    });

    it('renders unavailable state for UNAVAILABLE D10 relationship', () => {
      const d10: CareerD10ViewModel = {
        relationship: 'UNAVAILABLE',
        statement: 'D10 harmonic data unavailable'
      };

      render(<CareerD10Section d10={d10} />);

      expect(screen.getByText('Unavailable')).toBeInTheDocument();
      expect(screen.getByText('D10 harmonic data unavailable')).toBeInTheDocument();
    });
  });

  describe('CareerDashaSection', () => {
    it('uses an explicit display timezone and retains UTC as the fallback', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [{
          level: 'MD', planet: 'Jupiter', role: 'PRIMARY', direction: 'SUPPORT',
          effect: 'ACTIVATES', evidenceIds: [], evidence: [],
          start: '2026-12-29T10:15:00Z', end: '2027-12-29T10:15:00Z'
        }]
      };
      const { rerender } = render(<CareerDashaSection dasha={dasha} />);
      expect(screen.getByText(/UTC/)).toBeInTheDocument();
      rerender(<CareerDashaSection dasha={dasha} displayTimeZone="Asia/Kolkata" />);
      expect(screen.getByText(/Asia\/Kolkata/)).toBeInTheDocument();
    });

    it('CW-01D review: legacy source warning does not render as an adverse Dasha finding', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [{
          level: 'MD', planet: 'Jupiter', role: 'PRIMARY', direction: 'SUPPORT',
          effect: 'ACTIVATES', evidenceIds: [], evidence: [],
          statement: 'The existing indication is activated.'
        }]
      };
      const { container, rerender } = render(<CareerDashaSection dasha={dasha} />);
      const canonicalMarkup = container.innerHTML;
      rerender(<CareerDashaSection dasha={{
        ...dasha, periods: dasha.periods.map(period => ({
          ...period, diagnostics: ['C9_TEMPORAL_LEGACY_FALLBACK']
        }))
      }} />);
      expect(container.innerHTML).toBe(canonicalMarkup);
      expect(screen.getByText('The existing indication is activated.')).toBeInTheDocument();
      expect(screen.queryByText('C9_TEMPORAL_LEGACY_FALLBACK')).not.toBeInTheDocument();
    });

    it('renders separate MD, AD, PD period cards with planets and roles', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        currentActivation: 'High-leverage vocational period actively engaged.',
        periods: [
          {
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: ['ev_md'],
            evidence: [],
            statement: 'Jupiter Mahadasha establishes primary career elevation.'
          },
          {
            level: 'AD',
            planet: 'Saturn',
            role: 'MODIFIER',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: ['ev_ad'],
            evidence: [],
            statement: 'Saturn Antardasha demands procedural discipline.'
          },
          {
            level: 'PD',
            planet: 'Mercury',
            role: 'REFINEMENT',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: ['ev_pd'],
            evidence: [],
            statement: 'Mercury Pratyantardasha enhances negotiations.'
          }
        ]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getByText('Career Timing & Vimshottari Dasha Hierarchy')).toBeInTheDocument();
      expect(screen.getByText('Active Window')).toBeInTheDocument();
      expect(screen.getByText('High-leverage vocational period actively engaged.')).toBeInTheDocument();

      expect(screen.getByText('Mahadasha (MD)')).toBeInTheDocument();
      expect(screen.getByText('Jupiter')).toBeInTheDocument();
      expect(screen.getByText('Main factor')).toBeInTheDocument();

      expect(screen.getByText('Antardasha (AD)')).toBeInTheDocument();
      expect(screen.getByText('Saturn')).toBeInTheDocument();
      expect(screen.getByText('Modifying factor')).toBeInTheDocument();

      expect(screen.getByText('Pratyantardasha (PD)')).toBeInTheDocument();
      expect(screen.getByText('Mercury')).toBeInTheDocument();
      expect(screen.getByText('Refining factor')).toBeInTheDocument();
    });

    it('shows a partial-assessment badge for every partially assessed period', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [
          {
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: [],
            evidence: [],
            conditionAssessment: 'PARTIAL',
            afflictionAssessed: false,
            diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE']
          },
          {
            level: 'AD',
            planet: 'Mercury',
            role: 'MODIFIER',
            direction: 'NEUTRAL',
            effect: 'DOES_NOT_ACTIVATE',
            evidenceIds: [],
            evidence: [],
            conditionAssessment: 'PARTIAL',
            afflictionAssessed: false
          }
        ]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getAllByText('Partially assessed')).toHaveLength(2);
      expect(screen.getByText(
        'Expression analysis was unavailable; this period is not treated as an assessed neutral.'
      )).toBeInTheDocument();
    });

    it('renders the canonical C9 challenge verdict without a conflicting legacy verdict', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'CHALLENGE',
          effect: 'CHALLENGES',
          evidenceIds: ['c9-jupiter-md'],
          evidence: [{
            id: 'c9-jupiter-evidence',
            title: 'Jupiter career relationship',
            explanation: 'Jupiter supplies challenging career evidence'
          }],
          statement: 'C9: Jupiter challenges career.'
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.queryByText(ENGLISH_USER_FACING_COPY.labels.CHALLENGES)).not.toBeInTheDocument();
      expect(screen.getByText('C9: Jupiter challenges career.')).toBeInTheDocument();
      fireEvent.click(screen.getByText(/Canonical C9 evidence/));
      expect(screen.getByText('Jupiter supplies challenging career evidence')).toBeInTheDocument();
      expect(screen.queryByText('STRONGLY_SUPPORTS')).not.toBeInTheDocument();
    });

    it('shows the canonical unresolved hierarchy reason without replacing the period results', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        hierarchyAssessment: {
          overallEffect: null,
          overallDirection: 'UNAVAILABLE',
          resolutionStatus: 'NOT_ASSESSED',
          statement: 'Career Dasha hierarchy is NOT_ASSESSED; MD, AD, PD, and relationship evidence are preserved.',
          rationale: 'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved.',
          diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
        },
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          evidenceIds: [],
          evidence: [],
          statement: 'Jupiter activates a linked natal career indication.'
        }, {
          level: 'AD',
          planet: 'Mercury',
          role: 'MODIFIER',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          evidenceIds: [],
          evidence: []
        }, {
          level: 'PD',
          planet: 'Venus',
          role: 'REFINEMENT',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          evidenceIds: [],
          evidence: []
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getByText('Combined hierarchy: Not assessed')).toBeInTheDocument();
      expect(screen.getByText(
        'No approved rule covers this MD/AD/PD combination; each period assessment is retained.'
      )).toBeInTheDocument();
      expect(screen.getByText('Jupiter activates a linked natal career indication.')).toBeInTheDocument();
      expect(screen.getByText('Mercury')).toBeInTheDocument();
      expect(screen.getByText('Venus')).toBeInTheDocument();
      expect(screen.queryByText(/ADVERSE|CHALLENGE/i)).not.toBeInTheDocument();
    });

    it.each([
      {
        name: 'Available + 3 + Resolved',
        status: 'AVAILABLE',
        periodCount: 3,
        resolutionStatus: 'RESOLVED',
        overallEffect: 'ACTIVATES',
        overallDirection: 'SUPPORT'
      },
      {
        name: 'Available + 3 + Not assessed',
        status: 'AVAILABLE',
        periodCount: 3,
        resolutionStatus: 'NOT_ASSESSED',
        overallEffect: null,
        overallDirection: 'UNAVAILABLE'
      },
      {
        name: 'Available + 0 + Insufficient data',
        status: 'AVAILABLE',
        periodCount: 0,
        resolutionStatus: 'INSUFFICIENT_DATA',
        overallEffect: null,
        overallDirection: 'UNAVAILABLE'
      },
      {
        name: 'Unavailable + 0 + Unavailable',
        status: 'UNAVAILABLE',
        periodCount: 0,
        resolutionStatus: 'UNAVAILABLE',
        overallEffect: null,
        overallDirection: 'UNAVAILABLE'
      },
      {
        name: 'Partial + 1 + Insufficient data',
        status: 'PARTIAL',
        periodCount: 1,
        resolutionStatus: 'INSUFFICIENT_DATA',
        overallEffect: null,
        overallDirection: 'UNAVAILABLE'
      }
    ] as const)('renders hierarchy independently for $name', ({
      status,
      periodCount,
      resolutionStatus,
      overallEffect,
      overallDirection
    }) => {
      const periods = ([
        {
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          evidenceIds: [],
          evidence: []
        },
        {
          level: 'AD',
          planet: 'Mercury',
          role: 'MODIFIER',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          evidenceIds: [],
          evidence: []
        },
        {
          level: 'PD',
          planet: 'Venus',
          role: 'REFINEMENT',
          direction: 'NEUTRAL',
          effect: 'DOES_NOT_ACTIVATE',
          evidenceIds: [],
          evidence: []
        }
      ] satisfies CareerDashaViewModel['periods']).slice(0, periodCount);
      const dasha: CareerDashaViewModel = {
        status,
        periods,
        hierarchyAssessment: {
          overallEffect,
          overallDirection,
          resolutionStatus,
          statement: 'Hierarchy assessment statement.',
          rationale: 'ui.dasha.hierarchyReasons.DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED',
          diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
        }
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getByText(/Combined hierarchy:/)).toBeInTheDocument();
      expect(screen.getByText(/No approved rule/i)).toBeInTheDocument();
      if (periodCount === 0) {
        expect(screen.getByText(
          'Vimshottari dasha timing calculations are currently unavailable for this career analysis.'
        )).toBeInTheDocument();
      } else {
        // Supplied periods render regardless of the availability status; the
        // status only qualifies the badge, never hides retained period data.
        expect(screen.getByText('Jupiter')).toBeInTheDocument();
      }
    });

    it('shows only the unavailable state when hierarchy assessment is absent', () => {
      render(<CareerDashaSection dasha={{ status: 'UNAVAILABLE', periods: [] }} />);

      expect(screen.queryByText(/Combined hierarchy:/)).not.toBeInTheDocument();
      expect(screen.getByText(
        'Vimshottari dasha timing calculations are currently unavailable for this career analysis.'
      )).toBeInTheDocument();
    });

    it('renders supplied periods with a PARTIAL availability qualification', () => {
      const dasha: CareerDashaViewModel = {
        status: 'PARTIAL',
        currentActivation: 'ACTIVE',
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          evidenceIds: [],
          evidence: [],
          statement: 'Jupiter period retained under partial assessment.'
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getByText('Jupiter')).toBeInTheDocument();
      expect(screen.getByText('Jupiter period retained under partial assessment.')).toBeInTheDocument();
      expect(screen.getByText('Active')).toBeInTheDocument();
      expect(screen.getByLabelText('Availability: Partial')).toBeInTheDocument();
      expect(screen.queryByText('Active Window')).not.toBeInTheDocument();
      expect(screen.queryByText(
        'Vimshottari dasha timing calculations are currently unavailable for this career analysis.'
      )).not.toBeInTheDocument();
    });

    it('renders supplied periods even when dasha status is UNAVAILABLE', () => {
      const dasha: CareerDashaViewModel = {
        status: 'UNAVAILABLE',
        periods: [{
          level: 'AD',
          planet: 'Saturn',
          role: 'MODIFIER',
          direction: 'CHALLENGE',
          effect: 'CHALLENGES',
          evidenceIds: [],
          evidence: [],
          statement: 'Saturn period retained as source context.'
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.getByText('Saturn')).toBeInTheDocument();
      expect(screen.getByText('Saturn period retained as source context.')).toBeInTheDocument();
      expect(screen.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
      expect(screen.queryByText('Active Window')).not.toBeInTheDocument();
      expect(screen.queryByText(
        'Vimshottari dasha timing calculations are currently unavailable for this career analysis.'
      )).not.toBeInTheDocument();
    });

    it('suppresses unrecognized currentActivation prose instead of rendering a raw token', () => {
      const dasha: CareerDashaViewModel = {
        status: 'PARTIAL',
        currentActivation: 'SOME_FUTURE_TOKEN',
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          evidenceIds: [],
          evidence: []
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.queryByText('SOME_FUTURE_TOKEN')).not.toBeInTheDocument();
      expect(screen.getByText('Jupiter')).toBeInTheDocument();
    });

    it('gates reasonText through the narrative policy independently of period.statement', async () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          effect: 'ACTIVATES',
          evidenceIds: [],
          evidence: [],
          reasonText: 'Jupiter rulership supports the tenth house indication.'
        }]
      };

      const { unmount } = render(<CareerDashaSection dasha={dasha} />);
      expect(screen.getByText('Jupiter rulership supports the tenth house indication.')).toBeInTheDocument();
      unmount();

      await i18n.changeLanguage('hi');
      try {
        render(<CareerDashaSection dasha={dasha} />);
        expect(screen.getByText('हिंदी में व्याख्या उपलब्ध नहीं है')).toBeInTheDocument();
        expect(screen.getByText('मूल पाठ (अंग्रेज़ी)')).toBeInTheDocument();
        const original = screen.getByText('Jupiter rulership supports the tenth house indication.');
        expect(original.closest('details')).not.toBeNull();
      } finally {
        await i18n.changeLanguage('en');
      }
    });

    it('agrees with the i18n singleton language after changeLanguage', async () => {
      await i18n.changeLanguage('hi');
      try {
        // Formatters read the i18n singleton while components pass
        // i18n.language explicitly; both must resolve to the same locale.
        expect(i18n.language).toBe('hi');
        render(<CareerDashaSection dasha={{
          status: 'AVAILABLE',
          currentActivation: 'ACTIVE',
          periods: [{
            level: 'MD', planet: 'Jupiter', role: 'PRIMARY', direction: 'SUPPORT',
            effect: 'ACTIVATES', evidenceIds: [], evidence: []
          }]
        }} />);
        expect(screen.getByText('सक्रिय')).toBeInTheDocument();
      } finally {
        await i18n.changeLanguage('en');
      }
    });

    it('renders the localized evidence tally line and omits zero-count buckets', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [
          {
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'SUPPORT',
            effect: 'ACTIVATES',
            evidenceIds: [],
            evidence: [],
            evidenceTally: { supportingCount: 2, challengingCount: 3, neutralCount: 0 }
          },
          {
            level: 'AD',
            planet: 'Saturn',
            role: 'MODIFIER',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: [],
            evidence: [],
            statement: 'No tally period.'
          }
        ]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(
        screen.getByText('2 supporting · 3 challenging evidence factors')
      ).toBeInTheDocument();
      expect(screen.queryByText(/neutral/)).not.toBeInTheDocument();
      // The period without a tally renders no tally line.
      expect(screen.getAllByText(/evidence factors/)).toHaveLength(1);
    });

    it('does not render a tally when every evidence direction is non-directional', () => {
      const dasha: CareerDashaViewModel = {
        status: 'AVAILABLE',
        periods: [{
          level: 'MD',
          planet: 'Jupiter',
          role: 'PRIMARY',
          direction: 'NEUTRAL',
          effect: 'INSUFFICIENT_DATA',
          evidenceIds: [],
          evidence: [],
          evidenceTally: { supportingCount: 0, challengingCount: 0, neutralCount: 0 }
        }]
      };

      render(<CareerDashaSection dasha={dasha} />);

      expect(screen.queryByText(/evidence factors/)).not.toBeInTheDocument();
    });


    it('uses the career namespace hierarchy keys for all Dasha levels in Hindi', async () => {
      await i18n.changeLanguage('hi');
      render(<CareerDashaSection dasha={{
        status: 'AVAILABLE',
        hierarchyAssessment: {
          overallEffect: null,
          overallDirection: 'UNAVAILABLE',
          resolutionStatus: 'NOT_ASSESSED',
          statement: 'Hierarchy assessment remains unresolved.',
          rationale: 'No approved hierarchy rule covers this combination.',
          diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
        },
        periods: ([
          ['MD', 'PRIMARY'],
          ['AD', 'MODIFIER'],
          ['PD', 'REFINEMENT']
        ] as const).map(([level, role]) => ({
          level, role, planet: 'Jupiter', direction: 'SUPPORT',
          effect: 'ACTIVATES', evidenceIds: [], evidence: [],
          ...(level === 'MD' ? {
            conditionAssessment: 'PARTIAL' as const,
            diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE' as const]
          } : {}),
          ...(level === 'PD' ? {
            evidenceTally: { supportingCount: 2, challengingCount: 0, neutralCount: 1 }
          } : {})
        }))
      }} />);
      expect(screen.getByText('महादशा (MD)')).toBeInTheDocument();
      expect(screen.getByText('अंतर्दशा (AD)')).toBeInTheDocument();
      expect(screen.getByText('प्रत्यंतरदशा (PD)')).toBeInTheDocument();
      expect(screen.getByText('आंशिक रूप से आकलित')).toBeInTheDocument();
      expect(screen.getByText('अभिव्यक्ति विश्लेषण उपलब्ध नहीं था; इस अवधि को आकलित तटस्थ नहीं माना गया है।')).toBeInTheDocument();
      expect(screen.getByText('2 समर्थक · 1 तटस्थ साक्ष्य कारक')).toBeInTheDocument();
      expect(screen.getByText('संयुक्त दशा क्रम: आकलित नहीं')).toBeInTheDocument();
      expect(screen.getByText(
        'MD/AD/PD के इस संयोजन के लिए स्वीकृत नियम नहीं है; प्रत्येक अवधि का आकलन सुरक्षित है।'
      )).toBeInTheDocument();
      expect(screen.queryByText('No approved hierarchy rule covers this combination.')).not.toBeInTheDocument();
      expect(screen.queryByText('ui.dasha.mahadasha')).not.toBeInTheDocument();
    });

    it.each([
      ['UNAVAILABLE', 'Unavailable'],
      ['CONDITIONAL', 'Conditional'],
      ['PARTIAL', 'Partial']
    ] as const)('renders the %s availability label', (status, label) => {
      render(<CareerDashaSection dasha={{ status, periods: [] }} />);
      expect(screen.getByLabelText(`Availability: ${label}`)).toBeInTheDocument();
    });

    it('uses a safe not-assessed fallback for an unknown activation effect', () => {
      render(<CareerDashaSection dasha={{
        status: 'AVAILABLE',
        periods: [{
          level: 'MD', planet: 'Jupiter', role: 'PRIMARY', direction: 'NEUTRAL',
          effect: 'FUTURE_EFFECT_VALUE', evidenceIds: [], evidence: []
        }]
      }} />);
      expect(screen.getByText('Not assessed')).toBeInTheDocument();
    });

    it.each([
      ['PRIMARY', 'bg-purple-950/60'],
      ['SUPPORTING', 'bg-emerald-950/60'],
      ['CHALLENGING', 'bg-rose-950/60'],
      ['MODIFIER', 'bg-amber-950/60'],
      ['REFINEMENT', 'bg-cyan-950/60'],
      ['CONFLICTING', 'bg-orange-950/60'],
      ['NEUTRAL', 'bg-slate-800/60']
    ] as const)('preserves the %s role badge visual identity', (role, expectedClass) => {
      const roleLabel = ENGLISH_USER_FACING_COPY.evidenceRoleLabels[role];
      render(<CareerDashaSection dasha={{
        status: 'AVAILABLE',
        periods: [{
          level: 'MD', planet: 'Jupiter', role, direction: 'NEUTRAL',
          effect: 'UNKNOWN', evidenceIds: [], evidence: []
        }]
      }} />);
      expect(screen.getByText(roleLabel).closest('span')).toHaveClass(expectedClass);
    });

    it('renders clean unavailable state when dasha timing is unavailable', () => {
      const dasha: CareerDashaViewModel = {
        status: 'UNAVAILABLE',
        periods: []
      };

      render(<CareerDashaSection dasha={dasha} />);
      expect(screen.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
      expect(
        screen.getByText('Vimshottari dasha timing calculations are currently unavailable for this career analysis.')
      ).toBeInTheDocument();
    });
  });

  describe('CareerTransitSection', () => {
    it('renders transit effect and statement when available', () => {
      const transit: CareerTransitViewModel = {
        status: 'AVAILABLE',
        effect: 'TRIGGER',
        statement: 'Saturn transits natal 3rd house triggering initiative.'
      };

      render(<CareerTransitSection transit={transit} />);

      expect(screen.getByText('Planetary Transits (Gochara)')).toBeInTheDocument();
      expect(screen.getByLabelText('Availability: Available')).toBeInTheDocument();
      expect(screen.getByLabelText('Effect: Trigger')).toBeInTheDocument();
      expect(
        screen.getByText('Saturn transits natal 3rd house triggering initiative.')
      ).toBeInTheDocument();
    });


    it.each([
      ['UNAVAILABLE', 'Unavailable'],
      ['CONDITIONAL', 'Conditional'],
      ['PARTIAL', 'Partial']
    ] as const)('renders transit %s status without raw enum text', (status, label) => {
      render(<CareerTransitSection transit={{
        status, effect: 'UNAVAILABLE', statement: 'Transit assessment incomplete'
      }} />);
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.queryByText(status)).not.toBeInTheDocument();
    });

    it('renders availability and effect as independent badges for CONDITIONAL status', () => {
      render(<CareerTransitSection transit={{
        status: 'CONDITIONAL', effect: 'MODIFIER', statement: 'Transit context retained.'
      }} />);
      expect(screen.getByLabelText('Availability: Conditional')).toBeInTheDocument();
      expect(screen.getByLabelText('Effect: Modifier')).toBeInTheDocument();
      expect(screen.getByText('Transit context retained.')).toBeInTheDocument();
    });

    it('renders an unavailable statement inside a qualified provided-context container', () => {
      render(<CareerTransitSection transit={{
        status: 'UNAVAILABLE', effect: 'UNKNOWN', statement: 'Retained transit note.'
      }} />);
      const providedContext = screen.getByRole('group', { name: 'Provided context' });
      expect(within(providedContext).getByText('Retained transit note.')).toBeInTheDocument();
      // UNAVAILABLE suppresses the effect badge entirely.
      expect(screen.queryByLabelText(/Effect:/)).not.toBeInTheDocument();
      expect(screen.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
    });

    it('uses a safe unavailable fallback for an unknown transit effect', () => {
      render(<CareerTransitSection transit={{
        status: 'AVAILABLE', effect: 'FUTURE_TRANSIT_EFFECT'
      }} />);
      expect(screen.getByLabelText('Effect: Unavailable')).toBeInTheDocument();
      expect(screen.queryByText('FUTURE_TRANSIT_EFFECT')).not.toBeInTheDocument();
    });

    it('renders unavailable state when transit status is UNAVAILABLE', () => {
      const transit: CareerTransitViewModel = {
        status: 'UNAVAILABLE',
        effect: 'UNAVAILABLE'
      };

      render(<CareerTransitSection transit={transit} />);

      expect(screen.getByText(
        'This dimension was not assessed from the available structured information.'
      )).toBeInTheDocument();
      expect(screen.getByLabelText('Availability: Unavailable')).toBeInTheDocument();
    });
  });

  describe('CareerQualificationsSection', () => {
    it('renders qualification cards with type, severity, and description', () => {
      const qualifications: CareerQualificationViewModel[] = [
        {
          type: 'COMBUSTION',
          severity: 'LOW',
          description: 'Mercury combust by 8 degrees.'
        },
        {
          type: 'DEBILITATION',
          severity: 'HIGH',
          description: 'Venus debilitated in Virgo.'
        }
      ];

      render(<CareerQualificationsSection qualifications={qualifications} />);

      expect(screen.getByText('Qualifications & Modifiers')).toBeInTheDocument();
      expect(screen.getByText('2 Conditions')).toBeInTheDocument();
      expect(screen.getByText('COMBUSTION')).toBeInTheDocument();
      expect(screen.getByText('Low Impact')).toBeInTheDocument();
      expect(screen.getByText('DEBILITATION')).toBeInTheDocument();
      expect(screen.getByText('High Severity')).toBeInTheDocument();
    });

    it('renders empty state when qualifications array is empty', () => {
      render(<CareerQualificationsSection qualifications={[]} />);
      expect(
        screen.getByText('No linked qualification records are available. This does not establish that natal conditions are absent.')
      ).toBeInTheDocument();
    });
  });

  describe('CareerEvidenceSection', () => {
    it('renders an honest not-assessed message when no evidence is available', () => {
      render(<CareerEvidenceSection evidence={[]} />);
      expect(screen.getByText(ENGLISH_USER_FACING_COPY.notAssessedExplanation)).toBeInTheDocument();
      expect(screen.queryByText('No evidence found')).not.toBeInTheDocument();
    });

    it('renders evidence rules, roles, directions, source, provenance, and invokes onOpenReasoning', () => {
      const onOpenReasoning = vi.fn();
      const evidence: CareerEvidenceViewModel[] = [
        {
          id: 'ev_1',
          title: '10th Lord Exaltation',
          roleLabel: 'Primary factor',
          directionLabel: 'Supportive',
          explanation: 'Mars exalted in 1st house.',
          sourceLabel: 'Chart analysis',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          ruleId: 'RULE_RUCHAKA',
          derivedFromIds: ['ev_mars_exalted'],
          technical: {
            id: 'ev_1',
            ruleId: 'RULE_RUCHAKA',
            source: 'CAREER_ENGINE',
            direction: 'SUPPORT',
            role: 'PRIMARY',
            statement: 'Mars exalted in 1st house.',
            derivedFromIds: ['ev_mars_exalted']
          }
        }
      ];

      render(
        <CareerEvidenceSection evidence={evidence} onOpenReasoning={onOpenReasoning} />
      );

      expect(screen.getByText('Evidential Reasoning Provenance')).toBeInTheDocument();
      expect(screen.getByText('10th Lord Exaltation')).toBeInTheDocument();
      // Role/direction badges also render in the technical explorer; scope to the narrative card.
      const narrativeCard = screen.getByText('10th Lord Exaltation').closest('article') as HTMLElement;
      expect(narrativeCard).not.toBeNull();
      expect(within(narrativeCard).getByText('Main factor')).toBeInTheDocument();
      expect(within(narrativeCard).getByText('Supportive')).toBeInTheDocument();
      expect(within(narrativeCard).getByText('Chart analysis')).toBeInTheDocument();

      const technicalSummary = screen.getByText('Technical evidence details');
      const technicalDetails = technicalSummary.closest('details');
      if (!technicalDetails) {
        throw new Error('Technical evidence disclosure is not rendered as a details section');
      }
      expect(technicalDetails).not.toHaveAttribute('open');
      fireEvent.click(technicalSummary);
      expect(technicalDetails).toHaveAttribute('open');
      expect(within(technicalDetails).getByText('CAREER_ENGINE')).toBeInTheDocument();
      expect(within(technicalDetails).getByText('RULE_RUCHAKA')).toBeInTheDocument();
      expect(within(technicalDetails).getByText('ev_mars_exalted')).toBeInTheDocument();

      const btn = screen.getByRole('button', { name: /explore reasoning graph/i });
      fireEvent.click(btn);
      expect(onOpenReasoning).toHaveBeenCalledTimes(1);
    });

    it('retains the generic source fallback when resolved presentation data is empty', () => {
      render(<CareerEvidenceSection evidence={[{
        id: 'ev_missing-source-label',
        title: 'Evidence with an unresolved source label',
        roleLabel: 'Main factor',
        directionLabel: 'Supportive',
        explanation: 'A resolved explanation.',
        sourceLabel: '',
        role: 'PRIMARY',
        direction: 'SUPPORT',
        derivedFromIds: [],
        technical: {
          id: 'ev_missing-source-label',
          source: 'CAREER_ENGINE',
          role: 'PRIMARY',
          direction: 'SUPPORT',
          statement: 'A resolved explanation.'
        }
      }]} />);

      expect(screen.getByText(ENGLISH_USER_FACING_COPY.unknownEvidenceSourceLabel)).toBeInTheDocument();
    });

    it('renders translated enum labels in Hindi instead of raw enum values', async () => {
      await i18n.changeLanguage('hi');
      const evidence: CareerEvidenceViewModel[] = [{
        id: 'ev_1',
        title: '10th Lord Exaltation',
        roleLabel: 'Primary factor',
        directionLabel: 'Supportive',
        explanation: 'Mars exalted in 1st house.',
        sourceLabel: 'Chart analysis',
        role: 'PRIMARY',
        direction: 'SUPPORT',
        derivedFromIds: [],
        technical: {
          id: 'ev_1',
          source: 'CAREER_ENGINE',
          direction: 'SUPPORT',
          role: 'PRIMARY',
          statement: 'Mars exalted in 1st house.'
        }
      }];

      render(<CareerEvidenceSection evidence={evidence} />);

      expect(screen.getAllByText('मुख्य कारक').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('सहायक').length).toBeGreaterThanOrEqual(1);
      expect(screen.queryByText('PRIMARY', { selector: 'span' })).not.toBeInTheDocument();
      expect(screen.queryByText('SUPPORT', { selector: 'span' })).not.toBeInTheDocument();
    });

    const makeEvidence = (id: string): CareerEvidenceViewModel => ({
      id,
      title: `Evidence ${id}`,
      roleLabel: 'Main factor',
      directionLabel: 'Supportive',
      explanation: `Explanation for ${id}.`,
      sourceLabel: 'Chart analysis',
      role: 'PRIMARY',
      direction: 'SUPPORT',
      ruleId: 'RULE_A',
      derivedFromIds: [],
      technical: {
        id,
        ruleId: 'RULE_A',
        source: 'CAREER_ENGINE',
        direction: 'SUPPORT',
        role: 'PRIMARY',
        statement: `Explanation for ${id}.`
      }
    });

    const makeDiagnostic = (
      evidenceId: string,
      conflictingFields: CareerEvidenceDiagnostic['conflictingFields']
    ): CareerEvidenceDiagnostic => ({
      code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT',
      evidenceId,
      conflictingFields
    });

    it('resolves each diagnostic to its own evidence record and marks it conflicted', () => {
      const evidence = [makeEvidence('ev_conflict_a'), makeEvidence('ev_conflict_b'), makeEvidence('ev_clean')];
      const diagnostics = [
        makeDiagnostic('ev_conflict_a', ['ruleId']),
        makeDiagnostic('ev_conflict_b', ['direction', 'role'])
      ];

      const { container } = render(
        <CareerEvidenceSection evidence={evidence} evidenceDiagnostics={diagnostics} />
      );

      // Narrative cards and explorer cards both mark conflicts; count narrative cards only.
      const conflictedArticles = container.querySelectorAll('article[data-evidence-conflict="true"]:not([data-evidence-explorer-item])');
      expect(conflictedArticles).toHaveLength(2);

      // Each record shows its own diagnostic code and exact conflicting fields.
      const articleA = screen.getByText('Evidence ev_conflict_a').closest('article');
      const articleB = screen.getByText('Evidence ev_conflict_b').closest('article');
      const articleClean = screen.getByText('Evidence ev_clean').closest('article');
      expect(articleA).not.toBeNull();
      expect(articleB).not.toBeNull();
      expect(articleClean).not.toBeNull();
      expect(within(articleA as HTMLElement).getAllByText('Producer identity conflict').length).toBeGreaterThan(0);
      expect(within(articleB as HTMLElement).getAllByText('Producer identity conflict').length).toBeGreaterThan(0);
      expect(within(articleA as HTMLElement).getByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).toBeInTheDocument();
      expect(within(articleA as HTMLElement).getByText('ruleId')).toBeInTheDocument();
      expect(within(articleB as HTMLElement).getByText('direction, role')).toBeInTheDocument();
      expect(within(articleClean as HTMLElement).queryByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).not.toBeInTheDocument();
      expect(within(articleClean as HTMLElement).queryByText('Producer identity conflict')).not.toBeInTheDocument();

      // Technical metadata disclosure is preserved on conflicted records.
      expect(within(articleA as HTMLElement).getByText('Technical evidence details')).toBeInTheDocument();
    });

    it('renders a diagnostic standalone when its evidenceId matches no rendered record', () => {
      const evidence = [makeEvidence('ev_clean')];
      const diagnostics = [makeDiagnostic('ev_missing', ['ruleId', 'direction'])];

      render(<CareerEvidenceSection evidence={evidence} evidenceDiagnostics={diagnostics} />);

      expect(screen.getByText('Unmatched evidence diagnostic')).toBeInTheDocument();
      expect(screen.getByText(/reference evidence records that are not rendered/)).toBeInTheDocument();
      expect(screen.getByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).toBeInTheDocument();
      expect(screen.getByText('ruleId, direction')).toBeInTheDocument();
      expect(screen.getByText('ev_missing')).toBeInTheDocument();
      // The rendered record itself stays unmarked.
      expect(screen.getByText('Evidence ev_clean')?.closest('article')).not.toBeNull();
      expect(document.querySelectorAll('[data-evidence-conflict="true"]')).toHaveLength(0);
    });

    it('renders clean evidence with no diagnostics without any conflict affordance', () => {
      const evidence = [makeEvidence('ev_clean_a'), makeEvidence('ev_clean_b')];

      const { container } = render(
        <CareerEvidenceSection evidence={evidence} evidenceDiagnostics={[]} />
      );

      expect(container.querySelectorAll('[data-evidence-conflict]')).toHaveLength(0);
      expect(screen.queryByText('Producer identity conflict')).not.toBeInTheDocument();
      expect(screen.queryByText('CAREER_EVIDENCE_IDENTITY_CONFLICT')).not.toBeInTheDocument();
      expect(screen.getByText('Evidence ev_clean_a')).toBeInTheDocument();
      expect(screen.getByText('Evidence ev_clean_b')).toBeInTheDocument();
    });
  });

  describe('CareerConclusionSection', () => {
    it('renders synthesis conclusion, confidence, evidence counts, and reasoning navigation', () => {
      const onOpenReasoning = vi.fn();
      const conclusion: CareerConclusionViewModel = {
        headline: 'Unified Career Synthesis',
        statement: 'Broad alignment across 10th house, Dasamsa, and active timing windows.',
        confidence: 'HIGH',
        confidenceSource: 'C11_SYNTHESIS',
        headlineSource: 'C11_SYNTHESIS',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 2,
        supportingEvidenceCount: 3,
        challengingEvidenceCount: 1
      };

      render(
        <CareerConclusionSection
          conclusion={conclusion}
          onOpenReasoning={onOpenReasoning}
        />
      );

      expect(screen.getByText('Integrated Vocational Synthesis')).toBeInTheDocument();
      expect(screen.getByText('Unified Career Synthesis')).toBeInTheDocument();
      expect(
        screen.getByText('Broad alignment across 10th house, Dasamsa, and active timing windows.')
      ).toBeInTheDocument();
      expect(screen.getByText('2 Primary Drivers')).toBeInTheDocument();
      expect(screen.getByText('3 Supporting Factors')).toBeInTheDocument();
      expect(screen.getByText('1 Challenging Factors')).toBeInTheDocument();

      const btn = screen.getByRole('button', { name: /trace full evidential reasoning/i });
      fireEvent.click(btn);
      expect(onOpenReasoning).toHaveBeenCalledTimes(1);
    });

    it('renders honest fallback title and subtitle when integratedSynthesisAvailable is false', () => {
      const conclusion: CareerConclusionViewModel = {
        headline: 'Natal Trajectory',
        statement: 'Strong 10th house promise without multi-engine synthesis.',
        confidence: 'MEDIUM',
        confidenceSource: 'NATAL_PROMISE',
        headlineSource: 'NATAL_PROMISE',
        integratedSynthesisAvailable: false,
        primaryEvidenceCount: 1,
        supportingEvidenceCount: 2,
        challengingEvidenceCount: 0
      };

      render(<CareerConclusionSection conclusion={conclusion} />);

      expect(screen.getByText('Career Conclusion')).toBeInTheDocument();
      expect(
        screen.getByText('Natal promise and available activation evidence indicate…')
      ).toBeInTheDocument();
      expect(screen.queryByText('Integrated Vocational Synthesis')).not.toBeInTheDocument();
      expect(screen.getByText('1 Primary Drivers')).toBeInTheDocument();
      expect(screen.getByText('2 Supporting Factors')).toBeInTheDocument();
      expect(screen.getByText('0 Challenging Factors')).toBeInTheDocument();
    });

    it('does not render a natal-promise headline as the integrated verdict', () => {
      const conclusion: CareerConclusionViewModel = {
        headline: 'Natal Trajectory',
        statement: 'Integrated synthesis statement.',
        confidence: 'HIGH',
        confidenceSource: 'C11_SYNTHESIS',
        headlineSource: 'NATAL_PROMISE',
        integratedSynthesisAvailable: true,
        primaryEvidenceCount: 1,
        supportingEvidenceCount: 1,
        challengingEvidenceCount: 0
      };

      const { container } = render(<CareerConclusionSection conclusion={conclusion} />);

      expect(screen.getByText('Integrated Vocational Synthesis')).toBeInTheDocument();
      expect(container.querySelector('[data-verdict-level-headline]')).toBeNull();
      expect(screen.getByText(/Natal indication/)).toBeInTheDocument();
      expect(screen.getByText('Natal Trajectory')).toBeInTheDocument();
    });
  });
});
