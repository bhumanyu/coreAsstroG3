import { assessCareerFactorEligibility } from './careerFinalSynthesis/careerFactorEligibility';
import { groupCareerSemanticEvidence } from './careerFinalSynthesis/careerSemanticEvidenceGroups';
import { buildCareerNarrativeProjection } from './careerFinalSynthesis/careerNarrativeProjection';
import { analyzeCareerNatalPathways } from './careerPathway/careerNatalPathwayEngine';
import { buildCareerD10ExpressionLinks } from './careerD10ExpressionLinkage';
import { buildCareerIntegratedInterpretation } from './careerInterpretation/careerIntegratedInterpretation';
import { type Horoscope, Planet } from '../../types';
import {
  createHoroscopeForecastContext
} from '../../core/analysis';
import {
  buildDomainInterpretation,
  createDomainEvidence,
  createNatalPromise,
  createDashaActivation,
  createTransitTrigger,
  createVargaConfirmation,
  createDomainConclusion,
  createDomainManifestation,
  calculateEvidenceConfidence,
  detectDomainConflicts
} from '../interpretation';
import { buildCanonicalCareerFoundation } from './orchestration/canonicalCareerFoundationBuilder';
import { adaptCareerMechanismRefinements } from './careerExpression/careerMechanismRefinementAdapter';
import type { OrchestrationDiagnostic } from './orchestration/canonicalCareerContracts';
import type {
  DomainEvidence,
  DomainInterpretation,
  DomainStrength,
  EvidencePhase,
  EvidencePolarity,
  EvidenceRole,
  EvidenceSource,
  EvidenceStrength,
  VargaRelationship,
  TimingActivationEffect,
  TransitTriggerEffect,
  DomainManifestation,
  NatalPromise,
  DashaActivation,
  TransitTrigger,
  VargaConfirmation
} from '../interpretation';
import type { DomainInterpretationDiagnostic } from '../interpretation/DomainInterpretation';
import type {
  CareerManifestationMode,
  CareerManifestation,
  CareerTimingActivation,
  CareerDataCompleteness,
  CareerEvidenceClassification
} from './careerTypes';
import { resolveRelatedCareerPromiseEvidenceIds } from './careerEvidenceLinker';
import {
  deriveCareerManifestations,
  buildCareerManifestations,
  calculateManifestationConfidence
} from './careerManifestations';
import {
  buildCareerDashaSynthesis,
  type D10CareerContext,
  type CareerDashaSynthesis
} from './careerDasha';
import { getCareerDashaEvidencePriority } from './careerDasha/careerDashaRules';
import {
  buildCareerConclusion,
  buildCareerConclusionData,
  resolveCareerConclusionStrength,
  resolveCurrentActivation,
  resolveCurrentPressure,
  buildCareerHeadline,
  calculateDomainStrength,
  calculateVargaStrength,
  buildCareerNatalStatement,
  buildCareerDashaStatement,
  buildCareerTransitStatement,
  buildD10Statement
} from './careerConclusion';
import { calculateCareerDataCompleteness } from './careerDataCompleteness';
import type { DomainReasoningOptions } from '../reasoning/reasoningTypes';
import {
  deriveDashaTimingConfidence,
  evaluateCareerReasoningHierarchy
} from './careerReasoningHierarchy';
import { synthesizeCareerTransit, synthesizeCareerTiming, type CareerTimingSynthesis } from '../timing/careerWealthTiming';
import { synthesizeCareerManifestations } from './manifestation/careerManifestationSynthesis';
import type { CareerManifestationSynthesis } from './manifestation/careerManifestationSynthesisTypes';
import { synthesizeCareerFinal } from '../careerWealth/finalSynthesis/careerFinalSynthesis';
import type { CareerWealthFinalSynthesis } from '../careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes';
import {
  toDomainEvidence
} from './careerStructuralReasoningIntegration';
import type {
  CareerExpressionAnalysisResult
} from './careerExpression/careerExpressionTypes';

/**
 * P2-08D: Canonical C11 Final Synthesis Integration
 *
 * Import the canonical C11 integration adapter and types.
 * This provides the authoritative career conclusion from the canonical C11 module.
 */
import {
  buildCareerFinalAnalysis
} from './careerFinalSynthesis/careerFinalSynthesisIntegration';
import { buildCareerAnalyticalAxes } from './careerFinalSynthesis/careerAnalyticalAxes';
import type {
  CareerFinalSynthesisIntegrationInput
} from './careerFinalSynthesis/careerFinalSynthesisCanonicalTypes';
import type {
  CareerFinalSynthesisResult,
  CareerFinalDirection,
  CareerFinalStrength
} from './careerFinalSynthesis/careerFinalSynthesisTypes';
import type {
  CareerNatalAnalysis
} from './careerNatalAnalysis';
import {
  buildCareerNatalAnalysis
} from './careerNatalConvergence';
import { projectPlanetaryQualification } from './planetaryQualification/planetStrengthQualificationIntegration';
import { normalizeCareerNatalFoundation } from './natalFoundation/careerNatalFoundation';
import type {
  CareerExpressionAnalysis
} from './careerExpression';
import type {
  CareerExpressionCanonicalResult
} from './careerExpression/careerExpressionTypes';
import type {
  CareerMechanismCandidate
} from './careerMechanism/careerMechanismTypes';
import {
  buildCareerExpression
} from './careerExpressionIntegration';
import {
  defaultCareerExpressionResolver
} from './careerExpression/defaultCareerExpressionResolver';
import { buildCareerExpressionCanonicalResult } from './careerExpression/careerExpressionCanonicalBuilder';
import {
  freezeExpressionSourceDiagnostics, isConsumableCareerExpression, normalizeCareerExpressionSources
} from './careerExpression/careerExpressionSourceIntegrity';
import {
  adaptMechanismExpressionToLegacy
} from './careerExpression/mechanismExpressionToLegacyAdapter';
import type {
  Career10HFoundation,
  Career10LFoundation
} from './career10h';
import {
  buildCareerDashaAnalysis
} from './careerDasha/careerDashaIntegration';
import {
  buildCareerD10Analysis
} from './careerD10/careerD10Integration';
import type { CareerD10CanonicalRelationship } from './careerD10/careerD10CanonicalTypes';
import {
  mapCanonicalCareerEvidence
} from './canonicalCareerEvidenceMapper';
import {
  validateEvidenceContinuity,
  type EvidenceContinuityReport
} from './evidenceContinuity';
import {
  buildCareerTrajectory
} from './careerTrajectory/careerTrajectoryEngine';
import {
  buildCareerEvents
} from './careerEvents/careerEventEngine';
import {
  buildCareerOutcomeAnalysis
} from './careerOutcomeQualification/careerOutcomeEngine';
import { buildCareerEventTimeline } from './careerEventTimeline/careerEventTimelineEngine';
import type {
  CareerObservedOutcomeInput
} from './careerOutcomeQualification/careerOutcomeTypes';
import {
  buildCareerProfessionAnalysis
} from './careerProfession/careerProfessionEngine';
import type {
  CareerProfessionAnalysis
} from './careerProfession';

/**
 * ARCHITECTURAL NOTE: Canonical C11 Final Synthesis Boundary
 *
 * The canonical type contract for Career Final Synthesis is defined at:
 * src/domain/career/careerFinalSynthesis/careerFinalSynthesisTypes.ts
 *
 * This interpreter uses the canonical C11 synthesis implementation as the single
 * authoritative career conclusion source (implemented in P2-08D).
 *
 * Evidence Assembly (P2-11C Gate 5):
 * - Canonical evidence mapper (mapCanonicalCareerEvidence) produces evidence from
 *   canonical C4-C10 analysis
 * - Legacy evidence paths (buildCareerEvidence, toDomainEvidence, dashaFactorsEvidence)
 *   are disabled to prevent double-counting
 * - Each natal/expression/dasha/d10 fact is counted exactly once via identityKey deduplication
 * - C11 is used for reference validation (cross-checks canonical evidence IDs against C11 finalIds)
 *
 * The legacy synthesis from careerWealth/finalSynthesis/careerFinalSynthesis.ts is
 * retained as a compatibility artifact in conclusionData.careerFinalSynthesis for
 * backward compatibility with existing consumers. New code should read from
 * conclusionData.canonicalCareerFinalSynthesis instead.
 *
 * The P2-11B CanonicalCareerOrchestrator and its deferred identity mappings remain
 * intentionally out of the production synthesis path.
 */
import {
  ReasoningTraceBuilder,
  validateEvidenceNodes,
  validateReasoningTrace,
  mapActivationStatusToEdgeType,
  mapTimingStatusToEdgeType,
  mapDivisionalRelationshipToEdgeType,
  mapManifestationStatusToEdgeType,
  mapPromiseStatusToEdgeType,
  type ReasoningEdgeType,
  type ReasoningTraceGraph,
  buildReasoningTraceCompleteness,
  type ReasoningTraceEvidenceReference
} from '../careerWealth/reasoningTrace';
import { analysisAsOfDate } from '../../core/analysis/analysisTime';

