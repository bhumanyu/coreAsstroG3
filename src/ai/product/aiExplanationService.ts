import { isAi03Task } from '../types/ai03Task';
import type { ExplanationContext } from '../types/explanationContextTypes';
import { validateAi02Claims, rejectAi02Submission, relationshipTargetId } from '../validation/validateAi02Claims';
import { buildDomainEvidenceOwners, classifyEvidenceOwnership } from '../context/evidenceOwnership';
export { classifyEvidenceOwnership } from '../context/evidenceOwnership';
import { buildSelectedExplanationContext, type BuildSelectedExplanationContextOptions } from '../selection/buildSelectedExplanationContext';
import type { Horoscope } from '../../types';
import { systemClock } from '../../core/analysis/Clock';
import { buildProductAiContext } from '../context/aiContextFactory';
import { buildSelectedPeriodEvidenceIndex } from '../context/selectedPeriodEvidenceHelper';
import { createAiRequest } from '../api/createAiRequest';
import { createDefaultAiRouter } from '../routing/createDefaultAiRouter';
import {
  DEFAULT_AI_ASSISTANT_DEPLOYMENT_CAPABILITIES,
  resolveExecutionPolicy,
  type AiAssistantAnalysisProvenance,
  type AiAssistantDeploymentCapabilities,
  type AiAssistantRequestedMode
} from '../policy/aiAssistantTaskPolicy';
import type { AiRouter } from '../routing/AiRouter';
import type { AiTask } from '../types/aiRequestTypes';
import type { AiRoutingResult } from '../routing/aiRoutingTypes';
import type { AiEvidence, AiContext } from '../types/aiContextTypes';
import type { DomainInterpretation, DomainEvidence } from '../../domain/interpretation';
import type { LifeAnalysis } from '../../domain/synthesis';
import type { AnalysisTemporalState } from '../../core/analysis/AnalysisTemporalState';
import type { CareerConclusionData } from '../../domain/career/careerTypes';
import type { WealthConclusionData } from '../../domain/wealth/wealthTypes';
import type {
  SelectedPeriodSynthesisValue
} from '../../domain/synthesis/selectedPeriodSynthesis';
import {
  AI_MALFORMED_STRUCTURED_OUTPUT_WARNING,
  AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX,
  AI_UNRESOLVED_EVIDENCE_WARNING,
  AI_UNRESOLVED_REASON_EVIDENCE_WARNING,
  AI_UNGROUNDED_TEXT_WARNING,
  isAiExplanationStructuredOutput,
  type AiExplanationResult,
  type AiExplanationViewModel,
  type AiExplanationEvidence,
  type AiExplanationEvidenceNamespace,
  type AiExplanationStructuredOutput,
  type EvidenceResolutionDiagnostic,
  type EvidenceResolutionFailure,
  type AiExplanationEvidenceOwner
} from './aiExplanationTypes';

/**
 * AI Evidence Semantics Contract (PR-F)
 *
 * This service enforces deterministic evidence semantics between the synthesis engine and AI:
 *
 * 1. Evidence-ID Parity:
 *    - All evidence IDs in AI response must exist in the synthesis → AI context projection
 *    - Unresolved IDs are marked in unresolvedQuestions, never invented
 *    - The resolveEvidence function validates IDs against the context index
 *
 * 2. Classification Determinism:
 *    - Supporting/challenging labels in AI explanation must respect engine classification
 *    - The AI restates SynthesisEvidenceReference.classification/polarity from the engine
 *    - The AI does NOT reinterpret evidence as supporting/challenging independently
 *    - AI may describe evidence qualitatively but must preserve the engine's classification
 *
 * 3. Zero-Classified Evidence:
 *    - If no evidence is classified (all UNRESOLVED), AI must not describe as "balanced"
 *    - AI should report "insufficient evidence" or "no resolved evidence" honestly
 *
 * 4. AI Failure Isolation:
 *    - AI explanation failure leaves deterministic synthesis unchanged
 *    - The service returns ERROR result without mutating input data
 *    - Traceability IDs are extracted before AI call to preserve provenance
 *
 * 5. DTO ↔ AI Context Parity:
 *    - Canonical identity/temporal fields are preserved verbatim through projection
 *    - selectedPeriodId, mahadashaId, antardashaId, interval, analysisAsOf, temporalRelation
 *    - No ID regeneration or field transformation
 */

export const AI_EXPLANATION_PROMPT_VERSION = 'A06-GROUNDING-1';
const DEFAULT_AI_PROVIDER_TIMEOUT_MS = 15_000;

