import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerInsights } from './CareerInsights';
import { analyzeCareerNatalPathways } from '../../domain/career/careerPathway/careerNatalPathwayEngine';
import { selectCareerViewModel } from '../../product/analysis/careerViewModel';
import { selectCareerInsightsViewModel } from '../../product/analysis/careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import {
  makePhase5bAnalyticalAxes,
  makePhase5bEmptyPathway,
  makePhase5bUnavailableEventTimeline,
  makePhase5bP4Interpretation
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

describe('CareerInsights Dasha hierarchy assessment', () => {
  it('renders the localized unresolved reason beside level results', async () => {
    await i18n.changeLanguage('en');
    const base = createProductAnalysis();
    const rationale = 'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved.';
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            hierarchyAssessment: {
              overallEffect: null,
              overallDirection: 'UNAVAILABLE',
              resolutionStatus: 'NOT_ASSESSED',
              statement: 'Career Dasha hierarchy is NOT_ASSESSED; MD, AD, PD, and relationship evidence are preserved.',
              rationale,
              diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
            }
          }
        }
      }
    });

    renderInsights(analysis);

    expect(screen.getByText('Combined hierarchy assessment: Not assessed')).toBeInTheDocument();
    expect(screen.getByText(
      'No approved rule covers this MD/AD/PD combination; each period assessment is retained.'
    )).toBeInTheDocument();
    expect(screen.queryByText(rationale)).not.toBeInTheDocument();
  });

  it('localizes the hierarchy reason in Hindi and retains canonical English in the view model', async () => {
    await i18n.changeLanguage('hi');
    const base = createProductAnalysis();
    const rationale = 'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved.';
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            hierarchyAssessment: {
              overallEffect: null,
              overallDirection: 'UNAVAILABLE',
              resolutionStatus: 'NOT_ASSESSED',
              statement: 'Career Dasha hierarchy is not assessed.',
              rationale,
              diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
            }
          }
        }
      }
    });
    const careerViewModel = selectCareerViewModel(analysis);
    const insightsViewModel = selectCareerInsightsViewModel(analysis, careerViewModel, { language: 'hi' });

    expect(insightsViewModel.dasha.hierarchyAssessment?.rationale).toBe(rationale);
    renderInsights(analysis, 'hi');

    expect(screen.getByText(
      'MD/AD/PD के इस संयोजन के लिए स्वीकृत नियम नहीं है; प्रत्येक अवधि का आकलन सुरक्षित है।'
    )).toBeInTheDocument();
    expect(screen.queryByText(rationale)).not.toBeInTheDocument();
  });
});