export function interpretCareerV2(
  horoscope: Horoscope,
  options: DomainReasoningOptions,
  observedCareerOutcomes: readonly CareerObservedOutcomeInput[] = []
): DomainInterpretation {
  const context = options.context;
  const asOfDate = analysisAsOfDate(context);

  const activeDashaReport = options.temporalState?.dashaInterpretation;

  /**
   * P2-08D: Canonical C11 Final Synthesis Integration
   *
   * Build the canonical C4-C7 natal analysis, C8 expression, C9 Dasha, and C10 D10
   * to produce the authoritative career conclusion via the canonical C11 module.
   *
   * This replaces the legacy synthesis from careerConclusion.ts as the single
   * authoritative career conclusion source in the production path.
   */
  const canonicalNatalAnalysis: CareerNatalAnalysis = buildCareerNatalAnalysis({
    horoscope
  });
  const careerNatalFoundation = normalizeCareerNatalFoundation(canonicalNatalAnalysis);

  /**
   * P2-08D: Build Canonical Career Foundation BEFORE C8
   *
   * Build the canonical career foundation from the horoscope via the foundation builder.
   * This is moved before C8 so that the mechanism-based resolver can use
   * canonicalCareerFoundation.resolvedMechanisms as input.
   *
   * The foundation is built exactly once per interpretCareerV2 call and does not
   * re-derive or double-count anything already computed by the canonical C4–C11 chain.
   *
   * The builder receives preComputedInputs (structural, relevance, condition) from
   * canonicalNatalAnalysis to eliminate duplicate derivation. The builder still computes
   * foundation-exclusive outputs (graph, networks, patterns) internally.
   *
   * Production dispositor refinement is enabled through the canonical foundation seam.
   */
  const canonicalCareerFoundation = buildCanonicalCareerFoundation({
    horoscope,
    preComputedInputs: {
      structural: canonicalNatalAnalysis.structural,
      relevance: canonicalNatalAnalysis.relevance,
      condition: canonicalNatalAnalysis.condition
    },
    enableDispositorContexts: true
  });

  /**
   * P2-08D: Production C8 - Mechanism-Based Expression Resolution
   *
   * Call the mechanism-based resolver (P2-08A) with canonicalCareerFoundation.resolvedMechanisms
   * to produce the authoritative production C8 expression analysis.
   *
   * Input preparation:
   * - careerMechanismCandidates: Extract from canonicalCareerFoundation.resolvedMechanisms[].candidate
   * - career10HFoundation: Extract from canonicalCareerFoundation.careerFoundationSupplements (when AVAILABLE)
   * - career10LFoundation: Extract from canonicalCareerFoundation.careerFoundationSupplements (when AVAILABLE)
   * - careerMechanismRefinements: Adapted canonical refinements from the foundation
   *
   * Bridge adaptation:
   * - The resolver returns CareerExpressionAnalysisResult (mechanism candidates)
   * - The bridge adapter maps this to legacy CareerExpressionAnalysis (mode/strength-based)
   * - This preserves mechanism identities and produces the shape C9/C10/C11 expect
   *
   * When resolvedMechanisms is empty or INSUFFICIENT_DATA, the bridge emits an explicit
   * unavailable expression analysis rather than falling back to the legacy natal-derived path.
   */
  const baseExpressionInventory = normalizeCareerExpressionSources(
    canonicalCareerFoundation.resolvedMechanisms.map(m => m.candidate)
  );
  const baseMechanismCandidates = baseExpressionInventory.candidates;

  // Extract 10H foundation from supplements (when AVAILABLE)
  const supplement10H = canonicalCareerFoundation.careerFoundationSupplements.find(
    s => s.supplementType === '10H'
  );
  const career10HFoundation: Career10HFoundation | undefined = (
    supplement10H?.availability === 'AVAILABLE' && supplement10H.foundation10H
  ) ? supplement10H.foundation10H : undefined;

  // Extract 10L foundation from supplements (when AVAILABLE)
  const supplement10L = canonicalCareerFoundation.careerFoundationSupplements.find(
    s => s.supplementType === '10L'
  );
  const career10LFoundation: Career10LFoundation | undefined = (
    supplement10L?.availability === 'AVAILABLE' && supplement10L.foundation10L
  ) ? supplement10L.foundation10L : undefined;

  const adaptedRefinements = adaptCareerMechanismRefinements(
    baseMechanismCandidates,
    canonicalCareerFoundation.mechanismRefinements
  );
  const careerMechanismRefinements = Object.freeze(adaptedRefinements.candidates);
  // Adapter diagnostics are candidate-scoped. Keep successfully adapted sibling candidates
  // available to the resolver rather than treating any diagnostic as a batch failure.
  const adapterDiagnostics: readonly OrchestrationDiagnostic[] = Object.freeze(
    adaptedRefinements.diagnostics.map((diagnostic): OrchestrationDiagnostic => ({
      diagnosticId: `CAREER_REFINEMENT_ADAPTER_${diagnostic.code}_${diagnostic.candidateId}`,
      severity: diagnostic.severity,
      category: 'INVALID_REFERENCE',
      message: diagnostic.message,
      relatedIds: Object.freeze([diagnostic.candidateId]),
      stage: 'REFINEMENT'
    }))
  );
  const foundationWithAdapterDiagnostics = adapterDiagnostics.length > 0
    ? Object.freeze({
        ...canonicalCareerFoundation,
        diagnostics: Object.freeze([
          ...canonicalCareerFoundation.diagnostics,
          ...adapterDiagnostics
        ])
      })
    : canonicalCareerFoundation;

  // Call the mechanism-based resolver
  const resolvedExpressions = defaultCareerExpressionResolver.resolveWithSources({
    careerMechanismCandidates: baseMechanismCandidates,
    careerMechanismRefinements,
    career10HFoundation,
    career10LFoundation
  });
  // Both source continuity and every expression consumer must see the exact
  // effective mechanism inventory used during candidate discovery.
  const careerMechanismCandidates = resolvedExpressions.mechanisms;
  const sourceDiagnostics = freezeExpressionSourceDiagnostics([
    ...baseExpressionInventory.diagnostics,
    ...(resolvedExpressions.analysis.sourceDiagnostics ?? []),
    ...adaptedRefinements.diagnostics.filter(item => item.severity === 'ERROR').map(item => ({
      code: 'C8_REFINEMENT_CONFLICT' as const, severity: 'ERROR' as const,
      candidateId: item.candidateId, ...(item.evidenceId ? { evidenceId: item.evidenceId } : {})
    })),
    ...canonicalCareerFoundation.mechanismRefinements.filter(item => item.resolution === 'UNRESOLVED').map(item => ({
      code: 'C8_REFINEMENT_UNAVAILABLE' as const, severity: 'WARNING' as const, candidateId: item.candidateId
    }))
  ]);
  const mechanismExpressionResult = Object.freeze({
    ...resolvedExpressions.analysis,
    ...(sourceDiagnostics.length ? { sourceDiagnostics } : {}),
    ...(sourceDiagnostics.some(item => item.severity === 'ERROR') &&
      resolvedExpressions.analysis.status === 'COMPLETE' ? { status: 'PARTIAL' as const } : {})
  });

  // P4-06-FIX-02: build canonical C8 once. Failure is isolated from C9/C10/C11.
  let canonicalC8Result: CareerExpressionCanonicalResult | null = null;
  let canonicalC8ProducerFailed = false;
  try {
    canonicalC8Result = buildCareerExpressionCanonicalResult({
      expressionAnalysis: mechanismExpressionResult,
      mechanismCandidates: careerMechanismCandidates
    });
  } catch {
    canonicalC8ProducerFailed = true;
  }

  // Preserve the legacy compatibility shape and identities for valid C8 rows.
  // Diagnostic-only rows stay on canonical C8, never on active C10/C11/legacy
  // evidence assembly. Do not silently reintroduce a row rejected by C8.
  const consumableIds = canonicalC8Result
    ? new Set(canonicalC8Result.expressions.filter(isConsumableCareerExpression).map(item => item.expressionId))
    : undefined;
  const legacyExpressions = mechanismExpressionResult.expressions.filter(item =>
    consumableIds === undefined || consumableIds.has(item.expressionId));
  const legacyMechanismExpressionResult = Object.freeze({
    ...mechanismExpressionResult,
    expressions: Object.freeze(legacyExpressions),
    ...(legacyExpressions.length !== mechanismExpressionResult.expressions.length
      ? { status: 'PARTIAL' as const } : {})
  });
  const canonicalExpressionAnalysis = adaptMechanismExpressionToLegacy(
    legacyMechanismExpressionResult, careerMechanismCandidates
  );

  /**
   * PBA-07: Selected-Period Builder Wiring (API-Only Status)
   *
   * The selected-period builder (buildSelectedCareerDashaActivation) is NOT currently called
   * in the production path. The following inputs are prepared for future wiring when PBA-07
   * integrates the selected-period feature:
   *
   * - mechanismExpressionResult: CareerExpressionAnalysisResult (legacy candidate analysis)
   * - canonicalC8Result: CareerExpressionCanonicalResult | null (qualification-bearing C8 projection)
   * - careerMechanismCandidates: readonly CareerMechanismCandidate[] (from canonical foundation)
   *
   * When the selected-period builder is added to production, it should be called behind the same
   * fail-closed pattern as the profession engine: errors → typed diagnostic, never break C11.
   *
   * The selected-period builder requires a SelectedPeriodActivationContext (from PBA-03) which
   * is not currently available in the production C11 synthesis path. PBA-07 owns the integration
   * of this context and the production wiring of the selected-period builder.
   */

  /**
   * P4-06-FIX-02 C9 follow-up: wire the validated canonical C8 result into the
   * dormant canonicalExpression channel. Fail-closed: when the canonical C8
   * producer fails, canonicalExpression stays absent and C9 continues on the
   * legacy expression channel only (matching the B04 producer-failure pattern).
   * mechanismCandidates is required alongside canonicalExpression and is passed
   * as the same already-computed array; C9 verdict logic is unchanged.
   */
  const canonicalDashaAnalysis = buildCareerDashaAnalysis({
    horoscope,
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    ...(canonicalC8Result
      ? {
          canonicalExpression: canonicalC8Result,
          mechanismCandidates: careerMechanismCandidates
        }
      : {}),
    // Preserve omission for legacy runtime callers; an explicitly supplied
    // (even malformed) temporal state must remain canonical and fail closed.
    ...(Object.prototype.hasOwnProperty.call(options, 'temporalState')
      ? { temporalSource: { kind: 'CANONICAL' as const, state: options.temporalState, expectedAsOf: context.asOf } }
      : {})
  });

  const canonicalD10Analysis = buildCareerD10Analysis({
    horoscope,
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    expressionSources: buildCareerD10ExpressionLinks(canonicalC8Result, careerMechanismCandidates)
  });

  const canonicalC11Input: CareerFinalSynthesisIntegrationInput = Object.freeze({
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    dasha: canonicalDashaAnalysis,
    d10: canonicalD10Analysis,
    timing: undefined // Will be set after careerTimingSynthesis is computed
  });

  /**
   * P2-11C Gate 5: Canonical Evidence Cutover
   *
   * Map canonical C4-C10 outputs to DomainEvidence using the canonical mapper.
   * This replaces the legacy evidence assembly paths with a single canonical source.
   *
   * Legacy evidence paths are disabled to prevent double-counting:
   * - buildCareerEvidence(rawEvidence) → disabled (legacy C8/C9/C10-equivalent)
   * - toDomainEvidence(structuralReasoning) → disabled (legacy C4)
   * - dashaFactorsEvidence → disabled (legacy dasha factors)
   *
   * The canonical mapper:
   * - Preserves identityKey, ruleId, sourceIds as distinct concepts
   * - Deduplicates by identityKey without weight inflation
   * - Maps C4-C7 to NATAL_PROMISE, C8 to MODIFIER, C9 to DASHA_ACTIVATION, C10 to VARGA_CONFIRMATION
   * - Uses C11 for reference validation (cross-checks canonical evidence IDs against C11 finalIds)
   * - Excludes unmappable strengths rather than defaulting them
   *
   * Note: We build a preliminary C11 input without timing here to get canonical evidence.
   * The final C11 synthesis will be recomputed with timing later.
   * This two-pass approach is intentional: canonical evidence mapper needs C11 finalIds for validation,
   * but timing synthesis requires canonical evidence (two-pass build to satisfy both dependencies).
   *
   * Dependency Graph (no circular dependency):
   * - Mapper builds DomainEvidence from C4-C10 inputs
   * - C11 is used only for reference validation (does not feed back into mapper)
   * - Timing synthesis requires canonical evidence for calculation
   * - Final C11 requires timing synthesis input
   */
  const preliminaryC11Result: CareerFinalSynthesisResult = buildCareerFinalAnalysis(canonicalC11Input);

  const canonicalEvidenceInput = Object.freeze({
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    dasha: canonicalDashaAnalysis,
    d10: canonicalD10Analysis,
    finalSynthesis: preliminaryC11Result
  });

  const canonicalEvidenceOutput = mapCanonicalCareerEvidence(canonicalEvidenceInput);

  /**
   * P2-11C Gate 5: C11 Reference Validation (enforced at acceptance boundary)
   *
   * Cross-check canonical evidence IDs against C11 finalIds for observability.
   * Per P2-11C Gate 4 Finding 3: Enforce C11 reference integrity with required vs optional boundary.
   *
   * REQUIRED references must be satisfied - a failed validation surfaces as a typed
   * invalid-analysis status on conclusionData. This is enforcement at the acceptance boundary,
   * not just a diagnostic log.
   *
   * EXTERNAL references (optional, documented provenance outside mapper scope) are
   * non-fatal. C11 does not currently distinguish required vs optional in its type contract,
   * so all evidenceIds are treated as REQUIRED by the mapper validator.
   *
   * UNREFERENCED evidence (produced by mapper but not referenced by C11) is informational only.
   *
   * Rationale for dual C11 builds:
   * - Preliminary C11 (without timing) is built to get canonical evidence IDs for mapper input
   * - Final C11 (with timing) is built after careerTimingSynthesis is computed
   * - This two-pass approach is intentional: canonical evidence mapper needs C11 finalIds for validation,
   *   but timing synthesis requires canonical evidence (two-pass build to satisfy both dependencies)
   *
   * Dependency Graph (no circular dependency):
   * - Mapper builds DomainEvidence from C4-C10 inputs
   * - C11 is used only for reference validation (does not feed back into mapper)
   * - Timing synthesis requires canonical evidence for calculation
   * - Final C11 requires timing synthesis input
   */
  const c11Validation = canonicalEvidenceOutput.c11Validation;

  // Enforce required reference integrity at acceptance boundary
  let c11ValidationStatus: {
    readonly valid: boolean;
    readonly requiredMissing: readonly string[];
    readonly optionalMissing: readonly string[];
    readonly unreferenced: readonly string[];
    readonly diagnostic?: string;
  } | undefined;

  if (!c11Validation.valid) {
    // Log validation failure for observability
    console.error(`[CareerDomainInterpreterV2] C11 reference validation FAILED: ${c11Validation.requiredMissing.length} required missing evidence IDs`);

    // Surface validation failure as typed invalid-analysis status
    c11ValidationStatus = Object.freeze({
      valid: false,
      requiredMissing: c11Validation.requiredMissing,
      optionalMissing: c11Validation.optionalMissing,
      unreferenced: c11Validation.unreferenced,
      diagnostic: `C11 evidenceIds not resolved in canonical evidence: ${c11Validation.requiredMissing.join(', ')}`
    });

    // Continue with canonical evidence but mark validation as failed
    // The failure status will be surfaced in conclusionData
  } else if (c11Validation.unreferenced.length > 0) {
    // Log unreferenced evidence for observability (informational, non-fatal)
    console.warn(`[CareerDomainInterpreterV2] C11 reference validation: ${c11Validation.unreferenced.length} unreferenced evidence IDs`);

    c11ValidationStatus = Object.freeze({
      valid: true,
      requiredMissing: c11Validation.requiredMissing,
      optionalMissing: c11Validation.optionalMissing,
      unreferenced: c11Validation.unreferenced
    });
  } else {
    c11ValidationStatus = Object.freeze({
      valid: true,
      requiredMissing: c11Validation.requiredMissing,
      optionalMissing: c11Validation.optionalMissing,
      unreferenced: c11Validation.unreferenced
    });
  }

  /**
   * P2-11C Gate 5: Evidence Assembly
   *
   * Use canonicalEvidence as the single authoritative evidence source.
   * This replaces the legacy mergedEvidence assembly (evidenceWithStructural + dashaFactorsEvidence).
   *
   * All downstream code uses canonicalEvidence instead of legacy evidence arrays.
   */
  const evidence = canonicalEvidenceOutput.evidence;

  const supportingEvidence = evidence.filter(
    (item) => item.polarity === 'SUPPORTING'
  );
  const challengingEvidence = evidence.filter(
    (item) => item.polarity === 'CHALLENGING'
  );

  const natalSupporting = supportingEvidence.filter((e) => e.phase === 'NATAL_PROMISE');
  const natalChallenging = challengingEvidence.filter((e) => e.phase === 'NATAL_PROMISE');
  const natalPromiseEvidence = evidence.filter((item) => item.phase === 'NATAL_PROMISE');
  const natalPromiseEvidenceIds = natalPromiseEvidence.map((item) => item.id);

  const conflicts = detectDomainConflicts('CAREER', evidence);
  const hasVargaConflict = conflicts.some((c) => c.tier === 'PRIMARY_VS_VARGA');
  const hasPrimaryChallenge = conflicts.some((c) => c.tier === 'PRIMARY_VS_PRIMARY');

  const natalStrength = calculateDomainStrength(natalSupporting, natalChallenging);
  const dataCompleteness = calculateCareerDataCompleteness(evidence);

  const natalConfidence = calculateEvidenceConfidence(
    natalPromiseEvidence,
    {
      dataCompleteness: dataCompleteness.primaryFactors === 'COMPLETE' ? 'COMPLETE' : (dataCompleteness.primaryFactors === 'PARTIAL' ? 'PARTIAL' : 'INSUFFICIENT'),
      hasPrimaryChallenge,
      hasVargaConflict: false
    }
  );

  const natalPromise = createNatalPromise({
    domain: 'CAREER',
    strength: natalStrength,
    confidence: natalConfidence,
    statement: buildCareerNatalStatement(
      supportingEvidence,
      challengingEvidence
    ),
    evidenceIds: natalPromiseEvidenceIds,
    supportingEvidenceIds: natalSupporting.map((item) => item.id),
    challengingEvidenceIds: natalChallenging.map((item) => item.id)
  });

  // Dasha Timing & Multi-period evaluation (MD / AD / PD)
  const dashaEvidence = evidence.filter(
    (item) => item.phase === 'DASHA_ACTIVATION' || item.source === 'DASHA'
  );
  const dashaSupporting = dashaEvidence.filter((item) => item.polarity === 'SUPPORTING');
  const dashaChallenging = dashaEvidence.filter((item) => item.polarity === 'CHALLENGING');

  const rawDashaPromiseLinks = dashaEvidence.flatMap((item) =>
    (item.relatedEvidenceIds ?? []).filter((id) => natalPromiseEvidenceIds.includes(id))
  );
  const dashaPromiseEvidenceIds = Array.from(new Set(rawDashaPromiseLinks));
  const dashaEffect = evaluateDashaEffect(dashaEvidence, dashaPromiseEvidenceIds);

  const dashaActivation = createDashaActivation({
    domain: 'CAREER',
    active: dashaEvidence.length > 0,
    effect: dashaEffect,
    strength: calculateDomainStrength(dashaSupporting, dashaChallenging),
    confidence: calculateEvidenceConfidence(dashaEvidence),
    statement: buildCareerDashaStatement(dashaEvidence, dashaEffect),
    evidenceIds: dashaEvidence.map((item) => item.id),
    activatedPromiseEvidenceIds: dashaPromiseEvidenceIds
  });

  const currentDasha = activeDashaReport?.current;
  const mdPlanet = currentDasha?.mahadasha?.planet;
  const adPlanet = currentDasha?.antardasha?.planet;
  const pdPlanet = currentDasha?.pratyantardasha?.planet;

  const mdActivation = evaluateCareerTimingActivation('MD', dashaEvidence, natalPromiseEvidenceIds, mdPlanet);
  const adActivation = evaluateCareerTimingActivation('AD', dashaEvidence, natalPromiseEvidenceIds, adPlanet);
  const pdActivation = evaluateCareerTimingActivation('PD', dashaEvidence, natalPromiseEvidenceIds, pdPlanet);
  const timingActivations: readonly CareerTimingActivation[] = Object.freeze([
    mdActivation,
    adActivation,
    pdActivation
  ]);

  // Transit Trigger evaluation
  //
  // P2-11C Gate 5: Transit evidence deferment
  //
  // Canonical evidence mapper does not emit transit evidence (no canonical transit producer exists in Gate 5).
  // Transit activation is intentionally deferred to a future gate when a canonical transit evidence producer is available.
  // transitEvidence and transitTrigger will be empty/NO_MATERIAL_TRIGGER until transit is re-enabled.
  //
  // Legacy transit evidence path is disabled to prevent double-counting.
  const transitEvidence = evidence.filter(
    (item) => item.phase === 'TRANSIT_TRIGGER' || item.source === 'TRANSIT'
  );
  const transitSupporting = transitEvidence.filter((item) => item.polarity === 'SUPPORTING');
  const transitChallenging = transitEvidence.filter((item) => item.polarity === 'CHALLENGING');

  const rawTransitPromiseLinks = transitEvidence.flatMap((item) =>
    item.relatedEvidenceIds.filter((id) => natalPromiseEvidenceIds.includes(id))
  );
  const transitPromiseEvidenceIds = Array.from(new Set(rawTransitPromiseLinks));
  const transitEffect = evaluateTransitEffect(transitEvidence, transitPromiseEvidenceIds);

  const transitTrigger = createTransitTrigger({
    domain: 'CAREER',
    active: transitEvidence.length > 0,
    effect: transitEffect,
    strength: calculateDomainStrength(transitSupporting, transitChallenging),
    confidence: calculateEvidenceConfidence(transitEvidence),
    statement: buildCareerTransitStatement(transitEvidence, transitEffect),
    evidenceIds: transitEvidence.map((item) => item.id),
    triggeredPromiseEvidenceIds: transitPromiseEvidenceIds
  });

  // D10 Varga Confirmation
  const d10Evidence = evidence.filter((item) => item.source === 'D10');
  const d10Relationship = mapCanonicalD10Relationship(canonicalD10Analysis.relationship);

  const vargaConfirmation = createVargaConfirmation({
    domain: 'CAREER',
    varga: 'D10',
    relationship: d10Relationship,
    strength: calculateVargaStrength(evidence, 'D10'),
    confidence: calculateEvidenceConfidence(d10Evidence),
    statement: buildD10Statement(d10Evidence, d10Relationship),
    evidenceIds: d10Evidence.map((item) => item.id)
  });
  const vargaConfirmations: readonly VargaConfirmation[] = [vargaConfirmation];

  // CW-01 reasoning hierarchy is the authoritative production reasoning path
  const cw01Result = evaluateCareerReasoningHierarchy({
    evidence,
    d10Confirmation: vargaConfirmation,
    useLegacyDashaCompatibility: false,
    dashaTimings: {
      md: {
        level: 'MD',
        effect: mdActivation.effect,
        evidenceIds: mdActivation.evidenceIds ?? [],
        confidence: deriveDashaTimingConfidence(
          canonicalDashaAnalysis.md.conditionAssessment,
          canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.levels.find(level => level.level === 'MD')?.contextResolved === true,
          canonicalDashaAnalysis.evidence.filter(item => item.level === 'MD'),
          canonicalNatalAnalysis.evidence,
          canonicalDashaAnalysis.md.effect
        )
      },
      ad: {
        level: 'AD',
        effect: adActivation.effect,
        evidenceIds: adActivation.evidenceIds ?? [],
        confidence: deriveDashaTimingConfidence(
          canonicalDashaAnalysis.ad.conditionAssessment,
          canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.levels.find(level => level.level === 'AD')?.contextResolved === true,
          canonicalDashaAnalysis.evidence.filter(item => item.level === 'AD'),
          canonicalNatalAnalysis.evidence,
          canonicalDashaAnalysis.ad.effect
        )
      },
      pd: {
        level: 'PD',
        effect: pdActivation.effect,
        evidenceIds: pdActivation.evidenceIds ?? [],
        confidence: deriveDashaTimingConfidence(
          canonicalDashaAnalysis.pd.conditionAssessment,
          canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.levels.find(level => level.level === 'PD')?.contextResolved === true,
          canonicalDashaAnalysis.evidence.filter(item => item.level === 'PD'),
          canonicalNatalAnalysis.evidence,
          canonicalDashaAnalysis.pd.effect
        )
      }
    },
    transitEvidence,
    rawConflicts: conflicts
  });

  const d10Context: D10CareerContext = {
    relationship: d10Relationship,
    statement: buildD10Statement(d10Evidence, d10Relationship)
  };

  // CW-09 legacy career dasha synthesis. Retained deliberately: it feeds the
  // canonical C11 timing input (careerTimingSynthesis), the AI explanation
  // context (dashaSynthesisFact), and the reconciliation trace. The canonical
  // C9 dasha analysis in internalArtifacts.canonicalDashaAnalysis is the
  // authoritative source for dasha verdicts; CW-09 weighted scores
  // (e.g. 6.25/1.50) must never be rendered in career dasha UI.
  const careerDashaSynthesis = buildCareerDashaSynthesis({
    dashaInterpretation: activeDashaReport,
    d10Context
  });

  let careerTimingSynthesis: CareerTimingSynthesis;
  const forecastContext = asOfDate && !isNaN(asOfDate.getTime())
    ? createHoroscopeForecastContext(horoscope, asOfDate)
    : undefined;
  if (forecastContext?.ok) {
    const careerTransitSynthesis = synthesizeCareerTransit(horoscope, forecastContext.value, careerDashaSynthesis);
    careerTimingSynthesis = synthesizeCareerTiming(
      mapC11StrengthToDomain(preliminaryC11Result.natalStrength),
      careerDashaSynthesis,
      careerTransitSynthesis
    );
  } else {
    careerTimingSynthesis = Object.freeze({
      natalPromise: mapC11StrengthToDomain(preliminaryC11Result.natalStrength),
      dashaEffect: careerDashaSynthesis?.combined?.combinedEffect ?? 'INSUFFICIENT_DATA',
      transitEffect: 'INSUFFICIENT_DATA',
      overallEffect: 'INSUFFICIENT_DATA',
      confidence: 0.5,
      factors: Object.freeze([]),
      summary: forecastContext && !forecastContext.ok
        ? `Timing calculation unavailable: future Dasha context could not be resolved (${forecastContext.error}).`
        : 'Timing calculation unavailable: asOf date not provided.'
    });
  }

  const preliminaryC11Manifestations = mapC11Manifestations(
    preliminaryC11Result,
    // CW-01 supplies only the compatibility mode list; C11 supplies all displayed values.
    cw01Result.manifestations,
    evidence
  ).manifestations;
  const conclusionData = buildCareerConclusionData(
    mapC11StrengthToDomain(preliminaryC11Result.natalStrength),
    d10Relationship,
    timingActivations,
    transitTrigger,
    conflicts,
    preliminaryC11Manifestations,
    [], // C11 does not expose a polarity-specific split of source IDs.
    [], // C11 does not expose a polarity-specific split of source IDs.
    foundationWithAdapterDiagnostics,
    c11ValidationStatus,
    undefined, // evidenceContinuityReport will be added after final C11 is built
    undefined, // careerTrajectory will be added after Gate D
    undefined, // careerEvents will be added after Gate D
    undefined // careerProfessionAnalysis will be added after Gate F
  );

  // This CW-01 conclusion is retained only as an input to legacy statement adapters;
  // the returned DomainConclusion below is built from canonical C11.
  const conclusion = createDomainConclusion({
    domain: 'CAREER',
    // Legacy adapter value only; the returned strength is mapped from canonical C11 below.
    strength: cw01Result.finalStrength,
    confidence: calculateEvidenceConfidence(evidence, {
      dataCompleteness: dataCompleteness.primaryFactors === 'COMPLETE' ? 'COMPLETE' : (dataCompleteness.primaryFactors === 'PARTIAL' ? 'PARTIAL' : 'INSUFFICIENT'),
      hasVargaConflict,
      hasPrimaryChallenge
    }),
    statement: buildCareerConclusion(
      natalPromise,
      dashaActivation,
      transitTrigger,
      vargaConfirmations,
      undefined,
      d10Relationship,
      {
        timingActivations,
        conflicts,
        manifestations: preliminaryC11Manifestations,
        conclusionData
      }
    ),
    // CW-01 evidence-role projections are legacy-adapter-only; C11 does not distinguish them.
    primaryEvidenceIds: cw01Result.primaryEvidenceIds,
    supportingEvidenceIds: cw01Result.supportingEvidenceIds,
    challengingEvidenceIds: cw01Result.challengingEvidenceIds,
    unresolvedQuestions: [],
    primarySourceIds: cw01Result.primarySourceIds,
    supportingSourceIds: cw01Result.supportingSourceIds,
    challengingSourceIds: cw01Result.challengingSourceIds,
    unresolvedSourceIds: cw01Result.unresolvedSourceIds
  });

  const careerManifestationSynthesis = synthesizeCareerManifestations(
    evidence,
    careerDashaSynthesis,
    careerTimingSynthesis,
    horoscope
  );

  /**
   * P2-11C Gate 5: Canonical C11 Final Synthesis with Timing
   *
   * Rebuild the canonical C11 synthesis with the computed timing synthesis.
   * This is the final authoritative C11 result used for the conclusion.
   */
  const finalCanonicalC11Input: CareerFinalSynthesisIntegrationInput = Object.freeze({
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    dasha: canonicalDashaAnalysis,
    d10: canonicalD10Analysis,
    timing: careerTimingSynthesis,
    availableEvidenceIdentities: Object.freeze(canonicalEvidenceOutput.accounting.map(group => group.identityKey))
  });

  const canonicalC11Result: CareerFinalSynthesisResult = buildCareerFinalAnalysis(finalCanonicalC11Input);
  // FIX-11E: read only validated C6/C7 and existing C11 references after synthesis.
  const planetaryQualifications = Object.freeze([Planet.RAHU, Planet.JUPITER].map(planet =>
    projectPlanetaryQualification(planet, horoscope, canonicalNatalAnalysis, careerNatalFoundation, canonicalC11Result)
  ));
  // FIX-09: deterministic read-only projection, never an input to C11 or a new ledger.
  const careerSemanticGroups = groupCareerSemanticEvidence(
    canonicalEvidenceOutput.evidence, canonicalEvidenceOutput.dedupTrace,
    new Set(canonicalC11Result.evidenceScopeCoverage?.find(scope => scope.scope === 'EXPRESSION')?.evidenceIdentityIds ?? []),
    new Map(canonicalEvidenceOutput.evidence.map(row => [row.id, assessCareerFactorEligibility(row, finalCanonicalC11Input, canonicalC11Result)]))
  );
  const careerNarrativeProjection = buildCareerNarrativeProjection(finalCanonicalC11Input, canonicalC11Result, careerSemanticGroups);

  // P4-06: sibling projection only; never feeds back into C11 or downstream reasoning.
  const careerIntegratedInterpretation = buildCareerIntegratedInterpretation({
    canonicalC11: canonicalC11Result,
    canonicalC8: canonicalC8Result,
    canonicalC9: canonicalDashaAnalysis,
    canonicalD10: canonicalD10Analysis,
    currentPressure: canonicalC11Result.currentPressure,
    accounting: canonicalEvidenceOutput.accounting,
    classificationConflicts: canonicalEvidenceOutput.dedupTrace.flatMap(group => group.classificationConflicts ?? []),
    sourceDiagnostics: canonicalC8ProducerFailed ? Object.freeze(['P4_CANONICAL_SOURCE_INVALID' as const]) : undefined
  });
  const canonicalManifestationMapping = mapC11Manifestations(
    canonicalC11Result,
    // CW-01 supplies only the compatibility mode list; C11 supplies all displayed values.
    cw01Result.manifestations,
    evidence
  );
  const canonicalManifestations = canonicalManifestationMapping.manifestations;

  // B01: Build orthogonal axis projections from the same canonical C4-C10 inputs.
  // Keep them beside (not inside) CareerFinalSynthesisResult so the frozen C11 contract
  // and its golden snapshots remain unchanged.
  const careerAnalyticalAxes = buildCareerAnalyticalAxes({
    natal: canonicalNatalAnalysis,
    dasha: canonicalDashaAnalysis,
    d10: canonicalD10Analysis,
    finalSynthesis: canonicalC11Result
  });

  /**
   * Gate D: Evidence Continuity Validation
   *
   * Validate evidence continuity against the final C11 result (post-timing).
   * This validates identity/provenance/reference/counting continuity from C4–C7 → foundation → C8 → C9 → C10 → C11.
   *
   * The validator:
   * - Builds occurrence index (id) and semantic groups (identityKey)
   * - Emits issues for namespace mismatches, missing references, provenance disagreements
   * - Populates provenanceIssueCount and duplicateCountingRiskCount
   * - Composes with existing C11ValidationResult
   *
   * Invalid required references produce a formally invalid outcome.
   *
   * PROVENANCE FIX (Gate D):
   * Construct upstream source registry from real producer outputs to resolve source references
   * that use colon delimiters (e.g., CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:...) against canonical
   * evidence IDs that use underscore delimiters (e.g., CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_...).
   * This classifies legitimate external provenance references as EXTERNAL_KNOWN instead of
   * MISSING_SOURCE_REFERENCE.
   *
   * The registry includes:
   * - C4-C7 natal analysis sourceIds (CAREER_STRUCTURAL:* colon-format IDs)
   * - C9 Dasha sourceIds (activation evidence IDs)
   * - C10 D10 sourceIds (qualification record IDs like CAREER_D10_QUAL:* and resolution source IDs like C10_D10_*)
   * - Embedded Dasha evidence IDs from Dasha embedded evidence
   * - Mechanism candidate IDs from expression analysis
   * - 10H/10L foundation source IDs from career foundation supplements
   */
  const upstreamSourceRegistry = new Set<string>();

  // Collect C4-C7 natal analysis sourceIds (colon-delimited CAREER_STRUCTURAL:* IDs)
  for (const e of canonicalNatalAnalysis.evidence) {
    for (const sourceId of e.sourceIds) {
      upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
    }
  }

  // Collect C9 Dasha sourceIds (activation evidence IDs)
  for (const e of canonicalDashaAnalysis.evidence) {
    for (const sourceId of e.sourceIds) {
      upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
    }
  }

  // Collect C10 D10 sourceIds (qualification record IDs and resolution source IDs)
  // These are emitted by the D10 qualification module in the sourceIds field of each evidence item
  // The sourceIds include IDs like CAREER_D10_QUAL:* and C10_D10_*_RESOLUTION
  for (const e of canonicalD10Analysis.evidence) {
    for (const sourceId of e.sourceIds) {
      upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
    }
  }

  // Collect mechanism candidate IDs from expression analysis
  for (const expr of legacyMechanismExpressionResult.expressions) {
    // sourceMechanismIds are the mechanism candidate IDs
    for (const mechanismId of expr.sourceMechanismIds) {
      upstreamSourceRegistry.add(mechanismId.replace(/:/g, '_'));
    }
    // Collect from expression evidence
    for (const evidence of expr.evidence) {
      // sourceMechanismId refers to the mechanism candidate ID
      upstreamSourceRegistry.add(evidence.sourceMechanismId.replace(/:/g, '_'));
      // sourceEvidenceIds refer to upstream evidence IDs
      for (const sourceId of evidence.sourceEvidenceIds) {
        upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
      }
      // source10HIds refer to 10H foundation provenance IDs
      if (evidence.source10HIds) {
        for (const sourceId of evidence.source10HIds) {
          upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
        }
      }
      // source10LIds refer to 10L foundation provenance IDs
      if (evidence.source10LIds) {
        for (const sourceId of evidence.source10LIds) {
          upstreamSourceRegistry.add(sourceId.replace(/:/g, '_'));
        }
      }
    }
  }

  // Convert to frozen array for validator
  const upstreamSourceIds = Object.freeze(Array.from(upstreamSourceRegistry));

  // Use scoped injection seam if provided, otherwise use default validator
  const continuityValidator = options.continuityValidator ?? validateEvidenceContinuity;

  const evidenceContinuityReport: EvidenceContinuityReport = continuityValidator({
    evidence,
    requiredC11EvidenceIds: canonicalC11Result.evidenceIds,
    c11Validation: canonicalEvidenceOutput.c11Validation,
    upstreamSourceIds,
    contradictoryEvidence: canonicalEvidenceOutput.contradictoryEvidence,
    rootEvidenceValidation: canonicalEvidenceOutput.rootEvidenceValidation
  });

  // Enforce continuity validation at acceptance boundary
  // Per Gate D Finding 1: Consume the report at the boundary - throw on invalid result
  if (!evidenceContinuityReport.valid) {
    const errorMessages = evidenceContinuityReport.issues.map(
      issue => `[${issue.severity}] ${issue.code}: ${issue.message}`
    ).join('\n  ');
    throw new Error(
      `[CareerDomainInterpreterV2] Evidence continuity validation FAILED: ${evidenceContinuityReport.issues.length} issues detected\n  ${errorMessages}`
    );
  }

  /**
   * P2-11G: Production Wiring of Trajectory and Events Engines (commit a8e0172)
   *
   * After Gate D continuity validation, call the standalone trajectory and events engines.
   * These are downstream consumers of C11 and C9 outputs and do not feed back into the conclusion.
   *
   * - buildCareerTrajectory: Consumes final C11 (canonicalC11Result) and canonical evidence (evidence)
   * - buildCareerEvents: Consumes trajectory output and existing C9 Dasha analysis (canonicalDashaAnalysis)
   *
   * C11 remains sole final authority: trajectory/events are downstream consumers only.
   */
  const careerTrajectory = buildCareerTrajectory({
    finalSynthesis: canonicalC11Result,
    evidence: new Set(evidence)
  });

  const c8ExpressionsWithEvidence = legacyMechanismExpressionResult.expressions.filter(
    expression => expression.evidence.length > 0
  ).length;
  const c8Evidence = canonicalExpressionAnalysis.expressions.flatMap(expression => expression.evidence);

  const careerEvents = buildCareerEvents({
    trajectory: careerTrajectory,
    dasha: canonicalDashaAnalysis
  });

  /**
   * P2-11F Gate F: Production Wiring of Profession Engine
   *
   * After Gate D continuity validation, call the standalone profession engine.
   * This is a downstream consumer of C8 (canonicalC8Result when available), C10 (canonicalD10Analysis),
   * and canonical evidence (evidence). It does not feed back into C11, the mapper, or buildDomainInterpretation.
   *
   * Input reuse: Uses the exact existing objects computed earlier in the production path:
   * - expressions: canonicalC8Result when available; otherwise the legacy resolver result only on producer failure
   * - mechanisms: careerMechanismCandidates (extracted from canonicalCareerFoundation.resolvedMechanisms)
   * - career10HFoundation/career10LFoundation: conditional spreads from foundation supplements
   * - careerD10CanonicalAnalysis: canonicalD10Analysis (for D10 qualification-only)
   * - domainEvidence: evidence (canonical evidence from canonicalEvidenceOutput)
   *
   * Failure semantics: The profession engine call is wrapped in try-catch. If it throws,
   * the error is surfaced as a typed diagnostic on conclusionData.professionAnalysisFailure without
   * breaking the C11 conclusion. This ensures profession analysis failures are observable but
   * non-fatal to the core career conclusion.
   *
   * The result is added to conclusionData alongside careerTrajectory/careerEvents.
   * No C4–C10 producer is rerun; this is pure additive wiring.
   */
  let careerProfessionAnalysis: CareerProfessionAnalysis | undefined;
  let professionAnalysisFailure: { error: string; message: string } | undefined;

  try {
    careerProfessionAnalysis = buildCareerProfessionAnalysis({
      expressions: canonicalC8Result ?? mechanismExpressionResult,
      mechanisms: careerMechanismCandidates,
      ...(career10HFoundation ? { career10HFoundation } : {}),
      ...(career10LFoundation ? { career10LFoundation } : {}),
      careerD10CanonicalAnalysis: canonicalD10Analysis,
      domainEvidence: evidence,
      // C11 is the authoritative D1 promise boundary for B04 ranking.
      natalPromiseDirection: canonicalC11Result.natalDirection
    });
  } catch (error) {
    // Surface profession engine failure as a typed diagnostic
    // This ensures the failure is observable but does not break the C11 conclusion
    professionAnalysisFailure = Object.freeze({
      error: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : String(error)
    });
    // Note: Trajectory/events failures are intentionally fatal (they are not wrapped with typed failure fields)
    // Profession analysis is the only engine with a typed failure diagnostic for non-fatal handling.
  }

  // FIX-07: Discover unqualified natal arrangement/context hypotheses from
  // the original D1 foundation, independently of B02/B05 outcome timing.
  const careerNatalPathwayAssessment = analyzeCareerNatalPathways({ foundation: canonicalCareerFoundation });

  // B02: Qualify P2-09B candidate windows only when B01 natal promise and activation
  // are independently established. Explicit observed facts are passed through separately;
  // no observed outcome is inferred from chart or candidate-window data.
  const careerOutcomeAnalysis = buildCareerOutcomeAnalysis({
    axes: careerAnalyticalAxes,
    finalSynthesis: canonicalC11Result,
    trajectory: careerTrajectory,
    events: careerEvents,
    dasha: canonicalDashaAnalysis,
    ...(careerProfessionAnalysis ? { profession: careerProfessionAnalysis } : {}),
    observedOutcomes: observedCareerOutcomes
  });

  // B06: retain generic windows only when their natal promise/risk and canonical
  // Dasha activation are linked. No event-specific taxonomy type is enabled until
  // its own evidence contract has passed validation.
  const careerEventTimeline = buildCareerEventTimeline({
    axes: careerAnalyticalAxes,
    finalSynthesis: canonicalC11Result,
    trajectory: careerTrajectory,
    events: careerEvents,
    dasha: canonicalDashaAnalysis,
    outcomeAnalysis: careerOutcomeAnalysis
  });

  /**
   * P2-08D: Presentation/Compatibility Adapter
   *
   * Map the canonical C11 result to the existing DomainInterpretation structure.
   * This adapter:
   * - Does NOT call legacy resolveCareerConclusionStrength
   * - Does NOT call legacy final synthesis to decide the conclusion again
   * - Does NOT combine canonical + legacy into a third conclusion
   * - Maps C11 fields to existing DomainConclusion fields for compatibility
   *
   * Confidence mapping: C11 (HIGH/MEDIUM/LOW) → DomainInterpretation (HIGH/MODERATE/LOW)
   */
  const mapC11ConfidenceToDomain = (c11Confidence: 'HIGH' | 'MEDIUM' | 'LOW'): 'VERY_HIGH' | 'HIGH' | 'MODERATE' | 'LOW' | 'UNDETERMINED' => {
    switch (c11Confidence) {
      case 'HIGH': return 'HIGH';
      case 'MEDIUM': return 'MODERATE';
      case 'LOW': return 'LOW';
      default: return 'UNDETERMINED';
    }
  };

  /**
   * P2-08D: Trace Adapter Helpers
   *
   * Map canonical C11 fields to legacy trace graph shape.
   * These are internal adapters for reasoning trace compatibility only.
   *
   * IMPORTANT: UNDETERMINED strength never maps to a positive status.
   * Within the SUPPORT branch, only explicitly-supported strengths produce positive statuses.
   * UNDETERMINED/MIXED strengths map to INSUFFICIENT_DATA to represent unavailable/insufficient data.
   */
  const mapC11DirectionToLegacyStatus = (
    direction: CareerFinalDirection,
    strength: CareerFinalStrength
  ): string => {
    if (direction === 'SUPPORT') {
      if (strength === 'VERY_STRONG' || strength === 'STRONG') return 'VERY_STRONG';
      if (strength === 'MODERATE') return 'STRONG';
      // WEAK/VERY_WEAK: no valid positive status weaker than MODERATE in legacy union
      // UNDETERMINED/MIXED: insufficient data, not a positive status
      return 'INSUFFICIENT_DATA';
    }
    if (direction === 'CHALLENGE') return 'CHALLENGED';
    if (direction === 'CONDITIONAL') return 'MODERATE';
    if (direction === 'MIXED') return 'MIXED';
    // NEUTRAL/UNAVAILABLE directions map to unavailable representation
    return 'INSUFFICIENT_DATA';
  };

  const mapC11DashaEffectToLegacyStatus = (dashaEffect: string): string => {
    if (dashaEffect === 'ACTIVATES') return 'SUPPORT';
    if (dashaEffect === 'PARTIALLY_ACTIVATES') return 'MIXED';
    if (dashaEffect === 'CHALLENGES') return 'CHALLENGE';
    return 'INSUFFICIENT_DATA';
  };

  const mapC11TimingStatusToLegacyStatus = (timingStatus: string): string => {
    if (timingStatus === 'ACTIVE') return 'SUPPORT';
    if (timingStatus === 'PARTIALLY_ACTIVE') return 'MIXED';
    if (timingStatus === 'CHALLENGED') return 'CHALLENGE';
    return 'INSUFFICIENT_DATA';
  };

  const mapC11DirectionToLegacyVarga = (direction: CareerFinalDirection): string => {
    if (direction === 'SUPPORT') return 'CONFIRMS';
    if (direction === 'CHALLENGE') return 'CONFLICTS';
    if (direction === 'CONDITIONAL') return 'MODIFIES';
    return 'UNAVAILABLE';
  };

  /**
   * P2-08D: Evidence Role Mapping from C11
   *
   * Map C11 evidenceTrace and conflicts to DomainConclusion evidence role fields.
   * C11 provides:
   * - evidenceIds: all evidence IDs (deduplicated)
   * - conflicts: layer conflicts with direction and evidenceIds
   *
   * DomainConclusion expects:
   * - primaryEvidenceIds: primary supporting evidence
   * - supportingEvidenceIds: secondary supporting evidence
   * - challengingEvidenceIds: challenging evidence
   *
   * Since C11 doesn't distinguish primary vs supporting evidence (it provides a flat list),
   * we map challenging evidence from conflicts and omit primary/supporting distinction
   * rather than fabricating it. The full canonical result remains available in
   * conclusionData.canonicalCareerFinalSynthesis for consumers that need role-aware evidence.
   *
   * P2-08D-03: finalStatus and finalDirection Mapping Limitation
   *
   * DomainConclusion does not have fields for finalStatus or finalDirection.
   * These C11 fields are preserved in conclusionData.canonicalCareerFinalSynthesis
   * and are not inferred from strength. Consumers requiring these fields should
   * read them directly from the canonical C11 result.
   *
   * P2-08D-03: Evidence ID and Source ID Mapping Limitation
   *
   * C11 evidenceIds are canonical identity keys from the C11 reasoning hierarchy,
   * not occurrence-level evidence IDs that map to the DomainEvidence list in evidence.
   * Similarly, C11 sourceIds are provenance occurrences that may not map cleanly to DomainEvidence.
   * To maintain traceability invariants, we omit both evidence IDs and source IDs from the
   * DomainConclusion adapter. Consumers requiring evidence-level provenance should read
   * from canonicalC11Result.evidenceIds and canonicalC11Result.sourceIds directly.
   */
  const c11AdaptedConclusion = createDomainConclusion({
    domain: 'CAREER',
    strength: mapC11StrengthToDomain(canonicalC11Result.finalStrength),
    confidence: mapC11ConfidenceToDomain(canonicalC11Result.confidence),
    statement: canonicalC11Result.statement,
    primaryEvidenceIds: [], // C11 doesn't distinguish primary vs supporting
    supportingEvidenceIds: [], // Omitted to maintain traceability invariants
    challengingEvidenceIds: [], // Omitted to maintain traceability invariants
    unresolvedQuestions: [],
    primarySourceIds: undefined, // C11 doesn't distinguish primary vs supporting sources
    supportingSourceIds: undefined, // Omitted to maintain traceability invariants
    challengingSourceIds: undefined, // C11 conflicts don't expose source-level granularity
    unresolvedSourceIds: undefined
  });

  /**
   * P2-08D: Legacy Synthesis (Compatibility Artifact Only)
   *
   * Legacy synthesis is retained solely for diagnostic/compatibility purposes.
   * It is NOT used as the authoritative conclusion in the production path.
   * The canonical C11 result (canonicalC11Result) is the single authoritative source.
   *
   * This legacy result is exposed in conclusionData.careerFinalSynthesis for backward
   * compatibility with any existing consumers that have not yet migrated to canonical C11.
   * New code should read from conclusionData.canonicalCareerFinalSynthesis instead.
   */
  const legacyCareerFinalSynthesis = synthesizeCareerFinal({
    natalPromise: mapC11StrengthToDomain(canonicalC11Result.natalStrength),
    dashaSynthesis: careerDashaSynthesis,
    timingSynthesis: careerTimingSynthesis,
    manifestationSynthesis: careerManifestationSynthesis,
    d10Synthesis: d10Evidence,
    d10Relationship,
    natalEvidenceIds: natalPromiseEvidenceIds,
    natalRuleIds: natalPromiseEvidence.map((e) => e.ruleId ?? e.id).filter(Boolean)
  });

  /**
   * CW-05 final-synthesis guardrail diagnostics (e.g. dasha activation
   * inconsistencies recomputed at the synthesis boundary). These are
   * structured diagnostic metadata only — they ride the standard
   * DomainInterpretation.diagnostics channel and are never rendered into
   * the user-facing conclusion statement.
   */
  const cw05FinalSynthesisDiagnostics: readonly DomainInterpretationDiagnostic[] =
    Object.freeze(
      (legacyCareerFinalSynthesis.diagnosticCodes ?? []).map(
        (code): DomainInterpretationDiagnostic => Object.freeze({
          code,
          severity: 'WARNING',
          message: `CW-05 career final synthesis guardrail diagnostic: ${code}.`,
          evidenceFamily: 'DASHA'
        })
      )
    );

  /**
   * P2-08D: Trace Adapter for Canonical C11 → Reasoning Trace Graph
   *
   * The reasoning trace graph builder expects a legacy CareerWealthFinalSynthesis shape.
   * This adapter maps canonical C11 fields to the legacy shape without fabricating data.
   *
   * Mapping strategy:
   * - promiseStatus: derived from C11 natalDirection/natalStrength
   * - activationStatus: derived from C11 dashaEffect
   * - timingStatus: derived from C11 timingStatus
   * - divisionalStatus: derived from C11 d10Direction
   * - manifestationStatus: derived from C11 expressionStatus
   * - finalStatus/confidence: direct from C11
   *
   * P2-08D-04: Typed Adapter Contract
   *
   * This interface defines the exact shape required by buildCareerReasoningTraceGraph
   * for the careerFinalSynthesis parameter. It structurally matches the subset of
   * CareerWealthFinalSynthesis that the trace builder actually reads.
   */
  interface C11TraceGraphShape {
    readonly promiseStatus: string;
    readonly activationStatus: string;
    readonly timingStatus: string;
    readonly divisionalStatus: string;
    readonly manifestationStatus: string;
    readonly finalStatus: string;
    readonly confidence: string;
  }

  const legacyShapeForTraceGraph: C11TraceGraphShape = Object.freeze({
    promiseStatus: mapC11DirectionToLegacyStatus(canonicalC11Result.natalDirection, canonicalC11Result.natalStrength),
    activationStatus: mapC11DashaEffectToLegacyStatus(canonicalC11Result.dashaEffect),
    timingStatus: mapC11TimingStatusToLegacyStatus(canonicalC11Result.timingStatus),
    divisionalStatus: mapC11DirectionToLegacyVarga(canonicalC11Result.d10Direction),
    manifestationStatus: mapC11DirectionToLegacyStatus(canonicalC11Result.expressionStatus, canonicalC11Result.finalStrength),
    finalStatus: canonicalC11Result.finalStatus,
    confidence: canonicalC11Result.confidence
  });

  const reasoningTraceGraph = buildCareerReasoningTraceGraph({
    evidence,
    natalStrength: mapC11StrengthToDomain(canonicalC11Result.natalStrength),
    careerDashaSynthesis,
    careerTimingSynthesis,
    d10Relationship,
    careerManifestationSynthesis,
    synthesisRuleId: 'C11',
    synthesisEvidenceReferences: canonicalC11Result.evidenceIds.map((id): ReasoningTraceEvidenceReference => ({ id, namespace: 'IDENTITY' })),
    careerFinalSynthesis: legacyShapeForTraceGraph as CareerWealthFinalSynthesis // P2-08D: Use C11-derived shape for trace graph (typed as C11TraceGraphShape, asserted to full type for function signature compatibility)
  });

  /**
   * PBA-07: Internal canonical artifacts for selected-period synthesis.
   * Expose already-computed canonical artifacts via an internal-only typed channel.
   * These are added to conclusionData for upstream handoff to the selected-period builder.
   * No recalculation - references the objects already in scope.
   *
   * Fail-closed semantics for canonical qualification:
   * - When mechanismCandidates is computed but empty (genuinely no qualifying mechanisms for this chart),
   *   pass through explicitly as empty arrays to distinguish from "legacy caller didn't provide inputs".
   * - The selected-period builder will emit qualificationBasis: 'UNAVAILABLE' instead of PROXY_DIRECTION.
   * - This preserves fail-closed semantics: canonical inputs genuinely unavailable → explicit unavailable status.
   *
   * canonicalExpression/canonicalExpressionAnalysis expose the validated canonical C8 projection.
   * They remain undefined only when the canonical producer fails; the legacy resolver result remains
   * available separately through expression and continues to drive existing C9/C10/C11 compatibility.
   */
  const internalArtifacts = Object.freeze({
    natal: canonicalNatalAnalysis,
    expression: canonicalExpressionAnalysis,
    canonicalExpression: canonicalC8Result ?? undefined,
    canonicalExpressionAnalysis: canonicalC8Result ?? undefined,
    mechanismCandidates: careerMechanismCandidates, // Pass through explicitly (may be empty array)
    canonicalDashaAnalysis,
    canonicalD10Analysis,
    canonicalCareerFinalSynthesis: canonicalC11Result,
    cw01DashaTimingHierarchy: cw01Result.timingHierarchy,
    careerDashaEvidence: canonicalDashaAnalysis.evidence,
    careerOrchestrationDiagnostics: foundationWithAdapterDiagnostics.diagnostics,
    careerOrchestrationQuarantineRecords: canonicalCareerFoundation.quarantineRecords,
    careerAvailabilityDiagnosticTrace: Object.freeze({
      c8ExpressionCoverage: Object.freeze({
        mechanismCandidateCount: careerMechanismCandidates.length,
        ...canonicalCareerFoundation.c8StageDiagnostics,
        expressionCount: mechanismExpressionResult.expressions.length,
        expressionsWithEvidenceCount: c8ExpressionsWithEvidence,
        evidenceCount: c8Evidence.length,
        evidenceWithPlanetAttributionCount: c8Evidence.filter(item => item.planets.length > 0).length
      }),
      structuralPrimarySupportPassedToC9: canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.structuralPrimarySupport,
      c9ExpressionTrace: canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.expressionTrace,
      c9PlanetContextResolution: canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.planetContextResolution,
      c9LevelResultsBeforeHierarchy: canonicalDashaAnalysis.hierarchy?.diagnosticTrace?.levels,
      natalPromiseDirectionPassedToProfessionRanking: canonicalC11Result.natalDirection
    })
  });

  return buildDomainInterpretation({
    domain: 'CAREER',
    evidence,
    natalPromise,
    dashaActivation,
    transitTrigger,
    vargaConfirmations,
    manifestations: canonicalManifestations,
    conflicts,
    diagnostics: Object.freeze([
      ...canonicalManifestationMapping.diagnostics,
      ...cw05FinalSynthesisDiagnostics
    ]),
    conclusion: c11AdaptedConclusion, // P2-08D: Use canonical C11 conclusion
    timingActivations,
    dataCompleteness,
    conclusionData: {
      ...conclusionData,
      natalStatus: mapC11StrengthToDomain(canonicalC11Result.natalStrength),
      currentActivation: mapC11TimingStatusToActivation(canonicalC11Result.timingStatus),
      currentPressure: canonicalC11Result.currentPressure,
      dominantManifestations: Object.freeze(
        canonicalC11Result.expressions
          .filter(expression => canonicalC11Result.strongestExpressions.includes(expression.mode))
          .map(expression => expression.mode)
      ),
      // C11-owned presentation headline when available; otherwise retain the
      // legacy prose headline already computed in conclusionData. The
      // diagnostic `statement` field is never a presentation source.
      ...(canonicalC11Result.presentation?.headline
        ? { headline: canonicalC11Result.presentation.headline }
        : {}),
      careerDashaSynthesis,
      careerTimingSynthesis,
      careerManifestationSynthesis,
      careerFinalSynthesis: legacyCareerFinalSynthesis, // P2-08D: Legacy compatibility artifact (not authoritative)
      canonicalCareerFinalSynthesis: canonicalC11Result, // P2-08D: Canonical C11 result (authoritative)
      careerIntegratedInterpretation,
      careerNarrativeProjection,
      careerAnalyticalAxes, // B01: sibling projection; does not alter C11
      natalFoundation: careerNatalFoundation,
      planetaryQualifications,
      reasoningTraceGraph,
      evidenceContinuityReport, // Gate D: Evidence continuity validation report
      careerTrajectory, // P2-11G: Career trajectory analysis (downstream consumer of C11)
      careerEvents, // P2-11G: Career events analysis (downstream consumer of trajectory and C9)
      careerNatalPathwayAssessment, // FIX-07: natal-only, never qualifies B02/B05
      careerOutcomeAnalysis, // B02: qualified candidates + explicitly supplied observed facts
      careerEventTimeline, // B06: natal-linked generic windows; specific event taxonomy gated
      careerProfessionAnalysis, // P2-11F Gate F: Career profession analysis (downstream consumer of C8, C10, evidence)
      professionAnalysisFailure, // P2-11F Gate F: Profession analysis failure diagnostic (non-fatal)
      internalArtifacts // PBA-07: Internal canonical artifacts for selected-period synthesis
    },
    // The trace retains CW-01's legacy layer details; the conclusion authority is canonical C11.
    reasoningTrace: cw01Result.reasoningTrace,
    reasoningVersion: 'CW-01' // Keep version as CW-01 for downstream compatibility
  }, {
    asOf: context.asOf
  });
}