export interface RunProductAiExplanationOptions {
  readonly analysisProvenance?: AiAssistantAnalysisProvenance;
  readonly deploymentCapabilities?: AiAssistantDeploymentCapabilities;
  readonly requestedMode?: AiAssistantRequestedMode;
  readonly horoscope: Horoscope;
  readonly task: AiTask;
  /**
   * Optional free-text question asked by the user (Ask Your Chart). It is
   * projected into the AI context verbatim so providers can condition their
   * prompt on the actual question; deterministic evidence stays authoritative.
   */
  readonly question?: string;
  readonly domainInterpretations: readonly DomainInterpretation[];
  readonly lifeAnalysis: LifeAnalysis;
  readonly temporalState: AnalysisTemporalState;
  readonly router?: AiRouter;
  /** REMOTE_PRIMARY resolves locally; REMOTE_ONLY is reserved for AI-03 server execution. */
  readonly routingMode?: 'LOCAL_ONLY' | 'REMOTE_PRIMARY' | 'REMOTE_ONLY';
  readonly preferredProviderId?: string;
  /** Maximum time allowed for the provider/router execution. */
  readonly providerTimeoutMs?: number;
  readonly signal?: AbortSignal;
  /**
   * Optional selected-period synthesis for SELECTED_PERIOD_ANALYSIS task.
   * When provided, this is projected into AI context as an additive field.
   */
  readonly selectedPeriod?: SelectedPeriodSynthesisValue<CareerConclusionData, WealthConclusionData>;
  /**
   * Optional selected-period evidence collections for SELECTED_PERIOD_ANALYSIS task.
   * When provided with selectedPeriod, these are projected into selectedPeriod.availableEvidence
   * for evidence resolution in SELECTED_PERIOD_ANALYSIS tasks.
   */
  readonly selectedPeriodEvidence?: {
    readonly careerEvidence?: readonly DomainEvidence[];
    readonly careerDashaEvidence?: readonly DomainEvidence[];
    readonly wealthEvidence?: readonly DomainEvidence[];
  };
}

export type RunAiExplanationOptions = RunProductAiExplanationOptions;

export function runAiExplanation(
  options: RunProductAiExplanationOptions
): Promise<AiExplanationResult> {
  return runAiExplanationInternal(options, false);
}

/** @internal Call only from executeAi03Explanation after server authorization and quota checks. */
export function runAi03ExplanationFromServer(
  options: RunProductAiExplanationOptions
): Promise<AiExplanationResult> {
  return runAiExplanationInternal(options, true);
}

async function runAiExplanationInternal(
  options: RunProductAiExplanationOptions,
  ai03ServerExecution: boolean
): Promise<AiExplanationResult> {
  const requestId = createRequestId();

  // Build context and extract traceability IDs once before try/catch
  // These are computed once and reused in both success and error paths
  let context: AiContext;
  let traceabilityIds: readonly string[];
  try {
    options.signal?.throwIfAborted();
    context = buildProductAiContext(options.horoscope, {
      domainInterpretations: options.domainInterpretations,
      lifeAnalysis: options.lifeAnalysis,
      temporalState: options.temporalState,
      selectedPeriod: options.selectedPeriod,
      selectedPeriodEvidence: options.selectedPeriodEvidence,
      userQuestion: options.question
    });
    traceabilityIds = extractTraceabilityIds(context);
  } catch (contextError) {
    // If context construction itself throws, fall back to empty traceability IDs
    traceabilityIds = [];
    // Since context construction failed, we need to return error immediately
    return Object.freeze({
      kind: 'ERROR',
      requestId,
      task: options.task,
      status: 'ERROR',
      message: getSafeAiExplanationErrorMessage(contextError),
      providerExecutionOutcome: 'NOT_STARTED',
      evidenceResolutionOutcome: 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      warnings: Object.freeze([])
    });
  }

  try {
    const executionPolicy = resolveExecutionPolicy(
      options.task,
      options.requestedMode ?? 'AUTO',
      options.deploymentCapabilities ?? DEFAULT_AI_ASSISTANT_DEPLOYMENT_CAPABILITIES,
      options.analysisProvenance
    );
    const enforce = executionPolicy.claimValidationMode === 'ENFORCE';
    if (!executionPolicy.enforcementAvailable) {
      return Object.freeze({
        kind: 'ERROR',
        requestId,
        task: options.task,
        status: 'ERROR',
        message: 'AI-02 enforcement is required but unavailable in this deployment.',
        providerExecutionOutcome: 'NOT_STARTED',
        evidenceResolutionOutcome: 'NOT_AVAILABLE',
        unresolvedEvidenceCount: 0,
        warnings: Object.freeze([])
      });
    }
    if (enforce && !executionPolicy.provenanceAvailable) {
      return Object.freeze({ kind: 'ERROR', requestId, task: options.task, status: 'ERROR', message: 'AI-02 requires recorded rule and interpretation policy versions.', providerExecutionOutcome: 'NOT_STARTED', evidenceResolutionOutcome: 'NOT_AVAILABLE', unresolvedEvidenceCount: 0, warnings: Object.freeze([]), claimValidation: Object.freeze({ mode: 'ENFORCE' as const, outcome: 'REJECT' as const, acceptedCount: 0, rejectedCount: 0, diagnostics: rejectAi02Submission('VERSION_PROVENANCE_REQUIRED').diagnostics }) });
    }
    const explanationOptions: BuildSelectedExplanationContextOptions | undefined =
      executionPolicy.explanationContextOptions;
    const selectedGraph = explanationOptions
      ? buildSelectedExplanationContext(context, options.task, explanationOptions)
      : undefined;
    const selectionObservability = selectedGraph ? Object.freeze({
      outcome: selectedGraph.selection.outcome,
      selectionDiagnosticCodes: Object.freeze(selectedGraph.selection.diagnostics.map(d => d.code)),
      adapterDiagnosticCodes: Object.freeze(selectedGraph.adapterDiagnostics.map(d => d.code)),
      omissionReasons: Object.freeze(selectedGraph.selection.omissions.map(o => o.reason)),
    }) : undefined;
    if (selectedGraph?.outcome === 'INSUFFICIENT') {
      return Object.freeze({
        kind: 'ERROR', requestId, task: options.task, status: 'ERROR',
        message: 'Insufficient mandatory evidence for a grounded explanation.',
        selectionObservability,
        providerExecutionOutcome: 'NOT_STARTED',
        evidenceResolutionOutcome: 'NOT_AVAILABLE',
        unresolvedEvidenceCount: 0,
        warnings: Object.freeze([])
      });
    }
    const explanationContext = selectedGraph?.outcome === 'READY'
      ? selectedGraph.explanationContext : undefined;
    const request = createAiRequest(
      options.task,
      context,
      'STRUCTURED',
      requestId,
      traceabilityIds,
      AI_EXPLANATION_PROMPT_VERSION,
      explanationContext,
      enforce ? 'AI-02-v1' : undefined
    );

    const routingMode = options.routingMode ?? 'LOCAL_ONLY';
    const remoteOnly = routingMode === 'REMOTE_ONLY';
    if (remoteOnly && (
      !ai03ServerExecution ||
      !enforce ||
      !isAi03Task(options.task) ||
      !options.router ||
      !options.preferredProviderId?.trim()
    )) throw new Error('AI-03 remote execution not allowed');
    if (ai03ServerExecution && !remoteOnly) throw new Error('AI-03 remote execution requires REMOTE_ONLY.');
    const router = options.router ?? createDefaultAiRouter();
    const explicitRemoteId = remoteOnly ? options.preferredProviderId : undefined;
    if (remoteOnly && (!explicitRemoteId || !router.getEligibleRemoteProviderIds?.(request).includes(explicitRemoteId))) {
      return Object.freeze({ kind: 'ERROR', requestId, task: options.task, status: 'ERROR', message: 'AI-03 provider unavailable', providerExecutionOutcome: 'NOT_STARTED', evidenceResolutionOutcome: 'NOT_AVAILABLE', unresolvedEvidenceCount: 0, warnings: Object.freeze([]) });
    }
    const routingOptions = remoteOnly
      ? { mode: 'REMOTE_ONLY' as const, preferredProviderId: explicitRemoteId, fallbackPolicy: 'NO_FALLBACK' as const }
      : {
          mode: 'LOCAL_ONLY' as const,
          fallbackPolicy: 'NO_FALLBACK' as const
        };
    const routingResult = await withTimeout(
      (signal) => router.route(request, routingOptions, signal),
      options.providerTimeoutMs ?? DEFAULT_AI_PROVIDER_TIMEOUT_MS,
      options.signal
    );

    if (remoteOnly && (routingResult.providerKind !== 'REMOTE_LLM' || routingResult.providerId !== explicitRemoteId || routingResult.fallbackUsed)) throw new Error('AI-03 routing boundary violated');
    if (enforce && routingResult.providerKind === 'REMOTE_LLM' && !isAi03Task(options.task)) {
      throw new Error('AI-03 task not allowed');
    }
    if (enforce && explanationContext) return Object.freeze({
      ...mapAi02Result(routingResult, context, explanationContext, options.task), selectionObservability,
    });
    return Object.freeze({ ...mapRoutingResultToViewModel(
      routingResult,
      context,
      options.task,
      AI_EXPLANATION_PROMPT_VERSION,
      taskAllowsCareerCanonicalIdentity(options.task)
        ? new Set(context.career?.canonicalC11?.canonicalEvidenceIds ?? [])
        : new Set<string>()
    ), selectionObservability });
  } catch (error) {
    // Use the real requestId, not evidence-IDs-as-request-id
    // Traceability IDs are already on the request object
    return Object.freeze({
      kind: 'ERROR',
      requestId,
      task: options.task,
      status: 'ERROR',
      message: getSafeAiExplanationErrorMessage(error),
      providerExecutionOutcome: 'ERROR',
      evidenceResolutionOutcome: 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      warnings: Object.freeze([])
    });
  }
}

