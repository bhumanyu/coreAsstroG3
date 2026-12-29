import { Planet, type Horoscope } from '../../../types';
import type { CareerNatalAnalysis } from '../careerNatalAnalysis';
import type { CareerNatalFoundation, CareerNatalFoundationSourceReference } from '../natalFoundation/careerNatalFoundationTypes';
import type { CareerFinalSynthesisResult } from '../careerFinalSynthesis/careerFinalSynthesisTypes';
import { isNatalStrengthMappable } from '../canonicalCareerEvidenceMapper';
import { qualifyPlanetStrengthWithTrace } from './planetStrengthQualification';
import { immutableCopy } from './planetStrengthQualificationProvenance';
import type { PlanetStrengthQualificationResult } from './planetStrengthQualificationTypes';

export interface PlanetaryQualificationProjection {
  readonly planet: Planet;
  readonly qualification: PlanetStrengthQualificationResult;
  /** Original C6 condition record, never a synthetic occurrence ID. */
  readonly combustionLink: {
    readonly status: 'LINKED' | 'NOT_ASSESSED' | 'INVALID_SOURCE';
    readonly sourceReference?: CareerNatalFoundationSourceReference;
    readonly sourceOccurrenceIds: readonly string[];
    readonly careerEffectApplied: 'NOT_ASSESSED';
  };
  /** Existing independently established natal relationships, not votes. */
  readonly careerRelationships: readonly {
    readonly sourceOccurrenceId: string;
    readonly relationshipType: string;
    readonly houseA: number;
    readonly houseB: number;
    readonly lordA?: Planet;
    readonly lordB?: Planet;
    readonly c11EvidenceIdentityIds: readonly string[];
  }[];
  readonly c11Application: 'NOT_ASSESSED';
}

const same = (a: unknown, b: unknown) => JSON.stringify(immutableCopy(a)) === JSON.stringify(immutableCopy(b));

/** Read-only sibling after canonical C11. Never modifies C6, C11, their evidence or weights. */
export function projectPlanetaryQualification(
  planet: Planet, horoscope: Horoscope, natal: CareerNatalAnalysis,
  foundation: CareerNatalFoundation, c11: CareerFinalSynthesisResult
): PlanetaryQualificationProjection {
  const conditions = natal.condition.filter(row => row.planet === planet);
  const relevances = natal.relevance.filter(row => row.planet === planet);
  const condition = conditions.length === 1 ? conditions[0] : undefined;
  const relevance = relevances.length === 1 ? relevances[0] : undefined;
  const qualification = qualifyPlanetStrengthWithTrace({ planet, horoscope, careerRelevance: relevance },
    condition?.planetaryInfluenceTrace);
  const planets = foundation.planets.filter(row => row.planet === planet);
  const foundationPlanet = planets.length === 1 ? planets[0] : undefined;
  const assessments = foundationPlanet?.assessments.filter(row => row.dimension === 'combustion') ?? [];
  const assessment = assessments.length === 1 ? assessments[0] : undefined;
  // Relevant C6 rows retain the complete assessment in the existing trace.
  const traceCombustion = condition?.planetaryInfluenceTrace?.intrinsicStrength.combustionAssessment;
  const c6Combustion = condition?.combustionAssessment ?? traceCombustion;
  const invalid = conditions.length > 1 || planets.length > 1 || assessments.length > 1 ||
    qualification.combustion.status === 'INVALID_SOURCE' || assessment?.state === 'INVALID' ||
    (assessment !== undefined && (assessment.sourceReference.planet !== planet || assessment.sourceReference.producer !== 'C6')) ||
    (condition?.planetaryInfluenceTrace !== undefined && condition.planetaryInfluenceTrace.planet !== planet) ||
    (condition?.combustionAssessment !== undefined && traceCombustion !== undefined &&
      !same(condition.combustionAssessment, traceCombustion)) ||
    (qualification.combustion.value !== undefined && c6Combustion !== undefined &&
      !same(qualification.combustion.value, c6Combustion));
  const linked = !invalid && qualification.combustion.value !== undefined && c6Combustion !== undefined &&
    assessment !== undefined && assessment.value === qualification.combustion.value.category;
  const resolved = new Set(c11.evidenceIntegrity?.resolvedIdentities ?? []);
  const duplicates = new Set(c11.evidenceIntegrity?.duplicateIds ?? []);
  const excluded = new Set(c11.evidenceScopeCoverage?.find(row => row.scope === 'NATAL')?.excludedIdentityIds ?? []);
  const c11IdentityIds = new Set(c11.evidenceIds.filter(id => resolved.has(id) && !duplicates.has(id) && !excluded.has(id)));
  const c11SourceIds = new Set(c11.sourceIds);
  const c11RuleIds = new Set(c11.ruleIds);
  // C6 combustion currently carries a source reference, not a C4 occurrence.
  // Only already-present and C11-resolved occurrence IDs can appear in this link.
  const sourceOccurrenceIds = linked ? assessment.sourceOccurrenceIds.filter(id =>
    foundationPlanet?.evidenceOccurrences.some(row => row.occurrenceId === id) && c11SourceIds.has(id)) : [];
  const relationships = (foundationPlanet?.relationships ?? []).filter(row => row.sourceStatus === 'VALID' &&
    row.planet === planet && row.sourceOccurrenceId !== undefined);
  const careerRelationships = relationships.flatMap(row => {
    const id = row.sourceOccurrenceId!;
    // Validate against the original producer, not generated C7 content IDs.
    const sources = natal.structural.evidence.filter(item => item.id === id);
    if (sources.length !== 1) return [];
    const relationship = row.relationship.relationship;
    if (!same(sources[0].relationship, relationship)) return [];
    if (relationship.lordA !== planet && relationship.lordB !== planet) return [];
    const identityIds = natal.evidence.filter(item => item.sourceIds.includes(id) &&
      isNatalStrengthMappable(item.strength) && c11IdentityIds.has(item.identityKey) &&
      c11SourceIds.has(id) && item.ruleId !== undefined && c11RuleIds.has(item.ruleId)).map(item => item.identityKey);
    return [{
      sourceOccurrenceId: id, relationshipType: relationship.type, houseA: relationship.houseA,
      houseB: relationship.houseB, lordA: relationship.lordA, lordB: relationship.lordB,
      c11EvidenceIdentityIds: [...new Set(identityIds)].sort()
    }];
  }).sort((a,b) => a.sourceOccurrenceId < b.sourceOccurrenceId ? -1 : a.sourceOccurrenceId > b.sourceOccurrenceId ? 1 : 0);
  // A shared lord can participate in both houses of one original occurrence.
  // Preserve the source once, without discarding distinct relationship occurrences.
  const uniqueRelationships = [...new Map(careerRelationships.map(row => [row.sourceOccurrenceId, row])).values()];
  return immutableCopy({
    planet, qualification,
    combustionLink: {
      status: invalid ? 'INVALID_SOURCE' : linked ? 'LINKED' : 'NOT_ASSESSED',
      ...(linked ? { sourceReference: {
        ...assessment.sourceReference,
        path: condition?.combustionAssessment
          ? 'CareerNatalAnalysis.condition[].combustionAssessment'
          : 'CareerNatalAnalysis.condition[].planetaryInfluenceTrace.intrinsicStrength.combustionAssessment'
      } } : {}),
      sourceOccurrenceIds: [...new Set(sourceOccurrenceIds)].sort(), careerEffectApplied: 'NOT_ASSESSED'
    },
    careerRelationships: uniqueRelationships, c11Application: 'NOT_ASSESSED'
  } satisfies PlanetaryQualificationProjection);
}