function mapCanonicalD10Relationship(
  relationship: CareerD10CanonicalRelationship
): VargaRelationship {
  switch (relationship) {
    case 'REINFORCES':
      return 'CONFIRMS';
    case 'QUALIFIES':
    case 'PRESERVES':
      return 'PARTIALLY_CONFIRMS';
    case 'MODIFIES':
      return 'MODIFIES';
    case 'CONFLICTS':
      return 'CONFLICTS';
    case 'UNAVAILABLE':
      return 'UNAVAILABLE';
  }
}

export function buildCareerReasoningTraceGraph(params: {
  readonly evidence: readonly DomainEvidence[];
  readonly natalStrength?: DomainStrength;
  readonly careerDashaSynthesis?: CareerDashaSynthesis;
  readonly careerTimingSynthesis?: CareerTimingSynthesis;
  readonly d10Relationship?: VargaRelationship;
  readonly careerManifestationSynthesis?: readonly CareerManifestationSynthesis[];
  readonly synthesisRuleId?: string;
  readonly synthesisEvidenceReferences?: readonly ReasoningTraceEvidenceReference[];
  readonly careerFinalSynthesis: CareerWealthFinalSynthesis;
}): ReasoningTraceGraph {
  const traceBuilder = new ReasoningTraceBuilder('CAREER');
  const natalNodeId = traceBuilder.addConclusionNode({
    axis: 'NATAL',
    subjectKey: 'NATAL_PROMISE',
    label: `Natal Career Promise: ${params.careerFinalSynthesis.promiseStatus ?? params.natalStrength ?? 'UNKNOWN'}`
  });
  const dashaNodeId = traceBuilder.addConclusionNode({
    axis: 'DASHA',
    subjectKey: 'DASHA_ACTIVATION',
    label: `Career Dasha Activation: ${params.careerFinalSynthesis.activationStatus ?? params.careerDashaSynthesis?.combined?.combinedEffect ?? 'UNKNOWN'}`
  });
  const timingNodeId = traceBuilder.addConclusionNode({
    axis: 'TIMING',
    subjectKey: 'TIMING_TRIGGER',
    label: `Career Timing Trigger: ${params.careerFinalSynthesis.timingStatus ?? params.careerTimingSynthesis?.overallEffect ?? 'UNKNOWN'}`
  });
  const divisionalNodeId = traceBuilder.addConclusionNode({
    axis: 'DIVISIONAL',
    subjectKey: 'D10_CONFIRMATION',
    label: `D10 Relationship: ${params.careerFinalSynthesis.divisionalStatus ?? params.d10Relationship ?? 'NEUTRAL'}`
  });
  const manifestationNodeId = traceBuilder.addConclusionNode({
    type: 'MANIFESTATION',
    axis: 'MANIFESTATION',
    subjectKey: 'CAREER_MANIFESTATION',
    label: `Career Manifestations: ${params.careerFinalSynthesis.manifestationStatus ?? (params.careerManifestationSynthesis?.length ? `${params.careerManifestationSynthesis.length} synthesized` : 'None')}`
  });
  const finalNodeId = traceBuilder.addConclusionNode({
    type: 'SYNTHESIS',
    axis: 'FINAL',
    subjectKey: 'FINAL_SYNTHESIS',
    label: `Career Final Status: ${params.careerFinalSynthesis.finalStatus} (${params.careerFinalSynthesis.confidence})`
  });

  for (const e of params.evidence) {
    if (e.provenance) {
      const evNodeId = traceBuilder.addEvidenceNode({
        provenance: e.provenance,
        label: e.statement,
        subjectKey: e.provenance.ruleId,
        occurrenceId: e.id,
        identityKey: e.identityKey
      });
      const targetNodeId =
        e.provenance.axis === 'NATAL'
          ? natalNodeId
          : e.provenance.axis === 'DASHA'
            ? dashaNodeId
            : e.provenance.axis === 'TIMING'
              ? timingNodeId
              : e.provenance.axis === 'DIVISIONAL'
                ? divisionalNodeId
                : e.provenance.axis === 'MANIFESTATION'
                  ? manifestationNodeId
                  : natalNodeId;

      let edgeType: ReasoningEdgeType | undefined;
      if (e.provenance.effect === 'CHALLENGE') {
        edgeType = 'CHALLENGES';
      } else if (e.provenance.effect === 'SUPPORT') {
        if (e.provenance.axis === 'DASHA' || e.provenance.axis === 'TIMING') {
          edgeType = 'ACTIVATES';
        } else if (e.provenance.axis === 'DIVISIONAL') {
          edgeType = 'CONFIRMS';
        } else if (e.provenance.axis === 'MANIFESTATION') {
          edgeType = 'MANIFESTS';
        } else {
          edgeType = 'SUPPORTS';
        }
      } else if (e.provenance.effect === 'MIXED') {
        // MIXED evidence doesn't create a single directional edge
        // It represents conflicting influences that are tracked separately
        edgeType = undefined;
      }

      if (edgeType) {
        traceBuilder.addEdge({
          fromNodeId: evNodeId,
          toNodeId: targetNodeId,
          type: edgeType,
          explanation: `${e.provenance.ruleId} ${edgeType.toLowerCase()} ${e.provenance.axis.toLowerCase()} conclusion`
        });
      }
    }
  }

  // Natal -> Final: derived from params.careerFinalSynthesis.promiseStatus
  const natalEdgeType = mapPromiseStatusToEdgeType(params.careerFinalSynthesis.promiseStatus);
  if (natalEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: natalNodeId,
      toNodeId: finalNodeId,
      type: natalEdgeType,
      explanation: `Natal promise foundation ${natalEdgeType.toLowerCase()} final career synthesis`
    });
  }

  // Dasha -> Final: derived from params.careerFinalSynthesis.activationStatus
  const dashaEdgeType = mapActivationStatusToEdgeType(params.careerFinalSynthesis.activationStatus);
  if (dashaEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: dashaNodeId,
      toNodeId: finalNodeId,
      type: dashaEdgeType,
      explanation: `Dasha activation ${dashaEdgeType.toLowerCase()} final career synthesis`
    });
  }

  // Timing -> Final: derived from params.careerFinalSynthesis.timingStatus
  const timingEdgeType = mapTimingStatusToEdgeType(params.careerFinalSynthesis.timingStatus);
  if (timingEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: timingNodeId,
      toNodeId: finalNodeId,
      type: timingEdgeType,
      explanation: `Career timing trigger ${timingEdgeType.toLowerCase()} final career synthesis`
    });
  }

  // Divisional -> Final: derived from params.careerFinalSynthesis.divisionalStatus
  const d10EdgeType = mapDivisionalRelationshipToEdgeType(params.careerFinalSynthesis.divisionalStatus);
  if (d10EdgeType) {
    traceBuilder.addEdge({
      fromNodeId: divisionalNodeId,
      toNodeId: finalNodeId,
      type: d10EdgeType,
      explanation: `D10 varga confirmation ${d10EdgeType.toLowerCase()} final career synthesis`
    });
  }

  // Manifestation -> Final: derived from params.careerFinalSynthesis.manifestationStatus
  const manifestationEdgeType = mapManifestationStatusToEdgeType(params.careerFinalSynthesis.manifestationStatus);
  if (manifestationEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: manifestationNodeId,
      toNodeId: finalNodeId,
      type: manifestationEdgeType,
      explanation: 'Synthesized career manifestations qualify final career outcome'
    });
  }

  const graph = traceBuilder.build();
  validateReasoningTrace(graph);
  validateEvidenceNodes(graph, new Set(params.evidence.map((e) => e.id)));
  if (!params.synthesisRuleId || !params.synthesisEvidenceReferences) return graph;
  return Object.freeze({
    ...graph,
    traceCompleteness: buildReasoningTraceCompleteness({
      domain: 'CAREER',
      conclusionNodeId: finalNodeId,
      synthesisRuleId: params.synthesisRuleId,
      synthesisEvidenceReferences: params.synthesisEvidenceReferences,
      evidence: params.evidence
    })
  });
}

