import type { AiTask } from '../types/aiRequestTypes';
import type { AiEvidencePriority, AiEvidenceStrength } from '../types/aiContextTypes';

/**
 * DES-02C standalone selection contract — PROPOSED module, not wired into
 * any production path. See
 * docs/architecture/DES-02A-deterministic-selection-contract-placement-policy.md.
 *
 * This module is side-effect-free: `select` is a pure function over
 * `SelectionRequest` and never mutates its inputs, `AiContext`,
 * `ExplanationContext`, domain objects, governance state, or persistence,
 * and never calls a provider.
 */

/**
 * Evidence owner scope. Mirrors the owner values produced by
 * `classifyEvidenceOwnership` / `AiExplanationEvidenceOwner`
 * ('CAREER' | 'WEALTH' | 'LIFE_THEME' | 'DASHA'). Defined locally so the
 * module stays self-contained; the selector does not re-derive ownership —
 * callers supply the resolved owner per candidate.
 */
export type SelectionOwner = 'CAREER' | 'WEALTH' | 'LIFE_THEME' | 'DASHA';

/**
 * Candidate kinds per the user-specified contract. FINDING covers both
 * evidence and assessment findings (the graph distinction is an
 * ExplanationContext concern, not a selection concern).
 */
export type SelectionCandidateKind = 'CANONICAL' | 'FINDING' | 'RELATIONSHIP' | 'RULE';

/**
 * Task relevance is a separate axis from eligibility, strength, dependency
 * sufficiency, and capacity (DES-02A §5.1/§5.4). It may be UNKNOWN; UNKNOWN
 * is preserved as UNKNOWN and is never promoted to RELEVANT by strength.
 */
export type SelectionRelevance = 'RELEVANT' | 'IRRELEVANT' | 'UNKNOWN';

export type SelectionEligibility = 'ELIGIBLE' | 'INELIGIBLE';

/**
 * Typed dependency categories (DES-02A §7 rows 4-5). Transitive closure is
 * NEVER computed automatically: only explicitly declared per-candidate
 * dependencies participate in sufficiency.
 *
 * - REQUIRED: the candidate is not selectable unless the target is selected.
 * - CONDITIONAL: enforced as REQUIRED only when `condition` is listed in the
 *   task policy's `dependencies.activeConditions`; otherwise OPTIONAL.
 * - OPTIONAL: never blocks selection; a missing target produces no omission.
 * - UNKNOWN: never silently treated as satisfied. If the target is not
 *   selected the candidate is omitted with UNKNOWN_DEPENDENCY and an
 *   explicit diagnostic is emitted.
 */
export type SelectionDependencyCategory = 'REQUIRED' | 'CONDITIONAL' | 'OPTIONAL' | 'UNKNOWN';

export interface SelectionDependency {
  /** Stable occurrence-level `candidateId` of the dependency target. */
  readonly targetCandidateId: string;
  readonly category: SelectionDependencyCategory;
  /**
   * Opaque condition token for CONDITIONAL dependencies. The selector does
   * not evaluate conditions; it only checks membership in the task policy's
   * `activeConditions` list. Absent token => CONDITIONAL behaves as OPTIONAL.
   */
  readonly condition?: string;
}

/**
 * Selected-period linkage claim carried by a candidate for
 * SELECTED_PERIOD_ANALYSIS. Mirrors the strict matching rule in
 * buildExplanationContext.ts:155-167,211-223: a period reference authorizes
 * classification only when `referenceKind` is not 'RULE' and `evidenceId`
 * equals the candidate's own occurrence id. An identityKey-only bridge must
 * NOT infer a reference or polarity.
 */
export interface SelectionPeriodReference {
  readonly evidenceId: string;
  readonly identityKey?: string;
  readonly referenceKind?: string;
  readonly classification?: string;
  readonly polarity?: string;
}

export interface SelectionCandidate {
  /** Stable occurrence-level candidate ID. Must be unique per request. */
  readonly candidateId: string;
  readonly kind: SelectionCandidateKind;
  /** Resolved owner; required for non-CANONICAL kinds. */
  readonly owner?: SelectionOwner;
  /** Existing deterministic strength carried verbatim — NOT a relevance score. */
  readonly strength?: AiEvidenceStrength;
  readonly priority?: AiEvidencePriority;
  /**
   * Explicit task relevance. When omitted, the task policy's relevanceRules
   * may supply a value; otherwise the candidate stays UNKNOWN. An explicit
   * 'UNKNOWN' is always preserved.
   */
  readonly taskRelevance?: SelectionRelevance;
  readonly eligibility?: SelectionEligibility;
  readonly ineligibleReasons?: readonly string[];
  /**
   * Capacity-reservation flag: mandatory candidates are processed before
   * optional candidates. The required canonical candidate and its direct
   * REQUIRED dependencies are mandatory automatically; this flag extends the
   * same treatment to other candidates.
   */
  readonly mandatory?: boolean;
  readonly dependencies?: readonly SelectionDependency[];
  /** Audit/provenance references (identityKey, ruleId, source ids, ...). */
  readonly provenance?: Readonly<Record<string, string | readonly string[]>>;
  readonly periodReference?: SelectionPeriodReference;
}

