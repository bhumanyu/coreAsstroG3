import type {
  CareerHouseRelationship,
  CareerHouseRelationshipType
} from './careerHouseRelationship';

import {
  careerHouseRelationshipKey,
  CAREER_HOUSE_RELATIONSHIP_PRIORITY
} from './careerHouseRelationship';

import {
  interpretCareerHouseRelationships
} from './careerHouseRelationshipSemantics';

import { isContextualCareerRelationship } from './careerRelationshipRules';

import type {
  CareerHouseRelationshipSemantic,
  CareerHouseRelationshipEffect,
  CareerHouseRelationshipRelevance,
  CareerHouseRelationshipSemanticStrength
} from './careerHouseRelationshipSemantics';

export type CareerStructuralDirection =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL'
  | 'UNAVAILABLE';

export type CareerStructuralStrength =
  | 'VERY_STRONG'
  | 'STRONG'
  | 'MODERATE'
  | 'MIXED'
  | 'WEAK'
  | 'VERY_WEAK'
  | 'UNDETERMINED';

export type CareerStructuralEvidenceRole =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'MIXED'
  | 'MODIFIER';

export interface CareerStructuralEvidence {
  readonly id: string;
  readonly relationship: CareerHouseRelationship;
  readonly semantic: CareerHouseRelationshipSemantic;
  /** Conflicting input states are diagnostic only, never additional occurrences. */
  readonly conflictingSemantics?: readonly CareerHouseRelationshipSemantic[];
  readonly role: CareerStructuralEvidenceRole;
  readonly direction: CareerStructuralDirection;
  readonly weight: number;
  readonly statement: string;
}

export interface CareerStructuralConflict {
  readonly evidenceIds: readonly string[];
  readonly supportWeight: number;
  readonly challengeWeight: number;
  readonly ratio: number;
  readonly statement: string;
}

export interface CareerStructuralReasoning {
  readonly direction: CareerStructuralDirection;
  readonly strength: CareerStructuralStrength;

  readonly primarySupport: number;
  readonly primaryChallenge: number;

  readonly supportingSupport: number;
  readonly supportingChallenge: number;

  readonly challengingSupport: number;
  readonly challengingChallenge: number;

  readonly mixedWeight: number;

  readonly evidence: readonly CareerStructuralEvidence[];

  readonly primaryEvidenceIds: readonly string[];
  readonly supportingEvidenceIds: readonly string[];
  readonly challengingEvidenceIds: readonly string[];

  readonly conflicts: readonly CareerStructuralConflict[];

  readonly statement: string;
}

/**
 * C3 relationship strength determines evidence weight.
 *
 * C4 structural strength describes dominance of the aggregate
 * primary structure and is therefore intentionally independent
 * from any single relationship's semantic strength.
 */
const CAREER_STRUCTURAL_STRENGTH_WEIGHT: Readonly<
  Record<CareerHouseRelationshipSemanticStrength, number>
> = Object.freeze({
  STRONG: 3,
  MODERATE: 2,
  WEAK: 1
});

/** Occurrence identity excludes all qualification and interpretation state. */
export function careerStructuralSemanticKey(
  semantic: CareerHouseRelationshipSemantic
): string {
  return [
    careerHouseRelationshipKey(semantic.relationship),
    semantic.facet ?? 'CAREER'
  ].join(':');
}

function conjunctionAspectDedupKey(semantic: CareerHouseRelationshipSemantic): string {
  const [houseA, houseB] = [
    semantic.relationship.houseA,
    semantic.relationship.houseB
  ].sort((a, b) => a - b);
  const relationship = semantic.relationship;
  const lordPlacements: string[] = [];
  if (relationship.lordA !== undefined) {
    lordPlacements.push(`${relationship.lordA}:${relationship.lordAHouse ?? ''}`);
  }
  if (relationship.lordB !== undefined) {
    lordPlacements.push(`${relationship.lordB}:${relationship.lordBHouse ?? ''}`);
  }
  lordPlacements.sort();
  return `${houseA}:${houseB}:${lordPlacements.join('|')}:${semantic.relevance}:${semantic.effect}:${semantic.strength}:${semantic.conditional}:${semantic.qualificationStatus}:${semantic.facet}:${JSON.stringify([semantic.lordAQualification, semantic.lordBQualification])}`;
}