export function mapAi02Result(result: AiRoutingResult, context: AiContext, explanation: ExplanationContext, task: AiTask, promptVersion = AI_EXPLANATION_PROMPT_VERSION): AiExplanationResult {
  const validation = (result.providerKind !== 'LOCAL_RULES' && result.providerKind !== 'REMOTE_LLM') || result.response.format !== 'STRUCTURED'
    ? rejectAi02Submission('PROVIDER_PROTOCOL_UNSUPPORTED')
    : result.response.content?.trim() ? rejectAi02Submission('UNSUPPORTED_PROSE')
    : validateAi02Claims(result.response.structuredOutput, explanation, task);
  const claimValidation = Object.freeze({ mode: 'ENFORCE' as const, outcome: validation.outcome, acceptedCount: validation.acceptedClaims.length, rejectedCount: validation.rejectedClaims.length, diagnostics: validation.diagnostics });
  if (validation.outcome === 'REJECT') return Object.freeze({ kind: 'ERROR', requestId: result.requestId, task, status: 'ERROR', message: 'AI claim validation rejected the explanation.', providerExecutionOutcome: 'SUCCESS', evidenceResolutionOutcome: 'NOT_AVAILABLE', unresolvedEvidenceCount: 0, warnings: Object.freeze([]), ...getProviderProvenance(result, promptVersion), claimValidation });
  const supporting = new Set<string>(), challenging = new Set<string>(), ruleIds = new Set<string>();
  const statements = new Set<string>();
  const findings = new Map(explanation.findings.map(f => [f.id as string, f]));
  const period = new Map((explanation.selectedPeriodReferences ?? []).map(r => [r.evidenceId, r.effect]));
  const addFinding = (id: string, forcedEffect?: string) => {
    const f = findings.get(id);
    if (!f) return;
    if (f.kind === 'ASSESSMENT') { statements.add(f.statement); return; }
    const effect = forcedEffect ?? (task === 'SELECTED_PERIOD_ANALYSIS' ? period.get(f.evidence.id) : f.evidence.effect);
    if (effect === 'SUPPORT') supporting.add(f.evidence.id);
    if (effect === 'CHALLENGE') challenging.add(f.evidence.id);
    statements.add(f.evidence.statement);
  };
  for (const claim of validation.acceptedClaims) {
    if (claim.kind === 'FINDING') addFinding(claim.targetId);
    else if (claim.kind === 'RELATIONSHIP') {
      const edge = explanation.relationships.find(e => relationshipTargetId(e) === claim.targetId);
      if (edge) addFinding(edge.sourceFindingId, edge.type === 'SUPPORTS' ? 'SUPPORT' : 'CHALLENGE');
    } else if (claim.kind === 'RULE') {
      const rule = explanation.rules.find(r => r.ruleId === claim.targetId);
      if (rule) { ruleIds.add(rule.ruleId); rule.findingIds.forEach(id => addFinding(id)); }
    } else if (claim.kind === 'CANONICAL' && explanation.canonicalConclusion) {
      const c = explanation.canonicalConclusion;
      statements.add(c.sourceModule === 'C11' ? c.statement : c.sourceModule === 'CW-05' ? c.summary : c.overallStatement);
      const ids = new Set(c.sourceModule === 'C11' ? c.canonicalEvidenceIds : c.evidenceIds);
      for (const f of explanation.findings) if (f.kind === 'EVIDENCE' && (ids.has(f.evidence.id) || (!!f.evidence.identityKey && ids.has(f.evidence.identityKey)))) addFinding(f.id);
    }
  }
  const structured: AiExplanationStructuredOutput = {
    status: validation.outcome === 'PARTIAL' || !validation.acceptedClaims.length ? 'PARTIAL' : 'SUCCESS',
    conclusion: [...statements].filter(Boolean).join('\n') || 'Insufficient validated evidence for an explanation.',
    supportingEvidenceIds: [...supporting], challengingEvidenceIds: [...challenging], triggeredRuleIds: [...ruleIds], unresolvedQuestions: [], warnings: []
  };
  // Only engine statements and validated references cross into the legacy resolver.
  const mapped = mapRoutingResultToViewModel({ ...result, response: { requestId: result.requestId, format: 'STRUCTURED', structuredOutput: structured, warnings: [], metadata: result.response.metadata } }, context, task, promptVersion, taskAllowsCareerCanonicalIdentity(task) ? new Set(context.career?.canonicalC11?.canonicalEvidenceIds ?? []) : new Set<string>());
  return Object.freeze({ ...mapped, claimValidation });
}

