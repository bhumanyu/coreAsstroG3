import { DignityStatus, Planet, Sign, ShadbalaAggregationStatus, type PlanetaryStrength } from '../../../types';
import type { Factor, PlanetFactorKind, PlanetStrengthDiagnostic, PlanetStrengthFactor, PlanetStrengthProvenance, PlanetStrengthQualificationInput, PlanetStrengthQualificationResult } from './planetStrengthQualificationTypes';
import { RAHU_DIGNITY_CONVENTION } from './planetStrengthQualificationRules';
import { immutableCopy, planetSource } from './planetStrengthQualificationProvenance';

export function qualifyPlanetStrength(input: PlanetStrengthQualificationInput): PlanetStrengthQualificationResult {
  if (!input || typeof input.planet !== 'string' || !Object.values(Planet).includes(input.planet) ||
      !input.horoscope || typeof input.horoscope !== 'object' || Array.isArray(input.horoscope)) {
    throw new TypeError('qualifyPlanetStrength requires one Planet and one Horoscope');
  }
  const { planet, horoscope, careerRelevance } = input;
  const diagnostics: PlanetStrengthDiagnostic[] = [];
  const provenance: PlanetStrengthProvenance[] = [];
  const factors: PlanetStrengthFactor[] = [];
  const fact = horoscope.planetFacts?.[planet];
  const factPath = `Horoscope.planetFacts[${planet}]`;
  const factIdentity = !fact || fact.planet === planet;
  const matches = (identity: Planet | undefined) => identity === undefined || identity === planet;
  const validHouse = (house: unknown): house is number => typeof house === 'number' && Number.isInteger(house) && house >= 1 && house <= 12;
  const add = <T>(kind: PlanetFactorKind, path: string, value: T | undefined, identity = true, valid = true, partial = false): Factor<T> => {
    const status = !identity ? 'INVALID_SOURCE' : value === undefined ? 'UNAVAILABLE' : !valid ? 'INVALID_SOURCE' : partial ? 'PARTIAL' : 'AVAILABLE';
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
    factIdentity && matches(fact?.dignity?.planet),
    !recordedDignity || (Object.values(DignityStatus).includes(recordedDignity.status) &&
      (recordedDignity.sign === undefined || recordedDignity.sign === dignitySign) &&
      (!fact?.sign || !fact.position?.sign || fact.sign === fact.position.sign) && rahuConventionValid));
  const combustion = add('COMBUSTION', factPath + '.state.combustion', fact?.state?.combustion,
    factIdentity && matches(fact?.state?.planet) && (!fact?.state?.combustion || fact.state.combustion.planet === planet));
  const strength: PlanetaryStrength | undefined = horoscope.planetaryStrength?.planets?.[planet];
  const shadbala = add('SHADBALA', `Horoscope.planetaryStrength.planets[${planet}]`, strength,
    !strength || (strength.planet === planet && matches(strength.shadbala?.planet)),
    !strength || !!strength.shadbala && Object.values(ShadbalaAggregationStatus).includes(strength.shadbala.status),
    strength?.shadbala?.status !== ShadbalaAggregationStatus.COMPLETE);
  const sign = fact?.sign ?? fact?.position?.sign;
  const house = fact?.house ?? fact?.position?.house;
  const placement = add('PLACEMENT', factPath, sign !== undefined && validHouse(house) ? { sign, house } : undefined,
    factIdentity && matches(fact?.position?.planet),
    (!sign || Object.values(Sign).includes(sign)) &&
    (!fact?.sign || !fact.position?.sign || fact.sign === fact.position.sign) &&
    (fact?.house === undefined || fact.position?.house === undefined || fact.house === fact.position.house));
  const bhavas = horoscope.bhavaFacts ?? horoscope.bhavas;
  const rows = bhavas ? Object.entries(bhavas) : [];
  const validRows = rows.every(([key, row]) => row && validHouse(row.house) && String(row.house) === key && Object.values(Planet).includes(row.lord));
  const lordship = add('LORDSHIP', horoscope.bhavaFacts ? 'Horoscope.bhavaFacts' : 'Horoscope.bhavas',
    rows.length ? { houses: rows.filter(([, row]) => row?.lord === planet).map(([, row]) => row.house).sort((a,b) => a-b) } : undefined,
    true, validRows, rows.length !== 12);
  if (careerRelevance !== undefined) add('CAREER_RELEVANCE', 'CareerPlanetaryRelevance', careerRelevance, careerRelevance.planet === planet);
  const coverage = factors.some(f => f.status === 'INVALID_SOURCE') ? 'INVALID_SOURCE'
    : factors.every(f => f.status === 'AVAILABLE') ? 'FULL'
    : factors.some(f => f.status === 'AVAILABLE' || f.status === 'PARTIAL') ? 'PARTIAL' : 'UNAVAILABLE';
  return immutableCopy({ planet, dignity, combustion, shadbala, placement, lordship, factors,
    qualification: 'NOT_ASSESSED', coverage, provenance, diagnostics } satisfies PlanetStrengthQualificationResult);
}
