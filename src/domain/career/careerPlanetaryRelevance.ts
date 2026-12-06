import { Planet } from '../../types';

import type { PlanetarySourceNature } from '../../engine/planetaryInfluence/aspectInfluence';

import {
  CAREER_PRIMARY_HOUSES,
  CAREER_SUPPORTING_HOUSES,
  CAREER_CHALLENGING_HOUSES
} from './careerTypes';

export type CareerPlanetRelevance =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'SECONDARY'
  | 'CONDITIONAL'
  | 'NEUTRAL';

/**
 * C5 relevance labels describe producer observations; they are not approved
 * CW-01 per-planet Dasha linkage rules.
 */
export type CareerPlanetRole =
  | 'CAREER_LORD'
  | 'SUPPORTING_LORD'
  | 'CHALLENGING_LORD'
  | 'HOUSE_OCCUPANT'
  | 'HOUSE_ASPECTOR'
  | 'RELATIONSHIP_PARTICIPANT'
  | 'YOGA_PARTICIPANT'
  | 'NATURAL_KARAKA';

export type CareerPlanetRelevanceReason =
  | 'PRIMARY_LORDSHIP'
  | 'SUPPORTING_LORDSHIP'
  | 'CHALLENGING_LORDSHIP'
  | 'CAREER_HOUSE_OCCUPANCY'
  | 'CAREER_HOUSE_ASPECT'
  | 'CAREER_RELATIONSHIP'
  | 'CAREER_YOGA'
  | 'NATURAL_KARAKA'
  | 'EXPLICIT_RULE';

export type CareerPlanetEffect =
  | 'SUPPORT'
  | 'CHALLENGE'
  | 'MIXED'
  | 'NEUTRAL';

export type CareerExpressionHint =
  | 'LEADERSHIP'
  | 'MANAGEMENT'
  | 'TECHNICAL'
  | 'COMMUNICATION'
  | 'ENTERPRISE'
  | 'SERVICE'
  | 'AUTHORITY';

export type CareerHouseAspectCategory =
  | 'PRIMARY'
  | 'SUPPORTING'
  | 'CHALLENGING';

/**
 * CW-05D C5: availability of the outgoing aspect feed that produced
 * careerHouseAspects. Mirrors the canonical resolveOutgoingPlanetaryAspects
 * availability semantics:
 *   AVAILABLE   — complete feed, including a legitimately empty result;
 *   PARTIAL     — degraded or incomplete feed (producer PARTIAL/UNKNOWN
 *                 status, malformed records, producer diagnostics);
 *   UNAVAILABLE — no trustworthy feed (missing report or records).
 * Only AVAILABLE permits C9 qualified-aspect eligibility; PARTIAL and
 * UNAVAILABLE are missing evidence, never negative evidence.
 */
export type CareerAspectFeedAvailability =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'UNAVAILABLE';

/**
 * CW-05D C5: qualified career-house aspect detail for one outgoing natal
 * aspect. Exposes the canonical natalGrahaDrishti aspect type, the target
 * career house, and the casting planet's classified source nature so that C9
 * can evaluate conditional activation eligibility without re-deriving drishti.
 *
 * `qualified` marks aspects onto the primary career house (10H): the approved
 * C9 policy evaluates benefic qualified aspects on adequate condition as
 * eligible and malefic qualified aspects on condition + functional nature.
 * Aspects onto supporting/challenging career houses remain visible for
 * provenance but never qualify for the C9 fallback.
 */
export interface CareerHouseAspectDetail {
  readonly aspectType: string;
  readonly targetHouse: number;
  readonly targetPlanet: Planet;
  readonly occurrenceId?: string;
  readonly houseCategory: CareerHouseAspectCategory;
  readonly qualified: boolean;
  readonly sourceNature: PlanetarySourceNature;
  readonly naturalNature?: 'BENEFIC' | 'MALEFIC';
  readonly functionalNature?: 'BENEFIC' | 'MALEFIC' | 'MIXED' | 'NEUTRAL';
}

export type CareerPlanetaryRelevanceEvidenceKind =
  | 'LORDSHIP'
  | 'OCCUPANCY'
  | 'ASPECT'
  | 'YOGA'
  | 'NATURAL_KARAKA';

