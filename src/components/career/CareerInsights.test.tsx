import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerInsights } from './CareerInsights';
import { selectCareerViewModel } from '../../product/analysis/careerViewModel';
import { selectCareerInsightsViewModel } from '../../product/analysis/careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import {
  makePhase5bAnalyticalAxes,
  makePhase5bEmptyPathway,
  makePhase5bUnavailableEventTimeline
} from '../../product/analysis/__tests__/careerPhase5bFixture';
import type {
  ProductAnalysis,
  ProductCareerAnalyticalAxes,
  ProductCareerEventTimeline,
  ProductCareerPathwayAnalysis,
  ProductEvidence
} from '../../product/analysis/productAnalysisTypes';
import type { CareerProductAnalysis } from '../../product/analysis/productAnalysisTypes';

function evidence(
  id: string,
  source: string,
  direction: ProductEvidence['direction'] = 'SUPPORT'
): ProductEvidence {
  return { id, title: `Finding ${id}`, statement: `Statement ${id}`, direction, role: 'PRIMARY', source };
}

function renderInsights(analysis: ProductAnalysis, language = 'en') {
  const viewModel = selectCareerViewModel(analysis, resolveUserFacingCopy(language));
  const model = selectCareerInsightsViewModel(analysis, viewModel, { language });
  return render(
    <CareerInsights
      model={model}
      onOpenDetailedAnalysis={() => undefined}
      onOpenTechnicalEvidence={() => undefined}
    />
  );
}

function withCareer(patch: Partial<CareerProductAnalysis>): ProductAnalysis {
  const base = createProductAnalysis();
  return createProductAnalysis({ career: { ...base.career, ...patch } });
}

describe('CareerInsights suppression visibility', () => {
  it('renders a neutral localized limitation and no diagnostics when factors are suppressed', () => {
    renderInsights(withCareer({
      evidence: [evidence('ev_hidden', 'CAREER_ENGINE', 'SUPPORT')]
    }));

    expect(screen.getByText('Some supporting findings cannot be displayed because their assessment or source linkage is incomplete.')).toBeInTheDocument();
    expect(screen.queryByText(/ev_hidden/)).not.toBeInTheDocument();
    expect(screen.queryByText(/LINKAGE_UNRESOLVED|IDENTITY_CONFLICT|SUPPRESSED/)).not.toBeInTheDocument();
  });

  it('does not render the challenges limitation when only strengths were suppressed', () => {
    renderInsights(withCareer({
      evidence: [
        evidence('ev_ok', 'C4_STRUCTURAL_REASONING', 'SUPPORT'),
        evidence('ev_hidden', 'CAREER_ENGINE', 'CHALLENGE')
      ]
    }));

    expect(screen.getByText('Some challenging findings cannot be displayed because their assessment or source linkage is incomplete.')).toBeInTheDocument();
    expect(screen.queryByText('Some supporting findings cannot be displayed because their assessment or source linkage is incomplete.')).not.toBeInTheDocument();
    expect(screen.getByText(/Statement ev_ok/)).toBeInTheDocument();
  });

  it('renders the Hindi limitation under the hi locale', async () => {
    await i18n.changeLanguage('hi');
    renderInsights(withCareer({
      evidence: [evidence('ev_hidden', 'CAREER_ENGINE', 'SUPPORT')]
    }));

    expect(screen.getByText('कुछ सहायक निष्कर्ष नहीं दिखाए जा सके क्योंकि उनका आकलन या स्रोत संबंध अधूरा है।')).toBeInTheDocument();
  });
});

