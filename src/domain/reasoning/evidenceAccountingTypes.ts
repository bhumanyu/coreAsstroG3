/** One semantic fact and its original occurrence IDs, never upstream links or rule IDs. */
export interface CanonicalEvidenceAccounting {
  readonly identityKey: string;
  readonly sourceIds: readonly string[];
  readonly occurrenceCount: number;
}

/** Project an already validated identity group without regrouping or rescoring it. */
export function accountEvidence(
  identityKey: string,
  occurrences: Iterable<string>
): CanonicalEvidenceAccounting {
  const sourceIds = Object.freeze(Array.from(occurrences).sort((a, b) => a.localeCompare(b)));
  return Object.freeze({ identityKey, sourceIds, occurrenceCount: sourceIds.length });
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
