import type { EvidenceSourceType } from '../evidence';
import type {
  DomainId,
  EvidencePhase,
  EvidencePolarity,
  EvidenceRole,
  EvidenceSource,
  EvidenceStrength
} from './DomainInterpretationTypes';
import type { Planet } from '../../types';
import type { EvidenceProvenance } from '../careerWealth/provenance';

/**
 * Sentinel value returned by resolveSemanticIdentity when both identityKey and id are empty/whitespace.
 *
 * This sentinel signals that the evidence has no resolvable semantic identity and must be treated
 * as a failure signal (DEGRADED traceability) by consumers. All call sites that project resolved IDs
 * must filter this sentinel to prevent invalid evidence from appearing traceable via a shared token.
 *
 * The sentinel is kept private to the identity boundary (DomainEvidence.ts) and exported only for
 * use by consumers that project resolved identities. It should never be used as a valid identity.
 *
 * ENFORCEMENT STATE:
 * All output boundaries that project resolved IDs now filter this sentinel:
 * - domainTimingAdapter.ts: filters in mapPeriodToCanonicalEvidenceIds (line 72)
 * - careerTrajectoryEngine.ts: filters by checking against evidenceIdentitySet (lines 219-220, 274-276)
 * - canonicalCareerEvidenceMapper.ts: filters in sortCanonicalEvidence and validateAgainstFinalSynthesis
 *
 * For new code at output boundaries, prefer tryResolveSemanticIdentity which returns null for
 * unresolved evidence, providing type-level discrimination.
 *
 * Note: careerFinalSynthesisIntegration.ts does NOT use resolveSemanticIdentity; it has inline
 * logic for WeightedReasoningEvidence (different field structure: identityKey + evidenceId).
 */
export const UNRESOLVED_IDENTITY_SENTINEL = '__UNRESOLVED_IDENTITY__' as const;

export interface DomainEvidence {
  readonly id: string;
  readonly sourceType: EvidenceSourceType;
  readonly domain: DomainId;
  readonly role: EvidenceRole;
  readonly phase: EvidencePhase;
  readonly source: EvidenceSource;
  readonly statement: string;
  readonly polarity: EvidencePolarity;
  readonly strength: EvidenceStrength;
  /** Original producer strength before evidence-strength projection; provenance only. */
  readonly sourceStrength?: string;
  /** Distinct source strengths retained when semantic dedup merges unlike source values. */
  readonly sourceStrengths?: readonly string[];
  readonly priority: number;
  readonly ruleId?: string;
  /** Exact upstream chart/source record reference when supplied by the producer. */
  readonly sourceRecordId?: string;
  readonly relatedEvidenceIds: readonly string[];
  /**
   * Canonical semantic identities of root facts this occurrence depends on.
   * These are identityKey values, never occurrence IDs or producer source IDs.
   * Empty/absent means this evidence is itself a root or has no declared root links.
   */
  readonly rootEvidenceIds?: readonly string[];
  readonly notes?: string;
  readonly provenance?: EvidenceProvenance;
  readonly timing?: {
    readonly period: 'MD' | 'AD' | 'PD';
    readonly level?: 'MD' | 'AD' | 'PD';
    readonly planet?: Planet;
  };
  readonly evidenceFamily?: string;
  readonly dimension?: 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION';
  readonly planet?: Planet;
  readonly house?: number;
  readonly identityKey?: string;
  /**
   * Manifestation rule IDs this evidence matches for manifestation synthesis.
   * This is separate from ruleId to preserve the canonical ruleId for provenance
   * while still supporting legacy manifestation rule matching.
   */
  readonly manifestationRuleIds?: readonly string[];
}

/**
 * Resolves the semantic identity of a DomainEvidence.
 *
 * Returns the semantic identity key (identityKey) when present and non-empty (after trimming),
 * falling back to the occurrence ID (id) when identityKey is absent, empty, or whitespace-only.
 * This enables cross-layer evidence matching where multiple occurrences of the same semantic fact
 * should resolve to a single identity.
 *
 * If both identityKey and id are empty/whitespace, returns UNRESOLVED_IDENTITY_SENTINEL
 * that consumers must treat as a failure signal (DEGRADED traceability) rather than a valid ID.
 * This prevents invalid evidence from appearing traceable via a shared token.
 *
 * The sentinel string itself is rejected as an invalid user-supplied identity (reserved).
 *
 * @param evidence - The DomainEvidence to resolve
 * @returns The semantic identity (trimmed identityKey if non-empty and not the sentinel, otherwise trimmed id if non-empty and not the sentinel, otherwise UNRESOLVED_IDENTITY_SENTINEL)
 */