export function buildCareerTimingStatement(
  period: 'MD' | 'AD' | 'PD',
  effect: TimingActivationEffect
): string {
  switch (effect) {
    case 'ACTIVATES':
      return `${period} period lord actively supports and activates natal career promise.`;
    case 'PARTIALLY_ACTIVATES':
      return `${period} period lord partially activates career potential alongside concurrent adjustments.`;
    case 'CHALLENGES':
      return `${period} period lord introduces timing friction or challenges to career initiatives.`;
    case 'DOES_NOT_ACTIVATE':
      return `${period} period lord does not directly activate natal career promise.`;
    case 'INSUFFICIENT_DATA':
      return `${period} timing data is insufficient or unavailable.`;
    case 'UNKNOWN':
    default:
      return `${period} activation could not be established from linked natal career evidence.`;
  }
}

export function evaluateCareerTimingActivation(
  period: 'MD' | 'AD' | 'PD',
  timingEvidence: readonly DomainEvidence[],
  natalPromiseEvidenceIds: readonly string[],
  planet?: Planet
): CareerTimingActivation {
  const periodEvidence = timingEvidence.filter((e) => e.timing?.period === period);
  const resolvedPlanet =
    planet ||
    periodEvidence.find((e) => e.timing?.planet)?.timing?.planet ||
    undefined;

  if (periodEvidence.length === 0) {
    return Object.freeze({
      period,
      ...(resolvedPlanet ? { planet: resolvedPlanet } : {}),
      effect: 'INSUFFICIENT_DATA',
      activatedPromiseEvidenceIds: Object.freeze([]),
      evidenceIds: Object.freeze([]),
      statement: `${period} timing data is insufficient or unavailable.`
    });
  }

  const linkedEvidence = periodEvidence.filter((item) =>
    (item.relatedEvidenceIds ?? []).some((id) => natalPromiseEvidenceIds.includes(id))
  );

  if (linkedEvidence.length === 0) {
    return Object.freeze({
      period,
      ...(resolvedPlanet ? { planet: resolvedPlanet } : {}),
      effect: 'UNKNOWN',
      activatedPromiseEvidenceIds: Object.freeze([]),
      evidenceIds: Object.freeze(periodEvidence.map((item) => item.id)),
      statement: `${period} activation could not be established from linked natal career evidence.`
    });
  }

  const support = linkedEvidence.some((item) => item.polarity === 'SUPPORTING');
  const challenge = linkedEvidence.some((item) => item.polarity === 'CHALLENGING');

  let effect: TimingActivationEffect;
  if (support && challenge) {
    effect = 'PARTIALLY_ACTIVATES';
  } else if (support) {
    effect = 'ACTIVATES';
  } else if (challenge) {
    effect = 'CHALLENGES';
  } else {
    effect = 'DOES_NOT_ACTIVATE';
  }

  const activatedPromiseEvidenceIds = Array.from(
    new Set(linkedEvidence.flatMap((item) => (item.relatedEvidenceIds ?? []).filter((id) => natalPromiseEvidenceIds.includes(id))))
  );

  return Object.freeze({
    period,
    ...(resolvedPlanet ? { planet: resolvedPlanet } : {}),
    effect,
    activatedPromiseEvidenceIds: Object.freeze(activatedPromiseEvidenceIds),
    evidenceIds: Object.freeze(periodEvidence.map((item) => item.id)),
    statement: buildCareerTimingStatement(period, effect)
  });
}

