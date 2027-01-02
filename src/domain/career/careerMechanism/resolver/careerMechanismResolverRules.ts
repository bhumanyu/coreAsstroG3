import type { CareerMechanismType } from '../careerMechanismTypes';
import type {
  CareerMechanismResolutionInput,
  CareerMechanismResolutionRule,
  CareerMechanismCandidateContribution
} from './careerMechanismResolverTypes';
import type { ParticipantId } from '../careerMechanismTypes';
import { classifyCareerHouse } from '../../careerTypes';
import {
  getEstablishedHouseSet,
  getHubEstablishingEdges,
  satisfiesStarNetworkMinimum
} from '../../careerPattern/careerMechanismEvidencePredicates';
import { createParticipantId, parseParticipantId } from '../../careerParticipantRoles/participantRoleUtils';
import {
  getDirectHouseRelationshipIdsWithSeparation
} from '../../careerPattern/careerPatternPredicates';

/**
 * P2-07D Career Mechanism Resolver Rules
 *
 * This module defines the resolution rules that map pattern structural facts to
 * mechanism types. Per spec §25, rules use approved structural mappings:
 * dusthana transformations and CAREER_HOUSE_NETWORK.
 *
 * Other family rules remain deferred until their P2-06 evidence contracts
 * and mechanism mappings are approved.
 *
 * BOUNDARY ENFORCEMENT: This module must NOT import from:
 * - careerDasha
 * - careerD10
 * - careerExpression
 * - careerFinalSynthesis
 * - domain/timing
 * - any AI/profession module
 */

/**
 * Mechanism types for 8↔10 structural relationship.
 * Source: MECHANISMS_8_TO_10 in dusthanaTransformationDetector.ts.
 */
const MECHANISMS_8_TO_10: readonly CareerMechanismType[] = Object.freeze([
  'RESEARCH',
  'INVESTIGATION',
  'TRANSFORMATION',
  'INSURANCE',
  'TAXATION',
  'BANKING_FINANCE',
  'COMPLIANCE',
  'CRISIS_MANAGEMENT'
]);

/**
 * Mechanism types for 12↔10 structural relationship.
 * Source: MECHANISMS_12_TO_10 in dusthanaTransformationDetector.ts.
 */
const MECHANISMS_12_TO_10: readonly CareerMechanismType[] = Object.freeze([
  'FOREIGN_WORK',
  'REMOTE_WORK',
  'INSTITUTIONAL_WORK',
  'ISOLATED_ENVIRONMENT'
]);

/**
 * Mechanism types for composite 8-12-10 structural relationship.
 * Union of both 8↔10 and 12↔10 sets, deduplicated.
 */
const MECHANISMS_COMPOSITE_8_12_10: readonly CareerMechanismType[] = Object.freeze([
  ...new Set([...MECHANISMS_8_TO_10, ...MECHANISMS_12_TO_10])
]);

const CAREER_HOUSE_NETWORK_SUPPORTING_TYPES = [
  'SERVICE_EMPLOYMENT',
  'COMPETITION',
  'WORK_ENVIRONMENT',
  'ADMINISTRATIVE_FOUNDATION',
  'STABILITY'
] as const satisfies readonly CareerMechanismType[];

const CAREER_HOUSE_NETWORK_CHALLENGING_TYPES = [
  'TRANSFORMATION',
  'CRISIS_MANAGEMENT',
  'RESEARCH',
  'INVESTIGATION',
  'ISOLATED_ENVIRONMENT',
  'EXPENDITURE'
] as const satisfies readonly CareerMechanismType[];