describe('CareerInsights direction candidates', () => {
  it('renders per-candidate rows with independent D10, eligibility and result labels', () => {
    renderInsights(withCareer({
      profession: {
        available: true,
        status: 'COMPLETE',
        candidates: [{
          candidateId: 'cand_leak_check',
          domain: 'LEADERSHIP',
          family: 'EXECUTIVE_MANAGEMENT',
          basis: 'EXPRESSION',
          expressionTypes: [],
          mechanismTypes: [],
          patternIds: [],
          d10Status: 'QUALIFIED',
          evidenceOccurrenceIds: [],
          semanticIdentityKeys: [],
          rootIdentityKeys: [],
          evidence: [],
          domainEvidenceIds: [],
          relatedEvidenceIds: [],
          ruleId: 'RULE_LEAK'
        }],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        diagnostics: [],
        d10Status: 'QUALIFIED',
        ranking: {
          policyVersion: 'B04-PROFESSION-RANKING-v1',
          status: 'UNAVAILABLE',
          rankedCandidates: [],
          diagnostics: []
        }
      }
    }));

    expect(screen.getByText('Executive management')).toBeInTheDocument();
    expect(screen.getByText(/D10 qualification: Qualified/)).toBeInTheDocument();
    expect(screen.getByText(/Ranking eligibility: Ranking eligibility not established/)).toBeInTheDocument();
    expect(screen.getByText(/Ranking result: Ranking not established/)).toBeInTheDocument();
    // Internal identifiers never reach the DOM.
    const text = document.body.textContent ?? '';
    expect(text).not.toContain('cand_leak_check');
    expect(text).not.toContain('RULE_LEAK');
    expect(text).not.toContain('B04-PROFESSION-RANKING-v1');
    expect(text).not.toContain('UNAVAILABLE');
    expect(text).not.toContain('QUALIFIED');
  });

  it('renders rank for a linked ranked candidate', () => {
    const base = createProductAnalysis();
    const profession = {
      available: true,
      status: 'COMPLETE' as const,
      candidates: [{
        candidateId: 'cand_1',
        domain: 'LEADERSHIP',
        family: 'EXECUTIVE_MANAGEMENT',
        basis: 'EXPRESSION',
        expressionTypes: [],
        mechanismTypes: [],
        patternIds: [],
        d10Status: 'QUALIFIED',
        evidenceOccurrenceIds: [],
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'RULE_1'
      }],
      unresolvedExpressionTypes: [],
      mappedTypes: [],
      missingInputs: [],
      diagnostics: [],
      d10Status: 'QUALIFIED',
      ranking: {
        policyVersion: 'B04-PROFESSION-RANKING-v1' as const,
        status: 'AVAILABLE' as const,
        rankedCandidates: [{
          candidateId: 'cand_1',
          domain: 'LEADERSHIP' as const,
          family: 'EXECUTIVE_MANAGEMENT' as const,
          rank: 1,
          score: 12,
          scoreContributions: [],
          confidence: 'HIGH' as const,
          confidenceReasons: [],
          evidenceCoverage: { status: 'COMPLETE' as const, occurrenceCount: 1, semanticIdentityCount: 1, rootIdentityCount: 1, linkedSourceCount: 1 },
          supportingCandidateIds: [],
          ruleIds: [],
          supportingEvidenceOccurrenceIds: [],
          d10EvidenceOccurrenceIds: [],
          d10Direction: 'SUPPORT' as const,
          counterEvidenceOccurrenceIds: [],
          semanticIdentityKeys: [],
          rootIdentityKeys: [],
          d10Status: 'QUALIFIED' as const,
          reasons: [],
          counterEvidenceReasons: [],
          alternativeExplanation: ''
        }],
        diagnostics: []
      }
    };
    renderInsights(withCareer({ profession }));

    expect(screen.getByText(/Ranking eligibility: Eligible for ranking/)).toBeInTheDocument();
    expect(screen.getByText(/Ranking result: Rank 1/)).toBeInTheDocument();
    expect(document.body.textContent ?? '').not.toContain('score');
    expect(base).toBeDefined();
  });
});

describe('CareerInsights C11 verdict states', () => {
  it.each([
    ['SUPPORTED', 'Supported'],
    ['CONDITIONALLY_SUPPORTED', 'Conditionally supported'],
    ['MIXED', 'Mixed indications'],
    ['CHALLENGED', 'Challenged'],
    ['INSUFFICIENT_DATA', 'Insufficient information']
  ] as const)('renders the localized verdict for %s', (finalStatus, expected) => {
    renderInsights(withCareer({
      synthesis: {
        ...createProductAnalysis().career.synthesis!,
        finalStatus
      }
    }));
    expect(screen.getByText(expected)).toBeInTheDocument();
  });

  it('renders the unavailable verdict when no C11 synthesis exists', () => {
    renderInsights(withCareer({ synthesis: undefined }));
    expect(screen.getByText('Career outlook is not yet established')).toBeInTheDocument();
    expect(screen.getByText(/Integrated confidence unavailable/)).toBeInTheDocument();
  });
});

