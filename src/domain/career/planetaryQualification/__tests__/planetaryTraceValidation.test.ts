import { describe, expect, it } from 'vitest';
import { AspectType, Planet, Sign, type Horoscope } from '../../../../types';
import type { PlanetaryInfluenceTrace } from '../../../../engine/planetaryInfluence/planetaryInfluenceTrace';
import { qualifyPlanetStrengthWithTrace } from '../planetStrengthQualification';

const planet = Planet.JUPITER;
const horoscope = { planetFacts: {
  JUPITER: { planet, house: 11, sign: Sign.ARIES },
  MARS: { planet: Planet.MARS, house: 11, sign: Sign.ARIES },
  SATURN: { planet: Planet.SATURN, house: 5, sign: Sign.LIBRA }
} } as unknown as Horoscope;
const aspect = { sourcePlanet: Planet.SATURN, targetPlanet: planet, aspectType: AspectType.FULL_7TH,
  occurrenceId: 'test:aspect', sourceNature: 'NATURAL_MALEFIC', geometricValidation: 'PRODUCER_ASSERTED' };
const coLocated = { planet: Planet.MARS, house: 11, sign: Sign.ARIES };
const relationship = { relationship: 'CONJUNCTION', planets: [planet, Planet.MARS], ruleId: 'TEST',
  producerNamespace: 'HOROSCOPE_YOGA_EVIDENCE', identityStatus: 'PRODUCER_ID', producerEvidenceId: 'test:relationship' };
const available = { status: 'AVAILABLE', producerStatus: 'COMPLETE' };
const env = { beneficAspectSources: [], maleficAspectSources: [aspect], mixedAspectSources: [],
  unassessedAspectSources: [], coLocatedPlanets: [coLocated] };
const structural = { relationshipEvidence: [relationship] };
const factors = { aspectSources: available, relationships: available, coLocationByHouseSign: available };
const trace = { planet, environmentalInfluence: env, structuralRelationships: structural, evidenceAvailability: { factors } };
const qualify = (input: unknown) => qualifyPlanetStrengthWithTrace({ planet, horoscope }, input as PlanetaryInfluenceTrace);

describe('FIX11-R2 trace validation', () => {
  it('retains valid trace rows exactly', () => {
    const result = qualify(trace);
    expect(result.aspects.value).toEqual([aspect]);
    expect(result.conjunctions.value).toEqual({ coLocatedPlanets: [coLocated], relationships: [relationship] });
    expect(result.coverage.provenance).toBe('FULL');
  });
  it.each([
    ['duplicate aspect record', { ...env, maleficAspectSources: [aspect, aspect] }],
    ['duplicate pair with distinct ID', { ...env, maleficAspectSources: [aspect, { ...aspect, occurrenceId: 'other' }] }],
    ['wrong aspect target', { ...env, maleficAspectSources: [{ ...aspect, targetPlanet: Planet.RAHU }] }],
    ['invalid source', { ...env, maleficAspectSources: [{ ...aspect, sourcePlanet: 'UNKNOWN' }] }],
    ['contradictory nature for same pair', { ...env, beneficAspectSources: [{ ...aspect, sourceNature: 'NATURAL_BENEFIC', occurrenceId: 'other' }] }],
    ['missing aspect array', { ...env, mixedAspectSources: undefined }]
  ])('rejects %s without affecting core', (_label, environmentalInfluence) => {
    const result = qualify({ ...trace, environmentalInfluence });
    expect(result.aspects).toEqual({ status: 'INVALID_SOURCE' });
    expect(result.coverage.core).toBe(qualify(trace).coverage.core);
    expect(result.coverage.provenance).toBe('INVALID_SOURCE');
  });
  it.each([
    ['co-location source mismatch', { ...trace, environmentalInfluence: { ...env, coLocatedPlanets: [{ ...coLocated, planet: Planet.SATURN }] } }],
    ['duplicate co-location', { ...trace, environmentalInfluence: { ...env, coLocatedPlanets: [coLocated, coLocated] } }],
    ['missing co-location array', { ...trace, environmentalInfluence: { ...env, coLocatedPlanets: undefined } }],
    ['wrong trace planet', { ...trace, planet: Planet.RAHU }],
    ['missing relationship array', { ...trace, structuralRelationships: {} }],
    ['wrong conjunction member', { ...trace, structuralRelationships: { relationshipEvidence: [{ ...relationship, planets: [Planet.SUN, Planet.MARS] }] } }],
    ['invalid conjunction planet', { ...trace, structuralRelationships: { relationshipEvidence: [{ ...relationship, planets: [planet, 'UNKNOWN'] }] } }],
    ['duplicate conjunction member', { ...trace, structuralRelationships: { relationshipEvidence: [{ ...relationship, planets: [planet, planet] }] } }]
  ])('rejects %s', (_label, input) => {
    const result = qualify(input);
    expect(result.conjunctions).toEqual({ status: 'INVALID_SOURCE' });
    expect(result.coverage.provenance).toBe('INVALID_SOURCE');
  });
  it.each(['aspectSources', 'relationships', 'coLocationByHouseSign'] as const)('withholds %s from a partial producer', key => {
    for (const incomplete of [{ status: 'PARTIAL' }, { status: 'AVAILABLE', producerStatus: 'PARTIAL' }]) {
      const result = qualify({ ...trace, evidenceAvailability: { factors: { ...factors, [key]: incomplete } } });
      expect(key === 'aspectSources' ? result.aspects : result.conjunctions).toEqual({ status: 'NOT_ASSESSED' });
      expect(result.coverage.provenance).toBe('PARTIAL');
      expect(result.coverage.core).toBe(qualify(trace).coverage.core);
    }
  });
  it('does not downgrade provenance merely because optional sources are absent', () => {
    const result = qualify({ ...trace, evidenceAvailability: { factors: {
      aspectSources: { status: 'UNAVAILABLE' }, relationships: { status: 'UNAVAILABLE' }, coLocationByHouseSign: { status: 'UNAVAILABLE' }
    } } });
    expect(result.aspects).toEqual({ status: 'NOT_ASSESSED' });
    expect(result.conjunctions).toEqual({ status: 'NOT_ASSESSED' });
    expect(result.coverage.provenance).toBe('FULL');
  });
});
