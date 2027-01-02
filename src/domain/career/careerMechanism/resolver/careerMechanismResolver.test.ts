import {
  DefaultCareerMechanismResolver,
  defaultCareerMechanismResolver
} from './defaultCareerMechanismResolver';
import { CAREER_MECHANISM_RESOLUTION_RULES } from './careerMechanismResolverRules';
import type {
  CareerMechanismResolutionInput,
  PatternLevelEstablishingEvidence
} from './careerMechanismResolverTypes';
import type {
  CareerPattern,
  CareerPatternClassification,
  CareerPatternFamily,
  CareerPatternLevel
} from '../../careerPattern/careerPatternTypes';
import type {
  CareerNetworkTopology,
  CareerNetworkDirection
} from '../../careerGraph/careerHouseNetworkTypes';
import { buildCareerGraphEdgeIdentityKey } from '../../careerGraph/careerAstroGraphIdentity';
import type {
  QualifiedCareerPattern,
  CareerPatternQualificationStatus
} from '../../careerPatternQualification/careerPatternQualificationTypes';
import type {
  ParticipantRoleAssignment,
  PrimaryParticipantRole
} from '../../careerParticipantRoles/participantRoleTypes';
import type {
  CareerHouseNetwork
} from '../../careerGraph/careerHouseNetworkTypes';
import type {
  CareerMechanismEvidence
} from '../careerMechanismTypes';
import type { CareerGraphEdge } from '../../careerGraph/careerAstroGraphTypes';
import { CAREER_MECHANISM_DEFINITIONS } from '../careerMechanismRegistry';
import { Planet } from '../../../../types';

/**
 * P2-07D Career Mechanism Resolver Tests
 *
 * Test suite for the mechanism resolution layer that maps pattern structural
 * facts to mechanism candidates.
 *
 * Coverage:
 * - Positive cases per rule (8↔10, 12↔10, composite)
 * - Negative cases (house pair present but no establishing relationship)
 * - Rule-precedence test (composite subsumes pair rules)
 * - Qualification gating
 * - resolveAll per-pattern isolation
 * - Determinism
 * - Mechanism type validation against registry
 * - Provenance traceability
 */

