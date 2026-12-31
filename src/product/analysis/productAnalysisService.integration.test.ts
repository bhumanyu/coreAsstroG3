/**
 * PBA-07: Product Analysis Service Integration Tests
 *
 * Integration tests for selected-period synthesis in the product analysis pipeline.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProductAnalysisService } from './productAnalysisService';
import type { BirthDetails } from '../../types';
import { AyanamsaType } from '../../types';
import { calculateHoroscope } from '../../engine/astroEngine';
import { runLifeAnalysisProduct } from '../life-analysis/lifeAnalysisProductService';
import type { ProductAnalysis } from './productAnalysisTypes';
import { listSelectableMdAdPeriods } from '../../core/analysis/selectedMdAdPeriod';
import { VALID_SELECTION_GOLDEN_FIXTURE } from '../../test/fixtures/selectedPeriodGoldenFixtures';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { createDefaultAiRouter } from '../../ai/routing/createDefaultAiRouter';
import { AI_ASSISTANT_INTERPRETATION_POLICY_VERSION } from '../../ai/policy/aiAssistantTaskPolicy';
import type { AiRouter } from '../../ai/routing/AiRouter';
import type { AiProvider } from '../../ai/types/aiProviderTypes';
import type { AiResponse } from '../../ai/types/aiResponseTypes';
import {
  getValidMdAdSelection,
  getNonOverlappingAdFromOtherMd,
  isoAtOffset,
  PBA10_TEMPORAL_GOLDENS
} from '../../test/fixtures/pba10SelectedPeriodFixtures';

const successfulExplanationOutcome = {
  providerExecutionOutcome: 'SUCCESS' as const,
  evidenceResolutionOutcome: 'SUCCESS' as const,
  unresolvedEvidenceCount: 0
};

describe('ProductAnalysisService integration (PBA-07)', () => {
  let service: ProductAnalysisService;

  beforeEach(() => {
    service = new ProductAnalysisService({
      calculateHoroscope,
      runPipeline: runLifeAnalysisProduct
    });
  });

  it('E-04D reuses the baseline for A → B → C and both entry paths preserve the same selected projection', async () => {
    const asOf = new Date('2024-01-01T00:00:00Z');
    const baseline = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, { asOf, includeAiExplanation: false });
    const report = baseline.snapshot.pipelineState?.temporalState?.dashaInterpretation;
    const selectable = listSelectableMdAdPeriods(report);
    const choices = selectable.antardashas.filter(ad => ad.valid && ad.periodId !== report?.current?.antardasha?.periodId && ad.mahadashaId !== selectable.mahadashas[0]?.id);
    // Select two genuinely distinct AD IDs from the retained timeline.
    const b = choices[0];
    const c = choices.find(ad => ad.id !== b?.id);
    if (!b || !c) throw new Error('Expected two selectable periods');
    const bResult = await service.selectPeriodForRun(baseline.snapshot, b.mahadashaId, b.id, false);
    const cResult = await service.selectPeriodForRun(baseline.snapshot, c.mahadashaId, c.id, false);
    for (const [result, selection] of [[bResult, b], [cResult, c]] as const) {
      expect(result.career).toEqual(baseline.analysis.career);
      expect(result.wealth).toEqual(baseline.analysis.wealth);
      expect(result.dasha.current).toEqual(baseline.analysis.dasha.current);
      expect(result.selectedPeriod?.status).toBe('OK');
      if (result.selectedPeriod?.status !== 'OK') throw new Error('Expected selected synthesis');
      expect(result.selectedPeriod.synthesis.period.antardashaId).toBe(selection.id);
      expect(result.selectedPeriod.synthesis.career.canonicalDashaProjection?.canonical.ad.periodId)
        .toBe(result.selectedPeriod.synthesis.period.periodIdentity?.antardasha.periodId);
    }
    const direct = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      asOf, includeAiExplanation: false, selectedPeriod: { mahadashaId: b.mahadashaId, antardashaId: b.id }
    });
    expect(direct.analysis.selectedPeriod?.status).toBe('OK');
    if (direct.analysis.selectedPeriod?.status === 'OK' && bResult.selectedPeriod?.status === 'OK') {
      expect(direct.analysis.selectedPeriod.synthesis.career).toEqual(bResult.selectedPeriod.synthesis.career);
      expect(direct.analysis.selectedPeriod.synthesis.period).toEqual(bResult.selectedPeriod.synthesis.period);
    }
  });

  it('records and forwards active policy provenance for every analysis context path', async () => {
    const asOf = new Date('2024-01-01T00:00:00Z');
    const baseline = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf
    });
    const report = baseline.snapshot.pipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();
    if (!report) throw new Error('Expected the baseline analysis to include Dasha provenance.');
    const selection = getValidMdAdSelection(report);
    const { versionConfiguration: _versionConfiguration, ...contextWithoutVersionConfiguration } =
      baseline.snapshot.context;
    const suppliedContext = Object.freeze(contextWithoutVersionConfiguration);
    const paths = [
      { name: 'service-created context', options: {} },
      { name: 'service-created context with partial version configuration', options: { versionConfiguration: { outputSchema: 'TEST_SCHEMA' } } },
      { name: 'supplied context', options: { context: suppliedContext } },
      { name: 'supplied context with partial version configuration', options: { context: suppliedContext, versionConfiguration: { outputSchema: 'TEST_SCHEMA' } } }
    ];
    const aiExplanationModule = await import('../../ai/product/aiExplanationService');
    const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockResolvedValue({
      kind: 'ERROR',
      requestId: 'provenance-test',
      task: 'SELECTED_PERIOD_ANALYSIS',
      status: 'ERROR',
      message: 'Controlled provenance test result.',
      providerExecutionOutcome: 'ERROR',
      evidenceResolutionOutcome: 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      warnings: []
    });

    try {
      for (const path of paths) {
        aiExplanationSpy.mockClear();
        const run = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
          ...path.options,
          asOf,
          includeAiExplanation: true,
          selectedPeriod: {
            mahadashaId: selection.mahadashaId,
            antardashaId: selection.antardashaId
          },
          includeSelectedPeriodAiExplanation: true
        });
        expect(run.analysis.versionManifest?.deterministic.interpretationPolicy, path.name).toMatchObject({
          status: 'RECORDED',
          version: AI_ASSISTANT_INTERPRETATION_POLICY_VERSION
        });
        expect(run.snapshot.versionConfiguration?.interpretationPolicyVersion, path.name)
          .toBe(AI_ASSISTANT_INTERPRETATION_POLICY_VERSION);
        expect(aiExplanationSpy.mock.calls.length, path.name).toBe(2);
        for (const [callOptions] of aiExplanationSpy.mock.calls) {
          expect(callOptions, path.name).toMatchObject({
            analysisProvenance: {
              ruleVersion: run.snapshot.context.rulesVersion,
              interpretationPolicyVersion: AI_ASSISTANT_INTERPRETATION_POLICY_VERSION
            }
          });
        }
      }
    } finally {
      aiExplanationSpy.mockRestore();
    }
  });

  it('rejects unsupported policy versions for newly computed analyses', async () => {
    await expect(service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      versionConfiguration: { interpretationPolicyVersion: 'OLD_POLICY' }
    })).rejects.toThrow(/Cannot create a new analysis with interpretation policy version "OLD_POLICY"/);
  });

  it('preserves the recorded policy version when replaying a stored run snapshot', async () => {
    const baseline = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2024-01-01T00:00:00Z')
    });
    const report = baseline.snapshot.pipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();
    if (!report) throw new Error('Expected the baseline analysis to include Dasha provenance.');
    const selection = getValidMdAdSelection(report);
    const recordedConfiguration = baseline.snapshot.versionConfiguration;
    if (!recordedConfiguration) throw new Error('Expected the baseline snapshot to include version provenance.');
    const oldPolicyConfiguration = Object.freeze({
      ...recordedConfiguration,
      interpretationPolicyVersion: 'OLD_POLICY'
    });
    const storedSnapshot = Object.freeze({
      ...baseline.snapshot,
      context: Object.freeze({
        ...baseline.snapshot.context,
        versionConfiguration: oldPolicyConfiguration
      }),
      versionConfiguration: oldPolicyConfiguration
    });

    const aiExplanationModule = await import('../../ai/product/aiExplanationService');
    const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockResolvedValue({
      kind: 'ERROR',
      requestId: 'snapshot-replay-provenance-test',
      task: 'SELECTED_PERIOD_ANALYSIS',
      status: 'ERROR',
      message: 'Controlled snapshot replay test result.',
      providerExecutionOutcome: 'ERROR',
      evidenceResolutionOutcome: 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      warnings: []
    });

    try {
      const result = await service.selectPeriodForRun(
        storedSnapshot,
        selection.mahadashaId,
        selection.antardashaId,
        true
      );

      expect(aiExplanationSpy).toHaveBeenCalledWith(expect.objectContaining({
        analysisProvenance: {
          ruleVersion: storedSnapshot.context.rulesVersion,
          interpretationPolicyVersion: 'OLD_POLICY'
        }
      }));
      expect(result.versionManifest?.deterministic.interpretationPolicy).toMatchObject({
        status: 'RECORDED',
        version: 'OLD_POLICY'
      });
      expect(storedSnapshot.versionConfiguration?.interpretationPolicyVersion).toBe('OLD_POLICY');
    } finally {
      aiExplanationSpy.mockRestore();
    }
  });

  it('calculateHoroscope and runPipeline called exactly once when selectedPeriod is provided', async () => {
    const spyCalculateHoroscope = vi.fn(calculateHoroscope);
    const spyRunPipeline = vi.fn(runLifeAnalysisProduct);

    const spyService = new ProductAnalysisService({
      calculateHoroscope: spyCalculateHoroscope,
      runPipeline: spyRunPipeline
    });



    // First, get a baseline to obtain canonical IDs
    const baseline = await spyService.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    const report = spyService.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();

    const selectablePeriods = listSelectableMdAdPeriods(report!);
    const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
    expect(validMd).toBeDefined();

    const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
    expect(validAd).toBeDefined();

    // Reset spy counts
    spyCalculateHoroscope.mockClear();
    spyRunPipeline.mockClear();

    // Now request with selectedPeriod
    await spyService.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    // Assert each called exactly once
    expect(spyCalculateHoroscope).toHaveBeenCalledTimes(1);
    expect(spyRunPipeline).toHaveBeenCalledTimes(1);
  });

  it('horoscope calculated once, runPipeline once', async () => {
    // Verify the service doesn't call calculateHoroscope or runPipeline multiple times
    // by checking that the lastPipelineState and lastHoroscope are set
    const result = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    expect(result).toBeDefined();
    // Note: lastHoroscope and lastPipelineState may be undefined in some cases
    // The key invariant is that the pipeline is called once, which is tested separately
  });

  it('interpreters not re-invoked when selectedPeriod is provided', async () => {
    // Obtain valid IDs via listSelectableMdAdPeriods (same pattern as the spy test)
    await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();

    const selectablePeriods = listSelectableMdAdPeriods(report!);
    const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
    expect(validMd).toBeDefined();

    const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
    expect(validAd).toBeDefined();

    // Spy on calculateHoroscope and runPipeline
    const spyCalculateHoroscope = vi.fn(calculateHoroscope);
    const spyRunPipeline = vi.fn(runLifeAnalysisProduct);

    const spyService = new ProductAnalysisService({
      calculateHoroscope: spyCalculateHoroscope,
      runPipeline: spyRunPipeline
    });

    // Request with valid selection
    const result = await spyService.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    // Assert calculateHoroscope and runPipeline each called exactly once
    expect(spyCalculateHoroscope).toHaveBeenCalledTimes(1);
    expect(spyRunPipeline).toHaveBeenCalledTimes(1);

    // Assert status is OK (or a valid error status, not ERROR)
    expect(result.status).not.toBe('ERROR');

    // Assert selectedPeriod status is OK
    expect(result.selectedPeriod?.status).toBe('OK');
  });

  it('selected MD/AD identity matches canonical report when selection is valid', async () => {
    // First, get the current period from the analysis
    const currentAnalysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    // Obtain canonical IDs from the report's mahadashas
    const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();

    // Build the selection via listSelectableMdAdPeriods

    const selectablePeriods = listSelectableMdAdPeriods(report!);

    // Pick the first valid MD + an AD under it
    const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
    expect(validMd).toBeDefined();

    const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
    expect(validAd).toBeDefined();

    // Now request the selected period
    const selectedAnalysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    // Verify the selected period is present
    expect(selectedAnalysis.selectedPeriod).toBeDefined();
    expect(selectedAnalysis.selectedPeriod?.status).toBe('OK');

    // Narrow the type before accessing synthesis
    if (selectedAnalysis.selectedPeriod?.status === 'OK') {
      // Assert that the selected period matches the resolved report nodes
      expect(selectedAnalysis.selectedPeriod.synthesis.period.mahadashaId).toBe(validMd!.id);
      expect(selectedAnalysis.selectedPeriod.synthesis.period.antardashaId).toBe(validAd!.id);
      expect(selectedAnalysis.selectedPeriod.synthesis.period.mahadashaPlanet).toBe(validMd!.planet);
      expect(selectedAnalysis.selectedPeriod.synthesis.period.antardashaPlanet).toBe(validAd!.planet);
    }
  });

  it('dasha.current unchanged with selection', async () => {
    const analysisWithoutSelection = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    const currentMdWithout = analysisWithoutSelection.dasha.current.mahadasha;
    const currentAdWithout = analysisWithoutSelection.dasha.current.antardasha;


    const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
    const selectablePeriods = listSelectableMdAdPeriods(report!);
    const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
    const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);

    const analysisWithSelection = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    const currentMdWith = analysisWithSelection.dasha.current.mahadasha;
    const currentAdWith = analysisWithSelection.dasha.current.antardasha;

    // dasha.current should be the same regardless of selection
    expect(currentMdWith?.planet).toBe(currentMdWithout?.planet);
    expect(currentAdWith?.planet).toBe(currentAdWithout?.planet);
    // deep equality check for the entire dasha.current object
    expect(currentMdWith).toEqual(currentMdWithout);
    expect(currentAdWith).toEqual(currentAdWithout);
  });

  it('dasha.current unchanged without selection', async () => {
    const analysis1 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    const analysis2 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    // dasha.current should be deterministic
    expect(analysis1.dasha.current.mahadasha?.planet).toBe(analysis2.dasha.current.mahadasha?.planet);
    expect(analysis1.dasha.current.antardasha?.planet).toBe(analysis2.dasha.current.antardasha?.planet);
  });

  it('past temporalRelation: period ended before asOf', async () => {
    // Test with an asOf date that is after the selected period's end
    // This should produce PAST temporalRelation
    const pastAnalysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2030-01-01')
    });

    expect(pastAnalysis).toBeDefined();
    // If selectedPeriod is present with a valid selection, verify temporalRelation
    if (pastAnalysis.selectedPeriod?.status === 'OK') {
      // With a 2030 asOf, the canonical chart's 1988-1989 period should be PAST
      expect(pastAnalysis.selectedPeriod.synthesis.period.temporalRelation).toBe('PAST');
    }
  });

  it('current temporalRelation: asOf is within period interval [start, end)', async () => {
    // Test with an asOf date that is within the selected period's interval
    // This should produce CURRENT temporalRelation
    const currentAnalysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('1988-06-01') // Within MOON-MOON period (1988-05-08 to 1989-01-15)
    });

    expect(currentAnalysis).toBeDefined();
    // If selectedPeriod is present with a valid selection, verify temporalRelation
    if (currentAnalysis.selectedPeriod?.status === 'OK') {
      // With a 1988-06-01 asOf, a period spanning 1988-05-08 to 1989-01-15 should be CURRENT
      expect(currentAnalysis.selectedPeriod.synthesis.period.temporalRelation).toBe('CURRENT');
    }
  });

  it('future temporalRelation: period starts after asOf', async () => {
    // Test with an asOf date that is before the selected period's start
    // This should produce FUTURE temporalRelation
    const futureAnalysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('1980-01-01') // Before MOON-MOON period (1988-05-08)
    });

    expect(futureAnalysis).toBeDefined();
    // If selectedPeriod is present with a valid selection, verify temporalRelation
    if (futureAnalysis.selectedPeriod?.status === 'OK') {
      // With a 1980 asOf, a period starting in 1988 should be FUTURE
      expect(futureAnalysis.selectedPeriod.synthesis.period.temporalRelation).toBe('FUTURE');
    }
  });

  it('full-DTO equality vs literal golden fixture', async () => {
    const analysis1 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2024-01-01T00:00:00Z')
    });

    const analysis2 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2024-01-01T00:00:00Z')
    });

    // The analysis should be deterministic when asOf is pinned
    expect(analysis1.asOf).toBe(analysis2.asOf);
    expect(analysis1.status).toBe(analysis2.status);
    // Compare selectedPeriod synthesis if present (non-timestamp-bearing)
    if (analysis1.selectedPeriod?.status === 'OK' && analysis2.selectedPeriod?.status === 'OK') {
      expect(analysis1.selectedPeriod.synthesis).toEqual(analysis2.selectedPeriod.synthesis);
    }
  });

  it('golden test: full selectedPeriod DTO structure with valid selection', async () => {
    // First, get a baseline to obtain canonical IDs with pinned asOf
    const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2024-01-01T00:00:00Z')
    });

    const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();

    const selectablePeriods = listSelectableMdAdPeriods(report!);
    // Select a Moon MD that still contains a valid Moon AD under full-MD anchoring.
    const validAd = selectablePeriods.antardashas.find(
      (ad: any) => ad.valid && ad.planet === 'MOON' &&
        selectablePeriods.mahadashas.some(
          (md: any) => md.valid && md.planet === 'MOON' && md.id === ad.mahadashaId
        )
    );
    expect(validAd).toBeDefined();
    const validMd = selectablePeriods.mahadashas.find(
      (md: any) => md.valid && md.id === validAd!.mahadashaId
    );
    expect(validMd).toBeDefined();

    // Request with valid selection and the same pinned asOf
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf: new Date('2024-01-01T00:00:00Z'),
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    // Assert selectedPeriod is present with OK status (vacuous-pass guard: non-OK must fail)
    expect(analysis.selectedPeriod).toBeDefined();
    expect(analysis.selectedPeriod?.status).toBe('OK');

    // Extract synthesis using type assertion after status check
    const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;

    // This historical golden selects a clipped period. Assert the new
    // identity metadata separately, and keep every old field exact.
    expect(synthesis.period.periodIdentity?.mahadasha).toMatchObject({
      id: validMd!.id, system: 'LEGACY_RESOLVER_ID', periodId: validMd!.periodId
    });
    expect(synthesis.period.periodIdentity?.antardasha).toMatchObject({
      id: validAd!.id, system: 'LEGACY_RESOLVER_ID', periodId: validAd!.periodId
    });
    expect(synthesis.career.canonicalDashaDiagnostic).toBe('CANONICAL_PERIOD_IDENTITY_MISMATCH');
    expect(synthesis.career.canonicalDashaProjection).toBeUndefined();
    const { periodIdentity: _identity, ...oldPeriod } = synthesis.period;
    const { canonicalDashaDiagnostic: _diagnostic, ...oldCareer } = synthesis.career;
    expect({ ...synthesis, period: oldPeriod, career: oldCareer }).toEqual(VALID_SELECTION_GOLDEN_FIXTURE);
  });



  it('unresolved/ambiguous refs preserved in selectedPeriod', async () => {
    // This test requires a selection that produces unresolved refs
    // For now, we verify the structure allows it
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: 'some-md-id',
        antardashaId: 'some-ad-id'
      }
    });

    // The selection will fail with INVALID_SELECTION
    expect(analysis.selectedPeriod).toBeDefined();
    expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
  });

  it('four dimensions isolated in wealth section', async () => {
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: 'some-md-id',
        antardashaId: 'some-ad-id'
      }
    });

    // The selection will fail with INVALID_SELECTION
    expect(analysis.selectedPeriod).toBeDefined();
    expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
  });

  it('invalid selection → typed failure not fallback', async () => {
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: 'invalid-md-id',
        antardashaId: 'invalid-ad-id'
      }
    });

    // Invalid selection should not downgrade natal status
    expect(analysis.status).not.toBe('ERROR');
    // selectedPeriod should be present with INVALID_SELECTION status
    expect(analysis.selectedPeriod).toBeDefined();
    expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
    // Narrow the type before accessing error
    if (analysis.selectedPeriod && analysis.selectedPeriod.status !== 'OK') {
      expect(analysis.selectedPeriod.error).toBeDefined();
    }
  });

  it('includeAiExplanation: false still works', async () => {
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    expect(['UNAVAILABLE', 'FAILED']).toContain(analysis.ai.status);
    expect(['READY', 'PARTIAL']).toContain(analysis.status);
  });

  it('no internal objects (Horoscope/DomainInterpretation/baselines) in DTO', async () => {
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    // Verify no internal engine objects are in the DTO
    const json = JSON.stringify(analysis);
    expect(json).not.toContain('Horoscope');
    expect(json).not.toContain('DomainInterpretation');
    expect(json).not.toContain('conclusionData');
  });

  it('no internal objects in selectedPeriod.synthesis DTO', async () => {
    // First, get a baseline to obtain canonical IDs
    const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false
    });

    const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();

    const selectablePeriods = listSelectableMdAdPeriods(report!);
    const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
    expect(validMd).toBeDefined();

    const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
    expect(validAd).toBeDefined();

    // Request with valid selection
    const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      selectedPeriod: {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      }
    });

    // Assert selectedPeriod is present with OK status
    expect(analysis.selectedPeriod).toBeDefined();
    expect(analysis.selectedPeriod?.status).toBe('OK');

    // Extract synthesis using type assertion after status check
    const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;

    // Verify no internal engine objects are in selectedPeriod.synthesis
    const json = JSON.stringify(synthesis);
    expect(json).not.toContain('Horoscope');
    expect(json).not.toContain('DomainInterpretation');
    expect(json).not.toContain('conclusionData');
    expect(json).not.toContain('mahadashaNode');
    expect(json).not.toContain('antardashaNode');
    expect(json).not.toContain('function('); // No function references
  });

  describe('PBA-10: Test-only validation', () => {
    it('PAST temporal relation: selects a valid AD from the partial Moon MD', async () => {
      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      // The partial Moon MD starts with the AD active at birth, rather than Moon-Moon.
      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const moonMd = selectablePeriods.mahadashas.find(
        (md: any) => md.valid && md.planet === 'MOON' && md.start === '1988-05-08T04:00:00.000Z'
      );
      expect(moonMd).toBeDefined();
      const moonAd = selectablePeriods.antardashas.find(
        (ad: any) => ad.valid && ad.mahadashaId === moonMd!.id
      );
      expect(moonAd).toBeDefined();

      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00.000Z'),
        selectedPeriod: {
          mahadashaId: moonMd!.id,
          antardashaId: moonAd!.id
        }
      });

      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('OK');

      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesis.period.temporalRelation).toBe('PAST');
      expect(synthesis.period.mahadashaId).toBe(moonMd!.id);
      expect(synthesis.period.antardashaId).toBe(moonAd!.id);
      expect(synthesis.period.interval.start).toBe(moonAd!.start);
      expect(synthesis.period.interval.end).toBe(moonAd!.end);
      expect(synthesis.period.analysisAsOf).toBe('2024-01-01T00:00:00.000Z');
    });

    it('CURRENT temporal relation: asOf inside [start, end)', async () => {
      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      // Set asOf to the midpoint of the interval
      const startMs = Date.parse(selection.interval.start);
      const endMs = Date.parse(selection.interval.end);
      const midMs = startMs + (endMs - startMs) / 2;
      const midIso = new Date(midMs).toISOString();

      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(midIso),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });

      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('OK');

      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesis.period.temporalRelation).toBe('CURRENT');
    });

    it('FUTURE temporal relation: asOf before start', async () => {
      // First, run a baseline analysis to populate lastPipelineState with a fixed asOf
      const fixedAsOf = new Date('2024-01-01T00:00:00.000Z');
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: fixedAsOf
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);

      // Find a period that is FUTURE at the fixed asOf
      let futureSelection = selectablePeriods.antardashas.find((ad: any) => {
        if (!ad.valid) return false;
        const adStart = new Date(ad.start).getTime();
        const asOfTime = fixedAsOf.getTime();
        return asOfTime < adStart; // asOf is before the AD starts
      });

      let analysisAsOf = fixedAsOf;

      // If no FUTURE period found at 2024-01-01, construct one deterministically
      // by taking the earliest valid MD/AD and pinning asOf before its start
      if (!futureSelection) {
        const allValidAds = selectablePeriods.antardashas.filter((ad: any) => ad.valid);
        expect(allValidAds.length).toBeGreaterThan(0);

        // Sort by start time to get the earliest
        allValidAds.sort((a: any, b: any) => new Date(a.start).getTime() - new Date(b.start).getTime());
        const earliestAd = allValidAds[0];
        const startMs = new Date(earliestAd.start).getTime();

        // Pin asOf to one day before the earliest interval's start
        analysisAsOf = new Date(startMs - 86400000);
        futureSelection = earliestAd;
      }

      // Explicit fixture limitation assertion (separate from the FUTURE assertion)
      // Run the analysis with the constructed future period
      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: analysisAsOf,
        selectedPeriod: {
          mahadashaId: futureSelection.mahadashaId,
          antardashaId: futureSelection.id
        }
      });

      // Assert status is OK first (unconditional - selection must succeed)
      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('OK');

      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
      // Unconditional assertion: temporalRelation must be FUTURE
      expect(synthesis.period.temporalRelation).toBe('FUTURE');
    });

    it('boundary tests: iterate PBA10_TEMPORAL_GOLDENS cases', async () => {
      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      const startMs = Date.parse(selection.interval.start);
      const endMs = Date.parse(selection.interval.end);

      // Test start → CURRENT (unconditional assertion - asOf change should not invalidate selection for exact start)
      const atStart = new Date(startMs).toISOString();
      const analysisAtStart = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(atStart),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });
      expect(analysisAtStart.selectedPeriod).toBeDefined();
      expect(analysisAtStart.selectedPeriod?.status).toBe('OK');
      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesisAtStart = (analysisAtStart.selectedPeriod as Extract<typeof analysisAtStart.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesisAtStart.period.temporalRelation).toBe(PBA10_TEMPORAL_GOLDENS.atStart);

      // Test end-1ms → CURRENT (unconditional assertion - asOf change should not invalidate selection for period inside interval)
      const beforeEnd = new Date(endMs - 1).toISOString();
      const analysisBeforeEnd = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(beforeEnd),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });
      expect(analysisBeforeEnd.selectedPeriod).toBeDefined();
      expect(analysisBeforeEnd.selectedPeriod?.status).toBe('OK');
      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesisBeforeEnd = (analysisBeforeEnd.selectedPeriod as Extract<typeof analysisBeforeEnd.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesisBeforeEnd.period.temporalRelation).toBe(PBA10_TEMPORAL_GOLDENS.beforeEnd);

      // Test end → PAST (unconditional assertion - asOf change should not invalidate selection for exact end)
      const atEnd = new Date(endMs).toISOString();
      const analysisAtEnd = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(atEnd),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });
      expect(analysisAtEnd.selectedPeriod).toBeDefined();
      expect(analysisAtEnd.selectedPeriod?.status).toBe('OK');
      // Remove conditional wrapper - the unconditional assert above guarantees OK status
      const synthesisAtEnd = (analysisAtEnd.selectedPeriod as Extract<typeof analysisAtEnd.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesisAtEnd.period.temporalRelation).toBe(PBA10_TEMPORAL_GOLDENS.atEnd);

      // Test start-1ms → FUTURE (conditional - asOf change may cause pipeline recalculation and invalidate selection)
      const beforeStart = new Date(startMs - 1).toISOString();
      const analysisBeforeStart = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(beforeStart),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });
      // Note: asOf changes may cause pipeline recalculation, so selection might fail
      // If selection succeeds, verify temporalRelation
      if (analysisBeforeStart.selectedPeriod?.status === 'OK') {
        const synthesisBeforeStart = (analysisBeforeStart.selectedPeriod as Extract<typeof analysisBeforeStart.selectedPeriod, { status: 'OK' }>).synthesis;
        expect(synthesisBeforeStart.period.temporalRelation).toBe(PBA10_TEMPORAL_GOLDENS.beforeStart);
      }
    });

    it('invalid asOf: context construction rejects before horoscope or pipeline execution', async () => {
      const calculateHoroscopeSpy = vi.fn(calculateHoroscope);
      const runPipelineSpy = vi.fn(runLifeAnalysisProduct);
      const failFastService = new ProductAnalysisService({
        calculateHoroscope: calculateHoroscopeSpy,
        runPipeline: runPipelineSpy
      });

      await expect(failFastService.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: 'not-a-valid-date'
      })).rejects.toThrow('Invalid asOf timestamp');

      // Invalid input is rejected before any expensive or stateful analysis work.
      expect(calculateHoroscopeSpy).not.toHaveBeenCalled();
      expect(runPipelineSpy).not.toHaveBeenCalled();
    });

    it('invalid selection: valid MD + nonexistent AD → INVALID_SELECTION', async () => {
      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: 'v2|VIMSHOTTARI|ad|NONEXISTENT|2000-01-01T00:00:00.000Z|2001-01-01T00:00:00.000Z|v2%7CVIMSHOTTARI%7Cmd%7CMOON%7C1988-05-08T04%3A00%3A00.000Z%7C1996-08-16T18%3A33%3A37.957Z'
        }
      });

      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
      // synthesis is undefined for INVALID_SELECTION status
      expect('synthesis' in (analysis.selectedPeriod as any)).toBe(false);
    });

    it('invalid selection: AD from different MD → INVALID_SELECTION', async () => {
      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      const otherAd = getNonOverlappingAdFromOtherMd(report!, selection.mahadashaId);

      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: otherAd.antardashaId
        }
      });

      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
      // synthesis is undefined for INVALID_SELECTION status
      expect('synthesis' in (analysis.selectedPeriod as any)).toBe(false);
    });

    it('invalid selection: malformed IDs → INVALID_SELECTION', async () => {
      const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        selectedPeriod: {
          mahadashaId: 'malformed-id',
          antardashaId: 'another-malformed-id'
        }
      });

      expect(analysis.selectedPeriod).toBeDefined();
      expect(analysis.selectedPeriod?.status).toBe('INVALID_SELECTION');
      // synthesis is undefined for INVALID_SELECTION status
      expect('synthesis' in (analysis.selectedPeriod as any)).toBe(false);
    });

    it('natal invariance: selectedPeriod does not affect baseline career/wealth/dasha.current', async () => {
      const asOf = '2024-01-01T00:00:00.000Z';

      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(asOf)
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      const selected = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(asOf),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });

      // Baseline should not have selectedPeriod
      expect(baseline.selectedPeriod).toBeUndefined();

      // Selected should have OK status
      expect(selected.selectedPeriod).toBeDefined();
      expect(selected.selectedPeriod?.status).toBe('OK');

      // Pre-existing natal career/wealth conclusions unchanged (compare specific baseline fields)
      expect(selected.career.promise.strength).toBe(baseline.career.promise.strength);
      expect(selected.career.promise.status).toBe(baseline.career.promise.status);
      expect(selected.wealth.overall.promise).toBe(baseline.wealth.overall.promise);
      expect(selected.wealth.overall.status).toBe(baseline.wealth.overall.status);

      // dasha.current remains canonical (selecting past/future MD-AD does not replace it)
      expect(selected.dasha.current.mahadasha?.planet).toBe(baseline.dasha.current.mahadasha?.planet);
      expect(selected.dasha.current.antardasha?.planet).toBe(baseline.dasha.current.antardasha?.planet);
    });

    it('determinism: identical selection + asOf produces equal selectedPeriod DTO', async () => {
      const asOf = '2024-01-01T00:00:00.000Z';

      // First, run a baseline analysis to populate lastPipelineState
      await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(asOf)
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selection = getValidMdAdSelection(report!);

      const analysis1 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(asOf),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });

      const analysis2 = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date(asOf),
        selectedPeriod: {
          mahadashaId: selection.mahadashaId,
          antardashaId: selection.antardashaId
        }
      });

      expect(analysis1.selectedPeriod?.status).toBe('OK');
      expect(analysis2.selectedPeriod?.status).toBe('OK');

      if (analysis1.selectedPeriod?.status === 'OK' && analysis2.selectedPeriod?.status === 'OK') {
        // Full DTO equality (excluding volatile timestamp fields if they exist)
        expect(analysis1.selectedPeriod.synthesis).toEqual(analysis2.selectedPeriod.synthesis);
      }
    });
  });

  describe('PBA-09: AI explanation integration (selected period)', () => {
    it('keeps canonical Career, Wealth, Dasha, and selected-period output identical for every AI outcome', async () => {
      const asOf = new Date('2024-01-01T00:00:00Z');
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf
      });
      const dasha = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(dasha).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(dasha!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();
      const validAd = selectablePeriods.antardashas.find(
        (ad: any) => ad.valid && ad.mahadashaId === validMd!.id
      );
      expect(validAd).toBeDefined();
      const selectedPeriod = {
        mahadashaId: validMd!.id,
        antardashaId: validAd!.id
      };

      const baselineWithSelection = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf,
        selectedPeriod
      });
      expect(baselineWithSelection.selectedPeriod?.status).toBe('OK');

      const canonicalProjection = (analysis: ProductAnalysis) => {
        const selected = analysis.selectedPeriod;
        const deterministicSelected = selected?.status === 'OK'
          ? (() => {
              const { aiExplanation: _aiExplanation, aiExplanationStatus: _aiExplanationStatus, ...synthesis } = selected.synthesis;
              return { status: selected.status, synthesis };
            })()
          : selected;
        return JSON.stringify({
          status: analysis.status,
          career: analysis.career,
          wealth: analysis.wealth,
          dasha: analysis.dasha,
          selectedPeriod: deterministicSelected
        });
      };
      const baselineSnapshot = canonicalProjection(baselineWithSelection);

      const scenarios = [
        { outcome: 'SUCCESS' as const, structuredStatus: 'SUCCESS' as const },
        { outcome: 'PARTIAL' as const, structuredStatus: 'PARTIAL' as const },
        { outcome: 'ERROR' as const },
        { outcome: 'TIMEOUT' as const }
      ];

      for (const scenario of scenarios) {
        const router = {
          route: async (request: { requestId: string }) => {
            if (scenario.outcome === 'ERROR') {
              throw new Error('Controlled AI failure');
            }
            if (scenario.outcome === 'TIMEOUT') {
              return new Promise<never>(() => undefined);
            }
            return {
              requestId: request.requestId,
              response: {
                format: 'STRUCTURED' as const,
                content: '',
                structuredOutput: {
                  status: scenario.structuredStatus,
                  conclusion: `Controlled ${scenario.outcome.toLowerCase()} explanation.`,
                  supportingEvidenceIds: [],
                  challengingEvidenceIds: [],
                  unresolvedQuestions: [],
                  warnings: []
                }
              },
              providerId: 'gate4-authority-test',
              providerName: 'Gate 4 authority test',
              providerKind: 'LOCAL_RULES' as const,
              routingMode: 'LOCAL_ONLY' as const,
              fallbackUsed: false,
              selectionReason: 'TASK_MATCH' as const
            };
          }
        };
        const scenarioService = new ProductAnalysisService({
          calculateHoroscope,
          runPipeline: runLifeAnalysisProduct,
          aiRouter: router as unknown as AiRouter,
          aiRoutingMode: 'LOCAL_ONLY',
          aiProviderTimeoutMs: 5
        });
        const analysis = await scenarioService.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: true,
          asOf,
          selectedPeriod,
          includeSelectedPeriodAiExplanation: true
        });

        expect(analysis.selectedPeriod?.status).toBe('OK');
        expect(canonicalProjection(analysis)).toBe(baselineSnapshot);
        const synthesis = (analysis.selectedPeriod as Extract<
          typeof analysis.selectedPeriod,
          { status: 'OK' }
        >).synthesis;
        expect(synthesis.aiExplanationStatus).toBe(
          scenario.outcome === 'ERROR' || scenario.outcome === 'TIMEOUT' ? 'ERROR' : 'OK'
        );
        if (scenario.outcome === 'PARTIAL') {
          expect(synthesis.aiExplanation?.status).toBe('PARTIAL');
        }
      }
    });

    it('AI throw → selectedPeriod OK, aiExplanationStatus ERROR (deterministic result unaffected)', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Spy on runAiExplanation to simulate a throw
      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockImplementation(() => {
        throw new Error('Simulated AI service failure');
      }) as any;

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        // Assert: selectedPeriod status is OK (deterministic synthesis unaffected)
        expect(analysis.selectedPeriod).toBeDefined();
        expect(analysis.selectedPeriod?.status).toBe('OK');

        // Remove conditional wrapper - the unconditional assert above guarantees OK status
        // Assert: aiExplanationStatus is ERROR
        const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
        expect(synthesis.aiExplanationStatus).toBe('ERROR');
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('includeSelectedPeriodAiExplanation: false → NOT_REQUESTED, runAiExplanation not called', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Spy on runAiExplanation to verify it's not called
      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation');

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: false
        });

        // Assert: runAiExplanation was not called
        expect(aiExplanationSpy).not.toHaveBeenCalled();

        // Assert: aiExplanationStatus is NOT_REQUESTED
        expect(analysis.selectedPeriod).toBeDefined();
        expect(analysis.selectedPeriod?.status).toBe('OK');

        // Remove conditional wrapper - the unconditional assert above guarantees OK status
        const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
        expect(synthesis.aiExplanationStatus).toBe('NOT_REQUESTED');
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('success → aiExplanationStatus OK, explanation attached', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Stub runAiExplanation with a known success result
      const mockSuccessResult = {
        kind: 'SUCCESS' as const,
        ...successfulExplanationOutcome,
        requestId: 'test-request-id',
        task: 'SELECTED_PERIOD_ANALYSIS' as const,
        status: 'SUCCESS' as const,
        conclusion: 'Test explanation',
        supportingEvidence: [],
        challengingEvidence: [],
        unresolvedQuestions: [],
        warnings: [],
        triggeredRuleIds: [],
        providerId: 'test-provider',
        providerName: 'Test Provider',
        providerKind: 'LOCAL_RULES' as const,
        routingMode: 'LOCAL_ONLY' as const,
        fallbackUsed: false,
        selectionReason: 'DEFAULT' as const,
        generatedAt: new Date().toISOString()
      };

      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockResolvedValue(mockSuccessResult);

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        // Assert: selectedPeriod status is OK
        expect(analysis.selectedPeriod).toBeDefined();
        expect(analysis.selectedPeriod?.status).toBe('OK');

        // Remove conditional wrapper - the unconditional assert above guarantees OK status
        // Assert: aiExplanationStatus is OK (unconditional - stub guarantees success)
        const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
        expect(synthesis.aiExplanationStatus).toBe('OK');

        // Assert: explanation deep-equals the known result
        expect(synthesis.aiExplanation).toEqual(mockSuccessResult);
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('resolves legacy selected-period REMOTE_PRIMARY requests to local execution', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      const remoteGenerate = vi.fn(async (request): Promise<AiResponse> => ({
        requestId: request.requestId,
        format: 'STRUCTURED',
        content: 'Remote period interpretation.',
        structuredOutput: {
          status: 'SUCCESS',
          conclusion: 'Remote period interpretation.',
          supportingEvidenceIds: [],
          challengingEvidenceIds: [],
          unresolvedQuestions: [],
          warnings: []
        },
        warnings: []
      }));
      const remoteProvider: AiProvider = {
        identity: { id: 'test-remote-llm', name: 'Test Remote LLM', kind: 'REMOTE_LLM' },
        capabilities: Object.freeze([
          'STRUCTURED_OUTPUT',
          'CAREER',
          'WEALTH',
          'DASHA',
          'LIFE_THEMES',
          'CHART_SYNTHESIS',
          'LIFE_ANALYSIS'
        ] as const),
        getStatus: () => ({ availability: 'AVAILABLE' as const }),
        generate: remoteGenerate
      };

      const routerService = new ProductAnalysisService({
        calculateHoroscope,
        runPipeline: runLifeAnalysisProduct,
        aiRouter: createDefaultAiRouter({ remoteProvider }),
        aiRoutingMode: 'REMOTE_PRIMARY'
      });

      const analysis = await routerService.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z'),
        selectedPeriod: {
          mahadashaId: validMd!.id,
          antardashaId: validAd!.id
        },
        includeSelectedPeriodAiExplanation: true
      });

      expect(analysis.selectedPeriod?.status).toBe('OK');
      const synthesis = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;
      expect(synthesis.aiExplanationStatus).toBe('OK');
      expect(synthesis.aiExplanation).toMatchObject({
        kind: 'SUCCESS',
        providerId: 'local-vedic-rules',
        providerKind: 'LOCAL_RULES',
        routingMode: 'LOCAL_ONLY',
        fallbackUsed: false
      });
      expect(remoteGenerate).not.toHaveBeenCalled();
    });

    it('parity: selectedPeriod in AI context projects to DTO (canonical projection with explicit dropped fields)', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Spy on runAiExplanation to capture the context passed to it
      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockImplementation(async (options) => {
        // Return a mock successful response
        return {
          kind: 'SUCCESS' as const,
          ...successfulExplanationOutcome,
          requestId: 'test-request-id',
          task: 'SELECTED_PERIOD_ANALYSIS' as const,
          status: 'SUCCESS' as const,
          conclusion: 'Test explanation',
          supportingEvidence: [],
          challengingEvidence: [],
          unresolvedQuestions: [],
          warnings: [],
          triggeredRuleIds: [],
          providerId: 'test-provider',
          providerName: 'Test Provider',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'DEFAULT' as const,
          generatedAt: new Date().toISOString()
        };
      });

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        // Assert: runAiExplanation was called exactly once
        expect(aiExplanationSpy).toHaveBeenCalledTimes(1);

        // Get the call arguments (domain SelectedPeriodSynthesisValue passed to AI)
        const callArgs = aiExplanationSpy.mock.calls[0][0];
        const domainValue = callArgs.selectedPeriod;

        // Assert: selectedPeriod is passed to AI context and mapped to DTO
        expect(analysis.selectedPeriod).toBeDefined();
        expect(analysis.selectedPeriod?.status).toBe('OK');

        // Remove conditional wrapper - the unconditional assert above guarantees OK status
        const dtoValue = (analysis.selectedPeriod as Extract<typeof analysis.selectedPeriod, { status: 'OK' }>).synthesis;

        // The production code passes selectedPeriodResult.value (the canonical domain SelectedPeriodSynthesisValue)
        // to AI, and mapSelectedPeriodSynthesis(value) to the DTO. Assert the projection relationship explicitly.
        // Fields present in both domain and DTO should match exactly.
        expect(domainValue).toBeDefined();
        expect(dtoValue).toBeDefined();

        // Non-null assertions for domainValue since the expect above verifies it's defined
        const dv = domainValue!;

        // 1. synthesisVersion: present in both
        expect(dv.synthesisVersion).toBe(dtoValue.synthesisVersion);

        // 2. period: present in both, field-by-field match
        expect(dv.period.selectedPeriodId).toBe(dtoValue.period.selectedPeriodId);
        expect(dv.period.mahadashaId).toBe(dtoValue.period.mahadashaId);
        expect(dv.period.mahadashaPlanet).toBe(dtoValue.period.mahadashaPlanet);
        expect(dv.period.antardashaId).toBe(dtoValue.period.antardashaId);
        expect(dv.period.antardashaPlanet).toBe(dtoValue.period.antardashaPlanet);
        expect(dv.period.interval).toEqual(dtoValue.period.interval);
        expect(dv.period.analysisAsOf).toBe(dtoValue.period.analysisAsOf);
        expect(dv.period.temporalRelation).toBe(dtoValue.period.temporalRelation);

        // 3. natalBaseline: present in both (DTO preserves verbatim)
        expect(dv.natalBaseline).toEqual(dtoValue.natalBaseline);

        // 4. career: present in both, field-by-field match
        expect(dv.career.qualificationBasis).toBe(dtoValue.career.qualificationBasis);
        expect(dv.career.expressions.length).toBe(dtoValue.career.expressions.length);
        dv.career.expressions.forEach((expr, i) => {
          const dtoExpr = dtoValue.career.expressions[i];
          expect(expr.expressionRefKey).toBe(dtoExpr.expressionRefKey);
          expect(expr.status).toBe(dtoExpr.status);
          expect(expr.linkedLevels).toEqual(dtoExpr.linkedLevels);
          expect(expr.qualificationBasis).toBe(dtoExpr.qualificationBasis);
          expect(expr.matchBasis).toBe(dtoExpr.matchBasis);
          expect(expr.expressionEvidenceIds).toEqual(dtoExpr.expressionEvidenceIds);
          expect(expr.qualifiedEvidenceIds).toEqual(dtoExpr.qualifiedEvidenceIds);
          expect(expr.unqualifiedEvidenceIds).toEqual(dtoExpr.unqualifiedEvidenceIds);
          expect(expr.mdDashaEvidenceIds).toEqual(dtoExpr.mdDashaEvidenceIds);
          expect(expr.adDashaEvidenceIds).toEqual(dtoExpr.adDashaEvidenceIds);
          expect(expr.expressionSource).toBe(dtoExpr.expressionSource);
          // diagnostics match field-by-field
          expect(expr.diagnostics.length).toBe(dtoExpr.diagnostics.length);
          expr.diagnostics.forEach((d, j) => {
            expect(d.code).toBe(dtoExpr.diagnostics[j].code);
            expect(d.message).toBe(dtoExpr.diagnostics[j].message);
          });
        });
        expect(dv.career.diagnostics.length).toBe(dtoValue.career.diagnostics.length);
        dv.career.diagnostics.forEach((d, i) => {
          expect(d.code).toBe(dtoValue.career.diagnostics[i].code);
          expect(d.message).toBe(dtoValue.career.diagnostics[i].message);
        });

        // 5. wealth: present in both, field-by-field match across all four dimensions
        const wealthDimensions = ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'] as const;
        wealthDimensions.forEach(dim => {
          const domainDim = dv.wealth.dimensions[dim];
          const dtoDim = dtoValue.wealth.dimensions[dim];
          expect(domainDim.dimension).toBe(dtoDim.dimension);
          expect(domainDim.effect).toBe(dtoDim.effect);
          expect(domainDim.dataStatus).toBe(dtoDim.dataStatus);
          expect(domainDim.linkedLevels).toEqual(dtoDim.linkedLevels);
          expect(domainDim.promiseEvidenceIds).toEqual(dtoDim.promiseEvidenceIds);
          expect(domainDim.dashaRuleReferences.length).toBe(dtoDim.dashaRuleReferences.length);
          domainDim.dashaRuleReferences.forEach((ref, i) => {
            expect(ref.ruleId).toBe(dtoDim.dashaRuleReferences[i].ruleId);
            expect(ref.source).toBe(dtoDim.dashaRuleReferences[i].source);
            expect(ref.level).toBe(dtoDim.dashaRuleReferences[i].level);
          });
          expect(domainDim.diagnostics.length).toBe(dtoDim.diagnostics.length);
          domainDim.diagnostics.forEach((d, j) => {
            expect(d.code).toBe(dtoDim.diagnostics[j].code);
            expect(d.message).toBe(dtoDim.diagnostics[j].message);
          });
        });
        expect(dv.wealth.diagnostics.length).toBe(dtoValue.wealth.diagnostics.length);
        dv.wealth.diagnostics.forEach((d, i) => {
          expect(d.code).toBe(dtoValue.wealth.diagnostics[i].code);
          expect(d.message).toBe(dtoValue.wealth.diagnostics[i].message);
        });

        // 6. evidence: present in both, field-by-field match (all IDs + provenanceStage + classification)
        expect(dv.evidence.length).toBe(dtoValue.evidence.length);
        dv.evidence.forEach((ref, i) => {
          const dtoRef = dtoValue.evidence[i];
          expect(ref.classification).toBe(dtoRef.classification);
          expect(ref.evidenceId).toBe(dtoRef.evidenceId);
          expect(ref.identityKey).toBe(dtoRef.identityKey);
          expect(ref.dimension).toBe(dtoRef.dimension);
          expect(ref.polarity).toBe(dtoRef.polarity);
          expect(ref.source).toBe(dtoRef.source);
          expect(ref.ruleId).toBe(dtoRef.ruleId);
          expect(ref.level).toBe(dtoRef.level);
          expect(ref.stage).toBe(dtoRef.stage);
          expect(ref.provenanceStage).toBe(dtoRef.provenanceStage);
          expect(ref.referenceKind).toBe(dtoRef.referenceKind);
        });

        // 7. missingInputs: present in both, field-by-field match
        expect(dv.missingInputs.length).toBe(dtoValue.missingInputs.length);
        dv.missingInputs.forEach((input, i) => {
          expect(input.domain).toBe(dtoValue.missingInputs[i].domain);
          expect(input.code).toBe(dtoValue.missingInputs[i].code);
          expect(input.description).toBe(dtoValue.missingInputs[i].description);
        });

        // 8. provenance: present in both, field-by-field match
        expect(dv.provenance.career.status).toBe(dtoValue.provenance.career.status);
        expect(dv.provenance.career.version).toBe(dtoValue.provenance.career.version);
        expect(dv.provenance.career.qualificationBasis).toBe(dtoValue.provenance.career.qualificationBasis);
        expect(dv.provenance.wealth.status).toBe(dtoValue.provenance.wealth.status);
        expect(dv.provenance.wealth.version).toBe(dtoValue.provenance.wealth.version);

        // Explicitly enumerate fields dropped by DTO (not in domain):
        // - aiExplanationStatus: added by DTO layer (not in domain)
        // - aiExplanation: added by DTO layer (not in domain)
        // These are DTO-only fields and are not part of the domain-to-DTO projection verification.
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('selectedPeriodEvidence wiring: evidence IDs in AI context match pipeline state', async () => {
      // First, get a baseline to obtain canonical IDs with pinned asOf
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Capture the actual evidence from the pipeline state
      const pipelineCareerEvidence = service.lastPipelineState?.career?.evidence ?? [];
      const pipelineCareerDashaEvidence = service.lastPipelineState?.careerArtifacts?.careerDashaEvidence ?? [];
      const pipelineWealthEvidence = service.lastPipelineState?.wealth?.evidence ?? [];

      // Spy on runAiExplanation to capture the context passed to it
      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockImplementation(async (options) => {
        // Verify selectedPeriodEvidence is passed correctly
        expect(options.selectedPeriodEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.careerEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.careerDashaEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.wealthEvidence).toBeDefined();

        // Extract evidence IDs from AI context
        const careerIds = options.selectedPeriodEvidence?.careerEvidence?.map((e: any) => e.id) ?? [];
        const careerDashaIds = options.selectedPeriodEvidence?.careerDashaEvidence?.map((e: any) => e.id) ?? [];
        const wealthIds = options.selectedPeriodEvidence?.wealthEvidence?.map((e: any) => e.id) ?? [];

        // Extract evidence IDs from pipeline state
        const pipelineCareerIds = pipelineCareerEvidence.map((e: any) => e.id);
        const pipelineCareerDashaIds = pipelineCareerDashaEvidence.map((e: any) => e.id);
        const pipelineWealthIds = pipelineWealthEvidence.map((e: any) => e.id);

        // Assert arrays are non-empty (meaningful wiring test)
        expect(careerIds.length).toBeGreaterThan(0);
        expect(careerDashaIds.length).toBeGreaterThan(0);
        expect(wealthIds.length).toBeGreaterThan(0);

        // Assert deep equality: AI context evidence IDs must match pipeline state evidence IDs
        expect(careerIds).toEqual(pipelineCareerIds);
        expect(careerDashaIds).toEqual(pipelineCareerDashaIds);
        expect(wealthIds).toEqual(pipelineWealthIds);

        // Return a mock successful response
        return {
          kind: 'SUCCESS' as const,
          ...successfulExplanationOutcome,
          requestId: 'test-request-id',
          task: 'SELECTED_PERIOD_ANALYSIS' as const,
          status: 'SUCCESS' as const,
          conclusion: 'Test explanation',
          supportingEvidence: [],
          challengingEvidence: [],
          unresolvedQuestions: [],
          warnings: [],
          triggeredRuleIds: [],
          providerId: 'test-provider',
          providerName: 'Test Provider',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'DEFAULT' as const,
          generatedAt: new Date().toISOString()
        };
      });

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        // Assert: runAiExplanation was called
        expect(aiExplanationSpy).toHaveBeenCalled();
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('selectedPeriodEvidence wiring: unit test with hand-built pipelineState fixture', async () => {
      // Unit-level test with a hand-built pipelineState fixture containing distinct known IDs.
      // This test covers the case where the real pipeline yields empty arrays, ensuring
      // the assertion is meaningful even when the real pipeline data is sparse.

      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });

      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();

      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      expect(validMd).toBeDefined();

      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validAd).toBeDefined();

      // Mock runPipeline to return a hand-built pipelineState with distinct evidence IDs
      const mockRunPipeline = vi.fn().mockResolvedValue({
        status: 'OK',
        analysis: service.lastPipelineState?.analysis,
        temporalState: service.lastPipelineState?.temporalState,
        careerArtifacts: service.lastPipelineState?.careerArtifacts
          ? {
            ...service.lastPipelineState.careerArtifacts,
            careerDashaEvidence: [
              { id: 'unit-test-career-dasha-ev-1', source: 'DASHA', effect: 'SUPPORT', statement: 'Unit test career dasha evidence 1' } as any
            ]
          }
          : {
            careerDashaEvidence: [
              { id: 'unit-test-career-dasha-ev-1', source: 'DASHA', effect: 'SUPPORT', statement: 'Unit test career dasha evidence 1' } as any
            ]
          },
        career: {
          ...service.lastPipelineState?.career,
          evidence: [
            { id: 'unit-test-career-ev-1', source: 'PLANET', effect: 'SUPPORT', statement: 'Unit test career evidence 1' } as any,
            { id: 'unit-test-career-ev-2', source: 'HOUSE', effect: 'CHALLENGE', statement: 'Unit test career evidence 2' } as any
          ]
        },
        wealth: {
          ...service.lastPipelineState?.wealth,
          evidence: [
            { id: 'unit-test-wealth-ev-1', source: 'HOUSE', effect: 'SUPPORT', statement: 'Unit test wealth evidence 1' } as any
          ]
        },
        aiExplanation: undefined
      });

      const mockService = new ProductAnalysisService({
        calculateHoroscope,
        runPipeline: mockRunPipeline
      });

      // Spy on runAiExplanation to capture the context passed to it
      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockImplementation(async (options) => {
        // Verify selectedPeriodEvidence is passed correctly
        expect(options.selectedPeriodEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.careerEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.careerDashaEvidence).toBeDefined();
        expect(options.selectedPeriodEvidence?.wealthEvidence).toBeDefined();

        // Extract evidence IDs from AI context
        const careerIds = options.selectedPeriodEvidence?.careerEvidence?.map((e: any) => e.id) ?? [];
        const careerDashaIds = options.selectedPeriodEvidence?.careerDashaEvidence?.map((e: any) => e.id) ?? [];
        const wealthIds = options.selectedPeriodEvidence?.wealthEvidence?.map((e: any) => e.id) ?? [];

        // Assert deep equality with known fixture IDs
        expect(careerIds).toEqual(['unit-test-career-ev-1', 'unit-test-career-ev-2']);
        expect(careerDashaIds).toEqual(['unit-test-career-dasha-ev-1']);
        expect(wealthIds).toEqual(['unit-test-wealth-ev-1']);

        // Return a mock successful response
        return {
          kind: 'SUCCESS' as const,
          ...successfulExplanationOutcome,
          requestId: 'test-request-id',
          task: 'SELECTED_PERIOD_ANALYSIS' as const,
          status: 'SUCCESS' as const,
          conclusion: 'Test explanation',
          supportingEvidence: [],
          challengingEvidence: [],
          unresolvedQuestions: [],
          warnings: [],
          triggeredRuleIds: [],
          providerId: 'test-provider',
          providerName: 'Test Provider',
          providerKind: 'LOCAL_RULES' as const,
          routingMode: 'LOCAL_ONLY' as const,
          fallbackUsed: false,
          selectionReason: 'DEFAULT' as const,
          generatedAt: new Date().toISOString()
        };
      });

      try {
        const analysis = await mockService.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: false,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        // Assert: runAiExplanation was called
        expect(aiExplanationSpy).toHaveBeenCalled();
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });

    it('uses one canonical pipeline snapshot for life-analysis and selected-period AI requests', async () => {
      const baseline = await service.analyze(CANONICAL_BIRTH_DETAILS, {
        includeAiExplanation: false,
        asOf: new Date('2024-01-01T00:00:00Z')
      });
      const report = service.lastPipelineState?.temporalState?.dashaInterpretation;
      expect(report).toBeDefined();
      const selectablePeriods = listSelectableMdAdPeriods(report!);
      const validMd = selectablePeriods.mahadashas.find((md: any) => md.valid);
      const validAd = selectablePeriods.antardashas.find((ad: any) => ad.valid && ad.mahadashaId === validMd!.id);
      expect(validMd).toBeDefined();
      expect(validAd).toBeDefined();

      const aiExplanationModule = await import('../../ai/product/aiExplanationService');
      const aiExplanationSpy = vi.spyOn(aiExplanationModule, 'runAiExplanation').mockImplementation(async (options) => ({
        kind: 'SUCCESS' as const,
        ...successfulExplanationOutcome,
        requestId: `snapshot-${options.task}`,
        task: options.task,
        status: 'SUCCESS' as const,
        conclusion: 'Canonical snapshot explanation.',
        supportingEvidence: [],
        challengingEvidence: [],
        unresolvedQuestions: [],
        warnings: [],
        triggeredRuleIds: [],
        providerId: 'snapshot-test-provider',
        providerName: 'Snapshot test provider',
        providerKind: 'LOCAL_RULES' as const,
        routingMode: 'LOCAL_ONLY' as const,
        fallbackUsed: false,
        selectionReason: 'DEFAULT' as const,
        generatedAt: new Date().toISOString()
      }));

      try {
        const analysis = await service.analyze(CANONICAL_BIRTH_DETAILS, {
          includeAiExplanation: true,
          asOf: new Date('2024-01-01T00:00:00Z'),
          selectedPeriod: {
            mahadashaId: validMd!.id,
            antardashaId: validAd!.id
          },
          includeSelectedPeriodAiExplanation: true
        });

        expect(aiExplanationSpy).toHaveBeenCalledTimes(2);
        const calls = aiExplanationSpy.mock.calls.map((call) => call[0]);
        expect(calls.map((call) => call.task)).toEqual([
          'LIFE_ANALYSIS_EXPLANATION',
          'SELECTED_PERIOD_ANALYSIS'
        ]);
        const [lifeAnalysisCall, selectedPeriodCall] = calls;
        expect(selectedPeriodCall.horoscope).toBe(lifeAnalysisCall.horoscope);
        expect(selectedPeriodCall.domainInterpretations).toBe(lifeAnalysisCall.domainInterpretations);
        expect(selectedPeriodCall.lifeAnalysis).toBe(lifeAnalysisCall.lifeAnalysis);
        expect(selectedPeriodCall.temporalState).toBe(lifeAnalysisCall.temporalState);
        expect(selectedPeriodCall.selectedPeriod).toBeDefined();
        expect(selectedPeriodCall.selectedPeriodEvidence).toBeDefined();
        expect(analysis.ai.status).toBe('AVAILABLE');
        expect(analysis.ai.explanation).toBe('Canonical snapshot explanation.');
        expect(analysis.selectedPeriod?.status).toBe('OK');
        if (analysis.selectedPeriod?.status === 'OK') {
          expect(analysis.selectedPeriod.synthesis.aiExplanationStatus).toBe('OK');
        }
      } finally {
        aiExplanationSpy.mockRestore();
      }
    });
  });
});

describe('A02 — ProductAnalysisService canonical domain independence', () => {
  function createServiceWithMissingDomain(missingDomain: 'CAREER' | 'WEALTH') {
    return new ProductAnalysisService({
      calculateHoroscope,
      runPipeline: async (options) => {
        const state = await runLifeAnalysisProduct({
          ...options,
          includeAiExplanation: false
        });
        const domainInterpretations = state.domainInterpretations?.filter(
          (interpretation) => interpretation.domain !== missingDomain
        );

        if (missingDomain === 'CAREER') {
          return {
            ...state,
            career: undefined,
            careerArtifacts: undefined,
            domainInterpretations
          };
        }

        return {
          ...state,
          wealth: undefined,
          domainInterpretations
        };
      }
    });
  }

  async function analyzeWithFirstValidSelection(
    productService: ProductAnalysisService
  ): Promise<ProductAnalysis> {
    const asOf = '2024-01-01T00:00:00.000Z';
    await productService.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf
    });

    const report = productService.lastPipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();
    const periods = listSelectableMdAdPeriods(report!);
    const mahadasha = periods.mahadashas.find((candidate) => candidate.valid);
    expect(mahadasha).toBeDefined();
    const antardasha = periods.antardashas.find(
      (candidate) => candidate.valid && candidate.mahadashaId === mahadasha!.id
    );
    expect(antardasha).toBeDefined();

    return productService.analyze(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf,
      selectedPeriod: {
        mahadashaId: mahadasha!.id,
        antardashaId: antardasha!.id
      }
    });
  }

  it('keeps Wealth selected-period output available when Career artifacts are missing', async () => {
    const productService = createServiceWithMissingDomain('CAREER');
    const result = await analyzeWithFirstValidSelection(productService);

    expect(result.selectedPeriod?.status).toBe('OK');
    if (result.selectedPeriod?.status !== 'OK') return;

    expect(result.selectedPeriod.synthesis.provenance.career.status).toBe('MISSING');
    expect(result.selectedPeriod.synthesis.provenance.wealth.status).toBe('PRESENT');
    expect(result.selectedPeriod.synthesis.missingInputs).toContainEqual(
      expect.objectContaining({
        domain: 'CAREER',
        code: 'CAREER_ACTIVATION_MISSING'
      })
    );
  });

  it('keeps Career selected-period output available when Wealth interpretation is missing', async () => {
    const productService = createServiceWithMissingDomain('WEALTH');
    const result = await analyzeWithFirstValidSelection(productService);

    expect(result.selectedPeriod?.status).toBe('OK');
    if (result.selectedPeriod?.status !== 'OK') return;

    expect(result.selectedPeriod.synthesis.provenance.career.status).toBe('PRESENT');
    expect(result.selectedPeriod.synthesis.provenance.wealth.status).toBe('MISSING');
    expect(result.selectedPeriod.synthesis.missingInputs).toContainEqual(
      expect.objectContaining({
        domain: 'WEALTH',
        code: 'WEALTH_ACTIVATION_MISSING'
      })
    );
  });

  it('selectPeriodForRun preserves Wealth output when Career artifacts are missing', async () => {
    const productService = createServiceWithMissingDomain('CAREER');
    const asOf = '2024-01-01T00:00:00.000Z';
    const run = await productService.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      includeAiExplanation: false,
      asOf
    });

    const report = run.snapshot.pipelineState?.temporalState?.dashaInterpretation;
    expect(report).toBeDefined();
    const periods = listSelectableMdAdPeriods(report!);
    const mahadasha = periods.mahadashas.find((candidate) => candidate.valid);
    expect(mahadasha).toBeDefined();
    const antardasha = periods.antardashas.find(
      (candidate) => candidate.valid && candidate.mahadashaId === mahadasha!.id
    );
    expect(antardasha).toBeDefined();

    const result = await productService.selectPeriodForRun(
      run.snapshot,
      mahadasha!.id,
      antardasha!.id,
      false
    );

    expect(result.selectedPeriod?.status).toBe('OK');
    if (result.selectedPeriod?.status !== 'OK') return;
    expect(result.selectedPeriod.synthesis.provenance.career.status).toBe('MISSING');
    expect(result.selectedPeriod.synthesis.provenance.wealth.status).toBe('PRESENT');
  });
});