export interface CareerPlanetaryRelevanceEvidenceOccurrence {
  readonly kind: CareerPlanetaryRelevanceEvidenceKind;
  readonly occurrenceId?: string;
  readonly identityDiagnostic?: 'DUPLICATE_OCCURRENCE_ID';
  readonly house?: number;
}

export interface CareerPlanetaryRelevance {
  readonly planet: Planet;
  readonly relevance: CareerPlanetRelevance;
  readonly roles: readonly CareerPlanetRole[];
  readonly reasons: readonly CareerPlanetRelevanceReason[];
  readonly effect: CareerPlanetEffect;
  readonly expressionHints: readonly CareerExpressionHint[];
  readonly relatedHouses: readonly number[];
  readonly relatedPlanets: readonly Planet[];
  readonly conditional: boolean;
  /**
   * CW-05D C5: outgoing career-house aspect detail. The interpreter always
   * normalizes this to an array — an empty array means "no qualified-aspect
   * evidence" (missing evidence, never negative evidence).
   */
  readonly careerHouseAspects?: readonly CareerHouseAspectDetail[];
  /**
   * CW-05D C5: availability of the aspect feed that produced
   * careerHouseAspects. Absent means the feed was never assessed — missing
   * evidence, never negative evidence.
   */
  readonly careerAspectFeedAvailability?: CareerAspectFeedAvailability;
  readonly evidenceOccurrences?: readonly CareerPlanetaryRelevanceEvidenceOccurrence[];
  readonly statement: string;
}

export interface CareerPlanetaryRelevanceContext {
  readonly planet: Planet;
  readonly ruledHouses: readonly number[];
  readonly occupiedHouse?: number;
  readonly aspectsCareerHouse: readonly number[];
  readonly careerRelationshipPlanets: readonly Planet[];
  readonly careerYogaParticipation: boolean;
  // Authoritative upstream-methodology override that is OR-combined with
  // CAREER_NATURAL_KARAKAS; either source independently marks the planet as a NATURAL_KARAKA.
  readonly naturalCareerKaraka: boolean;
  readonly explicitCareerRelevant: boolean;
  // CW-05D C5: validated outgoing career-house aspect detail (aspect type,
  // target house, source nature). Optional so direct context builders that
  // predate C5 aspect detail remain valid; the canonical integration always
  // populates it.
  readonly careerHouseAspects?: readonly CareerHouseAspectDetail[];
  // CW-05D C5: availability of the outgoing aspect feed. Optional so direct
  // context builders that predate the feed assessment remain valid; the
  // canonical integration always populates it.
  readonly careerAspectFeedAvailability?: CareerAspectFeedAvailability;
  readonly evidenceOccurrences?: readonly CareerPlanetaryRelevanceEvidenceOccurrence[];
}

// Built-in canonical karaka set. The naturalCareerKaraka boolean is an authoritative
// upstream-methodology override that is OR-combined with this set, so either source
// independently marks the planet as a NATURAL_KARAKA.
const CAREER_NATURAL_KARAKAS: ReadonlySet<Planet> = new Set([Planet.SATURN]);

export function isCareerNaturalKaraka(
  planet: Planet,
  explicitCareerKaraka: boolean
): boolean {
  return explicitCareerKaraka || CAREER_NATURAL_KARAKAS.has(planet);
}

function deduplicate<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)];
}

function classifyLordship(ruledHouses: readonly number[]): CareerPlanetRole[] {
  const roles: CareerPlanetRole[] = [];

  for (const house of ruledHouses) {
    if (CAREER_PRIMARY_HOUSES.has(house)) {
      roles.push('CAREER_LORD');
    } else if (CAREER_SUPPORTING_HOUSES.has(house)) {
      roles.push('SUPPORTING_LORD');
    } else if (CAREER_CHALLENGING_HOUSES.has(house)) {
      roles.push('CHALLENGING_LORD');
    }
  }

  return roles;
}