describe('careerMechanismResolver', () => {
  let resolver: DefaultCareerMechanismResolver;

  beforeEach(() => {
    resolver = new DefaultCareerMechanismResolver();
  });

  describe('Positive cases per rule', () => {
    it('should resolve 8↔10 dusthana patterns correctly', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBeGreaterThan(0);

      // Check that expected mechanism types are present
      const mechanismTypes = result.candidates.map(c => c.mechanismType);
      expect(mechanismTypes).toContain('RESEARCH');
      expect(mechanismTypes).toContain('INVESTIGATION');
      expect(mechanismTypes).toContain('TRANSFORMATION');
      expect(mechanismTypes).toContain('INSURANCE');
      expect(mechanismTypes).toContain('TAXATION');
      expect(mechanismTypes).toContain('BANKING_FINANCE');
      expect(mechanismTypes).toContain('COMPLIANCE');
      expect(mechanismTypes).toContain('CRISIS_MANAGEMENT');

      // No MIXED mechanism type
      expect(mechanismTypes).not.toContain('MIXED');

      // No duplicates
      const uniqueTypes = new Set(mechanismTypes);
      expect(uniqueTypes.size).toBe(mechanismTypes.length);
    });

    it('should resolve 12↔10 dusthana patterns correctly', () => {
      const input = createMockInput({
        houses: [12, 10],
        establishingRelationshipIds: ['REL:12→10:ASPECTS'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBeGreaterThan(0);

      const mechanismTypes = result.candidates.map(c => c.mechanismType);
      expect(mechanismTypes).toContain('FOREIGN_WORK');
      expect(mechanismTypes).toContain('REMOTE_WORK');
      expect(mechanismTypes).toContain('INSTITUTIONAL_WORK');
      expect(mechanismTypes).toContain('ISOLATED_ENVIRONMENT');

      // No MIXED mechanism type
      expect(mechanismTypes).not.toContain('MIXED');

      // No duplicates
      const uniqueTypes = new Set(mechanismTypes);
      expect(uniqueTypes.size).toBe(mechanismTypes.length);
    });

    it('should resolve composite 8-12-10 patterns correctly', () => {
      const input = createMockInput({
        houses: [8, 12, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES', 'REL:12→10:ASPECTS'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBeGreaterThan(0);

      const mechanismTypes = result.candidates.map(c => c.mechanismType);

      // Should contain union of both 8↔10 and 12↔10 sets
      expect(mechanismTypes).toContain('RESEARCH');
      expect(mechanismTypes).toContain('FOREIGN_WORK');

      // No MIXED mechanism type
      expect(mechanismTypes).not.toContain('MIXED');

      // No duplicates
      const uniqueTypes = new Set(mechanismTypes);
      expect(uniqueTypes.size).toBe(mechanismTypes.length);
    });
  });

  describe('Dusthana pair-owned mechanism participants', () => {
    const mk = (houses: number[], edges: CareerGraphEdge[], planets: Planet[]) =>
      createMockInput({
        houses, networkHouses: houses, networkRelationships: edges,
        establishingRelationshipIds: edges.map(edge => edge.identityKey),
        topology: 'CLUSTER', networkTopology: 'CLUSTER', status: 'QUALIFIED',
        family: 'CAREER_HOUSE_NETWORK', classification: 'CAREER_HOUSE_NETWORK', planets,
        participantRoles: planets.map(planet => ({
          participantId: `PLANET:${planet}`, primaryRole: 'CORE', isChallenging: false,
          roleEvidence: [], explanation: 'Pattern participant'
        }))
      });

    it('retains both actual lords of a lord-to-lord edge in one candidate per type', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:12'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'PLANET:SATURN'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:JUPITER', 'HOUSE:11')
      ];
      const input = mk([10, 11, 12], edges, [Planet.MARS, Planet.SATURN, Planet.JUPITER]);
      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(4);
      for (const candidate of candidates) {
        expect(candidate.provenance.participantIds).toEqual(['PLANET:MARS', 'PLANET:SATURN']);
        expect(candidate.provenance.relationshipIds).toEqual([edges[2].identityKey]);
      }
      expect(new Set(candidates.map(item => item.mechanismType)).size).toBe(4);
    });

    it('attributes directed 12↔10 to its source only and rejects collateral role/evidence', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:12'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:10'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:JUPITER', 'HOUSE:11')
      ];
      const base = mk([1, 3, 5, 6, 7, 8, 9, 10, 11, 12], edges,
        [Planet.MARS, Planet.SATURN, Planet.JUPITER]);
      const input = { ...base, establishingEvidence: [{
        evidenceId: 'COLLATERAL_JUPITER', source: 'PARTICIPANT_ROLE' as const,
        role: 'ESTABLISHING' as const, participantIds: ['PLANET:JUPITER'],
        relationshipIds: [edges[3].identityKey], patternId: base.pattern.patternId,
        explanation: 'Collateral only'
      }] };
      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(4);
      for (const candidate of candidates) {
        expect(candidate.provenance.participantIds).toEqual(['PLANET:MARS']);
        expect(candidate.provenance.houseIds).toEqual([10, 12]);
        expect(candidate.provenance.relationshipIds).toEqual([edges[2].identityKey]);
        expect(candidate.evidence.every(row => !row.participantIds.includes('PLANET:JUPITER'))).toBe(true);
        expect(candidate.provenance.evidenceIds).not.toContain('COLLATERAL_JUPITER');
      }
      expect(input.networks[0].relationships).toEqual(edges);
    });

    it('retains STANDARD-shaped Jupiter via its own 10th lord aspect to 12H, not occupation of 11H', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:JUPITER', 'HOUSE:10'),
        createCareerGraphEdge('LORD_OF', 'PLANET:VENUS', 'HOUSE:12'),
        createCareerGraphEdge('ASPECTS', 'PLANET:JUPITER', 'HOUSE:12'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:JUPITER', 'HOUSE:11'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:8'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:SATURN', 'HOUSE:7')
      ];
      const input = mk([1, 3, 5, 6, 7, 8, 9, 10, 11, 12], edges,
        [Planet.MARS, Planet.SATURN, Planet.JUPITER, Planet.VENUS]);
      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(4);
      for (const candidate of candidates) {
        expect(candidate.provenance.participantIds).toEqual(['PLANET:JUPITER']);
        expect(candidate.provenance.relationshipIds).toEqual([edges[2].identityKey]);
      }
      expect(resolver.resolve({ ...input, networks: [{ ...input.networks[0], relationships: [...edges].reverse() }] }).candidates)
        .toEqual(candidates);
    });

    it('keeps independent directed owners and common-lord evidence without duplicate mechanism types', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:12'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:SATURN', 'HOUSE:12')
      ];
      const input = mk([10, 12], edges, [Planet.MARS, Planet.SATURN]);
      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(4);
      expect(candidates.every(item => item.provenance.participantIds.join() === 'PLANET:MARS,PLANET:SATURN')).toBe(true);
      const common = createCommonLordEdges([10, 12]);
      const commonCandidates = resolver.resolve(mk([10, 12], common, [Planet.MARS])).candidates;
      expect(commonCandidates).toHaveLength(4);
      expect(commonCandidates.every(item => item.provenance.participantIds.join() === 'PLANET:MARS')).toBe(true);
      expect(commonCandidates[0].provenance.relationshipIds).toEqual(common.map(edge => edge.identityKey).sort());
    });

    it('preserves composite pair-specific ownership and one candidate per mechanism type', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:8'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:12'),
        createCareerGraphEdge('LORD_OF', 'PLANET:JUPITER', 'HOUSE:10'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:SATURN', 'HOUSE:10')
      ];
      const candidates = resolver.resolve(mk([8, 10, 12], edges, [Planet.MARS, Planet.SATURN, Planet.JUPITER])).candidates;
      expect(candidates).toHaveLength(12);
      expect(new Set(candidates.map(item => item.mechanismType)).size).toBe(12);
      const research = candidates.find(item => item.mechanismType === 'RESEARCH');
      const foreign = candidates.find(item => item.mechanismType === 'FOREIGN_WORK');
      expect(research?.provenance).toMatchObject({ participantIds: ['PLANET:MARS'], houseIds: [8, 10], relationshipIds: [edges[3].identityKey] });
      expect(foreign?.provenance).toMatchObject({ participantIds: ['PLANET:SATURN'], houseIds: [10, 12], relationshipIds: [edges[4].identityKey] });
    });

    it('partitions every composite candidate to its own pair scope and rejects collateral occupants', () => {
      const pair810 = createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:10');
      const pair1210 = createCareerGraphEdge('ASPECTS', 'PLANET:SATURN', 'HOUSE:10');
      const collateral = createCareerGraphEdge('OCCUPIES', 'PLANET:VENUS', 'HOUSE:8');
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:8'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:12'),
        createCareerGraphEdge('LORD_OF', 'PLANET:JUPITER', 'HOUSE:10'),
        pair810,
        pair1210,
        collateral
      ];
      const base = mk([8, 10, 12], edges, [Planet.MARS, Planet.SATURN, Planet.JUPITER, Planet.VENUS]);
      const input: CareerMechanismResolutionInput = {
        ...base,
        establishingEvidence: [{
          evidenceId: 'COLLATERAL_VENUS', source: 'PARTICIPANT_ROLE' as const,
          role: 'ESTABLISHING' as const, participantIds: ['PLANET:VENUS'],
          relationshipIds: [collateral.identityKey], patternId: base.pattern.patternId,
          explanation: 'Collateral occupant claim'
        }]
      };
      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(12);
      expect(new Set(candidates.map(item => item.candidateId)).size).toBe(12);

      const mechanisms810 = new Set(['RESEARCH', 'INVESTIGATION', 'TRANSFORMATION', 'INSURANCE',
        'TAXATION', 'BANKING_FINANCE', 'COMPLIANCE', 'CRISIS_MANAGEMENT']);
      const mechanisms1210 = new Set(['FOREIGN_WORK', 'REMOTE_WORK', 'INSTITUTIONAL_WORK', 'ISOLATED_ENVIRONMENT']);
      for (const candidate of candidates) {
        if (mechanisms810.has(candidate.mechanismType)) {
          expect(candidate.provenance).toMatchObject({
            participantIds: ['PLANET:MARS'], houseIds: [8, 10],
            relationshipIds: [pair810.identityKey]
          });
        } else {
          expect(mechanisms1210.has(candidate.mechanismType)).toBe(true);
          expect(candidate.provenance).toMatchObject({
            participantIds: ['PLANET:SATURN'], houseIds: [10, 12],
            relationshipIds: [pair1210.identityKey]
          });
        }
        expect(candidate.provenance.participantIds).not.toContain('PLANET:VENUS');
        expect(candidate.provenance.relationshipIds).not.toContain(collateral.identityKey);
        expect(candidate.provenance.evidenceIds).not.toContain('COLLATERAL_VENUS');
        expect(candidate.evidence.every(row =>
          !row.participantIds.includes('PLANET:VENUS') &&
          !(row.relationshipIds ?? []).includes(collateral.identityKey) &&
          row.evidenceId !== 'COLLATERAL_VENUS'
        )).toBe(true);
      }
      expect(input.networks[0].relationships).toContain(collateral);
      expect(input.pattern.planets).toContain(Planet.VENUS);
    });
  });

  describe('Negative cases - firewall test', () => {
    it('should not emit candidates when house pair present but no establishing relationship', () => {
      // Pattern has houses 8 and 10, but no establishing relationship between them
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: [], // No establishing relationships
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBe(0);
    });

    it('should not emit candidates when establishing relationship is for different house pair', () => {
      // Pattern has houses 8 and 10, but establishing relationship is for 6→10
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:6→10:OCCUPIES'], // Wrong pair
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBe(0);
    });
  });

  describe('Rule-precedence test', () => {
    it('should subsume pair rules when composite applies', () => {
      const input = createMockInput({
        houses: [8, 12, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES', 'REL:12→10:ASPECTS'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      const mechanismTypes = result.candidates.map(c => c.mechanismType);

      // Each type should appear exactly once (no duplicates from pair + composite)
      const typeCounts = new Map<string, number>();
      for (const type of mechanismTypes) {
        typeCounts.set(type, (typeCounts.get(type) || 0) + 1);
      }

      for (const [type, count] of typeCounts) {
        expect(count).toBe(1);
      }

      // Total should be union of both sets (8 from 8↔10 + 4 from 12↔10 = 12)
      expect(mechanismTypes.length).toBe(12);
    });
  });

  describe('Owner-gated non-dusthana families', () => {
    it('registers CAREER_HOUSE_NETWORK after the three dusthana rules', () => {
      expect(CAREER_MECHANISM_RESOLUTION_RULES.map(rule => rule.ruleId)).toEqual([
        'RULE_MECHANISM_PATTERN_DUSTHANA_8_10',
        'RULE_MECHANISM_PATTERN_DUSTHANA_12_10',
        'RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10',
        'RULE_MECHANISM_PATTERN_CAREER_HOUSE_NETWORK'
      ]);
    });

    it.each([
      {
        family: 'KENDRA_TRIKONA',
        classification: 'AUTHORITY_PATTERN',
        houses: [1, 5, 10],
        establishingRelationshipIds: ['REL:1→10:ASPECTS']
      },
      {
        family: 'UPACHAYA',
        classification: 'UPACHAYA_PROGRESSION',
        houses: [3, 6, 10, 11],
        establishingRelationshipIds: ['REL:6→10:OCCUPIES']
      },
      {
        family: 'PARIVARTANA',
        classification: 'PARIVARTANA_YOGA',
        houses: [2, 10],
        establishingRelationshipIds: ['REL:2→10:OCCUPIES', 'REL:10→2:OCCUPIES']
      },
      {
        family: 'CAREER_YOGA',
        classification: 'CAREER_YOGA_STRUCTURE',
        houses: [5, 9, 10],
        establishingRelationshipIds: ['REL:9→10:ASPECTS']
      }
    ] as const)(
      'returns no candidates for deferred structurally evidenced qualified $family patterns',
      ({ family, classification, houses, establishingRelationshipIds }) => {
        const input = createMockInput({
          family,
          classification,
          houses: [...houses],
          establishingRelationshipIds: [...establishingRelationshipIds],
          status: 'QUALIFIED'
        });

        expect(input.pattern.family).toBe(family);
        expect(input.pattern.classification).toBe(classification);
        expect(input.qualification.status).toBe('QUALIFIED');
        expect(input.pattern.provenance.establishingRelationshipIds)
          .toEqual([...establishingRelationshipIds]);
        expect(input.networks).toHaveLength(1);
        expect(input.networks[0].networkId).toBe('network-1');
        expect(input.networks[0].relationships.map(edge => edge.identityKey))
          .toEqual(expect.arrayContaining([...establishingRelationshipIds]));

        const result = resolver.resolve(input);

        expect(result.patternId).toBe(input.pattern.patternId);
        expect(result.candidates).toEqual([]);
      }
    );
  });

  describe('CAREER_HOUSE_NETWORK rule', () => {
    const supportingTypes = [
      'SERVICE_EMPLOYMENT',
      'COMPETITION',
      'WORK_ENVIRONMENT',
      'ADMINISTRATIVE_FOUNDATION',
      'STABILITY'
    ];
    const challengingTypes = [
      'TRANSFORMATION',
      'CRISIS_MANAGEMENT',
      'RESEARCH',
      'INVESTIGATION',
      'ISOLATED_ENVIRONMENT',
      'EXPENDITURE'
    ];

    it('emits supporting types only for a supporting-only network', () => {
      const edges = createCommonLordEdges([6, 11]);
      const input = createCareerHouseNetworkInput([6, 11], edges);

      const result = resolver.resolve(input);

      expect(result.candidates.map(candidate => candidate.mechanismType).sort())
        .toEqual([...supportingTypes].sort());
      for (const candidate of result.candidates) {
        expect(candidate.provenance.houseIds).toEqual([6, 11]);
        expect(candidate.provenance.relationshipIds)
          .toEqual(edges.map(edge => edge.identityKey).sort());
        expect(candidate.provenance.participantIds).toEqual(['PLANET:MARS']);
      }
    });

    it('emits mixed tiers with provenance limited to each candidate tier (Mars 6/8/11 regression)', () => {
      const edges = [
        ...createCommonLordEdges([6, 8, 11]),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:2')
      ];
      const input = createCareerHouseNetworkInput([2, 6, 8, 11], edges);

      const result = resolver.resolve(input);

      expect(result.candidates).toHaveLength(
        supportingTypes.length + challengingTypes.length
      );
      for (const candidate of result.candidates) {
        const tier = supportingTypes.includes(candidate.mechanismType)
          ? 'SUPPORTING'
          : 'CHALLENGING';
        expect(candidate.provenance.houseIds).toEqual(
          tier === 'SUPPORTING' ? [6, 11] : [8]
        );
        expect(candidate.provenance.relationshipIds)
          .toEqual(createCommonLordEdges(
            tier === 'SUPPORTING' ? [6, 11] : [8]
          ).map(edge => edge.identityKey).sort());
        expect(candidate.provenance.houseIds).not.toContain(2);
        const relationshipEvidence = candidate.evidence.find(
          evidence => evidence.source === 'RELATIONSHIP'
        );
        expect(relationshipEvidence?.relationshipIds)
          .toEqual(candidate.provenance.relationshipIds);
      }

      expect(result.candidates.map(candidate => candidate.mechanismType))
        .toEqual(expect.arrayContaining(supportingTypes));
      expect(result.candidates.map(candidate => candidate.mechanismType))
        .toEqual(expect.arrayContaining(challengingTypes));
      expect(result.candidates.map(candidate => candidate.mechanismType))
        .not.toContain('PROFESSIONAL_GAINS');
    });

    it('keeps collateral Jupiter in the graph without assigning the Mars STAR mechanisms', () => {
      const edges = [
        ...createCommonLordEdges([6, 11]),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:8'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:6'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:11'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:JUPITER', 'HOUSE:11'),
        createCareerGraphEdge('ASPECTS', 'PLANET:JUPITER', 'HOUSE:8')
      ];
      // Include contextual edges even in the supplied provenance to exercise the
      // independent pair/endpoint validation, not just a pre-filtered graph.
      const input = createCareerHouseNetworkInput(
        [6, 8, 11], edges, undefined, 'QUALIFIED', [Planet.MARS, Planet.JUPITER]
      );
      const result = resolver.resolve(input);
      expect(result.candidates.map(candidate => candidate.mechanismType).sort())
        .toEqual([...supportingTypes, ...challengingTypes].sort());
      expect(result.candidates.every(candidate =>
        candidate.provenance.participantIds.length === 1 &&
        candidate.provenance.participantIds[0] === 'PLANET:MARS' &&
        candidate.provenance.relationshipIds.every(id => !id.includes('PLANET:JUPITER'))
      )).toBe(true);
      expect(input.pattern.planets).toContain(Planet.JUPITER);
      expect(input.networks[0].relationships).toEqual(edges);
    });

    it('retains Jupiter independently when its own distinct edges meet the STAR minimum', () => {
      const edges = [
        ...createCommonLordEdges([6, 11]),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:8'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:6'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:11'),
        createCareerGraphEdge('LORD_OF', 'PLANET:JUPITER', 'HOUSE:8'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:JUPITER', 'HOUSE:11'),
        createCareerGraphEdge('ASPECTS', 'PLANET:JUPITER', 'HOUSE:6')
      ];
      const input = createCareerHouseNetworkInput(
        [6, 8, 11], edges, undefined, 'QUALIFIED', [Planet.MARS, Planet.JUPITER]
      );
      const result = resolver.resolve(input);
      const service = result.candidates.filter(candidate => candidate.mechanismType === 'SERVICE_EMPLOYMENT');
      expect(service.map(candidate => candidate.provenance.participantIds))
        .toEqual([['PLANET:JUPITER'], ['PLANET:MARS']]);
      expect(service[0].provenance.relationshipIds).toEqual([
        edges[7].identityKey, edges[6].identityKey
      ].sort());
      expect(result.candidates.filter(candidate =>
        challengingTypes.includes(candidate.mechanismType)
      ).every(candidate => candidate.provenance.participantIds[0] === 'PLANET:MARS')).toBe(true);
    });

    it('emits no candidates for a challenging-only network', () => {
      const input = createCareerHouseNetworkInput(
        [8, 12],
        createCommonLordEdges([8, 12])
      );

      expect(resolver.resolve(input).candidates).toEqual([]);
    });

    it('rejects a hub with only one established house even when it has two edges', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:10'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:10'),
        createCareerGraphEdge('ASPECTS', 'PLANET:MARS', 'HOUSE:10')
      ];
      const establishingIds = edges
        .filter(edge => edge.type === 'OCCUPIES' || edge.type === 'ASPECTS')
        .map(edge => edge.identityKey);
      const input = createCareerHouseNetworkInput([6, 10], edges, establishingIds);

      expect(resolver.resolve(input).candidates).toEqual([]);
    });

    it('rejects a single-edge hub', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'HOUSE:11')
      ];
      const input = createCareerHouseNetworkInput(
        [6, 11],
        edges,
        [edges[2].identityKey]
      );

      expect(resolver.resolve(input).candidates).toEqual([]);
    });

    it('rejects establishing edges omitted from pattern provenance', () => {
      const edges = createCommonLordEdges([6, 11]);
      const input = createCareerHouseNetworkInput(
        [6, 11],
        edges,
        [edges[0].identityKey]
      );

      expect(resolver.resolve(input).candidates).toEqual([]);
    });

    it('rejects malformed edge endpoints', () => {
      const edges = [
        createCareerGraphEdge('LORD_OF', 'PLANET:MARS', 'HOUSE:6'),
        createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', 'HOUSE:11'),
        createCareerGraphEdge('ASPECTS', 'HOUSE:6', 'PLANET:MARS'),
        createCareerGraphEdge('OCCUPIES', 'PLANET:MARS', 'PLANET:SATURN')
      ];
      const input = createCareerHouseNetworkInput(
        [6, 11],
        edges,
        edges.map(edge => edge.identityKey)
      );

      expect(resolver.resolve(input).candidates).toEqual([]);
    });

    it('resolves structurally when qualification is INSUFFICIENT_DATA', () => {
      const baseInput = createCareerHouseNetworkInput(
        [6, 8, 11],
        createCommonLordEdges([6, 8, 11]),
        undefined,
        'INSUFFICIENT_DATA'
      );
      const qualificationEvidenceId = 'QUALIFICATION:CAREER_PATTERN:ONLY';
      const input: CareerMechanismResolutionInput = {
        ...baseInput,
        qualification: {
          ...baseInput.qualification,
          provenance: {
            ...baseInput.qualification.provenance,
            sourceEvidenceIds: [qualificationEvidenceId]
          }
        }
      };

      const candidates = resolver.resolve(input).candidates;
      expect(candidates).toHaveLength(
        supportingTypes.length + challengingTypes.length
      );
      for (const candidate of candidates) {
        expect(candidate.evidence.every(evidence =>
          evidence.source === 'PATTERN' ||
          evidence.source === 'PARTICIPANT_ROLE' ||
          evidence.source === 'RELATIONSHIP'
        )).toBe(true);
        expect(candidate.provenance.evidenceIds)
          .toEqual(candidate.evidence.map(evidence => evidence.evidenceId).sort());
        expect(candidate.provenance.evidenceIds).not.toContain(qualificationEvidenceId);
      }
    });

    it('deduplicates by mechanism type and hub participant', () => {
      const edges = [
        ...createCommonLordEdges([6, 11]),
        ...[6, 11].map(house =>
          createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', `HOUSE:${house}`)
        )
      ];
      const input = createCareerHouseNetworkInput(
        [6, 11],
        edges,
        undefined,
        'QUALIFIED',
        [Planet.MARS, Planet.SATURN]
      );

      const result = resolver.resolve(input);

      expect(result.candidates).toHaveLength(supportingTypes.length * 2);
      expect(new Set(result.candidates.map(candidate => candidate.candidateId)).size)
        .toBe(result.candidates.length);
      expect(result.candidates.filter(candidate =>
        candidate.mechanismType === 'SERVICE_EMPLOYMENT'
      ).map(candidate => candidate.provenance.participantIds)).toEqual([
        ['PLANET:MARS'],
        ['PLANET:SATURN']
      ]);
      expect(result.candidates.filter(candidate =>
        candidate.mechanismType === 'SERVICE_EMPLOYMENT'
      ).map(candidate => candidate.provenance.relationshipIds)).toEqual([
        createCommonLordEdges([6, 11]).map(edge => edge.identityKey).sort(),
        [6, 11].map(house =>
          createCareerGraphEdge('LORD_OF', 'PLANET:SATURN', `HOUSE:${house}`).identityKey
        ).sort()
      ]);

      const reversedInput = createCareerHouseNetworkInput(
        [6, 11],
        edges,
        undefined,
        'QUALIFIED',
        [Planet.SATURN, Planet.MARS]
      );
      expect(resolver.resolve(reversedInput).candidates).toEqual(result.candidates);
    });
  });

  describe('Qualification gating', () => {
    it('should skip resolution for UNQUALIFIED patterns', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'UNQUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBe(0);
    });

    it('should resolve structurally for INSUFFICIENT_DATA patterns', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'INSUFFICIENT_DATA'
      });

      const result = resolver.resolve(input);

      // Should still resolve based on structure
      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBeGreaterThan(0);
    });

    it('should resolve normally for QUALIFIED patterns', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      expect(result.patternId).toBe('pattern-1');
      expect(result.candidates.length).toBeGreaterThan(0);
    });
  });

  describe('resolveAll per-pattern isolation', () => {
    it('should return one CandidateSet per input pattern, never merged', () => {
      const input1 = createMockInput({
        patternId: 'pattern-1',
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const input2 = createMockInput({
        patternId: 'pattern-2',
        houses: [12, 10],
        establishingRelationshipIds: ['REL:12→10:ASPECTS'],
        status: 'QUALIFIED'
      });

      const results = resolver.resolveAll([input1, input2]);

      expect(results.length).toBe(2);
      expect(results[0].patternId).toBe('pattern-1');
      expect(results[1].patternId).toBe('pattern-2');

      // Each should have its own candidates
      expect(results[0].candidates.length).toBeGreaterThan(0);
      expect(results[1].candidates.length).toBeGreaterThan(0);
    });

    it('assigns distinct candidate IDs for the same participant and mechanism across patterns', () => {
      const firstInput = createCareerHouseNetworkInput(
        [6, 11],
        createCommonLordEdges([6, 11]),
        undefined,
        'QUALIFIED',
        [Planet.MARS],
        'pattern-network-a'
      );
      const secondInput = createCareerHouseNetworkInput(
        [6, 11],
        createCommonLordEdges([6, 11]),
        undefined,
        'QUALIFIED',
        [Planet.MARS],
        'pattern-network-b'
      );

      const firstCandidate = resolver.resolve(firstInput).candidates.find(
        candidate => candidate.mechanismType === 'SERVICE_EMPLOYMENT'
      );
      const secondCandidate = resolver.resolve(secondInput).candidates.find(
        candidate => candidate.mechanismType === 'SERVICE_EMPLOYMENT'
      );

      expect(firstCandidate?.provenance.participantIds).toEqual(['PLANET:MARS']);
      expect(secondCandidate?.provenance.participantIds).toEqual(['PLANET:MARS']);
      expect(firstCandidate?.mechanismType).toBe('SERVICE_EMPLOYMENT');
      expect(secondCandidate?.mechanismType).toBe('SERVICE_EMPLOYMENT');
      expect(firstCandidate?.candidateId).not.toBe(secondCandidate?.candidateId);
    });
  });

  describe('Determinism', () => {
    it('should produce identical output on repeated resolves', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result1 = resolver.resolve(input);
      const result2 = resolver.resolve(input);

      expect(result1.patternId).toBe(result2.patternId);
      expect(result1.candidates.length).toBe(result2.candidates.length);

      // Compare each candidate
      for (let i = 0; i < result1.candidates.length; i++) {
        expect(result1.candidates[i].candidateId).toBe(result2.candidates[i].candidateId);
        expect(result1.candidates[i].mechanismType).toBe(result2.candidates[i].mechanismType);
      }
    });
  });

  describe('Mechanism type validation', () => {
    it('should only emit mechanism types that exist in CAREER_MECHANISM_DEFINITIONS', () => {
      const input = createMockInput({
        houses: [8, 12, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES', 'REL:12→10:ASPECTS'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      for (const candidate of result.candidates) {
        expect(CAREER_MECHANISM_DEFINITIONS[candidate.mechanismType]).toBeDefined();
      }
    });
  });

  describe('Provenance traceability', () => {
    it('should trace provenance to real relationship IDs', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      for (const candidate of result.candidates) {
        // Provenance should contain the establishing relationship IDs
        expect(candidate.provenance.relationshipIds).toContain('REL:8→10:OCCUPIES');
      }
    });

    it('should trace provenance to real participant IDs when roles present', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        participantRoles: [
          {
            participantId: 'PLANET:SUN' as const,
            primaryRole: 'CORE' as PrimaryParticipantRole,
            isChallenging: false,
            roleEvidence: [],
            explanation: 'Test role'
          }
        ]
      });

      const result = resolver.resolve(input);

      for (const candidate of result.candidates) {
        // Provenance should contain participant IDs
        expect(candidate.provenance.participantIds).toContain('PLANET:SUN');
      }
    });

    it('should not fabricate evidence IDs', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      for (const candidate of result.candidates) {
        for (const evidence of candidate.evidence) {
          // Evidence IDs should be deterministic and follow the expected format
          expect(evidence.evidenceId).toMatch(/^CAREER_MECHANISM_EVIDENCE:/);
        }
      }
    });
  });

  describe('Boundary enforcement', () => {
    it('should throw when pattern is missing', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      // @ts-expect-error - testing error case
      input.pattern = null;

      expect(() => resolver.resolve(input)).toThrow('Pattern is required');
    });
  });

  describe('Regression tests - intersection invariant (Test A)', () => {
    it('should not emit candidates when pattern establishing IDs do not intersect with actual network edges', () => {
      // Pattern houses [8,10], establishing = ['REL:6→10'], but mock network contains
      // real REL:8→10 edge AND the 6→10 edges. The intersection should be empty because:
      // - getDirectHouseRelationshipIds(8, 10) returns ['REL:8→10:OCCUPIES'] (only edges between 8 and 10)
      // - pattern.provenance.establishingRelationshipIds = ['REL:6→10:OCCUPIES']
      // - Intersection is empty, so no candidates should be emitted.
      const networkRelationships: CareerGraphEdge[] = [
        // Real 8→10 edge exists in network
        {
          edgeId: 'EDGE:REL:8→10:OCCUPIES',
          type: 'OCCUPIES',
          sourceNodeId: 'PLANET:SUN',
          targetNodeId: 'HOUSE:10',
          identityKey: 'REL:8→10:OCCUPIES',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        },
        // LORD_OF for house 8
        {
          edgeId: 'EDGE:LORD_OF:SUN:8',
          type: 'LORD_OF',
          sourceNodeId: 'PLANET:SUN',
          targetNodeId: 'HOUSE:8',
          identityKey: 'LORD_OF:SUN:8',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        },
        // 6→10 edge also exists in network (but not in establishing IDs)
        {
          edgeId: 'EDGE:REL:6→10:OCCUPIES',
          type: 'OCCUPIES',
          sourceNodeId: 'PLANET:MOON',
          targetNodeId: 'HOUSE:10',
          identityKey: 'REL:6→10:OCCUPIES',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        },
        // LORD_OF for house 6
        {
          edgeId: 'EDGE:LORD_OF:MOON:6',
          type: 'LORD_OF',
          sourceNodeId: 'PLANET:MOON',
          targetNodeId: 'HOUSE:6',
          identityKey: 'LORD_OF:MOON:6',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:6→10:OCCUPIES'], // Only 6→10 in establishing, not 8→10
        status: 'QUALIFIED',
        networkRelationships,
        networkHouses: [6, 8, 10] // Network contains all three houses for the edges
      });

      const result = resolver.resolve(input);

      // Should emit zero candidates because establishing IDs (6→10) do not intersect
      // with the actual 8→10 relationship edge in the network
      expect(result.candidates.length).toBe(0);
    });
  });

  describe('Regression tests - establishing-evidence source firewall (Test B)', () => {
    it('should filter out non-structural evidence sources from establishingEvidence', () => {
      const mockEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:D10:1',
          mechanismType: 'RESEARCH',
          source: 'D10',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'D10 evidence (should be filtered out)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1',
          mechanismType: 'RESEARCH',
          source: 'DISPOSITOR',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Dispositor evidence (should be filtered out)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:PATTERN:1',
          mechanismType: 'RESEARCH',
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Pattern evidence (should be included)'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence: mockEvidence
      });

      const result = resolver.resolve(input);

      // Candidates should be emitted
      expect(result.candidates.length).toBeGreaterThan(0);

      for (const candidate of result.candidates) {
        // D10 and DISPOSITOR evidence should NOT appear in candidate.evidence
        const evidenceSources = candidate.evidence.map(e => e.source);
        expect(evidenceSources).not.toContain('D10');
        expect(evidenceSources).not.toContain('DISPOSITOR');

        // D10 and DISPOSITOR evidence IDs should NOT appear in provenance.evidenceIds
        const evidenceIds = candidate.provenance.evidenceIds;
        expect(evidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:D10:1');
        expect(evidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1');

        // PATTERN evidence should be included
        expect(evidenceSources).toContain('PATTERN');
      }
    });

    it('should track firewall-excluded evidence in firewallExcludedEstablishingEvidenceIds', () => {
      const mockEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:D10:1',
          mechanismType: undefined, // Pattern-level evidence (no mechanismType)
          source: 'D10',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'D10 evidence (should be firewall-excluded)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1',
          mechanismType: undefined, // Pattern-level evidence (no mechanismType)
          source: 'DISPOSITOR',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Dispositor evidence (should be firewall-excluded)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:PATTERN:1',
          mechanismType: undefined, // Pattern-level evidence (no mechanismType)
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Pattern evidence (should be accepted)'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence: mockEvidence
      });

      const result = resolver.resolve(input);

      // Candidates should be emitted
      expect(result.candidates.length).toBeGreaterThan(0);

      for (const candidate of result.candidates) {
        // Firewall-excluded evidence should be tracked in firewallExcludedEstablishingEvidenceIds
        expect(candidate.firewallExcludedEstablishingEvidenceIds).toBeDefined();
        expect(candidate.firewallExcludedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:D10:1');
        expect(candidate.firewallExcludedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1');

        // Accepted evidence should be tracked in acceptedEstablishingEvidenceIds
        expect(candidate.acceptedEstablishingEvidenceIds).toBeDefined();
        expect(candidate.acceptedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:PATTERN:1');

        // Firewall-excluded IDs should NOT be in accepted or rejected lists
        expect(candidate.acceptedEstablishingEvidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:D10:1');
        expect(candidate.acceptedEstablishingEvidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1');
        // rejectedEstablishingEvidenceIds may be undefined if no evidence was rejected
        if (candidate.rejectedEstablishingEvidenceIds) {
          expect(candidate.rejectedEstablishingEvidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:D10:1');
          expect(candidate.rejectedEstablishingEvidenceIds).not.toContain('CAREER_MECHANISM_EVIDENCE:DISPOSITOR:1');
        }
      }
    });

    it('should reject evidence with mismatched patternId (Finding 3)', () => {
      const mockEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:MISMATCHED_PATTERN:1',
          mechanismType: undefined,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'different-pattern', // Mismatched patternId - should be rejected
          explanation: 'Evidence with mismatched patternId (should be rejected)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:PATTERN:1',
          mechanismType: undefined,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Pattern evidence with matching patternId (should be accepted)'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence: mockEvidence
      });

      const result = resolver.resolve(input);

      // Candidates should be emitted
      expect(result.candidates.length).toBeGreaterThan(0);

      for (const candidate of result.candidates) {
        // Evidence with mismatched patternId should be rejected (unconditional assertion)
        expect(candidate.rejectedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:MISMATCHED_PATTERN:1');
        // Evidence with matching patternId should be accepted
        expect(candidate.acceptedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:PATTERN:1');
      }
    });

    it('should reject evidence with missing patternId', () => {
      // Create evidence with missing patternId using type assertion to bypass TypeScript check
      const mockEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:MISSING_PATTERN:1',
          mechanismType: undefined,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          // @ts-expect-error - patternId is required, testing runtime guard
          patternId: undefined,
          explanation: 'Evidence with missing patternId (should be rejected)'
        },
        {
          evidenceId: 'CAREER_MECHANISM_EVIDENCE:PATTERN:1',
          mechanismType: undefined,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Pattern evidence with matching patternId (should be accepted)'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence: mockEvidence
      });

      const result = resolver.resolve(input);

      // Candidates should be emitted
      expect(result.candidates.length).toBeGreaterThan(0);

      for (const candidate of result.candidates) {
        // Evidence with missing patternId should be rejected
        expect(candidate.rejectedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:MISSING_PATTERN:1');
        // Evidence with matching patternId should be accepted
        expect(candidate.acceptedEstablishingEvidenceIds).toContain('CAREER_MECHANISM_EVIDENCE:PATTERN:1');
      }
    });
  });

  describe('Regression tests - provenance↔evidence set equality (Test C)', () => {
    it('should maintain invariant: candidate.evidence[*].evidenceId equals candidate.provenance.evidenceIds', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED'
      });

      const result = resolver.resolve(input);

      // For every emitted candidate, assert the invariant
      for (const candidate of result.candidates) {
        const evidenceIds = candidate.evidence.map(e => e.evidenceId).sort();
        const provenanceIds = candidate.provenance.evidenceIds.slice().sort();

        expect(evidenceIds).toEqual(provenanceIds);
      }
    });
  });

  describe('Regression tests - supporting LORD_OF edges cannot satisfy intersection (Test D)', () => {
    it('should not emit candidates when pattern establishing IDs contain only supporting LORD_OF edges', () => {
      // Network has a real 8→10 aspect edge plus LORD_OF:SUN:8
      // Pattern establishingRelationshipIds = ['LORD_OF:SUN:8'] (only the supporting edge)
      // This should produce zero candidates because LORD_OF context edges cannot satisfy the intersection
      // Even though the network has a real establishing edge (ASPECTS), it's not in the pattern's establishing IDs
      const networkRelationships: CareerGraphEdge[] = [
        // Real 8→10 aspect edge exists in network (establishing edge)
        {
          edgeId: 'EDGE:REL:8→10:ASPECTS',
          type: 'ASPECTS',
          sourceNodeId: 'PLANET:SUN',
          targetNodeId: 'HOUSE:10',
          identityKey: 'REL:8→10:ASPECTS',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        },
        // LORD_OF for house 8 (supporting context)
        {
          edgeId: 'EDGE:LORD_OF:SUN:8',
          type: 'LORD_OF',
          sourceNodeId: 'PLANET:SUN',
          targetNodeId: 'HOUSE:8',
          identityKey: 'LORD_OF:SUN:8',
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['LORD_OF:SUN:8'], // Only the supporting LORD_OF edge, NOT the ASPECTS edge
        status: 'QUALIFIED',
        networkRelationships,
        networkHouses: [8, 10]
      });

      const result = resolver.resolve(input);

      // Should emit zero candidates because:
      // - getDirectHouseRelationshipIdsWithSeparation returns establishingIds=['REL:8→10:ASPECTS'], supportingIds=['LORD_OF:SUN:8']
      // - pattern.provenance.establishingRelationshipIds = ['LORD_OF:SUN:8']
      // - Intersection = [] (empty, because LORD_OF:SUN:8 is in supportingIds, not establishingIds)
      // - Therefore, no candidates should be emitted
      expect(result.candidates.length).toBe(0);
    });
  });

  describe('End-to-end establishing evidence identity trace', () => {
    it('should populate acceptedEstablishingEvidenceIds from supplied establishing evidence', () => {
      const establishingEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'EVIDENCE_1',
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Pattern-level establishing evidence'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence
      });

      const result = resolver.resolve(input);

      expect(result.candidates.length).toBeGreaterThan(0);

      // Each candidate should have acceptedEstablishingEvidenceIds populated
      for (const candidate of result.candidates) {
        expect(candidate.acceptedEstablishingEvidenceIds).toBeDefined();
        expect(candidate.acceptedEstablishingEvidenceIds).toContain('EVIDENCE_1');
      }
    });

    it('should not populate acceptedEstablishingEvidenceIds when no establishing evidence supplied', () => {
      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence: []
      });

      const result = resolver.resolve(input);

      expect(result.candidates.length).toBeGreaterThan(0);

      // Candidates should not have acceptedEstablishingEvidenceIds
      for (const candidate of result.candidates) {
        expect(candidate.acceptedEstablishingEvidenceIds).toBeUndefined();
      }
    });

    it('should filter out non-structural establishing evidence sources', () => {
      const establishingEvidence: PatternLevelEstablishingEvidence[] = [
        {
          evidenceId: 'EVIDENCE_PATTERN',
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Valid structural evidence'
        },
        {
          evidenceId: 'EVIDENCE_D10',
          source: 'D10',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'pattern-1',
          explanation: 'Invalid non-structural evidence'
        }
      ];

      const input = createMockInput({
        houses: [8, 10],
        establishingRelationshipIds: ['REL:8→10:OCCUPIES'],
        status: 'QUALIFIED',
        establishingEvidence
      });

      const result = resolver.resolve(input);

      expect(result.candidates.length).toBeGreaterThan(0);

      // Only structural evidence should be accepted
      for (const candidate of result.candidates) {
        expect(candidate.acceptedEstablishingEvidenceIds).toBeDefined();
        expect(candidate.acceptedEstablishingEvidenceIds).toContain('EVIDENCE_PATTERN');
        expect(candidate.acceptedEstablishingEvidenceIds).not.toContain('EVIDENCE_D10');
      }
    });
  });
});

