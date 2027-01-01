import type { Planet } from '../../types';

import {
  classifyCareerHouse
} from './careerTypes';

import type {
  CareerHouseRelationship,
  CareerHouseRelationshipType
} from './careerHouseRelationship';

import {
  careerHouseRelationshipKey
} from './careerHouseRelationship';

import {
  resolveRelationshipRelevance,
  resolveRelationshipEffect,
  resolveRelationshipStrength
} from './careerRelationshipRules';
import type {
  CareerHouseRelationshipQualificationStatus,
  CareerHouseRelationshipFacet,
  CareerHouseRelationshipSemantic
} from './careerHouseRelationshipSemantics';
import { resolveConditional, resolveCareerRelationshipFacet } from './careerHouseRelationshipSemantics';
import type { CareerLordQualification } from './careerPlanetaryCondition';

export type CareerLordRole =
  | 'PRIMARY_LORD'
  | 'SUPPORTING_LORD'
  | 'CHALLENGING_LORD'
  | 'NEUTRAL_LORD'
  | 'SHARED_LORD';

export type CareerLordRelationshipEffect =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerLordRelationshipRelevance =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerLordRelationshipSemanticStrength =
  | 'STRONG'
  | 'MODERATE'
  | 'WEAK';

export interface CareerLordRelationshipSemantic {
  readonly occurrenceId?: string;
  /**
   * C4 `CareerStructuralEvidence.id` passthrough: the authoritative source
   * occurrence identity supplied by the upstream structural producer.
   * Distinct from `occurrenceId`, which is a generated content key derived
   * from the relationship tuple and is not a source identity.
   */
  readonly sourceOccurrenceId?: string;
  readonly identityDiagnostic?: 'DUPLICATE_OCCURRENCE_ID';
  readonly relationship: CareerHouseRelationship;
  readonly relationshipType: CareerHouseRelationshipType;
  readonly lordA?: Planet;
  readonly lordB?: Planet;
  readonly lordARole: CareerLordRole;
  readonly lordBRole: CareerLordRole;
  readonly relevance: CareerLordRelationshipRelevance;
  readonly effect: CareerLordRelationshipEffect;
  readonly strength: CareerLordRelationshipSemanticStrength;
  readonly conditional: boolean;
  readonly qualificationStatus: CareerHouseRelationshipQualificationStatus;
  readonly facet?: CareerHouseRelationshipFacet;
  readonly lordAQualification?: CareerLordQualification;
  readonly lordBQualification?: CareerLordQualification;
  readonly statement: string;
}

/**
 * This content key is unique only for a distinct (type, participants,
 * placements) tuple within one chart's C4 output.
 */
function relationshipOccurrenceId(
  relationship: CareerHouseRelationship,
  facet: CareerHouseRelationshipFacet
): string {
  const participants = [
    [
      relationship.houseA,
      relationship.lordA ?? null,
      relationship.lordAHouse ?? null
    ],
    [
      relationship.houseB,
      relationship.lordB ?? null,
      relationship.lordBHouse ?? null
    ]
  ].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));

  return `C7:RELATIONSHIP:${JSON.stringify([relationship.type, participants, facet])}`;
}



function mapHouseDirectionToLordRole(
  direction: 'PRIMARY' | 'SUPPORTING' | 'CHALLENGING' | 'SECONDARY' | 'NEUTRAL'
): CareerLordRole {
  switch (direction) {
    case 'PRIMARY':
      return 'PRIMARY_LORD';
    case 'SUPPORTING':
      return 'SUPPORTING_LORD';
    case 'CHALLENGING':
      return 'CHALLENGING_LORD';
    case 'SECONDARY':
    case 'NEUTRAL':
      return 'NEUTRAL_LORD';
  }
}

function resolveLordRole(
  relationship: CareerHouseRelationship,
  isLordA: boolean
): CareerLordRole {
  if (relationship.type === 'COMMON_LORD') {
    return 'SHARED_LORD';
  }

  const house = isLordA ? relationship.houseA : relationship.houseB;
  const houseDirection = classifyCareerHouse(house);
  return mapHouseDirectionToLordRole(houseDirection);
}