function getCareerHouseNetworkContributions(
  input: CareerMechanismResolutionInput
): readonly CareerMechanismCandidateContribution[] {
  const { pattern } = input;
  if (
    pattern.family !== 'CAREER_HOUSE_NETWORK' ||
    pattern.classification !== 'CAREER_HOUSE_NETWORK' ||
    pattern.topology !== 'STAR'
  ) {
    return [];
  }

  const networkIds = new Set(pattern.networkIds);
  const networks = input.networks.filter(network =>
    networkIds.has(network.networkId) && network.topology === 'STAR'
  );
  const contributions = new Map<string, {
    mechanismType: CareerMechanismType;
    participantId: ParticipantId;
    houseIds: Set<number>;
    relationshipIds: Set<string>;
  }>();

  for (const graph of networks) {
    const participants = [...new Set(pattern.planets)].sort();
    for (const participant of participants) {
      if (!satisfiesStarNetworkMinimum(pattern, participant, graph)) continue;

      const establishedHouses = getEstablishedHouseSet(pattern, participant, graph);
      if (establishedHouses.length < 2) continue;

      const supportingHouses = establishedHouses.filter(
        house => classifyCareerHouse(house) === 'SUPPORTING'
      );
      if (supportingHouses.length === 0) continue;

      const challengingHouses = establishedHouses.filter(
        house => classifyCareerHouse(house) === 'CHALLENGING'
      );
      const establishingEdges = getHubEstablishingEdges(pattern, participant, graph);
      const participantId = createParticipantId(participant);

      const addTier = (
        mechanismTypes: readonly CareerMechanismType[],
        houseIds: readonly number[],
        relationshipIds: ReadonlySet<string>
      ): void => {
        if (houseIds.length === 0) return;

        for (const mechanismType of mechanismTypes) {
          const key = `${mechanismType}\u0000${participantId}`;
          const existing = contributions.get(key);
          if (existing) {
            houseIds.forEach(houseId => existing.houseIds.add(houseId));
            relationshipIds.forEach(id => existing.relationshipIds.add(id));
          } else {
            contributions.set(key, {
              mechanismType,
              participantId,
              houseIds: new Set(houseIds),
              relationshipIds: new Set(relationshipIds)
            });
          }
        }
      };

      const supportingHouseIds = new Set(supportingHouses);
      const supportingRelationshipIds = new Set(
        establishingEdges
          .filter(edge => supportingHouseIds.has(edge.houseId))
          .map(edge => edge.relationshipId)
      );
      const challengingHouseIds = new Set(challengingHouses);
      const challengingRelationshipIds = new Set(
        establishingEdges
          .filter(edge => challengingHouseIds.has(edge.houseId))
          .map(edge => edge.relationshipId)
      );

      addTier(
        CAREER_HOUSE_NETWORK_SUPPORTING_TYPES,
        supportingHouses,
        supportingRelationshipIds
      );
      addTier(
        CAREER_HOUSE_NETWORK_CHALLENGING_TYPES,
        challengingHouses,
        challengingRelationshipIds
      );
    }
  }

  return [...contributions.values()]
    .map(contribution => ({
      mechanismType: contribution.mechanismType,
      participantId: contribution.participantId,
      houseIds: [...contribution.houseIds].sort((a, b) => a - b),
      relationshipIds: [...contribution.relationshipIds].sort()
    }))
    .sort((a, b) =>
      a.mechanismType.localeCompare(b.mechanismType) ||
      a.participantId.localeCompare(b.participantId)
    );
}

