import type { Horoscope, Planet, PlanetAnalysis, HouseAnalysis, HouseAnalysisReport } from '../../types';
import type { CareerHouseRelationshipContext, CareerHouseRelationship } from './careerHouseRelationship';
import { detectCareerHouseRelationships } from './careerHouseRelationship';
import { interpretCareerHouseRelationships } from './careerHouseRelationshipSemantics';
import { resolveCareerStructuralReasoning, type CareerStructuralReasoning, type CareerStructuralEvidence, careerStructuralCorrelationKey } from './careerStructuralReasoning';
export type { CareerStructuralReasoning } from './careerStructuralReasoning';
import { CAREER_HOUSE_PORTFOLIO } from './careerTypes';
import { createDomainEvidence, type DomainEvidence } from '../interpretation/DomainEvidence';
import { classifyReasoningEvidence } from '../reasoning/reasoningHierarchy';
import { canonicalToWeighted, deduplicateReasoningEvidence } from '../reasoning/deduplicateEvidence';
import type { EvidenceProvenance, EvidenceStrength } from '../careerWealth/provenance/evidenceProvenance';

export interface CareerStructuralReasoningInput {
  readonly horoscope: Horoscope;
}

export function createCareerHouseRelationshipContextFromHoroscope(
  horoscope: Horoscope
): CareerHouseRelationshipContext {
  return {
    getHouseLord: (house: number): Planet | undefined => {
      const houseAnalysis = horoscope.houseAnalysis?.houses;
      if (!houseAnalysis) return undefined;

      const houseData = Array.isArray(houseAnalysis)
        ? houseAnalysis.find((h: HouseAnalysis) => h.house === house)
        : (houseAnalysis as Record<number, HouseAnalysis>)[house];

      return houseData?.lord;
    },

    getHouseOccupants: (targetHouse: number): readonly Planet[] => {
      const occupants: Planet[] = [];

      // Check planetFacts for house placement (canonical engine source)
      if (horoscope.planetFacts) {
        for (const [planet, facts] of Object.entries(horoscope.planetFacts)) {
          const house = facts.house ?? facts.position?.house;
          if (house === targetHouse) {
            occupants.push(planet as Planet);
          }
        }
      }

      // Legacy fallback: check planetAnalysis if available
      // This is retained for backward compatibility with older horoscope data formats
      // that may not have complete planetFacts. Modern engine output (canonical chart)
      // fully populates planetFacts with house data for all 9 planets, making this
      // fallback unnecessary for current production data.
      if (horoscope.planetAnalysis?.planets) {
        const planetAnalysisPlanets = horoscope.planetAnalysis.planets as Record<Planet, PlanetAnalysis>;
        for (const [planet, analysis] of Object.entries(planetAnalysisPlanets)) {
          if (analysis.house === targetHouse && !occupants.includes(planet as Planet)) {
            occupants.push(planet as Planet);
          }
        }
      }

      return Object.freeze(occupants);
    },

    getPlanetHouse: (planet: Planet): number | undefined => {
      // Check planetFacts first (canonical engine source)
      if (horoscope.planetFacts?.[planet]) {
        return horoscope.planetFacts[planet].house ?? horoscope.planetFacts[planet].position?.house;
      }
      // Legacy fallback: check planetAnalysis if available
      // Retained for backward compatibility with older horoscope data formats.
      // Modern engine output fully populates planetFacts, making this fallback
      // unnecessary for current production data.
      if (horoscope.planetAnalysis?.planets?.[planet]) {
        return horoscope.planetAnalysis.planets[planet].house;
      }
      return undefined;
    },

    lordAspectsLord: (source: Planet, target: Planet): boolean => {
      const aspects = horoscope.natalGrahaDrishti?.aspects ?? [];
      return aspects.some(
        (aspect) =>
          aspect.sourcePlanet === source && aspect.targetPlanet === target
      );
    },

    lordAspectsHouse: (source: Planet, targetHouse: number): boolean => {
      const aspects = horoscope.natalGrahaDrishti?.aspects ?? [];
      return aspects.some(
        (aspect) =>
          aspect.sourcePlanet === source && aspect.targetHouse === targetHouse
      );
    }
  };
}