function mapRoutingResultToViewModel(
  result: AiRoutingResult,
  context: AiContext,
  task: AiTask,
  promptVersion: string,
  canonicalIdentityIds: ReadonlySet<string> = new Set()
): AiExplanationResult {
  const evidence = context.evidence;
  const selectedPeriod = context.selectedPeriod;
  const domainEvidenceOwners = buildDomainEvidenceOwners(
    context.domainInterpretations,
    selectedPeriod,
    evidence
  );
  const rawStructured = result.response.structuredOutput;
  const structured = extractStructuredOutput(rawStructured);
  const structuredOutputWasProvided =
    rawStructured !== undefined && rawStructured !== null;

  // A provider that declares STRUCTURED output must satisfy the complete
  // product schema. Never downgrade malformed structured output into a
  // free-form narrative success: that would bypass evidence resolution.
  if (
    (result.response.format === 'STRUCTURED' && !structured) ||
    (structuredOutputWasProvided && !structured)
  ) {
    return Object.freeze({
      kind: 'ERROR',
      requestId: result.requestId,
      task,
      status: 'ERROR',
      message: 'AI explanation returned an invalid structured response.',
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: 'ERROR',
      unresolvedEvidenceCount: 0,
      ...getProviderProvenance(result, promptVersion),
      warnings: mergeWarnings(
        [AI_MALFORMED_STRUCTURED_OUTPUT_WARNING],
        result.response.warnings
      )
    });
  }

  if (structured) {
    const mergedWarnings = mergeWarnings(
      structured.warnings,
      result.response.warnings
    );

    if (structured.status === 'ERROR') {
      return Object.freeze({
        kind: 'ERROR',
        requestId: result.requestId,
        task,
        status: 'ERROR',
        message:
          structured.conclusion ||
          'AI explanation could not be generated.',
        providerExecutionOutcome: 'SUCCESS',
        evidenceResolutionOutcome: 'ERROR',
        unresolvedEvidenceCount: 0,
        ...getProviderProvenance(result, promptVersion),
        warnings: mergedWarnings
      });
    }

    const resolvedSupporting = resolveEvidence(
      structured.supportingEvidenceIds,
      evidence,
      selectedPeriod,
      task,
      'SUPPORTING',
      canonicalIdentityIds,
      domainEvidenceOwners
    );
    const resolvedChallenging = resolveEvidence(
      structured.challengingEvidenceIds,
      evidence,
      selectedPeriod,
      task,
      'CHALLENGING',
      canonicalIdentityIds,
      domainEvidenceOwners
    );
    const unresolvedReasonIds: string[] = [];
    const unresolvedReasonDiagnostics: EvidenceResolutionDiagnostic[] = [];
    const supportingReasons = (structured.supportingReasons ?? []).flatMap((reason) => {
      const resolved = resolveEvidence(
        reason.evidenceIds,
        evidence,
        selectedPeriod,
        task,
        'SUPPORTING',
        canonicalIdentityIds,
        domainEvidenceOwners
      );
      unresolvedReasonIds.push(...resolved.unresolvedIds);
      unresolvedReasonDiagnostics.push(...resolved.diagnostics);
      const evidenceReferences = resolved.evidence;
      const evidenceIds = evidenceReferences.map(({ referenceId }) => referenceId);
      return evidenceIds.length > 0
        ? [Object.freeze({
            text: reason.text,
            evidenceIds: Object.freeze(evidenceIds),
            evidenceReferences
          })]
        : [];
    });

    // Any unresolved, wrong-domain, or wrong-polarity reference is omitted from
    // resolved evidence and surfaced as a partial explanation. Canonical domain
    // inputs are never rewritten by the provider response.
    const unresolvedIds = Array.from(new Set([
      ...resolvedSupporting.unresolvedIds,
      ...resolvedChallenging.unresolvedIds,
      ...unresolvedReasonIds
    ]));
    const hasUnresolvedEvidence = unresolvedIds.length > 0;
    const status: 'SUCCESS' | 'PARTIAL' =
      structured.status === 'PARTIAL' || hasUnresolvedEvidence ? 'PARTIAL' : 'SUCCESS';
    const extendedUnresolvedQuestions = unresolvedIds.length > 0
      ? [
        ...structured.unresolvedQuestions,
        `${AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX} ${unresolvedIds.join(', ')}`
      ]
      : structured.unresolvedQuestions;

    return Object.freeze({
      kind: 'SUCCESS',
      requestId: result.requestId,
      task,
      status,
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: status,
      unresolvedEvidenceCount: unresolvedIds.length,
      evidenceDiagnostics: Object.freeze([
        ...resolvedSupporting.diagnostics,
        ...resolvedChallenging.diagnostics,
        ...unresolvedReasonDiagnostics
      ]),
      conclusion: structured.conclusion,
      supportingEvidence: resolvedSupporting.evidence,
      challengingEvidence: resolvedChallenging.evidence,
      unresolvedQuestions: Object.freeze(extendedUnresolvedQuestions),
      warnings: mergeWarnings(
        mergedWarnings,
        hasUnresolvedEvidence
          ? [AI_UNRESOLVED_EVIDENCE_WARNING]
          : [],
        unresolvedReasonIds.length > 0
          ? [AI_UNRESOLVED_REASON_EVIDENCE_WARNING]
          : []
      ),
      triggeredRuleIds: Object.freeze([...(structured.triggeredRuleIds ?? [])]),
      ...(structured.likelyThemes ? { likelyThemes: Object.freeze([...structured.likelyThemes]) } : {}),
      ...(structured.supportingReasons ? { supportingReasons: Object.freeze(supportingReasons) } : {}),
      ...(structured.risks ? { risks: Object.freeze([...structured.risks]) } : {}),
      ...(structured.uncertainties ? { uncertainties: Object.freeze([...structured.uncertainties]) } : {}),
      ...(structured.practicalFocus ? { practicalFocus: Object.freeze([...structured.practicalFocus]) } : {}),
      providerId: result.providerId,
      providerName: result.providerName,
      providerKind: result.providerKind,
      ...(result.providerVersion ? { providerVersion: result.providerVersion } : {}),
      ...(typeof result.response.metadata?.model === 'string' ? { model: result.response.metadata.model } : {}),
      promptVersion,
      routingMode: result.routingMode,
      fallbackUsed: result.fallbackUsed,
      selectionReason: result.selectionReason,
      generatedAt: systemClock.now()
    });
  }

  const fallbackWarnings = structuredOutputWasProvided
    ? [
      'Structured AI explanation was unavailable; displaying the available textual explanation.'
    ]
    : [];

  const content = result.response.content?.trim() ?? '';

  if (!content) {
    return Object.freeze({
      kind: 'ERROR',
      requestId: result.requestId,
      task,
      status: 'ERROR',
      message: structuredOutputWasProvided
        ? 'AI explanation returned an invalid structured response.'
        : 'AI explanation returned no usable content.',
      providerExecutionOutcome: 'SUCCESS',
      evidenceResolutionOutcome: structuredOutputWasProvided ? 'ERROR' : 'NOT_AVAILABLE',
      unresolvedEvidenceCount: 0,
      ...getProviderProvenance(result, promptVersion),
      warnings: mergeWarnings(
        fallbackWarnings,
        result.response.warnings
      )
    });
  }

  return Object.freeze({
    kind: 'SUCCESS',
    requestId: result.requestId,
    task,
    status: 'PARTIAL',
    providerExecutionOutcome: 'SUCCESS',
    evidenceResolutionOutcome: 'PARTIAL',
    unresolvedEvidenceCount: 0,
    conclusion: content,
    supportingEvidence: Object.freeze([]),
    challengingEvidence: Object.freeze([]),
    unresolvedQuestions: Object.freeze([]),
    warnings: mergeWarnings(
      fallbackWarnings,
      [AI_UNGROUNDED_TEXT_WARNING],
      result.response.warnings
    ),
    triggeredRuleIds: Object.freeze([]),
    providerId: result.providerId,
    providerName: result.providerName,
    providerKind: result.providerKind,
    ...(result.providerVersion ? { providerVersion: result.providerVersion } : {}),
    ...(typeof result.response.metadata?.model === 'string' ? { model: result.response.metadata.model } : {}),
    promptVersion,
    routingMode: result.routingMode,
    fallbackUsed: result.fallbackUsed,
    selectionReason: result.selectionReason,
    generatedAt: systemClock.now()
  });
}