function deduplicateSemantics(
  semantics: readonly CareerHouseRelationshipSemantic[]
): readonly CareerHouseRelationshipSemantic[] {
  const unique = new Map<string, CareerHouseRelationshipSemantic>();

  for (const semantic of semantics) {
    const type = semantic.relationship.type;
    const shouldCollapseConjunctionAspect =
      (type === 'LORD_CONJUNCTION' || type === 'LORD_ASPECT') &&
      semantic.relationship.lordA !== undefined &&
      semantic.relationship.lordB !== undefined;
    const key = shouldCollapseConjunctionAspect
      ? `CONJUNCTION_ASPECT:${conjunctionAspectDedupKey(semantic)}`
      : `SEMANTIC:${careerStructuralSemanticKey(semantic)}:${JSON.stringify([semantic.relevance, semantic.effect, semantic.strength, semantic.conditional, semantic.qualificationStatus, semantic.lordAQualification, semantic.lordBQualification])}`;
    const existing = unique.get(key);
    const priority = CAREER_HOUSE_RELATIONSHIP_PRIORITY[type];
    const existingPriority = existing
      ? CAREER_HOUSE_RELATIONSHIP_PRIORITY[existing.relationship.type]
      : -1;
    if (
      !existing ||
      priority > existingPriority ||
      (priority === existingPriority &&
        careerStructuralSemanticKey(semantic).localeCompare(careerStructuralSemanticKey(existing)) < 0)
    ) {
      unique.set(key, semantic);
    }
  }

  return Object.freeze([...unique.values()]);
}

function resolveDirection(
  semantic: CareerHouseRelationshipSemantic
): CareerStructuralDirection {
  if (
    semantic.conditional &&
    semantic.qualificationStatus !== 'QUALIFIED'
  ) {
    return 'NEUTRAL';
  }
  if (
    isContextualCareerRelationship(semantic.relationship.houseA, semantic.relationship.houseB)
  ) {
    return 'NEUTRAL';
  }
  const effect = semantic.effect;
  switch (effect) {
    case 'SUPPORT':
      return 'SUPPORT';

    case 'CHALLENGE':
      return 'CHALLENGE';

    case 'MIXED':
      return 'MIXED';

    case 'NEUTRAL':
      return 'NEUTRAL';

    default:
      return 'UNAVAILABLE';
  }
}

function resolveRole(
  relevance: CareerHouseRelationshipRelevance
): CareerStructuralEvidenceRole {
  switch (relevance) {
    case 'PRIMARY':
      return 'PRIMARY';

    case 'SUPPORTING':
      return 'SUPPORTING';

    case 'CHALLENGING':
      return 'CHALLENGING';

    case 'MIXED':
      return 'MIXED';

    case 'NEUTRAL':
      return 'MODIFIER';

    default:
      return 'MODIFIER';
  }
}

function createStructuralEvidence(
  semantic: CareerHouseRelationshipSemantic
): CareerStructuralEvidence {
  const direction =
    resolveDirection(semantic);

  const role =
    resolveRole(semantic.relevance);

  const weight =
    CAREER_STRUCTURAL_STRENGTH_WEIGHT[
    semantic.strength
    ];

  const semanticKey =
    careerStructuralSemanticKey(semantic);

  return Object.freeze({
    id:
      `CAREER_STRUCTURAL:${semanticKey}`,

    relationship:
      semantic.relationship,

    semantic,

    role,

    direction,

    weight,

    statement:
      semantic.statement
  });
}

/** Both sixth-house facets share a structural fact until independent evidence is defined. */
export function careerStructuralCorrelationKey(item: CareerStructuralEvidence): string {
  const facet = item.semantic.facet;
  return facet === 'EMPLOYMENT_SERVICE' || facet === 'ADVERSITY_DISPUTE'
    ? `CAREER_STRUCTURAL:${careerHouseRelationshipKey(item.semantic.relationship)}:SIXTH_HOUSE`
    : item.id;
}

interface StructuralTotals {
  readonly primarySupport: number;
  readonly primaryChallenge: number;

  readonly supportingSupport: number;
  readonly supportingChallenge: number;

  readonly challengingSupport: number;
  readonly challengingChallenge: number;

  readonly mixedWeight: number;
}

