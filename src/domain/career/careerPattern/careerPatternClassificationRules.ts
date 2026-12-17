import type { CareerHouseNetwork } from '../careerGraph/careerHouseNetworkTypes';
import type { CareerPatternClassification, CareerPatternHouseRole } from './careerPatternTypes';
import type { ParivartanaCareerType } from './careerPatternTypes';
import type { CareerMechanismType } from '../careerMechanism/careerMechanismTypes';
import {
  hasDirectHouseRelationship,
  hasDirectedHouseRelationship,
  isDirectChain,
  getDirectChainRelationshipIds,
  getDirectedHouseRelationshipIds,
  getDirectHouseRelationshipIdsWithSeparation,
  buildLordshipMap
} from './careerPatternPredicates';
import { Planet } from '../../../types';

/**
 * P2-03 Career Pattern Classification Rules
 *
 * This module provides classification rules for Career patterns.
 *
 * This layer is pure structural pattern-identity/classification only - it does NOT calculate
 * strength, confidence, scores, qualification, activation, Dasha, D10, transit, mechanism,
 * or prediction anywhere in the output.
 *
 * BOUNDARY ENFORCEMENT: This module must NOT import from:
 * - careerDasha
 * - careerD10
 * - careerFinalSynthesis
 * - careerExpression*
 * - domain/timing
 *
 * PATHWAY VALIDATION CONTRACT:
 * Each specialized classification rule requires a structural pathway predicate before emitting
 * its semantic name. When the house set matches but the pathway is not structurally established,
 * the rule returns [] (the orchestrator's generic fallback handles it).
 *
 * Predicate mapping:
 * - classifySixTenEleven: requires isDirectChain([6, 10, 11])
 * - classifyTwoSixTenEleven: requires isDirectChain([2, 6, 10, 11])
 * - classifyThreeSixTenEleven: requires isDirectChain([3, 6, 10, 11])
 * - classifyFiveNineTen: requires isDirectChain([5, 9, 10])
 * - classifyNineTenEleven: requires isDirectChain([9, 10, 11])
 * - classifyTwoThreeSixTenEleven: requires isDirectChain([2, 3, 6, 10, 11])
 * - classifyTenEleven: requires hasDirectedHouseRelationship(10, 11)
 * - classifyNineTen: structural carrier only (no pathway predicate)
 */

/**
 * Career-relevant houses.
 */
export const CAREER_HOUSES = [2, 6, 10, 11] as const;

/**
 * Upachaya houses (houses of growth and improvement).
 */
export const UPACHAYA_HOUSES = [3, 6, 10, 11] as const;

/**
 * Type-safe helper to check if a house is a career house.
 */
export function isCareerHouse(house: number): boolean {
  return (CAREER_HOUSES as readonly number[]).includes(house);
}

/**
 * Frozen house-role map for 2-6-10-11 pattern.
 */
export const HOUSE_ROLES_2_6_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  2: 'WEALTH_HOUSE',
  6: 'SERVICE_HOUSE',
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Frozen house-role map for 3-6-10-11 pattern.
 */
export const HOUSE_ROLES_3_6_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  3: 'EFFORT_HOUSE',
  6: 'SERVICE_HOUSE',
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Frozen house-role map for 5-9-10 pattern.
 */
export const HOUSE_ROLES_5_9_10: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  5: 'CREATIVE_HOUSE',
  9: 'DHARMA_HOUSE',
  10: 'CAREER_HOUSE'
});

/**
 * Frozen house-role map for 9-10-11 pattern.
 */
export const HOUSE_ROLES_9_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  9: 'DHARMA_HOUSE',
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Frozen house-role map for 6-10-11 pattern.
 */
export const HOUSE_ROLES_6_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  6: 'SERVICE_HOUSE',
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Mechanism chain for Upachaya progression.
 * Per spec §12: SELF_EFFORT → SKILL_DEVELOPMENT → PROFESSIONALIZATION → PROFESSIONAL_GAINS
 */
export const UPACHAYA_MECHANISM_CHAIN: readonly CareerMechanismType[] = Object.freeze([
  'SELF_EFFORT',
  'SKILL_DEVELOPMENT',
  'PROFESSIONALIZATION',
  'PROFESSIONAL_GAINS'
]);

