import { describe, expect, it } from 'vitest';
import { Planet } from '../../../../types';
import { calculateHoroscope } from '../../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../../test/fixtures/canonicalChart';
import type { CareerGraphEdge, CareerGraphProvenance } from '../../careerGraph/careerAstroGraphTypes';
import type { CareerHouseNetwork } from '../../careerGraph/careerHouseNetworkTypes';
import { buildCareerGraphEdgeIdentityKey } from '../../careerGraph/careerAstroGraphIdentity';
import {
  buildCareerGraphFactsFromStructural,
  buildCareerAstroGraph,
  detectCareerHouseNetworks
} from '../../careerGraph';
import { buildCareerStructuralReasoning } from '../../careerStructuralReasoningIntegration';
import { classifyCareerPatterns } from '../careerPatternClassification';
import {
  classifyGenericCareerNetwork,
  classifyNineTen
} from '../careerPatternClassificationRules';
import { getDirectHouseRelationshipIdsWithSeparation } from '../careerPatternPredicates';
import {
  getHubEstablishingEdges,
  satisfiesStarNetworkMinimum
} from '../careerMechanismEvidencePredicates';
import { buildCanonicalCareerFoundation } from '../../orchestration/canonicalCareerFoundationBuilder';

/**
 * P2-07D resolved interpretation — canonical establishing provenance.
 *
 * classifyGenericCareerNetwork and classifyNineTen must emit only canonical
 * establishing evidence (union of getDirectHouseRelationshipIdsWithSeparation
 * establishing IDs across the carrier's house pairs) in
 * establishingRelationshipIds; non-promoted LORD_OF edges are demoted to
 * supportingRelationshipIds.
 */

const graphProvenance: CareerGraphProvenance = {
  sourceIds: ['TEST_SOURCE'],
  ruleIds: [],
  parentIds: []
};

function edge(
  type: CareerGraphEdge['type'],
  sourceNodeId: string,
  targetNodeId: string
): CareerGraphEdge {
  const identityKey = buildCareerGraphEdgeIdentityKey(type, sourceNodeId, targetNodeId);
  return {
    edgeId: identityKey,
    identityKey,
    type,
    sourceNodeId,
    targetNodeId,
    provenance: graphProvenance
  };
}

function lordOf(planet: Planet, house: number): CareerGraphEdge {
  return edge('LORD_OF', `PLANET:${planet}`, `HOUSE:${house}`);
}

function occupies(planet: Planet, house: number): CareerGraphEdge {
  return edge('OCCUPIES', `PLANET:${planet}`, `HOUSE:${house}`);
}

function aspectsToHouse(planet: Planet, house: number): CareerGraphEdge {
  return edge('ASPECTS', `PLANET:${planet}`, `HOUSE:${house}`);
}

function makeNetwork(
  houses: readonly number[],
  relationships: readonly CareerGraphEdge[]
): CareerHouseNetwork {
  return {
    networkId: `NETWORK:${houses.join(',')}`,
    identityKey: `NETWORK:${houses.join(',')}`,
    houses,
    lords: [],
    relationships,
    topology: 'STAR',
    direction: 'BIDIRECTIONAL',
    provenance: graphProvenance,
    evidenceIds: []
  };
}

function canonicalEstablishingUnion(
  network: CareerHouseNetwork,
  houses: readonly number[]
): readonly string[] {
  const sorted = [...new Set(houses)].sort((a, b) => a - b);
  const ids = new Set<string>();
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const result = getDirectHouseRelationshipIdsWithSeparation(network, sorted[i], sorted[j]);
      for (const id of result.establishingIds) ids.add(id);
    }
  }
  return [...ids].sort();
}

