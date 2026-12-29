import type { Ai02ValidationResult } from '../validation/ai02ClaimTypes';
import type { AiEvidence } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { AiProviderKind } from '../types/aiProviderTypes';
import type {
  AiRoutingMode,
  AiProviderSelectionReason
} from '../routing/aiRoutingTypes';

export const AI_UNRESOLVED_EVIDENCE_WARNING =
  'One or more evidence references could not be resolved; those references were omitted.';

export const AI_UNRESOLVED_EVIDENCE_QUESTION_PREFIX =
  'The following evidence IDs could not be resolved:';

export const AI_MALFORMED_STRUCTURED_OUTPUT_WARNING =
  'Malformed structured AI output was rejected; canonical results remain unchanged.';

export const AI_UNRESOLVED_REASON_EVIDENCE_WARNING =
  'One or more supporting reasons referenced unresolved evidence; those references were omitted.';

export const AI_UNGROUNDED_TEXT_WARNING =
  'This explanation contains no machine-validated evidence references.';

export type AiExplanationEvidenceNamespace =
  | 'OCCURRENCE_ID'
  | 'IDENTITY_KEY'
  | 'SELECTED_PERIOD_INDEX'
  | 'CANONICAL_C11_ID';

export type AiExplanationEvidenceOwner = 'CAREER' | 'WEALTH' | 'LIFE_THEME' | 'DASHA';

export interface AiExplanationEvidence {
  readonly evidence: AiEvidence;
  readonly role: 'SUPPORTING' | 'CHALLENGING';
  /** Exact identifier emitted by the provider and validated by the resolver. */
  readonly referenceId: string;
  readonly referenceNamespace: AiExplanationEvidenceNamespace;
  /** Empty only when the evidence has no domain owner in the supplied context. */
  readonly ownerDomains: readonly AiExplanationEvidenceOwner[];
}

export type EvidenceResolutionFailure =
  | 'NOT_FOUND'
  | 'NAMESPACE_COLLISION'
  | 'AMBIGUOUS_IDENTITY'
  | 'POLARITY_MISMATCH'
  | 'OWNER_MISSING'
  | 'OWNER_AMBIGUOUS'
  | 'TASK_SCOPE_MISMATCH'
  | 'SELECTED_PERIOD_MISMATCH';

export interface EvidenceResolutionDiagnostic {
  readonly requestedId: string;
  readonly task: AiTask;
  readonly attemptedNamespace: AiExplanationEvidenceNamespace | 'NONE' | 'MULTIPLE';
  readonly resolutionStage: 'NAMESPACE' | 'IDENTITY' | 'SELECTED_PERIOD' | 'POLARITY' | 'OWNERSHIP';
  readonly candidateMatchIds: readonly string[];
  readonly failureReason: EvidenceResolutionFailure;
}

export interface AiExplanationOutcome {
  /** Internal selector observability: codes only, never raw evidence or producer DTOs. */
  readonly selectionObservability?: {
    readonly outcome: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT';
    readonly selectionDiagnosticCodes: readonly string[];
    readonly adapterDiagnosticCodes: readonly string[];
    readonly omissionReasons: readonly string[];
  };
  readonly claimValidation?: { readonly mode: 'ENFORCE'; readonly outcome: Ai02ValidationResult['outcome']; readonly acceptedCount: number; readonly rejectedCount: number; readonly diagnostics: Ai02ValidationResult['diagnostics'] };
  readonly providerExecutionOutcome: 'SUCCESS' | 'ERROR' | 'NOT_STARTED';
  readonly evidenceResolutionOutcome: 'SUCCESS' | 'PARTIAL' | 'ERROR' | 'NOT_AVAILABLE';
  readonly unresolvedEvidenceCount: number;
  readonly evidenceDiagnostics?: readonly EvidenceResolutionDiagnostic[];
}

