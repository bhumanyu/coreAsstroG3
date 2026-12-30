import { Planet, type Horoscope } from '../../../types';
import type { CareerPlanetaryRelevance } from '../careerPlanetaryRelevance';
import type { CareerPlanetaryConditionResult } from '../careerPlanetaryCondition';
import type { CareerNatalAnalysis } from '../careerNatalAnalysis';
import type { CareerDashaActivationHierarchy, CareerDashaActivation } from './careerDashaActivationTypes';
import { toDomainEvidence } from '../careerStructuralReasoningIntegration';
import { classifyReasoningEvidence } from '../../reasoning/reasoningHierarchy';
import { canonicalToWeighted, deduplicateReasoningEvidence } from '../../reasoning/deduplicateEvidence';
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

/** Explicit occurrence fields, never arbitrary rule IDs, semantic keys or reference arrays. */
function occurrenceFields(record: object): readonly string[] {
  const row = record as Record<string, unknown>;
  return [...new Set([row.sourceOccurrenceId, row.occurrenceId, row.evidenceId].filter(recordedCareerOccurrence))];
}

function globalYogaOccurrences(horoscope: Horoscope): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  const add = (row: object) => {
    for (const id of occurrenceFields(row)) counts.set(id, (counts.get(id) ?? 0) + 1);
  };
  // Every yoga evidence row counts, regardless of participant; aliases within
  // one row count once. Other horoscope producer records can collide as well.
  for (const yoga of horoscope.yogas?.yogas ?? []) for (const row of yoga.evidence) add(row);
  const visited = new WeakSet<object>();
  function visit(value: unknown): void {
    if (!value || typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    if (value !== horoscope) add(value);
    for (const [key, child] of Object.entries(value)) {
      if (value === horoscope && key === 'yogas') continue;
      visit(child);
    }
  }
  visit(horoscope);
  return counts;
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
  const allYogaIds = new Set((horoscope.yogas?.yogas ?? []).flatMap(yoga =>
    yoga.evidence.flatMap(occurrenceFields)));
  const globalIds = yogaIds.length ? globalYogaOccurrences(horoscope) : new Map<string, number>();
  const unique = new Set(uniqueOccurrences(occurrences.map(row => row.occurrenceId)));
  return Object.freeze(occurrences.flatMap(row => {
    const id = row.occurrenceId;
    if (!recordedCareerOccurrence(id) || !unique.has(id) || row.identityDiagnostic) return [];
    if (row.kind === 'ASPECT' && !allYogaIds.has(id) && aspectIds.includes(id) &&
        relevance.careerHouseAspects?.some(aspect => aspect.occurrenceId === id && aspect.targetHouse === row.house &&
          Object.values(Planet).includes(aspect.targetPlanet))) return [id];
    if (row.kind === 'YOGA' && yogaIds.includes(id) && globalIds.get(id) === 1) return [id];
    return [];
  }).sort());
}

const C6_ASPECT_CATEGORIES = ['beneficAspectSources', 'maleficAspectSources',
  'mixedAspectSources', 'unassessedAspectSources'] as const;

/** Producer always supplies all four arrays; omitted/malformed historical categories are coverage gaps. */
export function c6OccurrenceCoverageDiagnostics(
  natal: CareerNatalAnalysis, planet: Planet, condition: CareerPlanetaryConditionResult | undefined
): readonly string[] {
  const trace = condition?.planetaryInfluenceTrace;
  if (!condition || condition.planet !== planet || trace?.planet !== planet ||
      natal.condition.filter(row => row.planet === planet).length !== 1) {
    return Object.freeze(['C9_C6_OCCURRENCE_TRACE_UNAVAILABLE']);
  }
  const categoryGaps = C6_ASPECT_CATEGORIES.filter(key => !Array.isArray(trace.environmentalInfluence?.[key]))
    .map(key => `C9_C6_OCCURRENCE_CATEGORY_UNAVAILABLE:${key}`);
  const status = trace.evidenceAvailability?.factors?.aspectSources?.status;
  return Object.freeze([...new Set([
    ...categoryGaps,
    ...(status && status !== 'AVAILABLE' ? [`C9_C6_ASPECT_SOURCE_COVERAGE:${status}`] : []),
    ...(trace.diagnostics ?? []).filter(item => item.factor === 'aspectSources')
      .map(item => `C9_C6_ASPECT_SOURCE_DIAGNOSTIC:${item.reason}`)
  ])].sort());
}

/** C6 condition factors have no occurrence IDs; actual incoming aspect categories are independent. */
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
  const all = records.flatMap(rows => Array.isArray(rows) ? rows.filter(row => !!row && typeof row === 'object') : []);
  const unique = new Set(uniqueOccurrences(all.map(row => row.occurrenceId)));
  // An incoming aspect occurrence has one target. The same ID on another
  // planet's condition trace is conflicting ownership, not another vote.
  const otherIds = new Set(natal.condition.filter(row => row.planet !== planet).flatMap(row => {
    const env = row.planetaryInfluenceTrace?.environmentalInfluence;
    return [env?.beneficAspectSources, env?.maleficAspectSources, env?.mixedAspectSources,
      env?.unassessedAspectSources].flatMap(items => Array.isArray(items)
        ? items.filter(item => !!item && typeof item === 'object').map(item => item.occurrenceId) : []);
  }));
  return Object.freeze(all.flatMap(row => recordedCareerOccurrence(row.occurrenceId) &&
    unique.has(row.occurrenceId) && !otherIds.has(row.occurrenceId) && row.targetPlanet === planet && Object.values(Planet).includes(row.sourcePlanet)
    ? [row.occurrenceId] : []).sort());
}

