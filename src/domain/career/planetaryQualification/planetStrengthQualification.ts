import { DignityStatus, Planet, Sign, ShadbalaAggregationStatus, type PlanetaryStrength, PlanetStateCondition, ShadbalaComponent, StrengthComponentStatus } from '../../../types';
import type { Factor, PlanetFactorKind, PlanetStrengthDiagnostic, PlanetStrengthFactor, PlanetStrengthProvenance, PlanetStrengthQualificationInput, PlanetStrengthQualificationResult } from './planetStrengthQualificationTypes';
import type { PlanetaryInfluenceTrace } from '../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import type { PlanetLordship } from '../../../engine/houseLordship/houseLordship';
import { RAHU_DIGNITY_CONVENTION, JUPITER_COMBUSTION_SOURCE_RULE } from './planetStrengthQualificationRules';
import { immutableCopy, planetSource } from './planetStrengthQualificationProvenance';

export function qualifyPlanetStrength(input: PlanetStrengthQualificationInput): PlanetStrengthQualificationResult {
  return qualifyPlanetStrengthWithTrace(input);
}

/** Consumes one already-produced C6 trace. Never invokes the batch trace builder. */
export function qualifyPlanetStrengthWithTrace(input: PlanetStrengthQualificationInput, trace?: PlanetaryInfluenceTrace): PlanetStrengthQualificationResult {
  if (!input || typeof input.planet !== 'string' || !Object.values(Planet).includes(input.planet) ||
      !input.horoscope || typeof input.horoscope !== 'object' || Array.isArray(input.horoscope)) {
    throw new TypeError('qualifyPlanetStrength requires one Planet and one Horoscope');
  }
  const { planet, horoscope, careerRelevance } = input;
  const diagnostics: PlanetStrengthDiagnostic[] = [];
  const provenance: PlanetStrengthProvenance[] = [];
  const factors: PlanetStrengthFactor[] = [];
  const fact = horoscope.planetFacts?.[planet];
  const factPath = `horoscope.planetFacts[${planet}]`;
  const factIdentity = !fact || fact.planet === planet;
  const matches = (identity: Planet | undefined) => identity === undefined || identity === planet;
  const validHouse = (house: unknown): house is number => typeof house === 'number' && Number.isInteger(house) && house >= 1 && house <= 12;
  const add = <T>(kind: PlanetFactorKind, path: string, value: T | undefined, identity = true, valid = true, partial = false): Factor<T> => {
    const status = !identity || !valid ? 'INVALID_SOURCE' : value === undefined ? 'UNAVAILABLE' : partial ? 'PARTIAL' : 'AVAILABLE';
    if (status === 'INVALID_SOURCE' || status === 'UNAVAILABLE') diagnostics.push({
      kind, code: !identity ? 'SOURCE_IDENTITY_MISMATCH' : !valid ? 'SOURCE_INVALID' : 'SOURCE_MISSING'
    });
    const source = status === 'AVAILABLE' || status === 'PARTIAL' ? planetSource(planet, kind, path) : undefined;
    if (source) provenance.push(source);
    factors.push({ kind, status, sourceIds: source ? [source.sourceId] : [], careerEffect: 'NOT_ASSESSED' });
    return source ? { status, value: immutableCopy(value!) } : { status };
  };
  const dignitySign = fact?.sign ?? fact?.position?.sign ?? fact?.dignity?.sign;
  const recordedDignity = fact?.dignity;
  const rahuConventionValid = planet !== Planet.RAHU || !recordedDignity || (
    dignitySign !== undefined && Object.values(Sign).includes(dignitySign) &&
    recordedDignity.status === (dignitySign === RAHU_DIGNITY_CONVENTION.exaltationSign ? DignityStatus.EXALTED
      : dignitySign === RAHU_DIGNITY_CONVENTION.debilitationSign ? DignityStatus.DEBILITATED : DignityStatus.NEUTRAL_SIGN)
  );
  const dignity = add('DIGNITY', factPath + '.dignity', fact?.dignity,
    factIdentity && matches(fact?.dignity?.planet) && matches(fact?.position?.planet),
    !recordedDignity || (Object.values(DignityStatus).includes(recordedDignity.status) &&
      (recordedDignity.sign === undefined || recordedDignity.sign === dignitySign) &&
      (!fact?.sign || !fact.position?.sign || fact.sign === fact.position.sign) && rahuConventionValid));
  const recordedCombustion = fact?.state?.combustion;
  const validCombustion = !recordedCombustion || (
    ['NOT_COMBUST', 'COMBUST', 'DEEP_COMBUST', 'NOT_APPLICABLE'].includes(recordedCombustion.category) &&
    Number.isFinite(recordedCombustion.separationDegrees) && recordedCombustion.separationDegrees >= 0 &&
    recordedCombustion.separationDegrees <= 180 && typeof recordedCombustion.retrograde === 'boolean' &&
    typeof recordedCombustion.ruleVersion === 'string' && recordedCombustion.ruleVersion.length > 0 &&
    typeof recordedCombustion.provenance === 'string' && recordedCombustion.provenance.length > 0 &&
    (recordedCombustion.category === 'NOT_APPLICABLE'
      ? recordedCombustion.appliedOrbDegrees === null && recordedCombustion.deepOrbDegrees === null
      : typeof recordedCombustion.appliedOrbDegrees === 'number' && Number.isFinite(recordedCombustion.appliedOrbDegrees) &&
        typeof recordedCombustion.deepOrbDegrees === 'number' && Number.isFinite(recordedCombustion.deepOrbDegrees) &&
        recordedCombustion.deepOrbDegrees >= 0 && recordedCombustion.appliedOrbDegrees >= recordedCombustion.deepOrbDegrees) &&
    (planet !== Planet.JUPITER || (
      recordedCombustion.category !== 'NOT_APPLICABLE' &&
      recordedCombustion.ruleVersion === JUPITER_COMBUSTION_SOURCE_RULE.ruleVersion &&
      recordedCombustion.provenance === JUPITER_COMBUSTION_SOURCE_RULE.provenance &&
      recordedCombustion.appliedOrbDegrees === JUPITER_COMBUSTION_SOURCE_RULE.appliedOrbDegrees &&
      recordedCombustion.deepOrbDegrees === JUPITER_COMBUSTION_SOURCE_RULE.deepOrbDegrees)));
  const combustion = add('COMBUSTION', factPath + '.state.combustion', recordedCombustion,
    factIdentity && matches(fact?.state?.planet) && (!recordedCombustion || recordedCombustion.planet === planet), validCombustion);
  const combustionDetected = combustion.value?.category === 'COMBUST' || combustion.value?.category === 'DEEP_COMBUST'
    ? 'DETECTED' : combustion.value?.category === 'NOT_COMBUST' ? 'NOT_DETECTED'
    : combustion.value?.category === 'NOT_APPLICABLE' ? 'NOT_APPLICABLE' : 'NOT_ASSESSED';
  const finite = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
  const strength: PlanetaryStrength | undefined = horoscope.planetaryStrength?.planets?.[planet];
  const aggregation = strength?.shadbala;
  const strengthIdentity = !strength || (strength.planet === planet && matches(aggregation?.planet) &&
    (!Array.isArray(strength.evidence) || strength.evidence.every(e => e && matches(e.planet))));
  const validComponents = (components: unknown) => Array.isArray(components) && components.every(c =>
    c && Object.values(ShadbalaComponent).includes(c.component) && Object.values(StrengthComponentStatus).includes(c.status) &&
    [c.value, c.shastiamsaValue, c.rupaValue].every(n => n === undefined || finite(n)));
  const validStrength = !strength || (!!aggregation &&
    Object.values(ShadbalaAggregationStatus).includes(aggregation.status) &&
    validComponents(strength.components) && Array.isArray(strength.evidence) &&
    strength.evidence.every(e => e && typeof e.ruleId === 'string' && e.ruleId.length > 0) &&
    (aggregation.components === undefined || validComponents(aggregation.components)) &&
    [aggregation.totalRupa, aggregation.totalShastiamsa, aggregation.minimumRequiredRupa,
      aggregation.ratioToMinimum, aggregation.percentageOfMinimum].every(n => n === undefined || finite(n)) &&
    (aggregation.meetsMinimum === undefined || typeof aggregation.meetsMinimum === 'boolean') &&
    (aggregation.missingComponents === undefined || (Array.isArray(aggregation.missingComponents) &&
      aggregation.missingComponents.every(c => typeof c === 'string'))) &&
    (aggregation.status !== ShadbalaAggregationStatus.COMPLETE ||
      (finite(aggregation.totalRupa) && finite(aggregation.totalShastiamsa) &&
       typeof aggregation.meetsMinimum === 'boolean' && !aggregation.missingComponents?.length)));
  const shadbala = add('SHADBALA', `horoscope.planetaryStrength.planets[${planet}]`, strength,
    strengthIdentity, validStrength,
    strength?.shadbala?.status !== ShadbalaAggregationStatus.COMPLETE);
  const sign = fact?.sign ?? fact?.position?.sign;
  const house = fact?.house ?? fact?.position?.house;
  const signLord = fact?.signMetadata && fact.signMetadata.sign === sign && Object.values(Planet).includes(fact.signMetadata.ruler)
    ? fact.signMetadata.ruler : undefined;
  const placement = add('PLACEMENT', factPath, sign !== undefined && validHouse(house) ? { sign, house, ...(signLord ? { signLord } : {}) } : undefined,
    factIdentity && matches(fact?.position?.planet),
    (!sign || Object.values(Sign).includes(sign)) &&
    (!fact?.sign || !fact.position?.sign || fact.sign === fact.position.sign) &&
    (fact?.house === undefined || fact.position?.house === undefined || fact.house === fact.position.house));
  const bhavas = horoscope.bhavaFacts ?? horoscope.bhavas;
  const rows = bhavas ? Object.entries(bhavas) : [];
  const validRows = rows.every(([key, row]) => row && validHouse(row.house) && String(row.house) === key && Object.values(Planet).includes(row.lord));
  const owned: PlanetLordship | undefined = horoscope.houseLordship?.planetLordships?.[planet];
  const lordship = owned !== undefined
    ? add('LORDSHIP', `horoscope.houseLordship.planetLordships[${planet}]`,
      Array.isArray(owned.ownedHouses) ? { houses: [...owned.ownedHouses].sort((a,b) => a-b) } : undefined,
      owned.planet === planet, Array.isArray(owned.ownedHouses) && owned.ownedHouses.every(validHouse) &&
      new Set(owned.ownedHouses).size === owned.ownedHouses.length)
    : add('LORDSHIP', horoscope.bhavaFacts ? 'horoscope.bhavaFacts' : 'horoscope.bhavas',
    rows.length ? { houses: rows.filter(([, row]) => row?.lord === planet).map(([, row]) => row.house).sort((a,b) => a-b) } : undefined,
    true, validRows, rows.length !== 12);
  const careerRelevanceFactor = careerRelevance !== undefined
    ? add('CAREER_RELEVANCE', 'CareerPlanetaryRelevance', careerRelevance, careerRelevance.planet === planet)
    : { status: 'NOT_ASSESSED' } as const;
  if (careerRelevance === undefined) factors.push({ kind: 'CAREER_RELEVANCE', status: 'NOT_ASSESSED', sourceIds: [], careerEffect: 'NOT_ASSESSED' });
  // Related-planet conditions are explicitly attributed to the dispositor; they never substitute for the subject's strength.
  const dispositorFact = signLord && placement.status === 'AVAILABLE' ? horoscope.planetFacts?.[signLord] : undefined;
  const dispositorDignity = dispositorFact?.dignity;
  const dispositorCombustion = dispositorFact?.state?.combustion;
  const dispositorCondition = dispositorFact?.state?.condition;
  const dispositorValue = signLord && dispositorFact ? {
    planet: signLord, ...(dispositorDignity ? { dignity: dispositorDignity } : {}),
    ...(dispositorCondition ? { condition: dispositorCondition } : {}),
    ...(dispositorCombustion ? { combustion: dispositorCombustion } : {})
  } : undefined;
  const dispositor = add('DISPOSITOR', `horoscope.planetFacts[${signLord ?? 'UNRESOLVED'}]`, dispositorValue,
    !dispositorFact || (dispositorFact.planet === signLord &&
      (!dispositorDignity?.planet || dispositorDignity.planet === signLord) &&
      (!dispositorFact.state?.planet || dispositorFact.state.planet === signLord) &&
      (!dispositorCombustion || dispositorCombustion.planet === signLord)),
    (!dispositorDignity || Object.values(DignityStatus).includes(dispositorDignity.status)) &&
    (!dispositorCondition || Object.values(PlanetStateCondition).includes(dispositorCondition)),
    !dispositorDignity || !dispositorCondition);
  const traceMatches = !trace || trace.planet === planet;
  const env = traceMatches ? trace?.environmentalInfluence : undefined;
  const aspectRows = env ? [...env.beneficAspectSources, ...env.maleficAspectSources, ...env.mixedAspectSources, ...env.unassessedAspectSources] : undefined;
  const aspectStatus = traceMatches ? trace?.evidenceAvailability.factors.aspectSources.status : undefined;
  const aspects = add('ASPECTS', `C6.planetaryInfluenceTrace[${planet}].environmentalInfluence.aspectSources`,
    aspectStatus === 'UNAVAILABLE' ? undefined : aspectRows, traceMatches &&
    (!aspectRows || aspectRows.every(row => row.targetPlanet === planet && Object.values(Planet).includes(row.sourcePlanet))),
    true, aspectStatus === 'PARTIAL');
  const coLocationStatus = traceMatches ? trace?.evidenceAvailability.factors.coLocationByHouseSign.status : undefined;
  const relationshipStatus = traceMatches ? trace?.evidenceAvailability.factors.relationships.status : undefined;
  const conjunctionRows = traceMatches ? trace?.structuralRelationships.relationshipEvidence.filter(row => row.relationship === 'CONJUNCTION') : undefined;
  const conjunctions = add('CONJUNCTIONS', `C6.planetaryInfluenceTrace[${planet}].relationships`,
    env && conjunctionRows && (coLocationStatus !== 'UNAVAILABLE' || relationshipStatus !== 'UNAVAILABLE') ?
      { coLocatedPlanets: env.coLocatedPlanets, relationships: conjunctionRows } : undefined,
    traceMatches && (!conjunctionRows || conjunctionRows.every(row => row.planets.includes(planet))) &&
      (!env || env.coLocatedPlanets.every(row => row.planet !== planet && Object.values(Planet).includes(row.planet))),
    true, coLocationStatus !== 'AVAILABLE' || relationshipStatus !== 'AVAILABLE');
  // Missing contextual sources are not assessed, not negative evidence.
  const notAssessed = <T>(factor: Factor<T>): Factor<T> => factor.status === 'UNAVAILABLE' ? { status: 'NOT_ASSESSED' } : factor;
  for (const factor of factors) {
    if (['DISPOSITOR', 'ASPECTS', 'CONJUNCTIONS'].includes(factor.kind) && factor.status === 'UNAVAILABLE') {
      factors[factors.indexOf(factor)] = { ...factor, status: 'NOT_ASSESSED' };
    }
  }
  const coverage = factors.some(f => f.status === 'INVALID_SOURCE') ? 'INVALID_SOURCE'
    : factors.every(f => f.status === 'AVAILABLE') ? 'FULL'
    : factors.some(f => f.status === 'AVAILABLE' || f.status === 'PARTIAL') ? 'PARTIAL' : 'UNAVAILABLE';
  return immutableCopy({ planet, dignity, combustion, combustionDetected, combustionCareerEffect: 'NOT_ASSESSED', shadbala, placement, lordship, careerRelevance: careerRelevanceFactor,
    dispositor: notAssessed(dispositor), aspects: notAssessed(aspects), conjunctions: notAssessed(conjunctions), factors,
    qualification: 'NOT_ASSESSED', coverage, provenance, diagnostics } satisfies PlanetStrengthQualificationResult);
}
