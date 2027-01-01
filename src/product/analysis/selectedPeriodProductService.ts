/**
 * PBA-07: Selected-Period Product Service
 *
 * Orchestration layer for selected-period synthesis integration.
 * Pure projection layer - no new astrology computation, no interpreter re-invocation.
 *
 * INVARIANTS:
 * - No horoscope calculation
 * - No interpreter calls
 * - context.asOf passed unchanged
 * - All errors preserved verbatim in typed unions
 */

import { parseDashaPeriodId } from '../../engine/dasha/dashaPeriodIdentity';
import { projectCareerDashaProduct } from '../../domain/interpretation/domainTimingAdapter';
import type { CareerDashaProductProjection } from '../life-analysis/lifeAnalysisTypes';
import type { SelectedCareerIdentityDiagnostic } from './productAnalysisTypes';
import type { Horoscope } from '../../types';
import type { AnalysisContext } from '../../core/analysis/AnalysisContext';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import type { DomainEvidence } from '../../domain/interpretation/DomainEvidence';
import type { CareerConclusionData, CareerInternalArtifacts } from '../../domain/career/careerTypes';
import type { WealthConclusionData } from '../../domain/wealth/wealthTypes';
import type {
  SelectedPeriodActivationContext,
  SelectedPeriodContextError
} from '../../core/analysis/selectedPeriodActivationContext';
import {
  createSelectedPeriodActivationContext
} from '../../core/analysis/selectedPeriodActivationContext';
import type {
  SelectedCareerDashaActivationResult,
  SelectedCareerDashaActivationSuccess
} from '../../domain/career/careerDasha/selectedCareerDashaActivation';
import {
  buildSelectedCareerDashaActivation
} from '../../domain/career/careerDasha/selectedCareerDashaActivation';
import type {
  EvaluateSelectedWealthPeriodActivationResult,
  SelectedWealthPeriodActivation
} from '../../domain/wealth/selectedWealthDashaActivation';
import {
  evaluateSelectedWealthPeriodActivation
} from '../../domain/wealth/selectedWealthDashaActivation';
import type {
  SelectedPeriodSynthesisResult
} from '../../domain/synthesis/selectedPeriodSynthesis';
import {
  buildSelectedPeriodSynthesis
} from '../../domain/synthesis/selectedPeriodSynthesis';

/**
 * Input for building product selected-period synthesis.
 */
export interface BuildProductSelectedPeriodSynthesisInput {
  readonly selection: {
    readonly mahadashaId: string;
    readonly antardashaId: string;
    readonly pratyantardashaId?: string;
  };
  readonly context: AnalysisContext;
  readonly temporalState: AnalysisTemporalState;
  readonly horoscope: Horoscope;
  readonly careerArtifacts?: CareerInternalArtifacts;
  readonly careerEvidence?: readonly DomainEvidence[];
  readonly careerDashaEvidence?: readonly DomainEvidence[];
  readonly wealthEvidence?: readonly DomainEvidence[];
  readonly careerBaseline?: CareerConclusionData;
  readonly wealthBaseline?: WealthConclusionData;
}

/**
 * Result type for buildProductSelectedPeriodSynthesis.
 *
 * Discriminated union preserving each layer's error codes verbatim.
 * Error codes are propagated directly from domain layers without wrapping:
 * - CONTEXT stage: SelectedPeriodContextError (from createSelectedPeriodActivationContext)
 * - SYNTHESIS stage: 'INVALID_SELECTED_PERIOD_CONTEXT' | 'ACTIVATION_PERIOD_MISMATCH' (from buildSelectedPeriodSynthesis)
 *
 * CAREER and WEALTH activation failures are handled as partial synthesis (degrade, not hard-fail).
 * This policy ensures domain error codes are never silently replaced with generic wrappers.
 */