function aggregateEvidence(
  evidence: readonly CareerStructuralEvidence[]
): StructuralTotals {
  let primarySupport = 0;
  let primaryChallenge = 0;

  let supportingSupport = 0;
  let supportingChallenge = 0;

  let challengingSupport = 0;
  let challengingChallenge = 0;

  let mixedWeight = 0;

  const counted = new Set<string>();
  const blocked = new Set(evidence.filter(item => item.conflictingSemantics).map(careerStructuralCorrelationKey));
  for (const item of evidence) {
    const key = careerStructuralCorrelationKey(item);
    if (blocked.has(key) || counted.has(key)) continue;
    counted.add(key);
    if (item.direction === 'MIXED') {
      // For MIXED direction, split the weight evenly between support and challenge
      // based on the role to preserve the structural contribution
      const splitWeight = item.weight / 2;

      switch (item.role) {
        case 'PRIMARY':
          primarySupport += splitWeight;
          primaryChallenge += splitWeight;
          break;
        case 'SUPPORTING':
          supportingSupport += splitWeight;
          supportingChallenge += splitWeight;
          break;
        case 'CHALLENGING':
          challengingSupport += splitWeight;
          challengingChallenge += splitWeight;
          break;
        case 'MIXED':
        case 'MODIFIER':
          mixedWeight += item.weight;
          break;
      }
      continue;
    }

    switch (item.role) {
      case 'PRIMARY':
        if (item.direction === 'SUPPORT') {
          primarySupport += item.weight;
        } else if (item.direction === 'CHALLENGE') {
          primaryChallenge += item.weight;
        }
        break;

      case 'SUPPORTING':
        if (item.direction === 'SUPPORT') {
          supportingSupport += item.weight;
        } else if (item.direction === 'CHALLENGE') {
          supportingChallenge += item.weight;
        }
        break;

      case 'CHALLENGING':
        if (item.direction === 'SUPPORT') {
          challengingSupport += item.weight;
        } else if (item.direction === 'CHALLENGE') {
          challengingChallenge += item.weight;
        }
        break;

      case 'MIXED':
      case 'MODIFIER':
        break;
    }
  }

  return Object.freeze({
    primarySupport,
    primaryChallenge,
    supportingSupport,
    supportingChallenge,
    challengingSupport,
    challengingChallenge,
    mixedWeight
  });
}

function resolveStructuralDirection(
  totals: StructuralTotals
): CareerStructuralDirection {
  const primarySupport =
    totals.primarySupport;

  const primaryChallenge =
    totals.primaryChallenge;

  if (
    primarySupport === 0 &&
    primaryChallenge === 0
  ) {
    if (totals.mixedWeight > 0) {
      return 'MIXED';
    }
    return 'UNAVAILABLE';
  }

  if (
    primarySupport > 0 &&
    primaryChallenge > 0
  ) {
    return 'MIXED';
  }

  if (primarySupport > primaryChallenge) {
    return 'SUPPORT';
  }

  if (primaryChallenge > primarySupport) {
    return 'CHALLENGE';
  }

  return 'MIXED';
}

function resolveStructuralStrength(
  totals: StructuralTotals,
  direction: CareerStructuralDirection
): CareerStructuralStrength {
  const primaryTotal =
    totals.primarySupport +
    totals.primaryChallenge;

  if (primaryTotal === 0) {
    if (totals.mixedWeight > 0) {
      return 'MIXED';
    }
    return 'UNDETERMINED';
  }

  const primaryDominance =
    Math.abs(
      totals.primarySupport -
      totals.primaryChallenge
    ) / primaryTotal;

  if (direction === 'SUPPORT') {
    if (primaryDominance >= 0.75) {
      return 'VERY_STRONG';
    }

    if (primaryDominance >= 0.50) {
      return 'STRONG';
    }

    return 'MODERATE';
  }

  if (direction === 'CHALLENGE') {
    if (primaryDominance >= 0.75) {
      return 'VERY_WEAK';
    }

    if (primaryDominance >= 0.50) {
      return 'WEAK';
    }

    return 'MIXED';
  }

  if (direction === 'MIXED') {
    if (totals.primarySupport > totals.primaryChallenge) {
      if (primaryDominance >= 0.75) {
        return 'VERY_STRONG';
      }
      if (primaryDominance >= 0.50) {
        return 'STRONG';
      }
      if (primaryDominance >= 0.25) {
        return 'MODERATE';
      }
      return 'MIXED';
    }
    if (totals.primaryChallenge > totals.primarySupport) {
      if (primaryDominance >= 0.75) {
        return 'VERY_WEAK';
      }
      if (primaryDominance >= 0.50) {
        return 'WEAK';
      }
      return 'MIXED';
    }
    return 'MIXED';
  }

  return 'UNDETERMINED';
}

/**
 * C4 only surfaces conflict internal to the primary
 * structural layer.
 *
 * Cross-layer conflict resolution belongs to the
 * canonical reasoning/conflict-resolution stage.
 */
