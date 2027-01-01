import type {
  CareerHouseRelationship,
  CareerHouseRelationshipType
} from './careerHouseRelationship';

import {
  resolveRelationshipRelevance,
  resolveRelationshipEffect,
  resolveRelationshipStrength,
  resolveConditionalCareerRelationship,
  resolveQualifiedRelationshipEffect
} from './careerRelationshipRules';
import type {
  CareerLordQualification,
  CareerPlanetaryConditionResult
} from './careerPlanetaryCondition';
import { resolveCareerLordQualification } from './careerPlanetaryCondition';

export type CareerHouseRelationshipEffect =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerHouseRelationshipRelevance =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerHouseRelationshipSemanticStrength =
  | 'STRONG'
  | 'MODERATE'
  | 'WEAK';

export type CareerHouseRelationshipQualificationStatus =
  | 'QUALIFIED'
  | 'PARTIALLY_QUALIFIED'
  | 'UNQUALIFIED';

export type CareerHouseRelationshipFacet =
  | 'EMPLOYMENT_SERVICE'
  | 'ADVERSITY_DISPUTE'
  | 'CAREER'
  | 'CONTEXT';

export interface CareerHouseRelationshipSemantic {
  readonly relationship: CareerHouseRelationship;
  readonly relationshipType: CareerHouseRelationshipType;
  readonly relevance: CareerHouseRelationshipRelevance;
  readonly effect: CareerHouseRelationshipEffect;
  /**
   * Structural semantic strength of the relationship itself.
   *
   * This is not Career domain strength and must not be used
   * as a final Career score or conclusion.
   */
  readonly strength: CareerHouseRelationshipSemanticStrength;
  readonly conditional: boolean;
  readonly qualificationStatus?: CareerHouseRelationshipQualificationStatus;
  readonly facet?: CareerHouseRelationshipFacet;
  readonly lordAQualification?: CareerLordQualification;
  readonly lordBQualification?: CareerLordQualification;
  readonly statement: string;
}

function resolveRelevance(
  houseA: number,
  houseB: number
): CareerHouseRelationshipRelevance {
  if (
    (houseA === 7 && houseB === 1) ||
    (houseA === 1 && houseB === 7)
  ) {
    return 'NEUTRAL';
  }
  return resolveRelationshipRelevance(houseA, houseB) as CareerHouseRelationshipRelevance;
}

function resolveEffect(
  houseA: number,
  houseB: number
): CareerHouseRelationshipEffect {
  if (
    (houseA === 7 && houseB === 1) ||
    (houseA === 1 && houseB === 7)
  ) {
    return 'NEUTRAL';
  }
  return resolveRelationshipEffect(houseA, houseB) as CareerHouseRelationshipEffect;
}

function resolveStrength(
  relationship: CareerHouseRelationship
): CareerHouseRelationshipSemanticStrength {
  return resolveRelationshipStrength(relationship.type) as CareerHouseRelationshipSemanticStrength;
}

export function resolveConditional(
  relationship: CareerHouseRelationship
): boolean {
  return resolveConditionalCareerRelationship(
    relationship.houseA,
    relationship.houseB
  );
}

export function resolveCareerRelationshipFacet(
  relationship: CareerHouseRelationship
): CareerHouseRelationshipFacet {
  if (relationship.houseA === 6 || relationship.houseB === 6) {
    return 'EMPLOYMENT_SERVICE';
  }
  if (
    (relationship.houseA === 7 && relationship.houseB === 1) ||
    (relationship.houseA === 1 && relationship.houseB === 7)
  ) {
    return 'CONTEXT';
  }
  return 'CAREER';
}

function createSemanticStatement(
  relationship: CareerHouseRelationship,
  relevance: CareerHouseRelationshipRelevance,
  effect: CareerHouseRelationshipEffect
): string {
  return [
    `Career relationship between houses ${relationship.houseA} and ${relationship.houseB}.`,
    relationship.reason,
    `Career relevance: ${relevance}.`,
    `Effect: ${effect}.`
  ].join(' ');
}

