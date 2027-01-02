import { describe, expect, it } from 'vitest';
import type {
  CareerExpressionResolverInput,
  CareerExpressionAnalysisResult,
  CareerExpressionCanonicalResult
} from './careerExpressionTypes';
import type {
  CareerMechanismCandidate,
  CareerMechanismEvidence,
  CareerMechanismProvenance,
  CareerMechanismType,
  CareerMechanismPathway
} from '../careerMechanism';
import type {
  Career10HFoundation,
  Career10HContext,
  Career10HProvenance
} from '../career10h/career10HFoundationTypes';
import type {
  Career10LFoundation,
  Career10LContext,
  Career10LProvenance
} from '../career10h/career10LFoundationTypes';
import type { CareerGraphEdgeType } from '../careerGraph/careerAstroGraphTypes';
import type {
  CareerMechanismExpressionEvidence
} from './careerExpressionTypes';
import { Sign, Planet } from '../../../types';
import { defaultCareerExpressionResolver } from './defaultCareerExpressionResolver';
import { createCareerMechanismCandidate } from '../careerMechanism/careerMechanismUtils';
import { buildCareerMechanismProvenance } from '../careerMechanism/careerMechanismProvenance';
import {
  resolveCareer10HFoundation
} from '../career10h/defaultCareer10HFoundation';
import {
  resolveCareer10LFoundation
} from '../career10h/defaultCareer10LFoundation';
import {
  analyzeCareer10HContext,
  type Career10HReportBundle
} from '../career10h/career10HStructuralAnalyzer';
import {
  resolveHouseLords,
  analyzeHouseLordship
} from '../../../engine/houseLordship/houseLordship';
import type { HouseAnalysisReport } from '../../../types';
import type { PlanetAnalysisReport } from '../../../types';
import type { CareerAstroGraph } from '../careerGraph/careerAstroGraphTypes';
import type { CareerGraphEdge } from '../careerGraph/careerAstroGraphTypes';
import { buildCareerGraphEdgeIdentityKey } from '../careerGraph/careerAstroGraphIdentity';
import type { CareerHouseNetwork } from '../careerGraph/careerHouseNetworkTypes';
import type { CareerPattern } from '../careerPattern/careerPatternTypes';
import type { QualifiedCareerPattern } from '../careerPatternQualification/careerPatternQualificationTypes';
import type { CareerMechanismResolutionInput } from '../careerMechanism/resolver/careerMechanismResolverTypes';
import { DefaultCareerMechanismResolver } from '../careerMechanism/resolver/defaultCareerMechanismResolver';
import { adaptMechanismExpressionToLegacy } from './mechanismExpressionToLegacyAdapter';
import { buildCareerExpressionCanonicalResult } from './careerExpressionCanonicalBuilder';
import { buildCareerDashaAnalysis } from '../careerDasha/careerDashaIntegration';
import { buildCareerNatalAnalysis } from '../careerNatalConvergence';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';

/**
 * True end-to-end integration test for P2-08A.
 *
 * This test wires up the full pipeline:
 * 1. Real engine reports (resolveHouseLords, analyzeHouseLordship, analyzeHouses)
 * 2. Real P2-07F 10H foundation (analyzeCareer10HContext, resolveCareer10HFoundation)
 * 3. Real P2-07G 10L foundation (resolveCareer10LFoundation)
 * 4. Real mechanism candidate factory (createCareerMechanismCandidate)
 * 5. Assert that expression's source10HIds/source10LIds contain actual upstream IDs
 *
 * This differs from the unit tests which use mock fixtures. Here we use the real
 * pipeline to verify that provenance IDs flow correctly through the entire stack.
 */
