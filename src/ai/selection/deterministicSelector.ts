import { getSelectionPolicy } from './selectionPolicy';
import {
  candidateComparator,
  compareStrings,
  makeDiagnostic,
  makeOmission,
} from './selectionDiagnostics';
import {
  DEFAULT_BYTE_BUDGET,
  DEFAULT_MAX_CANDIDATES,
  DEFAULT_MAX_SELECTED,
  type SelectionCapacity,
  type SelectionCandidate,
  type SelectionDependency,
  type SelectionDependencyCategory,
  type SelectionDependencyKind,
  type SelectionDiagnostic,
  type SelectionOmission,
  type SelectionOmissionReason,
  type SelectionPolicy,
  type SelectionRelevance,
  type SelectionRequest,
  type SelectionResult,
} from './selectionTypes';

/**
 * Pure, deterministic, side-effect-free selection (DES-02A §5.3, §5.5).
 *
 * Guarantees:
 * - Identical requests produce byte-for-byte identical results; input order
 *   is never a policy input, so permuting `candidates` yields an equal result.
 * - No mutation of the request, candidates, policies, or any shared state.
 * - Eligibility/relevance are resolved before ranking; ranking never
 *   promotes an ineligible or irrelevant candidate, and strength is never
 *   treated as task relevance.
 * - Dependency categories are enforced without transitive closure: a
 *   REQUIRED (or active CONDITIONAL) dependency must already be selected or
 *   be pulled in directly as part of an ATOMIC admission unit with its
 *   parent — the unit's total capacity cost (claims, evaluation slots,
 *   bytes) is verified before anything is admitted, and a rejected unit
 *   admits nothing (no orphaned dependencies). The pull-in itself performs
 *   no further pull-ins. A dependency cycle wholly inside a proposed
 *   admission unit (over REQUIRED / active-CONDITIONAL / UNKNOWN edges) is
 *   rejected with CYCLIC_DEPENDENCY by default; a policy may opt out via
 *   `dependencies.allowCyclicDependencies`.
 * - The evaluation budget (`maxCandidates`) is dependency-aware to one
 *   level, consistent with the no-transitive-closure policy: direct
 *   REQUIRED / active-CONDITIONAL targets of evaluated mandatory seeds are
 *   evaluated even when they fall outside the first `maxCandidates` slice,
 *   and each extension is recorded with EVALUATION_BUDGET_EXTENDED —
 *   evaluation eligibility, not admission. Any other admissible-but-
 *   unevaluated dependency target cannot be evaluated under the extension
 *   policy: it blocks its parent with a CAPACITY omission and an
 *   EVALUATION_BUDGET_EXCEEDED diagnostic — a budget limitation, never a
 *   misleading DEPENDENCY_UNSATISFIED.
 * - UNKNOWN dependencies are never silently treated as satisfied; a
 *   CONDITIONAL dependency without a condition token has unresolved
 *   condition semantics and is treated as UNKNOWN, never silently OPTIONAL.
 * - Self-dependencies are ignored for sufficiency but always recorded with
 *   a SELF_DEPENDENCY diagnostic; they never block selection.
 * - CANONICAL authority means an authoritative source, not immunity from
 *   eligibility: an INELIGIBLE canonical candidate is omitted before
 *   canonical pooling.
 * - Capacity is selection-stage capacity only; mapping it to catalog /
 *   provider limits is a DES-02C concern and COMPLETE does not prove the
 *   final catalog fits those limits.
 * - Duplicate candidateIds are rejected explicitly; nothing is merged.
 * - Outcome is COMPLETE | PARTIAL | INSUFFICIENT for graph-selection
 *   completeness only — never provider completeness. INSUFFICIENT is never
 *   downgraded to PARTIAL. COMPLETE remains a selection-stage verdict:
 *   DES-02C must map the output onto the catalog limits (24 claims /
 *   80 choices / 12 KiB / 2048-byte statement / canonical-required
 *   fail-closed), and COMPLETE must never bypass those checks.
 */

interface AdmissibleEntry {
  readonly candidate: SelectionCandidate;
  readonly effectiveRelevance: SelectionRelevance;
}

type CandidateStatus = 'ADMISSIBLE' | 'SELECTED' | 'OMITTED';

const PRE_POOL_REJECTION_REASONS = new Set<SelectionOmissionReason>([
  'INELIGIBLE',
  'IRRELEVANT',
  'DUPLICATE_CONFLICT',
]);