function deriveRuleIdFromStructuralEvidence(
  evidence: CareerStructuralEvidence
): string {
  // Derive deterministic ruleId from the relationship and semantic identity
  const identity = careerStructuralCorrelationKey(evidence);
  if (identity.startsWith('CAREER_STRUCTURAL:')) {
    return `CAREER_STRUCTURAL_${identity.slice('CAREER_STRUCTURAL:'.length).replace(/:/g, '_')}`;
  }
  return `CAREER_STRUCTURAL_${identity}`;
}

function mapStructuralDirectionToPolarity(
  direction: CareerStructuralEvidence['direction']
): DomainEvidence['polarity'] {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORTING';
    case 'CHALLENGE':
      return 'CHALLENGING';
    case 'NEUTRAL':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    case 'MIXED':
      // MIXED is handled by splitting into two occurrences of the same semantic fact
      // This function should not be called for MIXED direction
      throw new Error('MIXED direction should be split into two occurrences of the same semantic fact');
    default:
      return 'NEUTRAL';
  }
}

function mapStructuralDirectionToProvenanceEffect(
  direction: CareerStructuralEvidence['direction']
): EvidenceProvenance['effect'] {
  switch (direction) {
    case 'SUPPORT':
      return 'SUPPORT';
    case 'CHALLENGE':
      return 'CHALLENGE';
    case 'MIXED':
      return 'MIXED';
    case 'NEUTRAL':
    case 'UNAVAILABLE':
      return 'NEUTRAL';
    default:
      return 'NEUTRAL';
  }
}

function mapStructuralRoleToEvidenceStrength(
  role: CareerStructuralEvidence['role']
): EvidenceStrength {
  switch (role) {
    case 'PRIMARY':
      return 'PRIMARY';
    case 'SUPPORTING':
      return 'SECONDARY';
    case 'CHALLENGING':
      return 'SECONDARY';
    case 'MIXED':
    case 'MODIFIER':
      return 'TERTIARY';
    default:
      return 'TERTIARY';
  }
}

function mapStructuralWeightToStrength(
  weight: number
): DomainEvidence['strength'] {
  if (weight >= 3) return 'STRONG';
  if (weight >= 2) return 'MODERATE';
  return 'WEAK';
}

function mapStructuralRoleToEvidenceRole(
  role: CareerStructuralEvidence['role']
): DomainEvidence['role'] {
  switch (role) {
    case 'PRIMARY':
      return 'PRIMARY';
    case 'SUPPORTING':
      return 'SECONDARY';
    case 'CHALLENGING':
      return 'SECONDARY';
    case 'MIXED':
    case 'MODIFIER':
      return 'MODIFIER';
    default:
      return 'MODIFIER';
  }
}

/**
 * Builds the canonical C4 structural reasoning chain for Career.
 * 
 * This function runs the full chain:
 * chart → careerHouseRelationship derivation → interpretCareerHouseRelationships → resolveCareerStructuralReasoning
 * 
 * @param input - The input containing the horoscope
 * @returns The CareerStructuralReasoning result
 */
export function buildCareerStructuralReasoning(
  input: CareerStructuralReasoningInput
): CareerStructuralReasoning {
  const { horoscope } = input;
  const context = createCareerHouseRelationshipContextFromHoroscope(horoscope);

  const portfolio = CAREER_HOUSE_PORTFOLIO;
  const allCareerHouses = [
    ...portfolio.primary,
    ...portfolio.supporting,
    ...portfolio.challenging,
    ...(portfolio.secondary ?? [])
  ];

  // Detect all house relationships among career houses
  const relationships: readonly CareerHouseRelationship[] = Object.freeze(
    allCareerHouses.flatMap((houseA, i) =>
      allCareerHouses.slice(i + 1).flatMap((houseB) =>
        detectCareerHouseRelationships(context, houseA, houseB)
      )
    )
  );

  // Interpret relationships into semantics
  const semantics = interpretCareerHouseRelationships(relationships);

  // Resolve structural reasoning from semantics
  return resolveCareerStructuralReasoning(semantics);
}

