import { describe, expect, it } from 'vitest';
import {
  selectCareerExperienceViewModel,
  type CareerExperienceProjectionSource
} from '../careerExperienceViewModel';
import type {
  ProductCareerAxisStatus,
  ProductCareerEventTimeline,
  ProductCareerEventTimelineWindow,
  ProductCareerPathwayAnalysis
} from '../productAnalysisTypes';

const eventWindow: ProductCareerEventTimelineWindow = {
  windowId: 'window-1',
  sourceEventId: 'event-1',
  genericType: 'CAREER_OPPORTUNITY_WINDOW',
  status: 'GENERIC_CANDIDATE_WINDOW',
  specificEventInference: 'NOT_MADE',
  timing: { type: 'UNTIMED' },
  opportunityId: null,
  activationId: 'activation-1',
  qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
  conditions: [],
  counterEvidenceOccurrenceIds: [],
  evidence: {
    semanticIdentityIds: [],
    occurrenceIds: [],
    rootIdentityKeys: [],
    ruleIds: []
  },
  limitations: []
};

const availableSource: CareerExperienceProjectionSource = {
  profession: {
    status: 'COMPLETE',
    candidates: [],
    ranking: { status: 'AVAILABLE', diagnostics: [] }
  },
  pathwayPotential: { status: 'AVAILABLE' },
  eventTimeline: { status: 'GENERIC_WINDOWS_ONLY', genericWindows: [eventWindow] },
  eventTimelineDiagnostics: [],
  analyticalAxes: {
    promise: { status: 'AVAILABLE' },
    activation: { status: 'AVAILABLE' },
    risk: { status: 'AVAILABLE' },
    timing: { status: 'AVAILABLE' }
  },
  expression: { status: 'AVAILABLE', candidates: [{ qualificationStatus: 'QUALIFIED' }] },
  d10: { relationship: 'CONFIRMS' },
  dasha: { status: 'AVAILABLE' },
  hasEvidenceExperience: true
};

function navigationIndicator(
  source: CareerExperienceProjectionSource,
  id: string
): string | undefined {
  return selectCareerExperienceViewModel(source).journeySteps.find(step => step.id === id)?.navigationIndicator;
}

