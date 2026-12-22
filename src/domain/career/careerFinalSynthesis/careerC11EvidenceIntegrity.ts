import { UNRESOLVED_IDENTITY_SENTINEL } from '../../interpretation/DomainEvidence';

/**
 * Explicit C11 evidence-reference resolution contract.
 *
 * - `NO_EVIDENCE_REFERENCED`: the synthesis referenced no canonical evidence
 *   identities at all. Reference completeness is not applicable; `complete`
 *   remains `false` because the absence of references is not evidence of
 *   completeness.
 * - `INCOMPLETE_REFERENCES`: at least one reference was made but could not be
 *   resolved exactly once — it is unresolved, malformed, or duplicated.
 * - `RESOLVED`: every referenced identity resolved to a produced canonical
 *   identity exactly once. This is the only state where `complete` is `true`.
 */
export type CareerC11ReferenceState =
  | 'NO_EVIDENCE_REFERENCED'
  | 'INCOMPLETE_REFERENCES'
  | 'RESOLVED';

export interface CareerC11EvidenceIntegrity {
  readonly referencedIdentities: readonly string[];
  readonly resolvedIdentities: readonly string[];
  readonly unresolvedIds: readonly string[];
  readonly duplicateIds: readonly string[];
  /** Raw reference values preserved verbatim; `null` denotes a non-string input. */
  readonly malformedIds: readonly (string | null)[];
  readonly referenceState: CareerC11ReferenceState;
  readonly complete: boolean;
}

/**
 * Canonical C11 reference format: a single non-empty token containing no
 * whitespace. Identity keys are producer-emitted semantic identifiers; any
 * whitespace — including leading/trailing padding such as `" id "` — means the
 * reference was not produced in canonical form and is diagnosed as malformed
 * rather than silently trimmed into a match.
 */
const CANONICAL_REFERENCE_FORMAT = /^\S+$/;

function isCanonicalReference(raw: unknown): raw is string {
  return typeof raw === 'string'
    && CANONICAL_REFERENCE_FORMAT.test(raw)
    && raw !== UNRESOLVED_IDENTITY_SENTINEL;
}

function compareDiagnosticValues(a: string | null, b: string | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}

/**
 * Resolve C11 citations against mapped semantic identities only, never
 * occurrence IDs. Non-string, empty, whitespace-padded, whitespace-containing,
 * and sentinel references are recorded verbatim in `malformedIds`; they are
 * never trimmed or coerced into matches. `complete` is `true` only when
 * `referenceState` is `RESOLVED`.
 */
export function validateCareerC11EvidenceIntegrity(
  references: readonly unknown[],
  availableIdentities: readonly string[]
): CareerC11EvidenceIntegrity {
  const available = new Set(availableIdentities.map(id => id.trim()));
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  const malformed: (string | null)[] = [];
  for (const raw of references) {
    if (!isCanonicalReference(raw)) {
      malformed.push(typeof raw === 'string' ? raw : null);
    } else if (seen.has(raw)) {
      duplicates.add(raw);
    } else {
      seen.add(raw);
    }
  }
  const referencedIdentities = Object.freeze([...seen].sort());
  const resolvedIdentities = Object.freeze(referencedIdentities.filter(id => available.has(id)));
  const unresolvedIds = Object.freeze(referencedIdentities.filter(id => !available.has(id)));
  const duplicateIds = Object.freeze([...duplicates].sort());
  const malformedIds = Object.freeze(malformed.sort(compareDiagnosticValues));
  const referenceState: CareerC11ReferenceState =
    referencedIdentities.length === 0
      ? 'NO_EVIDENCE_REFERENCED'
      : unresolvedIds.length > 0 || malformedIds.length > 0 || duplicates.size > 0
        ? 'INCOMPLETE_REFERENCES'
        : 'RESOLVED';
  return Object.freeze({
    referencedIdentities,
    resolvedIdentities,
    unresolvedIds,
    duplicateIds,
    malformedIds,
    referenceState,
    complete: referenceState === 'RESOLVED'
  });
}
