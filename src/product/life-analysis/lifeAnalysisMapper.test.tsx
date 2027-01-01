import React from 'react';
import { describe, it, expect, vi } from 'vitest';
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
import { buildNormalizedCareerTiming, deriveCareerTimingEffect } from '../../domain/interpretation/domainTimingAdapter';
import type { CareerDashaCanonicalAnalysis, CareerDashaCanonicalPeriod } from '../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerDashaActivation, CareerDashaActivationHierarchy } from '../../domain/career/careerDasha/careerDashaActivationTypes';
import type { CareerFinalSynthesisResult } from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerTimingActivation } from '../../domain/career/careerTypes';
import type { CareerTimingProduct, LifeAnalysisCareerDetailViewModel } from './lifeAnalysisTypes';
import { assessCareerDashaPeriod } from '../../domain/career/careerDasha/careerDashaPeriodAssessment';
import { assessDashaLordRelationship } from '../../domain/reasoning/dashaRelationshipAssessment';
import { makeC9MapperFixtureRecord, mapC9FixtureEvidence } from '../../test/fixtures/careerDashaMapperFixture';
import * as careerHierarchyCompatibility from './dashaCareerHierarchy';
import * as hierarchyResolver from '../../domain/reasoning/dashaHierarchy';
import * as hierarchyUtils from './dashaHierarchyUtils';
import { synthesizeWealthDashaHierarchy } from './dashaWealthHierarchy';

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
    expect(screen.getByText('Coverage: Partial Analysis')).toBeInTheDocument();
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

