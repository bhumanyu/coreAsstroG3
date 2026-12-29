import React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { CareerProfessionStatusSection } from './CareerProfessionStatusSection';
import { CareerExpressionSection } from './CareerExpressionSection';
import { getCareerProfessionStatusCopy, type CareerProfessionStatus } from '../../product/analysis/careerQualificationPresentation';
import { selectPatternQualificationReasons } from './patternQualificationReasons';
import { selectCareerViewModel } from '../../product/analysis/careerViewModel';
import type { CareerProfessionViewModel } from '../../product/analysis/careerViewModel';
import type { ProductCareerPatternQualification, ProductCareerPatternQualificationParticipant } from '../../product/analysis/productAnalysisTypes';
import { createProductAnalysis } from '../../product/analysis/__tests__/testHelpers';
import { Planet } from '../../types';
import i18n from '../../i18n/i18n';

const engineStageCounts: NonNullable<CareerProfessionViewModel['stageCounts']> = Object.freeze({
  inputExpressions: 8,
  matchedRules: 5,
  generatedCandidates: 4,
  d10QualifiedCandidates: 3,
  d10RemovedCandidates: 1,
  rankingEligibleCandidates: 2,
  rankedCandidates: 2
});

const unqualifiedPattern: ProductCareerPatternQualification = {
  patternId: 'PATTERN_UNQUALIFIED_1',
  classification: 'CAREER_HOUSE_NETWORK',
  name: 'Career-house network',
  status: 'UNQUALIFIED',
  decisionBlockingReasons: [{
    kind: 'INSUFFICIENT_STRUCTURAL_EVIDENCE',
    reason: 'The required structural evidence was not established.'
  }],
  deferredDimensions: ['ACTIVATION_POTENTIAL'],
  participants: [{
    planet: Planet.JUPITER,
    relevance: 'PRIMARY',
    condition: 'WEAK',
    conditionAssessment: 'FULL',
    combustion: 'COMBUST',
    affliction: 'MILD',
    dignity: 'ENEMY_SIGN',
    positiveFactorLabels: ['DIGNITY'],
    negativeFactorLabels: ['COMBUSTION', 'MALEFIC_PRESSURE']
  }]
};

const statuses: readonly CareerProfessionStatus[] = [
  'COMPLETE',
  'PARTIAL',
  'INSUFFICIENT_DATA'
];