function resolveRelevance(
  roles: readonly CareerPlanetRole[],
  reasons: readonly CareerPlanetRelevanceReason[]
): CareerPlanetRelevance {
  if (roles.includes('CAREER_LORD')) {
    return 'PRIMARY';
  }

  if (
    roles.includes('SUPPORTING_LORD') ||
    roles.includes('CHALLENGING_LORD') ||
    roles.includes('HOUSE_OCCUPANT') ||
    roles.includes('HOUSE_ASPECTOR') ||
    roles.includes('RELATIONSHIP_PARTICIPANT')
  ) {
    return 'SUPPORTING';
  }

  if (reasons.includes('CAREER_YOGA') || reasons.includes('EXPLICIT_RULE')) {
    return 'CONDITIONAL';
  }

  if (roles.includes('NATURAL_KARAKA')) {
    return 'SECONDARY';
  }

  return 'NEUTRAL';
}

function resolveEffect(
  ruledHouses: readonly number[],
  occupiedHouse?: number
): CareerPlanetEffect {
  const allHouses = [...ruledHouses];
  if (occupiedHouse !== undefined) {
    allHouses.push(occupiedHouse);
  }

  const hasPrimary = allHouses.some(h => CAREER_PRIMARY_HOUSES.has(h));
  const hasSupporting = allHouses.some(h => CAREER_SUPPORTING_HOUSES.has(h));
  const hasChallenging = allHouses.some(h => CAREER_CHALLENGING_HOUSES.has(h));

  if (hasPrimary && hasSupporting && hasChallenging) {
    return 'MIXED';
  }

  if (hasPrimary && hasSupporting && !hasChallenging) {
    return 'SUPPORT';
  }

  if (hasPrimary && hasChallenging && !hasSupporting) {
    return 'CHALLENGE';
  }

  if (hasSupporting && hasChallenging && !hasPrimary) {
    return 'MIXED';
  }

  if (hasSupporting && !hasPrimary && !hasChallenging) {
    return 'SUPPORT';
  }

  if (hasChallenging && !hasPrimary && !hasSupporting) {
    return 'CHALLENGE';
  }

  if (hasPrimary && !hasSupporting && !hasChallenging) {
    return 'SUPPORT';
  }

  return 'NEUTRAL';
}

function resolveExpressionHints(planet: Planet): readonly CareerExpressionHint[] {
  switch (planet) {
    case Planet.SATURN:
      return Object.freeze(['MANAGEMENT', 'SERVICE', 'AUTHORITY']);
    case Planet.MERCURY:
      return Object.freeze(['TECHNICAL', 'COMMUNICATION']);
    case Planet.MARS:
      return Object.freeze(['LEADERSHIP', 'ENTERPRISE']);
    case Planet.SUN:
      return Object.freeze(['LEADERSHIP', 'AUTHORITY']);
    case Planet.JUPITER:
      return Object.freeze(['MANAGEMENT', 'ENTERPRISE']);
    default:
      return Object.freeze([]);
  }
}

function createStatement(
  planet: Planet,
  relevance: CareerPlanetRelevance,
  roles: readonly CareerPlanetRole[],
  reasons: readonly CareerPlanetRelevanceReason[],
  effect: CareerPlanetEffect,
  expressionHints: readonly CareerExpressionHint[],
  relatedHouses: readonly number[],
  relatedPlanets: readonly Planet[]
): string {
  const parts: string[] = [
    `Planet ${planet} has ${relevance.toLowerCase()} career relevance.`,
    `Roles: ${roles.join(', ')}.`,
    `Reasons: ${reasons.join(', ')}.`,
    `Effect: ${effect.toLowerCase()}.`
  ];

  if (expressionHints.length > 0) {
    parts.push(`Expression hints: ${expressionHints.join(', ')}.`);
  }

  if (relatedHouses.length > 0) {
    parts.push(`Related houses: ${relatedHouses.join(', ')}.`);
  }

  if (relatedPlanets.length > 0) {
    parts.push(`Related planets: ${relatedPlanets.join(', ')}.`);
  }

  return parts.join(' ');
}

