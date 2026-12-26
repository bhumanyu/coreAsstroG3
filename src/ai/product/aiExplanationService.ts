import type { Horoscope } from '../../types';
import { systemClock } from '../../core/analysis/Clock';
import { buildProductAiContext } from '../context/aiContextFactory';
import { buildSelectedPeriodEvidenceIndex } from '../context/selectedPeriodEvidenceHelper';
import { createAiRequest } from '../api/createAiRequest';
import { createDefaultAiRouter } from '../routing/createDefaultAiRouter';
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
  /** Remote routing is enabled only with the explicit REMOTE_PRIMARY opt-in. */
  readonly routingMode?: 'LOCAL_ONLY' | 'REMOTE_PRIMARY';
  /** Maximum time allowed for the provider/router execution. */
  readonly providerTimeoutMs?: number;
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

export async function runAiExplanation(
  options: RunProductAiExplanationOptions
): Promise<AiExplanationResult> {
  const requestId = createRequestId();

  // Build context and extract traceability IDs once before try/catch
  // These are computed once and reused in both success and error paths
  let context: AiContext;
  let traceabilityIds: readonly string[];
  try {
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
    const request = createAiRequest(
      options.task,
      context,
      'STRUCTURED',
      requestId,
      traceabilityIds,
      AI_EXPLANATION_PROMPT_VERSION
    );

    const router = options.router ?? createDefaultAiRouter();
    const remoteProviderId = options.routingMode === 'REMOTE_PRIMARY'
      ? getConfiguredRemoteProviderId(router, request)
      : undefined;
    const routingOptions = remoteProviderId
      ? {
          mode: 'AUTO' as const,
          preferredProviderId: remoteProviderId,
          fallbackPolicy: 'ALLOW_FALLBACK' as const
        }
      : {
          mode: 'LOCAL_ONLY' as const,
          fallbackPolicy: 'NO_FALLBACK' as const
        };
    const routingResult = await withTimeout(
      (signal) => router.route(request, routingOptions, signal),
      options.providerTimeoutMs ?? DEFAULT_AI_PROVIDER_TIMEOUT_MS
    );

    return mapRoutingResultToViewModel(
      routingResult,
      context,
      options.task,
      AI_EXPLANATION_PROMPT_VERSION,
      taskAllowsCareerCanonicalIdentity(options.task)
        ? new Set(context.career?.canonicalC11?.canonicalEvidenceIds ?? [])
        : new Set<string>()
    );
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
  timeoutMs: number
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error('AI provider timeout must be a positive finite number.');
  }
  const controller = new AbortController();
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => {
        const timeoutError = new Error('AI provider timed out.');
        reject(timeoutError);
        controller.abort(timeoutError);
      }, timeoutMs);
    });
    return await Promise.race([operation(controller.signal), timeout]);
  } finally {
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

type AiEvidenceTaskScope = 'CAREER' | 'WEALTH' | 'MULTI_DOMAIN' | 'EXPLICIT_OWNER';

const AI_EVIDENCE_TASK_SCOPE: Record<AiTask, AiEvidenceTaskScope> = {
  CAREER_ANALYSIS: 'CAREER',
  WEALTH_ANALYSIS: 'WEALTH',
  CHART_SYNTHESIS: 'MULTI_DOMAIN',
  // These explanations may cite natal Career/Wealth findings as well as their
  // own Dasha/Life Theme evidence; narrowing them would break existing synthesis.
  DASHA_ANALYSIS: 'MULTI_DOMAIN',
  LIFE_THEME_ANALYSIS: 'MULTI_DOMAIN',
  LIFE_ANALYSIS_EXPLANATION: 'MULTI_DOMAIN',
  SELECTED_PERIOD_ANALYSIS: 'MULTI_DOMAIN',
  GENERAL_QUERY: 'EXPLICIT_OWNER'
};

function buildDomainEvidenceOwners(
  domainInterpretations: AiContext['domainInterpretations'],
  selectedPeriod: AiContext['selectedPeriod'],
  evidence: readonly AiEvidence[]
): ReadonlyMap<string, ReadonlySet<string>> {
  const owners = new Map<string, Set<string>>();
  const addOwner = (id: string | undefined, domain: string) => {
    const normalized = id?.trim();
    if (!normalized) return;
    const domains = owners.get(normalized) ?? new Set<string>();
    domains.add(domain);
    owners.set(normalized, domains);
  };

  for (const interpretation of domainInterpretations ?? []) {
    for (const id of interpretation.evidenceOccurrenceIds ?? []) {
      addOwner(id, interpretation.domain);
    }
    for (const id of interpretation.evidenceIdentityKeys ?? []) {
      addOwner(id, interpretation.domain);
    }
    for (const evidence of interpretation.evidence ?? []) {
      addOwner(evidence.id, interpretation.domain);
      addOwner(evidence.identityKey, interpretation.domain);
    }
  }

  // Independent horoscope evidence is not present in Career/Wealth domain projections.
  // Only exact owned namespaces are granted these first-class owners.
  // Index by occurrence ID only; after an identity-key match, the resolver
  // consults the resolved item's occurrence ID for its authoritative owner.
  for (const item of evidence) {
    if (item.id.startsWith('LIFE_THEME:')) addOwner(item.id, 'LIFE_THEME');
    else if (item.id.startsWith('DASHA:') && item.source === 'DASHA') addOwner(item.id, 'DASHA');
  }

  for (const reference of selectedPeriod?.evidence ?? []) {
    addOwner(reference.evidenceId, reference.stage);
    addOwner(reference.identityKey, reference.stage);
  }

  for (const item of selectedPeriod?.availableEvidence ?? []) {
    const references = (selectedPeriod?.evidence ?? []).filter((reference) =>
      reference.evidenceId === item.id ||
      (item.identityKey !== undefined && reference.identityKey === item.identityKey)
    );
    for (const reference of references) {
      addOwner(item.id, reference.stage);
      addOwner(item.identityKey, reference.stage);
    }
  }

  return owners;
}

/**
 * Ownership resolution is shared by acceptance and diagnostics. A single
 * non-domain owner exists but is out of scope; it is not missing.
 */
export function classifyEvidenceOwnership(
  owners: ReadonlySet<string>,
  task: AiTask
): { readonly allowedOwners?: readonly AiExplanationEvidenceOwner[]; readonly failureReason?: EvidenceResolutionFailure } {
  if (owners.size === 0) return { failureReason: 'OWNER_MISSING' };
  if (owners.size > 1) return { failureReason: 'OWNER_AMBIGUOUS' };
  const owner = owners.values().next().value;
  if (owner !== 'CAREER' && owner !== 'WEALTH' &&
      owner !== 'LIFE_THEME' && owner !== 'DASHA') {
    return { failureReason: 'TASK_SCOPE_MISMATCH' };
  }
  const scope = AI_EVIDENCE_TASK_SCOPE[task];
  if (scope !== 'MULTI_DOMAIN' && scope !== 'EXPLICIT_OWNER' && scope !== owner) {
    return { failureReason: 'TASK_SCOPE_MISMATCH' };
  }
  // GENERAL_QUERY deliberately permits any one explicitly owned source,
  // including LIFE_THEME and DASHA, but rejects unowned or ambiguous evidence.
  return { allowedOwners: [owner] };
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

function getConfiguredRemoteProviderId(
  router: AiRouter,
  request: ReturnType<typeof createAiRequest>
): string | undefined {
  if (
    'getConfiguredRemoteProviderId' in router &&
    typeof router.getConfiguredRemoteProviderId === 'function'
  ) {
    return router.getConfiguredRemoteProviderId(request);
  }
  return undefined;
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