/**
 * Resolve pair-specific mechanism ownership from the pattern's establishing
 * relationships using canonical edge resolution.
 *
 * This function uses the frozen P2-06A predicates (getDirectHouseRelationshipIdsWithSeparation)
 * to verify the *specific* house-pair relationship exists in the source networks,
 * and that the establishing edges intersect with the pattern's establishing edges.
 *
 * DUSTHANA SEMANTICS (from dusthanaRelationshipValidation.ts):
 * - 8↔10: uses hasDirectedHouseRelationship or hasCommonLordRelationship as appropriate
 * - 12↔10: uses hasDirectedHouseRelationship or hasCommonLordRelationship as appropriate
 * - Composite 8-12-10: checks both 8↔10 and 12↔10 relationships
 *
 * INTERSECTION INVARIANT: The relationship that satisfies the predicate must be among
 * the pattern's establishing edges. This is enforced by computing:
 * pairEstablishingIds ∩ pattern.provenance.establishingRelationshipIds
 * and requiring the intersection to be non-empty.
 *
 * CRITICAL: Only establishing IDs are intersected. LORD_OF context edges (supportingIds)
 * are never included in the intersection. A LORD_OF edge alone cannot satisfy the invariant.
 * This ensures that patterns with only supporting LORD_OF context (e.g., pattern with
 * establishingRelationshipIds = ['LORD_OF:SUN:8'] but no real establishing edge) do not
 * produce mechanism candidates.
 *
 * NOTE: This is a canonical resolution using P2-06A predicates. The prior
 * hasDirectedHouseRelationshipId precedent in careerPatternQualification/policyUtils.ts
 * was a temporary ID-string bridge that should be replaced with this approach.
 *
 * @param input - The resolution input containing networks
 * @param houseA - First house number
 * @param houseB - Second house number
 * @returns Pair-owned contribution scope, or undefined without resolved establishing owners.
 */
function getDusthanaPairScope(
  input: CareerMechanismResolutionInput,
  houseA: number,
  houseB: number
): Omit<CareerMechanismCandidateContribution, 'mechanismType'> | undefined {
  const { networks, pattern } = input;
  if (!pattern.houses.includes(houseA) || !pattern.houses.includes(houseB)) return undefined;

  const patternEstablishingIds = new Set(pattern.provenance.establishingRelationshipIds);
  const participantIds = new Set<ParticipantId>();
  const relationshipIds = new Set<string>();

  for (const network of networks) {
    if (!pattern.networkIds.includes(network.networkId) ||
        !network.houses.includes(houseA) || !network.houses.includes(houseB)) continue;

    const pair = getDirectHouseRelationshipIdsWithSeparation(network, houseA, houseB);
    for (const relationshipId of pair.establishingIds) {
      if (!patternEstablishingIds.has(relationshipId)) continue;
      const matches = network.relationships.filter(edge => edge.identityKey === relationshipId);
      if (matches.length !== 1) continue;
      const edge = matches[0];
      const source = parseParticipantId(edge.sourceNodeId);
      if (!source) continue;

      // Owner-approved dusthana ownership: directed planet→house edges belong
      // only to the source lord; a target-house lord is supporting context,
      // not an establishing endpoint. Lord↔lord edges retain both endpoints.
      // Common-lord promotion is already governed by the frozen pair predicate.
      // Never infer a participant from graph membership or a relationship ID.
      const owners: ParticipantId[] = [source];
      if (edge.type === 'LORD_OF') {
        if (!pair.hasCommonLord || !edge.targetNodeId.startsWith('HOUSE:')) continue;
      } else if (edge.type === 'OCCUPIES' ||
                 (edge.type === 'ASPECTS' && edge.targetNodeId.startsWith('HOUSE:'))) {
        if (edge.targetNodeId !== `HOUSE:${houseA}` && edge.targetNodeId !== `HOUSE:${houseB}`) continue;
      } else if (edge.type === 'CONJUNCT' || edge.type === 'ASPECTS' || edge.type === 'EXCHANGES') {
        const target = parseParticipantId(edge.targetNodeId);
        if (!target) continue;
        owners.push(target);
      } else {
        continue;
      }
      relationshipIds.add(relationshipId);
      owners.forEach(owner => participantIds.add(owner));
    }
  }

  if (relationshipIds.size === 0 || participantIds.size === 0) return undefined;
  return {
    // No singular participantId: preserve one candidate per mechanism type/pattern.
    participantIds: [...participantIds].sort(),
    houseIds: [houseA, houseB].sort((a, b) => a - b),
    relationshipIds: [...relationshipIds].sort()
  };
}

