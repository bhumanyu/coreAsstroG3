import type {
  CareerHouseRelationship,
  CareerHouseRelationshipType
} from './careerHouseRelationship';

import {
  resolveRelationshipRelevance,
  resolveRelationshipEffect,
  resolveRelationshipStrength,
  resolveConditionalCareerRelationship,
  resolveQualifiedRelationshipEffect,
  isContextualCareerRelationship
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
  readonly baseEffect?: CareerHouseRelationshipEffect;
  /**
   * Structural semantic strength of the relationship itself.
   *
   * This is not Career domain strength and must not be used
   * as a final Career score or conclusion.
   */
  readonly strength: CareerHouseRelationshipSemanticStrength;
  readonly conditional: boolean;
  readonly qualificationStatus: CareerHouseRelationshipQualificationStatus;
  readonly facet?: CareerHouseRelationshipFacet;
  readonly lordAQualification?: CareerLordQualification;
  readonly lordBQualification?: CareerLordQualification;
  readonly statement: string;
}

function resolveRelevance(
  houseA: number,
  houseB: number
): CareerHouseRelationshipRelevance {
  return resolveRelationshipRelevance(houseA, houseB) as CareerHouseRelationshipRelevance;
}

function resolveEffect(
  houseA: number,
  houseB: number
): CareerHouseRelationshipEffect {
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
    isContextualCareerRelationship(relationship.houseA, relationship.houseB)
  ) {
    return 'CONTEXT';
  }
  return 'CAREER';
}

function createSemanticStatement(
  relationship: CareerHouseRelationship,
  relevance: CareerHouseRelationshipRelevance,
  effect: CareerHouseRelationshipEffect,
  qualificationStatus: CareerHouseRelationshipQualificationStatus
): string {
  return [
    `Career relationship between houses ${relationship.houseA} and ${relationship.houseB}.`,
    relationship.reason,
    `Career relevance: ${relevance}.`,
    `Effect: ${effect}.`,
    ...(qualificationStatus === 'QUALIFIED' ? [] : [`Qualification: ${qualificationStatus}; not established.`])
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
    effect,
    qualificationStatus
  );

  return Object.freeze({
    relationship,
    relationshipType: relationship.type,
    relevance,
    effect,
    baseEffect: effect,
    strength,
    conditional,
    qualificationStatus,
    facet,
    statement
  });
}

function correlatedFacetStatement(statement: string): string {
  return statement + ' Correlated employment/service and adversity/dispute views of one relationship; independent facet qualification deferred.';
}

export function interpretCareerHouseRelationshipFacets(
  relationship: CareerHouseRelationship
): readonly CareerHouseRelationshipSemantic[] {
  const employment = interpretCareerHouseRelationship(relationship);
  if (relationship.houseA !== 6 && relationship.houseB !== 6) {
    return Object.freeze([employment]);
  }

  // These are correlated views of one relationship, not independent evidence.
  // Until facet-specific evidence rules exist, each retains the same base meaning.
  const employmentSemantic = Object.freeze({
    ...employment,
    facet: 'EMPLOYMENT_SERVICE' as const,
    statement: correlatedFacetStatement(employment.statement)
  });
  const adversitySemantic = Object.freeze({
    ...employment,
    facet: 'ADVERSITY_DISPUTE' as const,
    statement: correlatedFacetStatement(employment.statement)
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
    const effect = resolved.effect;
    const statement = createSemanticStatement(semantic.relationship, semantic.relevance, effect, resolved.qualificationStatus);

    return Object.freeze({
      ...semantic,
      effect,
      baseEffect: resolved.baseEffect,
      facet: resolved.facet ?? semantic.facet,
      qualificationStatus: resolved.qualificationStatus,
      conditional: semantic.conditional,
      ...(lordA ? { lordAQualification: lordA } : {}),
      ...(lordB ? { lordBQualification: lordB } : {}),
      statement: semantic.facet === 'EMPLOYMENT_SERVICE' || semantic.facet === 'ADVERSITY_DISPUTE'
        ? correlatedFacetStatement(statement) : statement
    });
  }));
}
