import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import type { CareerGraphEdge, CareerGraphProvenance } from '../careerGraph/careerAstroGraphTypes';
import type { CareerHouseNetwork } from '../careerGraph/careerHouseNetworkTypes';
import { buildCareerGraphEdgeIdentityKey } from '../careerGraph/careerAstroGraphIdentity';
import { defaultCareerMechanismResolver } from '../careerMechanism/resolver/defaultCareerMechanismResolver';
import type { QualifiedCareerPattern } from '../careerPatternQualification/careerPatternQualificationTypes';
import type { CareerPattern } from './careerPatternTypes';
import { getDirectHouseRelationshipIdsWithSeparation } from './careerPatternPredicates';
import {
  getEstablishedHouseSet,
  getHubEstablishingEdges,
  satisfiesStarNetworkMinimum
} from './careerMechanismEvidencePredicates';

const graphProvenance: CareerGraphProvenance = {
  sourceIds: ['TEST_SOURCE'],
  ruleIds: [],
  parentIds: []
};

const identityAliases = new Map<string, string>();

function edge(
  alias: string,
  type: CareerGraphEdge['type'],
  sourceNodeId: string,
  targetNodeId: string
): CareerGraphEdge {
  const identityKey = buildCareerGraphEdgeIdentityKey(type, sourceNodeId, targetNodeId);
  identityAliases.set(alias, identityKey);
  return {
    edgeId: identityKey,
    identityKey,
    type,
    sourceNodeId,
    targetNodeId,
    provenance: graphProvenance
  };
}

function canonicalRelationshipId(alias: string): string {
  const identityKey = identityAliases.get(alias);
  if (!identityKey) throw new Error(`Unknown test relationship alias: ${alias}`);
  return identityKey;
}

function makeGraph(
  houses: readonly number[],
  relationships: readonly CareerGraphEdge[]
): CareerHouseNetwork {
  return {
    networkId: 'NETWORK:TEST',
    identityKey: 'NETWORK:TEST',
    houses,
    lords: [],
    relationships,
    topology: 'STAR',
    direction: 'BIDIRECTIONAL',
    provenance: graphProvenance,
    evidenceIds: []
  };
}

function makePattern(
  houses: readonly number[],
  establishingRelationshipAliases: readonly string[]
): CareerPattern {
  const establishingRelationshipIds = establishingRelationshipAliases.map(canonicalRelationshipId);
  return {
    patternId: 'PATTERN:TEST',
    identityKey: 'PATTERN:TEST',
    family: 'CAREER_HOUSE_NETWORK',
    level: 'HOUSE_NETWORK',
    classification: 'CAREER_HOUSE_NETWORK',
    name: 'Test career house network',
    topology: 'STAR',
    direction: 'BIDIRECTIONAL',
    houses,
    houseRoles: {},
    planets: [Planet.MARS],
    networkIds: ['NETWORK:TEST'],
    relationshipIds: establishingRelationshipIds,
    mechanisms: [],
    relationships: [],
    evidence: [],
    provenance: {
      sourceNetworkIds: ['NETWORK:TEST'],
      relationshipIds: establishingRelationshipIds,
      ruleIds: ['RULE:TEST'],
      establishingRelationshipIds,
      supportingRelationshipIds: []
    }
  };
}

function makeInsufficientDataQualification(pattern: CareerPattern): QualifiedCareerPattern {
  return {
    patternId: pattern.patternId,
    identityKey: pattern.identityKey,
    family: pattern.family,
    level: pattern.level,
    classification: pattern.classification,
    name: pattern.name,
    topology: pattern.topology,
    direction: pattern.direction,
    houses: pattern.houses,
    houseRoles: pattern.houseRoles,
    planets: pattern.planets,
    networkIds: pattern.networkIds,
    relationshipIds: pattern.relationshipIds,
    sourcePattern: pattern,
    dimensions: {
      structuralStrength: 'NOT_ASSESSED',
      planetaryCondition: 'UNAVAILABLE',
      careerRelevance: 'NEUTRAL',
      coherence: 'INSUFFICIENT_DATA',
      activationPotential: 'UNKNOWN',
      divisionalConfirmation: 'NOT_ASSESSED'
    },
    participants: [],
    evidence: [],
    policyEvidence: [],
    decisionBlockingReasons: [],
    deferredDimensions: [],
    ruleId: 'RULE:TEST',
    explanation: 'Structural evidence is present while qualification data is incomplete.',
    provenance: {
      sourcePatternIds: [pattern.patternId],
      sourceEvidenceIds: [],
      ruleIds: ['RULE:TEST']
    },
    status: 'INSUFFICIENT_DATA',
    statement: 'Structural evidence is present.'
  };
}

