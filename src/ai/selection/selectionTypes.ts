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
 *   task policy's `dependencies.activeConditions`; otherwise OPTIONAL. A
 *   CONDITIONAL dependency WITHOUT a `condition` token has unresolved
 *   condition semantics and is treated as UNKNOWN — it is never silently
 *   downgraded to OPTIONAL.
 * - OPTIONAL: never blocks selection; a missing target produces no omission.
 * - UNKNOWN: never silently treated as satisfied. If the target is not
 *   selected the candidate is omitted with UNKNOWN_DEPENDENCY and an
 *   explicit diagnostic is emitted.
 */
export type SelectionDependencyCategory = 'REQUIRED' | 'CONDITIONAL' | 'OPTIONAL' | 'UNKNOWN';

/**
 * Provenance discriminator for a dependency edge, keeping relationship-
 * sourced and rule-sourced dependencies distinguishable in diagnostics.
 * The selector does NOT interpret the kind for enforcement; it is carried
 * into omission details so callers can tell a relationship endpoint
 * requirement apart from a rule-associated-finding requirement.
 *
 * - RELATIONSHIP_ENDPOINT: the target is an endpoint candidate required by
 *   a RELATIONSHIP candidate.
 * - RULE_ASSOCIATED_FINDING: the target is a finding associated with a RULE
 *   candidate.
 * - GENERIC (or absent): no specific provenance is claimed.
 */
export type SelectionDependencyKind =
  | 'RELATIONSHIP_ENDPOINT'
  | 'RULE_ASSOCIATED_FINDING'
  | 'GENERIC';

export interface SelectionDependency {
  /** Stable occurrence-level `candidateId` of the dependency target. */
  readonly targetCandidateId: string;
  readonly category: SelectionDependencyCategory;
  /**
   * Optional provenance discriminator; defaults to 'GENERIC' semantics when
   * absent. See SelectionDependencyKind.
   */
  readonly dependencyKind?: SelectionDependencyKind;
  /**
   * Opaque condition token for CONDITIONAL dependencies. The selector does
   * not evaluate conditions; it only checks membership in the task policy's
   * `activeConditions` list. An absent token means the condition semantics
   * are unresolved: the dependency is treated as UNKNOWN (blocked with
   * UNKNOWN_DEPENDENCY unless the target is already selected), never
   * silently OPTIONAL.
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
  /**
   * Audit/provenance references, opaque to the selector — it never reads
   * provenance for eligibility, relevance, dependency, or capacity
   * decisions. Expected keys (all optional; additional keys permitted):
   * - 'identityKey': semantic identity key (e.g. DomainEvidence.identityKey);
   *   never substitutes for the occurrence-level candidateId.
   * - 'ruleId': producer rule id for RULE-sourced candidates (AiEvidence.ruleId).
   * - 'sourceRecordId': upstream source-record identity.
   * - 'relationshipId' / 'edgeId': relationship reference for RELATIONSHIP
   *   candidates and their endpoint dependencies.
   * These keys keep occurrence identity, rule identity, source-record
   * identity, and relationship references explicitly distinguishable rather
   * than collapsing them into an opaque blob.
   */
  readonly provenance?: Readonly<Record<string, string | readonly string[]>>;
  readonly periodReference?: SelectionPeriodReference;
}