function getProviderProvenance(
  result: AiRoutingResult,
  promptVersion: string
): Pick<
  AiExplanationViewModel,
  | 'providerId'
  | 'providerName'
  | 'providerKind'
  | 'providerVersion'
  | 'model'
  | 'promptVersion'
  | 'routingMode'
  | 'fallbackUsed'
  | 'selectionReason'
> {
  return {
    providerId: result.providerId,
    providerName: result.providerName,
    providerKind: result.providerKind,
    ...(result.providerVersion ? { providerVersion: result.providerVersion } : {}),
    ...(typeof result.response.metadata?.model === 'string'
      ? { model: result.response.metadata.model }
      : {}),
    promptVersion,
    routingMode: result.routingMode,
    fallbackUsed: result.fallbackUsed,
    selectionReason: result.selectionReason
  };
}

function matchesEvidenceRole(
  evidence: AiEvidence,
  role: 'SUPPORTING' | 'CHALLENGING'
): boolean {
  return role === 'SUPPORTING'
    ? evidence.effect === 'SUPPORT'
    : evidence.effect === 'CHALLENGE';
}

async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
  parentSignal?: AbortSignal
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error('AI provider timeout must be a positive finite number.');
  }
  const controller = new AbortController();
  parentSignal?.throwIfAborted();
  let detach: (() => void) | undefined;
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => {
        const timeoutError = new Error('AI provider timed out.');
        reject(timeoutError);
        controller.abort(timeoutError);
      }, timeoutMs);
    });
    const cancelled = new Promise<never>((_, reject) => {
      const abort = () => { controller.abort(); reject(new Error('AI provider cancelled.')); };
      parentSignal?.addEventListener('abort', abort, { once: true });
      detach = () => parentSignal?.removeEventListener('abort', abort);
      if (parentSignal?.aborted) abort();
    });
    return await Promise.race([operation(controller.signal), timeout, cancelled]);
  } finally {
    detach?.();
    if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
  }
}