function getDusthanaPairContributions(
  input: CareerMechanismResolutionInput,
  houseA: number,
  houseB: number,
  mechanismTypes: readonly CareerMechanismType[]
): readonly CareerMechanismCandidateContribution[] {
  const scope = getDusthanaPairScope(input, houseA, houseB);
  return scope ? mechanismTypes.map(mechanismType => ({ mechanismType, ...scope })) : [];
}

function hasCanonicalHousePairRelationship(
  input: CareerMechanismResolutionInput,
  houseA: number,
  houseB: number
): boolean {
  return getDusthanaPairScope(input, houseA, houseB) !== undefined;
}

/**
 * Rule for 8↔10 dusthana transformation patterns.
 * Emits RESEARCH, INVESTIGATION, TRANSFORMATION, INSURANCE, TAXATION,
 * BANKING_FINANCE, COMPLIANCE, CRISIS_MANAGEMENT.
 *
 * Uses canonical edge resolution via hasCanonicalHousePairRelationship to verify
 * the specific 8↔10 relationship exists in establishing relationships.
 */
const RULE_MECHANISM_PATTERN_DUSTHANA_8_10: CareerMechanismResolutionRule = Object.freeze({
  ruleId: 'RULE_MECHANISM_PATTERN_DUSTHANA_8_10',
  pathway: 'PATTERN',

  applies(input: CareerMechanismResolutionInput): boolean {
    // Check for 8↔10 relationship using canonical edge resolution
    return hasCanonicalHousePairRelationship(input, 8, 10);
  },

  resolve(input: CareerMechanismResolutionInput): readonly CareerMechanismType[] {
    return MECHANISMS_8_TO_10;
  },
  resolveCandidates(input: CareerMechanismResolutionInput) {
    return getDusthanaPairContributions(input, 8, 10, MECHANISMS_8_TO_10);
  }
});

/**
 * Rule for 12↔10 dusthana transformation patterns.
 * Emits FOREIGN_WORK, REMOTE_WORK, INSTITUTIONAL_WORK, ISOLATED_ENVIRONMENT.
 *
 * Uses canonical edge resolution via hasCanonicalHousePairRelationship to verify
 * the specific 12↔10 relationship exists in establishing relationships.
 */
const RULE_MECHANISM_PATTERN_DUSTHANA_12_10: CareerMechanismResolutionRule = Object.freeze({
  ruleId: 'RULE_MECHANISM_PATTERN_DUSTHANA_12_10',
  pathway: 'PATTERN',

  applies(input: CareerMechanismResolutionInput): boolean {
    // Check for 12↔10 relationship using canonical edge resolution
    return hasCanonicalHousePairRelationship(input, 12, 10);
  },

  resolve(input: CareerMechanismResolutionInput): readonly CareerMechanismType[] {
    return MECHANISMS_12_TO_10;
  },
  resolveCandidates(input: CareerMechanismResolutionInput) {
    return getDusthanaPairContributions(input, 12, 10, MECHANISMS_12_TO_10);
  }
});

/**
 * Rule for composite 8-12-10 dusthana transformation patterns.
 * Emits union of both 8↔10 and 12↔10 mechanism sets (no MIXED, no duplicates).
 *
 * Uses canonical edge resolution via hasCanonicalHousePairRelationship to verify
 * both 8↔10 and 12↔10 relationships exist in establishing relationships.
 *
 * COMPOSITE-SUBSUMPTION PRECEDENCE:
 * In the resolver, if this composite rule applies for a pattern, the pair rules
 * (RULE_MECHANISM_PATTERN_DUSTHANA_8_10 and RULE_MECHANISM_PATTERN_DUSTHANA_12_10)
 * should NOT also apply for the same pattern. This is enforced in the resolver's
 * resolve() method by checking composite precedence before applying pair rules.
 *
 * Alternatively, pair rules can be emitted only when the composite does not apply.
 * The chosen approach (composite-first or pair-exclusion) is documented in the
 * resolver implementation.
 */
const RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10: CareerMechanismResolutionRule = Object.freeze({
  ruleId: 'RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10',
  pathway: 'PATTERN',

  applies(input: CareerMechanismResolutionInput): boolean {
    // Check for composite 8-12-10 relationship using canonical edge resolution
    // Both 8↔10 and 12↔10 must be present
    const has8to10 = hasCanonicalHousePairRelationship(input, 8, 10);
    const has12to10 = hasCanonicalHousePairRelationship(input, 12, 10);
    return has8to10 && has12to10;
  },

  resolve(input: CareerMechanismResolutionInput): readonly CareerMechanismType[] {
    return MECHANISMS_COMPOSITE_8_12_10;
  },
  resolveCandidates(input: CareerMechanismResolutionInput) {
    return [
      ...getDusthanaPairContributions(input, 8, 10, MECHANISMS_8_TO_10),
      ...getDusthanaPairContributions(input, 12, 10, MECHANISMS_12_TO_10)
    ];
  }
});

/**
 * Resolves approved CAREER_HOUSE_NETWORK pathways with per-tier, per-hub provenance.
 */
const RULE_MECHANISM_PATTERN_CAREER_HOUSE_NETWORK: CareerMechanismResolutionRule = Object.freeze({
  ruleId: 'RULE_MECHANISM_PATTERN_CAREER_HOUSE_NETWORK',
  pathway: 'PATTERN',

  applies(input: CareerMechanismResolutionInput): boolean {
    return getCareerHouseNetworkContributions(input).length > 0;
  },

  resolve(input: CareerMechanismResolutionInput): readonly CareerMechanismType[] {
    return [...new Set(getCareerHouseNetworkContributions(input)
      .map(contribution => contribution.mechanismType))];
  },

  resolveCandidates(
    input: CareerMechanismResolutionInput
  ): readonly CareerMechanismCandidateContribution[] {
    return getCareerHouseNetworkContributions(input);
  }
});

/**
 * Owner-gated implementation template for future non-dusthana family rules.
 *
 * Do not instantiate or register a family rule until that family's owner-decision
 * row is complete and its P2-06 evidence contract is frozen. Each future rule must:
 *
 * - Conform to CareerMechanismResolutionRule and declare an explicit ruleId/pathway.
 * - Guard applies() on real establishing edges using hasCanonicalHousePairRelationship
 *   or the appropriate canonical P2-06A predicate for exchange/yoga structures, and
 *   intersect those edges with pattern.provenance.establishingRelationshipIds.
 * - Return only existing CareerMechanismType members from resolve().
 * - Reuse PatternLevelEstablishingEvidence and the resolver's existing
 *   ESTABLISHING_EVIDENCE_SOURCES firewall; do not add an evidence model.
 * - Define deterministic precedence/deduplication consistent with the composite
 *   dusthana subsumption handled by DefaultCareerMechanismResolver.
 *
 * Before activation, the family's tests must cover valid evidence, absent
 * relationships, supporting-only (LORD_OF-only) evidence, conflicting structures,
 * and input-order stability. No applying-but-empty placeholder is valid.
 */
/**
 * Frozen registry of mechanism resolution rules.
 * Per spec §25: only proven mappings initially.
 * Dusthana transformation rules and the approved CAREER_HOUSE_NETWORK rule are registered.
 * Other pattern families remain deferred pending domain owner confirmation.
 */
export const CAREER_MECHANISM_RESOLUTION_RULES: Readonly<
  ReadonlyArray<CareerMechanismResolutionRule>
> = Object.freeze([
  RULE_MECHANISM_PATTERN_DUSTHANA_8_10,
  RULE_MECHANISM_PATTERN_DUSTHANA_12_10,
  RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10,
  RULE_MECHANISM_PATTERN_CAREER_HOUSE_NETWORK
]);
