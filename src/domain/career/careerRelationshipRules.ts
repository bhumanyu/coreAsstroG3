/**
 * Canonical Career Relationship Rules
 *
 * This module is the single canonical source of truth for career house relationship
 * relevance, effect, and strength rules. Both C4 (careerHouseRelationshipSemantics) and
 * C7 (careerLordRelationshipSemantics) delegate to these functions to ensure rule
 * consistency across the Career pipeline.
 *
 * If a rule changes (e.g., "10 + 11 → SUPPORT"), it changes in exactly one place here,
 * and both C4 structural evidence and C7 output reflect the change.
 */

import type { CareerHouseRelationshipType } from './careerHouseRelationship';
import { classifyCareerHouse } from './careerTypes';
import type { CareerLordQualification } from './careerPlanetaryCondition';

export type CareerRelationshipRelevance =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerRelationshipEffect =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerRelationshipSemanticStrength =
  | 'STRONG'
  | 'MODERATE'
  | 'WEAK';

export type CareerRelationshipQualificationStatus =
  | 'QUALIFIED'
  | 'PARTIALLY_QUALIFIED'
  | 'UNQUALIFIED';

const CAREER_RELATIONSHIP_STRENGTH: Readonly<
  Record<CareerHouseRelationshipType, CareerRelationshipSemanticStrength>
> = Object.freeze({
  EXCHANGE: 'STRONG',
  COMMON_LORD: 'STRONG',
  LORD_IN_HOUSE: 'MODERATE',
  LORD_CONJUNCTION: 'MODERATE',
  LORD_ASPECT: 'MODERATE',
  HOUSE_ASPECT: 'WEAK'
});

/**
 * Resolves the career relevance of a relationship between two houses.
 *
 * Relevance is determined by the career classification of the houses:
 * - PRIMARY: if either house is a PRIMARY career house (10)
 * - MIXED: if one house is SUPPORTING and the other is CHALLENGING
 * - CHALLENGING: if both houses are CHALLENGING
 * - SUPPORTING: if both houses are SUPPORTING
 * - NEUTRAL: otherwise
 */
export function resolveRelationshipRelevance(
  houseA: number,
  houseB: number
): CareerRelationshipRelevance {
  const relevanceA = classifyCareerHouse(houseA);
  const relevanceB = classifyCareerHouse(houseB);

  if (
    isContextualCareerRelationship(houseA, houseB)
  ) {
    return 'NEUTRAL';
  }
  if (
    (houseA === 10 && houseB === 7) ||
    (houseA === 7 && houseB === 10)
  ) {
    return 'PRIMARY';
  }

  if (relevanceA === 'PRIMARY' || relevanceB === 'PRIMARY') {
    return 'PRIMARY';
  }

  if (
    (relevanceA === 'SUPPORTING' && relevanceB === 'CHALLENGING') ||
    (relevanceA === 'CHALLENGING' && relevanceB === 'SUPPORTING')
  ) {
    return 'MIXED';
  }

  if (relevanceA === 'CHALLENGING' && relevanceB === 'CHALLENGING') {
    return 'CHALLENGING';
  }

  if (relevanceA === 'SUPPORTING' && relevanceB === 'SUPPORTING') {
    return 'SUPPORTING';
  }

  return 'NEUTRAL';
}

/**
 * Resolves the effect of a relationship between two houses.
 *
 * Effect is determined by the career classification of the houses:
 * - SUPPORT: PRIMARY + SUPPORTING, or SUPPORTING + SUPPORTING
 * - CHALLENGE: PRIMARY + CHALLENGING, or CHALLENGING + CHALLENGING
 * - MIXED: SUPPORTING + CHALLENGING
 * - NEUTRAL: otherwise
 */
export function resolveRelationshipEffect(
  houseA: number,
  houseB: number
): CareerRelationshipEffect {
  const relevanceA = classifyCareerHouse(houseA);
  const relevanceB = classifyCareerHouse(houseB);

  if (
    isContextualCareerRelationship(houseA, houseB)
  ) {
    return 'NEUTRAL';
  }
  if (
    (houseA === 10 && houseB === 7) ||
    (houseA === 7 && houseB === 10)
  ) {
    return 'SUPPORT';
  }

  if (
    (relevanceA === 'PRIMARY' && relevanceB === 'SUPPORTING') ||
    (relevanceB === 'PRIMARY' && relevanceA === 'SUPPORTING')
  ) {
    return 'SUPPORT';
  }

  if (
    (relevanceA === 'PRIMARY' && relevanceB === 'CHALLENGING') ||
    (relevanceB === 'PRIMARY' && relevanceA === 'CHALLENGING')
  ) {
    return 'CHALLENGE';
  }

  if (relevanceA === 'SUPPORTING' && relevanceB === 'SUPPORTING') {
    return 'SUPPORT';
  }

  if (relevanceA === 'CHALLENGING' && relevanceB === 'CHALLENGING') {
    return 'CHALLENGE';
  }

  if (
    (relevanceA === 'SUPPORTING' && relevanceB === 'CHALLENGING') ||
    (relevanceA === 'CHALLENGING' && relevanceB === 'SUPPORTING')
  ) {
    return 'MIXED';
  }

  return 'NEUTRAL';
}