function resolveCapacity(
  capacity: Partial<SelectionCapacity> | undefined,
): SelectionCapacity {
  const resolved: SelectionCapacity = {
    maxSelected: capacity?.maxSelected ?? DEFAULT_MAX_SELECTED,
    maxCandidates: capacity?.maxCandidates ?? DEFAULT_MAX_CANDIDATES,
    byteBudget: capacity?.byteBudget ?? DEFAULT_BYTE_BUDGET,
  };
  for (const [key, value] of Object.entries(resolved)) {
    if (value !== undefined && (!Number.isSafeInteger(value) || (value as number) < 0)) {
      throw new Error(`Invalid selection capacity: ${key} must be a non-negative safe integer`);
    }
  }
  return resolved;
}

function resolveRelevance(
  candidate: SelectionCandidate,
  policy: SelectionPolicy,
): SelectionRelevance {
  if (candidate.taskRelevance !== undefined) return candidate.taskRelevance;
  for (const rule of policy.relevanceRules) {
    if (rule.owner === candidate.owner && rule.kinds.includes(candidate.kind)) {
      return rule.relevance;
    }
  }
  return 'UNKNOWN';
}

function effectiveDependencyCategory(
  dependency: SelectionDependency,
  policy: SelectionPolicy,
): Exclude<SelectionDependencyCategory, 'CONDITIONAL'> {
  if (dependency.category === 'CONDITIONAL') {
    // A CONDITIONAL dependency without a condition token has unresolved
    // condition semantics: it is treated as UNKNOWN (blocked with
    // UNKNOWN_DEPENDENCY unless the target is already selected) and is
    // never silently downgraded to OPTIONAL.
    if (dependency.condition === undefined) return 'UNKNOWN';
    return policy.dependencies.activeConditions.includes(dependency.condition)
      ? 'REQUIRED'
      : 'OPTIONAL';
  }
  return dependency.category;
}

function periodReferenceIsValid(candidate: SelectionCandidate): boolean {
  const ref = candidate.periodReference;
  if (!ref) return true;
  // Strict occurrence-level match only: a RULE reference never authorizes
  // evidence, and an identityKey-only bridge must not infer a reference.
  return ref.referenceKind !== 'RULE' && ref.evidenceId === candidate.candidateId;
}

