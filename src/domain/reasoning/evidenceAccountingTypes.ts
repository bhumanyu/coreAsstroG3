/**
 * One semantic fact and its original occurrence IDs, never upstream links or
 * rule IDs.
 *
 * This is PER-IDENTITY occurrence accounting: each record accounts the
 * occurrences of exactly ONE semantic identity (`identityKey`). It is not a
 * global evidence index — aggregating or comparing across identities is the
 * caller's responsibility.
 */
export interface CanonicalEvidenceAccounting {
  readonly identityKey: string;
  readonly sourceIds: readonly string[];
  readonly occurrenceCount: number;
}

/**
 * Project an already validated identity group without regrouping or rescoring it.
 *
 * Preconditions (adapter-boundary contract):
 * - `identityKey` must be a non-empty canonical identity.
 * - Every occurrence ID must be a non-empty string and unique within this call;
 *   duplicates are rejected rather than silently deduplicated.
 * - Occurrence IDs must additionally be unique ACROSS all accounting records
 *   produced for the same evidence graph: one original occurrence may be
 *   accounted to exactly one semantic identity. Overlapping aggregates
 *   double-count evidence; enforce this at the boundary with
 *   {@link assertUniqueAccountingSourceIds}.
 */
export function accountEvidence(
  identityKey: string,
  occurrences: Iterable<string>
): CanonicalEvidenceAccounting {
  if (typeof identityKey !== 'string' || identityKey.trim().length === 0) {
    throw new Error('accountEvidence requires a non-empty identityKey');
  }
  const seen = new Set<string>();
  const sourceIds: string[] = [];
  for (const occurrence of occurrences) {
    if (typeof occurrence !== 'string' || occurrence.trim().length === 0) {
      throw new Error(`accountEvidence occurrence ID must be non-empty for identityKey "${identityKey}"`);
    }
    if (seen.has(occurrence)) {
      throw new Error(`accountEvidence duplicate occurrence ID "${occurrence}" for identityKey "${identityKey}"`);
    }
    seen.add(occurrence);
    sourceIds.push(occurrence);
  }
  const sorted = Object.freeze(sourceIds.sort((a, b) => a.localeCompare(b)));
  return Object.freeze({ identityKey, sourceIds: sorted, occurrenceCount: sorted.length });
}

/**
 * Enforces the global uniqueness precondition of {@link CanonicalEvidenceAccounting}:
 * each original occurrence ID may appear in the accounting of exactly one
 * semantic identity. Overlapping aggregates indicate an upstream grouping
 * defect and must fail at the adapter boundary rather than silently
 * double-count evidence.
 *
 * @throws Error naming the first duplicated occurrence ID and the identities
 *         that claim it.
 */
export function assertUniqueAccountingSourceIds(
  accounting: readonly CanonicalEvidenceAccounting[]
): void {
  const ownerByOccurrence = new Map<string, string>();
  for (const record of accounting) {
    for (const occurrenceId of record.sourceIds) {
      const existing = ownerByOccurrence.get(occurrenceId);
      if (existing !== undefined && existing !== record.identityKey) {
        throw new Error(
          `Evidence occurrence "${occurrenceId}" is accounted to multiple semantic identities: "${existing}" and "${record.identityKey}"`
        );
      }
      ownerByOccurrence.set(occurrenceId, record.identityKey);
    }
  }
}

/** Observed classifications for one fact. Disagreement does not override the merge policy. */
export interface EvidenceClassificationConflict {
  readonly identityKey: string;
  readonly field: 'direction' | 'strength' | 'polarity';
  readonly classifications: readonly Readonly<{ occurrenceId: string; value: string }>[];
}

/** Preserve differing classifications in stable occurrence order for diagnostics. */
export function classificationConflicts<T>(
  identityKey: string,
  group: readonly T[],
  field: EvidenceClassificationConflict['field'],
  id: (item: T) => string,
  classify: (item: T) => string
): readonly EvidenceClassificationConflict[] {
  if (group.length < 2 || group.every(item => classify(item) === classify(group[0]))) {
    return Object.freeze([]);
  }
  const classifications = group.map(item => Object.freeze({
    occurrenceId: id(item), value: classify(item)
  })).sort((a, b) => a.occurrenceId.localeCompare(b.occurrenceId));
  return Object.freeze([Object.freeze({
    identityKey, field, classifications: Object.freeze(classifications)
  })]);
}
