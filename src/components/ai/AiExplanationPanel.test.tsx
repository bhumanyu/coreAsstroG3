import React from 'react';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AiExplanationPanel } from './AiExplanationPanel';
import * as aiModule from '../../ai/browser';
import { calculateHoroscope } from '../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { Planet, type BirthDetails, type Horoscope } from '../../types';
import type { AiExplanationViewModel, AiExplanationErrorViewModel } from '../../ai/browser';
import {
  AI_UNGROUNDED_TEXT_WARNING,
  AI_UNRESOLVED_EVIDENCE_WARNING
} from '../../ai/product/aiExplanationTypes';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import { createDomainInterpretation } from '../../domain/interpretation';
import { createNatalPromise } from '../../domain/interpretation/NatalPromise';
import type { LifeAnalysis } from '../../domain/synthesis';
import { buildLifeAnalysis } from '../../domain/synthesis';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import { resolveDashaInterpretationForAsOf } from '../../engine/dashaInterpretation/resolveDashaForAsOf';
import * as careerModule from '../../domain/career/CareerDomainInterpreterV2';
import * as wealthModule from '../../domain/wealth/WealthDomainInterpreterV2';
import * as temporalModule from '../../core/analysis/resolveAnalysisTemporalState';
import * as synthesisModule from '../../domain/synthesis';
import * as aiContextFactory from '../../ai/context/aiContextFactory';
import i18n from '../../i18n/i18n';
import * as remoteModule from '../../ai/application/RemoteAssistantContext';
import { APPLICATION_CONSENT_VERSION } from '../../ai/application/applicationContract';
import type { ApplicationClient } from '../../ai/application/remoteClient';

vi.mock('../../ai/browser', async () => {
  const actual = await vi.importActual<typeof import('../../ai/browser')>('../../ai/browser');
  return {
    ...actual,
    runAiExplanation: vi.fn()
  };
});