export function evaluateDashaEffect(
  dashaEvidence: readonly DomainEvidence[],
  activatedPromiseEvidenceIds?: readonly string[]
): TimingActivationEffect {
  if (dashaEvidence.length === 0) {
    return 'INSUFFICIENT_DATA';
  }
  const linkedPromiseIds = activatedPromiseEvidenceIds
    ? new Set(activatedPromiseEvidenceIds)
    : new Set(dashaEvidence.flatMap((e) => e.relatedEvidenceIds ?? []));

  if (linkedPromiseIds.size === 0) {
    return 'UNKNOWN';
  }

  const hasSupport = dashaEvidence.some((e) => e.polarity === 'SUPPORTING');
  const hasChallenge = dashaEvidence.some((e) => e.polarity === 'CHALLENGING');

  if (hasSupport && !hasChallenge) {
    return 'ACTIVATES';
  }
  if (hasSupport && hasChallenge) {
    return 'PARTIALLY_ACTIVATES';
  }
  if (hasChallenge && !hasSupport) {
    return 'CHALLENGES';
  }
  return 'ACTIVATES';
}

export function evaluateTransitEffect(
  transitEvidence: readonly DomainEvidence[],
  triggeredPromiseEvidenceIds?: readonly string[]
): TransitTriggerEffect {
  if (transitEvidence.length === 0) {
    return 'NO_MATERIAL_TRIGGER';
  }
  const linkedPromiseIds = triggeredPromiseEvidenceIds
    ? new Set(triggeredPromiseEvidenceIds)
    : new Set(transitEvidence.flatMap((e) => e.relatedEvidenceIds ?? []));

  if (linkedPromiseIds.size === 0) {
    return 'UNKNOWN';
  }

  const hasSupport = transitEvidence.some((e) => e.polarity === 'SUPPORTING');
  const hasChallenge = transitEvidence.some((e) => e.polarity === 'CHALLENGING');

  if (hasSupport && !hasChallenge) {
    return 'TRIGGER';
  }
  if (hasSupport && hasChallenge) {
    return 'MODIFIER';
  }
  if (hasChallenge && !hasSupport) {
    return 'CHALLENGE';
  }
  return 'TRIGGER';
}

