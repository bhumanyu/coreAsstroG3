import { describe, expect, it } from 'vitest';
import { DignityStatus, Planet, Sign, ShadbalaAggregationStatus, ShadbalaComponent, ShadbalaSubcomponent, StrengthComponentStatus, type Horoscope } from '../../../../types';
import { calculateDignity } from '../../../../engine/planetaryDignity';
import { analyzeHouseLordship } from '../../../../engine/houseLordship/houseLordship';
import { SIGNS_METADATA } from '../../../../data/astroData';
import type { CareerPlanetaryRelevance } from '../../careerPlanetaryRelevance';
import { JUPITER_COMBUSTION_SOURCE_RULE as JUPITER_SOURCE } from '../planetStrengthQualificationRules';
import { qualifyPlanetStrength } from '../planetStrengthQualification';

const components = Object.values(ShadbalaComponent).filter(c => c !== ShadbalaComponent.KALA_BALA).map(component => ({
  component, subcomponent: component as unknown as ShadbalaSubcomponent, status: StrengthComponentStatus.CALCULATED, value: 60
}));
const complete = {
  status: ShadbalaAggregationStatus.COMPLETE, totalShastiamsa: 420, totalRupa: 7,
  minimumRequirement: { requiredShastiamsa: 390, requiredRupa: 6.5 },
  ratioToMinimum: 1.0769, meetsMinimum: true, missingComponents: []
};
const chart = (shadbala: unknown, withDispositor = false): Horoscope => ({
  planetFacts: {
    JUPITER: { planet: Planet.JUPITER, sign: Sign.ARIES, house: 11,
      signMetadata: SIGNS_METADATA[Sign.ARIES], dignity: calculateDignity(Planet.JUPITER, Sign.ARIES, 10) },
    ...(withDispositor ? { MARS: { planet: Planet.MARS, dignity: { planet: Planet.MARS, status: DignityStatus.OWN_SIGN } } } : {})
  },
  houseLordship: analyzeHouseLordship(Sign.GEMINI),
  planetaryStrength: { planets: { JUPITER: { planet: Planet.JUPITER, shadbala,
    components, ...((shadbala as typeof complete)?.status === ShadbalaAggregationStatus.COMPLETE ? { completeKalaBala: 120 } : {}), evidence: [{ planet: Planet.JUPITER, ruleId: 'STHANA_TEST' }] } } }
} as unknown as Horoscope);

describe('FIX-11C Jupiter canonical strength', () => {
  it('retains complete aggregation, component evidence and D1 10th-lord-in-11th context', () => {
    const horoscope = chart(complete, true);
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope });
    expect(result.shadbala.status).toBe('AVAILABLE');
    expect(result.shadbala.value?.shadbala).toEqual(complete);
    expect(result.shadbala.value?.components).toEqual(components);
    expect(result.shadbala.value?.evidence).toEqual([{ planet: Planet.JUPITER, ruleId: 'STHANA_TEST' }]);
    expect(result.placement.value).toEqual({ sign: Sign.ARIES, house: 11, signLord: Planet.MARS });
    expect(result.lordship.value?.houses).toEqual([7, 10]);
    expect(result.dispositor.value?.planet).toBe(Planet.MARS);
    expect(result.dispositor.status).toBe('PARTIAL');
    expect(result.qualification).toBe('NOT_ASSESSED');
  });
  it('does not turn missing components into zero or invent a minimum', () => {
    const aggregation = { status: ShadbalaAggregationStatus.INCOMPLETE, missingComponents: ['KALA_BALA'] };
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: chart(aggregation) });
    expect(result.shadbala.status).toBe('PARTIAL');
    expect(result.shadbala.value?.shadbala).toEqual(aggregation);
    expect(result.shadbala.value?.shadbala.totalRupa).toBeUndefined();
    expect(result.dispositor).toEqual({ status: 'NOT_ASSESSED' });
    expect(result.aspects.status).toBe('NOT_ASSESSED');
    expect(result.conjunctions.status).toBe('NOT_ASSESSED');
  });
  it('rejects contradictory aggregation metadata without reconstructing totals', () => {
    const malformed = [
      { ...complete, missingComponents: ['KALA_BALA'] },
      { ...complete, meetsMinimum: false },
      { ...complete, isStrengthMet: false },
      { ...complete, minimumRequirement: undefined },
      { ...complete, totalShastiamsa: NaN },
      { status: ShadbalaAggregationStatus.INCOMPLETE, missingComponents: [] },
      { status: ShadbalaAggregationStatus.INCOMPLETE, missingComponents: ['DIG_BALA'] },
      { status: ShadbalaAggregationStatus.INCOMPLETE, missingComponents: ['KALA_BALA', 'KALA_BALA'] },
      { status: ShadbalaAggregationStatus.INCOMPLETE, missingComponents: ['KALA_BALA'], totalRupa: 0 }
    ];
    for (const shadbala of malformed) {
      expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: chart(shadbala) }).shadbala).toEqual({ status: 'INVALID_SOURCE' });
    }
    for (const change of [
      { components: components.slice(1) },
      { components: [...components, components[0]] },
      { components: components.map(c => ({ ...c, status: StrengthComponentStatus.NOT_IMPLEMENTED })) },
      { completeKalaBala: undefined },
      { evidence: [{ ruleId: 'missing-planet' }] }
    ]) {
      const horoscope = chart(complete);
      Object.assign(horoscope.planetaryStrength.planets.JUPITER, change);
      expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope }).shadbala).toEqual({ status: 'INVALID_SOURCE' });
    }
    // A producer total is not rebuilt from component values.
    const differentTotal = { ...complete, totalShastiamsa: 421 };
    expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: chart(differentTotal) }).shadbala.value?.shadbala).toEqual(differentTotal);
  });
  it('keeps core completeness independent of absent or invalid optional context', () => {
    const horoscope = chart(complete);
    Object.assign(horoscope.planetFacts.JUPITER, { state: { planet: Planet.JUPITER, combustion: {
      planet: Planet.JUPITER, category: 'NOT_COMBUST', separationDegrees: 20, retrograde: false,
      appliedOrbDegrees: 11, deepOrbDegrees: 3, ruleVersion: JUPITER_SOURCE.ruleVersion, provenance: JUPITER_SOURCE.provenance
    } } });
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope });
    expect(result.coverage).toEqual({ core: 'FULL', contextual: 'UNAVAILABLE', provenance: 'FULL' });
    const invalid = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope,
      careerRelevance: { planet: Planet.RAHU } as CareerPlanetaryRelevance });
    expect(invalid.coverage).toEqual({ core: 'FULL', contextual: 'INVALID_SOURCE', provenance: 'INVALID_SOURCE' });
    expect(invalid.shadbala).toEqual(result.shadbala);
  });
  it('ignores unrelated D10 context and rejects cross-planet component evidence', () => {
    const horoscope = chart(complete);
    const result = qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope });
    const conflictingD10 = { ...horoscope, charts: { D10: { planets: { JUPITER: { house: 8 } } } } };
    expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope: conflictingD10 })).toEqual(result);
    horoscope.planetaryStrength.planets.JUPITER.evidence = [{ planet: Planet.RAHU, ruleId: 'wrong' }];
    expect(qualifyPlanetStrength({ planet: Planet.JUPITER, horoscope }).shadbala.status).toBe('INVALID_SOURCE');
  });
});
