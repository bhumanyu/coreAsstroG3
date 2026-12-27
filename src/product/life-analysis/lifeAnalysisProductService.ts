import type { Horoscope } from '../../types';
import type { DomainInterpretation } from '../../domain/interpretation';
import type { DomainReasoningOptions } from '../../domain/reasoning/reasoningTypes';
import type { AiRouter } from '../../ai/routing/AiRouter';
import { interpretCareerV2 } from '../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../domain/wealth/WealthDomainInterpreterV2';
import { buildLifeAnalysis } from '../../domain/synthesis';
import { buildAiContextEvidence } from '../../ai/context/aiContextFactory';
import { runAiExplanation } from '../../ai/product/aiExplanationService';
import { resolveLifeAnalysisEvidence } from './lifeAnalysisEvidence';
import { buildLifeAnalysisViewModel } from './lifeAnalysisMapper';
import type {
  LifeAnalysisProductState,
  LifeAnalysisProductStatus
} from './lifeAnalysisTypes';
import { deepFreeze } from '../../ai/context/deepFreeze';
import type { AnalysisContext, AnalysisVersionConfiguration } from '../../core/analysis/AnalysisContext';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import type { CareerConclusionData } from '../../domain/career/careerTypes';
import type { CareerObservedOutcomeInput } from '../../domain/career/careerOutcomeQualification/careerOutcomeTypes';

export interface RunLifeAnalysisProductOptions {
  readonly horoscope: Horoscope;
  readonly context: AnalysisContext;
  readonly versionConfiguration?: AnalysisVersionConfiguration;
  readonly router?: AiRouter;
  /** REMOTE_PRIMARY resolves locally; remote execution is available only through AI-03 server execution. */
  readonly routingMode?: 'LOCAL_ONLY' | 'REMOTE_PRIMARY';
  readonly providerTimeoutMs?: number;
  readonly includeAiExplanation?: boolean;
  /** Explicit user-supplied facts only; never inferred from the horoscope. */
  readonly observedCareerOutcomes?: readonly CareerObservedOutcomeInput[];
}

/**
 * Executes the full deterministic P-028 LifeAnalysis pipeline and optionally
 * enriches it with the P-026 AI explanation layer.
 *
 * Invariant: Career, Wealth, and LifeAnalysis are computed exactly once.
 * If AI explanation is requested, pre-computed values are passed through to avoid
 * redundant calculation.
 *
 * Invariant: Never fails into ERROR status solely because AI explanation failed.
 * If deterministic analysis succeeds, returns READY or PARTIAL status.
 */
export async function runLifeAnalysisProduct(
  options: RunLifeAnalysisProductOptions
): Promise<LifeAnalysisProductState> {
  try {
    const temporalState = resolveAnalysisTemporalState(options.horoscope, options.context);
    const domainOptions: DomainReasoningOptions = {
      context: options.context,
      temporalState
    };

    // Compute Career, Wealth, and LifeAnalysis exactly once
    const career = options.observedCareerOutcomes
      ? interpretCareerV2(options.horoscope, domainOptions, options.observedCareerOutcomes)
      : interpretCareerV2(options.horoscope, domainOptions);

    // TODO(debug): remove after career review
    if (import.meta.env.DEV || (typeof window !== 'undefined' && (window as any).__CAREER_DEBUG)) {
      const cd = career.conclusionData as CareerConclusionData | undefined;
      if (cd) {
        console.log('CAREER_AVAILABILITY_TRACE', JSON.stringify(cd.internalArtifacts?.careerAvailabilityDiagnosticTrace, null, 2));
        console.log('CANONICAL_CAREER_FOUNDATION', JSON.stringify(cd.canonicalCareerFoundation, null, 2));
        console.log('CAREER_ORCHESTRATION', JSON.stringify({
          diagnostics: cd.internalArtifacts?.careerOrchestrationDiagnostics,
          quarantine: cd.internalArtifacts?.careerOrchestrationQuarantineRecords
        }, null, 2));
        console.log('CANONICAL_EXPRESSION', JSON.stringify(cd.internalArtifacts?.canonicalExpressionAnalysis, null, 2));
        console.log('CAREER_PROFESSION', JSON.stringify({
          analysis: cd.careerProfessionAnalysis,
          failure: cd.professionAnalysisFailure
        }, null, 2));
        console.log('CAREER_FINAL_SYNTHESIS', JSON.stringify({
          c11: cd.canonicalCareerFinalSynthesis,
          axes: cd.careerAnalyticalAxes,
          outcome: cd.careerOutcomeAnalysis,
          timeline: cd.careerEventTimeline,
          continuity: cd.evidenceContinuityReport,
          validation: cd.c11ValidationStatus
        }, null, 2));
      }
    }

    const wealth = interpretWealthV2(options.horoscope, domainOptions);
    const domainInterpretations: readonly DomainInterpretation[] = [career, wealth];
    const analysis = buildLifeAnalysis(domainInterpretations);

    // Build AI context without recomputing domain interpretations or life analysis
    const contextEvidence = buildAiContextEvidence(
      options.horoscope,
      domainInterpretations,
      temporalState?.dashaInterpretation?.current
    );
    const resolvedEvidence = resolveLifeAnalysisEvidence(
      analysis,
      contextEvidence
    );

    const viewModel = buildLifeAnalysisViewModel(
      analysis,
      career,
      wealth,
      resolvedEvidence,
      temporalState.dashaInterpretation?.current
    );

    const deterministicStatus: LifeAnalysisProductStatus =
      viewModel.status === 'PARTIAL' ? 'PARTIAL' : 'READY';

    if (options.includeAiExplanation === false) {
      return deepFreeze({
        status: deterministicStatus,
        analysis: viewModel,
        temporalState,
        career,
        wealth,
        lifeAnalysis: analysis,
        careerArtifacts: career.conclusionData?.internalArtifacts,
        domainInterpretations
      });
    }

    // Pass pre-computed domain interpretations and life analysis to avoid double calculation
    const aiExplanation = await runAiExplanation({
      analysisProvenance: {
        ruleVersion: options.context.rulesVersion,
        interpretationPolicyVersion:
          options.versionConfiguration?.interpretationPolicyVersion ??
          options.context.versionConfiguration?.interpretationPolicyVersion
      },
      horoscope: options.horoscope,
      task: 'LIFE_ANALYSIS_EXPLANATION',
      requestedMode: 'AUTO',
      router: options.router,
      routingMode: options.routingMode,
      providerTimeoutMs: options.providerTimeoutMs,
      domainInterpretations,
      lifeAnalysis: analysis,
      temporalState
    });

    return deepFreeze({
      status: deterministicStatus,
      analysis: viewModel,
      aiExplanation,
      temporalState,
      career,
      wealth,
      lifeAnalysis: analysis,
      careerArtifacts: career.conclusionData?.internalArtifacts,
      domainInterpretations
    });
  } catch (error) {
    return deepFreeze({
      status: 'ERROR',
      errorMessage: error instanceof Error ? error.message : String(error)
    });
  }
}