describe('career experience projection', () => {
  it('assigns every preserved section to exactly one layer', () => {
    const layerSections = selectCareerExperienceViewModel(availableSource).layers.flatMap(layer =>
      layer.sectionIds
    );

    expect(new Set(layerSections).size).toBe(layerSections.length);
    expect(layerSections).toHaveLength(14);
    expect(layerSections).toEqual(expect.arrayContaining([
      'career-overview',
      'career-promise',
      'career-conclusion',
      'career-integrated-interpretation',
      'career-expressions',
      'career-professions',
      'career-pathways',
      'career-d10',
      'career-activation',
      'career-events',
      'career-risks',
      'career-qualifications',
      'career-evidence',
      'career-predictive-report'
    ]));
  });

  it('projects navigation indicators for every D10 source relationship without changing the legacy predicate', () => {
    const expected = {
      CONFIRMS: 'AVAILABLE',
      PARTIALLY_CONFIRMS: 'PARTIAL',
      MODIFIES: 'AVAILABLE',
      CONFLICTS: 'AVAILABLE',
      UNAVAILABLE: 'UNAVAILABLE'
    } as const;

    for (const [relationship, indicator] of Object.entries(expected)) {
      const result = selectCareerExperienceViewModel({
        ...availableSource,
        d10: { relationship }
      });
      const step = result.journeySteps.find(candidate => candidate.id === 'career-d10');
      expect(step?.navigationIndicator).toBe(indicator);
      expect(step).not.toHaveProperty('status');
    }

    // Known lossy navigation-only indicator: CONFLICTS remains AVAILABLE pending a separate presentation decision.
    expect(navigationIndicator({ ...availableSource, d10: { relationship: 'CONFLICTS' } }, 'career-d10'))
      .toBe('AVAILABLE');
  });

  it('covers every B05 pathway status and the absent-source state', () => {
    const cases: readonly [ProductCareerPathwayAnalysis['status'] | undefined, string][] = [
      ['AVAILABLE', 'AVAILABLE'],
      ['PARTIAL', 'PARTIAL'],
      ['UNRESOLVED', 'PARTIAL'],
      ['UNAVAILABLE', 'UNAVAILABLE'],
      ['INSUFFICIENT_DATA', 'UNAVAILABLE'],
      [undefined, 'ABSENT']
    ];

    for (const [status, expected] of cases) {
      const source = {
        ...availableSource,
        pathwayPotential: status === undefined ? undefined : { status }
      };
      expect(navigationIndicator(source, 'career-pathways')).toBe(expected);
    }
  });

  it('covers every B06 timeline status and its no-window and qualification-blocked indicators', () => {
    const statuses: readonly [ProductCareerEventTimeline['status'], string][] = [
      ['GENERIC_WINDOWS_ONLY', 'AVAILABLE'],
      ['PARTIAL', 'PARTIAL'],
      ['UNAVAILABLE', 'UNAVAILABLE']
    ];

    for (const [status, expected] of statuses) {
      expect(navigationIndicator({
        ...availableSource,
        eventTimeline: { status, genericWindows: [eventWindow] }
      }, 'career-events')).toBe(expected);
    }

    expect(navigationIndicator({
      ...availableSource,
      eventTimeline: { status: 'PARTIAL', genericWindows: [] },
      eventTimelineDiagnostics: ['NO_P2_09B_SOURCE_WINDOWS_AVAILABLE']
    }, 'career-events')).toBe('EXECUTED_NO_CANDIDATES');
    expect(navigationIndicator({
      ...availableSource,
      eventTimeline: { status: 'PARTIAL', genericWindows: [] },
      eventTimelineDiagnostics: ['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED']
    }, 'career-events')).toBe('QUALIFICATION_BLOCKED');
    expect(navigationIndicator({
      ...availableSource,
      eventTimeline: undefined
    }, 'career-events')).toBe('ABSENT');
  });

  it('covers every assessed-axis status while excluding the by-design sustainability axis', () => {
    const expected: Record<ProductCareerAxisStatus, string> = {
      AVAILABLE: 'AVAILABLE',
      PARTIAL: 'PARTIAL',
      UNAVAILABLE: 'UNAVAILABLE',
      INSUFFICIENT: 'UNAVAILABLE',
      BLOCKED: 'QUALIFICATION_BLOCKED',
      NOT_APPLICABLE: 'UNAVAILABLE'
    };

    for (const [status, indicator] of Object.entries(expected) as [ProductCareerAxisStatus, string][]) {
      const axes = {
        promise: { status },
        activation: { status },
        risk: { status },
        timing: { status }
      };
      expect(navigationIndicator({ ...availableSource, analyticalAxes: axes }, 'career-risks')).toBe(indicator);
    }
    expect(navigationIndicator({ ...availableSource, analyticalAxes: undefined }, 'career-risks')).toBe('ABSENT');
  });

  it('covers every C8 execution and qualification value', () => {
    const executionCases = [
      ['AVAILABLE', [{ qualificationStatus: 'QUALIFIED' }], 'AVAILABLE'],
      ['ABSENT', [], 'ABSENT'],
      ['EXECUTED_NO_CANDIDATES', [], 'EXECUTED_NO_CANDIDATES']
    ] as const;

    for (const [status, candidates, expected] of executionCases) {
      expect(navigationIndicator({
        ...availableSource,
        expression: { status, candidates }
      }, 'career-expressions')).toBe(expected);
    }

    const qualificationCases = [
      ['QUALIFIED', 'AVAILABLE'],
      ['CANDIDATE', 'QUALIFICATION_BLOCKED'],
      ['UNRESOLVED', 'QUALIFICATION_BLOCKED'],
      ['NOT_APPLICABLE', 'NOT_ASSESSED']
    ] as const;
    for (const [qualificationStatus, expected] of qualificationCases) {
      expect(navigationIndicator({
        ...availableSource,
        expression: {
          status: 'AVAILABLE',
          candidates: [{ qualificationStatus }]
        }
      }, 'career-expressions')).toBe(expected);
    }
  });

  it('covers profession execution diagnostics and ranking/analysis status combinations', () => {
    const cases = [
      ['COMPLETE', 'AVAILABLE', [], [], 'AVAILABLE'],
      ['PARTIAL', 'AVAILABLE', [], [], 'PARTIAL'],
      ['COMPLETE', 'PARTIAL', [], [], 'PARTIAL'],
      ['INSUFFICIENT_DATA', 'UNAVAILABLE', [], [], 'UNAVAILABLE'],
      ['COMPLETE', 'AVAILABLE', ['PROFESSION_ANALYSIS_NOT_PROVIDED'], [], 'ABSENT'],
      ['COMPLETE', 'AVAILABLE', ['NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE'], [], 'EXECUTED_NO_CANDIDATES'],
      ['COMPLETE', 'AVAILABLE', ['D1_NATAL_PROMISE_NOT_ESTABLISHED'], [{}], 'QUALIFICATION_BLOCKED']
    ] as const;

    for (const [status, rankingStatus, diagnostics, candidates, expected] of cases) {
      expect(navigationIndicator({
        ...availableSource,
        profession: {
          status,
          candidates,
          ranking: { status: rankingStatus, diagnostics }
        }
      }, 'career-professions')).toBe(expected);
    }
  });

  it('maps all C9 availability values and evidence-experience presence', () => {
    const cases = [
      ['AVAILABLE', 'AVAILABLE'],
      ['PARTIAL', 'PARTIAL'],
      ['UNAVAILABLE', 'UNAVAILABLE'],
      ['CONDITIONAL', 'UNAVAILABLE']
    ] as const;
    for (const [status, expected] of cases) {
      expect(navigationIndicator({ ...availableSource, dasha: { status } }, 'career-activation')).toBe(expected);
    }
    expect(navigationIndicator({ ...availableSource, hasEvidenceExperience: false }, 'career-evidence'))
      .toBe('UNAVAILABLE');
  });
});