describe('CareerInsights confidence provenance', () => {
  it('shows C11 confidence when supplied', () => {
    renderInsights(createProductAnalysis());
    expect(screen.getByText('High Confidence', { exact: true })).toBeInTheDocument();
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

  it.each([false, true])('renders clarified B05 categories regardless of natal section presence (%s)', hasNatal => {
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
    renderInsights(withCareer({ pathwayPotential: pathway, natalPathways: hasNatal ? analyzeCareerNatalPathways({}) : undefined }));
    expect(screen.getByText('Dual potential')).toBeInTheDocument();
    expect(screen.getByText(/Employment \/ service outcome category: Supported candidate/)).toBeInTheDocument();
    expect(screen.getByText(/Independent \/ business activity outcome category: Conditional candidate/)).toBeInTheDocument();
    expect(screen.getByText(/category does not prove salary, self-employment or ownership/)).toBeInTheDocument();
    expect(Boolean(screen.queryByText('Natal work-arrangement indicators (D1)'))).toBe(hasNatal);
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


describe('PR-139 follow-up: factor copy and adverse naming', () => {
  it('renders ordinary displayable challenge narrative without an unavailable placeholder', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withCareer({
      evidence: [{
        ...evidence('ordinary-challenge', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
        planet: 'Saturn',
        statement: 'Saturn forms a challenging relationship with the tenth house.'
      }]
    }));
    expect(screen.getByText('Saturn forms a challenging relationship with the tenth house.')).toBeInTheDocument();
    expect(screen.queryByText('Challenging finding')).not.toBeInTheDocument();
  });

  it.each(['en', 'hi'])('renders localized neutral copy for a partial adverse finding under %s', async language => {
    await i18n.changeLanguage(language);
    const base = createProductAnalysis();
    const item = {
      ...evidence('partial-adverse', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter is weak.'
    };
    renderInsights(withCareer({
      evidence: [item],
      activation: {
        ...base.career.activation,
        dasha: {
          ...base.career.activation.dasha,
          periods: [{
            level: 'MD',
            planet: 'Jupiter',
            role: 'PRIMARY',
            direction: 'CHALLENGE',
            effect: 'CHALLENGES',
            evidenceIds: [item.id],
            conditionAssessment: 'PARTIAL',
            reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'WEAK' }
          }]
        }
      }
    }), language);
    const neutral = screen.getByRole('heading', {
      name: language === 'hi' ? 'चुनौती संबंधी निष्कर्ष' : 'Challenging finding'
    });
    expect(neutral).toBeInTheDocument();
    expect(neutral.closest('li')).not.toHaveTextContent(language === 'hi' ? 'अनुपलब्ध' : 'Unavailable');
    expect(neutral.closest('li')).not.toHaveTextContent(/Jupiter|गुरु|बृहस्पति|weak/i);
    expect(screen.queryByText('Jupiter is weak.')).not.toBeInTheDocument();
    expect(screen.getByText(language === 'hi'
      ? 'यह निष्कर्ष आंशिक आकलन पर आधारित है; इसे सावधानी से समझें।'
      : 'This finding is based on a partial assessment and should be read cautiously.')).toBeInTheDocument();
  });

  it('keeps English-only factor explanations out of Hindi while allowing mixed-script Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderInsights(withCareer({
      evidence: [
        { ...evidence('english-factor', 'C4_STRUCTURAL_REASONING'), statement: 'English only structural finding.' },
        { ...evidence('hindi-factor', 'C4_STRUCTURAL_REASONING'), statement: 'करियर में leadership के संकेत।' }
      ]
    }), 'hi');
    expect(screen.queryByText('English only structural finding.')).not.toBeInTheDocument();
    expect(screen.getByText('करियर में leadership के संकेत।')).toBeInTheDocument();
  });
});

describe('PR-139 follow-up: P4 explanation and C11 headline stay separate', () => {
  const matrix = (['AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'INSUFFICIENT'] as const).flatMap(availability =>
    [false, true].flatMap(p4Explainable =>
      [false, true].flatMap(p4SourcesSufficient =>
        [false, true].map(verdictExists => ({ availability, p4Explainable, p4SourcesSufficient, verdictExists }))
      )
    )
  );
  it.each(matrix)('keeps the verdict headline unchanged: $availability $p4Explainable $p4SourcesSufficient $verdictExists', async ({
    availability, p4Explainable, p4SourcesSufficient, verdictExists
  }) => {
    await i18n.changeLanguage('en');
    const base = createProductAnalysis();
    const analysis = withCareer({
      synthesis: verdictExists ? base.career.synthesis : undefined,
      integratedInterpretation: makePhase5bP4Interpretation({
        availability,
        headline: 'P4 headline sentinel',
        summary: 'P4 summary sentinel',
        overallExplanation: 'P4 explanation sentinel',
        sourcePresent: { c11: true, c8: true, c9: true, c10: true, transit: p4SourcesSufficient }
      })
    });
    const vm = selectCareerViewModel(analysis, resolveUserFacingCopy('en'));
    const model = selectCareerInsightsViewModel(analysis, {
      ...vm,
      interpretationStates: { ...vm.interpretationStates, p4Explainable, p4SourcesSufficient }
    }, { language: 'en' });
    render(<CareerInsights model={model} onOpenDetailedAnalysis={() => undefined} onOpenTechnicalEvidence={() => undefined} />);
    const outlook = screen.getByRole('heading', { name: 'Your Career Outlook' }).closest('section');
    expect(outlook).not.toBeNull();
    expect(within(outlook!).getByText(verdictExists ? 'Supported' : 'Career outlook is not yet established', { exact: true })).toBeInTheDocument();
    expect(within(outlook!).queryByText(verdictExists ? 'Career outlook is not yet established' : 'Supported', { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText('P4 headline sentinel')).not.toBeInTheDocument();
    const canExplain = p4Explainable && (availability === 'AVAILABLE' || availability === 'PARTIAL');
    const explanation = screen.queryByText('P4 explanation sentinel');
    const sourceLimitation = screen.queryByText('The explanation has incomplete source coverage. This does not change the integrated verdict.');
    if (canExplain) expect(explanation).toBeInTheDocument();
    else expect(explanation).not.toBeInTheDocument();
    if (canExplain && !p4SourcesSufficient) expect(sourceLimitation).toBeInTheDocument();
    else expect(sourceLimitation).not.toBeInTheDocument();
  });
});

describe('PR-139 follow-up: B06 state precedence in the panel', () => {
  it('prefers unavailable copy when the source is unavailable and also carries suppression diagnostics', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withCareer({
      eventTimeline: {
        ...makePhase5bUnavailableEventTimeline(),
        diagnostics: ['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED']
      }
    }));
    expect(screen.getByText('Generic event windows are unavailable.')).toBeInTheDocument();
    expect(screen.queryByText(/candidate windows were withheld/)).not.toBeInTheDocument();
  });
});

describe('PR-139 follow-up: factor locale gate', () => {
  it('shows localized unavailable copy for English-only explanation while Devanagari title and neutral copy still render', async () => {
    await i18n.changeLanguage('hi');
    renderInsights(withCareer({
      evidence: [
        {
          ...evidence('hi-gated-factor', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
          planet: 'Saturn',
          house: 10,
          statement: 'Saturn holds a steady structural pattern in the tenth house.'
        },
        {
          ...evidence('hi-neutral-factor', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
          planet: 'Saturn',
          statement: 'Saturn is weak.'
        }
      ]
    }), 'hi');

    const gatedCard = screen.getByRole('heading', { name: '10वें भाव में शनि' }).closest('li') as HTMLElement;
    expect(within(gatedCard).getByText('अनुपलब्ध')).toBeInTheDocument();
    expect(within(gatedCard).queryByText('Saturn holds a steady structural pattern in the tenth house.')).not.toBeInTheDocument();

    const neutralCard = screen.getByRole('heading', { name: 'चुनौती संबंधी निष्कर्ष' }).closest('li') as HTMLElement;
    expect(within(neutralCard).getByText('यह निष्कर्ष किसी विशेष ग्रह की प्रतिकूल स्थिति का दावा किए बिना प्रस्तुत किया गया है।')).toBeInTheDocument();
    expect(within(neutralCard).queryByText('अनुपलब्ध')).not.toBeInTheDocument();
    expect(within(neutralCard).queryByText('Saturn is weak.')).not.toBeInTheDocument();
  });
});

describe('CareerInsights timing availability labels (CA-GAP-03)', () => {
  it('renders the dasha and transit availability labels beside their assessments', async () => {
    await i18n.changeLanguage('en');
    renderInsights(createProductAnalysis());

    // Default fixture: dasha AVAILABLE + transit AVAILABLE.
    expect(screen.getAllByText('Assessment availability: Available')).toHaveLength(2);
  });

  it('qualifies PARTIAL dasha and CONDITIONAL transit instead of showing them unqualified', async () => {
    await i18n.changeLanguage('en');
    const base = createProductAnalysis();
    renderInsights(withCareer({
      activation: {
        ...base.career.activation,
        dasha: { ...base.career.activation.dasha, status: 'PARTIAL' },
        transit: { status: 'CONDITIONAL', effect: 'MODIFIER', statement: 'Transit window qualifies timing.' }
      }
    }));

    expect(screen.getByText('Assessment availability: Partial')).toBeInTheDocument();
    expect(screen.getByText('Assessment availability: Conditional')).toBeInTheDocument();
    expect(screen.getByText(/Transit window qualifies timing\./)).toBeInTheDocument();
  });
});

describe('CareerInsights D10 analytical-qualification boundary (CA-GAP-04)', () => {
  const analyticalQualification = {
    availability: 'AVAILABLE' as const,
    d10Effect: 'CONFLICTS' as const,
    d10Direction: 'CHALLENGE' as const,
    d10Strength: 'VERY_WEAK' as const,
    qualifiedDirection: 'CHALLENGE' as const,
    natalPromisePreserved: false,
    chartFacts: { planets: [], houses: [], yogasAvailability: 'NOT_CALCULATED' as const }
  };

  it('labels retained analytical qualification as context when the relationship is UNAVAILABLE', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withCareer({
      d10: {
        relationship: 'UNAVAILABLE',
        statement: 'D10 divisional data unavailable.',
        analyticalQualification
      }
    }));

    expect(screen.getAllByText(/Retained analytical context/).length).toBeGreaterThan(0);
    expect(screen.queryByText('Dasamsa is evaluated strictly as a qualitative harmonic relationship with the natal Rasi (D1) 10th house.')).not.toBeInTheDocument();
  });

  it('does not apply the retained-analysis qualifier when the relationship is available', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withCareer({
      d10: {
        relationship: 'CONFIRMS',
        statement: 'Dasamsa confirms vocational alignment.',
        analyticalQualification
      }
    }));

    expect(screen.queryByText(/Retained analytical context/)).not.toBeInTheDocument();
  });

  it('shows neither qualifier nor table when relationship and qualification are both absent', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withCareer({
      d10: { relationship: 'UNAVAILABLE', statement: 'D10 divisional data unavailable.' }
    }));

    expect(screen.queryByText(/Retained analytical context/)).not.toBeInTheDocument();
    expect(screen.queryByText('Qualified direction')).not.toBeInTheDocument();
  });
});