describe('CareerProfessionStatusSection', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  it.each(statuses)('renders the localized label for %s without exposing its enum value', (status) => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status,
      statusCopy: getCareerProfessionStatusCopy(status)
    };

    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByRole('heading', { name: 'Profession Analysis Status' })).toBeInTheDocument();
    const expectedLabel = {
      COMPLETE: 'Analysis complete',
      PARTIAL: 'Partial analysis',
      INSUFFICIENT_DATA: 'Insufficient data'
    }[status];
    expect(screen.getByText(expectedLabel)).toBeInTheDocument();
    expect(screen.queryByText(status)).not.toBeInTheDocument();
    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
  });

  it('does not portray insufficient profession data as a negative career prediction', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'INSUFFICIENT_DATA' as const,
      missingInputs: ['career10HFoundation'],
      statusCopy: getCareerProfessionStatusCopy('INSUFFICIENT_DATA')
    };
    const { rerender } = render(<CareerProfessionStatusSection profession={profession} />);

    const renderedText = screen.getByRole('region', {
      name: 'Profession Analysis Status'
    }).textContent?.toLowerCase() ?? '';
    expect(renderedText).not.toContain('no career promise');
    expect(renderedText).not.toContain('no career potential');
    expect(renderedText).toContain('not a negative career prediction');
    expect(renderedText).not.toContain('10th-house career foundation');

    rerender(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);
    expect(screen.getByRole('region', { name: 'Profession Analysis Status' }))
      .toHaveTextContent('10th-house career foundation');
  });

  it('does not label a partial profession analysis as mixed or neutral', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'PARTIAL' as const,
      statusCopy: getCareerProfessionStatusCopy('PARTIAL')
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.queryByText('PARTIAL')).not.toBeInTheDocument();
    expect(screen.getByText('Partial analysis')).toBeInTheDocument();
    expect(screen.queryByText(/mixed|neutral/i)).not.toBeInTheDocument();
  });

  it('uses the generic non-negative explanation when C8 coverage is absent', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      coverageSummary: undefined,
      missingInputs: [],
      statusCopy: getCareerProfessionStatusCopy('INSUFFICIENT_DATA')
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    expect(screen.queryByText(/No resolved career mechanisms/)).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Missing profession analysis inputs' })).not.toBeInTheDocument();
    expect(screen.queryByText('Missing inputs')).not.toBeInTheDocument();
  });

  it('attributes insufficient profession data to zero resolved mechanisms without a negative prediction', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'INSUFFICIENT_DATA' as const,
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
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(/No resolved career mechanisms were available to derive profession candidates/)).toBeInTheDocument();
    expect(screen.getByText(/This is not a negative career prediction/)).toBeInTheDocument();
    expect(screen.getByText('Insufficient data')).toBeInTheDocument();
  });

  it('uses the generic non-negative explanation when qualification-result diagnostics are incomplete', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'INSUFFICIENT_DATA' as const,
      coverageSummary: {
        mechanismCandidateCount: 0,
        patternCandidateCount: 2,
        qualifiedPatternCount: 1,
        eligiblePatternCount: 1,
        invalidRolePatternCount: 0,
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    expect(screen.queryByText(/No resolved career mechanisms/)).not.toBeInTheDocument();
    expect(screen.getByText(/This status alone is not a negative career prediction/)).toBeInTheDocument();
  });

  it('uses the generic explanation for persisted coverage without quarantine counters', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'INSUFFICIENT_DATA' as const,
      coverageSummary: {
        mechanismCandidateCount: 0,
        patternCandidateCount: 2,
        qualificationResultMissingCount: 0,
        qualifiedPatternCount: 1,
        eligiblePatternCount: 1,
        invalidRolePatternCount: 0,
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    expect(screen.queryByText(/No resolved career mechanisms/)).not.toBeInTheDocument();
    expect(screen.getByText(/This status alone is not a negative career prediction/)).toBeInTheDocument();
  });

  it('renders generic explanations for persisted analyses with legacy partial C8 coverage', () => {
    const base = createProductAnalysis();
    const legacyAnalysis = createProductAnalysis({
      career: {
        ...base.career,
        expression: {
          analysisStatus: 'EXECUTED',
          candidates: [],
          coverageSummary: {
            mechanismCandidateCount: 0,
            expressionCount: 0,
            expressionsWithEvidenceCount: 0,
            evidenceCount: 0,
            evidenceWithPlanetAttributionCount: 0
          }
        }
      }
    });
    const viewModel = selectCareerViewModel(legacyAnalysis);
    const profession = {
      ...viewModel.profession,
      status: 'INSUFFICIENT_DATA' as const,
      statusCopy: getCareerProfessionStatusCopy('INSUFFICIENT_DATA')
    };

    render(
      <>
        <CareerExpressionSection expression={viewModel.expression} />
        <CareerProfessionStatusSection profession={profession} />
      </>
    );

    expect(screen.getByText('The expression analysis completed without producing candidates.')).toBeInTheDocument();
    expect(screen.queryByText('No career patterns were discovered.')).not.toBeInTheDocument();
    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    expect(screen.queryByText(/No resolved career mechanisms/)).not.toBeInTheDocument();
  });

  it('renders labels for each known missing input and preserves the generic explanation', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'PARTIAL' as const,
      missingInputs: [
        'career10HFoundation',
        'career10LFoundation',
        'careerD10CanonicalAnalysis',
        'domainEvidence'
      ],
      statusCopy: getCareerProfessionStatusCopy('PARTIAL')
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Missing profession analysis inputs' });
    expect(list).toHaveTextContent('10th-house career foundation');
    expect(list).toHaveTextContent('10th-lord career foundation');
    expect(list).toHaveTextContent('Canonical D10 career analysis');
    expect(list).toHaveTextContent('Career domain evidence');
  });

  it('distinguishes unmatched expressions and ranking-gate rejection', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      diagnostics: [
        'NO_PROFESSION_RULE_MATCHED',
        'PROFESSION_RANKING_REJECTED_BY_D1_GATE'
      ]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const list = screen.getByRole('list', { name: 'Profession analysis diagnostics' });
    expect(list).toHaveTextContent('Expression candidates were present, but no profession rule matched');
    expect(list).toHaveTextContent('Candidates exist, but the D1 promise gate rejected ranking');
  });

  it('uses the canonical profession status rather than display-copy wording as its key', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'PARTIAL' as const,
      statusCopy: getCareerProfessionStatusCopy('COMPLETE')
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByText('Partial analysis')).toBeInTheDocument();
    expect(screen.queryByText('Analysis complete')).not.toBeInTheDocument();
  });

  it('falls back to the raw key for an unmapped missing input', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      missingInputs: ['futureEngineInput'],
      statusCopy: getCareerProfessionStatusCopy('PARTIAL')
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByRole('list', { name: 'Missing profession analysis inputs' }))
      .toHaveTextContent('futureEngineInput');
  });

  it('renders profession candidates with their evidence provenance and linkage', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: {
        inputExpressions: 1,
        matchedRules: 1,
        generatedCandidates: 1,
        d10QualifiedCandidates: 1,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      },
      candidates: [{
        candidateId: 'PROFESSION_TECH_PATTERN_1',
        domain: 'TECHNOLOGY',
        family: 'TECHNICAL_LEADERSHIP',
        basis: 'EXPRESSION',
        expressionTypes: ['LEADERSHIP_EXPRESSION'],
        mechanismTypes: ['LEADERSHIP'],
        patternIds: ['PATTERN_1'],
        d10Status: 'NOT_PROVIDED',
        evidenceOccurrenceIds: ['OCCURRENCE_1'],
        semanticIdentityKeys: ['IDENTITY_1'],
        rootIdentityKeys: ['ROOT_1'],
        evidence: [{
          evidenceId: 'PROFESSION_EVIDENCE_1',
          basis: 'EXPRESSION',
          sourceIds: ['EXPRESSION_CANDIDATE_1', 'MECHANISM_CANDIDATE_1'],
          ruleId: 'CAREER_PROFESSION_RULE_TECH_LEADERSHIP',
          statement: 'Leadership expression links to a technology family.',
          linkage: 'PARTIAL',
          unresolvedMechanismIds: ['MECHANISM_UNRESOLVED_1']
        }],
        domainEvidenceIds: ['DOMAIN_EVIDENCE_1'],
        relatedEvidenceIds: [],
        ruleId: 'CAREER_PROFESSION_RULE_TECH_LEADERSHIP'
      }]
    };

    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const candidates = screen.getByRole('list', { name: 'Profession candidates' });
    expect(candidates).toHaveTextContent('Technology · Technical leadership');
    // CR-05: the canonical candidate ID is no longer rendered in the candidate heading.
    expect(candidates).not.toHaveTextContent('PROFESSION_TECH_PATTERN_1');
    expect(candidates).toHaveTextContent('Basis: Career expression');
    expect(candidates).toHaveTextContent('D10 status: Not provided');
    expect(candidates).toHaveTextContent('Pattern refs: PATTERN_1');
    expect(candidates).toHaveTextContent('Expressions: Leadership expression');
    expect(candidates).toHaveTextContent('Mechanism types: Leadership');
    expect(candidates).toHaveTextContent('Evidence ID: PROFESSION_EVIDENCE_1');
    expect(candidates).toHaveTextContent('Rule ID: CAREER_PROFESSION_RULE_TECH_LEADERSHIP');
    expect(candidates).toHaveTextContent('Source IDs: EXPRESSION_CANDIDATE_1');
    expect(candidates).toHaveTextContent('MECHANISM_CANDIDATE_1');
    expect(within(candidates).getByLabelText('Copy full reference: EXPRESSION_CANDIDATE_1')).toBeInTheDocument();
    expect(within(candidates).getByLabelText('Copy full reference: MECHANISM_CANDIDATE_1')).toBeInTheDocument();
    expect(candidates).toHaveTextContent('Linkage: Partial');
    expect(candidates).toHaveTextContent('Unresolved mechanism IDs: MECHANISM_UNRESOLVED_1');
    expect(screen.getByRole('list', { name: 'Profession analysis stages' })).toHaveTextContent('Ranking-eligible0');
    expect(screen.queryByRole('list', { name: 'Ranked profession families' })).not.toBeInTheDocument();
  });

  it('keeps technical profession IDs and provenance out of findings', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      candidates: [{
        candidateId: 'candidate-technical-only',
        domain: 'TECHNOLOGY',
        family: 'TECHNICAL_LEADERSHIP',
        basis: 'EXPRESSION',
        expressionTypes: ['LEADERSHIP_EXPRESSION'],
        mechanismTypes: ['LEADERSHIP'],
        patternIds: ['pattern-technical-only'],
        d10Status: 'NOT_PROVIDED',
        evidenceOccurrenceIds: ['occurrence-technical-only'],
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [{
          evidenceId: 'evidence-technical-only',
          basis: 'EXPRESSION',
          sourceIds: ['source-technical-only'],
          ruleId: 'rule-technical-only',
          statement: 'Leadership expression links to a technology family.'
        }],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'rule-technical-only'
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />);

    expect(screen.getByRole('list', { name: 'Profession candidates' })).toHaveTextContent('Technology · Technical leadership');
    expect(screen.getByText('Leadership expression links to a technology family.')).toBeInTheDocument();
    expect(screen.queryByText(/candidate-technical-only|pattern-technical-only|occurrence-technical-only|evidence-technical-only|source-technical-only|rule-technical-only/)).not.toBeInTheDocument();
  });

  it('preserves the D1 gate diagnostic and unavailable ranking when the D1 promise is mixed', () => {
    const base = selectCareerViewModel(createProductAnalysis()).profession;
    const profession = {
      ...base,
      stageCounts: {
        inputExpressions: 1,
        matchedRules: 1,
        generatedCandidates: 1,
        d10QualifiedCandidates: 1,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 1,
        rankedCandidates: 0
      },
      ranking: {
        ...base.ranking,
        status: 'UNAVAILABLE' as const,
        diagnostics: ['PROFESSION_RANKING_REJECTED_BY_D1_GATE'],
        rankedCandidates: []
      }
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByRole('list', { name: 'Profession ranking diagnostics' }))
      .toHaveTextContent('Candidates exist, but the D1 promise gate rejected ranking');
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ranked profession families' })).not.toBeInTheDocument();
  });

  it('renders profession display enums in Hindi while preserving canonical candidate IDs', async () => {
    await i18n.changeLanguage('hi');
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      candidates: [{
        candidateId: 'PROFESSION_TECH_PATTERN_1',
        domain: 'TECHNOLOGY',
        family: 'TECHNICAL_LEADERSHIP',
        basis: 'EXPRESSION',
        expressionTypes: ['LEADERSHIP_EXPRESSION'],
        mechanismTypes: ['LEADERSHIP'],
        patternIds: ['PATTERN_1'],
        d10Status: 'NOT_PROVIDED',
        evidenceOccurrenceIds: [],
        semanticIdentityKeys: [],
        rootIdentityKeys: [],
        evidence: [],
        domainEvidenceIds: [],
        relatedEvidenceIds: [],
        ruleId: 'CAREER_PROFESSION_RULE_TECH_LEADERSHIP'
      }]
    };

    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const rendered = screen.getByRole('list', { name: 'व्यवसाय उम्मीदवार' });
    expect(rendered).toHaveTextContent('प्रौद्योगिकी · तकनीकी नेतृत्व');
    // CR-05: the canonical candidate ID is no longer rendered in the candidate heading.
    expect(rendered).not.toHaveTextContent('PROFESSION_TECH_PATTERN_1');
    expect(rendered).toHaveTextContent('करियर अभिव्यक्ति');
    expect(rendered).toHaveTextContent('नेतृत्व अभिव्यक्ति');
    expect(rendered).toHaveTextContent('नेतृत्व');
    expect(rendered).not.toHaveTextContent('TECHNOLOGY|TECHNICAL_LEADERSHIP|EXPRESSION|LEADERSHIP_EXPRESSION');
  });

  it('renders a non-conclusory empty state when no profession candidates exist', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      candidates: []
    };

    render(<CareerProfessionStatusSection profession={profession} />);

    const region = screen.getByRole('region', { name: 'Profession Analysis Status' });
    expect(region).toHaveTextContent('No profession candidates are available from the current inputs.');
    expect(region).toHaveTextContent('This is not a negative career conclusion.');
    expect(region).not.toHaveTextContent(/no career promise|no career potential/i);
  });

  it('renders each validated engine stage count with its localized label', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: engineStageCounts
    };

    expect(profession.stageCounts).toBe(engineStageCounts);
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const funnel = screen.getByRole('list', { name: 'Profession analysis stages' });
    expect(screen.getByRole('heading', { name: 'Profession engine stage counts' })).toBeInTheDocument();
    const stages = [...funnel.querySelectorAll('li')];
    expect(stages.map(item => item.querySelector('span:last-child')?.textContent))
      .toEqual(Object.values(engineStageCounts).map(String));
    expect(stages.map(item => item.querySelector('span:first-child')?.textContent)).toEqual([
      '1. Input expressions',
      '2. Matched rules',
      '3. Generated candidates',
      '4. Candidates retained after D10',
      '5. D10-removed',
      '6. Ranking-eligible',
      '7. Ranked'
    ]);
  });

  it('uses legacy reason inference when decision reason codes are absent', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [unqualifiedPattern]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const breakdown = screen.getByRole('list', { name: 'Pattern qualification breakdown' });
    expect(screen.getByRole('heading', { name: 'Pattern Qualification Breakdown' })).toBeInTheDocument();
    expect(breakdown).toHaveTextContent('Career-house network');
    expect(breakdown).not.toHaveTextContent('Career-house network · Career-house network');
    expect(breakdown).toHaveTextContent('Unqualified');
    expect(screen.getByRole('list', { name: 'Pattern qualification reasons' }))
      .toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(screen.getByRole('list', { name: 'Decision-blocking reasons' }))
      .toHaveTextContent('Insufficient structural evidence: The required structural evidence was not established.');
    expect(screen.getByRole('list', { name: 'Pattern participant evidence' }))
      .toHaveTextContent('Jupiter — Primary relevance, Weak condition (Full assessment): combustion: Combust; affliction: Mild; dignity: Enemy sign; positive factors: Dignity; negative factors: Combustion, Malefic pressure');
    expect(breakdown).toHaveTextContent('Deferred dimensions: Activation potential');
  });

  it('keeps the pattern verdict and explanation in findings while gating structured evidence details', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [unqualifiedPattern]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />);

    const breakdown = screen.getByRole('list', { name: 'Pattern qualification breakdown' });
    expect(breakdown).toHaveTextContent('Unqualified');
    expect(screen.getByRole('list', { name: 'Pattern qualification reasons' }))
      .toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(screen.queryByRole('list', { name: 'Decision-blocking reasons' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Pattern participant evidence' })).not.toBeInTheDocument();
    expect(breakdown).not.toHaveTextContent('Deferred dimensions');
  });

  it('renders INSUFFICIENT_DATA distinctly from UNQUALIFIED in mixed pattern results', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [
        unqualifiedPattern,
        {
          ...unqualifiedPattern,
          patternId: 'PATTERN_INSUFFICIENT_1',
          name: 'Incomplete pattern',
          status: 'INSUFFICIENT_DATA' as const,
          decisionBlockingReasons: [{
            kind: 'MISSING_INPUT' as const,
            reason: 'Condition evidence was unavailable.'
          }]
        }
      ]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    const breakdown = screen.getByRole('list', { name: 'Pattern qualification breakdown' });
    expect(breakdown).toHaveTextContent('Unqualified');
    expect(breakdown).toHaveTextContent('Insufficient data');
    expect(breakdown.children).toHaveLength(2);
  });

  it('hides the pattern qualification section when legacy records omit the projection', () => {
    const profession = selectCareerViewModel(createProductAnalysis()).profession;
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.queryByRole('list', { name: 'Pattern qualification breakdown' })).not.toBeInTheDocument();
  });

  it('renders pattern qualification labels and evidence in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        status: 'INSUFFICIENT_DATA' as const,
        decisionBlockingReasons: [{
          kind: 'MISSING_INPUT' as const,
          reason: 'Condition evidence was unavailable.'
        }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const breakdown = screen.getByRole('list', { name: 'पैटर्न योग्यता विवरण' });
    expect(screen.getByRole('heading', { name: 'पैटर्न योग्यता विवरण' })).toBeInTheDocument();
    expect(breakdown).toHaveTextContent('अपर्याप्त डेटा');
    expect(breakdown).toHaveTextContent('अनुपलब्ध इनपुट');
    expect(breakdown).toHaveTextContent('बृहस्पति — प्राथमिक प्रासंगिकता, कमज़ोर स्थिति (पूर्ण आकलन)');
    expect(breakdown).toHaveTextContent('नकारात्मक कारक: दहन, पाप प्रभाव का दबाव');
  });

  it('renders all decisive pattern reasons without treating partial assessment as a disqualifier', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [
          { ...unqualifiedPattern.participants[0]!, planet: Planet.JUPITER, conditionAssessment: 'FULL' as const, condition: 'WEAK' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.MARS, conditionAssessment: 'FULL' as const, sourceCondition: 'AFFLICTED' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.SATURN, conditionAssessment: 'PARTIAL' as const, condition: 'WEAK' as const }
        ],
        dimensions: { careerRelevance: 'NEUTRAL' as const },
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: ['establishing-relationship-1'],
          explanation: 'Service-to-Profession-to-Gains requires both 6→10 and 10→11 establishing relationships. Neither found.',
          disposition: 'ADVERSE' as const
        }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(reasons).toHaveTextContent('Mars has a fully assessed afflicted condition, which weighs against this pattern.');
    expect(reasons).toHaveTextContent('Career relevance is neutral.');
    expect(reasons).toHaveTextContent('Structural evidence: Service-to-Profession-to-Gains requires both 6→10 and 10→11 establishing relationships. Neither found.');
    expect(reasons).not.toHaveTextContent('No establishing structural relationships were identified.');
    expect(reasons).not.toHaveTextContent('Saturn');
    expect(screen.getByRole('list', { name: 'Pattern participant evidence' })).toHaveTextContent('Saturn');
  });

  it('does not present neutral relevance as a disqualifier for insufficient data', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        status: 'INSUFFICIENT_DATA' as const,
        dimensions: { careerRelevance: 'NEUTRAL' as const },
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: [],
          explanation: 'No establishing relationships.',
          disposition: 'ADVERSE' as const
        }],
        decisionBlockingReasons: [{ kind: 'MISSING_INPUT' as const, reason: 'Missing condition data.' }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('Inputs are insufficient to complete this pattern assessment.');
    expect(reasons).not.toHaveTextContent('Career relevance is neutral.');
    expect(reasons).not.toHaveTextContent('fully assessed weak condition');
    expect(reasons).not.toHaveTextContent('No establishing relationships.');
    expect(reasons.children).toHaveLength(1);
  });

  it('does not show structural evidence as adverse alongside a fully assessed weak participant', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [{
          ...unqualifiedPattern.participants[0]!,
          condition: 'WEAK' as const,
          conditionAssessment: 'FULL' as const
        }],
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: ['relationship-1'],
          explanation: 'A required structural relationship is present.',
          disposition: 'SUPPORTIVE' as const
        }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(reasons).not.toHaveTextContent('Structural evidence:');
    expect(reasons.children).toHaveLength(1);
  });

  it('does not infer structural disposition for legacy evidence without a disposition', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [],
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: [],
          explanation: 'No establishing relationships.'
        }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    expect(screen.queryByRole('list', { name: 'Pattern qualification reasons' })).not.toBeInTheDocument();
  });

  it('lists only fully assessed weak participants for an unqualified pattern', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [
          { ...unqualifiedPattern.participants[0]!, planet: Planet.JUPITER, condition: 'WEAK' as const, conditionAssessment: 'FULL' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.SATURN, condition: 'WEAK' as const, conditionAssessment: 'PARTIAL' as const }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(reasons).not.toHaveTextContent('Saturn');
  });

  it('renders insufficient inputs only for INSUFFICIENT_DATA patterns', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [
        {
          ...unqualifiedPattern,
          patternId: 'UNQUALIFIED_WITH_REASON',
          decisionBlockingReasons: [{ kind: 'MISSING_INPUT' as const, reason: 'Internal reason prose' }]
        },
        {
          ...unqualifiedPattern,
          patternId: 'INSUFFICIENT_WITH_REASON',
          status: 'INSUFFICIENT_DATA' as const,
          decisionBlockingReasons: [{ kind: 'MISSING_INPUT' as const, reason: 'Internal reason prose' }]
        }
      ]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    const breakdown = screen.getByRole('list', { name: 'Pattern qualification breakdown' });
    expect(within(breakdown.children[0] as HTMLElement).queryByText('Inputs are insufficient to complete this pattern assessment.')).not.toBeInTheDocument();
    expect(within(breakdown.children[1] as HTMLElement).getByText('Inputs are insufficient to complete this pattern assessment.')).toBeInTheDocument();
  });

  it('deduplicates classification and pattern name after trim and case normalization', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{ ...unqualifiedPattern, name: '  CAREER-HOUSE NETWORK  ' }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    expect(screen.getByRole('heading', { name: 'Career-house network' })).toBeInTheDocument();
  });

  it('localizes decisive reasons in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        dimensions: { careerRelevance: 'NEUTRAL' as const },
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: ['establishing-relationship-1'],
          explanation: 'Missing: 10→11',
          disposition: 'ADVERSE' as const
        }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);
    const reasons = screen.getByRole('list', { name: 'पैटर्न योग्यता के कारण' });
    expect(reasons).toHaveTextContent('करियर प्रासंगिकता तटस्थ है।');
    expect(reasons).toHaveTextContent('बृहस्पति की स्थिति का पूर्ण आकलन कमजोर है, जो इस पैटर्न के विरुद्ध जाता है।');
    expect(reasons).toHaveTextContent('संरचनात्मक साक्ष्य: Missing: 10→11');
  });

  it('prefers typed decision reasons and separates contributing observations', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        dimensions: { careerRelevance: 'NEUTRAL' as const },
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: ['establishing-relationship-1'],
          explanation: 'Structural evidence was adverse.',
          disposition: 'ADVERSE' as const
        }],
        decisionReasonCodes: [
          { code: 'NO_ESTABLISHING_RELATIONSHIPS', role: 'DECISIVE' as const },
          { code: 'FULLY_ASSESSED_WEAK_PARTICIPANT', role: 'CONTRIBUTING' as const, detail: Planet.JUPITER }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('No establishing structural relationships were found.');
    expect(reasons).not.toHaveTextContent('Career relevance is neutral.');
    expect(reasons).not.toHaveTextContent('Structural evidence was adverse.');
    expect(reasons.children).toHaveLength(1);
    expect(reasons).not.toHaveTextContent('Jupiter');
    const observations = screen.getByRole('list', { name: 'Related observations' });
    expect(observations).toHaveTextContent('Jupiter has a fully assessed weak or afflicted condition.');
    expect(observations.children).toHaveLength(1);
  });

  it('treats a present empty decision code list as authoritative', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        dimensions: { careerRelevance: 'NEUTRAL' as const },
        policyEvidence: [{
          sourceType: 'STRUCTURAL_RELATIONSHIP',
          dimension: 'structuralStrength',
          relationshipIds: [],
          explanation: 'No establishing relationships.',
          disposition: 'ADVERSE' as const
        }],
        decisionReasonCodes: []
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.queryByRole('list', { name: 'Pattern qualification reasons' })).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Related observations' })).not.toBeInTheDocument();
  });

  it('shows generic localized copy for unknown future reason codes', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        decisionReasonCodes: [{ code: 'FUTURE_REASON_CODE', role: 'DECISIVE' as const }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('A qualification reason was recorded but could not be described.');
    expect(reasons).not.toHaveTextContent('FUTURE_REASON_CODE');
  });

  it('deduplicates typed reasons by code and detail', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        decisionReasonCodes: [
          { code: 'FULLY_ASSESSED_WEAK_PARTICIPANT', role: 'DECISIVE' as const, detail: Planet.JUPITER },
          { code: 'FULLY_ASSESSED_WEAK_PARTICIPANT', role: 'DECISIVE' as const, detail: Planet.JUPITER },
          { code: 'FULLY_ASSESSED_WEAK_PARTICIPANT', role: 'DECISIVE' as const, detail: Planet.SATURN }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons.children).toHaveLength(2);
    expect(reasons).toHaveTextContent('Jupiter has a fully assessed weak or afflicted condition.');
    expect(reasons).toHaveTextContent('Saturn has a fully assessed weak or afflicted condition.');
  });

  it('localizes typed decisive reasons and related observations in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [],
        decisionReasonCodes: [
          { code: 'NO_ESTABLISHING_RELATIONSHIPS', role: 'DECISIVE' as const },
          { code: 'NEUTRAL_CAREER_RELEVANCE', role: 'CONTRIBUTING' as const },
          { code: 'FUTURE_REASON_CODE', role: 'DECISIVE' as const }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByRole('list', { name: 'पैटर्न योग्यता के कारण' }))
      .toHaveTextContent('कोई स्थापित करने वाला संरचनात्मक संबंध नहीं मिला।');
    expect(screen.getByRole('heading', { name: 'संबंधित अवलोकन' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'संबंधित अवलोकन' }))
      .toHaveTextContent('करियर प्रासंगिकता तटस्थ है।');
    expect(screen.getByRole('list', { name: 'पैटर्न योग्यता के कारण' }))
      .toHaveTextContent('योग्यता का कारण दर्ज है, लेकिन उसका विवरण उपलब्ध नहीं है।');
  });

  it.each([
    ['en', 'No establishing structural relationships were found.'],
    ['hi', 'कोई स्थापित करने वाला संरचनात्मक संबंध नहीं मिला।']
  ] as const)('shows structural evidence reasons as findings in %s', async (language, expected) => {
    await i18n.changeLanguage(language);
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        decisionReasonCodes: [{ code: 'NO_ESTABLISHING_RELATIONSHIPS', role: 'DECISIVE' as const }]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText('NO_ESTABLISHING_RELATIONSHIPS')).not.toBeInTheDocument();
  });

  it.each([
    ['en', 'Jupiter has a fully assessed weak condition, which weighs against this pattern.'],
    ['hi', 'बृहस्पति की स्थिति का पूर्ण आकलन कमजोर है, जो इस पैटर्न के विरुद्ध जाता है।']
  ] as const)('presents only fully assessed weak participants as adverse in %s', async (language, expected) => {
    await i18n.changeLanguage(language);
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [
          { ...unqualifiedPattern.participants[0]!, planet: Planet.JUPITER, condition: 'WEAK' as const, conditionAssessment: 'FULL' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.SATURN, condition: 'WEAK' as const, conditionAssessment: 'PARTIAL' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.MARS, condition: 'UNAVAILABLE' as const, sourceCondition: 'AFFLICTED' as const, conditionAssessment: 'UNAVAILABLE' as const }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText(/Saturn|Mars|शनि|मंगल/)).not.toBeInTheDocument();
  });

  it.each([
    ['en', 'A required input is missing.', 'Inputs are insufficient to complete this pattern assessment.'],
    ['hi', 'आवश्यक इनपुट अनुपलब्ध है।', 'इस पैटर्न का आकलन पूरा करने के लिए इनपुट अपर्याप्त हैं।']
  ] as const)('describes unavailable and incomplete assessments without adverse wording in %s', async (language, missingInput, incompleteAssessment) => {
    await i18n.changeLanguage(language);
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [
          { ...unqualifiedPattern.participants[0]!, planet: Planet.SATURN, condition: 'WEAK' as const, conditionAssessment: 'PARTIAL' as const },
          { ...unqualifiedPattern.participants[0]!, planet: Planet.MARS, condition: 'UNAVAILABLE' as const, sourceCondition: 'AFFLICTED' as const, conditionAssessment: 'UNAVAILABLE' as const }
        ],
        decisionReasonCodes: [
          { code: 'MISSING_INPUT', role: 'DECISIVE' as const },
          { code: 'INSUFFICIENT_INPUTS', role: 'CONTRIBUTING' as const }
        ]
      }]
    };
    const { container } = render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(missingInput)).toBeInTheDocument();
    expect(screen.getByText(incompleteAssessment)).toBeInTheDocument();
    expect(container).not.toHaveTextContent(/weighs against this pattern|इस पैटर्न के विरुद्ध जाता है/);
    expect(container).not.toHaveTextContent('Saturn');
    expect(container).not.toHaveTextContent('Mars');
  });

  it.each([
    ['en', 'No establishing structural relationships were found.', 'Career relevance is neutral.'],
    ['hi', 'कोई स्थापित करने वाला संरचनात्मक संबंध नहीं मिला।', 'करियर प्रासंगिकता तटस्थ है।']
  ] as const)('keeps contributing reasons separate from decisive reasons in %s', async (language, decisive, contributing) => {
    await i18n.changeLanguage(language);
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [{
        ...unqualifiedPattern,
        participants: [],
        decisionReasonCodes: [
          { code: 'NO_ESTABLISHING_RELATIONSHIPS', role: 'DECISIVE' as const },
          { code: 'NEUTRAL_CAREER_RELEVANCE', role: 'CONTRIBUTING' as const }
        ]
      }]
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    const reasonList = screen.getByRole('list', {
      name: language === 'en' ? 'Pattern qualification reasons' : 'पैटर्न योग्यता के कारण'
    });
    const observationList = screen.getByRole('list', {
      name: language === 'en' ? 'Related observations' : 'संबंधित अवलोकन'
    });
    expect(reasonList).toHaveTextContent(decisive);
    expect(reasonList).not.toHaveTextContent(contributing);
    expect(observationList).toHaveTextContent(contributing);
    expect(observationList).not.toHaveTextContent(decisive);
  });

  it('hides the stage funnel when legacy records omit stage counts', () => {
    const profession = selectCareerViewModel(createProductAnalysis()).profession;
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.queryByRole('list', { name: 'Profession analysis stages' })).not.toBeInTheDocument();
  });

  it.each([
    ['negative count', { ...engineStageCounts, matchedRules: -1 }],
    ['fractional count', { ...engineStageCounts, generatedCandidates: 1.5 }],
    ['inconsistent D10 totals', { ...engineStageCounts, d10RemovedCandidates: 0 }],
    ['incomplete counts', {
      inputExpressions: 8,
      matchedRules: 5,
      generatedCandidates: 4,
      d10QualifiedCandidates: 3,
      d10RemovedCandidates: 1,
      rankingEligibleCandidates: 2
    }]
  ])('hides the stage funnel for %s', (_description, stageCounts) => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: stageCounts as NonNullable<CareerProfessionViewModel['stageCounts']>
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.queryByRole('list', { name: 'Profession analysis stages' })).not.toBeInTheDocument();
  });

  it.each([
    [
      { ...engineStageCounts, matchedRules: 0 },
      'No profession rule matched the resolved expressions.'
    ],
    [
      {
        ...engineStageCounts,
        generatedCandidates: 0,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      },
      'Rules matched, but no profession candidates were generated.'
    ],
    [
      {
        ...engineStageCounts,
        generatedCandidates: 4,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 4,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      },
      'Candidates were generated, but none were retained after D10 processing.'
    ],
    [
      {
        ...engineStageCounts,
        d10QualifiedCandidates: 3,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      },
      'Candidates were retained after D10 processing, but none met the full evidence-linkage requirement for ranking'
    ]
  ])('explains the pipeline stage without changing status for %s', (stageCounts, expectedExplanation) => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: stageCounts as NonNullable<CareerProfessionViewModel['stageCounts']>
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(new RegExp(expectedExplanation))).toBeInTheDocument();
    expect(screen.getByText(/This is not a negative career prediction/)).toBeInTheDocument();
  });

  it('prefers a specific downstream explanation to the zero-mechanism fallback', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      status: 'INSUFFICIENT_DATA' as const,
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
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      },
      stageCounts: { ...engineStageCounts, matchedRules: 0 }
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(/No profession rule matched the resolved expressions/)).toBeInTheDocument();
    expect(screen.queryByText(/No resolved career mechanisms were available/)).not.toBeInTheDocument();
  });

  it.each([
    ['missing inputs', ['domainEvidence'], []],
    ['missing-input diagnostic', [], ['PROFESSION_INPUTS_MISSING']]
  ])('uses the generic explanation for %s but keeps factual stage counts', (_case, missingInputs, diagnostics) => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      missingInputs,
      diagnostics,
      stageCounts: { ...engineStageCounts, matchedRules: 0 }
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByText(profession.statusCopy.explanation)).toBeInTheDocument();
    expect(screen.queryByText(/No profession rule matched the resolved expressions/)).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Profession analysis stages' })).toBeInTheDocument();
  });

  it('explains that zero expressions prevented profession rules from being evaluated', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: {
        inputExpressions: 0,
        matchedRules: 0,
        generatedCandidates: 0,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} />);

    expect(screen.getByText(/No career expressions were produced upstream, so the profession engine had no inputs to evaluate/))
      .toBeInTheDocument();
  });

  it('renders upstream coverage counts when no expressions reached the profession engine', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: {
        inputExpressions: 0,
        matchedRules: 0,
        generatedCandidates: 0,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      },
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
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByText(
      'Upstream coverage: 2 patterns detected → 1 qualified → 1 eligible → 0 mechanisms resolved → 0 expressions.'
    )).toBeInTheDocument();
  });

  it('allows matched-rule counts to exceed input-expression counts', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: { ...engineStageCounts, inputExpressions: 2 }
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    expect(screen.getByRole('list', { name: 'Profession analysis stages' })).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('localizes all funnel labels and stage explanations in Hindi', async () => {
    await i18n.changeLanguage('hi');
    const makeProfession = (stageCounts: NonNullable<CareerProfessionViewModel['stageCounts']>) => ({
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts
    });
    const profession = makeProfession({ ...engineStageCounts, matchedRules: 0 });
    const { rerender } = render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const funnel = screen.getByRole('list', { name: 'व्यवसाय विश्लेषण के चरण' });
    expect(funnel).toHaveTextContent('इनपुट अभिव्यक्तियाँ');
    expect(funnel).toHaveTextContent('मेल खाने वाले नियम');
    expect(funnel).toHaveTextContent('बनाए गए उम्मीदवार');
    expect(funnel).toHaveTextContent('D10 के बाद रखे गए उम्मीदवार');
    expect(funnel).toHaveTextContent('D10 से हटाए गए');
    expect(funnel).toHaveTextContent('क्रम निर्धारण के योग्य');
    expect(funnel).toHaveTextContent('क्रमबद्ध');
    expect(screen.getByRole('heading', { name: 'व्यवसाय इंजन के चरणों की गणना' })).toBeInTheDocument();
    expect(screen.getByText(/समाधान की गई अभिव्यक्तियों से कोई व्यवसाय नियम मेल नहीं खाया/)).toBeInTheDocument();
    expect(screen.getByText(/यह नकारात्मक करियर पूर्वानुमान नहीं है/)).toBeInTheDocument();

    rerender(<CareerProfessionStatusSection profession={makeProfession({
      ...engineStageCounts,
      generatedCandidates: 0,
      d10QualifiedCandidates: 0,
      d10RemovedCandidates: 0,
      rankingEligibleCandidates: 0,
      rankedCandidates: 0
    })} displayMode="TECHNICAL" />);
    expect(screen.getByText(/नियम मेल खाए, लेकिन कोई व्यवसाय उम्मीदवार नहीं बना/)).toBeInTheDocument();
    expect(screen.getByText(/यह नकारात्मक करियर पूर्वानुमान नहीं है/)).toBeInTheDocument();

    rerender(<CareerProfessionStatusSection profession={makeProfession({
      ...engineStageCounts,
      generatedCandidates: 4,
      d10QualifiedCandidates: 0,
      d10RemovedCandidates: 4,
      rankingEligibleCandidates: 0,
      rankedCandidates: 0
    })} displayMode="TECHNICAL" />);
    expect(screen.getByText(/उम्मीदवार बने, लेकिन कोई भी D10 योग्यता में सफल नहीं हुआ/)).toBeInTheDocument();
    expect(screen.getByText(/यह नकारात्मक करियर पूर्वानुमान नहीं है/)).toBeInTheDocument();

    rerender(<CareerProfessionStatusSection profession={makeProfession({
      ...engineStageCounts,
      rankingEligibleCandidates: 0,
      rankedCandidates: 0
    })} displayMode="TECHNICAL" />);
    expect(screen.getByText(/क्रम निर्धारण के लिए पूर्ण साक्ष्य-संबंध आवश्यकता पूरी नहीं कर सका/)).toBeInTheDocument();
    expect(screen.getByText(/यह नकारात्मक करियर पूर्वानुमान नहीं है/)).toBeInTheDocument();

    rerender(<CareerProfessionStatusSection profession={{
      ...makeProfession({
        inputExpressions: 0,
        matchedRules: 0,
        generatedCandidates: 0,
        d10QualifiedCandidates: 0,
        d10RemovedCandidates: 0,
        rankingEligibleCandidates: 0,
        rankedCandidates: 0
      }),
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
        roleAssignmentSkippedPatternCount: 0,
        resolvedMechanismCount: 0,
        networkResolutionStatus: 'RESOLVED' as const,
        expressionCount: 0,
        expressionsWithEvidenceCount: 0,
        evidenceCount: 0,
        evidenceWithPlanetAttributionCount: 0
      }
    }} displayMode="TECHNICAL" />);
    expect(screen.getByText(/ऊपरी चरण में कोई करियर अभिव्यक्ति नहीं बनी/)).toBeInTheDocument();
    expect(screen.getByText(
      'पूर्ववर्ती कवरेज: 2 पैटर्न मिले → 1 योग्य → 1 पात्र → 0 तंत्र हल हुए → 0 अभिव्यक्तियाँ।'
    )).toBeInTheDocument();
  });

  it('maps an unmapped decision code to UNKNOWN and renders only generic localized copy', async () => {
    const unknownCode = 'ZZZ_FUTURE_UNMAPPED_REASON_CODE';
    const pattern: ProductCareerPatternQualification = {
      ...unqualifiedPattern,
      decisionReasonCodes: [{ code: unknownCode, role: 'DECISIVE' as const }]
    };
    const reasons = selectPatternQualificationReasons(pattern);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]?.category).toBe('UNKNOWN');
    expect(reasons[0]?.role).toBe('DECISIVE');

    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [pattern]
    };
    const { rerender } = render(
      <CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />
    );

    expect(screen.getByText('A qualification reason was recorded but could not be described.')).toBeInTheDocument();
    expect(screen.queryByText(unknownCode)).not.toBeInTheDocument();

    await i18n.changeLanguage('hi');
    rerender(<CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />);

    expect(screen.getByText('योग्यता का कारण दर्ज है, लेकिन उसका विवरण उपलब्ध नहीं है।')).toBeInTheDocument();
    expect(screen.queryByText(unknownCode)).not.toBeInTheDocument();
  });

  it('keeps participant identifiers and technical tokens out of findings output', () => {
    const tokens = {
      evidenceId: 'EVT-TOKEN-7F3A-9Q',
      sourceId: 'SRC-TOKEN-2B8D-4K',
      occurrenceId: 'OCC-TOKEN-ALPHA-11',
      rootIdentityKey: 'ROOT-TOKEN-IDENT-77'
    };
    const pattern: ProductCareerPatternQualification = {
      ...unqualifiedPattern,
      participants: [{
        ...unqualifiedPattern.participants[0]!,
        planet: Planet.JUPITER,
        condition: 'WEAK' as const,
        sourceCondition: 'WEAK' as const,
        conditionAssessment: 'FULL' as const,
        evidenceIds: [tokens.evidenceId],
        sourceId: tokens.sourceId,
        occurrenceId: tokens.occurrenceId,
        rootIdentityKey: tokens.rootIdentityKey
      } as unknown as ProductCareerPatternQualificationParticipant]
    };
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [pattern]
    };
    const { container } = render(
      <CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />
    );

    expect(screen.getByRole('list', { name: 'Pattern qualification reasons' }))
      .toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    for (const token of Object.values(tokens)) {
      expect(screen.queryByText(token)).not.toBeInTheDocument();
      expect(container.textContent).not.toContain(token);
    }
  });

  it('names a participant as adverse only for FULL assessment with WEAK or AFFLICTED condition', () => {
    const pattern: ProductCareerPatternQualification = {
      ...unqualifiedPattern,
      participants: [
        { ...unqualifiedPattern.participants[0]!, planet: Planet.JUPITER, condition: 'WEAK' as const, conditionAssessment: 'FULL' as const },
        { ...unqualifiedPattern.participants[0]!, planet: Planet.MARS, condition: 'UNAVAILABLE' as const, sourceCondition: 'AFFLICTED' as const, conditionAssessment: 'FULL' as const },
        { ...unqualifiedPattern.participants[0]!, planet: Planet.SATURN, condition: 'WEAK' as const, conditionAssessment: 'PARTIAL' as const },
        { ...unqualifiedPattern.participants[0]!, planet: Planet.VENUS, condition: 'UNAVAILABLE' as const, conditionAssessment: 'UNAVAILABLE' as const }
      ]
    };
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      patternQualifications: [pattern]
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="FINDINGS" />);

    const reasons = screen.getByRole('list', { name: 'Pattern qualification reasons' });
    expect(reasons).toHaveTextContent('Jupiter has a fully assessed weak condition, which weighs against this pattern.');
    expect(reasons).toHaveTextContent('Mars has a fully assessed afflicted condition, which weighs against this pattern.');
    expect(reasons.children).toHaveLength(2);
    expect(reasons).not.toHaveTextContent('Saturn');
    expect(reasons).not.toHaveTextContent('Venus');
    expect(screen.queryByText(/Saturn|Venus/)).not.toBeInTheDocument();
  });
});

  it('renders deterministic profession-family rank, score, confidence, reasons, and counter-evidence', () => {
    const base = selectCareerViewModel(createProductAnalysis()).profession;
    const profession = {
      ...base,
      ranking: {
        policyVersion: 'B04-PROFESSION-RANKING-v1' as const,
        status: 'PARTIAL' as const,
        diagnostics: ['D10_QUALIFICATION_PARTIAL'],
        rankedCandidates: [{
          candidateId: 'PROFESSION:TECHNOLOGY:TECHNICAL_LEADERSHIP',
          domain: 'TECHNOLOGY',
          family: 'TECHNICAL_LEADERSHIP',
          rank: 1,
          score: 14,
          scoreContributions: [{
            referenceType: 'PROFESSION_RULE' as const,
            referenceId: 'RULE_TECHNICAL_LEADERSHIP',
            direction: 'SUPPORT' as const,
            points: 8,
            explanation: 'The profession rule contributes +8 base points.'
          }, {
            referenceType: 'DOMAIN_EVIDENCE' as const,
            referenceId: 'occ-d1-1',
            direction: 'SUPPORT' as const,
            points: 6,
            explanation: 'Strong evidence × priority 2 contributes +6 points.'
          }, {
            referenceType: 'D10_QUALIFICATION' as const,
            referenceId: 'occ-d10-1',
            direction: 'NEUTRAL' as const,
            points: 0,
            explanation: 'Mixed D10 does not change the score.'
          }],
          confidence: 'MEDIUM' as const,
          confidenceReasons: ['Root evidence is present; D10 is partial.'],
          evidenceCoverage: {
            status: 'COMPLETE' as const,
            occurrenceCount: 2,
            semanticIdentityCount: 2,
            rootIdentityCount: 2,
            linkedSourceCount: 1
          },
          supportingCandidateIds: ['candidate-pattern-1'],
          ruleIds: ['RULE_PROFESSION_TECHNICAL_LEADERSHIP'],
          supportingEvidenceOccurrenceIds: ['occ-d1-1'],
          d10EvidenceOccurrenceIds: ['occ-d10-1'],
          d10Direction: 'MIXED' as const,
          counterEvidenceOccurrenceIds: ['occ-d1-challenge'],
          semanticIdentityKeys: ['identity-d1-1'],
          rootIdentityKeys: ['root-d1-1'],
          d10Status: 'PARTIAL' as const,
          reasons: ['D1-derived expression establishes this broad family.'],
          counterEvidenceReasons: ['D10 mixed evidence constrains expression.'],
          alternativeExplanation: 'Primary-ranked broad profession-family candidate.'
        }]
      }
    };

    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);

    const ranking = screen.getByRole('list', { name: 'Ranked profession families' });
    expect(ranking).toHaveTextContent('#1 · Technology / Technical leadership');
    expect(ranking).toHaveTextContent('14 policy points · Confidence: Medium Confidence');
    expect(screen.getByRole('list', { name: 'Score contributions for Technology Technical leadership' }))
      .toHaveTextContent('Strong evidence × priority 2 contributes +6 points.');
    expect(ranking).toHaveTextContent('D10: Partial (Mixed)');
    expect(ranking).toHaveTextContent('D1-derived expression establishes this broad family.');
    expect(ranking).toHaveTextContent('D10 mixed evidence constrains expression.');
    expect(ranking).toHaveTextContent('occ-d10-1');
    const diagnostics = screen.getByRole('list', { name: 'Profession ranking diagnostics' });
    expect(diagnostics).toHaveTextContent('D10 qualification is partial');
    expect(diagnostics.querySelector('li')).toHaveAttribute('title', 'D10_QUALIFICATION_PARTIAL');
  });

describe('CAREER-FIX-04 truthful stage counts', () => {
  it('shows retained candidates, actual D10 qualification and global promotion independently', () => {
    const profession = {
      ...selectCareerViewModel(createProductAnalysis()).profession,
      stageCounts: {
        inputExpressions: 4, examinedExpressions: 4, matchedRules: 1, generatedCandidates: 1,
        deduplicatedCandidates: 0, d10ProcessedCandidates: 1, retainedCandidates: 1,
        d10QualifiedCandidates: 0, d10RemovedCandidates: 0, uniqueCandidateFamilies: 1,
        rankingEligibleCandidates: 1, promotedCandidates: 0, rankedUniqueFamilies: 0, rankedCandidates: 0
      }
    };
    render(<CareerProfessionStatusSection profession={profession} displayMode="TECHNICAL" />);
    const funnel = screen.getByRole('list', { name: 'Profession analysis stages' });
    expect(funnel).toHaveTextContent('Candidates processed by D10');
    expect(funnel).toHaveTextContent('Candidates retained after D101');
    expect(funnel).toHaveTextContent('D10-qualified0');
    expect(funnel).toHaveTextContent('Source candidates represented in ranking0');
    expect(funnel).toHaveTextContent('Unique ranked families0');
  });
});