/** Product-only additions; PBA-06's domain contract stays unchanged. */
export type ProductSelectedPeriodSynthesisValue =
  import('../../domain/synthesis/selectedPeriodSynthesis').SelectedPeriodSynthesisValue<CareerConclusionData, WealthConclusionData> & {
    readonly periodIdentity?: SelectedPeriodActivationContext['periodIdentity'];
    readonly canonicalDashaProjection?: CareerDashaProductProjection;
    readonly canonicalDashaDiagnostic?: SelectedCareerIdentityDiagnostic;
    readonly compatibilityStatus?: 'CANONICAL' | 'LEGACY_CLIPPED' | 'UNAVAILABLE';
    /** Rejected requested PD is a selection token, not a resolved producer identity. */
    readonly rejectedPratyantardashaId?: string;
  };

export type BuildProductSelectedPeriodSynthesisResult =
  | { readonly ok: true; readonly value: ProductSelectedPeriodSynthesisValue }
  | { readonly ok: false; readonly error: SelectedPeriodContextError | 'ACTIVATION_PERIOD_MISMATCH' | 'DUPLICATE_CANONICAL_CANDIDATE_ID' | 'INVALID_CANDIDATE_ID' | 'DUPLICATE_CANDIDATE_EVIDENCE_ID' | 'INVALID_CANDIDATE_EVIDENCE_ID' | 'DUPLICATE_SOURCE_MECHANISM_ID' | 'INVALID_SOURCE_MECHANISM_ID' | 'INVALID_SOURCE_EVIDENCE_OWNERSHIP' | 'COVERAGE_INVARIANT_VIOLATED' };

/**
 * Creates selected-period activation context.
 */
function createSelectedPeriodActivationContextInternal(
  input: BuildProductSelectedPeriodSynthesisInput
): { readonly ok: true; readonly value: SelectedPeriodActivationContext } | { readonly ok: false; readonly error: SelectedPeriodContextError } {
  const { selection, context, temporalState } = input;
  const result = createSelectedPeriodActivationContext({
    report: temporalState.dashaInterpretation,
    selection,
    analysisAsOf: context.asOf
  });
  return result;
}

/**
 * Builds selected Career Dasha activation.
 * Returns error code for partial synthesis diagnostics if activation fails.
 */
function buildSelectedCareerDashaActivationInternal(
  input: BuildProductSelectedPeriodSynthesisInput,
  selectedPeriod: SelectedPeriodActivationContext
): { readonly ok: true; readonly value: SelectedCareerDashaActivationSuccess } | { readonly ok: false; readonly errorCode: Extract<SelectedCareerDashaActivationResult, { ok: false }>['error'] } {
  const { careerArtifacts, horoscope } = input;
  if (!careerArtifacts) {
    return { ok: false, errorCode: 'INCOMPLETE_CANONICAL_INPUT' };
  }

  const result = buildSelectedCareerDashaActivation({
    horoscope,
    natal: careerArtifacts.natal,
    expression: careerArtifacts.expression,
    selectedPeriod,
    canonicalExpression: careerArtifacts.canonicalExpression,
    mechanismCandidates: careerArtifacts.mechanismCandidates
  });

  if (!result.ok) {
    // Return error code for partial synthesis diagnostic
    // Type guard: ensure errorCode is from the failure branch of SelectedCareerDashaActivationResult
    const errorCode: Extract<SelectedCareerDashaActivationResult, { ok: false }>['error'] = result.error;
    return { ok: false, errorCode };
  }

  return { ok: true, value: result.value };
}

/**
 * Evaluates selected Wealth period activation.
 * Returns error code for partial synthesis diagnostics if activation fails.
 */
function evaluateSelectedWealthPeriodActivationInternal(
  input: BuildProductSelectedPeriodSynthesisInput,
  selectedPeriod: SelectedPeriodActivationContext
): { readonly ok: true; readonly value: SelectedWealthPeriodActivation } | { readonly ok: false; readonly errorCode: Extract<EvaluateSelectedWealthPeriodActivationResult, { ok: false }>['error'] } {
  const { wealthEvidence } = input;
  const result = evaluateSelectedWealthPeriodActivation({
    selectedPeriod,
    wealthEvidence
  });

  if (!result.ok) {
    // Return error code for partial synthesis diagnostic
    return { ok: false, errorCode: result.error };
  }

  return { ok: true, value: result.value };
}

/**
 * Builds selected-period synthesis (internal wrapper).
 * Accepts optional activations for partial synthesis support.
 * Propagates domain error codes verbatim.
 */
