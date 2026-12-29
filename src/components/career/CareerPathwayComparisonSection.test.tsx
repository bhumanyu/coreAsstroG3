import { analyzeCareerNatalPathways } from '../../domain/career/careerPathway/careerNatalPathwayEngine';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { CareerPathwayComparisonSection } from './CareerPathwayComparisonSection';
import { CareerNatalPathwaySection } from './CareerNatalPathwaySection';
import type { ProductCareerPathwayAnalysis } from '../../product/analysis/productAnalysisTypes';
import i18n from '../../i18n/i18n';

function makePathway(): ProductCareerPathwayAnalysis {
  const candidate = (candidateId: string, qualification: 'SUPPORTED_CANDIDATE' | 'CONDITIONALLY_SUPPORTED_CANDIDATE') => ({
    candidateId,
    qualification,
    sourceEventId: 'event-' + candidateId,
    opportunityId: 'opportunity-' + candidateId,
    activationId: 'activation-' + candidateId,
    timing: { type: 'UNTIMED' as const },
    supportingEvidenceOccurrenceIds: ['evidence-' + candidateId],
    ruleIds: ['rule-' + candidateId],
    counterEvidenceOccurrenceIds: [],
    counterIndicationSeverity: 'NONE' as const
  });
  return {
    reasoningVersion: 'B05',
    methodVersion: 'B05-DUAL-POTENTIAL-v1',
    sourceReasoningVersion: 'B02',
    sourceMethodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
    status: 'AVAILABLE',
    verdict: 'DUAL_POTENTIAL',
    employment: {
      mode: 'EMPLOYMENT_SERVICE',
      status: 'SUPPORTED_CANDIDATE',
      candidates: [candidate('employment-1', 'SUPPORTED_CANDIDATE')],
      candidateCount: 1,
      supportedCandidateCount: 1,
      conditionalCandidateCount: 0,
      supportingEvidenceOccurrenceIds: ['evidence-employment-1'],
      ruleIds: ['rule-employment-1'],
      counterEvidenceOccurrenceIds: [],
      practicalExecution: 'NOT_ASSESSED',
      financialReadiness: 'NOT_ASSESSED',
      personalPreference: 'NOT_ASSESSED'
    },
    independent: {
      mode: 'INDEPENDENT_BUSINESS',
      status: 'SUPPORTED_CANDIDATE',
      candidates: [candidate('business-1', 'SUPPORTED_CANDIDATE')],
      candidateCount: 1,
      supportedCandidateCount: 1,
      conditionalCandidateCount: 0,
      supportingEvidenceOccurrenceIds: ['evidence-business-1'],
      ruleIds: ['rule-business-1'],
      counterEvidenceOccurrenceIds: [],
      practicalExecution: 'NOT_ASSESSED',
      financialReadiness: 'NOT_ASSESSED',
      personalPreference: 'NOT_ASSESSED'
    },
    otherCareerCandidateCount: 0,
    confidence: { status: 'NOT_ASSESSED', reason: 'No suitability score is defined.' },
    guaranteedOutcomeAvailable: false,
    numericProbabilityAvailable: false,
    suitabilityAvailable: false,
    diagnostics: [],
    statement: 'Both explicit B02 pathway candidate types are present.',
    limitations: ['This is not a suitability assessment.']
  };
}