export function resolveSemanticIdentity(e: DomainEvidence): string {
  const trimmedIdentityKey = e.identityKey?.trim();
  if (trimmedIdentityKey && trimmedIdentityKey.length > 0 && trimmedIdentityKey !== UNRESOLVED_IDENTITY_SENTINEL) {
    return trimmedIdentityKey;
  }

  const trimmedId = e.id?.trim();
  if (trimmedId && trimmedId.length > 0 && trimmedId !== UNRESOLVED_IDENTITY_SENTINEL) {
    return trimmedId;
  }

  // Both identityKey and id are empty/whitespace or equal the sentinel - signal resolution failure
  // Consumers must filter this marker and treat as DEGRADED traceability
  return UNRESOLVED_IDENTITY_SENTINEL;
}

/**
 * Type-safe version of resolveSemanticIdentity for output boundaries.
 *
 * Returns the semantic identity when resolvable, or null when both identityKey and id
 * are empty/whitespace. This allows output boundaries to handle unresolved evidence
 * with type-level discrimination (null vs string) instead of string matching against
 * the sentinel constant.
 *
 * Consumers at output boundaries (e.g., domainTimingAdapter, careerTrajectoryEngine,
 * canonicalCareerEvidenceMapper) should use this API to prevent the sentinel from
 * leaking into canonical output.
 *
 * The sentinel string itself is rejected as an invalid user-supplied identity (reserved).
 *
 * @param evidence - The DomainEvidence to resolve
 * @returns The semantic identity (trimmed identityKey if non-empty and not the sentinel, otherwise trimmed id if non-empty and not the sentinel, otherwise null)
 */
export function tryResolveSemanticIdentity(e: DomainEvidence): string | null {
  const trimmedIdentityKey = e.identityKey?.trim();
  if (trimmedIdentityKey && trimmedIdentityKey.length > 0 && trimmedIdentityKey !== UNRESOLVED_IDENTITY_SENTINEL) {
    return trimmedIdentityKey;
  }

  const trimmedId = e.id?.trim();
  if (trimmedId && trimmedId.length > 0 && trimmedId !== UNRESOLVED_IDENTITY_SENTINEL) {
    return trimmedId;
  }

  // Both identityKey and id are empty/whitespace or equal the sentinel - return null for type-level discrimination
  return null;
}

/**
 * Namespace Documentation for DomainEvidence Identity Fields
 *
 * This function enforces strict namespace separation for C11 reference validation:
 *
 * - id: Occurrence identifier (unique per evidence record, may vary across occurrences of the same semantic fact)
 * - identityKey: Semantic identity (shared across occurrences of the same semantic fact, used for deduplication)
 * - relatedEvidenceIds: Source provenance (IDs of upstream evidence that produced this record)
 * - ruleId: Rule identity (ID of the rule that generated this evidence)
 *
 * tryResolveC11SemanticIdentity returns ONLY the semantic identityKey (with NO fallback to id).
 * This ensures C11 references are validated against semantic identities, not occurrence IDs.
 * Use this for C11 reference validation where namespace distinction is required.
 *
 * Returns null if identityKey is empty, whitespace-only, or equals the sentinel.
 * Does NOT fall back to id - this is intentional to enforce namespace separation.
 */
export function tryResolveC11SemanticIdentity(e: DomainEvidence): string | null {
  const trimmedIdentityKey = e.identityKey?.trim();
  if (trimmedIdentityKey && trimmedIdentityKey.length > 0 && trimmedIdentityKey !== UNRESOLVED_IDENTITY_SENTINEL) {
    return trimmedIdentityKey;
  }

  // Return null for empty/whitespace/sentinel identityKey - do NOT fall back to id
  // This enforces namespace separation: C11 references must be semantic identities, not occurrence IDs
  return null;
}


/**
 * Validates and canonicalizes root semantic references.
 *
 * Root references use identityKey namespace. They must not be confused with
 * DomainEvidence.id (occurrence identity) or relatedEvidenceIds (producer provenance).
 */
function normalizeRootEvidenceIds(
  rootEvidenceIds: readonly string[] | undefined,
  occurrenceId: string
): readonly string[] {
  if (rootEvidenceIds === undefined) return Object.freeze([]);

  const normalized = rootEvidenceIds.map((rootId) => {
    const value = rootId?.trim();
    if (!value) {
      throw new Error(`createDomainEvidence: rootEvidenceIds must contain non-empty semantic identity keys (occurrence: ${occurrenceId})`);
    }
    if (value === UNRESOLVED_IDENTITY_SENTINEL) {
      throw new Error(`createDomainEvidence: rootEvidenceIds cannot contain the unresolved identity sentinel (occurrence: ${occurrenceId})`);
    }
    if (value === occurrenceId) {
      throw new Error(`createDomainEvidence: rootEvidenceIds cannot reference the occurrence id (occurrence: ${occurrenceId})`);
    }
    return value;
  });

  const unique = new Set(normalized);
  if (unique.size !== normalized.length) {
    throw new Error(`createDomainEvidence: rootEvidenceIds must be unique (occurrence: ${occurrenceId})`);
  }

  return Object.freeze([...unique].sort((a, b) => a.localeCompare(b)));
}

