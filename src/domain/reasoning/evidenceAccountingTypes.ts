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