/**
 * Converts CareerStructuralEvidence to canonical DomainEvidence.
 * 
 * This mapper preserves the structural evidence identity by:
 * - Using deterministic ruleId derived from relationship/semantic keys
 * - Marking source as structural/NATAL
 * - Setting domain='CAREER', phase='NATAL_PROMISE'
 * - Preserving polarity from C4 direction
 * - Mapping weight and role appropriately
 * - Adding provenance marking as C4-derived
 * 
 * For MIXED direction evidence, this function splits it into TWO separate DomainEvidence items:
 * - One with polarity='SUPPORTING' 
 * - One with polarity='CHALLENGING'
 * 
 * Both split items share the SAME canonical ruleId and semantic identity (same house), so
 * downstream deduplication merges them into ONE canonical record with direction='MIXED',
 * occurrenceCount=2, and sourceIds containing both occurrence IDs. The weight is NOT doubled
 * (max of single occurrences). This reuses the existing mergeEvidenceDirection and
 * deduplicateReasoningEvidence engine as intended.
 * 
 * Note: CareerStructuralReasoning.direction === 'MIXED' is an AGGREGATE conclusion across
 * all career house relationships. It does NOT make every underlying mixed relationship a
 * primary-promise factor. The per-relationship role mapping (MIXED/MODIFIER → MODIFIER) is
 * intentional to distinguish aggregate conclusions from per-relationship factors.
 * 
 * @param structural - The CareerStructuralReasoning result
 * @returns Array of DomainEvidence items
 */
