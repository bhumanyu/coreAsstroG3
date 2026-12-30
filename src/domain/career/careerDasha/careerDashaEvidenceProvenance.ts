import { Planet, type Horoscope } from '../../../types';
import type { CareerPlanetaryRelevance } from '../careerPlanetaryRelevance';
import type { CareerPlanetaryConditionResult } from '../careerPlanetaryCondition';
import type { CareerNatalAnalysis } from '../careerNatalAnalysis';
import type { CareerDashaActivationHierarchy, CareerDashaActivation } from './careerDashaActivationTypes';
import type { CareerDashaCanonicalLevel } from './careerDashaCanonicalTypes';

/** Missing and placeholder IDs are not source occurrences. Do not normalize or generate IDs. */
export function recordedCareerOccurrence(id: unknown): id is string {
  return typeof id === 'string' && id.trim().length > 0 && id.trim() !== 'NOT_RECORDED';
}

function uniqueOccurrences(ids: readonly (string | undefined)[]): readonly string[] {
  const counts = new Map<string, number>();
  for (const id of ids) if (recordedCareerOccurrence(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return Object.freeze([...counts].filter(([, count]) => count === 1).map(([id]) => id).sort());
}

/**
 * C5 emits generated fact keys for lordship, occupancy, karaka and some
 * yoga rows. Those are not upstream occurrences. Accept only the existing
 * aspect projection or an explicitly recorded yoga source for this planet.
 * No source key is parsed or reconstructed.
 */
export function resolveC5SourceOccurrences(
  horoscope: Horoscope, natal: CareerNatalAnalysis, planet: Planet,
  relevance: CareerPlanetaryRelevance | undefined
): readonly string[] {
  if (!relevance || relevance.planet !== planet || natal.relevance.filter(row => row.planet === planet).length !== 1) return Object.freeze([]);
  const occurrences = relevance.evidenceOccurrences ?? [];
  const aspectIds = uniqueOccurrences((relevance.careerHouseAspects ?? []).map(row => row.occurrenceId));
  const yogaIds = uniqueOccurrences((horoscope.yogas?.yogas ?? [])
    .filter(yoga => yoga.planets.includes(planet))
    .flatMap(yoga => yoga.evidence.filter(row => row.planets.includes(planet))
      .map(row => [row.sourceOccurrenceId, row.occurrenceId, row.evidenceId].find(recordedCareerOccurrence))));
  const unique = new Set(uniqueOccurrences(occurrences.map(row => row.occurrenceId)));
  return Object.freeze(occurrences.flatMap(row => {
    const id = row.occurrenceId;
    if (!recordedCareerOccurrence(id) || !unique.has(id) || row.identityDiagnostic) return [];
    if (row.kind === 'ASPECT' && aspectIds.includes(id) &&
        relevance.careerHouseAspects?.some(aspect => aspect.occurrenceId === id && aspect.targetHouse === row.house &&
          Object.values(Planet).includes(aspect.targetPlanet))) return [id];
    if (row.kind === 'YOGA' && yogaIds.includes(id)) return [id];
    return [];
  }).sort());
}

/** C6 condition factors have no occurrence IDs; only actual incoming aspect records do. */
export function resolveC6SourceOccurrences(
  natal: CareerNatalAnalysis, planet: Planet, condition: CareerPlanetaryConditionResult | undefined
): readonly string[] {
  const trace = condition?.planetaryInfluenceTrace;
  if (!condition || condition.planet !== planet || trace?.planet !== planet ||
      natal.condition.filter(row => row.planet === planet).length !== 1) return Object.freeze([]);
  const environment = trace.environmentalInfluence;
  const records = [
    environment?.beneficAspectSources, environment?.maleficAspectSources,
    environment?.mixedAspectSources, environment?.unassessedAspectSources
  ];
  if (!records.every(Array.isArray)) return Object.freeze([]);
  const all = records.flatMap(rows => rows ?? []);
  const unique = new Set(uniqueOccurrences(all.map(row => row.occurrenceId)));
  // An incoming aspect occurrence has one target. The same ID on another
  // planet's condition trace is conflicting ownership, not another vote.
  const otherIds = new Set(natal.condition.filter(row => row.planet !== planet).flatMap(row => {
    const env = row.planetaryInfluenceTrace?.environmentalInfluence;
    return [env?.beneficAspectSources, env?.maleficAspectSources, env?.mixedAspectSources,
      env?.unassessedAspectSources].flatMap(items => Array.isArray(items)
        ? items.map(item => item.occurrenceId) : []);
  }));
  return Object.freeze(all.flatMap(row => recordedCareerOccurrence(row.occurrenceId) &&
    unique.has(row.occurrenceId) && !otherIds.has(row.occurrenceId) && row.targetPlanet === planet && Object.values(Planet).includes(row.sourcePlanet)
    ? [row.occurrenceId] : []).sort());
}

/**
 * Link C4/C7 relationship occurrences through actual C4 source ownership.
 * Scope by the exact activation's linkage assessment, not by a planet-name
 * search over natal identities. C7 remains context-only; roots are trace only.
 */
export function resolveExplicitNatalRoots(
  hierarchy: CareerDashaActivationHierarchy, natal: CareerNatalAnalysis,
  level: CareerDashaCanonicalLevel, activation: CareerDashaActivation
): { readonly ids: readonly string[]; readonly incomplete: boolean } {
  if (!activation.planet) return { ids: Object.freeze([]), incomplete: false };
  const scoped = level === 'MD' ? hierarchy.md : level === 'AD' ? hierarchy.ad : hierarchy.pd;
  if (activation !== scoped) {
    return { ids: Object.freeze([]), incomplete: true };
  }
  const matches = (hierarchy.linkageAssessments ?? []).filter(item => item.level === level && item.planet === activation.planet);
  if (matches.length !== 1) return { ids: Object.freeze([]), incomplete: true };
  const links = matches[0].evidence.filter(row => (row.source === 'C4' || row.source === 'C7') && row.kind === 'RELATIONSHIP');
  const roots = new Set<string>();
  let incomplete = links.length === 0;
  const ids = new Set(links.flatMap(link => recordedCareerOccurrence(link.sourceOccurrenceId) ? [link.sourceOccurrenceId] : []));
  if (links.some(link => !recordedCareerOccurrence(link.sourceOccurrenceId))) incomplete = true;
  for (const id of ids) {
    const projections = links.filter(link => link.sourceOccurrenceId === id);
    const source = natal.structural.evidence.filter(row => row.id === id);
    if (source.length !== 1) { incomplete = true; continue; }
    const rel = source[0].relationship;
    const other = rel.lordA === activation.planet ? rel.lordB : rel.lordB === activation.planet ? rel.lordA : undefined;
    if (!other || projections.some(link => other !== link.relatedPlanet || !link.relationshipHouses ||
        link.relationshipHouses[0] !== rel.houseA || link.relationshipHouses[1] !== rel.houseB) ||
        new Set(projections.map(link => link.source)).size !== projections.length) {
      incomplete = true; continue;
    }
    // Weighted natal records explicitly carry original occurrence IDs in sourceIds.
    // The C4 MIXED split currently has no original-occurrence reference: fail closed.
    const owners = natal.evidence.filter(row => row.evidenceId === source[0].id || row.sourceIds.includes(source[0].id));
    if (owners.length !== 1) { incomplete = true; continue; }
    const owner = owners[0];
    if (owner.layer !== 'PRIMARY_PROMISE' || !['SUPPORT', 'MIXED', 'CHALLENGE'].includes(owner.direction) ||
        !recordedCareerOccurrence(owner.identityKey)) { incomplete = true; continue; }
    // A real relationship shared by two projections is one semantic root.
    roots.add(owner.identityKey);
  }
  return { ids: Object.freeze([...roots].sort()), incomplete };
}