export function select(request: SelectionRequest): SelectionResult {
  const policy = request.policy ?? getSelectionPolicy(request.task);
  const capacity = resolveCapacity(request.capacity);
  const measureBytes = request.measureBytes;
  const candidates = request.candidates ?? [];

  const omissions: SelectionOmission[] = [];
  const diagnostics: ReturnType<typeof makeDiagnostic>[] = [];
  const omit = (
    candidateId: string,
    reason: SelectionOmissionReason,
    detail?: string,
  ) => {
    omissions.push(makeOmission(candidateId, reason, detail));
  };

  // ---- Phase 0: duplicate candidateId rejection -------------------------
  // Occurrence-level IDs must be unique. Any repeated ID is an explicit
  // rejection — never a silent overwrite or merge (DES-02A §5.3, §7 row 6).
  const groups = new Map<string, SelectionCandidate[]>();
  for (const candidate of candidates) {
    const group = groups.get(candidate.candidateId) ?? [];
    group.push(candidate);
    groups.set(candidate.candidateId, group);
  }
  const duplicateIds = [...groups.keys()].filter((id) => (groups.get(id)?.length ?? 0) > 1);
  duplicateIds.sort(compareStrings);
  const duplicateSet = new Set(duplicateIds);
  for (const id of duplicateIds) {
    const group = groups.get(id) ?? [];
    diagnostics.push(
      makeDiagnostic('DUPLICATE_CANDIDATE_ID', {
        candidateId: id,
        detail: `${group.length} candidates share candidateId '${id}'; all are rejected without merge.`,
      }),
    );
    for (const candidate of group) {
      omit(candidate.candidateId, 'DUPLICATE_CONFLICT', `${group.length} candidates share this candidateId`);
    }
  }

  // ---- Phase A: eligibility / relevance admission ------------------------
  const status = new Map<string, CandidateStatus>();
  const admissible: AdmissibleEntry[] = [];
  const canonicalPool: AdmissibleEntry[] = [];

  const sortedUniqueIds = [...groups.keys()].filter((id) => !duplicateSet.has(id)).sort(compareStrings);
  for (const id of sortedUniqueIds) {
    const candidate = groups.get(id)?.[0] as SelectionCandidate;
    status.set(id, 'ADMISSIBLE');

    if (candidate.kind === 'CANONICAL') {
      if (!policy.canonical.required) {
        omit(id, 'INELIGIBLE', `Task ${policy.task} defines no canonical conclusion source (${policy.canonical.sourceDescription ?? 'none'}).`);
        status.set(id, 'OMITTED');
        diagnostics.push(
          makeDiagnostic('CANONICAL_NOT_DEFINED_FOR_TASK', {
            candidateId: id,
            detail: `No canonical conclusion source defined for ${policy.task}.`,
          }),
        );
        continue;
      }
      // Canonical authority means an authoritative source, not immunity
      // from eligibility: an INELIGIBLE canonical is omitted before
      // canonical pooling, exactly like any other candidate.
      if (candidate.eligibility === 'INELIGIBLE') {
        const reasons = candidate.ineligibleReasons?.length
          ? ` (${candidate.ineligibleReasons.join('; ')})`
          : '';
        omit(id, 'INELIGIBLE', `Canonical candidate declared ineligible${reasons}.`);
        status.set(id, 'OMITTED');
        continue;
      }
      const entry: AdmissibleEntry = { candidate, effectiveRelevance: resolveRelevance(candidate, policy) };
      canonicalPool.push(entry);
      admissible.push(entry);
      continue;
    }

    if (policy.task === 'SELECTED_PERIOD_ANALYSIS' && !periodReferenceIsValid(candidate)) {
      omit(id, 'IRRELEVANT', 'Selected-period reference does not match the occurrence id; an identityKey-only bridge does not authorize period classification.');
      status.set(id, 'OMITTED');
      diagnostics.push(
        makeDiagnostic('SELECTED_PERIOD_REFERENCE_MISMATCH', {
          candidateId: id,
          detail: `Selected-period reference evidenceId '${candidate.periodReference?.evidenceId ?? '<missing>'}' does not match candidateId '${id}'.`,
        }),
      );
      continue;
    }

    if (candidate.eligibility === 'INELIGIBLE') {
      const reasons = candidate.ineligibleReasons?.length
        ? ` (${candidate.ineligibleReasons.join('; ')})`
        : '';
      omit(id, 'INELIGIBLE', `Candidate declared ineligible${reasons}.`);
      status.set(id, 'OMITTED');
      continue;
    }

    if (candidate.owner === undefined || !policy.permittedOwners.includes(candidate.owner)) {
      omit(id, 'INELIGIBLE', `Owner '${candidate.owner ?? '<missing>'}' is outside the permitted scope for ${policy.task}.`);
      status.set(id, 'OMITTED');
      continue;
    }

    const effectiveRelevance = resolveRelevance(candidate, policy);
    if (effectiveRelevance === 'IRRELEVANT') {
      omit(id, 'IRRELEVANT', 'Candidate declared irrelevant to the requested task.');
      status.set(id, 'OMITTED');
      continue;
    }

    admissible.push({ candidate, effectiveRelevance });
  }

  // ---- Phase B: canonical authority --------------------------------------
  // At most one canonical anchor per task. The canonical conclusion is an
  // authority anchor, not a rankable evidence item (DES-02A §5.3): extras are
  // rejected explicitly rather than silently dropped or outranked.
  let insufficient = false;
  if (policy.canonical.required) {
    if (canonicalPool.length === 0) {
      insufficient = true;
      diagnostics.push(
        makeDiagnostic('MISSING_REQUIRED_CANONICAL', {
          detail: `Task ${policy.task} requires a canonical conclusion (${policy.canonical.sourceDescription ?? 'unspecified source'}) but none was supplied.`,
        }),
      );
    } else {
      const compare = candidateComparator(policy);
      canonicalPool.sort(compare);
      const [chosen, ...extras] = canonicalPool;
      if (extras.length > 0) {
        diagnostics.push(
          makeDiagnostic('MULTIPLE_CANONICAL_CANDIDATES', {
            candidateId: chosen.candidate.candidateId,
            relatedCandidateIds: canonicalPool.map((e) => e.candidate.candidateId),
            detail: `Multiple CANONICAL candidates supplied; '${chosen.candidate.candidateId}' selected deterministically, extras rejected.`,
          }),
        );
        for (const extra of extras) {
          omit(extra.candidate.candidateId, 'INELIGIBLE', 'Only one canonical anchor is permitted per task.');
          status.set(extra.candidate.candidateId, 'OMITTED');
        }
        // Remove extras from the admissible pool.
        const extraIds = new Set(extras.map((e) => e.candidate.candidateId));
        for (let i = admissible.length - 1; i >= 0; i--) {
          if (extraIds.has(admissible[i].candidate.candidateId)) admissible.splice(i, 1);
        }
      }
    }
  }

  const admissibleById = new Map(admissible.map((e) => [e.candidate.candidateId, e]));

  // ---- Phase C: mandatory reservation set --------------------------------
  // Mandatory = chosen canonical + candidates flagged mandatory + the direct
  // REQUIRED/active-CONDITIONAL dependency targets of those seeds, expanded
  // exactly one level. No transitive closure (DES-02A §7 row 13): a mandatory
  // member's own dependencies are enforced by the normal dependency check,
  // and failure marks the result INSUFFICIENT because the member is mandatory.
  const mandatoryIds = new Set<string>();
  const seeds: SelectionCandidate[] = [];
  if (policy.canonical.required) {
    const canonicalEntry = canonicalPool.length
      ? [...canonicalPool].sort(candidateComparator(policy))[0]
      : undefined;
    if (canonicalEntry) {
      mandatoryIds.add(canonicalEntry.candidate.candidateId);
      seeds.push(canonicalEntry.candidate);
    }
  }
  for (const entry of admissible) {
    if (entry.candidate.mandatory === true) {
      mandatoryIds.add(entry.candidate.candidateId);
      seeds.push(entry.candidate);
    }
  }
  const isEffectivelyRequired = (dep: SelectionDependency) =>
    effectiveDependencyCategory(dep, policy) === 'REQUIRED';
  for (const seed of seeds) {
    for (const dep of seed.dependencies ?? []) {
      if (!isEffectivelyRequired(dep)) continue;
      const target = admissibleById.get(dep.targetCandidateId);
      if (target) mandatoryIds.add(target.candidate.candidateId);
      // Missing/inadmissible targets are not added here; the seed's own
      // dependency check below omits the seed, which is mandatory, so the
      // outcome becomes INSUFFICIENT.
    }
  }

  // ---- Phase D: deterministic bounded selection --------------------------
  const compare = candidateComparator(policy);
  const ordered = [...admissible].sort(compare);
  const mandatoryFirst = [
    ...ordered.filter((e) => mandatoryIds.has(e.candidate.candidateId)),
    ...ordered.filter((e) => !mandatoryIds.has(e.candidate.candidateId)),
  ];

  const selectedIds: string[] = [];
  const selectedSet = new Set<string>();
  const byteCache = new Map<string, number>();
  const sizeOf = (candidate: SelectionCandidate): number => {
    const cached = byteCache.get(candidate.candidateId);
    if (cached !== undefined) return cached;
    if (!measureBytes) return 0;
    const value = measureBytes(candidate);
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`measureBytes must return a finite non-negative number for candidate '${candidate.candidateId}'`);
    }
    byteCache.set(candidate.candidateId, value);
    return value;
  };
  let bytesUsed = 0;

  if (!measureBytes) {
    diagnostics.push(
      makeDiagnostic('BYTE_BUDGET_NOT_MEASURED', {
        detail: 'No measureBytes function supplied; the byte-budget dimension is not enforced. Exact 12 KiB enforcement is deferred to DES-02C.',
      }),
    );
  }

  // Selection-stage evaluation budget: only the first `maxCandidates`
  // admissible candidates in deterministic policy order are evaluated for
  // admission. Candidates beyond the bound are omitted with CAPACITY and
  // cannot be pulled in as dependency members either.
  //
  // Dependency-aware extension (one level, no transitive closure): direct
  // REQUIRED / active-CONDITIONAL targets of evaluated mandatory seeds are
  // evaluated even when they fall outside the first `maxCandidates` slice,
  // so an admissible dependency is never reported DEPENDENCY_UNSATISFIED
  // merely because of budget position. Each extended member is recorded
  // with EVALUATION_BUDGET_EXTENDED — it was evaluated for admission, not
  // admitted; its own dependency and capacity checks still apply. An
  // admissible target the extension cannot reach keeps
  // EVALUATION_BUDGET_EXCEEDED, reserved for the cannot-be-evaluated case.
  const evaluatedIds = new Set(
    mandatoryFirst.slice(0, capacity.maxCandidates).map((e) => e.candidate.candidateId),
  );
  const budgetExtensionSeeds = new Map<string, Set<string>>();
  for (const seed of seeds) {
    if (!evaluatedIds.has(seed.candidateId)) continue;
    for (const dep of seed.dependencies ?? []) {
      if (dep.targetCandidateId === seed.candidateId) continue;
      if (!isEffectivelyRequired(dep)) continue;
      const target = admissibleById.get(dep.targetCandidateId);
      if (target === undefined) continue;
      const targetId = target.candidate.candidateId;
      if (evaluatedIds.has(targetId)) continue;
      evaluatedIds.add(targetId);
      const seedIds = budgetExtensionSeeds.get(targetId) ?? new Set<string>();
      seedIds.add(seed.candidateId);
      budgetExtensionSeeds.set(targetId, seedIds);
    }
  }
  for (const targetId of [...budgetExtensionSeeds.keys()].sort(compareStrings)) {
    const seedIds = [...(budgetExtensionSeeds.get(targetId) ?? [])].sort(compareStrings);
    diagnostics.push(
      makeDiagnostic('EVALUATION_BUDGET_EXTENDED', {
        candidateId: targetId,
        relatedCandidateIds: seedIds,
        detail:
          `Admissible REQUIRED dependency '${targetId}' of evaluated mandatory seed(s) ` +
          `${seedIds.join(', ')} lies outside the first maxCandidates=${capacity.maxCandidates} ` +
          `evaluation slice; it is evaluated via the dependency-aware budget extension. ` +
          `Evaluation eligibility is not admission: '${targetId}' is still subject to its ` +
          `own dependency and capacity checks before selection.`,
      }),
    );
  }

  const selfDependencyReported = new Set<string>();
  const reportSelfDependency = (candidate: SelectionCandidate) => {
    if (selfDependencyReported.has(candidate.candidateId)) return;
    selfDependencyReported.add(candidate.candidateId);
    diagnostics.push(
      makeDiagnostic('SELF_DEPENDENCY', {
        candidateId: candidate.candidateId,
        detail: `Candidate '${candidate.candidateId}' declares a dependency on itself; the edge is ignored for sufficiency and does not block selection.`,
      }),
    );
  };

  /**
   * An atomic admission unit fits only if EVERY not-yet-selected member
   * fits together: each member consumes one maxSelected slot and its
   * measured bytes against the byte budget. Units are never partially
   * admitted.
   */
  const unitFits = (members: readonly AdmissibleEntry[]): boolean => {
    let added = 0;
    let addedBytes = 0;
    for (const member of members) {
      if (selectedSet.has(member.candidate.candidateId)) continue;
      added += 1;
      addedBytes += sizeOf(member.candidate);
    }
    if (added === 0) return true;
    const projected = selectedIds.length + added;
    return (
      projected <= capacity.maxSelected &&
      (!measureBytes || bytesUsed + addedBytes <= (capacity.byteBudget ?? DEFAULT_BYTE_BUDGET))
    );
  };

  const admitUnit = (members: readonly AdmissibleEntry[]): void => {
    for (const member of members) {
      const id = member.candidate.candidateId;
      if (selectedSet.has(id)) continue;
      selectedSet.add(id);
      selectedIds.push(id);
      status.set(id, 'SELECTED');
      bytesUsed += sizeOf(member.candidate);
    }
  };

  const omitCandidate = (
    candidate: SelectionCandidate,
    reason: SelectionOmissionReason,
    detail?: string,
  ) => {
    omit(candidate.candidateId, reason, detail);
    status.set(candidate.candidateId, 'OMITTED');
    if (mandatoryIds.has(candidate.candidateId)) insufficient = true;
  };

  /**
   * A dependency target may join the parent's atomic admission unit only
   * when its own REQUIRED/active-CONDITIONAL and UNKNOWN dependencies are
   * already satisfied by the current selection, the parent itself, or
   * another member of the same unit. This is deliberately single-level:
   * it is not transitive closure (DES-02A §7 row 13). Deeper chains must be
   * satisfied by policy ordering or fail with a typed omission.
   */
  const canPullDirectly = (
    entry: AdmissibleEntry,
    availableIds: ReadonlySet<string>,
  ): boolean => {
    for (const dep of entry.candidate.dependencies ?? []) {
      if (dep.targetCandidateId === entry.candidate.candidateId) {
        reportSelfDependency(entry.candidate);
        continue;
      }
      const category = effectiveDependencyCategory(dep, policy);
      if (category === 'OPTIONAL') continue;
      if (!availableIds.has(dep.targetCandidateId)) return false;
    }
    return true;
  };

  /**
   * Cycle detection over the proposed admission unit's non-OPTIONAL edges
   * (REQUIRED, active-CONDITIONAL — which resolve to REQUIRED — and
   * UNKNOWN, which impose the same availability constraint inside a unit).
   * Self-dependencies are excluded: they are ignored for sufficiency.
   * Edges to already-selected candidates cannot close a cycle — a selected
   * member's own dependencies were satisfied when it was admitted — so
   * only unit members are nodes. Returns the sorted member ids of one
   * detected cycle, or null.
   */
  const findUnitCycle = (unitEntries: readonly AdmissibleEntry[]): string[] | null => {
    const unitIds = new Set(unitEntries.map((e) => e.candidate.candidateId));
    const adjacency = new Map<string, string[]>();
    for (const e of unitEntries) {
      const id = e.candidate.candidateId;
      const targets = new Set<string>();
      for (const dep of e.candidate.dependencies ?? []) {
        if (dep.targetCandidateId === id) continue;
        if (effectiveDependencyCategory(dep, policy) === 'OPTIONAL') continue;
        if (unitIds.has(dep.targetCandidateId)) targets.add(dep.targetCandidateId);
      }
      adjacency.set(id, [...targets].sort(compareStrings));
    }
    const state = new Map<string, 'VISITING' | 'DONE'>();
    const stack: string[] = [];
    let cycle: string[] | null = null;
    const visit = (id: string): void => {
      if (cycle !== null) return;
      state.set(id, 'VISITING');
      stack.push(id);
      for (const target of adjacency.get(id) ?? []) {
        const s = state.get(target);
        if (s === 'VISITING') {
          cycle = [...new Set(stack.slice(stack.indexOf(target)))].sort(compareStrings);
          return;
        }
        if (s === undefined) visit(target);
        if (cycle !== null) return;
      }
      stack.pop();
      state.set(id, 'DONE');
    };
    for (const id of [...unitIds].sort(compareStrings)) {
      if (!state.has(id)) visit(id);
      if (cycle !== null) break;
    }
    return cycle;
  };

  for (const entry of mandatoryFirst) {
    const candidate = entry.candidate;
    if (!evaluatedIds.has(candidate.candidateId)) {
      const detail = `Candidate exceeds the selection evaluation budget (maxCandidates=${capacity.maxCandidates}); it is not evaluated for admission.`;
      omitCandidate(candidate, 'CAPACITY', detail);
      diagnostics.push(makeDiagnostic('CAPACITY_EXCEEDED', { candidateId: candidate.candidateId, detail }));
      continue;
    }
    if (selectedSet.has(candidate.candidateId)) continue;

    // Dependency enforcement: collect the direct REQUIRED/active-
    // CONDITIONAL targets that are not yet selected as pull-in candidates
    // for this candidate's atomic admission unit.
    const missingRequired = new Map<string, SelectionDependencyKind>();
    const budgetBlocked = new Map<string, SelectionDependencyKind>();
    let blockedReason: 'DEPENDENCY_UNSATISFIED' | 'UNKNOWN_DEPENDENCY' | 'CAPACITY' | null = null;
    let blockedDetail: string | undefined;
    const pullCandidates = new Map<string, { entry: AdmissibleEntry; kind: SelectionDependencyKind }>();
    for (const dep of candidate.dependencies ?? []) {
      if (dep.targetCandidateId === candidate.candidateId) {
        // Self-dependencies are a defined validation outcome: recorded via
        // SELF_DEPENDENCY diagnostic, ignored for sufficiency, non-blocking.
        reportSelfDependency(candidate);
        continue;
      }
      const category = effectiveDependencyCategory(dep, policy);
      if (category === 'OPTIONAL') continue;
      const targetId = dep.targetCandidateId;
      if (selectedSet.has(targetId) || pullCandidates.has(targetId)) continue;
      if (category === 'UNKNOWN') {
        blockedReason = 'UNKNOWN_DEPENDENCY';
        blockedDetail =
          dep.category === 'CONDITIONAL' && dep.condition === undefined
            ? `Dependency '${targetId}' is CONDITIONAL without a condition token; unresolved condition semantics are treated as UNKNOWN and the target is not selected.`
            : `Dependency '${targetId}' has UNKNOWN category and is not selected; it is not treated as satisfied.`;
        break;
      }
      // REQUIRED (including active CONDITIONAL).
      const targetEntry = admissibleById.get(targetId);
      if (targetEntry !== undefined && status.get(targetId) === 'ADMISSIBLE') {
        if (evaluatedIds.has(targetId)) {
          pullCandidates.set(targetId, {
            entry: targetEntry,
            kind: dep.dependencyKind ?? 'GENERIC',
          });
        } else if (!budgetBlocked.has(targetId)) {
          // Admissible but outside the evaluation budget and unreachable
          // by the one-level extension: a capacity failure
          // (EVALUATION_BUDGET_EXCEEDED), never DEPENDENCY_UNSATISFIED —
          // the target exists and is eligible, it simply cannot be
          // evaluated for admission under the budget policy.
          budgetBlocked.set(targetId, dep.dependencyKind ?? 'GENERIC');
        }
        continue;
      }
      if (!missingRequired.has(targetId)) {
        missingRequired.set(targetId, dep.dependencyKind ?? 'GENERIC');
      }
    }

    // Single-level pull-in sufficiency: every pulled member's own
    // non-OPTIONAL dependencies must be satisfied by the current selection,
    // the candidate itself, or another member of this same unit. Members
    // that fail are moved to missingRequired; the fixpoint keeps the check
    // independent of dependency declaration order and prevents partial
    // pull-ins within the unit.
    if (blockedReason === null && pullCandidates.size > 0) {
      let changed = true;
      while (changed) {
        changed = false;
        const availableIds = new Set<string>([
          ...selectedSet,
          candidate.candidateId,
          ...pullCandidates.keys(),
        ]);
        for (const [targetId, pull] of [...pullCandidates]) {
          if (canPullDirectly(pull.entry, availableIds)) continue;
          pullCandidates.delete(targetId);
          if (!missingRequired.has(targetId)) {
            missingRequired.set(targetId, pull.kind);
          }
          changed = true;
        }
      }
    }

    // Cycle rejection: a cyclic REQUIRED/UNKNOWN component wholly inside
    // the proposed unit would let members satisfy each other through the
    // fixpoint with no selected foundation. Rejected by default; a policy
    // may permit cycles via dependencies.allowCyclicDependencies.
    if (
      blockedReason === null &&
      pullCandidates.size > 0 &&
      policy.dependencies.allowCyclicDependencies !== true
    ) {
      const cycle = findUnitCycle([entry, ...[...pullCandidates.values()].map((p) => p.entry)]);
      if (cycle !== null) {
        const detail =
          `Admission unit for '${candidate.candidateId}' contains a cyclic dependency ` +
          `among members [${cycle.join(', ')}]; cyclic REQUIRED/UNKNOWN components are ` +
          `rejected by default (dependencies.allowCyclicDependencies opts out).`;
        omitCandidate(candidate, 'CYCLIC_DEPENDENCY', detail);
        diagnostics.push(
          makeDiagnostic('CYCLIC_DEPENDENCY', {
            candidateId: candidate.candidateId,
            relatedCandidateIds: cycle,
            detail,
          }),
        );
        continue;
      }
    }

    if (blockedReason === null && missingRequired.size > 0) {
      blockedReason = 'DEPENDENCY_UNSATISFIED';
      const sortedMissing = [...missingRequired.entries()].sort(([a], [b]) => compareStrings(a, b));
      blockedDetail = `Required dependencies not selected: ${sortedMissing
        .map(([id, kind]) => `${id} [${kind}]`)
        .join(', ')}.`;
    }
    const budgetBlockedIds = [...budgetBlocked.keys()].sort(compareStrings);
    if (blockedReason === null && budgetBlockedIds.length > 0) {
      // Admissible targets outside the evaluation budget are a capacity
      // failure, never DEPENDENCY_UNSATISFIED.
      blockedReason = 'CAPACITY';
      blockedDetail =
        `Required dependencies admissible but outside the selection evaluation budget ` +
        `(maxCandidates=${capacity.maxCandidates}) and unreachable by the one-level ` +
        `extension policy: ${budgetBlockedIds.join(', ')}. They cannot be evaluated ` +
        `for admission — a budget limitation, not missing evidence — so they cannot ` +
        `join the admission unit.`;
    }
    if (blockedReason !== null) {
      const isBudgetBlock = blockedReason === 'CAPACITY';
      const related =
        blockedReason === 'DEPENDENCY_UNSATISFIED'
          ? [...missingRequired.keys()].sort(compareStrings)
          : isBudgetBlock
            ? budgetBlockedIds
            : undefined;
      omitCandidate(candidate, blockedReason, blockedDetail);
      diagnostics.push(
        makeDiagnostic(blockedReason === 'CAPACITY' ? 'EVALUATION_BUDGET_EXCEEDED' : blockedReason, {
          candidateId: candidate.candidateId,
          ...(related !== undefined && related.length > 0 ? { relatedCandidateIds: related } : {}),
          detail: blockedDetail,
        }),
      );
      if (!isBudgetBlock && budgetBlockedIds.length > 0) {
        diagnostics.push(
          makeDiagnostic('EVALUATION_BUDGET_EXCEEDED', {
            candidateId: candidate.candidateId,
            relatedCandidateIds: budgetBlockedIds,
            detail:
              `Required dependencies admissible but outside the selection evaluation budget ` +
              `(maxCandidates=${capacity.maxCandidates}) and unreachable by the one-level ` +
              `extension policy: ${budgetBlockedIds.join(', ')}.`,
          }),
        );
      }
      continue;
    }

    // Atomic admission: the candidate plus its pulled dependency members
    // are admitted together or rejected together — never partially. A
    // rejected mandatory member yields INSUFFICIENT via omitCandidate.
    const unitMembers = [
      ...[...pullCandidates.values()].map((p) => p.entry).sort(compare),
      entry,
    ];
    if (!unitFits(unitMembers)) {
      const memberIds = unitMembers
        .slice(0, -1)
        .map((m) => m.candidate.candidateId)
        .sort(compareStrings);
      const detail =
        `Atomic admission unit for '${candidate.candidateId}'` +
        (memberIds.length > 0 ? ` (with required dependencies ${memberIds.join(', ')})` : '') +
        ` exceeds selection-stage capacity (maxSelected=${capacity.maxSelected}` +
        `${measureBytes ? `, bytes<=${capacity.byteBudget ?? DEFAULT_BYTE_BUDGET}` : ''}); no partial selection was made.`;
      omitCandidate(candidate, 'CAPACITY', detail);
      diagnostics.push(
        makeDiagnostic('CAPACITY_EXCEEDED', {
          candidateId: candidate.candidateId,
          ...(memberIds.length > 0 ? { relatedCandidateIds: memberIds } : {}),
          detail,
        }),
      );
      continue;
    }
    admitUnit(unitMembers);
  }

  // Any admissible candidate never visited (cannot happen — the loop covers
  // all) or left ADMISSIBLE without omission is a defect; guard anyway.
  for (const entry of admissible) {
    const id = entry.candidate.candidateId;
    if (status.get(id) === 'ADMISSIBLE') {
      omitCandidate(entry.candidate, 'CAPACITY', 'Unreachable: candidate was not evaluated.');
    }
  }

  // ---- Phase E: deterministic output ordering ----------------------------
  // Audit annotation: every diagnostic that names a candidate records
  // whether it was ADMITTED, EVALUATED-but-omitted, or never evaluated —
  // evaluation eligibility is not successful selection, so the diagnostic
  // stream alone reveals the evaluated/admitted/blocked distinction.
  const annotatedDiagnostics: SelectionDiagnostic[] = diagnostics.map((d) => {
    if (d.candidateId === undefined) return d;
    const candidateStatus =
      selectedSet.has(d.candidateId)
        ? 'ADMITTED'
        : evaluatedIds.has(d.candidateId)
          ? 'EVALUATED'
          : 'NOT_EVALUATED';
    return { ...d, candidateStatus };
  });
  omissions.sort((a, b) => compareStrings(a.candidateId, b.candidateId) || compareStrings(a.reason, b.reason));
  annotatedDiagnostics.sort(
    (a, b) =>
      compareStrings(a.code, b.code) ||
      compareStrings(a.candidateId ?? '', b.candidateId ?? '') ||
      compareStrings(a.detail ?? '', b.detail ?? ''),
  );

  // PARTIAL means a valid package was selected but eligible candidates were
  // omitted for dependency/capacity/unknown-dependency reasons. Rejections
  // that never entered the eligible pool (INELIGIBLE, IRRELEVANT,
  // DUPLICATE_CONFLICT) do not downgrade completeness (DES-02A §5.5).
  const outcome = insufficient
    ? 'INSUFFICIENT'
    : omissions.some((o) => !PRE_POOL_REJECTION_REASONS.has(o.reason))
      ? 'PARTIAL'
      : 'COMPLETE';

  return {
    outcome,
    policyVersion: policy.policyVersion,
    selectedIds,
    omissions,
    diagnostics: annotatedDiagnostics,
  };
}