function mergeWarnings(
  ...warningGroups: (readonly string[] | undefined)[]
): readonly string[] {
  return Object.freeze([
    ...new Set([
      ...warningGroups.flatMap((warnings) => warnings ?? [])
    ])
  ]);
}

function getSafeAiExplanationErrorMessage(error: unknown): string {
  if (
    error instanceof Error &&
    error.name === 'ValidationError'
  ) {
    return 'The AI explanation request was invalid.';
  }

  return 'AI explanation could not be generated.';
}

function extractStructuredOutput(
  value: unknown
): AiExplanationStructuredOutput | undefined {
  if (isAiExplanationStructuredOutput(value)) {
    return value;
  }
  return undefined;
}

function taskAllowsCareerCanonicalIdentity(task: AiTask): boolean {
  return task === 'CAREER_ANALYSIS'
    || task === 'LIFE_ANALYSIS_EXPLANATION'
    || task === 'CHART_SYNTHESIS'
    || task === 'GENERAL_QUERY';
}

function resolveDomainEvidenceOwnership(
  id: string,
  item: AiEvidence,
  domainEvidenceOwners: ReadonlyMap<string, ReadonlySet<string>>,
  task: AiTask
): { readonly allowedOwners?: readonly AiExplanationEvidenceOwner[]; readonly failureReason?: EvidenceResolutionFailure } {
  const owners = new Set<string>();
  for (const key of [id, item.id, item.identityKey]) {
    if (!key) continue;
    for (const owner of domainEvidenceOwners.get(key) ?? []) owners.add(owner);
  }
  return classifyEvidenceOwnership(owners, task);
}

/**
 * Selected-period claims require one canonical period reference with an
 * explicit matching classification/polarity; lifetime AiEvidence.effect is
 * not a fallback for an unclassified period reference.
 */
function selectedPeriodEvidenceMatchesRole(
  item: AiEvidence,
  id: string,
  role: 'SUPPORTING' | 'CHALLENGING',
  selectedPeriod: AiContext['selectedPeriod'],
  task: AiTask
): boolean {
  const expectedEffect = role === 'SUPPORTING' ? 'SUPPORT' : 'CHALLENGE';
  const expectedClassification = role === 'SUPPORTING' ? 'SUPPORTING' : 'CHALLENGING';

  if (task === 'SELECTED_PERIOD_ANALYSIS') {
    if (!selectedPeriod) return false;
    const references = selectedPeriod.evidence.filter((reference) =>
      reference.evidenceId === id || reference.identityKey === id
    );
    if (references.length !== 1) return false;
    const reference = references[0];
    const classification = reference.classification
      ?? (reference.polarity === 'SUPPORTING'
        ? 'SUPPORTING'
        : reference.polarity === 'CHALLENGING'
          ? 'CHALLENGING'
          : undefined);
    return classification === expectedClassification;
  }

  return item.effect === expectedEffect;
}

function isSelectedPeriodNamespaceId(
  id: string,
  selectedPeriod: AiContext['selectedPeriod']
): boolean {
  if (!selectedPeriod) return false;
  return selectedPeriod.selectedPeriodId === id
    || selectedPeriod.evidence.some((reference) =>
      reference.evidenceId === id || reference.identityKey === id
    )
    || selectedPeriod.availableEvidence.some((item) =>
      item.id === id || item.identityKey === id
    );
}