/**
 * Capacity bounds. Defaults mirror the current catalog contract
 * (server/src/ai/claimCatalog.ts:5-7): 24 selected claims, 80 choices,
 * 12 KiB serialized catalog. Each selected candidate consumes one claim and
 * one choice.
 */
export interface SelectionCapacity {
  readonly maxSelectedClaims: number;
  readonly maxChoices: number;
  readonly byteBudget?: number;
}

export const DEFAULT_MAX_SELECTED_CLAIMS = 24;
export const DEFAULT_MAX_CHOICES = 80;
export const DEFAULT_BYTE_BUDGET = 12 * 1024;

/**
 * Deterministic sizing function for the byte budget. The module does NOT
 * approximate catalog bytes with string lengths. When `measureBytes` is not
 * supplied, the byte dimension is not enforced and a
 * BYTE_BUDGET_NOT_MEASURED diagnostic is emitted; exact 12 KiB enforcement is
 * deferred to DES-02C.
 */
export type SelectionByteMeasure = (candidate: SelectionCandidate) => number;

/** Ordering axes consumed by the policy tie-break. */
export type SelectionTieBreakKey =
  | 'KIND'
  | 'PRIORITY'
  | 'STRENGTH'
  | 'RELEVANCE'
  | 'CANDIDATE_ID';

/**
 * Per-task relevance rule. Applied ONLY to candidates that did not declare
 * `taskRelevance`; it can never upgrade an explicit UNKNOWN or IRRELEVANT.
 */
export interface SelectionRelevanceRule {
  readonly owner: SelectionOwner;
  readonly kinds: readonly SelectionCandidateKind[];
  readonly relevance: 'RELEVANT' | 'IRRELEVANT';
}

export interface SelectionCanonicalPolicy {
  /** True when the task defines a canonical conclusion source. */
  readonly required: boolean;
  /** Human-readable source, mirroring buildExplanationContext.ts:39-48. */
  readonly sourceDescription: string | null;
}

export interface SelectionDependencyPolicy {
  /** Always 'NONE': transitive closure is never computed automatically. */
  readonly closure: 'NONE';
  /** Condition tokens that make a CONDITIONAL dependency behave as REQUIRED. */
  readonly activeConditions: readonly string[];
}

/** Per-task selection policy (DES-02A §5.2/§7). */
export interface SelectionPolicy {
  readonly policyVersion: string;
  readonly task: AiTask;
  readonly canonical: SelectionCanonicalPolicy;
  /** Owner scope permitted for non-CANONICAL candidates (evidenceOwnership.ts:9-20). */
  readonly permittedOwners: readonly SelectionOwner[];
  readonly relevanceRules: readonly SelectionRelevanceRule[];
  readonly dependencies: SelectionDependencyPolicy;
  /** Documented stable tie-break order; CANDIDATE_ID must be last. */
  readonly tieBreak: readonly SelectionTieBreakKey[];
}

export interface SelectionRequest {
  readonly task: AiTask;
  readonly candidates: readonly SelectionCandidate[];
  readonly capacity?: Partial<SelectionCapacity>;
  /** Defaults to the per-task policy from selectionPolicy.ts. */
  readonly policy?: SelectionPolicy;
  readonly measureBytes?: SelectionByteMeasure;
}

/** Exactly one primary typed reason per non-selected candidate. */
export type SelectionOmissionReason =
  | 'INELIGIBLE'
  | 'IRRELEVANT'
  | 'DEPENDENCY_UNSATISFIED'
  | 'CAPACITY'
  | 'DUPLICATE_CONFLICT'
  | 'UNKNOWN_DEPENDENCY';

export interface SelectionOmission {
  readonly candidateId: string;
  readonly reason: SelectionOmissionReason;
  readonly detail?: string;
}

export interface SelectionDiagnostic {
  readonly code: string;
  readonly candidateId?: string;
  readonly relatedCandidateIds?: readonly string[];
  readonly detail?: string;
}

/**
 * Three-valued outcome (DES-02A §5.5). INSUFFICIENT means mandatory claims or
 * dependencies cannot fit / be satisfied and must NEVER be silently
 * downgraded to PARTIAL. The outcome describes graph-selection completeness
 * only — it says nothing about provider completeness.
 *
 * On INSUFFICIENT the deterministic `selectedIds` are still reported for
 * audit; consumers MUST check `outcome` before using the selection.
 */
export type SelectionOutcome = 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT';

export interface SelectionResult {
  readonly outcome: SelectionOutcome;
  readonly policyVersion: string;
  readonly selectedIds: readonly string[];
  readonly omissions: readonly SelectionOmission[];
  readonly diagnostics: readonly SelectionDiagnostic[];
}