function mapC11StrengthToDomain(c11Strength: CareerFinalStrength): DomainStrength {
  switch (c11Strength) {
    case 'VERY_STRONG': return 'VERY_STRONG';
    case 'STRONG': return 'STRONG';
    case 'MODERATE': return 'MODERATE';
    case 'MIXED': return 'MIXED';
    case 'WEAK': return 'WEAK';
    case 'VERY_WEAK': return 'VERY_WEAK';
    case 'UNDETERMINED': return 'UNDETERMINED';
  }
}

function mapC11TimingStatusToActivation(
  status: CareerFinalSynthesisResult['timingStatus']
): 'ACTIVE' | 'PARTIALLY_ACTIVE' | 'INACTIVE' | 'LOW' | 'UNKNOWN' {
  switch (status) {
    case 'ACTIVE': return 'ACTIVE';
    case 'PARTIALLY_ACTIVE': return 'PARTIALLY_ACTIVE';
    case 'CHALLENGED': return 'LOW';
    case 'NOT_ACTIVE': return 'INACTIVE';
    case 'UNKNOWN': return 'UNKNOWN';
  }
}

export function mapC11Manifestations(
  c11: CareerFinalSynthesisResult,
  compatibilityModes: readonly DomainManifestation[],
  domainEvidence: readonly DomainEvidence[]
): {
  readonly manifestations: readonly DomainManifestation[];
  readonly diagnostics: readonly DomainInterpretationDiagnostic[];
} {
  const expressionsByMode = new Map<string, CareerFinalSynthesisResult['expressions'][number][]>();
  for (const expression of c11.expressions) {
    const expressions = expressionsByMode.get(expression.mode) ?? [];
    expressions.push(expression);
    expressionsByMode.set(expression.mode, expressions);
  }
  const duplicateGroups = Array.from(expressionsByMode.entries())
    .filter(([, expressions]) => expressions.length > 1);
  const diagnostics: DomainInterpretationDiagnostic[] = [];
  if (duplicateGroups.length > 0) {
    const hasContradictoryPair = duplicateGroups.some(([, expressions]) => {
      const directions = new Set(expressions.map(expression => expression.direction));
      return directions.has('SUPPORT') && directions.has('CHALLENGE');
    });
    diagnostics.push({
      code: 'C11_DUPLICATE_EXPRESSION_MODE',
      severity: hasContradictoryPair ? 'ERROR' : 'WARNING',
      message: 'C11 supplied duplicate manifestation modes; expressions were aggregated using the fail-closed direction contract.',
      relatedIds: duplicateGroups.map(([mode]) => mode)
    });
  }

  const aggregatedExpressions = new Map(
    Array.from(expressionsByMode.entries()).map(([mode, expressions]) => {
      const directions = new Set(expressions.map(expression => expression.direction));
      const hasUnavailableDirection = directions.has('UNAVAILABLE') || directions.has('NEUTRAL');
      const hasSupport = directions.has('SUPPORT');
      const hasChallenge = directions.has('CHALLENGE');
      const direction: CareerFinalSynthesisResult['expressions'][number]['direction'] =
        hasUnavailableDirection
          ? 'UNAVAILABLE'
          : hasSupport && hasChallenge
            ? 'MIXED'
            : directions.size === 1
              ? expressions[0]!.direction
              : 'UNAVAILABLE';
      const evidenceIds = Array.from(new Set(expressions.flatMap(expression => expression.evidenceIds)));
      return [mode, Object.freeze({ ...expressions[0]!, direction, evidenceIds })] as const;
    })
  );

  const confidence: DomainManifestation['confidence'] =
    c11.confidence === 'HIGH' ? 'HIGH'
      : c11.confidence === 'MEDIUM' ? 'MODERATE' : 'LOW';

  const manifestations = compatibilityModes.map(compatibilityMode => {
    const expression = aggregatedExpressions.get(compatibilityMode.mode);
    const status: NonNullable<DomainManifestation['status']> = expression
      ? expression.direction === 'SUPPORT' ? 'SUPPORTED'
        : expression.direction === 'CONDITIONAL' ? 'PARTIALLY_SUPPORTED'
          : expression.direction === 'CHALLENGE' ? 'CHALLENGED'
            : expression.direction === 'MIXED' ? 'MIXED' : 'INSUFFICIENT_DATA'
      : 'INSUFFICIENT_DATA';

    const mappedEvidence = mapC11EvidenceIdentityKeysToOccurrenceIds(
      expression?.evidenceIds ?? [],
      domainEvidence
    );
    diagnostics.push(...mappedEvidence.diagnostics);
    return createDomainManifestation({
      mode: compatibilityMode.mode,
      confidence,
      status,
      statement: c11.statement,
      evidenceIds: Object.freeze(mappedEvidence.occurrenceIds)
    });
  });
  return Object.freeze({
    manifestations: Object.freeze(manifestations),
    diagnostics: Object.freeze(diagnostics)
  });
}