function resolveEvidence(
  ids: readonly string[],
  evidence: readonly AiEvidence[],
  selectedPeriod: AiContext['selectedPeriod'],
  task: AiTask,
  role: 'SUPPORTING' | 'CHALLENGING',
  canonicalIdentityIds: ReadonlySet<string>,
  domainEvidenceOwners: ReadonlyMap<string, ReadonlySet<string>>
): { evidence: readonly AiExplanationEvidence[]; unresolvedIds: readonly string[]; diagnostics: readonly EvidenceResolutionDiagnostic[] } {
  const evidenceById = new Map<string, AiEvidence[]>();
  for (const item of evidence) {
    const matches = evidenceById.get(item.id) ?? [];
    matches.push(item);
    evidenceById.set(item.id, matches);
  }
  const evidenceByIdentityKey = new Map<string, AiEvidence[]>();
  const identitySources = task === 'SELECTED_PERIOD_ANALYSIS'
    ? [...evidence, ...(selectedPeriod?.availableEvidence ?? [])]
    : evidence;
  for (const item of identitySources) {
    const identityKey = item.identityKey?.trim();
    if (!identityKey) continue;
    const matches = evidenceByIdentityKey.get(identityKey) ?? [];
    if (!matches.some((match) => match.id === item.id)) matches.push(item);
    evidenceByIdentityKey.set(identityKey, matches);
  }

  // Build selected-period evidence index for SELECTED_PERIOD_ANALYSIS task
  // This index maps evidence IDs to actual AiEvidence objects from both
  // selectedPeriod collections and context.evidence
  const selectedPeriodEvidenceResult = task === 'SELECTED_PERIOD_ANALYSIS'
    ? buildSelectedPeriodEvidenceIndex(evidence, selectedPeriod)
    : null;

  const resolved: AiExplanationEvidence[] = [];
  const unresolvedIds: string[] = [];
  const diagnostics: EvidenceResolutionDiagnostic[] = [];

  /*
   * Namespace precedence is deliberately narrow:
   * - A canonical C11 ID takes precedence over a colliding occurrence ID for
   *   non-selected-period tasks, but must resolve uniquely as an identity key.
   * - Selected-period citations require exactly one canonical selected-period
   *   reference. Identical selected/context records use the selected index;
   *   conflicting records, selected-period IDs, and other namespace collisions
   *   are unresolved.
   * - Every other occurrence/identity/selected-period collision is rejected.
   */
  for (const id of new Set(ids)) {
    let item: AiEvidence | undefined;
    let namespace: AiExplanationEvidenceNamespace | undefined;
    const candidateIds = () => [
      ...(evidenceById.get(id) ?? []).map((match) => match.id),
      ...(evidenceByIdentityKey.get(id) ?? []).map((match) => match.id)
    ];
    const reject = (
      failureReason: EvidenceResolutionFailure,
      resolutionStage: EvidenceResolutionDiagnostic['resolutionStage'],
      attemptedNamespace: EvidenceResolutionDiagnostic['attemptedNamespace'] = namespace ?? 'NONE',
      candidates: readonly string[] = candidateIds()
    ) => {
      unresolvedIds.push(id);
      diagnostics.push(Object.freeze({
        requestedId: id, task, attemptedNamespace, resolutionStage,
        candidateMatchIds: Object.freeze([...new Set(candidates)]), failureReason
      }));
    };

    if (task === 'SELECTED_PERIOD_ANALYSIS') {
      const selectedPeriodId = selectedPeriod?.selectedPeriodId;
      const isCanonicalIdentityReference = canonicalIdentityIds.has(id);
      const references = selectedPeriod?.evidence.filter((reference) =>
        reference.evidenceId === id || reference.identityKey === id
      ) ?? [];
      if (selectedPeriodId === id || isCanonicalIdentityReference) {
        reject('NAMESPACE_COLLISION', 'NAMESPACE');
        continue;
      }
      if (!selectedPeriodEvidenceResult || references.length !== 1) {
        reject('SELECTED_PERIOD_MISMATCH', 'SELECTED_PERIOD');
        continue;
      }
      if (selectedPeriodEvidenceResult.ambiguousIds.includes(id)) {
        reject('AMBIGUOUS_IDENTITY', 'SELECTED_PERIOD');
        continue;
      }

      const selectedReference = references[0];
      if (!selectedReference.evidenceId || selectedReference.referenceKind === 'RULE') {
        reject('SELECTED_PERIOD_MISMATCH', 'SELECTED_PERIOD');
        continue;
      }
      if (selectedPeriodEvidenceResult.ambiguousIds.includes(selectedReference.evidenceId)) {
        reject('AMBIGUOUS_IDENTITY', 'SELECTED_PERIOD');
        continue;
      }
      item = selectedPeriodEvidenceResult.index.get(selectedReference.evidenceId);
      namespace = selectedReference.evidenceId === id
        ? 'SELECTED_PERIOD_INDEX'
        : 'IDENTITY_KEY';
      const occurrenceMatches = evidenceById.get(id) ?? [];
      const identityMatches = evidenceByIdentityKey.get(id) ?? [];
      if (
        occurrenceMatches.some((match) => match.id !== item?.id) ||
        identityMatches.some((match) => match.id !== item?.id)
      ) {
        reject('NAMESPACE_COLLISION', 'NAMESPACE');
        continue;
      }
      if (!item) {
        reject('NOT_FOUND', 'SELECTED_PERIOD');
        continue;
      }
      if (!selectedPeriodEvidenceMatchesRole(item, id, role, selectedPeriod, task)) {
        reject('POLARITY_MISMATCH', 'POLARITY');
        continue;
      }
    } else if (canonicalIdentityIds.has(id)) {
      // Canonical C11 IDs explicitly take precedence over a colliding
      // occurrence ID, but not over a selected-period namespace collision.
      // They are resolved only through the identity-key namespace.
      if (isSelectedPeriodNamespaceId(id, selectedPeriod)) {
        reject('NAMESPACE_COLLISION', 'NAMESPACE');
        continue;
      }
      const identityMatches = evidenceByIdentityKey.get(id) ?? [];
      if (identityMatches.length !== 1) {
        reject(identityMatches.length === 0 ? 'NOT_FOUND' : 'AMBIGUOUS_IDENTITY', 'IDENTITY', 'CANONICAL_C11_ID');
        continue;
      }
      if (!matchesEvidenceRole(identityMatches[0], role)) {
        reject('POLARITY_MISMATCH', 'POLARITY', 'CANONICAL_C11_ID');
        continue;
      }
      item = identityMatches[0];
      namespace = 'CANONICAL_C11_ID';
    } else {
      const occurrenceMatches = evidenceById.get(id) ?? [];
      const identityMatches = evidenceByIdentityKey.get(id) ?? [];
      const hasSelectedPeriodNamespaceCollision = isSelectedPeriodNamespaceId(id, selectedPeriod);
      const namespaceCount =
        Number(occurrenceMatches.length > 0) +
        Number(identityMatches.length > 0) +
        Number(hasSelectedPeriodNamespaceCollision);
      if (occurrenceMatches.length > 1 || identityMatches.length > 1) {
        reject('AMBIGUOUS_IDENTITY', 'IDENTITY', 'MULTIPLE');
        continue;
      }
      // Same-record occurrence/identity aliases are safe. Different records
      // continue to be rejected as namespace collisions.
      const sameRecordAlias = !hasSelectedPeriodNamespaceCollision &&
        occurrenceMatches.length === 1 && identityMatches.length === 1 &&
        occurrenceMatches[0].id === identityMatches[0].id;
      if (namespaceCount !== 1 && !sameRecordAlias) {
        reject(namespaceCount === 0 ? 'NOT_FOUND' : 'NAMESPACE_COLLISION', 'NAMESPACE', namespaceCount === 0 ? 'NONE' : 'MULTIPLE');
        continue;
      }
      if (occurrenceMatches.length === 1) {
        item = occurrenceMatches[0];
        namespace = 'OCCURRENCE_ID';
      } else if (identityMatches.length === 1) {
        item = identityMatches[0];
        namespace = 'IDENTITY_KEY';
      }
      if (!item) {
        reject('NOT_FOUND', 'IDENTITY');
        continue;
      }
      if (!matchesEvidenceRole(item, role)) {
        reject('POLARITY_MISMATCH', 'POLARITY');
        continue;
      }
    }

    if (!namespace) {
      reject('NOT_FOUND', 'IDENTITY');
      continue;
    }

    const ownership = resolveDomainEvidenceOwnership(id, item, domainEvidenceOwners, task);
    if (!ownership.allowedOwners) {
      reject(ownership.failureReason ?? 'OWNER_MISSING', 'OWNERSHIP', namespace, [item.id]);
      continue;
    }
    const ownerDomains = ownership.allowedOwners;
    resolved.push(Object.freeze({
      evidence: item,
      role,
      referenceId: id,
      referenceNamespace: namespace,
      ownerDomains: Object.freeze(ownerDomains)
    }));
  }

  return {
    evidence: Object.freeze(resolved),
    unresolvedIds: Object.freeze(unresolvedIds),
    diagnostics: Object.freeze(diagnostics)
  };
}

