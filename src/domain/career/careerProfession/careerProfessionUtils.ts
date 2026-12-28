import type {
  CareerProfessionCandidate,
  CareerProfessionEvidence,
  CareerProfessionEvidenceResolution,
  CareerProfessionProvenance,
  CareerProfessionAnalysis,
  CareerCandidateDomainEvidenceResolution
} from './careerProfessionTypes';
import type { CareerExpressionCandidate } from '../careerExpression/careerExpressionTypes';
import type { CareerMechanismCandidate } from '../careerMechanism/careerMechanismTypes';
import {
  UNRESOLVED_IDENTITY_SENTINEL,
  type DomainEvidence
} from '../../interpretation/DomainEvidence';

/**
 * P2-10A Career Profession Utils
 *
 * This module provides utility functions for ID generation, canonical sorting,
 * evidence merge/dedup, and freezing helpers for profession candidates.
 *
 * All ID generation is deterministic and uses hash-like identifiers.
 * No Date, random, or UUID is used.
 *
 * BOUNDARY ENFORCEMENT: This module must NOT import from:
 * - careerDasha
 * - d10/
 * - careerFinalSynthesis
 * - domain/timing
 * - transit
 * - ai
 * - Any raw horoscope/chart astrology calculation
 */

/**
 * Create a stable profession candidate ID.
 * Combines domain, family, pattern IDs, basis, and ruleId into a deterministic ID.
 *
 * Pattern-scoped: includes patternIds so candidates from distinct patterns are not collapsed.
 * Rule-scoped: includes ruleId so candidates from different rules are not collapsed.
 */
export function createProfessionCandidateId(
  domain: string,
  family: string,
  patternIds: readonly string[],
  basis: string,
  ruleId: string
): string {
  const sortedPatternIds = [...patternIds].sort(codePointCompare);
  const patternKey = sortedPatternIds.join('|');
  return `PROF:${domain}:${family}:${basis}:${ruleId}:${patternKey}`;
}

/**
 * Create a stable profession evidence ID.
 * Combines basis, rule ID, and source IDs into a deterministic ID.
 */
export function createProfessionEvidenceId(
  basis: string,
  ruleId: string,
  sourceIds: readonly string[]
): string {
  const sortedSourceIds = [...sourceIds].sort(codePointCompare);
  const sourceKey = sortedSourceIds.join('|');
  return `EVID:${basis}:${ruleId}:${sourceKey}`;
}

/**
 * Code-point string comparator for deterministic sorting.
 * Uses code-point comparison instead of locale-sensitive localeCompare.
 */
