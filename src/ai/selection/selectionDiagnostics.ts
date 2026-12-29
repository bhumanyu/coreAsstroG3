import type { AiEvidencePriority, AiEvidenceStrength } from '../types/aiContextTypes';
import type {
  SelectionCandidate,
  SelectionDiagnostic,
  SelectionDiagnosticCode,
  SelectionOmission,
  SelectionOmissionReason,
  SelectionPolicy,
  SelectionRelevance,
  SelectionTieBreakKey,
} from './selectionTypes';

/**
 * Diagnostic/omission construction and deterministic ordering helpers for the
 * selection module. All helpers are pure.
 */

/** Code-unit string comparison; the only ordering primitive used. */
export function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function makeOmission(
  candidateId: string,
  reason: SelectionOmissionReason,
  detail?: string,
): SelectionOmission {
  return detail === undefined
    ? { candidateId, reason }
    : { candidateId, reason, detail };
}

export function makeDiagnostic(
  code: SelectionDiagnosticCode,
  init?: {
    readonly candidateId?: string;
    readonly relatedCandidateIds?: readonly string[];
    readonly detail?: string;
  },
): SelectionDiagnostic {
  return {
    code,
    ...(init?.candidateId !== undefined ? { candidateId: init.candidateId } : {}),
    ...(init?.relatedCandidateIds !== undefined
      ? { relatedCandidateIds: [...init.relatedCandidateIds].sort(compareStrings) }
      : {}),
    ...(init?.detail !== undefined ? { detail: init.detail } : {}),
  };
}

/** Mirrors buildExplanationContext.ts:15 strength ordering (UNKNOWN lowest). */
const STRENGTH_ORDER: Record<AiEvidenceStrength, number> = {
  STRONG: 3,
  MODERATE: 2,
  WEAK: 1,
  UNKNOWN: 0,
};

export function strengthRank(strength: AiEvidenceStrength | undefined): number {
  return strength === undefined ? 0 : STRENGTH_ORDER[strength];
}

/** PRIMARY outranks every other priority; all others tie at 0. */
export function priorityRank(priority: AiEvidencePriority | undefined): number {
  return priority === 'PRIMARY' ? 1 : 0;
}

/** RELEVANT > UNKNOWN > IRRELEVANT. IRRELEVANT never reaches ranking. */
export function relevanceRank(relevance: SelectionRelevance | undefined): number {
  switch (relevance) {
    case 'RELEVANT': return 2;
    case 'UNKNOWN': return 1;
    case 'IRRELEVANT': return 0;
    default: return 1;
  }
}

/** CANONICAL first; FINDING before RELATIONSHIP before RULE. */
const KIND_ORDER: Record<SelectionCandidate['kind'], number> = {
  CANONICAL: 0,
  FINDING: 1,
  RELATIONSHIP: 2,
  RULE: 3,
};

export function kindRank(kind: SelectionCandidate['kind']): number {
  return KIND_ORDER[kind];
}

interface RankableCandidate {
  readonly candidate: SelectionCandidate;
  readonly effectiveRelevance: SelectionRelevance;
}

function compareByKey(
  a: RankableCandidate,
  b: RankableCandidate,
  key: SelectionTieBreakKey,
): number {
  const ca = a.candidate;
  const cb = b.candidate;
  switch (key) {
    case 'KIND':
      return kindRank(ca.kind) - kindRank(cb.kind);
    case 'PRIORITY':
      return priorityRank(cb.priority) - priorityRank(ca.priority);
    case 'STRENGTH':
      return strengthRank(cb.strength) - strengthRank(ca.strength);
    case 'RELEVANCE':
      return relevanceRank(b.effectiveRelevance) - relevanceRank(a.effectiveRelevance);
    case 'CANDIDATE_ID':
      return compareStrings(ca.candidateId, cb.candidateId);
  }
}

/**
 * Builds the total-order comparator for a policy's documented tie-break.
 * CANDIDATE_ID is appended last when absent so ordering is always total and
 * permutation-invariant (candidateIds are unique — duplicates are rejected
 * before ranking).
 */
export function candidateComparator(
  policy: SelectionPolicy,
): (a: RankableCandidate, b: RankableCandidate) => number {
  const keys: SelectionTieBreakKey[] = policy.tieBreak.includes('CANDIDATE_ID')
    ? [...policy.tieBreak]
    : [...policy.tieBreak, 'CANDIDATE_ID'];
  return (a, b) => {
    for (const key of keys) {
      const result = compareByKey(a, b, key);
      if (result !== 0) return result;
    }
    return 0;
  };
}