function buildSelectedPeriodSynthesisWrapper(
  input: BuildProductSelectedPeriodSynthesisInput,
  selectedPeriod: SelectedPeriodActivationContext,
  careerActivation?: SelectedCareerDashaActivationSuccess,
  wealthActivation?: SelectedWealthPeriodActivation,
  careerErrorCode?: Extract<SelectedCareerDashaActivationResult, { ok: false }>['error'],
  wealthErrorCode?: Extract<EvaluateSelectedWealthPeriodActivationResult, { ok: false }>['error']
): { readonly ok: true; readonly value: import('../../domain/synthesis/selectedPeriodSynthesis').SelectedPeriodSynthesisValue<CareerConclusionData, WealthConclusionData> } | { readonly ok: false; readonly error: 'INVALID_SELECTED_PERIOD_CONTEXT' | 'ACTIVATION_PERIOD_MISMATCH' | 'DUPLICATE_CANONICAL_CANDIDATE_ID' | 'INVALID_CANDIDATE_ID' | 'DUPLICATE_CANDIDATE_EVIDENCE_ID' | 'INVALID_CANDIDATE_EVIDENCE_ID' | 'DUPLICATE_SOURCE_MECHANISM_ID' | 'INVALID_SOURCE_MECHANISM_ID' | 'INVALID_SOURCE_EVIDENCE_OWNERSHIP' | 'COVERAGE_INVARIANT_VIOLATED' } {
  const { careerEvidence, careerDashaEvidence, wealthEvidence, careerBaseline, wealthBaseline } = input;
  const result = buildSelectedPeriodSynthesis({
    selectedPeriod,
    careerActivation,
    wealthActivation,
    careerEvidence,
    wealthEvidence,
    careerDashaEvidence,
    careerBaseline,
    wealthBaseline,
    careerErrorCode,
    wealthErrorCode
  });

  if (!result.ok) {
    // Propagate the actual domain error code verbatim
    return { ok: false, error: result.error };
  }

  return { ok: true, value: result.value };
}

/** Compare producer identity, never a selection alias or another same-lord period. */
function validateSelectedCareerIdentity(
  activation: SelectedCareerDashaActivationSuccess,
  context: SelectedPeriodActivationContext
): SelectedCareerIdentityDiagnostic | undefined {
  const canonical = activation.canonicalDashaAnalysis;
  if (!canonical) return 'CANONICAL_PERIOD_UNAVAILABLE';
  if (canonical.periodIdentityState === 'INVALID') return 'CANONICAL_PERIOD_IDENTITY_MISMATCH';
  const matches = (
    period: Pick<typeof canonical.md, 'level' | 'planet' | 'start' | 'end' | 'periodId' | 'parentPeriodId'> | undefined,
    node: { planet: string; start: string; end: string; periodId?: string; parentPeriodId?: string },
    level: 'MD' | 'AD' | 'PD',
    identity: { periodId?: string; parentPeriodId?: string }
  ) => Boolean(period && period.level === level && period.planet === node.planet &&
    period.start === node.start && period.end === node.end &&
    period.periodId === node.periodId && period.periodId === identity.periodId &&
    period.parentPeriodId === node.parentPeriodId && period.parentPeriodId === identity.parentPeriodId);
  const { mahadashaNode: md, antardashaNode: ad, pratyantardashaNode: pd, periodIdentity } = context;
  if (!matches(canonical.md, md, 'MD', periodIdentity.mahadasha) ||
      !matches(canonical.ad, ad, 'AD', periodIdentity.antardasha) ||
      (md.periodId !== undefined && ad.parentPeriodId !== md.periodId)) {
    return 'CANONICAL_PERIOD_IDENTITY_MISMATCH';
  }
  const hierarchy = canonical.hierarchy;
  if (hierarchy && (!matches(hierarchy.md, md, 'MD', periodIdentity.mahadasha) ||
      !matches(hierarchy.ad, ad, 'AD', periodIdentity.antardasha))) {
    return 'CANONICAL_PERIOD_IDENTITY_MISMATCH';
  }
  if (pd) {
    if (!periodIdentity.pratyantardasha ||
        (hierarchy && !matches(hierarchy.pd, pd, 'PD', periodIdentity.pratyantardasha)) ||
        !matches(canonical.pd, pd, 'PD', periodIdentity.pratyantardasha) ||
        (ad.periodId !== undefined && pd.parentPeriodId !== ad.periodId)) {
      return 'CANONICAL_PERIOD_IDENTITY_MISMATCH';
    }
  } else if ([canonical.pd, hierarchy?.pd].some(period => period &&
      (period.planet !== undefined || period.periodId !== undefined || period.parentPeriodId !== undefined ||
       period.start !== undefined || period.end !== undefined))) {
    return 'CANONICAL_PERIOD_IDENTITY_MISMATCH';
  }
  return undefined;
}

