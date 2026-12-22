import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { buildLifeAnalysisViewModel } from './lifeAnalysisMapper';
import { buildLifeAnalysis } from '../../domain/synthesis';
import { CareerAnalysisCard } from '../../components/lifeAnalysis/CareerAnalysisCard';
import { WealthAnalysisCard } from '../../components/lifeAnalysis/WealthAnalysisCard';
import {
  DomainInterpretation,
  createDomainInterpretation,
  createNatalPromise,
  createDashaActivation,
  createTransitTrigger,
  createDomainConclusion
} from '../../domain/interpretation';
import { Planet } from '../../types';
import type { CareerManifestationSynthesis } from '../../domain/career/manifestation/careerManifestationSynthesisTypes';
import type { WealthManifestationSynthesis } from '../../domain/wealth/manifestation/wealthManifestationTypes';
import type { WealthConclusionData } from '../../domain/wealth/wealthTypes';
import type { CareerIntegratedInterpretationResult } from '../../domain/career/careerInterpretation/careerInterpretationTypes';

describe('lifeAnalysisMapper & CW-04 View Models', () => {
  const mockCareerManifestations: readonly CareerManifestationSynthesis[] = [
    {
      reasoningVersion: 'CW-04',
      mode: 'LEADERSHIP',
      status: 'STRONGLY_SUPPORTED',
      confidence: 'HIGH',
      natalSupport: 'SUPPORT',
      dashaSupport: 'SUPPORT',
      transitSupport: 'SUPPORT',
      d10Support: 'SUPPORT',
      factors: [],
      summary: 'Executive leadership is strongly supported.'
    },
    {
      reasoningVersion: 'CW-04',
      mode: 'MANAGEMENT',
      status: 'SUPPORTED',
      confidence: 'MEDIUM',
      natalSupport: 'SUPPORT',
      dashaSupport: 'SUPPORT',
      transitSupport: 'NEUTRAL',
      d10Support: 'SUPPORT',
      factors: [],
      summary: 'Operational management is supported.'
    }
  ];

  const mockWealthManifestations: WealthManifestationSynthesis = {
    reasoningVersion: 'CW-04',
    dimensions: {
      ACCUMULATION: {
        reasoningVersion: 'CW-04',
        dimension: 'ACCUMULATION',
        status: 'STRONGLY_SUPPORTED',
        confidence: 'HIGH',
        natalSupport: 'SUPPORT',
        dashaSupport: 'SUPPORT',
        transitSupport: 'SUPPORT',
        d2Support: 'SUPPORT',
        factors: [],
        summary: 'Asset accumulation is reinforced by D2 confirmation.'
      },
      GAINS: {
        reasoningVersion: 'CW-04',
        dimension: 'GAINS',
        status: 'SUPPORTED',
        confidence: 'MEDIUM',
        natalSupport: 'SUPPORT',
        dashaSupport: 'SUPPORT',
        transitSupport: 'NEUTRAL',
        d2Support: 'NEUTRAL',
        factors: [],
        summary: 'Income and profit streams are active.'
      },
      FORTUNE: {
        reasoningVersion: 'CW-04',
        dimension: 'FORTUNE',
        status: 'MIXED',
        confidence: 'MEDIUM',
        natalSupport: 'SUPPORT',
        dashaSupport: 'CHALLENGE',
        transitSupport: 'NEUTRAL',
        d2Support: 'NEUTRAL',
        factors: [],
        summary: 'Fortune experiences mixed dasha activation.'
      },
      SPECULATION: {
        reasoningVersion: 'CW-04',
        dimension: 'SPECULATION',
        status: 'INSUFFICIENT_DATA',
        confidence: 'LOW',
        natalSupport: 'NEUTRAL',
        dashaSupport: 'CHALLENGE',
        transitSupport: 'CHALLENGE',
        d2Support: 'NEUTRAL',
        factors: [],
        summary: 'Speculative investments lack natal backing.'
      }
    },
    summary: 'Wealth synthesis across all four classical dimensions.'
  };
  const mockWealthConclusionData: WealthConclusionData = {
    overallStatus: 'MIXED',
    accumulationStatus: 'CHALLENGED',
    gainsStatus: 'SUPPORTED',
    fortuneStatus: 'INSUFFICIENT_DATA',
    speculationStatus: 'STRONGLY_SUPPORTED',
    mainStrengths: [],
    mainChallenges: [],
    d2Relationship: 'PARTIALLY_CONFIRMS',
    accumulationDashaEffect: 'INSUFFICIENT_DATA',
    gainsDashaEffect: 'INSUFFICIENT_DATA',
    fortuneDashaEffect: 'INSUFFICIENT_DATA',
    speculationDashaEffect: 'INSUFFICIENT_DATA',
    dominantManifestations: [],
    headline: 'Wealth status fixture',
    supportingSourceIds: ['SUPPORT-1'],
    challengingSourceIds: ['CHALLENGE-1'],
    dimensions: [
      {
        dimension: 'ACCUMULATION',
        status: 'CHALLENGED',
        supportingEvidenceIds: ['SUPPORT-1'],
        challengingEvidenceIds: ['CHALLENGE-1'],
        challengingEvidenceAttribution: 'AVAILABLE',
        dashaEffect: 'INSUFFICIENT_DATA'
      },
      {
        dimension: 'GAINS',
        status: 'SUPPORTED',
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        challengingEvidenceAttribution: 'AVAILABLE',
        dashaEffect: 'INSUFFICIENT_DATA'
      },
      {
        dimension: 'FORTUNE',
        status: 'INSUFFICIENT_DATA',
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        challengingEvidenceAttribution: 'AVAILABLE',
        dashaEffect: 'INSUFFICIENT_DATA'
      },
      {
        dimension: 'SPECULATION',
        status: 'STRONGLY_SUPPORTED',
        supportingEvidenceIds: [],
        challengingEvidenceIds: [],
        challengingEvidenceAttribution: 'AVAILABLE',
        dashaEffect: 'INSUFFICIENT_DATA'
      }
    ]
  };

  it('correctly maps careerManifestationSynthesis into CareerDetailViewModel', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Sun activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' }),
      conclusionData: {
        careerManifestationSynthesis: mockCareerManifestations
      }
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES', statement: 'Jupiter activates' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' })
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    expect(viewModel.careerDetail?.manifestationSynthesis).toBeDefined();
    expect(viewModel.careerDetail?.manifestationSynthesis).toEqual(mockCareerManifestations);
    expect(viewModel.wealthDetail?.d2Relationship).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.overallStatus).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.accumulationStatus).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.gainsStatus).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.fortuneStatus).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.speculationStatus).toBe('UNAVAILABLE');
  });

  it('correctly maps wealthManifestationSynthesis into WealthDetailViewModel', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Sun activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' })
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES', statement: 'Jupiter activates' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' }),
      conclusionData: {
        ...mockWealthConclusionData,
        wealthManifestationSynthesis: mockWealthManifestations
      }
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    expect(viewModel.wealthDetail?.manifestationSynthesis).toBeDefined();
    expect(viewModel.wealthDetail?.manifestationSynthesis).toEqual(mockWealthManifestations);
    expect(viewModel.wealthDetail?.d2Relationship).toBe('UNAVAILABLE');
    expect(viewModel.wealthDetail?.d2AvailabilityReason).toContain('independent validation');
    expect(viewModel.wealthDetail?.overallStatus).toBe('MIXED');
    expect(viewModel.wealthDetail?.accumulationStatus).toBe('CHALLENGED');
    expect(viewModel.wealthDetail?.gainsStatus).toBe('SUPPORTED');
    expect(viewModel.wealthDetail?.fortuneStatus).toBe('INSUFFICIENT_DATA');
    expect(viewModel.wealthDetail?.speculationStatus).toBe('STRONGLY_SUPPORTED');
    expect(viewModel.wealthDetail?.dimensions?.[0].challengingEvidenceIds)
      .toEqual(['CHALLENGE-1']);
  });

  it('renders C11 evidence confidence, coverage reasons, and trace completeness separately from promise strength', () => {
    const detail = {
      headline: 'Career promise',
      natalPromise: 'STRONG' as const,
      d10Relationship: 'UNAVAILABLE' as const,
      canonicalFinalSynthesis: { confidence: 'MEDIUM' } as any,
      confidenceCoverage: {
        status: 'PARTIAL' as const,
        quality: 'HIGH' as const,
        layers: [],
        missingRequiredLayers: [],
        missingSupportingLayers: ['DASHA'],
        missingOptionalLayers: [],
        provenance: 'COMPLETE' as const
      },
      confidenceReasons: [{
        code: 'SUPPORTING_LAYER_UNAVAILABLE' as const,
        message: 'Supporting Dasha evidence is unavailable; confidence is capped at MEDIUM.',
        capApplied: 'MEDIUM' as const,
        layer: 'DASHA' as const
      }],
      traceCompleteness: {
        status: 'PARTIAL',
        diagnostics: [{ code: 'MISSING_SOURCE_RULE', message: 'Source rule missing.' }]
      } as any
    };

    render(<CareerAnalysisCard detail={detail} />);

    expect(screen.getByText('Evidence confidence: Medium')).toBeInTheDocument();
    expect(screen.getByText('Coverage: Partial')).toBeInTheDocument();
    expect(screen.getByText('Evidence quality: High')).toBeInTheDocument();
    expect(screen.getByText(/Supporting Dasha evidence is unavailable/)).toBeInTheDocument();
    expect(screen.getByText(/Trace completeness: Partial/)).toBeInTheDocument();
  });

  it('renders CW-04 synthesis in CareerAnalysisCard and hides legacy dominant manifestations block', () => {
    const detailWithSynthesis = {
      headline: 'Career Trajectory',
      statement: 'Comprehensive vocational analysis.',
      natalPromise: 'STRONG' as const,
      d10Relationship: 'CONFIRMS' as const,
      currentDashaEffect: 'ACTIVATES' as const,
      currentTransitEffect: 'TRIGGER' as const,
      dominantManifestations: ['LEADERSHIP' as const, 'MANAGEMENT' as const],
      manifestationSynthesis: mockCareerManifestations
    };

    render(<CareerAnalysisCard detail={detailWithSynthesis} />);

    // Synthesis section is rendered
    expect(screen.getByText('Manifestation Modes (CW-04 Synthesis):')).toBeInTheDocument();
    expect(screen.getByText('Executive leadership is strongly supported.')).toBeInTheDocument();
    expect(screen.getByText('Operational management is supported.')).toBeInTheDocument();

    // Legacy dominant manifestations block must NOT be rendered when synthesis is present
    expect(screen.queryByText('Dominant Career Archetypes & Manifestations:')).not.toBeInTheDocument();
  });

  it('renders legacy dominant manifestations block in CareerAnalysisCard when synthesis is absent', () => {
    const detailWithoutSynthesis = {
      headline: 'Career Trajectory',
      statement: 'Comprehensive vocational analysis.',
      natalPromise: 'STRONG' as const,
      d10Relationship: 'CONFIRMS' as const,
      currentDashaEffect: 'ACTIVATES' as const,
      currentTransitEffect: 'TRIGGER' as const,
      dominantManifestations: ['LEADERSHIP' as const, 'MANAGEMENT' as const],
      manifestationSynthesis: undefined
    };

    render(<CareerAnalysisCard detail={detailWithoutSynthesis} />);

    // Legacy section is rendered
    expect(screen.getByText('Dominant Career Archetypes & Manifestations:')).toBeInTheDocument();
    // Synthesis heading is NOT rendered
    expect(screen.queryByText('Manifestation Modes (CW-04 Synthesis):')).not.toBeInTheDocument();
  });

  it('renders wealth dimensions with CW-04 status and summaries in WealthAnalysisCard', () => {
    const wealthDetail = {
      headline: 'Wealth & Assets',
      statement: 'Multi-dimensional wealth analysis.',
      overallStatus: 'SUPPORTED' as const,
      natalPromise: 'STRONG' as const,
      d2Relationship: 'CONFIRMS' as const,
      currentDashaEffect: 'ACTIVATES' as const,
      currentTransitEffect: 'TRIGGER' as const,
      accumulationStatus: 'SUPPORTED' as const,
      gainsStatus: 'SUPPORTED' as const,
      fortuneStatus: 'SUPPORTED' as const,
      speculationStatus: 'CHALLENGED' as const,
      manifestationSynthesis: mockWealthManifestations
    };

    render(<WealthAnalysisCard detail={wealthDetail} />);

    expect(screen.getByText('4 Classical Wealth Dimensions (CW-04 Manifestation):')).toBeInTheDocument();
    expect(screen.getByText('Asset accumulation is reinforced by D2 confirmation.')).toBeInTheDocument();
    expect(screen.getByText('Income and profit streams are active.')).toBeInTheDocument();
    expect(screen.getByText('Fortune experiences mixed dasha activation.')).toBeInTheDocument();
    expect(screen.getByText('Speculative investments lack natal backing.')).toBeInTheDocument();
  });

  it('maps career currentDashaEffect from C11, never the legacy dashaActivation', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      // Legacy CW-01 activation claims ACTIVATES — must not reach the view model
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Legacy dasha activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Fallback conclusion' }),
      conclusionData: {
        careerFinalSynthesis: {
          activationStatus: 'INSUFFICIENT_DATA',
          dashaEffect: 'INSUFFICIENT_DATA',
          summary: 'CW-05 synthesis summary'
        } as any,
        canonicalCareerFinalSynthesis: {
          dashaEffect: 'CHALLENGES',
          finalStatus: 'MIXED',
          statement: 'Canonical C11 career statement',
          presentation: {
            headline: 'Mixed Career Outlook',
            statement: 'Canonical C11 career statement'
          }
        } as any
      }
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'INSUFFICIENT_DATA' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' })
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    expect(viewModel.careerDetail?.currentDashaEffect).toBe('CHALLENGES');
    expect(viewModel.careerDetail?.currentDashaEffect).not.toBe('ACTIVATES');
    // Conclusion statement comes from the canonical synthesis, not dashaActivation.statement
    expect(viewModel.careerDetail?.statement).toBe('Canonical C11 career statement');
    expect(viewModel.careerDetail?.statement).not.toBe('Legacy dasha activates');
  });

  it('maps career currentDashaEffect to UNAVAILABLE when C11 is absent', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Legacy dasha activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' })
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'INSUFFICIENT_DATA' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' })
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    expect(viewModel.careerDetail?.statement).toBeUndefined();
    expect(viewModel.careerDetail?.currentDashaEffect).toBe('UNAVAILABLE');
    expect(viewModel.careerDetail?.currentDashaEffect).not.toBe('ACTIVATES');
  });

  it('maps wealth currentDashaEffect via the documented worst-of dimension aggregate, never the legacy dashaActivation', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'INSUFFICIENT_DATA' }),
      transitTrigger: createTransitTrigger({ effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' })
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      // Legacy CW-01 activation claims ACTIVATES — must not reach the badge
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES', statement: 'Jupiter activates' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' }),
      conclusionData: {
        ...mockWealthConclusionData,
        wealthFinalSynthesis: {
          dimensions: {
            ACCUMULATION: { activationStatus: 'SUPPORT' },
            GAINS: { activationStatus: 'INSUFFICIENT_DATA' },
            FORTUNE: { activationStatus: 'CHALLENGE' },
            SPECULATION: { activationStatus: 'NEUTRAL' }
          }
        } as any
      }
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    // Worst-of aggregate across resolved dimensions: CHALLENGE wins
    expect(viewModel.wealthDetail?.currentDashaEffect).toBe('CHALLENGE');
    expect(viewModel.wealthDetail?.currentDashaEffect).not.toBe('ACTIVATES');
  });

  it('maps wealth currentDashaEffect to INSUFFICIENT_DATA when all dimensions are unresolved', () => {
    const careerInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'INSUFFICIENT_DATA' }),
      transitTrigger: createTransitTrigger({ effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' })
    });

    const wealthInterp: DomainInterpretation = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong wealth' }),
      conclusionData: {
        ...mockWealthConclusionData,
        wealthFinalSynthesis: {
          dimensions: {
            ACCUMULATION: { activationStatus: 'INSUFFICIENT_DATA' },
            GAINS: { activationStatus: 'INSUFFICIENT_DATA' },
            FORTUNE: { activationStatus: 'INSUFFICIENT_DATA' },
            SPECULATION: { activationStatus: 'INSUFFICIENT_DATA' }
          }
        } as any
      }
    });

    const analysis = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(analysis, careerInterp, wealthInterp, []);

    expect(viewModel.wealthDetail?.currentDashaEffect).toBe('INSUFFICIENT_DATA');
    expect(viewModel.wealthDetail?.currentDashaEffect).not.toBe('ACTIVATES');
  });

  it('P4-07 maps integrated interpretation only from Career conclusionData', () => {
    const integrated: CareerIntegratedInterpretationResult = {
      schemaVersion: 'CAREER_INTERPRETATION_V1',
      interpretationVersion: 'P4-INTERPRETATION-V1',
      availability: 'PARTIAL',
      canonicalConclusion: null,
      foundation: null,
      expression: null,
      activation: null,
      d10: null,
      transit: null,
      relationships: [],
      claims: [],
      evidenceReferences: [],
      limitations: [],
      narrative: {
        headline: 'P4 headline',
        summary: 'P4 summary',
        sections: [],
        overallExplanation: 'P4 explanation',
        limitations: []
      },
      diagnostics: []
    };
    const careerInterp = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Sun activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' }),
      conclusionData: { careerIntegratedInterpretation: integrated }
    });
    const wealthInterp = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ domain: 'WEALTH', strength: 'MODERATE', statement: 'Wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES', statement: 'Wealth activates' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER', statement: 'No wealth trigger' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ domain: 'WEALTH', strength: 'MODERATE', confidence: 'MODERATE', statement: 'Wealth' })
    });
    const life = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(life, careerInterp, wealthInterp, []);

    expect(viewModel.careerDetail?.integratedInterpretation?.headline).toBe('P4 headline');
    expect(viewModel.careerDetail?.integratedInterpretation?.availability).toBe('PARTIAL');
  });

  it('P4-07 does not synthesize integrated interpretation from legacy Career fields', () => {
    const careerInterp = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Strong career promise' }),
      dashaActivation: createDashaActivation({ effect: 'ACTIVATES', statement: 'Sun activates' }),
      transitTrigger: createTransitTrigger({ effect: 'TRIGGER', statement: 'Jupiter triggers' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'HIGH', statement: 'Strong career' }),
      conclusionData: {
        headline: 'Legacy headline',
        careerFinalSynthesis: { summary: 'Legacy synthesis' } as NonNullable<
          import('../../domain/career/careerTypes').CareerConclusionData['careerFinalSynthesis']
        >
      }
    });
    const wealthInterp = createDomainInterpretation({
      domain: 'WEALTH',
      natalPromise: createNatalPromise({ domain: 'WEALTH', strength: 'MODERATE', statement: 'Wealth promise' }),
      dashaActivation: createDashaActivation({ domain: 'WEALTH', effect: 'ACTIVATES', statement: 'Wealth activates' }),
      transitTrigger: createTransitTrigger({ domain: 'WEALTH', effect: 'NO_MATERIAL_TRIGGER', statement: 'No wealth trigger' }),
      vargaConfirmations: [],
      manifestations: [],
      conflicts: [],
      conclusion: createDomainConclusion({ domain: 'WEALTH', strength: 'MODERATE', confidence: 'MODERATE', statement: 'Wealth' })
    });
    const life = buildLifeAnalysis([careerInterp, wealthInterp]);
    const viewModel = buildLifeAnalysisViewModel(life, careerInterp, wealthInterp, []);

    expect(viewModel.careerDetail?.integratedInterpretation).toBeUndefined();
  });

});