describe('CareerInsights confidence provenance', () => {
  it('shows C11 confidence when supplied', () => {
    renderInsights(createProductAnalysis());
    expect(screen.getByText(/Confidence: High Confidence/)).toBeInTheDocument();
  });

  it('shows unavailable outlook confidence without a natal fallback', () => {
    const base = createProductAnalysis();
    renderInsights(withCareer({
      synthesis: { ...base.career.synthesis!, confidence: undefined }
    }));
    expect(screen.getByText(/Integrated confidence unavailable/)).toBeInTheDocument();
    // Natal confidence stays in the explicitly labelled natal context only.
    expect(screen.getByText(/Natal confidence: High Confidence/)).toBeInTheDocument();
  });
});

describe('CareerInsights B05 pathway combinations', () => {
  it('renders the inconclusive copy for NO_MODE_CANDIDATE', () => {
    renderInsights(withCareer({ pathwayPotential: makePhase5bEmptyPathway() }));
    expect(screen.getByText(/Inconclusive — no employment\/service or independent\/business candidate was identified/)).toBeInTheDocument();
  });

  it('renders localized verdict and mode statuses for a supplied pathway', () => {
    const pathway: ProductCareerPathwayAnalysis = {
      reasoningVersion: 'B05',
      methodVersion: 'B05-DUAL-POTENTIAL-v1',
      sourceReasoningVersion: 'B02',
      sourceMethodVersion: 'B02-v1',
      status: 'AVAILABLE',
      verdict: 'DUAL_POTENTIAL',
      employment: {
        mode: 'EMPLOYMENT_SERVICE',
        status: 'SUPPORTED_CANDIDATE',
        candidates: [],
        candidateCount: 0,
        supportedCandidateCount: 0,
        conditionalCandidateCount: 0,
        supportingEvidenceOccurrenceIds: [],
        ruleIds: [],
        counterEvidenceOccurrenceIds: [],
        practicalExecution: 'NOT_ASSESSED',
        financialReadiness: 'NOT_ASSESSED',
        personalPreference: 'NOT_ASSESSED'
      },
      independent: {
        mode: 'INDEPENDENT_BUSINESS',
        status: 'CONDITIONAL_CANDIDATE',
        candidates: [],
        candidateCount: 0,
        supportedCandidateCount: 0,
        conditionalCandidateCount: 0,
        supportingEvidenceOccurrenceIds: [],
        ruleIds: [],
        counterEvidenceOccurrenceIds: [],
        practicalExecution: 'NOT_ASSESSED',
        financialReadiness: 'NOT_ASSESSED',
        personalPreference: 'NOT_ASSESSED'
      },
      confidence: { status: 'NOT_ASSESSED', reason: 'Pathway confidence is not assessed.' },
      guaranteedOutcomeAvailable: false,
      numericProbabilityAvailable: false,
      suitabilityAvailable: false,
      diagnostics: [],
      statement: 'Two pathway candidates were identified.',
      limitations: []
    };
    renderInsights(withCareer({ pathwayPotential: pathway }));
    expect(screen.getByText('Dual potential')).toBeInTheDocument();
    expect(screen.getByText(/Employment \/ service: Supported candidate/)).toBeInTheDocument();
    expect(screen.getByText(/Independent \/ business: Conditional candidate/)).toBeInTheDocument();
  });
});