export interface DomainEvidenceRootLinkDiagnostic {
  readonly sourceOccurrenceId: string;
  readonly rootIdentityKey: string;
  readonly code: 'ROOT_EVIDENCE_REFERENCE_UNRESOLVED' | 'ROOT_EVIDENCE_SELF_REFERENCE' | 'ROOT_EVIDENCE_CYCLE';
}

export interface DomainEvidenceRootLinkValidation {
  readonly isValid: boolean;
  readonly unresolved: readonly DomainEvidenceRootLinkDiagnostic[];
}

/**
 * Resolves root links only against semantic identityKey values in the same domain graph.
 * Occurrence IDs and relatedEvidenceIds are deliberately not accepted as root identities.
 */
export function validateDomainEvidenceRootLinks(
  evidence: readonly DomainEvidence[]
): DomainEvidenceRootLinkValidation {
  const semanticIdentities = new Set(
    evidence
      .map((item) => item.identityKey?.trim())
      .filter((identity): identity is string =>
        Boolean(identity) && identity !== UNRESOLVED_IDENTITY_SENTINEL
      )
  );
  const occurrenceIds = new Set(evidence.map((item) => item.id.trim()));

  const unresolved: DomainEvidenceRootLinkDiagnostic[] = [];
  for (const item of evidence) {
    for (const rootIdentityKey of item.rootEvidenceIds ?? []) {
      if (rootIdentityKey === item.identityKey) {
        unresolved.push(Object.freeze({
          sourceOccurrenceId: item.id,
          rootIdentityKey,
          code: 'ROOT_EVIDENCE_SELF_REFERENCE'
        }));
      } else if (occurrenceIds.has(rootIdentityKey) || !semanticIdentities.has(rootIdentityKey)) {
        unresolved.push(Object.freeze({
          sourceOccurrenceId: item.id,
          rootIdentityKey,
          code: 'ROOT_EVIDENCE_REFERENCE_UNRESOLVED'
        }));
      }
    }
  }

  // Detect multi-node cycles in the semantic root graph. Self references are
  // rejected at creation time; this catches longer dependency loops.
  const edgesByIdentity = new Map<string, Array<{
    readonly sourceOccurrenceId: string;
    readonly rootIdentityKey: string;
  }>>();
  for (const item of evidence) {
    const identityKey = item.identityKey?.trim();
    if (!identityKey || identityKey === UNRESOLVED_IDENTITY_SENTINEL) continue;
    const edges = edgesByIdentity.get(identityKey) ?? [];
    for (const rootIdentityKey of item.rootEvidenceIds ?? []) {
      if (
        rootIdentityKey !== identityKey &&
        !occurrenceIds.has(rootIdentityKey) &&
        semanticIdentities.has(rootIdentityKey)
      ) {
        edges.push({ sourceOccurrenceId: item.id, rootIdentityKey });
      }
    }
    edgesByIdentity.set(identityKey, edges);
  }

  const visitState = new Map<string, 'VISITING' | 'VISITED'>();
  const cycleEdges = new Set<string>();
  const visit = (identityKey: string): void => {
    if (visitState.get(identityKey) === 'VISITED') return;
    if (visitState.get(identityKey) === 'VISITING') return;
    visitState.set(identityKey, 'VISITING');

    for (const edge of edgesByIdentity.get(identityKey) ?? []) {
      if (visitState.get(edge.rootIdentityKey) === 'VISITING') {
        const edgeKey = `${edge.sourceOccurrenceId}::${edge.rootIdentityKey}`;
        if (!cycleEdges.has(edgeKey)) {
          cycleEdges.add(edgeKey);
          unresolved.push(Object.freeze({
            sourceOccurrenceId: edge.sourceOccurrenceId,
            rootIdentityKey: edge.rootIdentityKey,
            code: 'ROOT_EVIDENCE_CYCLE'
          }));
        }
      } else {
        visit(edge.rootIdentityKey);
      }
    }

    visitState.set(identityKey, 'VISITED');
  };

  for (const identityKey of edgesByIdentity.keys()) visit(identityKey);

  const sorted = unresolved.sort((a, b) =>
    a.sourceOccurrenceId.localeCompare(b.sourceOccurrenceId) ||
    a.rootIdentityKey.localeCompare(b.rootIdentityKey) ||
    a.code.localeCompare(b.code)
  );

  return Object.freeze({
    isValid: sorted.length === 0,
    unresolved: Object.freeze(sorted)
  });
}