/**
 * Selection-stage capacity bounds (DES-02B). These bounds apply ONLY to the
 * deterministic selection stage — they are NOT the catalog/provider limits.
 *
 * Every admitted candidate consumes one `maxSelected` slot, including
 * candidates pulled into an atomic admission unit as direct REQUIRED /
 * active-CONDITIONAL dependency members: a parent and its required
 * dependencies are counted together, never partially.
 *
 * `maxCandidates` bounds how many admissible candidates are evaluated for
 * admission, in deterministic policy order; candidates beyond the bound are
 * omitted with CAPACITY without being evaluated (and therefore cannot be
 * pulled in as dependency members either). The bound is dependency-aware to
 * one level, consistent with the no-transitive-closure policy: direct
 * REQUIRED / active-CONDITIONAL targets of evaluated mandatory seeds are
 * evaluated even when they fall outside the first `maxCandidates` slice,
 * and each such extension is recorded with an EVALUATION_BUDGET_EXTENDED
 * diagnostic — evaluation eligibility, not admission. Any other
 * admissible-but-unevaluated dependency target cannot be evaluated under
 * the extension policy: its parent is blocked with a CAPACITY omission and
 * an EVALUATION_BUDGET_EXCEEDED diagnostic — a budget limitation, never a
 * misleading DEPENDENCY_UNSATISFIED.
 *
 * `byteBudget` is an optional serialized-size bound measured per selected
 * candidate via `measureBytes`; it defaults to DEFAULT_BYTE_BUDGET when
 * `measureBytes` is supplied.
 *
 * Mapping these selection-stage bounds onto the provider catalog contract
 * (24 selected claims / 80 choices / 12 KiB serialized catalog in
 * server/src/ai/claimCatalog.ts) is a DES-02C concern. A COMPLETE outcome
 * therefore does NOT prove the final catalog fits those provider limits.
 */
export interface SelectionCapacity {
  /** Maximum number of candidates admitted into `selectedIds`. */
  readonly maxSelected: number;
  /** Maximum number of admissible candidates evaluated for admission. */
  readonly maxCandidates: number;
  /** Optional byte budget over selected candidates; see SelectionByteMeasure. */
  readonly byteBudget?: number;
}

export const DEFAULT_MAX_SELECTED = 24;
export const DEFAULT_MAX_CANDIDATES = 80;
export const DEFAULT_BYTE_BUDGET = 12 * 1024;

/**
 * Deterministic sizing function for the selection-stage byte budget. The
 * module does NOT approximate catalog bytes with string lengths. When
 * `measureBytes` is not supplied, the byte dimension is not enforced and a
 * BYTE_BUDGET_NOT_MEASURED diagnostic is emitted; exact 12 KiB catalog
 * enforcement is deferred to DES-02C.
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
  /**
   * Cycle policy for atomic admission units. Absent/false (default): a
   * dependency cycle wholly inside a proposed admission unit — over
   * REQUIRED, active-CONDITIONAL, and UNKNOWN edges — is rejected with a
   * CYCLIC_DEPENDENCY omission and diagnostic, because cyclic members
   * would otherwise satisfy each other with no selected foundation. Cycle
   * rejection is the default and production policies leave it disabled.
   *
   * Opt-out contract: setting `allowCyclicDependencies: true` is a
   * documented escape hatch, not a default. Any caller that enables it
   * MUST document:
   * - which domain semantics make the specific permitted cycle meaningful
   *   (why the cyclic unit is a coherent admission rather than a graph
   *   artifact);
   * - why admitting the cyclic unit does not create unsupported evidence
   *   (the non-cyclic sufficiency basis of every member); and
   * - how mandatory sufficiency is independently established for cyclic
   *   members — cycle members cannot be their own foundation; and
   * - tests covering that specific permitted cycle.
   * Until such a use case exists, production policies must not enable it.
   */
  readonly allowCyclicDependencies?: boolean;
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
  /**
   * Documented stable tie-break order; CANDIDATE_ID must be last.
   * RELEVANCE acts as an admission tier within KIND: RELEVANT candidates
   * always order before UNKNOWN candidates of the same kind, so strength
   * can never promote an UNKNOWN-relevance candidate above a RELEVANT one.
   * It is a tier, not a composite score, and never overrides KIND.
   */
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

/**
 * Exactly one primary typed reason per non-selected candidate.
 *
 * CAPACITY covers both selection-stage capacity failures (maxSelected /
 * byteBudget) and evaluation-budget failures: an admissible candidate or
 * dependency target outside the `maxCandidates` evaluation slice — or one
 * the one-level extension policy cannot reach — is omitted with CAPACITY.
 * Diagnostics distinguish the situations (EVALUATION_BUDGET_EXTENDED for
 * a successfully extended evaluation, EVALUATION_BUDGET_EXCEEDED for an
 * admissible dependency that cannot be evaluated), so consumers never
 * need to infer budget position from the omission reason alone.
 */
