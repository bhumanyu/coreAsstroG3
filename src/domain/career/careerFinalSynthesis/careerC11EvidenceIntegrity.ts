import { UNRESOLVED_IDENTITY_SENTINEL } from '../../interpretation/DomainEvidence';

export interface CareerC11EvidenceIntegrity {
  readonly referencedIdentities: readonly string[];
  readonly resolvedIdentities: readonly string[];
  readonly unresolvedIds: readonly string[];
  readonly duplicateIds: readonly string[];
  /** Null denotes a non-string input. Invalid strings are kept for diagnostics only. */
  readonly malformedIds: readonly (string | null)[];
  readonly complete: boolean;
}

/** Resolve C11 citations against mapped semantic identities only, never occurrence IDs. */
export function validateCareerC11EvidenceIntegrity(
  references: readonly unknown[],
  availableIdentities: readonly string[]
): CareerC11EvidenceIntegrity {
  const available = new Set(availableIdentities.map(id => id.trim()));
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const malformed: (string | null)[] = [];
  for (const raw of references) {
    const id = typeof raw === 'string' ? raw.trim() : '';
    if (!id || id === UNRESOLVED_IDENTITY_SENTINEL) {
      malformed.push(typeof raw === 'string' ? raw : null);
    } else if (seen.has(id)) {
      duplicates.add(id);
    } else {
      seen.add(id);
    }
  }
  const referencedIdentities = Object.freeze([...seen].sort());
  const resolvedIdentities = Object.freeze(referencedIdentities.filter(id => available.has(id)));
  const unresolvedIds = Object.freeze(referencedIdentities.filter(id => !available.has(id)));
  return Object.freeze({
    referencedIdentities, resolvedIdentities, unresolvedIds,
    duplicateIds: Object.freeze([...duplicates].sort()),
    malformedIds: Object.freeze(malformed.sort((a, b) =>
      a === b ? 0 : a === null ? -1 : b === null ? 1 : a < b ? -1 : 1
    )),
    complete: resolvedIdentities.length > 0 && !unresolvedIds.length && !malformed.length && !duplicates.size
  });
}