/**
 * Existing legacy resolver selections of horizon-clipped producer periods can
 * yield an unscoped C9 result (C9 currently requires exact full-ID boundaries).
 * Preserve the historical PBA-06 expression result only for that verified
 * compatibility case; never publish the unscoped result as canonical C9.
 */
function isClippedLegacyCompatibility(
  activation: SelectedCareerDashaActivationSuccess,
  context: SelectedPeriodActivationContext
): boolean {
  const canonical = activation.canonicalDashaAnalysis;
  if (!canonical || canonical.periodIdentityState !== 'INVALID' || context.pratyantardashaNode ||
      context.periodIdentity.mahadasha.system !== 'LEGACY_RESOLVER_ID' ||
      context.periodIdentity.antardasha.system !== 'LEGACY_RESOLVER_ID') return false;
  const md = context.mahadashaNode;
  const ad = context.antardashaNode;
  const mdId = parseDashaPeriodId(md.periodId);
  const adId = parseDashaPeriodId(ad.periodId);
  const contained = (id: NonNullable<typeof mdId>, node: typeof md | typeof ad) =>
    id.planet === node.planet && Date.parse(id.start) <= Date.parse(node.start) &&
    Date.parse(id.end) >= Date.parse(node.end);
  const sameUnscoped = (period: typeof canonical.md, node: typeof md | typeof ad) =>
    period.periodId === undefined && period.parentPeriodId === undefined &&
    period.planet === node.planet && period.start === node.start && period.end === node.end;
  return Boolean(mdId && adId && mdId.level === 'MAHADASHA' && adId.level === 'ANTARDASHA' &&
    ad.parentPeriodId === md.periodId && contained(mdId, md) && contained(adId, ad) &&
    (mdId.start !== md.start || mdId.end !== md.end || adId.start !== ad.start || adId.end !== ad.end) &&
    sameUnscoped(canonical.md, md) && sameUnscoped(canonical.ad, ad) &&
    canonical.pd.planet === undefined && canonical.pd.periodId === undefined &&
    canonical.pd.parentPeriodId === undefined && canonical.pd.start === undefined && canonical.pd.end === undefined);
}

/**
 * Builds product selected-period synthesis.
 *
 * Sequence:
 * 1. createSelectedPeriodActivationContext
 * 2. buildSelectedCareerDashaActivation when Career artifacts are available;
 *    otherwise preserve INCOMPLETE_CANONICAL_INPUT as a Career-only failure.
 * 3. evaluateSelectedWealthPeriodActivation independently from Wealth evidence.
 * 4. buildSelectedPeriodSynthesis (with partial activation support).
 *
 * Career and Wealth activation failures degrade independently to partial synthesis (do not hard-fail).
 * Context resolution failures still hard-fail (invariant violation).
 * No horoscope calculation, no interpreter calls, context.asOf passed unchanged.
 */
