import { getSelectionPolicy } from './selectionPolicy';
import {
  candidateComparator,
  compareStrings,
  makeDiagnostic,
  makeOmission,
} from './selectionDiagnostics';
import {
  DEFAULT_BYTE_BUDGET,
  DEFAULT_MAX_CHOICES,
  DEFAULT_MAX_SELECTED_CLAIMS,
  type SelectionCapacity,
  type SelectionCandidate,
  type SelectionDependency,
  type SelectionDependencyCategory,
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
 *   be pulled in directly; the pull-in itself performs no further pull-ins.
 * - UNKNOWN dependencies are never silently treated as satisfied.
 * - Duplicate candidateIds are rejected explicitly; nothing is merged.
 * - Outcome is COMPLETE | PARTIAL | INSUFFICIENT for graph-selection
 *   completeness only — never provider completeness. INSUFFICIENT is never
 *   downgraded to PARTIAL.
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
    maxSelectedClaims: capacity?.maxSelectedClaims ?? DEFAULT_MAX_SELECTED_CLAIMS,
    maxChoices: capacity?.maxChoices ?? DEFAULT_MAX_CHOICES,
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
    return dependency.condition !== undefined &&
      policy.dependencies.activeConditions.includes(dependency.condition)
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
  const candidateById = new Map<string, SelectionCandidate>();
  const status = new Map<string, CandidateStatus>();
  const admissible: AdmissibleEntry[] = [];
  const canonicalPool: AdmissibleEntry[] = [];

  const sortedUniqueIds = [...groups.keys()].filter((id) => !duplicateSet.has(id)).sort(compareStrings);
  for (const id of sortedUniqueIds) {
    const candidate = groups.get(id)?.[0] as SelectionCandidate;
    candidateById.set(id, candidate);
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

  const fitsCapacity = (extraBytes: number): boolean =>
    selectedIds.length + 1 <= capacity.maxSelectedClaims &&
    selectedIds.length + 1 <= capacity.maxChoices &&
    (!measureBytes || bytesUsed + extraBytes <= (capacity.byteBudget ?? DEFAULT_BYTE_BUDGET));

  const trySelect = (entry: AdmissibleEntry): boolean => {
    const candidate = entry.candidate;
    if (selectedSet.has(candidate.candidateId)) return true;
    const bytes = sizeOf(candidate);
    if (!fitsCapacity(bytes)) return false;
    selectedSet.add(candidate.candidateId);
    selectedIds.push(candidate.candidateId);
    status.set(candidate.candidateId, 'SELECTED');
    bytesUsed += bytes;
    return true;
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
   * A dependency target may be pulled in directly only when its own
   * REQUIRED/active-CONDITIONAL and UNKNOWN dependencies are already
   * satisfied by the current selection. This is deliberately single-level:
   * it is not transitive closure (DES-02A §7 row 13). Deeper chains must be
   * satisfied by policy ordering or fail with a typed omission.
   */
  const canPullDirectly = (entry: AdmissibleEntry): boolean => {
    for (const dep of entry.candidate.dependencies ?? []) {
      if (dep.targetCandidateId === entry.candidate.candidateId) continue;
      const category = effectiveDependencyCategory(dep, policy);
      if (category === 'OPTIONAL') continue;
      if (!selectedSet.has(dep.targetCandidateId)) return false;
    }
    return true;
  };

  for (const entry of mandatoryFirst) {
    const candidate = entry.candidate;
    if (selectedSet.has(candidate.candidateId)) continue;

    // Dependency enforcement.
    const missingRequired: string[] = [];
    let blockedReason: SelectionOmissionReason | null = null;
    let blockedDetail: string | undefined;
    for (const dep of candidate.dependencies ?? []) {
      if (dep.targetCandidateId === candidate.candidateId) continue;
      const category = effectiveDependencyCategory(dep, policy);
      if (category === 'OPTIONAL') continue;
      const targetId = dep.targetCandidateId;
      if (selectedSet.has(targetId)) continue;
      if (category === 'UNKNOWN') {
        blockedReason = 'UNKNOWN_DEPENDENCY';
        blockedDetail = `Dependency '${targetId}' has UNKNOWN category and is not selected; it is not treated as satisfied.`;
        break;
      }
      // REQUIRED (including active CONDITIONAL).
      const target = candidateById.get(targetId);
      const targetEntry = admissibleById.get(targetId);
      const targetStatus = status.get(targetId);
      if (
        target &&
        targetEntry &&
        targetStatus === 'ADMISSIBLE' &&
        canPullDirectly(targetEntry) &&
        trySelect(targetEntry)
      ) {
        continue;
      }
      missingRequired.push(targetId);
    }
    if (blockedReason === null && missingRequired.length > 0) {
      blockedReason = 'DEPENDENCY_UNSATISFIED';
      blockedDetail = `Required dependencies not selected: ${[...missingRequired].sort(compareStrings).join(', ')}.`;
    }
    if (blockedReason !== null) {
      const related = blockedReason === 'DEPENDENCY_UNSATISFIED' ? [...missingRequired].sort(compareStrings) : undefined;
      omitCandidate(candidate, blockedReason, blockedDetail);
      diagnostics.push(
        makeDiagnostic(blockedReason, {
          candidateId: candidate.candidateId,
          ...(related ? { relatedCandidateIds: related } : {}),
          detail: blockedDetail,
        }),
      );
      continue;
    }

    // Capacity enforcement.
    if (!fitsCapacity(sizeOf(candidate))) {
      const detail = `Candidate exceeds selection capacity (claims<=${capacity.maxSelectedClaims}, choices<=${capacity.maxChoices}${measureBytes ? `, bytes<=${capacity.byteBudget ?? DEFAULT_BYTE_BUDGET}` : ''}).`;
      omitCandidate(candidate, 'CAPACITY', detail);
      diagnostics.push(makeDiagnostic('CAPACITY_EXCEEDED', { candidateId: candidate.candidateId, detail }));
      continue;
    }
    trySelect(entry);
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
  omissions.sort((a, b) => compareStrings(a.candidateId, b.candidateId) || compareStrings(a.reason, b.reason));
  diagnostics.sort(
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
    diagnostics,
  };
}