function resolveRelevance(
  houseA: number,
  houseB: number
): CareerLordRelationshipRelevance {
  return resolveRelationshipRelevance(houseA, houseB) as CareerLordRelationshipRelevance;
}

function resolveEffect(
  houseA: number,
  houseB: number
): CareerLordRelationshipEffect {
  return resolveRelationshipEffect(houseA, houseB) as CareerLordRelationshipEffect;
}

function resolveStrength(
  relationshipType: CareerHouseRelationshipType
): CareerLordRelationshipSemanticStrength {
  return resolveRelationshipStrength(relationshipType) as CareerLordRelationshipSemanticStrength;
}

function createStatement(
  relationship: CareerHouseRelationship,
  relevance: CareerLordRelationshipRelevance,
  effect: CareerLordRelationshipEffect,
  lordARole: CareerLordRole,
  lordBRole: CareerLordRole
): string {
  return [
    `Career lord relationship between houses ${relationship.houseA} and ${relationship.houseB}.`,
    relationship.reason,
    `Lord A role: ${lordARole}.`,
    `Lord B role: ${lordBRole}.`,
    `Career relevance: ${relevance}.`,
    `Effect: ${effect}.`
  ].join(' ');
}

function removeCollidingGeneratedRelationshipIds(
  relationships: readonly CareerLordRelationshipSemantic[]
): readonly CareerLordRelationshipSemantic[] {
  const occurrenceCounts = new Map<string, number>();
  for (const relationship of relationships) {
    const id = relationship.occurrenceId;
    if (id) occurrenceCounts.set(id, (occurrenceCounts.get(id) ?? 0) + 1);
  }

  return Object.freeze(relationships.map(relationship => {
    const id = relationship.occurrenceId;
    if (id && occurrenceCounts.get(id) !== 1) {
      const { occurrenceId: _collision, ...unidentified } = relationship;
      return Object.freeze({
        ...unidentified,
        identityDiagnostic: 'DUPLICATE_OCCURRENCE_ID' as const
      });
    }
    return relationship;
  }));
}

export interface CareerLordRelationshipSourceInput {
  readonly relationship: CareerHouseRelationship;
  readonly sourceOccurrenceId?: string;
  readonly c4Semantic?: CareerHouseRelationshipSemantic;
}

function hasRecordedSourceOccurrenceId(
  id: string | undefined
): id is string {
  return typeof id === 'string' &&
    id.trim().length > 0 &&
    id.trim() !== 'NOT_RECORDED';
}

function isRelationshipSourceInput(
  item: CareerHouseRelationship | CareerLordRelationshipSourceInput
): item is CareerLordRelationshipSourceInput {
  return 'relationship' in item;
}

function removeCollidingSourceOccurrenceIds(
  relationships: readonly CareerLordRelationshipSemantic[]
): readonly CareerLordRelationshipSemantic[] {
  const sourceIdCounts = new Map<string, number>();
  for (const relationship of relationships) {
    const id = relationship.sourceOccurrenceId;
    if (hasRecordedSourceOccurrenceId(id)) {
      sourceIdCounts.set(id, (sourceIdCounts.get(id) ?? 0) + 1);
    }
  }

  return Object.freeze(relationships.map(relationship => {
    const id = relationship.sourceOccurrenceId;
    if (hasRecordedSourceOccurrenceId(id) && sourceIdCounts.get(id) !== 1) {
      const { sourceOccurrenceId: _collision, ...unidentified } = relationship;
      return Object.freeze({
        ...unidentified,
        identityDiagnostic: 'DUPLICATE_OCCURRENCE_ID' as const
      });
    }
    return relationship;
  }));
}