/**
 * Fails closed when one occurrence ID is emitted more than once in a collection.
 * Multiple occurrences of one semantic fact are valid only when their IDs differ.
 */
export function assertUniqueDomainEvidenceOccurrenceIds(
  evidence: readonly DomainEvidence[]
): void {
  const seen = new Set<string>();
  for (const item of evidence) {
    const occurrenceId = item.id?.trim();
    if (!occurrenceId) {
      throw new Error('DomainEvidence occurrence ID must be non-empty');
    }
    if (seen.has(occurrenceId)) {
      throw new Error(`Duplicate DomainEvidence occurrence ID detected: ${occurrenceId}`);
    }
    seen.add(occurrenceId);
  }
}

export function createDomainEvidence(
  evidence: Partial<DomainEvidence> & {
    id: string;
    sourceType: EvidenceSourceType;
  }
): DomainEvidence {
  // Validate non-empty id to prevent unresolvable evidence
  const trimmedId = evidence.id?.trim();
  if (!trimmedId || trimmedId.length === 0) {
    throw new Error(`createDomainEvidence: id must be non-empty (received: "${evidence.id}")`);
  }

  // Reject the sentinel string as an invalid user-supplied identity (reserved)
  if (trimmedId === UNRESOLVED_IDENTITY_SENTINEL) {
    throw new Error(`createDomainEvidence: id cannot be the sentinel "${UNRESOLVED_IDENTITY_SENTINEL}" (reserved)`);
  }

  // Validate identityKey if present (reject sentinel and empty/whitespace)
  const trimmedIdentityKey = evidence.identityKey?.trim();
  const trimmedSourceRecordId = evidence.sourceRecordId?.trim();
  if (evidence.sourceRecordId !== undefined && !trimmedSourceRecordId) {
    throw new Error('createDomainEvidence: sourceRecordId must be non-empty when provided');
  }
  if (trimmedIdentityKey === UNRESOLVED_IDENTITY_SENTINEL) {
    throw new Error(`createDomainEvidence: identityKey cannot be the sentinel "${UNRESOLVED_IDENTITY_SENTINEL}" (reserved)`);
  }

  const rootEvidenceIds = normalizeRootEvidenceIds(evidence.rootEvidenceIds, trimmedId);
  if (trimmedIdentityKey && rootEvidenceIds.includes(trimmedIdentityKey)) {
    throw new Error(`createDomainEvidence: rootEvidenceIds cannot reference the evidence's own identityKey (occurrence: ${trimmedId})`);
  }

  return Object.freeze({
    id: trimmedId,
    sourceType: evidence.sourceType,
    domain: evidence.domain ?? 'CAREER',
    role: evidence.role ?? 'PRIMARY',
    phase: evidence.phase ?? 'NATAL_PROMISE',
    source: evidence.source ?? 'D1',
    statement: evidence.statement ?? '',
    polarity: evidence.polarity ?? 'SUPPORTING',
    strength: evidence.strength ?? 'STRONG',
    ...(evidence.sourceStrength !== undefined ? { sourceStrength: evidence.sourceStrength } : {}),
    ...(evidence.sourceStrengths
      ? { sourceStrengths: Object.freeze([...evidence.sourceStrengths]) }
      : {}),
    priority: evidence.priority ?? 1,
    relatedEvidenceIds: Object.freeze([
      ...(evidence.relatedEvidenceIds ?? [])
    ]),
    ...(rootEvidenceIds.length > 0 ? { rootEvidenceIds } : {}),
    ...(evidence.ruleId ? { ruleId: evidence.ruleId } : {}),
    ...(trimmedSourceRecordId ? { sourceRecordId: trimmedSourceRecordId } : {}),
    ...(evidence.notes ? { notes: evidence.notes } : {}),
    ...(evidence.provenance
      ? {
          provenance: Object.freeze({
            ...evidence.provenance,
            ...(evidence.provenance.derivedFromIds
              ? { derivedFromIds: Object.freeze([...evidence.provenance.derivedFromIds]) }
              : {})
          })
        }
      : {}),
    ...(evidence.timing ? { timing: Object.freeze({ ...evidence.timing }) } : {}),
    ...(evidence.evidenceFamily ? { evidenceFamily: evidence.evidenceFamily } : {}),
    ...(evidence.dimension ? { dimension: evidence.dimension } : {}),
    ...(evidence.planet ? { planet: evidence.planet } : {}),
    ...(evidence.house !== undefined ? { house: evidence.house } : {}),
    ...(evidence.identityKey !== undefined ? { identityKey: evidence.identityKey } : {}),
    ...(evidence.manifestationRuleIds ? { manifestationRuleIds: Object.freeze(evidence.manifestationRuleIds) } : {})
  });
}