describe('career mechanism evidence predicates', () => {
  it('rejects a hub with only one establishing edge', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:10', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
      edge('OCCUPIES:MARS:10', 'OCCUPIES', 'PLANET:MARS', 'HOUSE:10')
    ];
    const graph = makeGraph([6, 10], relationships);
    const pattern = makePattern([6, 10], ['OCCUPIES:MARS:10']);

    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
  });

  it('accepts two distinct establishing edges into the same house', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:10', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
      edge('OCCUPIES:MARS:10', 'OCCUPIES', 'PLANET:MARS', 'HOUSE:10'),
      edge('ASPECTS:MARS:10', 'ASPECTS', 'PLANET:MARS', 'HOUSE:10')
    ];
    const graph = makeGraph([6, 10], relationships);
    const pattern = makePattern([6, 10], [
      'OCCUPIES:MARS:10',
      'ASPECTS:MARS:10'
    ]);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toHaveLength(2);
    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([10]);
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(true);
  });

  it('rejects a supporting-only LORD_OF edge when there is no common lord', () => {
    const relationships = [
      edge('LORD_OF:SATURN:6', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:6'),
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MERCURY:10', 'LORD_OF', 'PLANET:MERCURY', 'HOUSE:10'),
      edge('OCCUPIES:SATURN:10', 'OCCUPIES', 'PLANET:SATURN', 'HOUSE:10')
    ];
    const graph = makeGraph([6, 10], relationships);
    const pattern = makePattern([6, 10], [
      'LORD_OF:MARS:6',
      'OCCUPIES:SATURN:10'
    ]);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
  });

  it('rejects graph edges missing from pattern establishing provenance', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:10', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
      edge('OCCUPIES:MARS:10', 'OCCUPIES', 'PLANET:MARS', 'HOUSE:10')
    ];
    const graph = makeGraph([6, 10], relationships);
    const pattern = makePattern([6, 10], ['LORD_OF:MARS:6']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
  });

  it('rejects ASPECTS with a house source and planet target', () => {
    const graph = makeGraph([6, 11], [
      edge('ASPECTS:HOUSE:MARS', 'ASPECTS', 'HOUSE:6', 'PLANET:MARS')
    ]);
    const pattern = makePattern([6, 11], ['ASPECTS:HOUSE:MARS']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
  });

  it('rejects OCCUPIES with planet-to-planet endpoints', () => {
    const graph = makeGraph([6, 11], [
      edge('OCCUPIES:MARS:SATURN', 'OCCUPIES', 'PLANET:MARS', 'PLANET:SATURN')
    ]);
    const pattern = makePattern([6, 11], ['OCCUPIES:MARS:SATURN']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
  });

  it('rejects CONJUNCT with planet-to-house endpoints', () => {
    const graph = makeGraph([6, 11], [
      edge('CONJUNCT:MARS:HOUSE11', 'CONJUNCT', 'PLANET:MARS', 'HOUSE:11')
    ]);
    const pattern = makePattern([6, 11], ['CONJUNCT:MARS:HOUSE11']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
  });

  it('rejects EXCHANGES when the participant is not an endpoint', () => {
    const graph = makeGraph([6, 11], [
      edge('LORD_OF:SATURN:6', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:6'),
      edge('LORD_OF:JUPITER:11', 'LORD_OF', 'PLANET:JUPITER', 'HOUSE:11'),
      edge('EXCHANGES:SATURN:JUPITER', 'EXCHANGES', 'PLANET:SATURN', 'PLANET:JUPITER')
    ]);
    const pattern = makePattern([6, 11], ['EXCHANGES:SATURN:JUPITER']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
  });

  it('rejects planet-to-house ASPECTS when its source is not the participant', () => {
    const graph = makeGraph([6, 11], [
      edge('LORD_OF:SATURN:6', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:6'),
      edge('LORD_OF:MERCURY:11', 'LORD_OF', 'PLANET:MERCURY', 'HOUSE:11'),
      edge('ASPECTS:SATURN:11', 'ASPECTS', 'PLANET:SATURN', 'HOUSE:11')
    ]);
    const pattern = makePattern([6, 11], ['ASPECTS:SATURN:11']);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([]);
  });

  it('rejects a common-lord edge omitted from pattern establishing provenance', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MARS:11', 'LORD_OF', 'PLANET:MARS', 'HOUSE:11')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], ['LORD_OF:MARS:6']);

    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6]);
  });

  it('does not promote a LORD_OF edge from a different pair because another pair has a common lord', () => {
    const relationships = [
      edge('LORD_OF:SATURN:6', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:6'),
      edge('LORD_OF:SATURN:11', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
      edge('LORD_OF:MARS:10', 'LORD_OF', 'PLANET:MARS', 'HOUSE:10'),
      edge('LORD_OF:MERCURY:11', 'LORD_OF', 'PLANET:MERCURY', 'HOUSE:11'),
      edge('OCCUPIES:MARS:11', 'OCCUPIES', 'PLANET:MARS', 'HOUSE:11')
    ];
    const graph = makeGraph([6, 10, 11], relationships);
    const pattern = makePattern([6, 10, 11], [
      'LORD_OF:SATURN:6',
      'LORD_OF:SATURN:11',
      'LORD_OF:MARS:10',
      'OCCUPIES:MARS:11'
    ]);

    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([
      {
        relationshipId: canonicalRelationshipId('OCCUPIES:MARS:11'),
        houseId: 11,
        edgeType: 'OCCUPIES',
        promotedViaCommonLord: false
      }
    ]);
    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([11]);
  });

  it('accepts a common-lord hub with promoted LORD_OF edges into distinct houses', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MARS:11', 'LORD_OF', 'PLANET:MARS', 'HOUSE:11')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], [
      'LORD_OF:MARS:6',
      'LORD_OF:MARS:11'
    ]);

    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(true);
    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6, 11]);
    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual([
      {
        relationshipId: canonicalRelationshipId('LORD_OF:MARS:6'),
        houseId: 6,
        edgeType: 'LORD_OF',
        promotedViaCommonLord: true
      },
      {
        relationshipId: canonicalRelationshipId('LORD_OF:MARS:11'),
        houseId: 11,
        edgeType: 'LORD_OF',
        promotedViaCommonLord: true
      }
    ]);
  });

  it('attributes Mars houses 6 and 11 through common-lord-promoted LORD_OF edges', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MARS:11', 'LORD_OF', 'PLANET:MARS', 'HOUSE:11')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], [
      'LORD_OF:MARS:6',
      'LORD_OF:MARS:11'
    ]);

    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6, 11]);
    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph).map(
      establishingEdge => establishingEdge.promotedViaCommonLord
    )).toEqual([true, true]);
  });

  it('accepts a hub with mixed OCCUPIES and common-lord-promoted LORD_OF edges', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:10', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
      edge('LORD_OF:MARS:11', 'LORD_OF', 'PLANET:MARS', 'HOUSE:11'),
      edge('OCCUPIES:MARS:10', 'OCCUPIES', 'PLANET:MARS', 'HOUSE:10')
    ];
    const graph = makeGraph([6, 10, 11], relationships);
    const pattern = makePattern([6, 10, 11], [
      'LORD_OF:MARS:6',
      'LORD_OF:MARS:11',
      'OCCUPIES:MARS:10'
    ]);

    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(true);
    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6, 10, 11]);
    expect(getHubEstablishingEdges(pattern, Planet.MARS, graph)).toEqual(
      expect.arrayContaining([
        {
          relationshipId: canonicalRelationshipId('LORD_OF:MARS:6'),
          houseId: 6,
          edgeType: 'LORD_OF',
          promotedViaCommonLord: true
        },
        {
          relationshipId: canonicalRelationshipId('LORD_OF:MARS:11'),
          houseId: 11,
          edgeType: 'LORD_OF',
          promotedViaCommonLord: true
        },
        {
          relationshipId: canonicalRelationshipId('OCCUPIES:MARS:10'),
          houseId: 10,
          edgeType: 'OCCUPIES',
          promotedViaCommonLord: false
        }
      ])
    );
  });

  it('attributes a lord-link only to the house the hub lords', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:11', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
      edge('CONJUNCT:MARS:SATURN', 'CONJUNCT', 'PLANET:MARS', 'PLANET:SATURN')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], ['CONJUNCT:MARS:SATURN']);

    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6]);
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
  });

  it('rejects a lord-link when neither endpoint planet lords a house in the pair', () => {
    const relationships = [
      edge('LORD_OF:SATURN:6', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:6'),
      edge('LORD_OF:VENUS:11', 'LORD_OF', 'PLANET:VENUS', 'HOUSE:11'),
      edge('CONJUNCT:JUPITER:MERCURY', 'CONJUNCT', 'PLANET:JUPITER', 'PLANET:MERCURY')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], ['CONJUNCT:JUPITER:MERCURY']);

    expect(getDirectHouseRelationshipIdsWithSeparation(graph, 6, 11).establishingIds).toEqual([]);
    expect(getHubEstablishingEdges(pattern, Planet.JUPITER, graph)).toEqual([]);
    expect(getEstablishedHouseSet(pattern, Planet.JUPITER, graph)).toEqual([]);
  });

  it('attributes lord-links only across pair houses the hub lords', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MARS:10', 'LORD_OF', 'PLANET:MARS', 'HOUSE:10'),
      edge('LORD_OF:SATURN:11', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
      edge('CONJUNCT:MARS:SATURN', 'CONJUNCT', 'PLANET:MARS', 'PLANET:SATURN')
    ];
    const graph = makeGraph([6, 10, 11], relationships);
    const pattern = makePattern([6, 10, 11], ['CONJUNCT:MARS:SATURN']);

    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6, 10]);
    expect(satisfiesStarNetworkMinimum(pattern, Planet.MARS, graph)).toBe(false);
  });

  it('attributes reverse-direction lord ASPECTS to each hub’s lorded house only', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:SATURN:11', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
      edge('ASPECTS:SATURN:MARS', 'ASPECTS', 'PLANET:SATURN', 'PLANET:MARS')
    ];
    const graph = makeGraph([6, 11], relationships);
    const pattern = makePattern([6, 11], ['ASPECTS:SATURN:MARS']);

    expect(getEstablishedHouseSet(pattern, Planet.MARS, graph)).toEqual([6]);
    expect(getEstablishedHouseSet(pattern, Planet.SATURN, graph)).toEqual([11]);
  });

  it('evaluates a CAREER_HOUSE_NETWORK even when qualification is INSUFFICIENT_DATA', () => {
    const relationships = [
      edge('LORD_OF:MARS:6', 'LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
      edge('LORD_OF:MARS:11', 'LORD_OF', 'PLANET:MARS', 'HOUSE:11')
    ];
    const graph = makeGraph([6, 11], relationships);
    const qualification = makeInsufficientDataQualification(
      makePattern([6, 11], ['LORD_OF:MARS:6', 'LORD_OF:MARS:11'])
    );

    expect(qualification.family).toBe('CAREER_HOUSE_NETWORK');
    expect(qualification.status).toBe('INSUFFICIENT_DATA');
    expect(satisfiesStarNetworkMinimum(
      qualification.sourcePattern,
      Planet.MARS,
      graph
    )).toBe(true);
    expect(getEstablishedHouseSet(
      qualification.sourcePattern,
      Planet.MARS,
      graph
    )).toEqual([6, 11]);
  });

  it('pins the existing resolver INSUFFICIENT_DATA passthrough', () => {
    const relationships = [
      edge('LORD_OF:SUN:8', 'LORD_OF', 'PLANET:SUN', 'HOUSE:8'),
      edge('LORD_OF:SATURN:10', 'LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
      edge('OCCUPIES:SUN:10', 'OCCUPIES', 'PLANET:SUN', 'HOUSE:10')
    ];
    const graph = makeGraph([8, 10], relationships);
    const pattern: CareerPattern = {
      ...makePattern([8, 10], ['OCCUPIES:SUN:10']),
      family: 'DUSTHANA_TRANSFORMATION',
      classification: 'DUSTHANA_CAREER_TRANSFORMATION',
      topology: 'DIRECT_LINK',
      direction: 'FORWARD',
      planets: [Planet.SUN]
    };
    const qualification = makeInsufficientDataQualification(pattern);

    const result = defaultCareerMechanismResolver.resolve({
      pattern,
      qualification,
      participantRoles: [],
      establishingEvidence: [],
      networks: [graph]
    });

    expect(result.candidates.length).toBeGreaterThan(0);
  });
});