export function toDomainEvidence(
  structural: CareerStructuralReasoning
): readonly DomainEvidence[] {
  const result: DomainEvidence[] = [];

  const counts = new Map<string, number>();
  for (const item of structural.evidence) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  const blocked = new Set(structural.evidence.filter(item => item.conflictingSemantics || counts.get(item.id) !== 1).map(careerStructuralCorrelationKey));
  for (const evidence of structural.evidence) {
    // Conflicting states remain diagnostic and cannot vote through a sibling facet.
    if (blocked.has(careerStructuralCorrelationKey(evidence))) continue;
    const direction = evidence.semantic.conditional && evidence.semantic.qualificationStatus !== 'QUALIFIED'
      ? 'NEUTRAL' : evidence.direction;
    // Handle MIXED direction by splitting into two occurrences of the same semantic fact
    if (direction === 'MIXED') {
      const strength = mapStructuralWeightToStrength(evidence.weight);
      const role = mapStructuralRoleToEvidenceRole(evidence.role);
      const provenanceStrength = mapStructuralRoleToEvidenceStrength(evidence.role);
      const notes = `C4 structural direction: MIXED. Split into SUPPORTING and CHALLENGING occurrences of the same semantic fact; canonical dedup merges these into one MIXED record with occurrenceCount=2.`;

      // Use the canonical semantic ruleId (same as non-MIXED branch would produce)
      const canonicalRuleId = deriveRuleIdFromStructuralEvidence(evidence);

      // Both occurrences share the same house to ensure identityKey collapse
      const house = evidence.relationship.houseA;

      // Create SUPPORTING occurrence with distinct id but shared ruleId/identity
      const supportingId = `${evidence.id}:SUPPORTING`;
      const supportingEvidence = createDomainEvidence({
        id: supportingId,
        sourceRecordId: evidence.id,
        sourceType: 'HOUSE',
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: evidence.statement,
        polarity: 'SUPPORTING',
        strength,
        priority: evidence.weight,
        ruleId: canonicalRuleId, // Same canonical ruleId for both occurrences
        relatedEvidenceIds: [],
        notes,
        provenance: {
          evidenceId: supportingId,
          ruleId: canonicalRuleId, // Same canonical ruleId for both occurrences
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: 'MIXED', // Preserve original MIXED effect
          derivedFromIds: ['C4_STRUCTURAL_REASONING'],
          strength: provenanceStrength
        },
        ...(house !== undefined ? { house } : {}), // Same house for both occurrences
        identityKey: canonicalRuleId // Add identityKey for deduplication
      });

      // Create CHALLENGING occurrence with distinct id but shared ruleId/identity
      const challengingId = `${evidence.id}:CHALLENGING`;
      const challengingEvidence = createDomainEvidence({
        id: challengingId,
        sourceRecordId: evidence.id,
        sourceType: 'HOUSE',
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: evidence.statement,
        polarity: 'CHALLENGING',
        strength,
        priority: evidence.weight,
        ruleId: canonicalRuleId, // Same canonical ruleId for both occurrences
        relatedEvidenceIds: [],
        notes,
        provenance: {
          evidenceId: challengingId,
          ruleId: canonicalRuleId, // Same canonical ruleId for both occurrences
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: 'MIXED', // Preserve original MIXED effect
          derivedFromIds: ['C4_STRUCTURAL_REASONING'],
          strength: provenanceStrength
        },
        ...(house !== undefined ? { house } : {}), // Same house for both occurrences
        identityKey: canonicalRuleId // Add identityKey for deduplication
      });

      result.push(supportingEvidence, challengingEvidence);
    } else {
      // Non-MIXED directions keep their existing 1:1 mapping
      const ruleId = deriveRuleIdFromStructuralEvidence(evidence);
      const polarity = mapStructuralDirectionToPolarity(direction);
      const strength = mapStructuralWeightToStrength(evidence.weight);
      const role = mapStructuralRoleToEvidenceRole(evidence.role);
      const provenanceEffect = mapStructuralDirectionToProvenanceEffect(direction);
      const provenanceStrength = mapStructuralRoleToEvidenceStrength(evidence.role);

      const domainEvidence = createDomainEvidence({
        id: evidence.id,
        sourceType: 'HOUSE',
        domain: 'CAREER',
        role,
        phase: 'NATAL_PROMISE',
        source: 'D1',
        statement: evidence.statement,
        polarity,
        strength,
        priority: evidence.weight,
        ruleId,
        relatedEvidenceIds: [],
        provenance: {
          evidenceId: evidence.id, // Keep original occurrence id for traceability
          ruleId,
          domain: 'CAREER',
          axis: 'NATAL',
          source: 'C4_STRUCTURAL_REASONING',
          effect: provenanceEffect,
          derivedFromIds: ['C4_STRUCTURAL_REASONING'],
          strength: provenanceStrength
        },
        ...(evidence.relationship.houseA !== undefined ? { house: evidence.relationship.houseA } : {}),
        identityKey: ruleId // Add identityKey for deduplication
      });

      result.push(domainEvidence);
    }
  }

  return Object.freeze(result);
}

/**
 * Canonical C4 weighted projection shared by natal assembly and the C9
 * ownership verifier. Both polarity projections explicitly reference the
 * original structural occurrence. Merge those references only AFTER the
 * generic deduplicator validates unique polarity occurrence IDs: inserting
 * the same parent into both weighted sourceIds beforehand would violate its
 * duplicate-source guard. Source lineage does not increase weight.
 */
export function toCanonicalCareerStructuralEvidence(structural: CareerStructuralReasoning) {
  const domain = toDomainEvidence(structural);
  const parentByOccurrence = new Map(domain.flatMap(row =>
    row.sourceRecordId ? [[row.id, row.sourceRecordId] as const] : []));
  const weighted = canonicalToWeighted(deduplicateReasoningEvidence(classifyReasoningEvidence(domain)));
  return Object.freeze(weighted.map(row => {
    const parents = row.sourceIds.flatMap(id => {
      const parent = parentByOccurrence.get(id);
      return parent ? [parent] : [];
    });
    if (parents.length === 0) return row;
    const sourceIds = Object.freeze([...new Set([...row.sourceIds, ...parents])].sort());
    return Object.freeze({ ...row, sourceIds, occurrenceCount: sourceIds.length });
  }));
}