export interface AiExplanationViewModel extends AiExplanationOutcome {
  readonly kind: 'SUCCESS';
  readonly requestId: string;
  readonly task: AiTask;
  readonly status: 'SUCCESS' | 'PARTIAL';
  readonly conclusion: string;
  readonly supportingEvidence: readonly AiExplanationEvidence[];
  readonly challengingEvidence: readonly AiExplanationEvidence[];
  readonly unresolvedQuestions: readonly string[];
  readonly warnings: readonly string[];
  readonly triggeredRuleIds: readonly string[];
  readonly providerId: string;
  readonly providerName: string;
  readonly providerKind: AiProviderKind;
  readonly providerVersion?: string;
  readonly model?: string;
  readonly promptVersion?: string;
  readonly routingMode: AiRoutingMode;
  readonly fallbackUsed: boolean;
  readonly selectionReason: AiProviderSelectionReason;
  readonly generatedAt: string;
  readonly likelyThemes?: readonly string[];
  readonly supportingReasons?: readonly {
    readonly text: string;
    readonly evidenceIds: readonly string[];
    readonly evidenceReferences: readonly AiExplanationEvidence[];
  }[];
  readonly risks?: readonly string[];
  readonly uncertainties?: readonly string[];
  readonly practicalFocus?: readonly string[];
}

export interface AiExplanationErrorViewModel extends AiExplanationOutcome {
  readonly kind: 'ERROR';
  readonly requestId: string;
  readonly task: AiTask;
  readonly status: 'ERROR' | 'UNAVAILABLE';
  readonly message: string;
  readonly warnings: readonly string[];
  readonly providerId?: string;
  readonly providerName?: string;
  readonly providerKind?: AiProviderKind;
  readonly providerVersion?: string;
  readonly model?: string;
  readonly promptVersion?: string;
  readonly routingMode?: AiRoutingMode;
  readonly fallbackUsed?: boolean;
  readonly selectionReason?: AiProviderSelectionReason;
}

export type AiExplanationResult =
  | AiExplanationViewModel
  | AiExplanationErrorViewModel;

export interface AiExplanationStructuredOutput {
  readonly status: 'SUCCESS' | 'PARTIAL' | 'ERROR';
  readonly conclusion: string;
  readonly supportingEvidenceIds: readonly string[];
  readonly challengingEvidenceIds: readonly string[];
  readonly unresolvedQuestions: readonly string[];
  readonly warnings: readonly string[];
  readonly triggeredRuleIds?: readonly string[];
  readonly likelyThemes?: readonly string[];
  readonly supportingReasons?: readonly {
    readonly text: string;
    readonly evidenceIds: readonly string[];
  }[];
  readonly risks?: readonly string[];
  readonly uncertainties?: readonly string[];
  readonly practicalFocus?: readonly string[];
}

export function isAiExplanationStructuredOutput(
  value: unknown
): value is AiExplanationStructuredOutput {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  const isStringArray = (item: unknown): item is readonly string[] =>
    Array.isArray(item) && item.every((value) => typeof value === 'string');
  const isSupportingReasonArray = (
    item: unknown
  ): item is AiExplanationStructuredOutput['supportingReasons'] =>
    Array.isArray(item) && item.every((reason) =>
      typeof reason === 'object' &&
      reason !== null &&
      typeof (reason as Record<string, unknown>).text === 'string' &&
      isStringArray((reason as Record<string, unknown>).evidenceIds)
    );

  return (
    (candidate.status === 'SUCCESS' ||
      candidate.status === 'PARTIAL' ||
      candidate.status === 'ERROR') &&
    typeof candidate.conclusion === 'string' &&
    Array.isArray(candidate.supportingEvidenceIds) &&
    Array.isArray(candidate.challengingEvidenceIds) &&
    Array.isArray(candidate.unresolvedQuestions) &&
    Array.isArray(candidate.warnings) &&
    isStringArray(candidate.supportingEvidenceIds) &&
    isStringArray(candidate.challengingEvidenceIds) &&
    isStringArray(candidate.unresolvedQuestions) &&
    isStringArray(candidate.warnings) &&
    (candidate.triggeredRuleIds === undefined ||
      isStringArray(candidate.triggeredRuleIds)) &&
    (candidate.likelyThemes === undefined ||
      isStringArray(candidate.likelyThemes)) &&
    (candidate.supportingReasons === undefined ||
      isSupportingReasonArray(candidate.supportingReasons)) &&
    (candidate.risks === undefined ||
      isStringArray(candidate.risks)) &&
    (candidate.uncertainties === undefined ||
      isStringArray(candidate.uncertainties)) &&
    (candidate.practicalFocus === undefined ||
      isStringArray(candidate.practicalFocus))
  );
}