/**
 * Helper function to create mock resolution input.
 * Refactored to accept explicit networkRelationships and networkHouses overrides for testing edge cases.
 */
function createMockInput(overrides: {
  patternId?: string;
  houses: number[];
  establishingRelationshipIds: string[];
  status: CareerPatternQualificationStatus;
  participantRoles?: ParticipantRoleAssignment[];
  establishingEvidence?: PatternLevelEstablishingEvidence[];
  networkRelationships?: CareerGraphEdge[];
  networkHouses?: number[];
  topology?: CareerNetworkTopology;
  networkTopology?: CareerNetworkTopology;
  planets?: Planet[];
  networkLords?: Planet[];
  family?: CareerPatternFamily;
  classification?: CareerPatternClassification;
}): CareerMechanismResolutionInput {
  const patternId = overrides.patternId || 'pattern-1';
  const family = overrides.family || ('DUSTHANA_TRANSFORMATION' as CareerPatternFamily);
  const classification = overrides.classification || ('DUSTHANA_CAREER_TRANSFORMATION' as CareerPatternClassification);

  const pattern: CareerPattern = {
    patternId,
    identityKey: `key-${patternId}`,
    family,
    level: 'HOUSE_NETWORK' as CareerPatternLevel,
    classification,
    name: 'Test Pattern',
    topology: overrides.topology ?? 'DIRECT_LINK',
    direction: 'FORWARD' as CareerNetworkDirection,
    houses: overrides.houses,
    houseRoles: {},
    planets: overrides.planets ?? [],
    networkIds: ['network-1'],
    relationshipIds: overrides.establishingRelationshipIds,
    mechanisms: [],
    relationships: [],
    evidence: [],
    provenance: {
      sourceNetworkIds: ['network-1'],
      relationshipIds: overrides.establishingRelationshipIds,
      ruleIds: ['RULE_TEST'],
      establishingRelationshipIds: overrides.establishingRelationshipIds,
      supportingRelationshipIds: []
    }
  };

  const qualification: QualifiedCareerPattern = {
    patternId,
    identityKey: `key-${patternId}`,
    family,
    level: 'HOUSE_NETWORK' as CareerPatternLevel,
    classification,
    name: 'Test Pattern',
    topology: overrides.topology ?? 'DIRECT_LINK',
    direction: 'FORWARD' as CareerNetworkDirection,
    houses: overrides.houses,
    houseRoles: {},
    planets: overrides.planets ?? [],
    networkIds: ['network-1'],
    relationshipIds: overrides.establishingRelationshipIds,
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
    ruleId: 'RULE_TEST',
    explanation: 'Test qualification',
    provenance: {
      sourcePatternIds: [patternId],
      sourceEvidenceIds: [],
      ruleIds: ['RULE_TEST']
    },
    status: overrides.status,
    statement: 'Test statement'
  };

  const participantRoles = overrides.participantRoles || [];

  const establishingEvidence = overrides.establishingEvidence || [];

  // Create a mock network with the required relationships
  // If networkRelationships override is provided, use it directly
  // Otherwise, build relationship edges that match the establishing relationship IDs
  let relationships: CareerGraphEdge[] = [];

  if (overrides.networkRelationships) {
    relationships = overrides.networkRelationships;
  } else {
    for (const relId of overrides.establishingRelationshipIds) {
      // Parse the relationship ID to extract the relationship type
      // Format: REL:from→to:TYPE
      const match = relId.match(/REL:(\d+)→(\d+):(\w+)/);
      if (match) {
        const fromHouse = parseInt(match[1], 10);
        const toHouse = parseInt(match[2], 10);
        const relType = match[3];

        // Find a lord for the source house
        const fromLord = Planet.SUN; // Use SUN as default lord

        // Create the relationship edge
        if (relType === 'OCCUPIES') {
          relationships.push({
            edgeId: `EDGE:${relId}`,
            type: 'OCCUPIES',
            sourceNodeId: `PLANET:${fromLord}`,
            targetNodeId: `HOUSE:${toHouse}`,
            identityKey: relId,
            provenance: {
              sourceIds: [],
              ruleIds: [],
              parentIds: []
            }
          });
        } else if (relType === 'ASPECTS') {
          relationships.push({
            edgeId: `EDGE:${relId}`,
            type: 'ASPECTS',
            sourceNodeId: `PLANET:${fromLord}`,
            targetNodeId: `HOUSE:${toHouse}`,
            identityKey: relId,
            provenance: {
              sourceIds: [],
              ruleIds: [],
              parentIds: []
            }
          });
        }

        // Add LORD_OF edges for the lord
        relationships.push({
          edgeId: `EDGE:LORD_OF:${fromLord}:${fromHouse}`,
          type: 'LORD_OF',
          sourceNodeId: `PLANET:${fromLord}`,
          targetNodeId: `HOUSE:${fromHouse}`,
          identityKey: `LORD_OF:${fromLord}:${fromHouse}`,
          provenance: {
            sourceIds: [],
            ruleIds: [],
            parentIds: []
          }
        });
      }
    }
  }

  const network: CareerHouseNetwork = {
    networkId: 'network-1',
    identityKey: 'network-key-1',
    houses: overrides.networkHouses || overrides.houses,
    lords: overrides.networkLords ?? [Planet.SUN, Planet.MOON],
    relationships,
    topology: overrides.networkTopology ?? overrides.topology ?? 'DIRECT_LINK',
    direction: 'FORWARD' as CareerNetworkDirection,
    provenance: {
      sourceIds: [],
      ruleIds: [],
      parentIds: []
    },
    evidenceIds: []
  };

  return {
    pattern,
    qualification,
    participantRoles,
    establishingEvidence,
    networks: [network]
  };
}