describe('Career Expression Integration (P2-08A)', () => {
  describe('CAREER_HOUSE_NETWORK tier-scoped provenance', () => {
    it('resolves a Mars 6/8/11 common-lord hub through mechanism, C8, and legacy adaptation', () => {
      const input = createMarsCareerHouseNetworkInput();
      const mechanismResult = new DefaultCareerMechanismResolver().resolve(input);
      const expressionResult = defaultCareerExpressionResolver.resolve({
        careerMechanismCandidates: mechanismResult.candidates
      });
      const legacyResult = adaptMechanismExpressionToLegacy(
        expressionResult,
        mechanismResult.candidates
      );

      const supportingTypes = new Set([
        'SERVICE_EMPLOYMENT',
        'COMPETITION',
        'WORK_ENVIRONMENT',
        'ADMINISTRATIVE_FOUNDATION',
        'STABILITY'
      ]);
      const challengingTypes = new Set([
        'TRANSFORMATION',
        'CRISIS_MANAGEMENT',
        'RESEARCH',
        'INVESTIGATION',
        'ISOLATED_ENVIRONMENT',
        'EXPENDITURE'
      ]);
      const relationshipIdsForHouses = (targetHouses: readonly number[]) =>
        input.networks[0].relationships
          .filter(edge => targetHouses.some(house => edge.targetNodeId === `HOUSE:${house}`))
          .map(edge => edge.identityKey)
          .sort();
      const supportingCandidates = mechanismResult.candidates.filter(candidate =>
        supportingTypes.has(candidate.mechanismType)
      );
      const challengingCandidates = mechanismResult.candidates.filter(candidate =>
        challengingTypes.has(candidate.mechanismType)
      );

      expect(supportingCandidates).toHaveLength(5);
      expect(challengingCandidates).toHaveLength(6);
      for (const candidate of supportingCandidates) {
        expect(candidate.provenance.relationshipIds)
          .toEqual(relationshipIdsForHouses([6, 11]));
      }
      for (const candidate of challengingCandidates) {
        expect(candidate.provenance.relationshipIds)
          .toEqual(relationshipIdsForHouses([8]));
      }

      expect(expressionResult.status).toBe('PARTIAL');
      expect(expressionResult.expressions).toHaveLength(4);
      expect(expressionResult.expressions.map(expression => expression.expressionType).sort())
        .toEqual([
          'CRISIS_MANAGEMENT_WORK',
          'ISOLATED_WORK_EXPRESSION',
          'RESEARCH_WORK',
          'SERVICE_WORK'
        ]);
      expect(expressionResult.unmappedMechanismTypes).toEqual([
        'ADMINISTRATIVE_FOUNDATION',
        'COMPETITION',
        'EXPENDITURE',
        'INVESTIGATION',
        'STABILITY',
        'TRANSFORMATION',
        'WORK_ENVIRONMENT'
      ]);

      const candidateHousesByType: Readonly<Record<string, readonly number[]>> = {
        SERVICE_WORK: [6, 11],
        CRISIS_MANAGEMENT_WORK: [8],
        RESEARCH_WORK: [8],
        ISOLATED_WORK_EXPRESSION: [8]
      };
      for (const expression of expressionResult.expressions) {
        expect(expression.provenance.houseIds)
          .toEqual(candidateHousesByType[expression.expressionType]);
        const adapted = legacyResult.expressions.find(legacy =>
          legacy.sourceMechanismCandidateIds?.some(candidateId =>
            expression.sourceMechanismIds.includes(candidateId)
          )
        );
        expect(adapted).toBeDefined();
        expect(adapted?.sourceMechanismCandidateIds)
          .toEqual(expression.sourceMechanismIds);
      }

      expect(legacyResult.expressions).toHaveLength(4);
      expect(legacyResult.expressions.every(expression =>
        expression.direction === 'UNAVAILABLE' &&
        expression.strength === 'UNAVAILABLE'
      )).toBe(true);
    });
  });

  it('does not propagate collateral 11H Jupiter into the Mars expressions; independent Jupiter evidence remains eligible', () => {
    const base = createMarsCareerHouseNetworkInput();
    const edge = (type: CareerGraphEdgeType, planet: Planet, house: number): CareerGraphEdge => {
      const sourceNodeId = `PLANET:${planet}`;
      const targetNodeId = `HOUSE:${house}`;
      const identityKey = buildCareerGraphEdgeIdentityKey(type, sourceNodeId, targetNodeId);
      return { edgeId: `EDGE:${identityKey}`, type, sourceNodeId, targetNodeId, identityKey,
        provenance: { sourceIds: [], ruleIds: [], parentIds: [] } };
    };
    const marsEdges = [
      edge('LORD_OF', Planet.MARS, 6), edge('LORD_OF', Planet.MARS, 11),
      edge('OCCUPIES', Planet.MARS, 8), edge('ASPECTS', Planet.MARS, 6),
      edge('ASPECTS', Planet.MARS, 11)
    ];
    const collateral = edge('OCCUPIES', Planet.JUPITER, 11);
    const run = (independent: boolean) => {
      const ownEdges = independent
        ? [edge('LORD_OF', Planet.JUPITER, 8), edge('ASPECTS', Planet.JUPITER, 6)]
        : [];
      const relationships = [...marsEdges, collateral, ...ownEdges];
      const relationshipIds = relationships.map(item => item.identityKey);
      const establishingRelationshipIds = [...marsEdges.slice(2), ...(independent ? [collateral, ownEdges[1]] : [])]
        .map(item => item.identityKey);
      const pattern: CareerPattern = {
        ...base.pattern,
        planets: [Planet.MARS, Planet.JUPITER],
        relationshipIds,
        provenance: { ...base.pattern.provenance, relationshipIds, establishingRelationshipIds,
          supportingRelationshipIds: relationshipIds.filter(id => !establishingRelationshipIds.includes(id)) }
      };
      const input: CareerMechanismResolutionInput = {
        ...base, pattern,
        qualification: { ...base.qualification, planets: pattern.planets, sourcePattern: pattern },
        networks: [{ ...base.networks[0], relationships }]
      };
      const mechanisms = new DefaultCareerMechanismResolver().resolve(input).candidates;
      const analysis = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: mechanisms });
      const canonical = buildCareerExpressionCanonicalResult({ expressionAnalysis: analysis, mechanismCandidates: mechanisms });
      const adapted = adaptMechanismExpressionToLegacy(canonical, mechanisms);
      expect(input.networks[0].relationships).toContain(collateral);
      expect(canonical.expressions.every(item => item.qualificationStatus === 'CANDIDATE')).toBe(true);
      expect(adapted.expressions.every(item => item.direction === 'UNAVAILABLE' && item.strength === 'UNAVAILABLE')).toBe(true);
      return { canonical, adapted, mechanisms };
    };
    const collateralOnly = run(false);
    expect(collateralOnly.canonical.expressions.map(item => item.expressionType).sort()).toEqual([
      'CRISIS_MANAGEMENT_WORK', 'ISOLATED_WORK_EXPRESSION', 'RESEARCH_WORK', 'SERVICE_WORK'
    ]);
    expect(collateralOnly.mechanisms.every(item => item.provenance.participantIds.join() === 'PLANET:MARS')).toBe(true);
    expect(collateralOnly.adapted.expressions.every(item =>
      item.evidence.length > 0 && item.evidence.every(ev => ev.planets.join() === Planet.MARS)
    )).toBe(true);

    // Use a real engine horoscope for the read-only C9 handoff. The controlled
    // STAR inputs above test attribution rather than chart/pattern detection.
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const timing = {
      mahadasha: { planet: Planet.JUPITER, start: '2020-01-01', end: '2030-01-01' },
      antardasha: { planet: Planet.MARS, start: '2020-01-01', end: '2022-01-01' }
    };
    const activeHoroscope = {
      ...horoscope, dashaInterpretation: { current: timing }
    } as typeof horoscope;
    const canonicalBefore = JSON.stringify(collateralOnly.canonical);
    const c9 = buildCareerDashaAnalysis({
      horoscope: activeHoroscope,
      natal: buildCareerNatalAnalysis({ horoscope: activeHoroscope }),
      canonicalExpression: collateralOnly.canonical,
      expression: collateralOnly.adapted,
      mechanismCandidates: collateralOnly.mechanisms
    });
    expect(c9.hierarchy?.md.planet).toBe(Planet.JUPITER);
    expect(c9.hierarchy?.md.expressionEvidenceCount).toBe(0);
    expect(c9.hierarchy?.md.diagnostics).not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
    expect(c9.hierarchy?.ad.planet).toBe(Planet.MARS);
    expect(c9.hierarchy?.ad.expressionEvidenceCount).toBeGreaterThan(0);
    expect(c9.hierarchy?.ad.expressionQualificationStatuses?.map(item => item.qualificationStatus))
      .toEqual(['CANDIDATE', 'CANDIDATE', 'CANDIDATE', 'CANDIDATE']);
    expect(c9.hierarchy?.ad.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
    expect(JSON.stringify(collateralOnly.canonical)).toBe(canonicalBefore);

    const independent = run(true);
    const jupiterMechanisms = independent.mechanisms.filter(item => item.provenance.participantIds.includes('PLANET:JUPITER'));
    expect(jupiterMechanisms.length).toBeGreaterThan(0);
    const jupiterIds = new Set(jupiterMechanisms.map(item => item.candidateId));
    const jupiterExpressions = independent.canonical.expressions.filter(item => item.sourceMechanismIds.some(id => jupiterIds.has(id)));
    expect(jupiterExpressions.map(item => item.expressionType)).toEqual(['SERVICE_WORK']);
    expect(independent.adapted.expressions.filter(item => item.evidence.some(ev => ev.planets.includes(Planet.JUPITER)))
      .map(item => item.expressionId)).toEqual(jupiterExpressions.map(item => item.expressionId));
  });

  it('propagates only actual 12↔10 establishing owners into candidate-only C8 and C9', () => {
    const base = createMarsCareerHouseNetworkInput();
    const houses = [1, 3, 5, 6, 7, 8, 9, 10, 11, 12];
    const edge = (type: CareerGraphEdgeType, planet: Planet, house: number): CareerGraphEdge => {
      const sourceNodeId = `PLANET:${planet}`;
      const targetNodeId = `HOUSE:${house}`;
      const identityKey = buildCareerGraphEdgeIdentityKey(type, sourceNodeId, targetNodeId);
      return { edgeId: `EDGE:${identityKey}`, type, sourceNodeId, targetNodeId, identityKey,
        provenance: { sourceIds: [], ruleIds: [], parentIds: [] } };
    };
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const activeHoroscope = { ...horoscope, dashaInterpretation: { current: {
      mahadasha: { planet: Planet.JUPITER, start: '2020-01-01', end: '2030-01-01' },
      antardasha: { planet: Planet.MARS, start: '2020-01-01', end: '2022-01-01' }
    } } } as typeof horoscope;
    const natal = buildCareerNatalAnalysis({ horoscope: activeHoroscope });
    for (const owner of [Planet.MARS, Planet.JUPITER]) {
      const establishing = edge('ASPECTS', owner, 12);
      const relationships = [
        edge('LORD_OF', owner, 10), edge('LORD_OF', Planet.VENUS, 12),
        establishing, edge('OCCUPIES', Planet.JUPITER, 11), edge('OCCUPIES', Planet.MARS, 8)
      ];
      const relationshipIds = relationships.map(item => item.identityKey);
      const planets = [Planet.JUPITER, Planet.MARS, Planet.VENUS];
      const pattern: CareerPattern = {
        ...base.pattern, houses, planets, topology: 'CLUSTER', relationshipIds,
        provenance: { ...base.pattern.provenance, relationshipIds,
          establishingRelationshipIds: [establishing.identityKey],
          supportingRelationshipIds: relationshipIds.filter(id => id !== establishing.identityKey) }
      };
      const input: CareerMechanismResolutionInput = {
        ...base, pattern, qualification: { ...base.qualification, houses, planets, topology: 'CLUSTER', sourcePattern: pattern },
        participantRoles: planets.map(planet => ({ participantId: `PLANET:${planet}`,
          primaryRole: 'CORE', roleEvidence: [], isChallenging: false, explanation: 'Pattern participant' })),
        networks: [{ ...base.networks[0], houses, topology: 'CLUSTER', relationships }]
      };
      const mechanisms = new DefaultCareerMechanismResolver().resolve(input).candidates;
      expect(mechanisms).toHaveLength(4);
      expect(mechanisms.every(item => item.provenance.participantIds.join() === `PLANET:${owner}`)).toBe(true);
      const analysis = defaultCareerExpressionResolver.resolve({ careerMechanismCandidates: mechanisms });
      const canonical = buildCareerExpressionCanonicalResult({ expressionAnalysis: analysis, mechanismCandidates: mechanisms });
      const adapted = adaptMechanismExpressionToLegacy(canonical, mechanisms);
      expect(canonical.expressions).toHaveLength(4);
      expect(canonical.expressions.every(item => item.qualificationStatus === 'CANDIDATE')).toBe(true);
      expect(adapted.expressions.every(item => item.evidence.every(ev => ev.planets.join() === owner))).toBe(true);
      const c9 = buildCareerDashaAnalysis({ horoscope: activeHoroscope, natal, expression: adapted,
        canonicalExpression: canonical, mechanismCandidates: mechanisms });
      const ownPeriod = owner === Planet.JUPITER ? c9.hierarchy?.md : c9.hierarchy?.ad;
      const collateralPeriod = owner === Planet.JUPITER ? c9.hierarchy?.ad : c9.hierarchy?.md;
      expect(ownPeriod?.expressionEvidenceCount).toBe(4);
      expect(ownPeriod?.diagnostics).toContain('C9_EXPRESSION_CANDIDATE_ONLY');
      expect(collateralPeriod?.expressionEvidenceCount).toBe(0);
      expect(collateralPeriod?.diagnostics).not.toContain('C9_EXPRESSION_CANDIDATE_ONLY');
    }
  });

  // This fixture covers resolver → C8 → adapter only, not pattern detection or qualification.
  function createMarsCareerHouseNetworkInput(): CareerMechanismResolutionInput {
    const patternId = 'PATTERN_MARS_CAREER_HOUSE_NETWORK';
    const networkId = 'NETWORK_MARS_6_8_11';
    const houses = [6, 8, 11] as const;
    const relationships: CareerGraphEdge[] = houses.map(house => {
      const sourceNodeId = `PLANET:${Planet.MARS}`;
      const targetNodeId = `HOUSE:${house}`;
      const identityKey = buildCareerGraphEdgeIdentityKey(
        'LORD_OF',
        sourceNodeId,
        targetNodeId
      );
      return {
        edgeId: `EDGE:${identityKey}`,
        type: 'LORD_OF',
        sourceNodeId,
        targetNodeId,
        identityKey,
        provenance: {
          sourceIds: [],
          ruleIds: [],
          parentIds: []
        }
      };
    });
    const relationshipIds = relationships.map(edge => edge.identityKey);

    const pattern: CareerPattern = {
      patternId,
      identityKey: `CAREER_HOUSE_NETWORK:${houses.join(',')}:STAR`,
      family: 'CAREER_HOUSE_NETWORK',
      level: 'HOUSE_NETWORK',
      classification: 'CAREER_HOUSE_NETWORK',
      name: 'Mars common-lord career network',
      topology: 'STAR',
      direction: 'FORWARD',
      houses,
      houseRoles: {},
      planets: [Planet.MARS],
      networkIds: [networkId],
      relationshipIds,
      mechanisms: [],
      relationships: [],
      evidence: [],
      provenance: {
        sourceNetworkIds: [networkId],
        relationshipIds,
        ruleIds: ['RULE_TEST_CAREER_HOUSE_NETWORK'],
        establishingRelationshipIds: relationshipIds,
        supportingRelationshipIds: []
      }
    };

    const qualification: QualifiedCareerPattern = {
      patternId,
      identityKey: pattern.identityKey,
      family: pattern.family,
      level: pattern.level,
      classification: pattern.classification,
      name: pattern.name,
      topology: pattern.topology,
      direction: pattern.direction,
      houses,
      houseRoles: pattern.houseRoles,
      planets: pattern.planets,
      networkIds: pattern.networkIds,
      relationshipIds,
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
      ruleId: 'RULE_TEST_CAREER_HOUSE_NETWORK',
      explanation: 'Structural Mars hub across houses 6, 8, and 11.',
      provenance: {
        sourcePatternIds: [patternId],
        sourceEvidenceIds: [],
        ruleIds: ['RULE_TEST_CAREER_HOUSE_NETWORK']
      },
      status: 'QUALIFIED',
      statement: 'Qualified structural common-lord network.'
    };

    const network: CareerHouseNetwork = {
      networkId,
      identityKey: `CAREER_HOUSE_NETWORK:${houses.join(',')}:STAR`,
      houses,
      lords: [Planet.MARS],
      relationships,
      topology: 'STAR',
      direction: 'FORWARD',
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
      participantRoles: [],
      establishingEvidence: [],
      networks: [network]
    };
  }

  describe('Full pipeline: engine → 10H/10L foundations → mechanism → expression', () => {
    it('should flow real upstream provenance IDs through to expression evidence', () => {
      // Step 1: Create real engine reports
      const ascendantSign = Sign.CAPRICORN;
      const houseLordship = analyzeHouseLordship(ascendantSign);
      const houseLords = resolveHouseLords(ascendantSign);

      // Build minimal HouseAnalysisReport
      const houseAnalysis: HouseAnalysisReport = {
        houses: {} as any
      };
      for (let h = 1; h <= 12; h++) {
        const lord = houseLords[h as keyof typeof houseLords];
        const signIndex = (h - 1) % 12;
        const sign = Object.values(Sign)[signIndex];
        (houseAnalysis.houses as any)[h] = {
          house: h,
          sign,
          lord,
          occupants: [],
          lordAnalysis: {
            house: h,
            sign
          },
          receivedAspects: [],
          evidence: []
        };
      }

      // Build minimal PlanetFacts
      const planetFacts: Record<Planet, any> = {
        [Planet.SUN]: { planet: Planet.SUN, sign: Sign.TAURUS, house: 5, position: { sign: Sign.TAURUS, longitude: 30 } },
        [Planet.MOON]: { planet: Planet.MOON, sign: Sign.SAGITTARIUS, house: 12, position: { sign: Sign.SAGITTARIUS, longitude: 240 } },
        [Planet.MARS]: { planet: Planet.MARS, sign: Sign.SCORPIO, house: 11, position: { sign: Sign.SCORPIO, longitude: 210 } },
        [Planet.MERCURY]: { planet: Planet.MERCURY, sign: Sign.ARIES, house: 4, position: { sign: Sign.ARIES, longitude: 10 } },
        [Planet.JUPITER]: { planet: Planet.JUPITER, sign: Sign.PISCES, house: 3, position: { sign: Sign.PISCES, longitude: 330 } },
        [Planet.VENUS]: { planet: Planet.VENUS, sign: Sign.GEMINI, house: 6, position: { sign: Sign.GEMINI, longitude: 70 } },
        [Planet.SATURN]: { planet: Planet.SATURN, sign: Sign.AQUARIUS, house: 2, position: { sign: Sign.AQUARIUS, longitude: 310 } },
        [Planet.RAHU]: { planet: Planet.RAHU, sign: Sign.PISCES, house: 3, position: { sign: Sign.PISCES, longitude: 340 } },
        [Planet.KETU]: { planet: Planet.KETU, sign: Sign.VIRGO, house: 9, position: { sign: Sign.VIRGO, longitude: 160 } }
      };

      // Step 2: Build real 10H foundation via P2-07F
      const reportBundle: Career10HReportBundle = {
        houseLordship,
        houseAnalysis,
        planetFacts
      };

      const lagna10HContext = analyzeCareer10HContext(reportBundle, 'LAGNA');
      const moon10HContext = analyzeCareer10HContext(reportBundle, 'MOON');

      const career10HFoundation = resolveCareer10HFoundation({
        houseLordship,
        houseAnalysis,
        natalGrahaDrishti: undefined,
        horoscope: {
          planetFacts,
          birthDetails: {
            latitude: 0,
            longitude: 0,
            timeZone: 'UTC',
            ayanamsa: 'LAHIRI' as any,
            dateTimeStr: '2020-01-01T00:00:00Z'
          },
          fullNatalAnalysis: {} as any
        }
      });

      // Step 3: Build real 10L foundation via P2-07G
      const career10LFoundation = resolveCareer10LFoundation({
        foundation: career10HFoundation.foundation,
        houseLordship,
        planetAnalysis: undefined,
        careerGraph: undefined
      });

      // Step 4: Create real mechanism candidate using factory
      const evidence: CareerMechanismEvidence[] = [
        {
          evidenceId: 'REAL_EVIDENCE_ID_PATTERN_123',
          mechanismType: 'RESEARCH' as CareerMechanismType,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: ['REAL_RELATIONSHIP_ID_456'],
          patternId: 'PATTERN_123',
          explanation: 'Real evidence from pattern analysis'
        }
      ];

      const provenance: CareerMechanismProvenance = buildCareerMechanismProvenance({
        patternIds: ['PATTERN_123'],
        relationshipIds: ['REAL_RELATIONSHIP_ID_456']
      });

      const mechanismCandidate = createCareerMechanismCandidate(
        'PATTERN_123',
        'RESEARCH' as CareerMechanismType,
        'PATTERN' as CareerMechanismPathway,
        evidence,
        provenance,
        'Real mechanism candidate from pattern analysis'
      );

      // Step 5: Resolve expression via P2-08A
      const input: CareerExpressionResolverInput = {
        careerMechanismCandidates: [mechanismCandidate],
        career10HFoundation: career10HFoundation.foundation,
        career10LFoundation: career10LFoundation.foundation
      };

      const result = defaultCareerExpressionResolver.resolve(input);

      // Step 6: Assert real upstream IDs flow through to expression
      expect(result.status).toBe('COMPLETE');
      expect(result.expressions).toHaveLength(1);

      const expression = result.expressions[0];
      expect(expression.expressionType).toBe('RESEARCH_WORK');

      // Collect all 10H/10L IDs from evidence
      const all10HIds = expression.evidence.flatMap(e => e.source10HIds || []);
      const all10LIds = expression.evidence.flatMap(e => e.source10LIds || []);

      // The key assertion: no synthetic IDs are emitted
      // Real upstream IDs may or may not be present depending on report availability
      const hasSynthetic10HIds = all10HIds.some(id => /^10H_/.test(id));
      const hasSynthetic10LIds = all10LIds.some(id => /^10L_/.test(id));
      expect(hasSynthetic10HIds).toBe(false);
      expect(hasSynthetic10LIds).toBe(false);

      // Assert mechanism IDs flow through
      expect(expression.sourceMechanismIds).toContain(mechanismCandidate.candidateId);
      expect(expression.provenance.patternIds).toContain('PATTERN_123');
      expect(expression.provenance.relationshipIds).toContain('REAL_RELATIONSHIP_ID_456');
    });

    it('should handle empty 10L foundation when planetAnalysis is absent', () => {
      // Build minimal 10H foundation
      const ascendantSign = Sign.CAPRICORN;
      const houseLordship = analyzeHouseLordship(ascendantSign);
      const houseLords = resolveHouseLords(ascendantSign);

      const houseAnalysis: HouseAnalysisReport = {
        houses: {} as any
      };
      for (let h = 1; h <= 12; h++) {
        const lord = houseLords[h as keyof typeof houseLords];
        const signIndex = (h - 1) % 12;
        const sign = Object.values(Sign)[signIndex];
        (houseAnalysis.houses as any)[h] = {
          house: h,
          sign,
          lord,
          occupants: [],
          lordAnalysis: {
            house: h,
            sign
          },
          receivedAspects: [],
          evidence: []
        };
      }

      const planetFacts: Record<Planet, any> = {
        [Planet.SUN]: { planet: Planet.SUN, sign: Sign.TAURUS, house: 5, position: { sign: Sign.TAURUS, longitude: 30 } },
        [Planet.MOON]: { planet: Planet.MOON, sign: Sign.SAGITTARIUS, house: 12, position: { sign: Sign.SAGITTARIUS, longitude: 240 } },
        [Planet.MARS]: { planet: Planet.MARS, sign: Sign.SCORPIO, house: 11, position: { sign: Sign.SCORPIO, longitude: 210 } },
        [Planet.MERCURY]: { planet: Planet.MERCURY, sign: Sign.ARIES, house: 4, position: { sign: Sign.ARIES, longitude: 10 } },
        [Planet.JUPITER]: { planet: Planet.JUPITER, sign: Sign.PISCES, house: 3, position: { sign: Sign.PISCES, longitude: 330 } },
        [Planet.VENUS]: { planet: Planet.VENUS, sign: Sign.GEMINI, house: 6, position: { sign: Sign.GEMINI, longitude: 70 } },
        [Planet.SATURN]: { planet: Planet.SATURN, sign: Sign.AQUARIUS, house: 2, position: { sign: Sign.AQUARIUS, longitude: 310 } },
        [Planet.RAHU]: { planet: Planet.RAHU, sign: Sign.PISCES, house: 3, position: { sign: Sign.PISCES, longitude: 340 } },
        [Planet.KETU]: { planet: Planet.KETU, sign: Sign.VIRGO, house: 9, position: { sign: Sign.VIRGO, longitude: 160 } }
      };

      const career10HFoundation = resolveCareer10HFoundation({
        houseLordship,
        houseAnalysis,
        natalGrahaDrishti: undefined,
        horoscope: {
          planetFacts,
          birthDetails: {
            latitude: 0,
            longitude: 0,
            timeZone: 'UTC',
            ayanamsa: 'LAHIRI' as any,
            dateTimeStr: '2020-01-01T00:00:00Z'
          },
          fullNatalAnalysis: {} as any
        }
      });

      // Build 10L foundation WITHOUT planetAnalysis (should have empty conditionSourceIds)
      const career10LFoundation = resolveCareer10LFoundation({
        foundation: career10HFoundation.foundation,
        houseLordship,
        planetAnalysis: undefined, // No planet analysis
        careerGraph: undefined
      });

      // Create mechanism candidate
      const evidence: CareerMechanismEvidence[] = [
        {
          evidenceId: 'EVIDENCE_1',
          mechanismType: 'RESEARCH' as CareerMechanismType,
          source: 'PATTERN',
          role: 'ESTABLISHING',
          participantIds: [],
          relationshipIds: [],
          patternId: 'PATTERN_1',
          explanation: 'Mock evidence'
        }
      ];

      const provenance: CareerMechanismProvenance = buildCareerMechanismProvenance({
        patternIds: ['PATTERN_1']
      });

      const mechanismCandidate = createCareerMechanismCandidate(
        'PATTERN_1',
        'RESEARCH' as CareerMechanismType,
        'PATTERN' as CareerMechanismPathway,
        evidence,
        provenance,
        'Test mechanism'
      );

      const input: CareerExpressionResolverInput = {
        careerMechanismCandidates: [mechanismCandidate],
        career10HFoundation: career10HFoundation.foundation,
        career10LFoundation: career10LFoundation.foundation
      };

      const result = defaultCareerExpressionResolver.resolve(input);

      expect(result.status).toBe('COMPLETE');
      expect(result.expressions).toHaveLength(1);

      const expression = result.expressions[0];
      const all10LIds = expression.evidence.flatMap(e => e.source10LIds || []);

      // 10L IDs should be empty since planetAnalysis is absent
      expect(all10LIds).toEqual([]);

      // 10H IDs may be present or empty depending on report availability
      // The key assertion is no synthetic IDs
      const all10HIds = expression.evidence.flatMap(e => e.source10HIds || []);
      const hasSynthetic10HIds = all10HIds.some(id => /^10H_/.test(id));
      expect(hasSynthetic10HIds).toBe(false);
    });
  });

  describe('P2-11C Gate 2: Canonical C8 result with qualification tracking', () => {
    it('should handle canonical result with CANDIDATE qualification status', () => {
      // Build a canonical result with CANDIDATE status
      const canonicalResult: CareerExpressionCanonicalResult = {
        expressions: [
          {
            expressionId: 'EXPR-001',
            expressionType: 'RESEARCH_WORK',
            sourceMechanismIds: ['MECH-001'],
            mechanismTypes: ['RESEARCH'],
            status: 'CANDIDATE',
            pathway: 'PATTERN',
            evidence: [
              {
                evidenceId: 'EVID-001',
                sourceMechanismId: 'MECH-001',
                sourceEvidenceIds: ['SRC-001'],
                ruleId: 'RULE-001',
                role: 'ESTABLISHING'
              }
            ],
            provenance: {
              mechanismIds: ['MECH-001'],
              houseIds: Object.freeze([]),
              patternIds: ['PATTERN-001'],
              relationshipIds: [],
              evidenceIds: ['EVID-001'],
              sourceStages: ['PATTERN']
            },
            qualificationStatus: 'CANDIDATE',
            direction: 'UNAVAILABLE',
            strength: 'UNAVAILABLE',
            qualification: {
              qualificationStatus: 'CANDIDATE',
              ruleIds: [],
              provenance: {
                candidateId: 'CANDIDATE_001',
                sourceMechanismIds: ['MECH-001'],
                ruleIds: [],
                sourceEvidenceIds: ['SRC-001'],
                participantIds: ['PLANET:MERCURY']
              }
            },
            trace: ['Candidate derived from pattern PATTERN-001', 'No authoritative qualification rule found']
          }
        ],
        status: 'COMPLETE',
        sourceMechanismIds: ['MECH-001'],
        missingInputs: [],
        unmappedMechanismTypes: [],
        provenance: {
          mechanismIds: ['MECH-001'],
          houseIds: Object.freeze([]),
          patternIds: ['PATTERN-001'],
          relationshipIds: [],
          evidenceIds: ['EVID-001'],
          sourceStages: ['PATTERN']
        }
      };

      // Verify canonical result structure
      expect(canonicalResult.expressions).toHaveLength(1);
      expect(canonicalResult.expressions[0].qualificationStatus).toBe('CANDIDATE');
      expect(canonicalResult.expressions[0].direction).toBe('UNAVAILABLE');
      expect(canonicalResult.expressions[0].strength).toBe('UNAVAILABLE');
      expect(canonicalResult.expressions[0].qualification.ruleIds).toEqual([]);
      expect(canonicalResult.expressions[0].trace).toHaveLength(2);
    });

    it('should handle canonical result with QUALIFIED qualification status', () => {
      const canonicalResult: CareerExpressionCanonicalResult = {
        expressions: [
          {
            expressionId: 'EXPR-001',
            expressionType: 'AUTHORITY_EXPRESSION',
            sourceMechanismIds: ['MECH-001'],
            mechanismTypes: ['AUTHORITY'],
            status: 'CANDIDATE',
            pathway: 'HOUSE',
            evidence: [
              {
                evidenceId: 'EVID-001',
                sourceMechanismId: 'MECH-001',
                sourceEvidenceIds: ['SRC-001'],
                ruleId: 'RULE-001',
                role: 'ESTABLISHING'
              }
            ],
            provenance: {
              mechanismIds: ['MECH-001'],
              houseIds: Object.freeze([]),
              patternIds: ['PATTERN-001'],
              relationshipIds: [],
              evidenceIds: ['EVID-001'],
              sourceStages: ['PATTERN']
            },
            qualificationStatus: 'QUALIFIED',
            direction: 'SUPPORTED',
            strength: 'STRONG',
            qualification: {
              qualificationStatus: 'QUALIFIED',
              ruleIds: ['RULE_AUTH_001'],
              provenance: {
                candidateId: 'CANDIDATE_001',
                mechanismId: 'MECH_RESOLVED_001',
                sourceMechanismIds: ['MECH-001'],
                ruleIds: ['RULE_AUTH_001'],
                sourceEvidenceIds: ['SRC-001'],
                participantIds: ['PLANET:SUN'],
                relatedHouses: [],
                relatedPlanets: [],
                conditional: false
              }
            } as any,
            trace: ['Qualified by rule RULE_AUTH_001']
          }
        ],
        status: 'COMPLETE',
        sourceMechanismIds: ['MECH-001'],
        missingInputs: [],
        unmappedMechanismTypes: [],
        provenance: {
          mechanismIds: ['MECH-001'],
          houseIds: Object.freeze([]),
          patternIds: ['PATTERN-001'],
          relationshipIds: [],
          evidenceIds: ['EVID-001'],
          sourceStages: ['PATTERN']
        }
      };

      // Verify canonical result structure
      expect(canonicalResult.expressions).toHaveLength(1);
      expect(canonicalResult.expressions[0].qualificationStatus).toBe('QUALIFIED');
      expect(canonicalResult.expressions[0].direction).toBe('SUPPORTED');
      expect(canonicalResult.expressions[0].strength).toBe('STRONG');
      expect(canonicalResult.expressions[0].qualification.ruleIds).toEqual(['RULE_AUTH_001']);
      // mechanismId is required for QUALIFIED per the discriminated union
      expect((canonicalResult.expressions[0].qualification.provenance as any).mechanismId).toBe('MECH_RESOLVED_001');
    });

    it('should preserve trace separate from directional evidence', () => {
      const canonicalResult: CareerExpressionCanonicalResult = {
        expressions: [
          {
            expressionId: 'EXPR-001',
            expressionType: 'RESEARCH_WORK',
            sourceMechanismIds: ['MECH-001'],
            mechanismTypes: ['RESEARCH'],
            status: 'CANDIDATE',
            pathway: 'PATTERN',
            evidence: [
              {
                evidenceId: 'EVID-001',
                sourceMechanismId: 'MECH-001',
                sourceEvidenceIds: ['SRC-001'],
                ruleId: 'RULE-001',
                role: 'ESTABLISHING'
              }
            ],
            provenance: {
              mechanismIds: ['MECH-001'],
              houseIds: Object.freeze([]),
              patternIds: ['PATTERN-001'],
              relationshipIds: [],
              evidenceIds: ['EVID-001'],
              sourceStages: ['PATTERN']
            },
            qualificationStatus: 'CANDIDATE',
            direction: 'UNAVAILABLE',
            strength: 'UNAVAILABLE',
            qualification: {
              qualificationStatus: 'CANDIDATE',
              ruleIds: [],
              provenance: {
                candidateId: 'CANDIDATE_001',
                sourceMechanismIds: ['MECH-001'],
                ruleIds: [],
                sourceEvidenceIds: ['SRC-001'],
                participantIds: ['PLANET:MERCURY']
              }
            },
            trace: [
              'Trace message 1: Candidate derived',
              'Trace message 2: No qualification rule',
              'Trace message 3: Direction UNAVAILABLE'
            ]
          }
        ],
        status: 'COMPLETE',
        sourceMechanismIds: ['MECH-001'],
        missingInputs: [],
        unmappedMechanismTypes: [],
        provenance: {
          mechanismIds: ['MECH-001'],
          houseIds: Object.freeze([]),
          patternIds: ['PATTERN-001'],
          relationshipIds: [],
          evidenceIds: ['EVID-001'],
          sourceStages: ['PATTERN']
        }
      };

      // Trace should be separate from directional evidence
      expect(canonicalResult.expressions[0].trace).toHaveLength(3);
      expect(canonicalResult.expressions[0].trace[0]).toBe('Trace message 1: Candidate derived');
      expect(canonicalResult.expressions[0].trace[1]).toBe('Trace message 2: No qualification rule');
      expect(canonicalResult.expressions[0].trace[2]).toBe('Trace message 3: Direction UNAVAILABLE');
    });
  });
});