describe('AiExplanationPanel', () => {
  const birthDetails: BirthDetails = CANONICAL_BIRTH_DETAILS;
  const horoscope: Horoscope = calculateHoroscope(birthDetails);

  // Minimal canonical C11 result: the DES-02C selection stage fails closed
  // (INSUFFICIENT) for CAREER_ANALYSIS without context.career.canonicalC11,
  // so the production-path test needs a projection-valid synthesis fixture.
  const mockCanonicalC11: CareerFinalSynthesisResult = {
    reasoningVersion: 'C11',
    domain: 'CAREER',
    finalStatus: 'SUPPORTED',
    finalDirection: 'SUPPORT',
    finalStrength: 'STRONG',
    confidence: 'HIGH',
    confidenceCoverage: {
      status: 'COMPLETE',
      quality: 'HIGH',
      layers: [],
      missingRequiredLayers: [],
      missingSupportingLayers: [],
      missingOptionalLayers: [],
      provenance: 'COMPLETE'
    },
    confidenceReasons: [],
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG',
    expressionStatus: 'SUPPORT',
    d10Direction: 'SUPPORT',
    d10Effect: 'QUALIFIES',
    dashaEffect: 'ACTIVATES',
    dashaDirection: 'SUPPORT',
    timingStatus: 'ACTIVE',
    transitDirection: 'SUPPORT',
    currentPressure: 'LOW',
    expressions: [],
    strongestExpressions: [],
    challengedExpressions: [],
    conflicts: [],
    evidenceIds: [],
    sourceIds: [],
    ruleIds: [],
    evidenceTrace: { evidenceIds: [], sourceIds: [], ruleIds: [] },
    statement: 'Synthetic canonical career conclusion.',
    contradictoryDashaEvidence: []
  };

  const mockCareer: DomainInterpretation = createDomainInterpretation({
    domain: 'CAREER',
    natalPromise: createNatalPromise({
      domain: 'CAREER',
      strength: 'STRONG',
      statement: 'Career natal promise'
    }),
    conclusionData: { canonicalCareerFinalSynthesis: mockCanonicalC11 },
    asOf: birthDetails.dateTimeStr,
    generatedAt: '2026-01-01T00:00:00.000Z'
  });

  const mockWealth: DomainInterpretation = createDomainInterpretation({
    domain: 'WEALTH',
    natalPromise: createNatalPromise({
      domain: 'WEALTH',
      strength: 'STRONG',
      statement: 'Wealth natal promise'
    }),
    asOf: birthDetails.dateTimeStr,
    generatedAt: '2026-01-01T00:00:00.000Z'
  });

  const mockLifeAnalysis: LifeAnalysis = buildLifeAnalysis([mockCareer, mockWealth]);

  const mockContext = createAnalysisContext({ asOf: birthDetails.dateTimeStr });
  const mockTemporalState: AnalysisTemporalState = resolveAnalysisTemporalState(
    horoscope,
    mockContext
  );
  const successfulOutcome = {
    providerExecutionOutcome: 'SUCCESS' as const,
    evidenceResolutionOutcome: 'SUCCESS' as const,
    unresolvedEvidenceCount: 0
  };

  const chartBDetails: BirthDetails = {
    ...birthDetails,
    dateTimeStr: '2021-08-20T10:30:00Z'
  };
  const chartBHoroscope: Horoscope = calculateHoroscope(chartBDetails);
  const chartBContext = createAnalysisContext({ asOf: chartBDetails.dateTimeStr });
  const chartBTemporalState: AnalysisTemporalState = resolveAnalysisTemporalState(
    chartBHoroscope,
    chartBContext
  );
  const chartBCareer: DomainInterpretation = createDomainInterpretation({
    domain: 'CAREER',
    natalPromise: createNatalPromise({
      domain: 'CAREER',
      strength: 'STRONG',
      statement: 'Chart B Career'
    }),
    asOf: chartBDetails.dateTimeStr,
    generatedAt: '2026-01-01T00:00:00.000Z'
  });
  const chartBWealth: DomainInterpretation = createDomainInterpretation({
    domain: 'WEALTH',
    natalPromise: createNatalPromise({
      domain: 'WEALTH',
      strength: 'STRONG',
      statement: 'Chart B Wealth'
    }),
    asOf: chartBDetails.dateTimeStr,
    generatedAt: '2026-01-01T00:00:00.000Z'
  });
  const chartBLifeAnalysis: LifeAnalysis = buildLifeAnalysis([chartBCareer, chartBWealth]);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await i18n.changeLanguage('en');
  });

  it('requires explicit remote consent, creates a trusted receipt and reuses it for regeneration',async()=>{
    const receipt={analysisId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',revisionId:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',snapshotHash:'c'.repeat(64),
      asOf:new Date().toISOString(),expiresAt:new Date(Date.now()+3600000).toISOString()};
    const result:AiExplanationViewModel={...successfulOutcome,kind:'SUCCESS',requestId:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      task:'CHART_SYNTHESIS',model:'fixture-model',status:'SUCCESS',conclusion:'Server-grounded chart explanation',supportingEvidence:[],challengingEvidence:[],
      unresolvedQuestions:[],warnings:[],triggeredRuleIds:[],providerId:'openai',providerName:'OpenAI',providerKind:'REMOTE_LLM',
      routingMode:'REMOTE_ONLY',fallbackUsed:false,selectionReason:'PREFERRED_PROVIDER',generatedAt:receipt.asOf,
      claimValidation:{mode:'ENFORCE',outcome:'PASS',acceptedCount:1,rejectedCount:0,diagnostics:[]}};
    const client:ApplicationClient={
      me:vi.fn(),capabilities:vi.fn(),get:vi.fn().mockResolvedValue(receipt),
      usage:vi.fn().mockResolvedValue({windowStart:receipt.asOf,windowEnd:receipt.expiresAt,chargedRequests:1,chargedCostMicrousd:'50000',
        activeLeases:0,limits:{dailyRequests:20,dailyCostMicrousd:250000,concurrent:1},halted:false}),
      create:vi.fn().mockResolvedValue(receipt),
      explain:vi.fn().mockResolvedValue({ok:true,result,provenance:{analysisId:receipt.analysisId,revisionId:receipt.revisionId,snapshotHash:receipt.snapshotHash,
        asOf:receipt.asOf,buildRevision:'a'.repeat(40),catalogOmitted:0}})
    };
    const session={client,tenantId:'tenant-a',userId:'user-a',expiresAtMs:Date.now()+60000,
      capabilities:{remoteEnabled:true,canCreate:true,canExplain:true,consentVersion:APPLICATION_CONSENT_VERSION,
        terms:{model:'fixture-model',buildRevision:'a'.repeat(40),reservationMicrousd:50000,pricingVersion:'v1'}}};
    vi.mocked(client.capabilities).mockResolvedValue(session.capabilities);
    vi.spyOn(remoteModule,'useRemoteAssistant').mockReturnValue({configured:true,session,busy:false,error:null,signIn:vi.fn(),signOut:vi.fn()});
    render(<AiExplanationPanel horoscope={horoscope} career={mockCareer} wealth={mockWealth} lifeAnalysis={mockLifeAnalysis} temporalState={mockTemporalState}/>);
    fireEvent.click(screen.getByRole('button',{name:'Remote · server AI'}));
    expect(screen.getByRole('button',{name:/generate explanation/i})).toBeDisabled();
    expect(client.create).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:/generate explanation/i}));
    await screen.findByText('Server-grounded chart explanation');
    expect(client.create).toHaveBeenCalledWith(horoscope.birthDetails,APPLICATION_CONSENT_VERSION,expect.any(AbortSignal));
    expect(client.explain).toHaveBeenCalledWith(receipt,'CHART_SYNTHESIS',APPLICATION_CONSENT_VERSION,expect.any(AbortSignal));
    expect(aiModule.runAiExplanation).not.toHaveBeenCalled();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:/regenerate/i}));
    await waitFor(()=>expect(client.explain).toHaveBeenCalledTimes(2));
    expect(client.create).toHaveBeenCalledTimes(1);
    await waitFor(()=>expect(screen.getByRole('checkbox')).toBeEnabled());
    vi.mocked(client.capabilities).mockResolvedValueOnce({...session.capabilities,
      terms:{...session.capabilities.terms,reservationMicrousd:55000}});
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button',{name:/regenerate/i}));
    await screen.findByText(/Remote settings changed/i);
    expect(client.explain).toHaveBeenCalledTimes(2);
  });

  it('renders initial state with task options and generate button', () => {
    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    expect(screen.getByText('AI Explanation')).toBeInTheDocument();
    expect(screen.getByText('Chart Synthesis')).toBeInTheDocument();
    expect(screen.getByText('Career')).toBeInTheDocument();
    expect(screen.getByText('Wealth')).toBeInTheDocument();
    expect(screen.getByText('Current Dasha')).toBeInTheDocument();
    expect(screen.getByText('Life Themes')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /generate explanation/i })
    ).toBeInTheDocument();
  });

  it('allows task selection', () => {
    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const careerBtn = screen.getByText('Career').closest('button');
    expect(careerBtn).toBeInTheDocument();
    if (careerBtn) {
      fireEvent.click(careerBtn);
      expect(careerBtn.className).toContain('border-ca-primary');
    }
  });

  it('generates and renders successful explanation', async () => {
    const mockViewModel: AiExplanationViewModel = {
      kind: 'SUCCESS',
      requestId: 'test-req-123',
      task: 'CAREER_ANALYSIS',
      status: 'PARTIAL',
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: 'PARTIAL',
      unresolvedEvidenceCount: 1,
      conclusion: 'Career is strongly supported by 10th house configuration.',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: ['The following evidence IDs could not be resolved: UNKNOWN_TEST_ID'],
      warnings: [AI_UNRESOLVED_EVIDENCE_WARNING],
      triggeredRuleIds: ['RULE-001'],
      supportingReasons: [{
        text: 'An AI-authored interpretation of the supplied evidence.',
        evidenceIds: ['career-reference-1'],
        evidenceReferences: [{
          evidence: {
            id: 'career-occurrence-1',
            source: 'CAREER',
            effect: 'SUPPORT',
            strength: 'STRONG',
            statement: 'Canonical career evidence statement.'
          },
          role: 'SUPPORTING',
          referenceId: 'career-reference-1',
          referenceNamespace: 'IDENTITY_KEY',
          ownerDomains: ['CAREER']
        }]
      }],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    };

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(mockViewModel);

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(
        screen.getByText(
          'Career is strongly supported by 10th house configuration.'
        )
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/AI provider: Local Vedic Rules Provider/)).toBeInTheDocument();
    expect(screen.getByText(/Routing: LOCAL_ONLY/)).toBeInTheDocument();
    expect(screen.getByText('Unresolved evidence references')).toBeInTheDocument();
    expect(screen.getByText(/UNKNOWN_TEST_ID/)).toBeInTheDocument();
    expect(screen.getByText('Warnings')).toBeInTheDocument();
    expect(screen.getByText('One or more evidence references could not be resolved; those references were omitted.')).toBeInTheDocument();
    const statusAxes = screen.getByTestId('ai-explanation-status-axes');
    expect(statusAxes).toHaveAttribute('data-task', 'CAREER_ANALYSIS');
    expect(statusAxes).toHaveTextContent('Provider execution');
    expect(statusAxes).toHaveTextContent('Structured output and evidence resolution');
    expect(statusAxes).toHaveTextContent('Deterministic analysis');
    expect(screen.getByText('AI-authored interpretations')).toBeInTheDocument();
    expect(screen.getByText(/not canonical or verified conclusions/)).toBeInTheDocument();
    expect(screen.getByText('Validated evidence references')).toBeInTheDocument();
    expect(screen.getByText('career-reference-1')).toBeInTheDocument();
  });

  it('marks text-only explanations as partial and visibly ungrounded', async () => {
    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce({
      kind: 'SUCCESS',
      requestId: 'text-only-request',
      task: 'CHART_SYNTHESIS',
      status: 'PARTIAL',
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: 'PARTIAL',
      unresolvedEvidenceCount: 0,
      conclusion: 'A text-only explanation with no resolved references.',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [AI_UNGROUNDED_TEXT_WARNING],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /generate explanation/i }));

    const statusAxes = await screen.findByTestId('ai-explanation-status-axes');
    expect(statusAxes).toHaveAttribute('data-task', 'CHART_SYNTHESIS');
    expect(statusAxes).toHaveTextContent('Partial');
    expect(statusAxes).toHaveTextContent('Deterministic analysis');
    expect(screen.getByText(
      'This explanation contains no machine-validated evidence references.'
    )).toBeInTheDocument();
    expect(screen.getByText('A text-only explanation with no resolved references.')).toBeInTheDocument();
  });

  it('runs the production Career UI path through one canonical AI context snapshot', async () => {
    const actualAiModule = await vi.importActual<typeof import('../../ai/browser')>(
      '../../ai/browser'
    );
    const contextSpy = vi.spyOn(aiContextFactory, 'buildProductAiContext');
    vi.mocked(aiModule.runAiExplanation).mockImplementation(actualAiModule.runAiExplanation);

    render(
      <AiExplanationPanel
        analysisProvenance={{
          ruleVersion: 'TEST_RULES',
          interpretationPolicyVersion: 'TEST_POLICY'
        }}
        analysisId="canonical-career-analysis"
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    fireEvent.click(screen.getByText('Career').closest('button')!);
    fireEvent.click(screen.getByRole('button', { name: /generate explanation/i }));

    await waitFor(() => {
      expect(screen.getByText('AI Explanation')).toBeInTheDocument();
    });

    expect(aiModule.runAiExplanation).toHaveBeenCalledTimes(1);
    expect(contextSpy).toHaveBeenCalledTimes(1);
    const options = vi.mocked(aiModule.runAiExplanation).mock.calls[0][0];
    expect(options.task).toBe('CAREER_ANALYSIS');
    expect(options.horoscope).toBe(horoscope);
    expect(options.domainInterpretations).toEqual([mockCareer, mockWealth]);
    expect(options.domainInterpretations[0]).toBe(mockCareer);
    expect(options.domainInterpretations[1]).toBe(mockWealth);
    expect(options.lifeAnalysis).toBe(mockLifeAnalysis);
    expect(options.temporalState).toBe(mockTemporalState);

    await waitFor(() => {
      expect(screen.getByText(/AI provider: Local Vedic Rules/)).toBeInTheDocument();
      expect(screen.getByText(/Routing: LOCAL_ONLY/)).toBeInTheDocument();
    });
  });

  it('localizes the unresolved-evidence warning in Hindi', async () => {
    await i18n.changeLanguage('hi');
    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce({
      kind: 'SUCCESS',
      requestId: 'hi-warning-test',
      task: 'CAREER_ANALYSIS',
      status: 'PARTIAL',
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: 'PARTIAL',
      unresolvedEvidenceCount: 1,
      conclusion: 'Partial explanation.',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [AI_UNRESOLVED_EVIDENCE_WARNING],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    fireEvent.click(screen.getByRole('button', {
      name: i18n.t('ai.generate', { ns: 'reports' })
    }));
    expect(await screen.findByText(
      'एक या अधिक साक्ष्य संदर्भों का समाधान नहीं हो सका; उन संदर्भों को हटा दिया गया।'
    )).toBeInTheDocument();
  });

  it('handles loading state during explanation generation', async () => {
    let resolvePromise: (value: AiExplanationViewModel) => void;
    const pendingPromise = new Promise<AiExplanationViewModel>((resolve) => {
      resolvePromise = resolve;
    });

    vi.mocked(aiModule.runAiExplanation).mockReturnValueOnce(pendingPromise);

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    expect(screen.getByText(/generating explanation…/i)).toBeInTheDocument();
    expect(generateBtn).toBeDisabled();

    // Verify task option buttons are also disabled while request is in-flight
    const careerBtn = screen.getByText('Career').closest('button');
    expect(careerBtn).toBeDisabled();

    resolvePromise!({
      kind: 'SUCCESS',
      requestId: 'req-1',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Complete chart synthesis done.',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    await waitFor(() => {
      expect(
        screen.getByText('Complete chart synthesis done.')
      ).toBeInTheDocument();
    });
  });

  it('renders error state when explanation fails', async () => {
    const mockError: AiExplanationErrorViewModel = {
      kind: 'ERROR',
      requestId: 'req-err-1',
      task: 'CAREER_ANALYSIS',
      status: 'ERROR',
      providerExecutionOutcome: 'ERROR',
      evidenceResolutionOutcome: 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      message: 'Rule engine context was corrupted.',
      warnings: []
    };

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(mockError);

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(
        screen.getByText('AI Explanation Unavailable')
      ).toBeInTheDocument();
      expect(
        screen.getByText('Rule engine context was corrupted.')
      ).toBeInTheDocument();
    });
  });

  it('renders supporting and challenging evidence', async () => {
    const mockViewModel: AiExplanationViewModel = {
      kind: 'SUCCESS',
      requestId: 'test-req-evidence',
      task: 'CAREER_ANALYSIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Balanced career analysis.',
      supportingEvidence: [
        {
          evidence: {
            id: 'E-CAREER-001',
            dimension: 'NATAL_STRUCTURE',
            source: 'PLANET',
            statement: 'Saturn placed favorably in 10th house.',
            strength: 'STRONG',
            effect: 'SUPPORT',
            priority: 'PRIMARY'
          },
          role: 'SUPPORTING',
          referenceId: 'E-CAREER-001',
          referenceNamespace: 'OCCURRENCE_ID',
          ownerDomains: ['CAREER']
        }
      ],
      challengingEvidence: [
        {
          evidence: {
            id: 'E-CAREER-002',
            dimension: 'MODIFIER',
            source: 'HOUSE',
            statement: 'Rahu aspect introduces sudden career shifts.',
            strength: 'MODERATE',
            effect: 'CHALLENGE'
          },
          role: 'CHALLENGING',
          referenceId: 'E-CAREER-002',
          referenceNamespace: 'OCCURRENCE_ID',
          ownerDomains: ['CAREER']
        }
      ],
      unresolvedQuestions: ['Is D10 transit timing confirmed?'],
      warnings: ['Combust Mercury may alter timing accuracy.'],
      triggeredRuleIds: ['RULE-001', 'RULE-002'],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    };

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(mockViewModel);

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    fireEvent.click(await screen.findByRole('button', { name: /show evidence/i }));
    await waitFor(() => {
      expect(screen.getByText('Supporting Synthesis Factors')).toBeInTheDocument();
      expect(screen.getByText('E-CAREER-001')).toBeInTheDocument();
      expect(
        screen.getByText('Saturn placed favorably in 10th house.')
      ).toBeInTheDocument();

      expect(screen.getByText('Challenging Synthesis Factors')).toBeInTheDocument();
      expect(screen.getByText('E-CAREER-002')).toBeInTheDocument();
      expect(
        screen.getByText('Rahu aspect introduces sudden career shifts.')
      ).toBeInTheDocument();

      expect(screen.getByText('Unresolved evidence references')).toBeInTheDocument();
      expect(
        screen.getByText('Is D10 transit timing confirmed?')
      ).toBeInTheDocument();

      expect(screen.getByText('Warnings')).toBeInTheDocument();
      expect(
        screen.getByText('Combust Mercury may alter timing accuracy.')
      ).toBeInTheDocument();
    });
  });

  it('resets AI-04 detail on task switch while retaining warnings and unresolved questions and hiding unconnected feedback', async () => {
    const first: AiExplanationViewModel = { kind:'SUCCESS',requestId:'first',task:'CHART_SYNTHESIS',status:'SUCCESS',...successfulOutcome,conclusion:'First paragraph.\n\nComplete detail.',supportingEvidence:[],challengingEvidence:[],unresolvedQuestions:['Question retained'],warnings:['Warning retained'],triggeredRuleIds:[],providerId:'local',providerName:'Local',providerKind:'LOCAL_RULES',routingMode:'LOCAL_ONLY',fallbackUsed:false,selectionReason:'ONLY_ELIGIBLE_PROVIDER',generatedAt:'2026-01-01T00:00:00Z' };
    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(first).mockResolvedValueOnce({...first,requestId:'second',task:'CAREER_ANALYSIS'});
    render(<AiExplanationPanel horoscope={horoscope} career={mockCareer} wealth={mockWealth} lifeAnalysis={mockLifeAnalysis} temporalState={mockTemporalState} />);
    fireEvent.click(screen.getByRole('button',{name:/generate explanation/i}));
    await screen.findByTestId('ai04-explanation-experience');
    fireEvent.click(screen.getByRole('button',{name:'Complete'}));
    expect(screen.queryByRole('button',{name:'Helpful'})).not.toBeInTheDocument();
    expect(screen.getByText('Question retained')).toBeInTheDocument();
    expect(screen.getByText('Warning retained')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Career').closest('button')!);
    expect(screen.queryByTestId('ai04-explanation-experience')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:/generate explanation/i}));
    await screen.findByTestId('ai04-explanation-experience');
    expect(screen.getByRole('button',{name:'Concise'})).toHaveAttribute('aria-pressed','true');
    expect(screen.queryByRole('button',{name:'Helpful'})).not.toBeInTheDocument();
    expect(screen.queryByText(/Complete detail/)).not.toBeInTheDocument();
  });

  it('resets result when canonical analysis changes', async () => {
    const mockViewModel: AiExplanationViewModel = {
      kind: 'SUCCESS',
      requestId: 'test-req-reset',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Chart A explanation',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    };

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(mockViewModel);

    const { rerender } = render(
      <AiExplanationPanel
        analysisId="analysis-chart-a"
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.getByText('Chart A explanation')).toBeInTheDocument();
    });

    rerender(
      <AiExplanationPanel
        analysisId="analysis-chart-b"
        horoscope={chartBHoroscope}
        career={chartBCareer}
        wealth={chartBWealth}
        lifeAnalysis={chartBLifeAnalysis}
        temporalState={chartBTemporalState}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Chart A explanation')).not.toBeInTheDocument();
      expect(screen.queryByTestId('ai04-explanation-experience')).not.toBeInTheDocument();
    });
  });

  it('resets result when latitude/longitude location coordinates change', async () => {
    const mockViewModel: AiExplanationViewModel = {
      kind: 'SUCCESS',
      requestId: 'test-req-loc-reset',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Bangalore explanation',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    };

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce(mockViewModel);

    const { rerender } = render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(screen.getByText('Bangalore explanation')).toBeInTheDocument();
    });

    // Change location coordinates (e.g. Bangalore -> Delhi)
    const newLocationDetails: BirthDetails = {
      ...birthDetails,
      latitude: 28.6139,
      longitude: 77.209
    };
    const newLocationHoroscope = calculateHoroscope(newLocationDetails);
    const newLocationContext = createAnalysisContext({ asOf: newLocationDetails.dateTimeStr });
    const newLocationTemporalState: AnalysisTemporalState = resolveAnalysisTemporalState(
      newLocationHoroscope,
      newLocationContext
    );
    const newLocationCareer: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({
        domain: 'CAREER',
        strength: 'STRONG',
        statement: 'Delhi Career'
      }),
      asOf: newLocationDetails.dateTimeStr,
      generatedAt: '2026-01-01T00:00:00.000Z'
    });
    const newLocationWealth: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({
        domain: 'WEALTH',
        strength: 'STRONG',
        statement: 'Delhi Wealth'
      }),
      asOf: newLocationDetails.dateTimeStr,
      generatedAt: '2026-01-01T00:00:00.000Z'
    });
    const newLocationLifeAnalysis: LifeAnalysis = buildLifeAnalysis([
      newLocationCareer,
      newLocationWealth
    ]);

    rerender(
      <AiExplanationPanel
        horoscope={newLocationHoroscope}
        career={newLocationCareer}
        wealth={newLocationWealth}
        lifeAnalysis={newLocationLifeAnalysis}
        temporalState={newLocationTemporalState}
      />
    );

    await waitFor(() => {
      expect(screen.queryByText('Bangalore explanation')).not.toBeInTheDocument();
    });
  });

  it('keeps the newer analysis when requests complete out of order after a chart change', async () => {
    let resolveFirstRequest!: (value: AiExplanationViewModel) => void;
    let resolveSecondRequest!: (value: AiExplanationViewModel) => void;
    const firstRequestPromise = new Promise<AiExplanationViewModel>((resolve) => {
      resolveFirstRequest = resolve;
    });
    const secondRequestPromise = new Promise<AiExplanationViewModel>((resolve) => {
      resolveSecondRequest = resolve;
    });

    vi.mocked(aiModule.runAiExplanation).mockImplementationOnce(
      () => firstRequestPromise
    ).mockImplementationOnce(
      () => secondRequestPromise
    );

    const { rerender } = render(
      <AiExplanationPanel
        analysisId="analysis-chart-a"
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    // Request is in-flight (loading state active)
    expect(
      screen.getByRole('button', { name: /generating explanation/i })
    ).toBeInTheDocument();

    // User switches to Chart B before Request A resolves, passing full Chart B artifact set
    rerender(
      <AiExplanationPanel
        analysisId="analysis-chart-b"
        horoscope={chartBHoroscope}
        career={chartBCareer}
        wealth={chartBWealth}
        lifeAnalysis={chartBLifeAnalysis}
        temporalState={chartBTemporalState}
      />
    );

    // Loading should be cleared and button back to Generate Explanation
    expect(
      screen.queryByRole('button', { name: /generating explanation/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /generate explanation/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /generate explanation/i }));
    resolveSecondRequest({
      kind: 'SUCCESS',
      requestId: 'current-req-chart-b',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Current Chart B explanation',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    await waitFor(() => {
      expect(screen.getByText('Current Chart B explanation')).toBeInTheDocument();
    });

    // The older Chart A request finishes after the current Chart B result.
    await act(async () => {
      resolveFirstRequest({
        kind: 'SUCCESS',
        requestId: 'stale-req-chart-a',
        task: 'CHART_SYNTHESIS',
        status: 'SUCCESS',
        ...successfulOutcome,
        conclusion: 'Stale Chart A explanation that should be ignored',
        supportingEvidence: [],
        challengingEvidence: [],
        unresolvedQuestions: [],
        warnings: [],
        triggeredRuleIds: [],
        providerId: 'local-vedic-rules',
        providerName: 'Local Vedic Rules Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
        generatedAt: '2026-01-01T00:00:00.000Z'
      });
      await firstRequestPromise;
    });

    // Verify the late Chart A result neither appears nor replaces Chart B's result.
    expect(
      screen.queryByText('Stale Chart A explanation that should be ignored')
    ).not.toBeInTheDocument();
    expect(screen.getByText('Current Chart B explanation')).toBeInTheDocument();
    expect(screen.getAllByTestId('ai04-explanation-experience')).toHaveLength(1);
  });

  it('invalidates in-flight request when canonical analysis (analysisId) changes with the same horoscope and asOf', async () => {
    let resolveFirstRequest!: (value: AiExplanationViewModel) => void;
    const firstRequestPromise = new Promise<AiExplanationViewModel>((resolve) => {
      resolveFirstRequest = resolve;
    });

    vi.mocked(aiModule.runAiExplanation).mockImplementationOnce(
      () => firstRequestPromise
    );

    const { rerender } = render(
      <AiExplanationPanel
        analysisId="canonical-analysis-v1"
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    expect(
      screen.getByRole('button', { name: /generating explanation/i })
    ).toBeInTheDocument();

    // Canonical analysis identity changes, even with identical horoscope and asOf
    rerender(
      <AiExplanationPanel
        analysisId="canonical-analysis-v2"
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    expect(
      screen.queryByRole('button', { name: /generating explanation/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /generate explanation/i })
    ).toBeInTheDocument();

    await act(async () => {
      resolveFirstRequest({
        kind: 'SUCCESS',
        requestId: 'stale-req-analysis-v1',
        task: 'CHART_SYNTHESIS',
        status: 'SUCCESS',
        ...successfulOutcome,
        conclusion: 'Stale canonical analysis v1 conclusion',
        supportingEvidence: [],
        challengingEvidence: [],
        unresolvedQuestions: [],
        warnings: [],
        triggeredRuleIds: [],
        providerId: 'local-vedic-rules',
        providerName: 'Local Vedic Rules Provider',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false,
        selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
        generatedAt: '2026-01-01T00:00:00.000Z'
      });
      await firstRequestPromise;
    });

    expect(
      screen.queryByText('Stale canonical analysis v1 conclusion')
    ).not.toBeInTheDocument();
  });

  it('regression: does not recompute deterministic pipeline (no resolveAnalysisTemporalState, interpretCareerV2, interpretWealthV2, buildLifeAnalysis calls)', async () => {
    const temporalSpy = vi.spyOn(temporalModule, 'resolveAnalysisTemporalState');
    const careerSpy = vi.spyOn(careerModule, 'interpretCareerV2');
    const wealthSpy = vi.spyOn(wealthModule, 'interpretWealthV2');
    const synthesisSpy = vi.spyOn(synthesisModule, 'buildLifeAnalysis');

    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce({
      kind: 'SUCCESS',
      requestId: 'test-no-recompute',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'No recompute explanation',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(aiModule.runAiExplanation).toHaveBeenCalledTimes(1);
    });

    expect(temporalSpy).not.toHaveBeenCalled();
    expect(careerSpy).not.toHaveBeenCalled();
    expect(wealthSpy).not.toHaveBeenCalled();
    expect(synthesisSpy).not.toHaveBeenCalled();
  });

  it('regression: preserves object identity when passing canonical artifacts to runAiExplanation', async () => {
    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce({
      kind: 'SUCCESS',
      requestId: 'test-identity',
      task: 'CHART_SYNTHESIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Identity preserved',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    render(
      <AiExplanationPanel
        horoscope={horoscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={mockTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(aiModule.runAiExplanation).toHaveBeenCalledTimes(1);
    });

    const callArgs = vi.mocked(aiModule.runAiExplanation).mock.calls[0][0];
    expect(callArgs.temporalState).toBe(mockTemporalState);
    expect(callArgs.domainInterpretations[0]).toBe(mockCareer);
    expect(callArgs.domainInterpretations[1]).toBe(mockWealth);
    expect(callArgs.lifeAnalysis).toBe(mockLifeAnalysis);
  });

  it('regression: stale-dasha uses passed canonical temporalState dasha rather than falling back to stale horoscope dasha', async () => {
    vi.mocked(aiModule.runAiExplanation).mockResolvedValueOnce({
      kind: 'SUCCESS',
      requestId: 'test-stale-dasha',
      task: 'DASHA_ANALYSIS',
      status: 'SUCCESS',
      ...successfulOutcome,
      conclusion: 'Jupiter Dasha explanation',
      supportingEvidence: [],
      challengingEvidence: [],
      unresolvedQuestions: [],
      warnings: [],
      triggeredRuleIds: [],
      providerId: 'local-vedic-rules',
      providerName: 'Local Vedic Rules Provider',
      providerKind: 'LOCAL_RULES',
      routingMode: 'LOCAL_ONLY',
      fallbackUsed: false,
      selectionReason: 'ONLY_ELIGIBLE_PROVIDER',
      generatedAt: '2026-01-01T00:00:00.000Z'
    });

    // Horoscope with dasha computed for a distinct date (2000-01-01)
    const testHoroscope: Horoscope = {
      ...horoscope,
      dashaInterpretation: resolveDashaInterpretationForAsOf(horoscope, new Date('2000-01-01T00:00:00Z'))
    };

    // Canonical temporalState computed for current asOf (2026-01-01)
    const testTemporalState: AnalysisTemporalState = resolveAnalysisTemporalState(
      horoscope,
      createAnalysisContext({ asOf: '2026-01-01T00:00:00Z' })
    );

    render(
      <AiExplanationPanel
        horoscope={testHoroscope}
        career={mockCareer}
        wealth={mockWealth}
        lifeAnalysis={mockLifeAnalysis}
        temporalState={testTemporalState}
      />
    );

    const generateBtn = screen.getByRole('button', {
      name: /generate explanation/i
    });
    fireEvent.click(generateBtn);

    await waitFor(() => {
      expect(aiModule.runAiExplanation).toHaveBeenCalledTimes(1);
    });

    const callArgs = vi.mocked(aiModule.runAiExplanation).mock.calls[0][0];
    expect(callArgs.temporalState.dashaInterpretation).toBe(testTemporalState.dashaInterpretation);
    expect(callArgs.temporalState.dashaInterpretation).not.toBe(testHoroscope.dashaInterpretation);
  });
});
