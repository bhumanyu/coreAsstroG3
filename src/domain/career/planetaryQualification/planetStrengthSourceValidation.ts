import { AspectType, Planet, ShadbalaAggregationStatus, ShadbalaComponent, ShadbalaSubcomponent, StrengthComponentStatus, type Horoscope, type PlanetaryStrength } from '../../../types';
import type { PlanetaryInfluenceTrace } from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import { resolveCanonicalPlanetPosition, type FactorAvailability } from '../../../engine/planetaryInfluence/planetaryRelationships';

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isPlanet = (p: unknown): p is Planet => Object.values(Planet).includes(p as Planet);
const unique = (ids: readonly unknown[]) => new Set(ids).size === ids.length;
export const hasApplicableShadbala = (planet: Planet) => planet !== Planet.RAHU && planet !== Planet.KETU;
const componentsRequired = Object.values(ShadbalaComponent);

/** Validate the producer's completeness manifest, never compute a strength total. */
export function isStrengthAggregationValid(strength: PlanetaryStrength): boolean {
  const a = strength.shadbala;
  const validComponents = (rows: PlanetaryStrength['components'] | undefined) =>
    Array.isArray(rows) && Array.from(rows).every(c => c && componentsRequired.includes(c.component) &&
      (c.subcomponent === undefined || Object.values(ShadbalaSubcomponent).includes(c.subcomponent)) &&
      Object.values(StrengthComponentStatus).includes(c.status) &&
      [c.value, c.shastiamsaValue, c.rupaValue].every(n => n === undefined || finite(n))) &&
    componentsRequired.every(component => rows.filter(c => c.component === component && (c.subcomponent as string) === component).length <= 1);
  if (!a || !Object.values(ShadbalaAggregationStatus).includes(a.status) ||
      !validComponents(strength.components) ||
      (a.components !== undefined && !validComponents(a.components)) ||
      !Array.isArray(strength.evidence) ||
      !Array.from(strength.evidence).every(e => e && e.planet === strength.planet && typeof e.ruleId === 'string' && e.ruleId.length > 0) ||
      [a.totalRupa, a.totalShastiamsa, a.minimumRequiredRupa, a.ratioToMinimum, a.percentageOfMinimum,
        strength.completeKalaBala, strength.calculatedTotal, strength.kalaBalaCoreTotal].some(n => n !== undefined && !finite(n)) ||
      (a.meetsMinimum !== undefined && typeof a.meetsMinimum !== 'boolean') ||
      (a.isStrengthMet !== undefined && (typeof a.isStrengthMet !== 'boolean' || a.isStrengthMet !== a.meetsMinimum))) return false;
  if (a.components !== undefined && a.components.some(row => {
    const originals = strength.components.filter(c => c.component === row.component && c.subcomponent === row.subcomponent);
    return originals.length !== 1 || !originals.some(c => c.status === row.status &&
      c.value === row.value && c.shastiamsaValue === row.shastiamsaValue && c.rupaValue === row.rupaValue);
  })) return false;
  // Same required aggregate rows as calculateShadbala; Kala uses the separate completeKalaBala source.
  const missing = componentsRequired.filter(c => !hasApplicableShadbala(strength.planet) ||
    (c === ShadbalaComponent.KALA_BALA ? !finite(strength.completeKalaBala) :
      !strength.components.some(row => row.component === c && (row.subcomponent as string) === c &&
        row.status === StrengthComponentStatus.CALCULATED && finite(row.shastiamsaValue ?? row.value))));
  const declared = a.missingComponents;
  if (declared !== undefined && (!Array.isArray(declared) || !unique(declared) ||
      declared.length !== missing.length || missing.some(c => !declared.includes(c)))) return false;
  const minimum = a.minimumRequirement;
  if (minimum !== undefined && (!minimum || !finite(minimum.requiredShastiamsa) || minimum.requiredShastiamsa <= 0 ||
      !finite(minimum.requiredRupa) || minimum.requiredRupa <= 0 ||
      (a.minimumRequiredRupa !== undefined && a.minimumRequiredRupa !== minimum.requiredRupa))) return false;
  if (a.meetsMinimum !== undefined &&
      (!minimum || !finite(a.totalShastiamsa) || a.meetsMinimum !== (a.totalShastiamsa >= minimum.requiredShastiamsa))) return false;
  if (a.status === ShadbalaAggregationStatus.COMPLETE) {
    return missing.length === 0 && declared?.length === 0 && finite(a.totalShastiamsa) &&
      finite(a.totalRupa) && typeof a.meetsMinimum === 'boolean' &&
      (strength.calculatedTotal === undefined || strength.calculatedTotal === a.totalShastiamsa);
  }
  if (a.status === ShadbalaAggregationStatus.INCOMPLETE) {
    return missing.length > 0 && declared !== undefined &&
      [a.totalShastiamsa, a.totalRupa, a.meetsMinimum, a.ratioToMinimum, a.percentageOfMinimum,
        a.minimumRequirement, a.minimumRequiredRupa, strength.calculatedTotal].every(n => n === undefined);
  }
  // Legacy availability vocabulary: reject inconsistent declarations without interpreting them as COMPLETE.
  return true;
}