describe('CW-01E-04C — canonical Career hierarchy consumer', () => {
  const asOf = '2026-02-01T00:00:00.000Z';
  // Synthetic producer inputs; the real public mapper emits the ledger.
  // Use the same planet at two levels deliberately to test identity isolation.
  const mdId = 'DASHA:V1:MAHADASHA:JUPITER:2020-01-01T00:00:00.000Z:2036-01-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const adId = 'DASHA:V1:ANTARDASHA:SATURN:2025-01-01T00:00:00.000Z:2027-01-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const pdId = 'DASHA:V1:PRATYANTARDASHA:JUPITER:2026-01-01T00:00:00.000Z:2026-03-01T00:00:00.000Z' as NonNullable<CareerDashaCanonicalPeriod['periodId']>;
  const period = (level: 'MD' | 'AD' | 'PD'): CareerDashaCanonicalPeriod => ({
    level,
    planet: level === 'AD' ? Planet.SATURN : Planet.JUPITER,
    periodId: level === 'MD' ? mdId : level === 'AD' ? adId : pdId,
    ...(level === 'AD' ? { parentPeriodId: mdId } : level === 'PD' ? { parentPeriodId: adId } : {}),
    role: level === 'MD' ? 'PRIMARY_DRIVER' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT',
    start: level === 'MD' ? '2020-01-01T00:00:00.000Z' : level === 'AD' ? '2025-01-01T00:00:00.000Z' : '2026-01-01T00:00:00.000Z',
    end: level === 'MD' ? '2036-01-01T00:00:00.000Z' : level === 'AD' ? '2027-01-01T00:00:00.000Z' : '2026-03-01T00:00:00.000Z',
    effect: level === 'MD' ? 'CHALLENGES' : 'ACTIVATES',
    direction: level === 'MD' ? 'CHALLENGE' : 'SUPPORT',
    semanticStatus: level === 'MD' ? 'CHALLENGING' : 'SUPPORTIVE',
    assessment: assessCareerDashaPeriod({ level }),
    strength: 'STRONG',
    statement: 'Canonical period diagnostic',
    conditionAssessment: 'PARTIAL',
    expressionAnalysisStatus: 'PARTIAL',
    diagnostics: ['C9_EFFECTS_BASED_ON_PARTIAL_CONDITION_ASSESSMENT']
  });
  const md = period('MD');
  const ad = period('AD');
  const pd: CareerDashaCanonicalPeriod = {
    ...period('PD'), direction: 'MIXED', effect: 'PARTIALLY_ACTIVATES', semanticStatus: 'MIXED'
  };
  const evidence = [md, ad, pd].map(makeC9MapperFixtureRecord);
  const activation = (p: CareerDashaCanonicalPeriod): CareerDashaActivation => ({
    level: p.level, planet: p.planet, periodId: p.periodId, parentPeriodId: p.parentPeriodId,
    role: p.role, effect: p.effect, direction: p.direction, strength: 'STRONG',
    start: p.start, end: p.end, statement: p.statement, active: true,
    evidence: [], activatedPromiseEvidenceIds: [], challengedPromiseEvidenceIds: [], expressionEvidenceIds: []
  });
  const relationshipAssessment = assessDashaLordRelationship({
    mdPlanet: Planet.JUPITER, adPlanet: Planet.SATURN,
    mdLordHouse: 1, adLordHouse: 5, positionCompleteness: 'COMPLETE', sourceEvidenceIds: []
  });
  const hierarchy: CareerDashaActivationHierarchy = {
    md: activation(md), ad: activation(ad), pd: activation(pd),
    overallEffect: 'PARTIALLY_ACTIVATES', overallDirection: 'MIXED', overallStrength: 'MODERATE',
    resolutionStatus: 'RESOLVED', governingLevel: 'MD', dominantLevel: 'AD',
    relationshipAssessment,
    concurrentChallenge: {
      level: 'MD', effect: 'CHALLENGES', evidenceIds: [],
      relationshipClass: 'FAVOURABLE', explanationCode: 'DASHA_HIERARCHY_CONCURRENT_MD_CHALLENGE'
    },
    subordinateRefinements: [
      { level: 'AD', effect: ad.effect, disposition: 'APPLIED', evidenceIds: [], explanationCode: 'AD refinement' },
      { level: 'PD', effect: pd.effect, disposition: 'PRESERVED_NOT_APPLIED', evidenceIds: [], explanationCode: 'PD refinement' }
    ],
    diagnosticCodes: ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE'],
    diagnostics: ['C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE'],
    rationale: 'Canonical hierarchy rationale', statement: 'Canonical hierarchy statement'
  };
  const canonical: CareerDashaCanonicalAnalysis = {
    md, ad, pd, evidence, rootEvidenceIds: [], hierarchy,
    overallEffect: 'PARTIALLY_ACTIVATES', overallDirection: 'MIXED', overallStrength: 'MODERATE',
    resolutionStatus: hierarchy.resolutionStatus, semanticStatus: 'MIXED',
    dominantLevel: hierarchy.dominantLevel, governingLevel: hierarchy.governingLevel,
    relationshipAssessment, concurrentChallenge: hierarchy.concurrentChallenge,
    subordinateRefinements: hierarchy.subordinateRefinements, diagnosticCodes: hierarchy.diagnosticCodes,
    statement: 'Canonical C9 assessment'
  };
  const unresolved: CareerDashaCanonicalAnalysis = {
    ...canonical, overallEffect: null, overallDirection: 'UNAVAILABLE', overallStrength: 'UNDETERMINED',
    semanticStatus: 'INSUFFICIENT', resolutionStatus: 'NOT_ASSESSED', dominantLevel: 'NONE',
    hierarchy: {
      ...hierarchy, overallEffect: null, overallDirection: 'UNAVAILABLE', overallStrength: 'UNDETERMINED',
      resolutionStatus: 'NOT_ASSESSED', dominantLevel: 'NONE',
      concurrentChallenge: undefined,
      subordinateRefinements: hierarchy.subordinateRefinements?.map(r => ({ ...r, disposition: 'PRESERVED_NOT_APPLIED' }))
    },
    concurrentChallenge: undefined,
    subordinateRefinements: hierarchy.subordinateRefinements?.map(r => ({ ...r, disposition: 'PRESERVED_NOT_APPLIED' }))
  };
  const legacy: readonly CareerTimingActivation[] = [
    { period: 'MD', planet: Planet.SUN, effect: 'ACTIVATES', evidenceIds: ['LEGACY-MD'] },
    { period: 'AD', planet: Planet.SUN, effect: 'ACTIVATES', evidenceIds: ['LEGACY-AD'] },
    { period: 'PD', planet: Planet.SUN, effect: 'ACTIVATES', evidenceIds: ['LEGACY-PD'] }
  ];
  const c11: CareerFinalSynthesisResult = {
    reasoningVersion: 'C11', domain: 'CAREER', finalStatus: 'MIXED',
    finalDirection: 'MIXED', finalStrength: 'STRONG', confidence: 'MEDIUM',
    confidenceCoverage: {
      status: 'INSUFFICIENT', quality: 'LOW', layers: [],
      missingRequiredLayers: ['NATAL'], missingSupportingLayers: ['DASHA', 'D10', 'EXPRESSION'],
      missingOptionalLayers: ['TRANSIT'], provenance: 'NOT_PROVIDED'
    },
    confidenceReasons: [], natalDirection: 'SUPPORT', natalStrength: 'STRONG',
    expressionStatus: 'UNAVAILABLE', d10Direction: 'UNAVAILABLE', d10Effect: 'UNKNOWN',
    dashaEffect: 'CHALLENGES', dashaDirection: 'CHALLENGE', timingStatus: 'UNKNOWN',
    transitDirection: 'UNAVAILABLE', currentPressure: 'UNKNOWN',
    expressions: [], strongestExpressions: [], challengedExpressions: [], conflicts: [],
    contradictoryDashaEvidence: [], evidenceIds: [], sourceIds: [], ruleIds: [],
    evidenceTrace: { evidenceIds: [], sourceIds: [], ruleIds: [] },
    statement: 'Technical diagnostic, not presentation',
    presentation: { headline: 'Mixed Career Outlook', statement: 'C11 canonical presentation' }
  };
  const domain = (name: 'CAREER' | 'WEALTH') => createDomainInterpretation({
    domain: name, natalPromise: createNatalPromise({ strength: 'STRONG', statement: 'Fixture' }),
    conclusion: createDomainConclusion({ strength: 'STRONG', confidence: 'MODERATE', statement: 'Fixture conclusion' }),
    asOf
  });
  const emptyWealth = domain('WEALTH');
  const makeCareer = (
    source: CareerDashaCanonicalAnalysis | undefined,
    old: readonly CareerTimingActivation[] | undefined = legacy,
    final?: CareerFinalSynthesisResult
  ): DomainInterpretation => ({
    ...domain('CAREER'),
    evidence: source ? mapC9FixtureEvidence(source).evidence : [],
    timingActivations: old,
    conclusionData: {
      ...(source ? { internalArtifacts: { canonicalDashaAnalysis: source } } : {}),
      ...(final ? { canonicalCareerFinalSynthesis: final } : {})
    }
  });
  const map = (career: DomainInterpretation, wealth = emptyWealth) =>
    buildLifeAnalysisViewModel(buildLifeAnalysis([career, wealth]), career, wealth, []);
  const project = (source: CareerDashaCanonicalAnalysis, final?: CareerFinalSynthesisResult) =>
    map(makeCareer(source, legacy, final)).careerDetail!;
  const withoutCareerResolution = (career: DomainInterpretation) => {
    // Build upstream analysis before installing spies. Wealth intentionally has
    // no active legacy chain, so zero resolver calls is a meaningful assertion.
    const analysis = buildLifeAnalysis([career, emptyWealth]);
    const resolve = vi.spyOn(hierarchyResolver, 'resolveDashaHierarchy');
    const synthesize = vi.spyOn(careerHierarchyCompatibility, 'synthesizeCareerDashaHierarchy');
    const combine = vi.spyOn(hierarchyUtils, 'combineTimingHierarchy');
    try {
      const detail = buildLifeAnalysisViewModel(analysis, career, emptyWealth, []).careerDetail!;
      expect(resolve).not.toHaveBeenCalled();
      expect(synthesize).not.toHaveBeenCalled();
      expect(combine).not.toHaveBeenCalled();
      expect(detail.dashaHierarchy).toBeUndefined();
      return detail;
    } finally {
      resolve.mockRestore();
      synthesize.mockRestore();
      combine.mockRestore();
    }
  };

  describe('A — canonical projection', () => {
    it.each([
      ['001', 'SUPPORT'], ['002', 'CHALLENGE'], ['003', 'NEUTRAL'], ['004', 'MIXED']
    ] as const)('C4C-%s preserves direction %s verbatim', (_id, direction) => {
      // Intervention on a producer field, not a hierarchy rule example.
      const source = { ...canonical, overallDirection: direction };
      const detail = project(source);
      expect(detail.currentTimingEffect).toBe(direction);
      expect(detail.canonicalDashaProjection?.canonical).toBe(source);
      expect(detail.timing?.canonicalOverallDirection).toBe(direction);
    });
    it('C4C-005 retains null effect and unresolved state without resolver', () => {
      const detail = withoutCareerResolution(makeCareer(unresolved));
      expect(detail.timing?.canonicalOverallEffect).toBeNull();
      expect(detail.canonicalDashaProjection?.canonical.hierarchy?.overallEffect).toBeNull();
      expect(detail.timing?.canonicalResolutionStatus).toBe('NOT_ASSESSED');
      expect(detail.currentTimingEffect).toBe('UNAVAILABLE');
      expect(detail.timing?.pratyantardasha?.periodId).toBe(pdId);
    });
    it('C4C-006 retains governing and dominant levels', () => {
      expect(project(canonical).canonicalDashaProjection?.canonical.hierarchy).toMatchObject({
        governingLevel: 'MD', dominantLevel: 'AD', resolutionStatus: 'RESOLVED'
      });
    });
    it('C4C-007 retains subordinate refinements exactly', () => {
      expect(project(canonical).canonicalDashaProjection?.canonical.hierarchy?.subordinateRefinements)
        .toBe(hierarchy.subordinateRefinements);
    });
    it('C4C-008 retains concurrent challenge and relationship assessment', () => {
      const projected = project(canonical).canonicalDashaProjection?.canonical.hierarchy;
      expect(projected?.concurrentChallenge).toBe(hierarchy.concurrentChallenge);
      expect(projected?.relationshipAssessment).toBe(relationshipAssessment);
    });
    it('C4C-009 retains hierarchy diagnostics, rationale and original result', () => {
      expect(project(canonical).canonicalDashaProjection?.canonical.hierarchy).toBe(hierarchy);
      expect(hierarchy.rationale).toBe('Canonical hierarchy rationale');
      expect(hierarchy.diagnosticCodes).toHaveLength(1);
    });
    it('C4C-010 preserves all per-period facts via normalized timing', () => {
      const career = makeCareer(canonical);
      const detail = map(career).careerDetail!;
      expect(detail.canonicalDashaProjection?.timing).toBe(detail.timing);
      expect(detail.timing).toEqual(buildNormalizedCareerTiming(career, asOf));
      for (const [row, original] of [[detail.timing?.mahadasha, md], [detail.timing?.antardasha, ad], [detail.timing?.pratyantardasha, pd]] as const) {
        expect(row).toMatchObject({
          period: original.level, planet: original.planet, periodId: original.periodId,
          effect: original.effect, direction: original.direction, strength: original.strength,
          role: original.role, semanticStatus: original.semanticStatus, assessment: original.assessment,
          start: original.start, end: original.end, diagnostics: original.diagnostics
        });
        expect(row?.parentPeriodId).toBe(original.parentPeriodId);
      }
    });
    it('C4C-011 keeps C9 record IDs and emitted occurrence IDs distinct', () => {
      const career = makeCareer(canonical);
      const detail = map(career).careerDetail!;
      const projected = detail.timing?.pratyantardasha;
      expect(projected?.canonicalEvidenceIds).toEqual([evidence[2].id]);
      const emitted = career.evidence.filter(row => row.timing?.level === 'PD').map(row => row.id).sort((a,b) => a.localeCompare(b));
      expect(emitted).toHaveLength(2);
      expect(projected?.evidenceIds).toEqual(emitted);
      expect(projected?.evidenceIds).not.toContain(evidence[2].id);
    });
    it('C4C-012 preserves absent optional PD and its diagnostics', () => {
      const { planet: _planet, periodId: _id, parentPeriodId: _parent, start: _start, end: _end, ...slot } = pd;
      const missing: CareerDashaCanonicalPeriod = {
        ...slot, effect: 'INSUFFICIENT_DATA', direction: 'UNAVAILABLE', strength: 'UNDETERMINED',
        semanticStatus: 'UNAVAILABLE', reason: { code: 'PERIOD_UNAVAILABLE' },
        assessment: assessCareerDashaPeriod({ level: 'PD' }),
        diagnostics: ['C9_SEMANTIC_REQUIRED_ANALYSIS_UNAVAILABLE']
      };
      const detail = withoutCareerResolution(makeCareer({
        ...unresolved, pd: missing, hierarchy: undefined, evidence: evidence.slice(0, 2)
      }));
      expect(detail.timing).not.toHaveProperty('pratyantardasha');
      expect(detail.timing?.missingPratyantardasha).toMatchObject({ reason: missing.reason, diagnostics: missing.diagnostics });
      expect(detail.timing?.missingPratyantardasha).not.toHaveProperty('periodId');
      expect(detail.timing?.missingPratyantardasha).not.toHaveProperty('planet');
      expect(detail.timing?.missingPratyantardasha).not.toHaveProperty('start');
      expect(detail.timing?.mahadasha?.periodId).toBe(mdId);
      expect(detail.timing?.antardasha?.periodId).toBe(adId);
    });
  });

  describe('B — no duplicate interpretation', () => {
    it('C4C-013 legacy contradiction cannot replace canonical C9', () => {
      const detail = withoutCareerResolution(makeCareer(canonical, legacy));
      expect(detail.timing?.mahadasha).toMatchObject({ planet: Planet.JUPITER, effect: 'CHALLENGES', periodId: mdId });
      expect(detail.canonicalDashaProjection?.canonical.hierarchy).toBe(hierarchy);
      expect(detail.timing?.mahadasha?.evidenceIds).not.toContain('LEGACY-MD');
    });
    it('C4C-014 legacy present, C9 absent: no verdict or fabricated periods', () => {
      const detail = withoutCareerResolution(makeCareer(undefined));
      expect(detail.canonicalDashaProjection).toBeUndefined();
      expect(detail.currentTimingEffect).toBe('UNAVAILABLE');
      expect(detail.timing?.status).toBe('UNAVAILABLE');
      for (const key of ['mahadasha', 'antardasha', 'pratyantardasha']) expect(detail.timing).not.toHaveProperty(key);
    });
    it('C4C-015 conflicting duplicate legacy records cannot produce a verdict', () => {
      const detail = withoutCareerResolution(makeCareer(unresolved, [...legacy, { ...legacy[0], effect: 'CHALLENGES' }]));
      expect(detail.timing?.canonicalOverallEffect).toBeNull();
      expect(detail.currentTimingEffect).toBe('UNAVAILABLE');
    });
    it('C4C-016 canonical projection needs no legacy activations', () => {
      const career = { ...makeCareer(canonical), timingActivations: undefined };
      expect(withoutCareerResolution(career).canonicalDashaProjection?.canonical).toBe(canonical);
    });
    it('C4C-017 partial canonical input does not manufacture hierarchy', () => {
      const source = { ...unresolved, hierarchy: undefined };
      const detail = withoutCareerResolution(makeCareer(source));
      expect(detail.canonicalDashaProjection?.canonical.hierarchy).toBeUndefined();
      expect(detail.timing?.canonicalOverallEffect).toBeNull();
      expect(detail.timing?.mahadasha?.periodId).toBe(mdId);
    });
    it('C4C-018 same planet at different levels retains distinct period identity', () => {
      const timing = project(canonical).timing;
      expect(timing?.mahadasha?.planet).toBe(timing?.pratyantardasha?.planet);
      expect(timing?.mahadasha?.periodId).toBe(mdId);
      expect(timing?.pratyantardasha?.periodId).toBe(pdId);
      expect(timing?.pratyantardasha?.parentPeriodId).toBe(adId);
      expect(timing?.pratyantardasha?.evidenceIds).not.toEqual(timing?.mahadasha?.evidenceIds);
    });
  });

  describe('C — C11 continuity', () => {
    it('C4C-019 agreeing C9 and C11 effects keep separate source records', () => {
      const final = { ...c11, dashaEffect: 'PARTIALLY_ACTIVATES' as const };
      const detail = project(canonical, final);
      expect(detail.currentDashaEffect).toBe('PARTIALLY_ACTIVATES');
      expect(detail.canonicalDashaProjection?.canonical).toBe(canonical);
      expect(detail.canonicalFinalSynthesis).toBe(final);
    });
    it('C4C-020 differing C9 and C11 effects retain C11 badge', () => {
      const detail = project(canonical, c11);
      expect(detail.currentDashaEffect).toBe('CHALLENGES');
      expect(detail.timing?.canonicalOverallEffect).toBe('PARTIALLY_ACTIVATES');
      expect(detail.canonicalDashaProjection?.finalSynthesis).toBe(c11);
    });
    it('C4C-021 absent C11 keeps badge unavailable even if C9 resolved', () => {
      const detail = project(canonical);
      expect(detail.currentDashaEffect).toBe('UNAVAILABLE');
      expect(detail.timing?.canonicalOverallEffect).toBe('PARTIALLY_ACTIVATES');
      expect(detail.canonicalFinalSynthesis).toBeUndefined();
    });
    it('C4C-022 unresolved C9 cannot erase C11 confidence', () => {
      const detail = project(unresolved, c11);
      expect(detail.canonicalFinalSynthesis?.confidence).toBe('MEDIUM');
      expect(detail.confidenceCoverage).toBe(c11.confidenceCoverage);
      expect(detail.confidenceReasons).toBe(c11.confidenceReasons);
    });
    it('C4C-023 C11 direction and strength remain independent from C9', () => {
      const detail = project(unresolved, c11);
      expect(detail.canonicalFinalSynthesis?.finalDirection).toBe('MIXED');
      expect(detail.canonicalFinalSynthesis?.finalStrength).toBe('STRONG');
      expect(detail.currentTimingEffect).toBe('UNAVAILABLE');
    });
    it('C4C-024 C11 presentation and badge survive missing C9', () => {
      const detail = map(makeCareer(undefined, legacy, c11)).careerDetail!;
      expect(detail.headline).toBe(c11.presentation?.headline);
      expect(detail.statement).toBe(c11.presentation?.statement);
      expect(detail.currentDashaEffect).toBe(c11.dashaEffect);
      expect(detail.canonicalDashaProjection).toBeUndefined();
    });
  });

  const wealthActivations = (['MD', 'AD', 'PD'] as const).map(level => ({
    period: level, planet: Planet.JUPITER, effect: 'ACTIVATES' as const,
    dimensions: {
      accumulation: 'ACTIVATES' as const, gains: 'CHALLENGES' as const,
      fortune: 'DOES_NOT_ACTIVATE' as const, speculation: 'UNKNOWN' as const
    },
    evidenceIds: []
  }));
  const wealth = { ...emptyWealth, periodTimingActivations: wealthActivations };
  describe('D — Wealth isolation', () => {
    it('C4C-025 Wealth hierarchy equals existing compatibility synthesis', () => {
      expect(map(makeCareer(canonical), wealth).wealthDetail?.dashaHierarchy)
        .toEqual(synthesizeWealthDashaHierarchy(wealthActivations[0], wealthActivations[1], wealthActivations[2]));
    });
    it('C4C-026 missing Wealth hierarchy remains absent', () => {
      expect(map(makeCareer(canonical)).wealthDetail?.dashaHierarchy).toBeUndefined();
      expect(map(makeCareer(canonical)).wealthDetail?.currentDashaEffect).toBe('UNAVAILABLE');
    });
    it('C4C-027 dimension effects remain independent', () => {
      expect(map(makeCareer(canonical), wealth).wealthDetail?.dimensionTiming).toEqual(wealthActivations[0].dimensions);
    });
    it('C4C-028 Career C9 changes cannot change any Wealth detail', () => {
      expect(map(makeCareer(unresolved), wealth).wealthDetail).toEqual(map(makeCareer(canonical), wealth).wealthDetail);
    });
    it('C4C-029 Career evidence exclusion cannot change Wealth details', () => {
      const career = makeCareer(canonical);
      expect(map({ ...career, evidence: [] }, wealth).wealthDetail).toEqual(map(career, wealth).wealthDetail);
    });
    it('C4C-030 shared resolver utility remains active for Wealth only', () => {
      const combine = vi.spyOn(hierarchyUtils, 'combineTimingHierarchy');
      try {
        map(makeCareer(canonical), wealth);
        expect(combine).toHaveBeenCalledTimes(4);
      } finally { combine.mockRestore(); }
    });
  });

  describe('E — historical compatibility', () => {
    it('C4C-031 historical timing DTO remains readable without canonical fields', () => {
      const old: CareerTimingProduct = JSON.parse(JSON.stringify({
        status: 'AVAILABLE', mahadasha: { period: 'MD', effect: 'ACTIVATES', evidenceIds: ['OLD'] }
      }));
      expect(old.mahadasha?.effect).toBe('ACTIVATES');
      expect(old.mahadasha?.evidenceIds).toEqual(['OLD']);
      expect(old.canonicalOverallDirection).toBeUndefined();
    });
    it('C4C-032 missing historical direction never becomes neutral', () => {
      expect(deriveCareerTimingEffect({ status: 'AVAILABLE', mahadasha: { effect: 'ACTIVATES', evidenceIds: [] } })).toBe('UNAVAILABLE');
    });
    it('C4C-033 old Wealth detail retains hierarchy and dimension fields in JSON', () => {
      const detail = map(makeCareer(undefined), wealth).wealthDetail!;
      const restored = JSON.parse(JSON.stringify(detail));
      expect(restored.dashaHierarchy).toBeDefined();
      expect(restored.dimensionTiming).toEqual(detail.dimensionTiming);
      expect(restored.dashaHierarchy.overallEffect).toBeUndefined();
    });
    it('C4C-034 historical Career DTO is readable but cannot fabricate canonical hierarchy', () => {
      const old: LifeAnalysisCareerDetailViewModel = JSON.parse(JSON.stringify({
        natalPromise: 'STRONG', d10Relationship: 'UNAVAILABLE',
        dashaHierarchy: careerHierarchyCompatibility.synthesizeCareerDashaHierarchy(legacy[0], legacy[1], legacy[2])
      }));
      expect(old.dashaHierarchy).toBeDefined();
      expect(old.canonicalDashaProjection).toBeUndefined();
      expect(withoutCareerResolution(makeCareer(undefined)).canonicalDashaProjection).toBeUndefined();
    });
  });
});