describe('CareerInsights P4 explanatory boundary (CA-GAP-05)', () => {
  function withP4(summary: string, overallExplanation: string): ProductAnalysis {
    const base = createProductAnalysis();
    return withCareer({
      integratedInterpretation: Object.freeze({
        availability: 'AVAILABLE' as const,
        headline: 'P4 headline',
        summary,
        overallExplanation,
        sections: Object.freeze([]),
        claims: Object.freeze([]),
        limitations: Object.freeze([]),
        diagnostics: Object.freeze([]),
        sourcePresent: Object.freeze({ c11: true, c8: true, c9: true, c10: true, transit: false }),
        sourceStatus: Object.freeze({
          c11: 'PARTIAL' as const, c8: 'PARTIAL' as const, c9: 'RESOLVED' as const,
          c10: 'AVAILABLE' as const, transit: null
        })
      })
    });
  }

  it('renders the explanatory-boundary caption in English', async () => {
    await i18n.changeLanguage('en');
    renderInsights(withP4('P4 summary text.', 'P4 explanation text.'));

    expect(screen.getByText(
      'This explanation clarifies the supplied assessments; it does not establish a stronger verdict than the integrated conclusion.'
    )).toBeInTheDocument();
    // The verdict still comes from the C11 synthesis, not the P4 layer.
    expect(screen.getByText('Supported')).toBeInTheDocument();
  });

  it('renders the explanatory-boundary caption in Hindi', async () => {
    await i18n.changeLanguage('hi');
    renderInsights(withP4('यह समेकित व्याख्या है।', 'यह व्याख्या सीमित है।'), 'hi');

    expect(screen.getByText(
      'यह व्याख्या उपलब्ध आकलनों को स्पष्ट करती है; यह समेकित निष्कर्ष से मजबूत निर्णय स्थापित नहीं करती।'
    )).toBeInTheDocument();
  });
});