/** All secondary-secondary pairs are non-conditional context, not directional career evidence. */
export function isContextualCareerRelationship(houseA: number, houseB: number): boolean {
  return classifyCareerHouse(houseA) === 'SECONDARY' &&
    classifyCareerHouse(houseB) === 'SECONDARY';
}

export function resolveConditionalCareerRelationship(
  houseA: number,
  houseB: number
): boolean {
  if (isContextualCareerRelationship(houseA, houseB)) return false;
  return [houseA, houseB].some(house =>
    house === 6 ||
    house === 7 ||
    house === 8 ||
    house === 10 ||
    house === 11 ||
    house === 12
  );
}

type LordDirection = CareerLordQualification['direction'];

export function combineCareerLordDirections(a: LordDirection, b: LordDirection): LordDirection {
  if (a === 'NEUTRAL') return b;
  if (b === 'NEUTRAL') return a;
  if (a === 'MIXED' || b === 'MIXED' || a !== b) return 'MIXED';
  return a;
}

function knownLordDirection(lord: CareerLordQualification | undefined): LordDirection {
  if (!lord || lord.qualificationStatus === 'UNQUALIFIED') return 'NEUTRAL';
  if (lord.qualificationStatus === 'QUALIFIED') return lord.direction;
  const support = lord.supportingFactors.length > 0;
  const challenge = lord.challengingFactors.length > 0;
  return support && challenge ? 'MIXED' : support ? 'SUPPORT' : challenge ? 'CHALLENGE' : 'NEUTRAL';
}

export function resolveQualifiedRelationshipEffect(
  relationship: import('./careerHouseRelationship').CareerHouseRelationship,
  lordAQualification: CareerLordQualification | undefined,
  lordBQualification: CareerLordQualification | undefined
): {
  readonly baseEffect: CareerRelationshipEffect;
  readonly effect: CareerRelationshipEffect;
  readonly qualificationStatus: CareerRelationshipQualificationStatus;
  readonly facet?: 'CONTEXT';
} {
  const { houseA, houseB } = relationship;
  const baseEffect = resolveRelationshipEffect(houseA, houseB);
  if (isContextualCareerRelationship(houseA, houseB)) {
    return Object.freeze({ baseEffect, effect: 'NEUTRAL', qualificationStatus: 'QUALIFIED', facet: 'CONTEXT' });
  }
  if (!resolveConditionalCareerRelationship(houseA, houseB)) {
    return Object.freeze({ baseEffect, effect: baseEffect, qualificationStatus: 'QUALIFIED' });
  }

  const statusA = lordAQualification?.qualificationStatus ?? 'UNQUALIFIED';
  const statusB = lordBQualification?.qualificationStatus ?? 'UNQUALIFIED';
  const qualificationStatus = statusA === 'UNQUALIFIED' || statusB === 'UNQUALIFIED'
    ? 'UNQUALIFIED'
    : statusA === 'PARTIALLY_QUALIFIED' || statusB === 'PARTIALLY_QUALIFIED'
      ? 'PARTIALLY_QUALIFIED' : 'QUALIFIED';
  if (qualificationStatus === 'UNQUALIFIED') {
    return Object.freeze({ baseEffect, effect: 'NEUTRAL', qualificationStatus });
  }
  const combined = combineCareerLordDirections(
    knownLordDirection(lordAQualification), knownLordDirection(lordBQualification)
  );
  // Preserve the structural meaning; condition may qualify it, never erase it.
  // 10L–8L / 10L–12L: supportive lords qualify the challenging base to MIXED.
  // 10L–11L / 10L–7L: challenging lords qualify the supportive base to MIXED.
  // A neutral base never becomes directional. A mixed base remains mixed until
  // an independently approved refinement rule exists. Fully assessed neutral
  // lord directions defer to the base; partial with no known direction does not.
  let effect: CareerRelationshipEffect = baseEffect;
  if (baseEffect === 'NEUTRAL' ||
      (combined === 'NEUTRAL' && qualificationStatus === 'PARTIALLY_QUALIFIED')) {
    effect = 'NEUTRAL';
  } else if (baseEffect === 'SUPPORT' && (combined === 'CHALLENGE' || combined === 'MIXED')) {
    effect = 'MIXED';
  } else if (baseEffect === 'CHALLENGE' && (combined === 'SUPPORT' || combined === 'MIXED')) {
    effect = 'MIXED';
  }
  return Object.freeze({ baseEffect, effect, qualificationStatus });
}

/**
 * Resolves the semantic strength of a relationship based on its type.
 *
 * Strength mapping:
 * - STRONG: EXCHANGE, COMMON_LORD
 * - MODERATE: LORD_IN_HOUSE, LORD_CONJUNCTION, LORD_ASPECT
 * - WEAK: HOUSE_ASPECT
 */
export function resolveRelationshipStrength(
  relationshipType: CareerHouseRelationshipType
): CareerRelationshipSemanticStrength {
  return CAREER_RELATIONSHIP_STRENGTH[relationshipType];
}