/** Retains every occurrence whose semantic identity is referenced by C11. */
export function mapC11EvidenceIdentityKeysToOccurrenceIds(
  identityKeys: readonly string[],
  domainEvidence: readonly DomainEvidence[]
): {
  readonly occurrenceIds: readonly string[];
  readonly unresolvedIdentityKeys: readonly string[];
  readonly diagnostics: readonly DomainInterpretationDiagnostic[];
} {
  const resolvedByKey = new Map<string, string[]>();
  for (const identityKey of identityKeys) {
    const matches = domainEvidence
      .filter(item => item.identityKey === identityKey)
      .map(item => item.id);
    if (matches.length > 0) resolvedByKey.set(identityKey, matches);
  }
  const unresolvedIdentityKeys = Array.from(new Set(identityKeys.filter(key => !resolvedByKey.has(key))));
  return Object.freeze({
    occurrenceIds: Object.freeze(Array.from(new Set(identityKeys.flatMap(key => resolvedByKey.get(key) ?? [])))),
    unresolvedIdentityKeys: Object.freeze(unresolvedIdentityKeys),
    diagnostics: Object.freeze(unresolvedIdentityKeys.length > 0 ? [{
      code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
      severity: 'WARNING' as const,
      message: 'C11 manifestation evidence identity keys could not be resolved to domain evidence occurrences.',
      relatedIds: unresolvedIdentityKeys
    }] : [])
  });
}