export function codePointCompare(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function trimEvidenceId(value: string | undefined): string {
  return value?.trim() ?? '';
}

/**
 * Canonical sort for profession candidates.
 * Sorts by candidateId using code-point comparison.
 */
export function canonicalSortProfessionCandidates(
  candidates: readonly CareerProfessionCandidate[]
): CareerProfessionCandidate[] {
  return [...candidates].sort((a, b) => codePointCompare(a.candidateId, b.candidateId));
}

/**
 * Canonical sort for profession evidence.
 * Sorts by evidenceId using code-point comparison.
 */
export function canonicalSortProfessionEvidence(
  evidence: readonly CareerProfessionEvidence[]
): CareerProfessionEvidence[] {
  return [...evidence].sort((a, b) => codePointCompare(a.evidenceId, b.evidenceId));
}

/**
 * Deduplicate profession candidates by candidateId.
 * Returns the first occurrence of each unique candidateId (keep-first behavior).
 * Safe for all call sites after identity fix (post-fix, colliding IDs should be genuinely identical or merged).
 */
export function deduplicateProfessionCandidates(
  candidates: readonly CareerProfessionCandidate[]
): CareerProfessionCandidate[] {
  const seen = new Set<string>();
  const result: CareerProfessionCandidate[] = [];

  for (const candidate of candidates) {
    if (!seen.has(candidate.candidateId)) {
      seen.add(candidate.candidateId);
      result.push(candidate);
    }
  }

  return result;
}

/**
 * Deduplicate profession evidence by evidenceId.
 * Returns the first occurrence of each unique evidenceId (keep-first behavior).
 * Safe for all call sites after identity fix (post-fix, colliding IDs should be genuinely identical or merged).
 */
export function deduplicateProfessionEvidence(
  evidence: readonly CareerProfessionEvidence[]
): CareerProfessionEvidence[] {
  const seen = new Set<string>();
  const result: CareerProfessionEvidence[] = [];

  for (const ev of evidence) {
    if (!seen.has(ev.evidenceId)) {
      seen.add(ev.evidenceId);
      result.push(ev);
    }
  }

  return result;
}

/**
 * Merge profession provenances.
 * Deduplicates and sorts all provenance arrays.
 */
export function mergeProfessionProvenances(
  provenances: readonly CareerProfessionProvenance[]
): CareerProfessionProvenance {
  const expressionIds = new Set<string>();
  const mechanismIds = new Set<string>();
  const patternIds = new Set<string>();
  const evidenceIds = new Set<string>();
  const sourceIds = new Set<string>();
  const ruleIds = new Set<string>();

  for (const prov of provenances) {
    for (const id of prov.expressionIds) {
      expressionIds.add(id);
    }
    for (const id of prov.mechanismIds) {
      mechanismIds.add(id);
    }
    for (const id of prov.patternIds) {
      patternIds.add(id);
    }
    for (const id of prov.evidenceIds) {
      evidenceIds.add(id);
    }
    for (const id of prov.sourceIds) {
      sourceIds.add(id);
    }
    for (const id of prov.ruleIds) {
      ruleIds.add(id);
    }
  }

  return Object.freeze({
    expressionIds: Object.freeze([...expressionIds].sort(codePointCompare)),
    mechanismIds: Object.freeze([...mechanismIds].sort(codePointCompare)),
    patternIds: Object.freeze([...patternIds].sort(codePointCompare)),
    evidenceIds: Object.freeze([...evidenceIds].sort(codePointCompare)),
    sourceIds: Object.freeze([...sourceIds].sort(codePointCompare)),
    ruleIds: Object.freeze([...ruleIds].sort(codePointCompare))
  });
}

/**
 * Deep freeze a profession candidate.
 * Recursively freezes all nested arrays and objects.
 */
export function freezeProfessionCandidate(
  candidate: CareerProfessionCandidate
): CareerProfessionCandidate {
  return Object.freeze({
    ...candidate,
    ...(candidate.rankingAssessment ? { rankingAssessment: Object.freeze({
      ...candidate.rankingAssessment, reasons: Object.freeze([...candidate.rankingAssessment.reasons])
    }) } : {}),
    expressionTypes: Object.freeze([...candidate.expressionTypes]),
    evidenceOccurrenceIds: Object.freeze([...candidate.evidenceOccurrenceIds]),
    unresolvedExpressionEvidenceIds: Object.freeze([...candidate.unresolvedExpressionEvidenceIds]),
    unresolvedMechanismRelationshipIds: Object.freeze([...candidate.unresolvedMechanismRelationshipIds]),
    semanticIdentityKeys: Object.freeze([...candidate.semanticIdentityKeys]),
    rootIdentityKeys: Object.freeze([...candidate.rootIdentityKeys]),
    ...(candidate.d10Qualification ? { d10Qualification: Object.freeze({
      ...candidate.d10Qualification,
      effects: Object.freeze([...candidate.d10Qualification.effects]),
      evidenceOccurrenceIds: Object.freeze([...candidate.d10Qualification.evidenceOccurrenceIds]),
      counterEvidenceOccurrenceIds: Object.freeze([...candidate.d10Qualification.counterEvidenceOccurrenceIds]),
      rootIdentityKeys: Object.freeze([...candidate.d10Qualification.rootIdentityKeys])
    }) } : {}),
    mechanismTypes: Object.freeze([...candidate.mechanismTypes]),
    patternIds: Object.freeze([...candidate.patternIds]),
    evidence: Object.freeze(
      candidate.evidence.map(ev =>
        Object.freeze({
          ...ev,
          sourceIds: Object.freeze([...ev.sourceIds])
        })
      )
    ),
    domainEvidenceIds: Object.freeze([...candidate.domainEvidenceIds]),
    relatedEvidenceIds: Object.freeze([...candidate.relatedEvidenceIds])
  });
}

/**
 * Deep freeze a profession analysis.
 * Recursively freezes all nested arrays and objects.
 */
export function freezeProfessionAnalysis(
  analysis: {
    readonly candidates: readonly CareerProfessionCandidate[];
    readonly ranking?: CareerProfessionAnalysis['ranking'];
    readonly status: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA';
    readonly diagnostics?: CareerProfessionAnalysis['diagnostics'];
    readonly stageCounts?: CareerProfessionAnalysis['stageCounts'];
    readonly unresolvedExpressionTypes: readonly string[];
    readonly mappedTypes: readonly string[];
    readonly missingInputs: readonly string[];
    readonly provenance: CareerProfessionProvenance;
  }
): CareerProfessionAnalysis {
  return Object.freeze({
    ...analysis,
    candidates: Object.freeze(
      analysis.candidates.map(freezeProfessionCandidate)
    ),
    diagnostics: Object.freeze([...(analysis.diagnostics ?? [])]),
    ...(analysis.stageCounts ? { stageCounts: Object.freeze({ ...analysis.stageCounts }) } : {}),
    unresolvedExpressionTypes: Object.freeze([...analysis.unresolvedExpressionTypes] as any),
    mappedTypes: Object.freeze([...analysis.mappedTypes] as any),
    missingInputs: Object.freeze([...analysis.missingInputs]),
    ...(analysis.ranking ? { ranking: Object.freeze({
      ...analysis.ranking,
      rankedCandidates: Object.freeze(analysis.ranking.rankedCandidates.map(candidate => Object.freeze({
        ...candidate,
        scoreContributions: Object.freeze(candidate.scoreContributions.map(contribution => Object.freeze({ ...contribution }))),
        confidenceReasons: Object.freeze([...candidate.confidenceReasons]),
        evidenceCoverage: Object.freeze({ ...candidate.evidenceCoverage }),
        supportingCandidateIds: Object.freeze([...candidate.supportingCandidateIds]),
        ruleIds: Object.freeze([...candidate.ruleIds]),
        supportingEvidenceOccurrenceIds: Object.freeze([...candidate.supportingEvidenceOccurrenceIds]),
        d10EvidenceOccurrenceIds: Object.freeze([...candidate.d10EvidenceOccurrenceIds]),
        counterEvidenceOccurrenceIds: Object.freeze([...candidate.counterEvidenceOccurrenceIds]),
        semanticIdentityKeys: Object.freeze([...candidate.semanticIdentityKeys]),
        rootIdentityKeys: Object.freeze([...candidate.rootIdentityKeys]),
        reasons: Object.freeze([...candidate.reasons]),
        counterEvidenceReasons: Object.freeze([...candidate.counterEvidenceReasons])
      }))),
      diagnostics: Object.freeze([...analysis.ranking.diagnostics])
    }) } : {}),
    provenance: Object.freeze({
      ...analysis.provenance,
      expressionIds: Object.freeze([...analysis.provenance.expressionIds]),
      mechanismIds: Object.freeze([...analysis.provenance.mechanismIds]),
      patternIds: Object.freeze([...analysis.provenance.patternIds]),
      evidenceIds: Object.freeze([...analysis.provenance.evidenceIds]),
      sourceIds: Object.freeze([...analysis.provenance.sourceIds]),
      ruleIds: Object.freeze([...analysis.provenance.ruleIds])
    })
  });
}

/**
 * Merge and dedupe source IDs.
 */
export function mergeSourceIds(
  sourceIdArrays: readonly (readonly string[])[]
): readonly string[] {
  const ids = new Set<string>();
  for (const arr of sourceIdArrays) {
    for (const id of arr) {
      ids.add(id);
    }
  }
  return Object.freeze([...ids].sort(codePointCompare));
}

/**
 * P1-R1A/R1B: Resolve a candidate's satisfying expressions and mechanisms to
 * canonical DomainEvidence occurrences.
 *
 * Matching uses C8 provenance source IDs only:
 * - `expression.provenance.evidenceIds`
 * - `mechanism.provenance.relationshipIds`
 *
 * Each source ID resolves against `DomainEvidence.id` (occurrence identity) or
 * `DomainEvidence.identityKey` (semantic identity). `DomainEvidence.relatedEvidenceIds`
 * is upstream-only producer provenance and is never consulted.
 *
 * Deterministic: source IDs are deduplicated, matches are deduplicated by occurrence
 * ID, and every output array is code-point sorted. Source IDs that match nothing are
 * reported in the namespace-specific unresolved collections (with `unresolvedSourceIds`
 * retained as the deprecated union) — no evidence is fabricated.
 *
 * Duplicate-ID invariant: when multiple DomainEvidence records share an `id`, they
 * must agree on the full interpretation-bearing equivalence set documented on
 * `CareerCandidateDomainEvidenceResolution`. Identical duplicates collapse to a
 * single occurrence; conflicting duplicates are excluded from resolution entirely
 * and reported in `conflictingOccurrenceIds`.
 */
export function resolveCandidateDomainEvidence(
  expressions: readonly CareerExpressionCandidate[],
  mechanisms: readonly CareerMechanismCandidate[],
  domainEvidence: readonly DomainEvidence[]
): CareerCandidateDomainEvidenceResolution {
  const expressionSourceIds = new Set<string>();
  for (const expression of expressions) {
    for (const id of expression.provenance.evidenceIds) {
      const trimmed = id.trim();
      if (trimmed.length > 0) {
        expressionSourceIds.add(trimmed);
      }
    }
  }
  const mechanismSourceIds = new Set<string>();
  for (const mechanism of mechanisms) {
    for (const id of mechanism.provenance.relationshipIds) {
      const trimmed = id.trim();
      if (trimmed.length > 0) {
        mechanismSourceIds.add(trimmed);
      }
    }
  }

  // Index canonical evidence by occurrence ID and semantic identityKey.
  // Sort by occurrence ID first so duplicate-ID resolution is deterministic.
  const orderedEvidence = [...domainEvidence].sort((a, b) =>
    codePointCompare(trimEvidenceId(a.id), trimEvidenceId(b.id))
  );

  const occurrenceBuckets = new Map<string, DomainEvidence[]>();
  for (const item of orderedEvidence) {
    const occurrenceId = trimEvidenceId(item.id);
    if (!occurrenceId || occurrenceId === UNRESOLVED_IDENTITY_SENTINEL) {
      continue;
    }
    const bucket = occurrenceBuckets.get(occurrenceId) ?? [];
    bucket.push(item);
    occurrenceBuckets.set(occurrenceId, bucket);
  }

  // Collapse identical duplicates; exclude conflicting duplicates from resolution.
  const byOccurrenceId = new Map<string, DomainEvidence>();
  const conflictingOccurrenceIds = new Set<string>();
  for (const [occurrenceId, bucket] of occurrenceBuckets) {
    const first = bucket[0];
    const firstEquivalenceKey = domainEvidenceEquivalenceKey(first);
    const identical = bucket.every(item =>
      domainEvidenceEquivalenceKey(item) === firstEquivalenceKey
    );
    if (identical) {
      byOccurrenceId.set(occurrenceId, first);
    } else {
      conflictingOccurrenceIds.add(occurrenceId);
    }
  }

  const byIdentityKey = new Map<string, DomainEvidence[]>();
  for (const item of orderedEvidence) {
    const occurrenceId = trimEvidenceId(item.id);
    if (!occurrenceId || conflictingOccurrenceIds.has(occurrenceId)) {
      continue;
    }
    const identityKey = trimEvidenceId(item.identityKey);
    if (identityKey && identityKey !== UNRESOLVED_IDENTITY_SENTINEL) {
      const bucket = byIdentityKey.get(identityKey) ?? [];
      bucket.push(item);
      byIdentityKey.set(identityKey, bucket);
    }
  }

  const matchedByOccurrenceId = new Map<string, DomainEvidence>();
  const unresolvedSourceIdSet = new Set<string>();
  const allSourceIds = new Set<string>([
    ...expressionSourceIds,
    ...mechanismSourceIds
  ]);

  for (const sourceId of [...allSourceIds].sort(codePointCompare)) {
    const occurrenceMatch = byOccurrenceId.get(sourceId);
    const candidates = [
      ...(occurrenceMatch ? [occurrenceMatch] : []),
      ...(byIdentityKey.get(sourceId) ?? [])
    ];
    const seenOccurrenceIds = new Set<string>();
    let resolved = false;
    for (const item of candidates) {
      const occurrenceId = trimEvidenceId(item.id);
      if (!occurrenceId || occurrenceId === UNRESOLVED_IDENTITY_SENTINEL) continue;
      if (seenOccurrenceIds.has(occurrenceId)) continue;
      seenOccurrenceIds.add(occurrenceId);
      resolved = true;
      if (!matchedByOccurrenceId.has(occurrenceId)) {
        matchedByOccurrenceId.set(occurrenceId, item);
      }
    }
    if (!resolved) {
      unresolvedSourceIdSet.add(sourceId);
    }
  }

  const unresolvedExpressionEvidenceIds = new Set(
    [...expressionSourceIds].filter(id => unresolvedSourceIdSet.has(id))
  );
  const unresolvedMechanismRelationshipIds = new Set(
    [...mechanismSourceIds].filter(id => unresolvedSourceIdSet.has(id))
  );

  const matched = [...matchedByOccurrenceId.values()];
  const occurrenceIds = [...matchedByOccurrenceId.keys()].sort(codePointCompare);
  const semanticIdentityKeys = [
    ...new Set(
      matched
        .map(item => trimEvidenceId(item.identityKey))
        .filter((key): key is string =>
          key.length > 0 && key !== UNRESOLVED_IDENTITY_SENTINEL
        )
    )
  ].sort(codePointCompare);
  const rootIdentityKeys = [
    ...new Set(matched.flatMap(item => item.rootEvidenceIds ?? []))
  ].sort(codePointCompare);
  const supportingOccurrenceIds = matched
    .filter(item => item.polarity === 'SUPPORTING')
    .map(item => trimEvidenceId(item.id))
    .filter(id => id.length > 0)
    .sort(codePointCompare);
  const challengingOccurrenceIds = matched
    .filter(item => item.polarity === 'CHALLENGING')
    .map(item => trimEvidenceId(item.id))
    .filter(id => id.length > 0)
    .sort(codePointCompare);

  const resolveNamespaceStatus = (
    sourceIds: ReadonlySet<string>,
    unresolvedIds: ReadonlySet<string>
  ): CareerProfessionEvidenceResolution => {
    if (sourceIds.size === 0) return 'NOT_AVAILABLE';
    const unresolvedCount = [...sourceIds].filter(id => unresolvedIds.has(id)).length;
    if (unresolvedCount === sourceIds.size) return 'UNRESOLVED';
    if (unresolvedCount > 0) return 'PARTIAL';
    return 'RESOLVED';
  };

  const evidenceResolution = resolveNamespaceStatus(
    expressionSourceIds,
    unresolvedExpressionEvidenceIds
  );
  const mechanismProvenanceResolution = resolveNamespaceStatus(
    mechanismSourceIds,
    unresolvedMechanismRelationshipIds
  );

  return Object.freeze({
    occurrenceIds: Object.freeze(occurrenceIds),
    semanticIdentityKeys: Object.freeze(semanticIdentityKeys),
    rootIdentityKeys: Object.freeze(rootIdentityKeys),
    unresolvedExpressionEvidenceIds: Object.freeze(
      [...unresolvedExpressionEvidenceIds].sort(codePointCompare)
    ),
    unresolvedMechanismRelationshipIds: Object.freeze(
      [...unresolvedMechanismRelationshipIds].sort(codePointCompare)
    ),
    unresolvedSourceIds: Object.freeze([...unresolvedSourceIdSet].sort(codePointCompare)),
    supportingOccurrenceIds: Object.freeze(supportingOccurrenceIds),
    challengingOccurrenceIds: Object.freeze(challengingOccurrenceIds),
    evidenceResolution,
    mechanismProvenanceResolution,
    conflictingOccurrenceIds: Object.freeze([...conflictingOccurrenceIds].sort(codePointCompare))
  });
}

/**
 * Canonical comparison key for an unordered string-ID collection:
 * trimmed, deduplicated, code-point sorted.
 */
function canonicalStringSetKey(values: readonly string[] | undefined): string {
  return [...new Set(
    (values ?? [])
      .map(id => id?.trim() ?? '')
      .filter(id => id.length > 0)
  )].sort(codePointCompare).join('|');
}

/** Canonical comparison key for `rootEvidenceIds`. */
function canonicalRootEvidenceIdsKey(item: DomainEvidence): string {
  return canonicalStringSetKey(item.rootEvidenceIds);
}

function canonicalOptionalString(value: string | undefined): string {
  return value?.trim() ?? '';
}

function canonicalTimingKey(timing: DomainEvidence['timing']): string {
  if (!timing) return '';
  return [
    timing.period,
    timing.level ?? '',
    timing.planet ?? ''
  ].join('|');
}

/**
 * Duplicate-ID equivalence key covering every interpretation-bearing
 * DomainEvidence field. Provenance/trace-only fields are deliberately excluded;
 * the authoritative field list is documented on CareerCandidateDomainEvidenceResolution.
 */
function domainEvidenceEquivalenceKey(item: DomainEvidence): string {
  return JSON.stringify([
    item.sourceType,
    item.domain,
    item.role,
    item.phase,
    item.source,
    item.statement,
    item.polarity,
    item.strength,
    String(item.priority),
    trimEvidenceId(item.identityKey),
    canonicalRootEvidenceIdsKey(item),
    canonicalTimingKey(item.timing),
    canonicalOptionalString(item.evidenceFamily),
    item.dimension ?? '',
    item.planet ?? '',
    item.house === undefined ? '' : String(item.house),
    canonicalOptionalString(item.ruleId),
    canonicalStringSetKey(item.manifestationRuleIds)
  ]);
}

/**
 * Merge and dedupe related evidence IDs.
 */
export function mergeRelatedEvidenceIds(
  evidenceIdArrays: readonly (readonly string[])[]
): readonly string[] {
  const ids = new Set<string>();
  for (const arr of evidenceIdArrays) {
    for (const id of arr) {
      ids.add(id);
    }
  }
  return Object.freeze([...ids].sort(codePointCompare));
}