/**
 * Frozen house-role map for 2-3-6-10-11 pattern.
 */
export const HOUSE_ROLES_2_3_6_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  2: 'WEALTH_HOUSE',
  3: 'COMMUNICATION_HOUSE',
  6: 'SERVICE_HOUSE',
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Frozen house-role map for 10-11 pattern.
 */
export const HOUSE_ROLES_10_11: Readonly<Record<number, CareerPatternHouseRole>> = Object.freeze({
  10: 'CAREER_HOUSE',
  11: 'GAINS_HOUSE'
});

/**
 * Result of a pattern classification rule match.
 *
 * P2-06D: Added supportingRelationshipIds for fine-grained provenance tracking.
 * Classifiers may provide supportingRelationshipIds; defaults to empty array if not provided.
 */
export interface CareerPatternRuleMatch {
  readonly ruleId: string;
  readonly classification: CareerPatternClassification;
  readonly family: 'CAREER_HOUSE_NETWORK' | 'KENDRA_TRIKONA' | 'UPACHAYA' | 'PARIVARTANA';
  readonly houseRoles: Readonly<Record<number, CareerPatternHouseRole>>;
  readonly establishingRelationshipIds: readonly string[];
  readonly supportingRelationshipIds?: readonly string[];
}

/**
 * Classifies a 2-6-10-11 network as WEALTH_TO_SERVICE_TO_PROFESSION_TO_GAINS.
 * PREDICATE: requires isDirectChain([2, 6, 10, 11]).
 */