export type SelectionOmissionReason =
  | 'INELIGIBLE'
  | 'IRRELEVANT'
  | 'DEPENDENCY_UNSATISFIED'
  | 'CYCLIC_DEPENDENCY'
  | 'CAPACITY'
  | 'DUPLICATE_CONFLICT'
  | 'UNKNOWN_DEPENDENCY';

export interface SelectionOmission {
  readonly candidateId: string;
  readonly reason: SelectionOmissionReason;
  readonly detail?: string;
}

/**
 * Diagnostic codes emitted by the selector. Codes are audit signals, not
 * selection outcomes: a diagnostic never implies admission — the
 * authoritative per-candidate result is `selectedIds` plus `omissions`.
 *
 * Evaluation-budget codes (audit-readability split):
 * - EVALUATION_BUDGET_EXTENDED: an admissible direct REQUIRED /
 *   active-CONDITIONAL target of an evaluated mandatory seed was evaluated
 *   beyond the original `maxCandidates` slice via the one-level
 *   dependency-aware extension. The candidate was EVALUATED for admission;
 *   it may still be omitted on its own dependency or capacity checks.
 * - EVALUATION_BUDGET_EXCEEDED: an admissible dependency target cannot be
 *   evaluated under the extension policy — it is neither inside the
 *   `maxCandidates` slice nor a direct target of an evaluated mandatory
 *   seed. This is a budget limitation (the candidate exists and is
 *   eligible), never missing evidence, and never a rejection on merits.
 */
export type SelectionDiagnosticCode =
  | 'DUPLICATE_CANDIDATE_ID'
  | 'CANONICAL_NOT_DEFINED_FOR_TASK'
  | 'MISSING_REQUIRED_CANONICAL'
  | 'MULTIPLE_CANONICAL_CANDIDATES'
  | 'SELECTED_PERIOD_REFERENCE_MISMATCH'
  | 'BYTE_BUDGET_NOT_MEASURED'
  | 'EVALUATION_BUDGET_EXTENDED'
  | 'EVALUATION_BUDGET_EXCEEDED'
  | 'SELF_DEPENDENCY'
  | 'CYCLIC_DEPENDENCY'
  | 'CAPACITY_EXCEEDED'
  | 'DEPENDENCY_UNSATISFIED'
  | 'UNKNOWN_DEPENDENCY';

export interface SelectionDiagnostic {
  readonly code: SelectionDiagnosticCode;
  readonly candidateId?: string;
  readonly relatedCandidateIds?: readonly string[];
  readonly detail?: string;
  /**
   * Evaluation-vs-selection status of `candidateId`, annotated on every
   * diagnostic that names a candidate:
   * - 'ADMITTED': the candidate is in `selectedIds`.
   * - 'EVALUATED': the candidate was evaluated for admission (inside the
   *   `maxCandidates` slice or via the dependency-aware extension) but was
   *   omitted — evaluation eligibility is not successful selection.
   * - 'NOT_EVALUATED': the candidate never reached admission evaluation
   *   (pre-pool rejection or outside the evaluation budget).
   */
  readonly candidateStatus?: 'ADMITTED' | 'EVALUATED' | 'NOT_EVALUATED';
}

/**
 * Three-valued outcome describing selection-stage completeness only.
 *
 * - COMPLETE: every mandatory candidate and every declared REQUIRED /
 *   active-CONDITIONAL dependency was admitted, each as part of an atomic
 *   admission unit, within selection-stage capacity. COMPLETE is a
 *   selection-stage verdict ONLY: it says nothing about downstream
 *   catalog/provider fit. DES-02C must still map the selection output onto
 *   the catalog contract limits (24 selected claims / 80 choices /
 *   12 KiB serialized catalog / 2048-byte statement / canonical-required
 *   fail-closed), and COMPLETE must NEVER bypass those checks.
 * - PARTIAL: a valid package was selected, but optional eligible
 *   candidates were omitted; every omission carries a typed reason.
 * - INSUFFICIENT: mandatory content (the required canonical anchor,
 *   mandatory-flagged candidates, or their required dependencies) could
 *   not be admitted within selection-stage capacity or could not have its
 *   dependencies satisfied. INSUFFICIENT must NEVER be silently downgraded
 *   to PARTIAL.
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