function createRequestId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }

  return `ai-ui-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

function extractTraceabilityIds(context: AiContext): readonly string[] {
  const ids = new Set<string>();

  // Extract from context.evidence
  if (context.evidence) {
    for (const evidence of context.evidence) {
      if (evidence.id) {
        ids.add(evidence.id);
      }
    }
  }

  // C11 evidenceIds are semantic identities, not DomainEvidence occurrence IDs.
  // Source and rule IDs are separate trace namespaces; preserve all three explicitly.
  const canonicalC11 = context.career?.canonicalC11;
  for (const id of canonicalC11?.canonicalEvidenceIds ?? []) {
    if (id) ids.add(id);
  }
  for (const id of canonicalC11?.canonicalSourceIds ?? []) {
    if (id) ids.add(id);
  }
  for (const id of canonicalC11?.canonicalRuleIds ?? []) {
    if (id) ids.add(id);
  }

  // Extract from selectedPeriod context if present
  if (context.selectedPeriod) {
    // From career expressions
    if (context.selectedPeriod.career?.expressions) {
      for (const expr of context.selectedPeriod.career.expressions) {
        expr.expressionEvidenceIds?.forEach((id: string) => ids.add(id));
        expr.qualifiedEvidenceIds?.forEach((id: string) => ids.add(id));
        expr.unqualifiedEvidenceIds?.forEach((id: string) => ids.add(id));
        expr.mdDashaEvidenceIds?.forEach((id: string) => ids.add(id));
        expr.adDashaEvidenceIds?.forEach((id: string) => ids.add(id));
      }
    }

    // From wealth dimensions
    if (context.selectedPeriod.wealth?.dimensions) {
      for (const dim of Object.values(context.selectedPeriod.wealth.dimensions)) {
        dim.promiseEvidenceIds?.forEach((id: string) => ids.add(id));
      }
    }

    // From evidence references
    if (context.selectedPeriod.evidence) {
      for (const ref of context.selectedPeriod.evidence) {
        if (ref.evidenceId) {
          ids.add(ref.evidenceId);
        }
      }
    }
  }

  return Array.from(ids);
}