function detectStructuralConflicts(
  evidence: readonly CareerStructuralEvidence[]
): readonly CareerStructuralConflict[] {
  const seen = new Set<string>();
  const blocked = new Set(evidence.filter(item => item.conflictingSemantics).map(careerStructuralCorrelationKey));
  const primary = evidence.filter(item => {
    if (item.role !== 'PRIMARY') return false;
    const key = careerStructuralCorrelationKey(item);
    if (blocked.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const support =
    primary
      .filter(
        (item) =>
          item.direction === 'SUPPORT'
      )
      .reduce(
        (sum, item) => sum + item.weight,
        0
      );

  const challenge =
    primary
      .filter(
        (item) =>
          item.direction === 'CHALLENGE'
      )
      .reduce(
        (sum, item) => sum + item.weight,
        0
      );

  if (
    support === 0 ||
    challenge === 0
  ) {
    return Object.freeze([]);
  }

  const total =
    support + challenge;

  return Object.freeze([
    Object.freeze({
      evidenceIds: Object.freeze(
        primary
          .filter(
            (item) =>
              item.direction === 'SUPPORT' ||
              item.direction === 'CHALLENGE'
          )
          .map((item) => item.id)
      ),

      supportWeight:
        support,

      challengeWeight:
        challenge,

      ratio:
        Math.min(
          support,
          challenge
        ) / total,

      statement:
        'Primary Career structure contains both supporting and challenging relationships.'
    })
  ]);
}

function createStructuralStatement(
  direction: CareerStructuralDirection,
  strength: CareerStructuralStrength,
  totals: StructuralTotals
): string {
  if (direction === 'UNAVAILABLE') {
    return (
      'Career structural reasoning is unavailable because ' +
      'no usable Career house relationship evidence is present.'
    );
  }

  const primary =
    totals.primarySupport +
    totals.primaryChallenge;

  const secondary =
    totals.supportingSupport +
    totals.supportingChallenge +
    totals.challengingSupport +
    totals.challengingChallenge;

  return [
    `Career structural direction: ${direction}.`,
    `Structural strength: ${strength}.`,
    `Primary structural weight: ${primary}.`,
    `Secondary structural weight: ${secondary}.`,
    `Mixed structural weight: ${totals.mixedWeight}.`
  ].join(' ');
}

export function resolveCareerStructuralReasoning(
  semantics: readonly CareerHouseRelationshipSemantic[]
): CareerStructuralReasoning {
  const deduplicatedSemantics = deduplicateSemantics(semantics);

  const groups = new Map<string, CareerHouseRelationshipSemantic[]>();
  for (const semantic of deduplicatedSemantics) {
    const key = careerStructuralSemanticKey(semantic);
    const group = groups.get(key) ?? [];
    group.push(semantic);
    groups.set(key, group);
  }
  // A conflicting qualification is state of one occurrence, not a new occurrence.
  // Preserve competing states for audit without picking a directional winner.
  const evidence = Object.freeze([...groups.values()].map(group => {
    if (group.length === 1) return createStructuralEvidence(group[0]);
    const ordered = [...group].sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const first = ordered[0];
    const statement = 'Conflicting semantic versions of one career relationship; direction not established.';
    const semantic = Object.freeze({
      ...first, effect: 'NEUTRAL' as const, qualificationStatus: 'UNQUALIFIED' as const,
      lordAQualification: undefined, lordBQualification: undefined, statement
    });
    return Object.freeze({
      ...createStructuralEvidence(semantic), direction: 'NEUTRAL' as const,
      conflictingSemantics: Object.freeze(ordered)
    });
  }));

  const totals =
    aggregateEvidence(evidence);

  const direction =
    resolveStructuralDirection(
      totals
    );

  const strength =
    resolveStructuralStrength(
      totals,
      direction
    );

  const conflicts =
    detectStructuralConflicts(
      evidence
    );

  const primaryEvidenceIds =
    Object.freeze(
      evidence
        .filter(
          (item) =>
            item.role === 'PRIMARY'
        )
        .map(
          (item) => item.id
        )
    );

  const supportingEvidenceIds =
    Object.freeze(
      evidence
        .filter(
          (item) =>
            item.role === 'SUPPORTING'
        )
        .map(
          (item) => item.id
        )
    );

  const challengingEvidenceIds =
    Object.freeze(
      evidence
        .filter(
          (item) =>
            item.role === 'CHALLENGING'
        )
        .map(
          (item) => item.id
        )
    );

  return Object.freeze({
    direction,
    strength,

    primarySupport:
      totals.primarySupport,

    primaryChallenge:
      totals.primaryChallenge,

    supportingSupport:
      totals.supportingSupport,

    supportingChallenge:
      totals.supportingChallenge,

    challengingSupport:
      totals.challengingSupport,

    challengingChallenge:
      totals.challengingChallenge,

    mixedWeight:
      totals.mixedWeight,

    evidence,

    primaryEvidenceIds,

    supportingEvidenceIds,

    challengingEvidenceIds,

    conflicts,

    statement:
      createStructuralStatement(
        direction,
        strength,
        totals
      )
  });
}

export function resolveCareerStructuralReasoningFromRelationships(
  relationships: readonly CareerHouseRelationship[]
): CareerStructuralReasoning {
  const semantics =
    interpretCareerHouseRelationships(
      relationships
    );

  return resolveCareerStructuralReasoning(
    semantics
  );
}