export function buildProductSelectedPeriodSynthesis(
  input: BuildProductSelectedPeriodSynthesisInput
): BuildProductSelectedPeriodSynthesisResult {
  // Step 1: Create selected-period activation context
  const requestedContext = createSelectedPeriodActivationContextInternal(input);
  // An invalid PD refinement cannot authorize even a partial Career result.
  // Wealth can independently evaluate the verified MD/AD interval. Do not
  // downgrade an invalid MD/AD or invalid report into a successful selection.
  const invalidPd = !requestedContext.ok &&
    requestedContext.error === 'INVALID_SELECTED_PERIOD' &&
    input.selection.pratyantardashaId !== undefined;
  const contextResult = invalidPd
    ? createSelectedPeriodActivationContextInternal({
        ...input,
        selection: { mahadashaId: input.selection.mahadashaId, antardashaId: input.selection.antardashaId }
      })
    : requestedContext;
  if (!contextResult.ok) {
    return { ok: false, error: contextResult.error };
  }

  const selectedPeriod = contextResult.value;

  // Step 2: Build selected Career Dasha activation (degrade on failure)
  const careerActivationResult = invalidPd
    ? { ok: false as const, errorCode: 'INCOMPLETE_CANONICAL_INPUT' as const }
    : buildSelectedCareerDashaActivationInternal(input, selectedPeriod);
  const canonicalDashaDiagnostic: SelectedCareerIdentityDiagnostic | undefined = invalidPd
    ? 'INVALID_SELECTED_CAREER_PD'
    : careerActivationResult.ok
    ? validateSelectedCareerIdentity(careerActivationResult.value, selectedPeriod)
    : undefined;
  const legacyClipped = careerActivationResult.ok && canonicalDashaDiagnostic !== undefined &&
    isClippedLegacyCompatibility(careerActivationResult.value, selectedPeriod);
  const careerActivation = careerActivationResult.ok && (!canonicalDashaDiagnostic || legacyClipped)
    ? careerActivationResult.value : undefined;
  const careerErrorCode = careerActivationResult.ok
    ? (canonicalDashaDiagnostic && !legacyClipped ? 'INCOMPLETE_CANONICAL_INPUT' as const : undefined)
    : careerActivationResult.errorCode;

  // Step 3: Evaluate selected Wealth period activation (degrade on failure)
  const wealthActivationResult = evaluateSelectedWealthPeriodActivationInternal(input, selectedPeriod);
  const wealthActivation = wealthActivationResult.ok ? wealthActivationResult.value : undefined;
  const wealthErrorCode = wealthActivationResult.ok ? undefined : wealthActivationResult.errorCode;

  // Step 4: Build selected-period synthesis with partial activation support
  const synthesisResult = buildSelectedPeriodSynthesisWrapper(
    input,
    selectedPeriod,
    careerActivation,
    wealthActivation,
    careerErrorCode,
    wealthErrorCode
  );

  if (!synthesisResult.ok) {
    return { ok: false, error: synthesisResult.error };
  }

  // Selected C9 records are real; the current DomainEvidence ledger is not a
  // selected-period occurrence ledger and must never be used to fill this gap.
  const canonicalDashaProjection = careerActivation && !canonicalDashaDiagnostic
    ? projectCareerDashaProduct({
        scope: 'SELECTED',
        canonical: careerActivation.canonicalDashaAnalysis,
        evidence: [],
        asOf: selectedPeriod.analysisAsOf
      })
    : undefined;
  return { ok: true, value: Object.freeze({
    ...synthesisResult.value,
    periodIdentity: selectedPeriod.periodIdentity,
    ...(invalidPd ? { rejectedPratyantardashaId: input.selection.pratyantardashaId } : {}),
    compatibilityStatus: legacyClipped
      ? 'LEGACY_CLIPPED'
      : canonicalDashaDiagnostic
        ? 'UNAVAILABLE'
        : 'CANONICAL',
    // A verified clipped-legacy selection keeps only compatibility output:
    // the unscoped C9 result is never published as canonical, so canonical
    // qualification cannot be claimed. Apply the same UNAVAILABLE basis here
    // that mapSelectedPeriodSynthesis derives for the DTO, keeping the value
    // passed to AI context identical to the DTO projection.
    ...(legacyClipped
      ? {
          career: Object.freeze({
            ...synthesisResult.value.career,
            qualificationBasis: 'UNAVAILABLE' as const
          })
        }
      : {}),
    ...(canonicalDashaProjection ? { canonicalDashaProjection } : {}),
    ...(canonicalDashaDiagnostic ? { canonicalDashaDiagnostic } : {})
  }) };
}