describe('CareerPathwayComparisonSection', () => {
  it('renders natal source status even when B02/B05 is absent', () => {
    render(<CareerPathwayComparisonSection natalPathways={analyzeCareerNatalPathways({})} />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(region).getByText('Natal work-arrangement indicators (D1)')).toBeInTheDocument();
    expect(within(region).getByText('Corporate / salaried employment')).toBeInTheDocument();
    expect(within(region).getByText('Business ownership')).toBeInTheDocument();
    expect(within(region).getByText(/No natal arrangement qualification rule is approved/)).toBeInTheDocument();
    expect(within(region).getByText(/no canonical B02 outcome analysis is attached/i)).toBeInTheDocument();
    expect(region).not.toHaveTextContent('NATAL_PATHWAY_FOUNDATION_UNAVAILABLE');
  });

  it('retains a natal hypothesis with partial linkage in findings, technical mode and compact Insights', () => {
    const base = analyzeCareerNatalPathways({});
    const natal = {
      ...base, sourceCoverage: 'PARTIAL' as const,
      modes: base.modes.map(mode => mode.mode === 'EMPLOYMENT_SERVICE' ? {
        ...mode, status: 'HYPOTHESIS_IDENTIFIED' as const, reason: 'NATAL_INDICATOR_ONLY' as const,
        sourceLinkageStatus: 'PARTIAL' as const,
        evidence: [{
          mechanismCandidateId: 'natal-c7-fixture', mechanismType: 'SERVICE_EMPLOYMENT' as const,
          patternId: 'natal-c4-fixture', patternIdentityKey: 'pattern-identity-fixture',
          patternQualificationStatus: 'INSUFFICIENT_DATA' as const, role: 'HYPOTHESIS_CONTEXT' as const,
          scopedHouseIds: [6], patternHouseIds: [6, 10],
          establishingEvidenceIds: ['natal-evidence-fixture'], structuralEvidenceIds: ['natal-structural-fixture'], establishingRelationshipIds: ['natal-relationship-fixture'],
          patternClassificationEvidenceIds: [], patternClassificationRuleIds: [], participantIds: []
        }]
      } : mode)
    };
    const { rerender } = render(<CareerPathwayComparisonSection natalPathways={natal} />);
    expect(screen.getByText('Unqualified hypothesis')).toBeInTheDocument();
    expect(screen.getByText(/Some sources for this mode could not establish a valid link/)).toBeInTheDocument();
    expect(screen.getByText(/no canonical B02 outcome analysis is attached/i)).toBeInTheDocument();
    expect(screen.queryByText('natal-c7-fixture')).not.toBeInTheDocument();
    rerender(<CareerPathwayComparisonSection natalPathways={natal} displayMode="TECHNICAL" />);
    expect(screen.getByText('natal-c7-fixture')).toBeInTheDocument();
    expect(screen.getByText('natal-evidence-fixture')).toBeInTheDocument();
    expect(screen.getByText('Explicitly accepted establishing evidence IDs')).toBeInTheDocument();
    expect(screen.getByText('Generated structural evidence IDs')).toBeInTheDocument();
    expect(screen.getByText('natal-structural-fixture')).toBeInTheDocument();
    expect(screen.getByText('natal-relationship-fixture')).toBeInTheDocument();
    expect(screen.getByText(/Some sources for this mode could not establish a valid link/)).toBeInTheDocument();
    rerender(<CareerNatalPathwaySection assessment={natal} compact />);
    expect(screen.getByText('Unqualified hypothesis')).toBeInTheDocument();
    expect(screen.getByText(/Some sources for this mode could not establish a valid link/)).toBeInTheDocument();
    expect(screen.queryByText('natal-c7-fixture')).not.toBeInTheDocument();
  });

  it.each(['en', 'hi'] as const)('renders an unresolved-only mode and localized normalization diagnostic (%s)', async language => {
    const base = analyzeCareerNatalPathways({});
    const natal = {
      ...base, sourceCoverage: 'PARTIAL' as const,
      modes: base.modes.map(row => row.mode === 'EMPLOYMENT_SERVICE' ? {
        ...row, sourceLinkageStatus: 'UNRESOLVED' as const, reason: 'SOURCE_LINKAGE_UNRESOLVED' as const
      } : row),
      diagnostics: [...base.diagnostics, {
        code: 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID' as const,
        sourceId: 'bad-id',
        normalizationCode: 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID',
        normalizationEvidenceId: 'source-evidence-fixture'
      }]
    };
    await i18n.changeLanguage(language);
    try {
      const { rerender, unmount } = render(<CareerNatalPathwaySection assessment={natal} compact />);
      expect(screen.getByText(language === 'en' ? 'Employment / service hypothesis' : 'नौकरी / सेवा की परिकल्पना')).toBeInTheDocument();
      expect(screen.getByText(language === 'en'
        ? 'No source for this mode established a valid link. The source linkage is unresolved; no natal indicator is retained.'
        : 'इस कार्य-पथ के किसी भी स्रोत का वैध संबंध स्थापित नहीं हुआ। स्रोत संबंध अनिर्णीत है; कोई जन्मगत संकेत नहीं रखा गया है।')).toBeInTheDocument();
      expect(screen.queryByText(/C8_CONFLICTING_MECHANISM_EVIDENCE_ID/)).not.toBeInTheDocument();
      expect(screen.queryByText(/source-evidence-fixture/)).not.toBeInTheDocument();
      expect(screen.queryByText(/Some sources for this mode could not establish a valid link/)).not.toBeInTheDocument();
      rerender(<CareerNatalPathwaySection assessment={natal} compact technical />);
      expect(screen.getByText(language === 'en'
        ? /Source candidate failed normalization and was excluded/
        : /स्रोत उम्मीदवार का सामान्यीकरण विफल हुआ और उसे हटा दिया गया।/)).toBeInTheDocument();
      expect(screen.getByText(/C8_CONFLICTING_MECHANISM_EVIDENCE_ID/)).toBeInTheDocument();
      expect(screen.getByText(/source-evidence-fixture/)).toBeInTheDocument();
      unmount();
    } finally {
      await i18n.changeLanguage('en');
    }
  });

  it('separates permanent informational methodology notices from source diagnostics', () => {
    const natal = analyzeCareerNatalPathways({});
    render(<CareerPathwayComparisonSection natalPathways={natal} displayMode="TECHNICAL" />);
    const methodNotice = screen.getByText('Arrangement qualification methodology has not been approved.');
    const timingNotice = screen.getByText('Same-pathway timing linkage is not established.');
    const unavailable = screen.getByText('Natal foundation not provided.');
    expect(methodNotice.closest('ul')).toHaveAttribute('aria-label', 'Methodology limitations (informational)');
    expect(timingNotice.closest('ul')).toBe(methodNotice.closest('ul'));
    expect(unavailable.closest('ul')).toHaveAttribute('aria-label', 'Source diagnostics');
    expect(methodNotice.closest('[role="alert"]')).toBeNull();
    expect(timingNotice.closest('[role="alert"]')).toBeNull();
  });

  it('localizes partial linkage and informational methodology notices in Hindi', async () => {
    const base = analyzeCareerNatalPathways({});
    const natal = { ...base, modes: base.modes.map(mode => mode.mode === 'EMPLOYMENT_SERVICE'
      ? { ...mode, sourceLinkageStatus: 'PARTIAL' as const } : mode) };
    await i18n.changeLanguage('hi');
    try {
      render(<CareerNatalPathwaySection assessment={natal} technical />);
      expect(screen.getByText(/इस कार्य-पथ के कुछ स्रोतों का वैध संबंध स्थापित नहीं हुआ/)).toBeInTheDocument();
      expect(screen.getByText('कार्य-व्यवस्था की योग्यता पद्धति अनुमोदित नहीं है।').closest('ul'))
        .toHaveAttribute('aria-label', 'पद्धति की सीमाएँ (सूचनात्मक)');
    } finally {
      await i18n.changeLanguage('en');
    }
  });

  it('keeps timed candidate categories and natal arrangement assessment visibly separate', () => {
    render(<CareerPathwayComparisonSection natalPathways={analyzeCareerNatalPathways({})} pathwayPotential={makePathway()} />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(region).getByText('B05 — Outcome candidate comparison')).toBeInTheDocument();
    expect(within(region).getByText(/category does not prove salary, self-employment or ownership/)).toBeInTheDocument();
    expect(within(region).getByText('Dual potential')).toBeInTheDocument();
    expect(within(region).getByText(/No suitability or comparative winner is determined/)).toBeInTheDocument();
  });

  it('renders the canonical B05 findings without technical identifiers', () => {
    render(<CareerPathwayComparisonSection pathwayPotential={makePathway()} />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(region).getByText('Dual potential')).toBeInTheDocument();
    expect(within(region).getAllByText('Supported candidate').length).toBeGreaterThan(0);
    expect(within(region).getByText(/not a recommendation/i)).toBeInTheDocument();
    expect(within(region).getByText('Practical execution, financial readiness, and personal preference have not been assessed.')).toBeInTheDocument();
    expect(within(region).queryByText('Candidates')).not.toBeInTheDocument();
    expect(region).not.toHaveTextContent('employment-1');
    expect(region).not.toHaveTextContent('rule-employment-1');
  });

  it('describes counter-indications as qualification context in findings', () => {
    const base = makePathway();
    const pathway: ProductCareerPathwayAnalysis = {
      ...base,
      employment: {
        ...base.employment,
        candidates: [{
          ...base.employment.candidates[0]!,
          counterIndicationSeverity: 'HIGH'
        }]
      }
    };
    render(<CareerPathwayComparisonSection pathwayPotential={pathway} />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(region).getByText(
      'Substantial counter-indications qualify this candidate; they do not by themselves make the pathway unsuitable.'
    )).toBeInTheDocument();
    expect(region).not.toHaveTextContent('Counter-evidence severity: High');
  });

  it('uses explanatory fallback copy for an unmapped counter-indication level', () => {
    const base = makePathway();
    const pathway: ProductCareerPathwayAnalysis = {
      ...base,
      employment: {
        ...base.employment,
        candidates: [{
          ...base.employment.candidates[0]!,
          counterIndicationSeverity: 'FUTURE_SEVERITY' as never
        }]
      }
    };
    const { container } = render(<CareerPathwayComparisonSection pathwayPotential={pathway} />);

    expect(container).toHaveTextContent('Counter-indication context is available, but its degree is not described.');
    expect(container).not.toHaveTextContent('FUTURE_SEVERITY');
  });

  it('exposes candidate and evidence references only in technical mode', () => {
    render(<CareerPathwayComparisonSection pathwayPotential={makePathway()} displayMode="TECHNICAL" />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(region).toHaveTextContent('employment-1');
    expect(region).toHaveTextContent('evidence-employment-1');
    expect(region).toHaveTextContent('rule-employment-1');
    expect(region).toHaveTextContent('Candidates1');
    expect(region).toHaveTextContent('Counter-evidence severity: None');
    expect(region).toHaveTextContent('Practical execution: Not assessed');
  });

  it('keeps an absent pathway as NOT_IDENTIFIED rather than unsuitable', () => {
    const pathway = makePathway();
    const { view } = { view: pathway };
    const partial: ProductCareerPathwayAnalysis = {
      ...view,
      verdict: 'EMPLOYMENT_POTENTIAL_IDENTIFIED',
      status: 'AVAILABLE',
      independent: {
        ...view.independent,
        status: 'NOT_IDENTIFIED',
        candidates: [],
        candidateCount: 0,
        supportedCandidateCount: 0,
        conditionalCandidateCount: 0,
        supportingEvidenceOccurrenceIds: [],
        ruleIds: [],
        counterEvidenceOccurrenceIds: []
      },
      statement: 'Employment/service candidate evidence is present. An independent/business candidate is not identified; that absence is not evidence of unsuitability.'
    };
    render(<CareerPathwayComparisonSection pathwayPotential={partial} />);
    const region = screen.getByRole('region', { name: 'Corporate & Independent Pathways' });
    expect(within(region).getByText('Not identified')).toBeInTheDocument();
    expect(within(region).getByText(/absence is not evidence of unsuitability/i)).toBeInTheDocument();
  });

  it('does not infer pathway conclusions when B05 is unavailable', () => {
    render(<CareerPathwayComparisonSection />);
    expect(screen.getByText(/no canonical B02 outcome analysis is attached/i)).toBeInTheDocument();
    expect(screen.getByText(/No verdict is inferred from B04 profession families/)).toBeInTheDocument();
  });

  it.each(['PARTIAL', 'UNRESOLVED', 'INSUFFICIENT_DATA', 'UNAVAILABLE'] as const)(
    'shows incomplete assessment for NOT_IDENTIFIED modes when parent status is %s',
    status => {
      const base = makePathway();
      const pathway: ProductCareerPathwayAnalysis = {
        ...base,
        status,
        employment: { ...base.employment, status: 'NOT_IDENTIFIED', candidates: [], candidateCount: 0 },
        independent: { ...base.independent, status: 'NOT_IDENTIFIED', candidates: [], candidateCount: 0 }
      };
      render(<CareerPathwayComparisonSection pathwayPotential={pathway} />);
      expect(screen.getAllByText('Assessment incomplete')).toHaveLength(2);
      expect(screen.queryByText('Not identified')).not.toBeInTheDocument();
    }
  );

  it('keeps the ordinary NOT_IDENTIFIED label when parent status is AVAILABLE', () => {
    const base = makePathway();
    render(<CareerPathwayComparisonSection pathwayPotential={{
      ...base,
      employment: { ...base.employment, status: 'NOT_IDENTIFIED', candidates: [], candidateCount: 0 }
    }} />);
    expect(screen.getByText('Not identified')).toBeInTheDocument();
    expect(screen.queryByText('Assessment incomplete')).not.toBeInTheDocument();
  });

  it('does not replace supported or conditional mode labels when parent status is partial', () => {
    const base = makePathway();
    render(<CareerPathwayComparisonSection pathwayPotential={{
      ...base,
      status: 'PARTIAL',
      employment: { ...base.employment, status: 'SUPPORTED_CANDIDATE' },
      independent: { ...base.independent, status: 'CONDITIONAL_CANDIDATE' }
    }} />);
    expect(screen.getAllByText('Supported candidate').length).toBeGreaterThan(0);
    expect(screen.getByText('Conditional candidate')).toBeInTheDocument();
    expect(screen.queryByText('Assessment incomplete')).not.toBeInTheDocument();
  });

  it('localizes known diagnostics and safely describes unknown ones without exposing codes', () => {
    const diagnostics = [
      'NATAL_PROMISE_NOT_ESTABLISHED',
      'DASHA_ACTIVATION_NOT_ESTABLISHED',
      'NO_LINKED_P2_09B_OUTCOME_CANDIDATE',
      'EMPLOYMENT_SERVICE_CANDIDATE_NOT_IDENTIFIED',
      'INDEPENDENT_BUSINESS_CANDIDATE_NOT_IDENTIFIED',
      'B02_OUTCOME_ANALYSIS_NOT_PROVIDED',
      'B02_OUTCOME_ANALYSIS_NOT_PROVIDED',
      'C11_FINAL_CONCLUSION_NOT_SUPPORTIVE',
      'P2_09B_CANDIDATE_NOT_PROMOTED_WITHOUT_BOTH_PROMISE_AND_ACTIVATION',
      'UNRECOGNIZED_INTERNAL_CODE',
      'UNRECOGNIZED_INTERNAL_CODE'
    ];
    const { container } = render(<CareerPathwayComparisonSection pathwayPotential={{
      ...makePathway(),
      diagnostics
    }} displayMode="TECHNICAL" />);
    const list = screen.getByRole('list', { name: 'Pathway diagnostics' });
    expect(list).toHaveTextContent('A natal career promise has not been established.');
    expect(list).toHaveTextContent('A linked dasha activation has not been established.');
    expect(list).toHaveTextContent('No linked P2-09B outcome candidate is available.');
    expect(list).toHaveTextContent('No employment or service candidate was identified.');
    expect(list).toHaveTextContent('No independent or business candidate was identified.');
    expect(list).toHaveTextContent('The canonical B02 outcome analysis was not provided.');
    expect(list).toHaveTextContent('The final C11 conclusion does not support promoting this outcome candidate.');
    expect(list).toHaveTextContent('An outcome candidate was not promoted without both natal promise and linked activation.');
    expect(list).toHaveTextContent('A pathway diagnostic was reported but is not yet described.');
    expect(within(list).getAllByText('The canonical B02 outcome analysis was not provided.')).toHaveLength(1);
    expect(within(list).getAllByText('A pathway diagnostic was reported but is not yet described.')).toHaveLength(1);
    expect(container).not.toHaveTextContent('UNRECOGNIZED_INTERNAL_CODE');
  });

  it('renders only valid positive other-candidate counts', () => {
    const base = makePathway();
    const { rerender } = render(<CareerPathwayComparisonSection pathwayPotential={{
      ...base,
      otherCareerCandidateCount: 2,
      diagnostics: ['OTHER_CAREER_CANDIDATE_NOT_CLASSIFIED_TO_EITHER_MODE']
    }} displayMode="TECHNICAL" />);
    expect(screen.getByText('Other career candidates not classified to either pathway: 2.')).toBeInTheDocument();
    expect(screen.getByText('Some career candidates are not classified to either pathway.')).toBeInTheDocument();
    rerender(<CareerPathwayComparisonSection pathwayPotential={{ ...base, otherCareerCandidateCount: 0.5 }} displayMode="TECHNICAL" />);
    expect(screen.queryByText(/Other career candidates not classified/)).not.toBeInTheDocument();
  });

  it('renders legacy persisted pathway records without inventing an other-candidate count', () => {
    const { otherCareerCandidateCount: _count, ...legacyPathway } = makePathway();
    render(<CareerPathwayComparisonSection pathwayPotential={legacyPathway} />);
    expect(screen.queryByText(/Other career candidates not classified/)).not.toBeInTheDocument();
  });

  it('localizes pathway diagnostics in Hindi', async () => {
    await i18n.changeLanguage('hi');
    render(<CareerPathwayComparisonSection pathwayPotential={{
      ...makePathway(),
      diagnostics: ['B02_OUTCOME_ANALYSIS_NOT_PROVIDED', 'UNRECOGNIZED_INTERNAL_CODE']
    }} displayMode="TECHNICAL" />);
    const diagnostics = screen.getByRole('list', { name: 'कार्य-पथ निदान' });
    expect(diagnostics).toHaveTextContent('प्रामाणिक B02 परिणाम विश्लेषण उपलब्ध नहीं कराया गया।');
    expect(diagnostics).toHaveTextContent('कार्य-पथ निदान दिया गया है, लेकिन उसका विवरण उपलब्ध नहीं है।');
    expect(diagnostics).not.toHaveTextContent('UNRECOGNIZED_INTERNAL_CODE');
  });

  it('localizes findings explanations for counter-indications and unassessed conditions in Hindi', async () => {
    const base = makePathway();
    const pathway: ProductCareerPathwayAnalysis = {
      ...base,
      employment: {
        ...base.employment,
        candidates: [{
          ...base.employment.candidates[0]!,
          counterIndicationSeverity: 'HIGH'
        }]
      }
    };
    await i18n.changeLanguage('hi');
    try {
      render(<CareerPathwayComparisonSection pathwayPotential={pathway} />);
      const region = screen.getByRole('region', { name: 'नौकरी और स्वतंत्र कार्य-पथ' });
      expect(region).toHaveTextContent('व्यावहारिक क्रियान्वयन, वित्तीय तैयारी और व्यक्तिगत पसंद का आकलन नहीं किया गया है।');
      expect(region).toHaveTextContent('महत्वपूर्ण विरोधी संकेत इस उम्मीदवार को योग्य बनाते हैं; वे अपने आप में मार्ग को अनुपयुक्त नहीं बनाते।');
    } finally {
      await i18n.changeLanguage('en');
    }
  });
});