describe('CareerInsights B01/B06 timing distinctions', () => {
  function withAxes(status: ProductCareerAnalyticalAxes['timing']['status']): ProductAnalysis {
    const axes = makePhase5bAnalyticalAxes();
    return withCareer({
      analyticalAxes: {
        ...axes,
        timing: { ...axes.timing, status }
      }
    });
  }

  it('distinguishes B01 blocked, insufficient and unavailable indicative states', () => {
    const { unmount } = renderInsights(withAxes('BLOCKED'));
    expect(screen.getByText('Indicative timing could not be established because a required input was blocked.')).toBeInTheDocument();
    unmount();

    const second = renderInsights(withAxes('INSUFFICIENT'));
    expect(screen.getByText('Indicative timing has insufficient evidence.')).toBeInTheDocument();
    second.unmount();

    renderInsights(withAxes('UNAVAILABLE'));
    expect(screen.getByText('Indicative timing could not be established.')).toBeInTheDocument();
  });

  it('distinguishes B06 absent, unavailable, suppressed and executed-empty states', () => {
    // Absent: no eventTimeline on the analysis.
    const { unmount } = renderInsights(withCareer({ eventTimeline: undefined }));
    expect(screen.getByText('Generic event-window analysis is not part of this assessment.')).toBeInTheDocument();
    unmount();

    // Unavailable.
    const unavailable = renderInsights(withCareer({ eventTimeline: makePhase5bUnavailableEventTimeline() }));
    expect(screen.getByText('Generic event windows are unavailable.')).toBeInTheDocument();
    unavailable.unmount();

    // Blocked/suppressed: windows withheld by diagnostics.
    const suppressed: ProductCareerEventTimeline = {
      ...makePhase5bUnavailableEventTimeline(),
      status: 'PARTIAL',
      diagnostics: ['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED']
    };
    const suppressedRender = renderInsights(withCareer({ eventTimeline: suppressed }));
    expect(screen.getByText('Event-window analysis ran but candidate windows were withheld because source linkage or qualification was incomplete.')).toBeInTheDocument();
    suppressedRender.unmount();

    // Executed empty: ran, no windows, nothing suppressed.
    const empty: ProductCareerEventTimeline = {
      ...makePhase5bUnavailableEventTimeline(),
      status: 'PARTIAL',
      diagnostics: ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED']
    };
    renderInsights(withCareer({ eventTimeline: empty }));
    expect(screen.getByText('Event-window analysis ran but produced no generic candidate windows.')).toBeInTheDocument();
  });

  it('renders the localized unavailable fallback for English-only narrative in Hindi mode', async () => {
    await i18n.changeLanguage('hi');
    renderInsights(createProductAnalysis(), 'hi');

    // English-only producer narrative must not leak into the Hindi UI.
    for (const english of [
      'Executive Trajectory',
      'Dasamsa confirms strong 10th house status.',
      'Corporate Leadership',
      'Strategic Leadership',
      'Saturn transits natal 3rd house.'
    ]) {
      expect(screen.queryByText(english)).not.toBeInTheDocument();
    }
    expect(screen.getAllByText('अनुपलब्ध').length).toBeGreaterThan(0);
  });

  it('renders distinct transit states', () => {
    renderInsights(createProductAnalysis());
    expect(screen.getByText(/Saturn transits natal 3rd house\./)).toBeInTheDocument();
  });

  it('renders transit unavailable when the source reports UNAVAILABLE', () => {
    const base = createProductAnalysis();
    renderInsights(withCareer({
      activation: {
        ...base.career.activation,
        transit: { status: 'UNAVAILABLE', effect: 'UNKNOWN' }
      }
    }));
    expect(screen.getByText('Transit context is unavailable.')).toBeInTheDocument();
  });
});

describe('CareerInsights copy safety', () => {
  it('never renders raw enum tokens, technical IDs or scores', () => {
    renderInsights(withCareer({
      evidence: [
        evidence('ev_safe', 'C4_STRUCTURAL_REASONING', 'SUPPORT'),
        evidence('ev_engine', 'CAREER_ENGINE_V2', 'CHALLENGE')
      ],
      profession: {
        available: true,
        status: 'INSUFFICIENT_DATA',
        candidates: [{
          candidateId: 'cand_9f8e7d',
          domain: 'LEADERSHIP',
          family: 'NOT_A_REAL_FAMILY_TOKEN',
          basis: 'EXPRESSION',
          expressionTypes: [],
          mechanismTypes: [],
          patternIds: [],
          d10Status: 'SOME_FUTURE_TOKEN',
          evidenceOccurrenceIds: [],
          semanticIdentityKeys: [],
          rootIdentityKeys: [],
          evidence: [],
          domainEvidenceIds: [],
          relatedEvidenceIds: [],
          ruleId: 'RULE_TECHNICAL_9'
        }],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        diagnostics: ['PROFESSION_ANALYSIS_NOT_PROVIDED'],
        d10Status: 'NOT_PROVIDED',
        ranking: {
          policyVersion: 'B04-PROFESSION-RANKING-v1',
          status: 'UNAVAILABLE',
          rankedCandidates: [],
          diagnostics: ['PROFESSION_RANKING_REJECTED_BY_D1_GATE']
        }
      }
    }));

    const text = document.body.textContent ?? '';
    for (const token of [
      'CAREER_ENGINE_V2',
      'cand_9f8e7d',
      'NOT_A_REAL_FAMILY_TOKEN',
      'SOME_FUTURE_TOKEN',
      'RULE_TECHNICAL_9',
      'PROFESSION_ANALYSIS_NOT_PROVIDED',
      'PROFESSION_RANKING_REJECTED_BY_D1_GATE',
      'B04-PROFESSION-RANKING-v1',
      'INSUFFICIENT_DATA',
      'NOT_PROVIDED',
      'ev_engine'
    ]) {
      expect(text).not.toContain(token);
    }
  });
});