export function classifyTwoSixTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '2,6,10,11') {
    // Check pathway predicate: require direct chain 2→6→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [2, 6, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_2_6_10_11',
        classification: 'WEALTH_TO_SERVICE_TO_PROFESSION_TO_GAINS',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_2_6_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies a 3-6-10-11 network as UPACHAYA progression.
 * Per spec §12: extended with ordered-path semantics and mechanism chain.
 * 3→6→10→11 → SELF_EFFORT_TO_WORK_TO_PROFESSION_TO_GAINS
 * 6→10→11 → WORK_TO_PROFESSION_TO_GAINS
 * PREDICATE: requires isDirectChain for the respective pathway.
 */
export function classifyThreeSixTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  // Full 3-6-10-11 pathway
  if (sortedHouses.join(',') === UPACHAYA_HOUSES.join(',')) {
    // Check pathway predicate: require direct chain 3→6→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [3, 6, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_3_6_10_11_FULL_PATH',
        classification: 'UPACHAYA_PROGRESSION',
        family: 'UPACHAYA',
        houseRoles: HOUSE_ROLES_3_6_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  // 6-10-11 pathway (subset)
  if (sortedHouses.join(',') === '6,10,11') {
    // Check pathway predicate: require direct chain 6→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [6, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_6_10_11_SUB_PATH',
        classification: 'UPACHAYA_PROGRESSION',
        family: 'UPACHAYA',
        houseRoles: HOUSE_ROLES_6_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies a 5-9-10 network as CREATIVE_DHARMA_TO_PROFESSION.
 * NOT Raja Yoga - no lordship/functional info yet.
 * NOTE: Kendra-Trikona verification with real lord relationships is handled by
 * the dedicated kendraTrikonaDetector.ts (P2-06D). This remains a structural carrier.
 * PREDICATE: requires isDirectChain([5, 9, 10]).
 */
export function classifyFiveNineTen(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '5,9,10') {
    // Check pathway predicate: require direct chain 5→9→10
    const establishingIds = getDirectChainRelationshipIds(network, [5, 9, 10]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_5_9_10',
        classification: 'CREATIVE_DHARMA_TO_PROFESSION',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_5_9_10,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Canonical establishing/supporting evidence for a set of carrier houses.
 *
 * Per the resolved P2-07D interpretation: establishingRelationshipIds carries only
 * canonical establishing evidence — the union of getDirectHouseRelationshipIdsWithSeparation
 * establishing IDs across the carrier's unordered house pairs. LORD_OF edges establish
 * only through the existing common-lord-only promotion inside that predicate; every
 * non-promoted LORD_OF edge is demoted to supportingRelationshipIds.
 */
interface CanonicalHousePairEvidence {
  readonly establishingIds: readonly string[];
  readonly supportingIds: readonly string[];
}

function collectCanonicalHousePairEvidence(
  network: CareerHouseNetwork,
  houses: readonly number[]
): CanonicalHousePairEvidence {
  const sortedHouses = [...new Set(houses)].sort((a, b) => a - b);
  const establishing = new Set<string>();
  const supporting = new Set<string>();

  for (let i = 0; i < sortedHouses.length; i++) {
    for (let j = i + 1; j < sortedHouses.length; j++) {
      const pairResult = getDirectHouseRelationshipIdsWithSeparation(
        network,
        sortedHouses[i],
        sortedHouses[j]
      );
      for (const id of pairResult.establishingIds) establishing.add(id);
      for (const id of pairResult.supportingIds) supporting.add(id);
    }
  }

  // Demote every non-promoted LORD_OF edge to supporting context.
  for (const edge of network.relationships) {
    if (edge.type === 'LORD_OF' && !establishing.has(edge.identityKey)) {
      supporting.add(edge.identityKey);
    }
  }

  return {
    establishingIds: [...establishing].sort(),
    supportingIds: [...supporting].sort()
  };
}

/**
 * Classifies a 9-10 network as CAREER_HOUSE_NETWORK (structural carrier).
 * NOTE: Kendra-Trikona verification with real lord relationships is handled by
 * the dedicated kendraTrikonaDetector.ts (P2-06D). This remains a structural carrier.
 * Establishing evidence is scoped to the 9↔10 house pair only.
 */
export function classifyNineTen(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '9,10') {
    // Structural carrier only - no pathway predicate; canonical establishing
    // evidence scoped to the 9↔10 pair (same rule as the generic carrier).
    const evidence = collectCanonicalHousePairEvidence(network, [9, 10]);
    return [{
      ruleId: 'RULE_9_10',
      classification: 'CAREER_HOUSE_NETWORK',
      family: 'CAREER_HOUSE_NETWORK',
      houseRoles: Object.freeze({
        9: 'DHARMA_HOUSE',
        10: 'CAREER_HOUSE'
      }),
      establishingRelationshipIds: evidence.establishingIds,
      supportingRelationshipIds: evidence.supportingIds
    }];
  }

  return [];
}

/**
 * Classifies a 9-10-11 network as DHARMA_KARMA_ALIGNMENT.
 * PREDICATE: requires isDirectChain([9, 10, 11]).
 */
export function classifyNineTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '9,10,11') {
    // Check pathway predicate: require direct chain 9→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [9, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_9_10_11',
        classification: 'DHARMA_KARMA_ALIGNMENT',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_9_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies a 6-10-11 network as SERVICE_TO_PROFESSION_TO_GAINS.
 * PREDICATE: requires isDirectChain([6, 10, 11]).
 */
export function classifySixTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '6,10,11') {
    // Check pathway predicate: require direct chain 6→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [6, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_6_10_11',
        classification: 'SERVICE_TO_PROFESSION_TO_GAINS',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_6_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies a 2-3-6-10-11 network as COMMUNICATION_TO_WORK_TO_PROFESSION_TO_GAINS.
 * PREDICATE: requires isDirectChain([2, 3, 6, 10, 11]).
 */
export function classifyTwoThreeSixTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '2,3,6,10,11') {
    // Check pathway predicate: require direct chain 2→3→6→10→11
    const establishingIds = getDirectChainRelationshipIds(network, [2, 3, 6, 10, 11]);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_2_3_6_10_11',
        classification: 'COMMUNICATION_TO_WORK_TO_PROFESSION_TO_GAINS',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_2_3_6_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies a 10-11 network as PROFESSION_TO_GAINS.
 * PREDICATE: requires hasDirectedHouseRelationship(10, 11).
 */
export function classifyTenEleven(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houses = network.houses;
  const sortedHouses = [...houses].sort((a, b) => a - b);

  if (sortedHouses.join(',') === '10,11') {
    // Check pathway predicate: require directed relationship 10→11
    const establishingIds = getDirectedHouseRelationshipIds(network, 10, 11);
    if (establishingIds.length > 0) {
      return [{
        ruleId: 'RULE_10_11',
        classification: 'PROFESSION_TO_GAINS',
        family: 'CAREER_HOUSE_NETWORK',
        houseRoles: HOUSE_ROLES_10_11,
        establishingRelationshipIds: establishingIds
      }];
    }
    // No specialized match — generic fallback handled by orchestrator
    return [];
  }

  return [];
}

/**
 * Classifies the specific type of Parivartana career exchange.
 * Per spec §19: specific exchange types based on house pairs.
 * This function verifies the actual exchange pair from EXCHANGES edges,
 * not just network.houses membership.
 */
export function classifyParivartanaCareerType(
  exchangeHouseA: number,
  exchangeHouseB: number
): ParivartanaCareerType {
  const houseSet = new Set([exchangeHouseA, exchangeHouseB]);

  // 6↔10 → SERVICE_PROFESSION_EXCHANGE
  if (houseSet.has(6) && houseSet.has(10)) {
    return 'SERVICE_PROFESSION_EXCHANGE';
  }

  // 9↔10 → DHARMA_KARMA_EXCHANGE
  if (houseSet.has(9) && houseSet.has(10)) {
    return 'DHARMA_KARMA_EXCHANGE';
  }

  // 8↔10 → TRANSFORMATION_PROFESSION_EXCHANGE
  if (houseSet.has(8) && houseSet.has(10)) {
    return 'TRANSFORMATION_PROFESSION_EXCHANGE';
  }

  // 10↔11 → GAINS_PROFESSION_EXCHANGE
  if (houseSet.has(10) && houseSet.has(11)) {
    return 'GAINS_PROFESSION_EXCHANGE';
  }

  // 3↔10 → SELF_EFFORT_PROFESSION_EXCHANGE
  if (houseSet.has(3) && houseSet.has(10)) {
    return 'SELF_EFFORT_PROFESSION_EXCHANGE';
  }

  // 2↔10 → RESOURCE_PROFESSION_EXCHANGE
  if (houseSet.has(2) && houseSet.has(10)) {
    return 'RESOURCE_PROFESSION_EXCHANGE';
  }

  // Default: GENERIC_CAREER_EXCHANGE
  return 'GENERIC_CAREER_EXCHANGE';
}

/**
 * Classifies a Parivartana (exchange) network.
 * Requires BOTH an EXCHANGES edge AND a career-relevant house in {2,6,10,11}.
 * Per spec §19: enhanced with ParivartanaCareerType classification.
 * Verifies the actual exchange pair from EXCHANGES edges, not just network.houses membership.
 */
export function classifyParivartana(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const exchangeEdges = network.relationships.filter(r => r.type === 'EXCHANGES');
  const hasCareerHouse = network.houses.some(isCareerHouse);

  if (exchangeEdges.length > 0 && hasCareerHouse) {
    const lordshipMap = buildLordshipMap(network.relationships);
    const matches: CareerPatternRuleMatch[] = [];

    for (const edge of exchangeEdges) {
      const sourcePlanet = edge.sourceNodeId.startsWith('PLANET:') ? edge.sourceNodeId.slice(7) as Planet : null;
      const targetPlanet = edge.targetNodeId.startsWith('PLANET:') ? edge.targetNodeId.slice(7) as Planet : null;

      if (sourcePlanet && targetPlanet) {
        const sourceHouses = lordshipMap.get(sourcePlanet);
        const targetHouses = lordshipMap.get(targetPlanet);

        if (sourceHouses && targetHouses) {
          // Get the actual house pair this exchange connects
          for (const sourceHouse of sourceHouses) {
            for (const targetHouse of targetHouses) {
              const houseRoles: Record<number, CareerPatternHouseRole> = {};
              for (const house of network.houses) {
                if (house === 2) houseRoles[house] = 'WEALTH_HOUSE';
                else if (house === 3) houseRoles[house] = 'EFFORT_HOUSE';
                else if (house === 6) houseRoles[house] = 'SERVICE_HOUSE';
                else if (house === 8) houseRoles[house] = 'UNKNOWN';
                else if (house === 9) houseRoles[house] = 'DHARMA_HOUSE';
                else if (house === 10) houseRoles[house] = 'CAREER_HOUSE';
                else if (house === 11) houseRoles[house] = 'GAINS_HOUSE';
                else if (house === 12) houseRoles[house] = 'UNKNOWN';
                else houseRoles[house] = 'UNKNOWN';
              }

              const parivartanaType = classifyParivartanaCareerType(sourceHouse, targetHouse);

              // Establishing IDs: EXCHANGES edge + LORD_OF edges for both planets
              const establishingIds: string[] = [edge.identityKey];
              for (const house of sourceHouses) {
                const lordOfId = `REL:LORD_OF:${sourcePlanet}:${house}`;
                if (network.relationships.some(r => r.identityKey === lordOfId)) {
                  establishingIds.push(lordOfId);
                }
              }
              for (const house of targetHouses) {
                const lordOfId = `REL:LORD_OF:${targetPlanet}:${house}`;
                if (network.relationships.some(r => r.identityKey === lordOfId)) {
                  establishingIds.push(lordOfId);
                }
              }

              matches.push({
                ruleId: `RULE_PARIVARTANA_${parivartanaType}`,
                classification: 'PARIVARTANA_YOGA',
                family: 'PARIVARTANA',
                houseRoles: Object.freeze(houseRoles),
                establishingRelationshipIds: establishingIds.sort()
              });
            }
          }
        }
      }
    }

    return matches;
  }

  return [];
}

/**
 * Generic fallback classification for networks that don't match specialized rules.
 * Never discard an unclassified network - always return at least CAREER_HOUSE_NETWORK.
 *
 * SEMANTIC NOTE: CAREER_HOUSE_NETWORK is a structural carrier classification — not a claim
 * of career significance, strength, qualification, or positive outcome. This classification
 * is structural only. Qualification (strength, relevance, coherence, activation potential)
 * is a separate layer (P2-04, future).
 */
export function classifyGenericCareerNetwork(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const houseRoles: Record<number, CareerPatternHouseRole> = {};
  for (const house of network.houses) {
    if (house === 2) houseRoles[house] = 'WEALTH_HOUSE';
    else if (house === 3) houseRoles[house] = 'EFFORT_HOUSE';
    else if (house === 5) houseRoles[house] = 'CREATIVE_HOUSE';
    else if (house === 6) houseRoles[house] = 'SERVICE_HOUSE';
    else if (house === 9) houseRoles[house] = 'DHARMA_HOUSE';
    else if (house === 10) houseRoles[house] = 'CAREER_HOUSE';
    else if (house === 11) houseRoles[house] = 'GAINS_HOUSE';
    else houseRoles[house] = 'UNKNOWN';
  }

  // Generic carrier: establishing evidence is the union of canonical
  // establishing IDs across all of the network's house pairs; non-promoted
  // LORD_OF edges are demoted to supportingRelationshipIds.
  const evidence = collectCanonicalHousePairEvidence(network, network.houses);

  return [{
    ruleId: 'RULE_GENERIC',
    classification: 'CAREER_HOUSE_NETWORK',
    family: 'CAREER_HOUSE_NETWORK',
    houseRoles: Object.freeze(houseRoles),
    establishingRelationshipIds: evidence.establishingIds,
    supportingRelationshipIds: evidence.supportingIds
  }];
}

/**
 * Classifies a CareerHouseNetwork using all applicable rules.
 * A network may produce multiple patterns (Option B: generic + specialized both retained).
 * Always includes generic CAREER_HOUSE_NETWORK pattern plus any specialized rule matches.
 * Sorts matches by ruleId.
 */
export function classifyCareerHouseNetwork(network: CareerHouseNetwork): readonly CareerPatternRuleMatch[] {
  const matches: CareerPatternRuleMatch[] = [];

  // Try specialized rules
  matches.push(...classifyTwoSixTenEleven(network));
  matches.push(...classifyThreeSixTenEleven(network));
  matches.push(...classifyFiveNineTen(network));
  matches.push(...classifyNineTen(network));
  matches.push(...classifyNineTenEleven(network));
  matches.push(...classifySixTenEleven(network));
  matches.push(...classifyTwoThreeSixTenEleven(network));
  matches.push(...classifyTenEleven(network));
  matches.push(...classifyParivartana(network));

  // Option B: Always include generic pattern (ensures every network produces at least CAREER_HOUSE_NETWORK)
  matches.push(...classifyGenericCareerNetwork(network));

  // Sort by ruleId for deterministic output
  return matches.sort((a, b) => a.ruleId.localeCompare(b.ruleId));
}
