import type { CareerGraphEdge } from '../careerGraph/careerAstroGraphTypes';
import type { CareerHouseNetwork } from '../careerGraph/careerHouseNetworkTypes';
import { Planet } from '../../../types';
import type { CareerPattern } from './careerPatternTypes';
import {
  getDirectHouseRelationshipIdsWithSeparation,
  getLordsOfHouse
} from './careerPatternPredicates';

const PLANET_NODE_PREFIX = 'PLANET:';
const HOUSE_NODE_PREFIX = 'HOUSE:';

export interface HubEstablishingEdge {
  readonly relationshipId: string;
  readonly houseId: number;
  readonly edgeType: CareerGraphEdge['type'];
  readonly promotedViaCommonLord: boolean;
}

function isCanonicalHouse(houseId: number): boolean {
  return Number.isInteger(houseId) && houseId >= 1 && houseId <= 12;
}

function parseHouseNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(HOUSE_NODE_PREFIX)) return null;
  const houseId = Number(nodeId.slice(HOUSE_NODE_PREFIX.length));
  return isCanonicalHouse(houseId) ? houseId : null;
}

function parsePlanetNodeId(nodeId: string): Planet | null {
  if (!nodeId.startsWith(PLANET_NODE_PREFIX)) return null;
  const planet = nodeId.slice(PLANET_NODE_PREFIX.length);
  return Object.values(Planet).find(value => value === planet) ?? null;
}

/**
 * Validate relationship endpoints and map an establishing edge to its pair houses.
 * Lord↔lord attribution follows the current both-house behavior while the owner decision is pending;
 * see docs/career/phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md#lord-to-lord-attribution-decision.
 */
function housesEstablishedByEdge(
  edge: CareerGraphEdge,
  participant: Planet,
  houseA: number,
  houseB: number,
  graph: CareerHouseNetwork,
  promotedViaCommonLord: boolean
): readonly number[] {
  const participantNodeId = `${PLANET_NODE_PREFIX}${participant}`;

  if (edge.type === 'LORD_OF') {
    if (!promotedViaCommonLord || edge.sourceNodeId !== participantNodeId) return [];
    const houseId = parseHouseNodeId(edge.targetNodeId);
    return houseId !== null && (houseId === houseA || houseId === houseB) ? [houseId] : [];
  }

  if (edge.type === 'OCCUPIES' || (edge.type === 'ASPECTS' && edge.targetNodeId.startsWith(HOUSE_NODE_PREFIX))) {
    const sourcePlanet = parsePlanetNodeId(edge.sourceNodeId);
    const targetHouseId = parseHouseNodeId(edge.targetNodeId);
    return sourcePlanet === participant &&
      edge.sourceNodeId === participantNodeId &&
      targetHouseId !== null &&
      (targetHouseId === houseA || targetHouseId === houseB)
      ? [targetHouseId]
      : [];
  }

  if (
    edge.type !== 'CONJUNCT' &&
    edge.type !== 'ASPECTS' &&
    edge.type !== 'EXCHANGES'
  ) {
    return [];
  }

  const sourcePlanet = parsePlanetNodeId(edge.sourceNodeId);
  const targetPlanet = parsePlanetNodeId(edge.targetNodeId);
  if (
    sourcePlanet === null ||
    targetPlanet === null ||
    (sourcePlanet !== participant && targetPlanet !== participant)
  ) {
    return [];
  }

  const participantHouses = [houseA, houseB].filter(houseId =>
    getLordsOfHouse(graph.relationships, houseId).includes(participant)
  );
  const otherPlanet = sourcePlanet === participant ? targetPlanet : sourcePlanet;
  const otherPlanetHouses = [houseA, houseB].filter(houseId =>
    getLordsOfHouse(graph.relationships, houseId).includes(otherPlanet)
  );

  return [...new Set([...participantHouses, ...otherPlanetHouses])];
}

/**
 * Collect the hub's graph edges that establish relationships in the pattern.
 * The pattern provenance intersection is required; supporting LORD_OF context
 * is never promoted here unless the canonical pair predicate promotes it.
 */
export function getHubEstablishingEdges(
  pattern: CareerPattern,
  participant: Planet,
  graph: CareerHouseNetwork
): readonly HubEstablishingEdge[] {
  const patternEstablishingIds = new Set(pattern.provenance.establishingRelationshipIds);
  const edgeById = new Map(graph.relationships.map(edge => [edge.identityKey, edge]));
  const houses = [...new Set(pattern.houses.filter(isCanonicalHouse))]
    .filter(houseId => graph.houses.includes(houseId))
    .sort((a, b) => a - b);
  const resultByKey = new Map<string, HubEstablishingEdge>();

  for (let i = 0; i < houses.length; i++) {
    for (let j = i + 1; j < houses.length; j++) {
      const houseA = houses[i];
      const houseB = houses[j];
      const pairResult = getDirectHouseRelationshipIdsWithSeparation(graph, houseA, houseB);
      const establishingIds = new Set(pairResult.establishingIds);

      for (const relationshipId of pairResult.establishingIds) {
        if (!patternEstablishingIds.has(relationshipId)) continue;
        const edge = edgeById.get(relationshipId);
        if (!edge) continue;

        const promotedViaCommonLord = edge.type === 'LORD_OF' &&
          pairResult.hasCommonLord &&
          establishingIds.has(relationshipId);
        const establishedHouses = housesEstablishedByEdge(
          edge,
          participant,
          houseA,
          houseB,
          graph,
          promotedViaCommonLord
        );

        for (const houseId of establishedHouses) {
          const key = `${relationshipId}\u0000${houseId}`;
          resultByKey.set(key, {
            relationshipId,
            houseId,
            edgeType: edge.type,
            promotedViaCommonLord
          });
        }
      }
    }
  }

  return [...resultByKey.values()].sort((a, b) =>
    a.houseId - b.houseId || a.relationshipId.localeCompare(b.relationshipId)
  );
}

/** True when the hub has at least two distinct establishing relationship IDs. */
export function satisfiesStarNetworkMinimum(
  pattern: CareerPattern,
  participant: Planet,
  graph: CareerHouseNetwork
): boolean {
  const edges = getHubEstablishingEdges(pattern, participant, graph);
  const relationshipIds = new Set(edges.map(edge => edge.relationshipId));
  return relationshipIds.size >= 2;
}

/**
 * Return the canonical houses established by this hub, in numeric order.
 *
 * @internal
 * Attribution semantics for lord↔lord edges are PENDING OWNER DECISION — see
 * docs/career/phase2/P2-07D-NON-DUSTHANA-MECHANISM-DECISION-REQUEST.md §Lord-to-lord attribution decision.
 * Do not consume from resolver rules until resolved.
 */
export function getEstablishedHouseSet(
  pattern: CareerPattern,
  participant: Planet,
  graph: CareerHouseNetwork
): readonly number[] {
  return [...new Set(getHubEstablishingEdges(pattern, participant, graph)
    .map(edge => edge.houseId))].sort((a, b) => a - b);
}