type TraceState = 'AVAILABLE' | 'INCOMPLETE' | 'UNAVAILABLE' | 'INVALID_SOURCE';
const state = (f: FactorAvailability | undefined): TraceState => {
  if (!f || !['AVAILABLE', 'PARTIAL', 'UNAVAILABLE'].includes(f.status) ||
      (f.producerStatus !== undefined && !['COMPLETE', 'PARTIAL', 'UNAVAILABLE', 'UNKNOWN'].includes(f.producerStatus))) return 'INVALID_SOURCE';
  if (f.status === 'UNAVAILABLE' || f.producerStatus === 'UNAVAILABLE' || f.producerStatus === 'UNKNOWN') return 'UNAVAILABLE';
  return f.status === 'AVAILABLE' && (f.producerStatus === undefined || f.producerStatus === 'COMPLETE')
    ? 'AVAILABLE' : 'INCOMPLETE';
};
const combine = (...states: TraceState[]): TraceState => states.includes('INVALID_SOURCE') ? 'INVALID_SOURCE'
  : states.includes('INCOMPLETE') ? 'INCOMPLETE' : states.includes('UNAVAILABLE') ? 'UNAVAILABLE' : 'AVAILABLE';
const aspectTypes = new Set([AspectType.FULL_7TH, AspectType.SPECIAL_3RD, AspectType.SPECIAL_4TH,
  AspectType.SPECIAL_5TH, AspectType.SPECIAL_8TH, AspectType.SPECIAL_9TH, AspectType.SPECIAL_10TH]);

/** Reject malformed rows before any trace-derived factor can expose a value. */
export function validatePlanetaryContext(planet: Planet, horoscope: Horoscope, trace: PlanetaryInfluenceTrace) {
  const invalid = { aspects: 'INVALID_SOURCE', conjunctions: 'INVALID_SOURCE' } as const;
  if (trace.planet !== planet) return invalid;
  const env = trace.environmentalInfluence;
  const availability = trace.evidenceAvailability?.factors;
  const relationships = trace.structuralRelationships?.relationshipEvidence;
  const groups = [env?.beneficAspectSources, env?.maleficAspectSources, env?.mixedAspectSources, env?.unassessedAspectSources];
  if (!groups.every(Array.isArray) || !Array.isArray(env?.coLocatedPlanets) || !Array.isArray(relationships)) return invalid;
  const expectedNature = [['NATURAL_BENEFIC', 'FUNCTIONAL_BENEFIC'], ['NATURAL_MALEFIC', 'FUNCTIONAL_MALEFIC'], ['MIXED'], ['UNASSESSED']];
  const rows = groups.flatMap(g => g ?? []);
  const aspectValidity = groups.every((group, i) => Array.from(group!).every(row => row &&
    isPlanet(row.sourcePlanet) && row.sourcePlanet !== planet && row.targetPlanet === planet &&
    aspectTypes.has(row.aspectType) && expectedNature[i].includes(row.sourceNature) &&
    (row.occurrenceId === undefined || (typeof row.occurrenceId === 'string' && row.occurrenceId.length > 0)))) &&
    unique(rows.map(row => JSON.stringify([row.sourcePlanet, row.targetPlanet, row.aspectType]))) &&
    unique(rows.flatMap(row => row.occurrenceId === undefined ? [] : [row.occurrenceId])) &&
    rows.every(row => rows.every(other => other.sourcePlanet !== row.sourcePlanet || other.sourceNature === row.sourceNature));
  const subjectFact = Object.values(horoscope.planetFacts ?? {}).find(fact => fact?.planet === planet);
  const subject = resolveCanonicalPlanetPosition(subjectFact);
  const coLocated = Array.from(env.coLocatedPlanets);
  const coLocationValid = coLocated.every(row => {
    if (!row || !isPlanet(row.planet) || row.planet === planet) return false;
    const fact = Object.values(horoscope.planetFacts ?? {}).find(candidate => candidate?.planet === row.planet);
    const source = resolveCanonicalPlanetPosition(fact);
    if (!fact) return false;
    return fact?.planet === row.planet && (!fact.position || !source.houseMismatch) && (!subjectFact?.position || !subject.houseMismatch) &&
      (!fact.sign || !fact.position?.sign || fact.sign === fact.position.sign) &&
      row.house === source.house && row.house === subject.house && row.sign === source.sign && row.sign === subject.sign &&
      row.house !== undefined && row.sign !== undefined;
  }) && unique(coLocated.map(row => row.planet));
  const conjunctions = relationships.filter(row => row?.relationship === 'CONJUNCTION');
  const relationshipValid = Array.from(relationships).every(row => !!row &&
    ['CONJUNCTION', 'MUTUAL_ASPECT', 'EXCHANGE'].includes(row.relationship)) && conjunctions.every(row =>
    Array.isArray(row.planets) && row.planets.length >= 2 && row.planets.includes(planet) &&
    row.planets.every(isPlanet) && unique(row.planets) && typeof row.ruleId === 'string' && row.ruleId.length > 0) &&
    unique(conjunctions.map(row => row.producerEvidenceId !== undefined
      ? JSON.stringify([row.producerNamespace, row.producerEvidenceId])
      : JSON.stringify([row.producerNamespace, row.ruleId, row.yogaType, [...row.planets].sort(), row.reason])));
  return {
    aspects: combine(state(availability?.aspectSources), aspectValidity ? 'AVAILABLE' : 'INVALID_SOURCE'),
    conjunctions: combine(state(availability?.coLocationByHouseSign), state(availability?.relationships),
      coLocationValid && relationshipValid ? 'AVAILABLE' : 'INVALID_SOURCE')
  };
}