export function interpretCareerHouseRelationship(
  relationship: CareerHouseRelationship
): CareerHouseRelationshipSemantic {
  const relevance = resolveRelevance(
    relationship.houseA,
    relationship.houseB
  );

  const effect = resolveEffect(
    relationship.houseA,
    relationship.houseB
  );

  const strength = resolveStrength(
    relationship
  );

  const conditional = resolveConditional(
    relationship
  );

  const qualificationStatus: CareerHouseRelationshipQualificationStatus =
    conditional ? 'UNQUALIFIED' : 'QUALIFIED';
  const facet = resolveCareerRelationshipFacet(relationship);

  const statement = createSemanticStatement(
    relationship,
    relevance,
    effect
  );

  return Object.freeze({
    relationship,
    relationshipType: relationship.type,
    relevance,
    effect,
    strength,
    conditional,
    qualificationStatus,
    facet,
    statement
  });
}

export function interpretCareerHouseRelationshipFacets(
  relationship: CareerHouseRelationship
): readonly CareerHouseRelationshipSemantic[] {
  const employment = interpretCareerHouseRelationship(relationship);
  if (relationship.houseA !== 6 && relationship.houseB !== 6) {
    return Object.freeze([employment]);
  }

  const adversityEffect: CareerHouseRelationshipEffect =
    employment.effect === 'SUPPORT'
      ? 'NEUTRAL'
      : employment.effect === 'CHALLENGE' || employment.effect === 'MIXED'
        ? employment.effect
        : 'NEUTRAL';
  const employmentEffect: CareerHouseRelationshipEffect =
    employment.effect === 'SUPPORT' || employment.effect === 'MIXED'
      ? 'SUPPORT'
      : 'NEUTRAL';

  const employmentSemantic = Object.freeze({
    ...employment,
    facet: 'EMPLOYMENT_SERVICE' as const,
    effect: employmentEffect,
    statement:
      `Employment/service facet. ${createSemanticStatement(
        relationship,
        employment.relevance,
        employmentEffect
      )}`
  });
  const adversitySemantic = Object.freeze({
    ...employment,
    facet: 'ADVERSITY_DISPUTE' as const,
    effect: adversityEffect,
    statement:
      `Adversity/dispute facet. ${createSemanticStatement(
        relationship,
        employment.relevance,
        adversityEffect
      )}`
  });

  return Object.freeze([employmentSemantic, adversitySemantic]);
}

export function interpretCareerHouseRelationships(
  relationships: readonly CareerHouseRelationship[]
): readonly CareerHouseRelationshipSemantic[] {
  return Object.freeze(
    relationships.flatMap(relationship =>
      interpretCareerHouseRelationshipFacets(relationship)
    )
  );
}

export function requalifyCareerHouseRelationshipSemantics(
  semantics: readonly CareerHouseRelationshipSemantic[],
  conditions: readonly CareerPlanetaryConditionResult[]
): readonly CareerHouseRelationshipSemantic[] {
  const conditionByPlanet = new Map(
    conditions.map(condition => [condition.planet, condition] as const)
  );

  return Object.freeze(semantics.map(semantic => {
    const lordA = semantic.relationship.lordA
      ? resolveCareerLordQualification(conditionByPlanet.get(semantic.relationship.lordA))
      : undefined;
    const lordB = semantic.relationship.lordB
      ? resolveCareerLordQualification(conditionByPlanet.get(semantic.relationship.lordB))
      : undefined;

    const resolved = resolveQualifiedRelationshipEffect(
      semantic.relationship,
      lordA,
      lordB
    );
    let effect = resolved.effect;
    if (semantic.facet === 'EMPLOYMENT_SERVICE') {
      effect = resolved.effect === 'SUPPORT' || resolved.effect === 'MIXED'
        ? 'SUPPORT'
        : 'NEUTRAL';
    } else if (semantic.facet === 'ADVERSITY_DISPUTE') {
      effect = resolved.effect === 'CHALLENGE' || resolved.effect === 'MIXED'
        ? 'CHALLENGE'
        : 'NEUTRAL';
    }

    return Object.freeze({
      ...semantic,
      effect,
      qualificationStatus: resolved.qualificationStatus,
      conditional: semantic.conditional,
      ...(lordA ? { lordAQualification: lordA } : {}),
      ...(lordB ? { lordBQualification: lordB } : {}),
      statement: createSemanticStatement(
        semantic.relationship,
        semantic.relevance,
        effect
      )
    });
  }));
}