describe('canonical establishing provenance — generic CAREER_HOUSE_NETWORK carrier', () => {
  it('promotes common-lord LORD_OF edges into establishing and demotes non-promoted LORD_OF to supporting', () => {
    // MARS lords both 6 and 11 → the 6↔11 pair has common-lord-only evidence,
    // so the canonical predicate promotes the shared planet's LORD_OF edges.
    // SATURN lords only 6 → its LORD_OF edge is supporting context only.
    const network = makeNetwork([6, 11], [
      lordOf(Planet.MARS, 6),
      lordOf(Planet.MARS, 11),
      lordOf(Planet.SATURN, 6)
    ]);

    const [match] = classifyGenericCareerNetwork(network);

    expect(match.ruleId).toBe('RULE_GENERIC');
    expect(match.establishingRelationshipIds).toEqual([
      'LORD_OF:PLANET:MARS→HOUSE:11',
      'LORD_OF:PLANET:MARS→HOUSE:6'
    ]);
    expect(match.supportingRelationshipIds).toEqual([
      'LORD_OF:PLANET:SATURN→HOUSE:6'
    ]);
    expect(match.establishingRelationshipIds).not.toContain(
      'LORD_OF:PLANET:SATURN→HOUSE:6'
    );
  });

  it('emits empty establishing and demotes all LORD_OF edges when no pair has canonical establishing evidence', () => {
    const network = makeNetwork([6, 10], [
      lordOf(Planet.SATURN, 6),
      lordOf(Planet.MERCURY, 10)
    ]);

    const [match] = classifyGenericCareerNetwork(network);

    expect(match.establishingRelationshipIds).toEqual([]);
    expect(match.supportingRelationshipIds).toEqual([
      'LORD_OF:PLANET:MERCURY→HOUSE:10',
      'LORD_OF:PLANET:SATURN→HOUSE:6'
    ]);
  });

  it('establishing set matches the canonical pair results exactly for a mixed OCCUPIES/ASPECTS/LORD_OF network', () => {
    // MARS lords 6 and 11; SATURN lords 10.
    // Pairs: 6↔10 (MARS OCCUPIES→10), 6↔11 (common lord MARS), 10↔11 (MARS OCCUPIES→10 via lord of 11).
    const network = makeNetwork([6, 10, 11], [
      lordOf(Planet.MARS, 6),
      lordOf(Planet.MARS, 11),
      lordOf(Planet.SATURN, 10),
      occupies(Planet.MARS, 10),
      aspectsToHouse(Planet.MARS, 11)
    ]);

    const [match] = classifyGenericCareerNetwork(network);

    expect(match.establishingRelationshipIds).toEqual(
      canonicalEstablishingUnion(network, network.houses)
    );
    // Every establishing ID must come from the canonical pair predicate —
    // non-promoted LORD_OF edges must not appear here.
    const pairEstablishing = new Set(canonicalEstablishingUnion(network, network.houses));
    for (const id of match.establishingRelationshipIds) {
      expect(pairEstablishing.has(id)).toBe(true);
    }
    expect(match.establishingRelationshipIds).not.toContain(
      'LORD_OF:PLANET:SATURN→HOUSE:10'
    );
    expect(match.supportingRelationshipIds).toContain('LORD_OF:PLANET:SATURN→HOUSE:10');
  });
});