export function interpretCareerLordRelationship(
  relationship: CareerHouseRelationship,
  sourceOccurrenceId?: string,
  c4Semantic?: CareerHouseRelationshipSemantic
): CareerLordRelationshipSemantic {
  const relevance = resolveRelevance(
    relationship.houseA,
    relationship.houseB
  );

  const effect = resolveEffect(
    relationship.houseA,
    relationship.houseB
  );

  const strength = resolveStrength(
    relationship.type
  );

  const lordARole = resolveLordRole(relationship, true);
  const lordBRole = resolveLordRole(relationship, false);
  const conditional = c4Semantic?.conditional ?? resolveConditional(relationship);
  const qualificationStatus =
    c4Semantic?.qualificationStatus ??
    (conditional ? 'UNQUALIFIED' : 'QUALIFIED');
  const facet = c4Semantic?.facet ?? resolveCareerRelationshipFacet(relationship);
  const resolvedEffect = c4Semantic?.effect ?? effect;
  const resolvedRelevance = c4Semantic?.relevance ?? relevance;
  const resolvedStrength = c4Semantic?.strength ?? strength;

  return Object.freeze({
    occurrenceId: relationshipOccurrenceId(relationship, facet),
    ...(hasRecordedSourceOccurrenceId(sourceOccurrenceId) ? { sourceOccurrenceId } : {}),
    relationship,
    relationshipType: relationship.type,
    lordA: relationship.lordA,
    lordB: relationship.lordB,
    lordARole,
    lordBRole,
    relevance: resolvedRelevance,
    effect: resolvedEffect,
    strength: resolvedStrength,
    conditional,
    qualificationStatus,
    facet,
    ...(c4Semantic?.lordAQualification
      ? { lordAQualification: c4Semantic.lordAQualification }
      : {}),
    ...(c4Semantic?.lordBQualification
      ? { lordBQualification: c4Semantic.lordBQualification }
      : {}),
    statement: createStatement(
      relationship,
      resolvedRelevance,
      resolvedEffect,
      lordARole,
      lordBRole
    ) + (qualificationStatus === 'QUALIFIED' ? '' : ' Qualification: ' + qualificationStatus + '; not established.') +
      (facet === 'EMPLOYMENT_SERVICE' || facet === 'ADVERSITY_DISPUTE'
        ? ' Correlated employment/adversity views of one relationship; independent facet qualification deferred.' : '')
  });
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function interpretCareerLordRelationships(
  relationships: readonly CareerHouseRelationship[]
): readonly CareerLordRelationshipSemantic[];
export function interpretCareerLordRelationships(
  relationships: readonly CareerLordRelationshipSourceInput[]
): readonly CareerLordRelationshipSemantic[];
export function interpretCareerLordRelationships(
  relationships: readonly (
    CareerHouseRelationship | CareerLordRelationshipSourceInput
  )[]
): readonly CareerLordRelationshipSemantic[] {
  const entries = relationships.flatMap(
    (item): readonly CareerLordRelationshipSourceInput[] => {
      if (isRelationshipSourceInput(item)) return [item];
      return [{ relationship: item }];
    }
  );
  const orderedEntries = [...entries].sort((a, b) =>
    careerHouseRelationshipKey(a.relationship).localeCompare(
      careerHouseRelationshipKey(b.relationship)
    ) ||
    // Distinct occurrences may share a semantic key. Order by the actual
    // producer identity, never use it to change relationship classification.
    compareText(
      hasRecordedSourceOccurrenceId(a.sourceOccurrenceId) ? a.sourceOccurrenceId : '',
      hasRecordedSourceOccurrenceId(b.sourceOccurrenceId) ? b.sourceOccurrenceId : ''
    ) ||
    // Keep diagnostic rows deterministic even when both IDs are unavailable
    // or collide. The ordered tuple is for ordering only, not identity.
    compareText(
      JSON.stringify([a.relationship.houseA, a.relationship.houseB, a.relationship.lordA,
        a.relationship.lordB, a.relationship.lordAHouse, a.relationship.lordBHouse, a.relationship.reason]),
      JSON.stringify([b.relationship.houseA, b.relationship.houseB, b.relationship.lordA,
        b.relationship.lordB, b.relationship.lordAHouse, b.relationship.lordBHouse, b.relationship.reason])
    )
  );
  return removeCollidingSourceOccurrenceIds(
    removeCollidingGeneratedRelationshipIds(
      orderedEntries.map(entry =>
        interpretCareerLordRelationship(
          entry.relationship,
          entry.sourceOccurrenceId,
          entry.c4Semantic
        )
      )
    )
  );
}