export function interpretCareerPlanetaryRelevance(
  context: CareerPlanetaryRelevanceContext
): CareerPlanetaryRelevance {
  const { planet, ruledHouses, occupiedHouse, aspectsCareerHouse, careerRelationshipPlanets, careerYogaParticipation, naturalCareerKaraka, explicitCareerRelevant, careerHouseAspects, careerAspectFeedAvailability } = context;

  const roles: CareerPlanetRole[] = [];
  const reasons: CareerPlanetRelevanceReason[] = [];
  const relatedHouses: number[] = [];

  const lordshipRoles = classifyLordship(ruledHouses);
  roles.push(...lordshipRoles);
  relatedHouses.push(...ruledHouses);

  if (lordshipRoles.includes('CAREER_LORD')) {
    reasons.push('PRIMARY_LORDSHIP');
  }
  if (lordshipRoles.includes('SUPPORTING_LORD')) {
    reasons.push('SUPPORTING_LORDSHIP');
  }
  if (lordshipRoles.includes('CHALLENGING_LORD')) {
    reasons.push('CHALLENGING_LORDSHIP');
  }

  if (occupiedHouse !== undefined) {
    if (
      CAREER_PRIMARY_HOUSES.has(occupiedHouse) ||
      CAREER_SUPPORTING_HOUSES.has(occupiedHouse) ||
      CAREER_CHALLENGING_HOUSES.has(occupiedHouse)
    ) {
      roles.push('HOUSE_OCCUPANT');
      reasons.push('CAREER_HOUSE_OCCUPANCY');
      relatedHouses.push(occupiedHouse);
    }
  }

  const careerAspectHouses = aspectsCareerHouse.filter(
    (house) =>
      CAREER_PRIMARY_HOUSES.has(house) ||
      CAREER_SUPPORTING_HOUSES.has(house) ||
      CAREER_CHALLENGING_HOUSES.has(house)
  );
  if (careerAspectHouses.length > 0) {
    roles.push('HOUSE_ASPECTOR');
    reasons.push('CAREER_HOUSE_ASPECT');
    relatedHouses.push(...careerAspectHouses);
  }

  if (careerRelationshipPlanets.length > 0) {
    roles.push('RELATIONSHIP_PARTICIPANT');
    reasons.push('CAREER_RELATIONSHIP');
  }

  if (careerYogaParticipation) {
    roles.push('YOGA_PARTICIPANT');
    reasons.push('CAREER_YOGA');
  }

  if (isCareerNaturalKaraka(planet, naturalCareerKaraka)) {
    roles.push('NATURAL_KARAKA');
    reasons.push('NATURAL_KARAKA');
  }

  // TODO: A later evidence/provenance layer should carry the originating rule id
  // so EXPLICIT_RULE evidence is traceable.
  if (explicitCareerRelevant) {
    reasons.push('EXPLICIT_RULE');
  }

  const deduplicatedRoles = deduplicate(roles);
  const deduplicatedReasons = deduplicate(reasons);
  const deduplicatedRelatedHouses = deduplicate(relatedHouses);
  const deduplicatedRelatedPlanets = deduplicate(careerRelationshipPlanets);

  const relevance = resolveRelevance(deduplicatedRoles, deduplicatedReasons);
  const effect = resolveEffect(ruledHouses, occupiedHouse);
  const expressionHints = resolveExpressionHints(planet);

  const statement = createStatement(
    planet,
    relevance,
    deduplicatedRoles,
    deduplicatedReasons,
    effect,
    expressionHints,
    deduplicatedRelatedHouses,
    deduplicatedRelatedPlanets
  );

  return Object.freeze({
    planet,
    relevance,
    roles: Object.freeze(deduplicatedRoles),
    reasons: Object.freeze(deduplicatedReasons),
    effect,
    expressionHints,
    relatedHouses: Object.freeze(deduplicatedRelatedHouses),
    relatedPlanets: Object.freeze(deduplicatedRelatedPlanets),
    conditional: relevance === 'CONDITIONAL',
    careerHouseAspects: Object.freeze([...(careerHouseAspects ?? [])]),
    ...(careerAspectFeedAvailability !== undefined
      ? { careerAspectFeedAvailability }
      : {}),
    ...(context.evidenceOccurrences !== undefined
      ? { evidenceOccurrences: Object.freeze([...context.evidenceOccurrences]) }
      : {}),
    statement
  });
}

export function interpretCareerPlanetaryRelevanceBatch(
  contexts: readonly CareerPlanetaryRelevanceContext[]
): readonly CareerPlanetaryRelevance[] {
  return Object.freeze(
    contexts.map(interpretCareerPlanetaryRelevance)
  );
}