describe('canonical establishing provenance — classifyNineTen (9↔10 scope)', () => {
  it('scopes establishing evidence to the 9↔10 pair only', () => {
    // MERCURY lords 9 and occupies 10 → directed 9→10 establishing edge.
    // VENUS lords 10 only → its LORD_OF edge is supporting.
    const network = makeNetwork([9, 10], [
      lordOf(Planet.MERCURY, 9),
      lordOf(Planet.VENUS, 10),
      occupies(Planet.MERCURY, 10)
    ]);

    const [match] = classifyNineTen(network);

    expect(match.ruleId).toBe('RULE_9_10');
    expect(match.establishingRelationshipIds).toEqual([
      'OCCUPIES:PLANET:MERCURY→HOUSE:10'
    ]);
    expect(match.supportingRelationshipIds).toEqual([
      'LORD_OF:PLANET:MERCURY→HOUSE:9',
      'LORD_OF:PLANET:VENUS→HOUSE:10'
    ]);
  });

  it('promotes common-lord LORD_OF edges for the 9↔10 pair when that is the only relationship', () => {
    const network = makeNetwork([9, 10], [
      lordOf(Planet.JUPITER, 9),
      lordOf(Planet.JUPITER, 10)
    ]);

    const [match] = classifyNineTen(network);

    expect(match.establishingRelationshipIds).toEqual([
      'LORD_OF:PLANET:JUPITER→HOUSE:10',
      'LORD_OF:PLANET:JUPITER→HOUSE:9'
    ]);
    expect(match.supportingRelationshipIds).toEqual([]);
  });

  it('produces the same establishing set as the generic carrier on a 9-10 network (single-pair scope)', () => {
    const network = makeNetwork([9, 10], [
      lordOf(Planet.MERCURY, 9),
      lordOf(Planet.VENUS, 10),
      occupies(Planet.MERCURY, 10)
    ]);

    const [nineTen] = classifyNineTen(network);
    const [generic] = classifyGenericCareerNetwork(network);

    expect(nineTen.establishingRelationshipIds).toEqual(generic.establishingRelationshipIds);
    expect(nineTen.supportingRelationshipIds).toEqual(generic.supportingRelationshipIds);
    // And both equal the canonical 9↔10 pair result — the generic-carrier fix
    // did not leak pair-external evidence into the Nine-Ten carrier.
    const pairResult = getDirectHouseRelationshipIdsWithSeparation(network, 9, 10);
    expect(nineTen.establishingRelationshipIds).toEqual([...pairResult.establishingIds].sort());
  });
});

describe('end-to-end regression — owner chart (CANONICAL_BIRTH_DETAILS)', () => {
  it('CAREER_HOUSE_NETWORK preserves genuine hub edges but cannot emit phantom dusthana candidates', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const structural = buildCareerStructuralReasoning({ horoscope });
    const facts = buildCareerGraphFactsFromStructural(structural);
    const graph = buildCareerAstroGraph({ facts });
    const { networks } = detectCareerHouseNetworks({ graph });
    const { patterns } = classifyCareerPatterns({ networks });

    const careerPatterns = patterns.filter(
      p => p.family === 'CAREER_HOUSE_NETWORK' && p.classification === 'CAREER_HOUSE_NETWORK'
    );
    expect(careerPatterns.length).toBeGreaterThan(0);

    const pattern = careerPatterns[0];
    const network = networks.find(n => pattern.networkIds.includes(n.networkId));
    expect(network).toBeDefined();

    // Establishing provenance must intersect the hub's canonical establishing edges.
    const hubEdges = getHubEstablishingEdges(pattern, Planet.MARS, network!);
    const hubRelationshipIds = new Set(hubEdges.map(e => e.relationshipId));
    const intersection = pattern.provenance.establishingRelationshipIds.filter(id =>
      hubRelationshipIds.has(id)
    );
    expect(intersection.length).toBeGreaterThan(0);

    // The hub's minimum is not sufficient: the real P2-02 component is
    // CLUSTER, not STAR. Neither dusthana pair has a true establishing edge.
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, network!)).toBe(true);
    expect(pattern.topology).toBe('CLUSTER');
    expect(graph.edges.some(e => e.identityKey === 'ASPECTS:PLANET:JUPITER→HOUSE:12')).toBe(false);
    expect(graph.edges.some(e => e.identityKey === 'ASPECTS:PLANET:VENUS→HOUSE:7')).toBe(true);
    expect(getDirectHouseRelationshipIdsWithSeparation(network!, 8, 10).establishingIds).toEqual([]);
    expect(getDirectHouseRelationshipIdsWithSeparation(network!, 12, 10).establishingIds).toEqual([]);
    const foundation = buildCanonicalCareerFoundation({ horoscope });
    expect(foundation.resolvedMechanisms).toEqual([]);
  });
});