/**
 * Link C4/C7 relationship occurrences through actual C4 source ownership.
 * Scope by the exact activation's linkage assessment, not by a planet-name
 * search over natal identities. C7 remains context-only; roots are trace only.
 * Identity invariant: callers MUST pass the exact hierarchy member (not a
 * copy). This is the assembly-local ownership boundary, including unscoped
 * legacy periods for which semantic equality cannot establish period scope.
 */
export function resolveExplicitNatalRoots(
  hierarchy: CareerDashaActivationHierarchy, natal: CareerNatalAnalysis,
  level: CareerDashaCanonicalLevel, activation: CareerDashaActivation
): { readonly ids: readonly string[]; readonly incomplete: boolean; readonly diagnostics: readonly string[] } {
  const reasons = new Set<string>();
  const linkageDetails = new Set<string>();
  const result = (ids: readonly string[]) => ({ ids: Object.freeze([...ids].sort()),
    incomplete: reasons.size > 0, diagnostics: Object.freeze([...new Set([...reasons, ...linkageDetails])].sort()) });
  if (!activation.planet) return result([]);
  const scoped = level === 'MD' ? hierarchy.md : level === 'AD' ? hierarchy.ad : hierarchy.pd;
  if (activation !== scoped || activation.level !== level) {
    reasons.add('C9_ROOT_ACTIVATION_SCOPE_MISMATCH'); return result([]);
  }
  const matches = (hierarchy.linkageAssessments ?? []).filter(item => item.level === level && item.planet === activation.planet);
  if (matches.length !== 1) { reasons.add('C9_ROOT_LINKAGE_ASSESSMENT_UNRESOLVED'); return result([]); }
  for (const code of matches[0].diagnostics ?? []) linkageDetails.add(code);
  const links = matches[0].evidence.filter(row => (row.source === 'C4' || row.source === 'C7') && row.kind === 'RELATIONSHIP');
  const roots = new Set<string>();
  if (!links.length) reasons.add('C9_ROOT_RELATIONSHIP_EVIDENCE_UNAVAILABLE');
  const ids = new Set(links.flatMap(link => recordedCareerOccurrence(link.sourceOccurrenceId) ? [link.sourceOccurrenceId] : []));
  if (links.some(link => !recordedCareerOccurrence(link.sourceOccurrenceId))) reasons.add('C9_ROOT_OCCURRENCE_UNAVAILABLE');
  for (const id of ids) {
    const projections = links.filter(link => link.sourceOccurrenceId === id);
    const source = natal.structural.evidence.filter(row => row.id === id);
    if (source.length !== 1) { reasons.add('C9_ROOT_C4_OCCURRENCE_UNRESOLVED'); continue; }
    const rel = source[0].relationship;
    const semanticRelationship = source[0].semantic?.relationship;
    if (!rel || !semanticRelationship || rel.type !== semanticRelationship.type || rel.houseA !== semanticRelationship.houseA ||
        rel.houseB !== semanticRelationship.houseB || rel.lordA !== semanticRelationship.lordA ||
        rel.lordB !== semanticRelationship.lordB || rel.lordAHouse !== semanticRelationship.lordAHouse ||
        rel.lordBHouse !== semanticRelationship.lordBHouse) {
      reasons.add('C9_ROOT_RELATIONSHIP_OWNERSHIP_INVALID'); continue;
    }
    const other = rel.lordA === activation.planet ? rel.lordB : rel.lordB === activation.planet ? rel.lordA : undefined;
    if (!other || projections.some(link => other !== link.relatedPlanet || !link.relationshipHouses ||
        link.relationshipHouses[0] !== rel.houseA || link.relationshipHouses[1] !== rel.houseB) ||
        new Set(projections.map(link => link.source)).size !== projections.length) {
      reasons.add('C9_ROOT_RELATIONSHIP_OWNERSHIP_INVALID'); continue;
    }
    // Reuse the producer's exact semantic projection, not a string join.
    // The single-occurrence projection preserves original occurrence only
    // for non-MIXED rows. MIXED synthetic splits have no such explicit link.
    const projected = canonicalToWeighted(deduplicateReasoningEvidence(
      classifyReasoningEvidence(toDomainEvidence({ ...natal.structural, evidence: [source[0]] }))
    ));
    const expected = projected.filter(row => row.sourceIds.includes(id) || row.evidenceId === id);
    if (expected.length !== 1) { reasons.add('C9_ROOT_C4_OWNER_UNSUPPORTED'); continue; }
    const semantic = expected[0];
    const owners = natal.evidence.filter(row => row.evidenceId === id || row.sourceIds.includes(id));
    if (owners.length !== 1 || natal.evidence.filter(row => row.identityKey === semantic.identityKey).length !== 1) {
      reasons.add('C9_ROOT_WEIGHTED_OWNER_UNRESOLVED'); continue;
    }
    const owner = owners[0];
    if (owner.identityKey !== semantic.identityKey || owner.ruleId !== semantic.ruleId ||
        owner.layer !== semantic.layer || owner.direction !== semantic.direction ||
        owner.layer !== 'PRIMARY_PROMISE' || !['SUPPORT', 'MIXED', 'CHALLENGE'].includes(owner.direction) ||
        !recordedCareerOccurrence(owner.identityKey)) {
      reasons.add('C9_ROOT_WEIGHTED_OWNER_INVALID'); continue;
    }
    roots.add(owner.identityKey);
  }
  return result([...roots]);
}