function createCareerGraphEdge(
  type: CareerGraphEdge['type'],
  sourceNodeId: string,
  targetNodeId: string
): CareerGraphEdge {
  const identityKey = buildCareerGraphEdgeIdentityKey(type, sourceNodeId, targetNodeId);
  return {
    edgeId: `EDGE:${identityKey}`,
    type,
    sourceNodeId,
    targetNodeId,
    identityKey,
    provenance: {
      sourceIds: [],
      ruleIds: [],
      parentIds: []
    }
  };
}

function createCommonLordEdges(houses: readonly number[]): CareerGraphEdge[] {
  return houses.map(house =>
    createCareerGraphEdge('LORD_OF', `PLANET:${Planet.MARS}`, `HOUSE:${house}`)
  );
}

function createCareerHouseNetworkInput(
  houses: number[],
  networkRelationships: CareerGraphEdge[],
  establishingRelationshipIds?: string[],
  status: CareerPatternQualificationStatus = 'QUALIFIED',
  planets: Planet[] = [Planet.MARS],
  patternId?: string
): CareerMechanismResolutionInput {
  return createMockInput({
    patternId,
    family: 'CAREER_HOUSE_NETWORK',
    classification: 'CAREER_HOUSE_NETWORK',
    houses,
    establishingRelationshipIds: establishingRelationshipIds ??
      networkRelationships.map(edge => edge.identityKey),
    status,
    networkRelationships,
    networkHouses: houses,
    topology: 'STAR',
    networkTopology: 'STAR',
    planets,
    networkLords: planets
  });
}