// Re-exports from modular files for full backward compatibility
export {
  buildCareerEvidence,
  classifyCareerEvidence,
  mapCareerRole,
  mapCareerPhase,
  mapCareerSource,
  mapCareerPolarity,
  mapCareerStrength,
  mapCareerPriority
} from './careerEvidenceMapper';

export {
  linkCareerEvidence,
  resolveRelatedCareerPromiseEvidenceIds
} from './careerEvidenceLinker';

export {
  deriveCareerManifestations,
  buildCareerManifestations,
  calculateManifestationConfidence
} from './careerManifestations';

export {
  buildCareerConclusion,
  buildCareerConclusionData,
  resolveCareerConclusionStrength,
  resolveCurrentActivation,
  resolveCurrentPressure,
  buildCareerHeadline,
  calculateDomainStrength,
  calculateVargaStrength,
  buildCareerNatalStatement,
  buildCareerDashaStatement,
  buildCareerTransitStatement,
  buildD10Statement
} from './careerConclusion';

export { calculateCareerDataCompleteness } from './careerDataCompleteness';
export * from './careerTypes';

/**
 * Comparison-only legacy path helper for debugging/test infrastructure.
 * This function does NOT alter the returned DomainInterpretation and is gated
 * behind an explicit flag (default off). It compares legacy structural interpretation
 * with the canonical C4 structural reasoning for A/B testing purposes.
 * 
 * @param horoscope - The horoscope to analyze
 * @param options - Domain reasoning options
 * @param enableComparison - Flag to enable comparison (default false)
 * @returns Comparison result object (side-effect-free, does not affect interpretation)
 */
