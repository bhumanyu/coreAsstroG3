import { describe, expect, it } from 'vitest';
import { Planet } from '../../types';
import type { CareerHouseRelationship } from './careerHouseRelationship';
import { combineCareerLordDirections, resolveQualifiedRelationshipEffect } from './careerRelationshipRules';
import { interpretCareerHouseRelationships, requalifyCareerHouseRelationshipSemantics } from './careerHouseRelationshipSemantics';
import { resolveCareerLordQualification, type CareerPlanetaryConditionResult } from './careerPlanetaryCondition';
import { resolveCareerStructuralReasoning } from './careerStructuralReasoning';
import { buildCareerLordRelationships } from './careerLordRelationshipIntegration';

type Direction = 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL';
function relationship(houseB: number, houseA = 10): CareerHouseRelationship {
  return { type: 'EXCHANGE', houseA, houseB, lordA: Planet.MERCURY, lordB: Planet.VENUS, reason: 'Synthetic relationship' };
}
function condition(planet: Planet, direction: Direction, assessment: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' = 'FULL'): CareerPlanetaryConditionResult {
  return {
    planet, relevance: 'PRIMARY', condition: 'MODERATE', dignity: 'NEUTRAL_SIGN',
    affliction: 'UNAVAILABLE', motion: 'DIRECT', combustion: 'NOT_COMBUST',
    positiveFactors: direction === 'SUPPORT' || direction === 'MIXED' ? [{ type: 'DIGNITY', effect: 'SUPPORT', statement: 'Support' }] : [],
    negativeFactors: direction === 'CHALLENGE' || direction === 'MIXED' ? [{ type: 'COMBUSTION', effect: 'CHALLENGE', statement: 'Challenge' }] : [],
    relatedPlanets: [], conditional: true, assessment, statement: 'Synthetic condition'
  } as CareerPlanetaryConditionResult;
}
function qualify(houseB: number, a: Direction, b: Direction, assessment: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' = 'FULL', houseA = 10) {
  return resolveQualifiedRelationshipEffect(relationship(houseB, houseA),
    resolveCareerLordQualification(condition(Planet.MERCURY, a, assessment)),
    resolveCareerLordQualification(condition(Planet.VENUS, b)));
}
describe('approved qualification matrix', () => {
  const directions: Direction[] = ['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL'];
  const matrix: Direction[][] = [
    ['SUPPORT','MIXED','MIXED','SUPPORT'],
    ['MIXED','CHALLENGE','MIXED','CHALLENGE'],
    ['MIXED','MIXED','MIXED','MIXED'],
    ['SUPPORT','CHALLENGE','MIXED','NEUTRAL']
  ];
  it('resolves all sixteen ordered lord pairs', () => {
    directions.forEach((a,i) => directions.forEach((b,j) => expect(combineCareerLordDirections(a,b)).toBe(matrix[i][j])));
  });
  it('preserves mixed conditions', () => {
    expect(resolveCareerLordQualification(condition(Planet.MERCURY,'MIXED'))?.direction).toBe('MIXED');
  });
  it('qualifies supporting and challenging bases without erasing either', () => {
    expect(qualify(8,'SUPPORT','SUPPORT')).toMatchObject({ baseEffect: 'CHALLENGE', effect: 'MIXED', qualificationStatus: 'QUALIFIED' });
    expect(qualify(8,'CHALLENGE','CHALLENGE').effect).toBe('CHALLENGE');
    expect(qualify(11,'SUPPORT','SUPPORT').effect).toBe('SUPPORT');
    expect(qualify(11,'CHALLENGE','NEUTRAL').effect).toBe('MIXED');
    expect(qualify(11,'NEUTRAL','CHALLENGE').effect).toBe('MIXED');
    expect(qualify(11,'SUPPORT','CHALLENGE').effect).toBe('MIXED');
    expect(qualify(11,'CHALLENGE','SUPPORT').effect).toBe('MIXED');
    expect(qualify(7,'SUPPORT','SUPPORT').effect).toBe('SUPPORT');
    expect(qualify(12,'SUPPORT','SUPPORT').effect).toBe('MIXED');
    expect(qualify(9,'SUPPORT','SUPPORT').effect).toBe('NEUTRAL');
  });
  it('preserves partial and available-lord indications without confident structural weight', () => {
    expect(qualify(11,'CHALLENGE','NEUTRAL','PARTIAL')).toMatchObject({ effect: 'MIXED', qualificationStatus: 'PARTIALLY_QUALIFIED' });
    expect(qualify(11,'SUPPORT','NEUTRAL','PARTIAL')).toMatchObject({ effect: 'SUPPORT', qualificationStatus: 'PARTIALLY_QUALIFIED' });
    expect(qualify(11,'MIXED','NEUTRAL','PARTIAL')).toMatchObject({ effect: 'MIXED', qualificationStatus: 'PARTIALLY_QUALIFIED' });
    expect(qualify(11,'NEUTRAL','NEUTRAL','PARTIAL')).toMatchObject({ effect: 'NEUTRAL', qualificationStatus: 'PARTIALLY_QUALIFIED' });
    expect(qualify(11,'CHALLENGE','SUPPORT','UNAVAILABLE')).toMatchObject({ effect: 'SUPPORT', qualificationStatus: 'UNQUALIFIED' });
    const initial = interpretCareerHouseRelationships([relationship(11)]);
    const partial = requalifyCareerHouseRelationshipSemantics(initial,[condition(Planet.MERCURY,'CHALLENGE','PARTIAL'),condition(Planet.VENUS,'SUPPORT')]);
    const c4 = resolveCareerStructuralReasoning(partial);
    expect(c4.primarySupport).toBe(0);
    expect(c4.primaryChallenge).toBe(0);
    expect(c4.conflicts).toEqual([]);
    expect(resolveCareerStructuralReasoning(initial).evidence[0].id).toBe(c4.evidence[0].id);
  });
  it('keeps sixth-house facets distinct, mixed and correlated through C7', () => {
    const initial = interpretCareerHouseRelationships([relationship(6)]);
    const qualified = requalifyCareerHouseRelationshipSemantics(initial,[condition(Planet.MERCURY,'SUPPORT'),condition(Planet.VENUS,'CHALLENGE')]);
    const c4 = resolveCareerStructuralReasoning(qualified);
    expect(c4.evidence.map(e=>e.semantic.effect)).toEqual(['MIXED','MIXED']);
    expect(c4.evidence.map(e=>e.semantic.qualificationStatus)).toEqual(['QUALIFIED','QUALIFIED']);
    expect(c4.primarySupport + c4.primaryChallenge).toBe(3);
    expect(new Set(c4.evidence.map(e=>e.id)).size).toBe(2);
    expect(c4.evidence.map(e=>e.id)).toEqual(resolveCareerStructuralReasoning(initial).evidence.map(e=>e.id));
    const c7 = buildCareerLordRelationships({ structural: c4 });
    expect(new Set(c7.map(e=>e.occurrenceId)).size).toBe(2);
    for (const row of c7) {
      const source = c4.evidence.find(e=>e.id===row.sourceOccurrenceId)!;
      expect(row).toMatchObject({ effect: 'MIXED', relevance: source.semantic.relevance, facet: source.semantic.facet, qualificationStatus: 'QUALIFIED' });
      expect(row.statement).toContain('Effect: MIXED');
    }
  });
  it('preserves secondary contextual neutrality in every layer', () => {
    const initial = interpretCareerHouseRelationships([relationship(1,7)]);
    const qualified = requalifyCareerHouseRelationshipSemantics(initial,[condition(Planet.MERCURY,'CHALLENGE'),condition(Planet.VENUS,'SUPPORT')]);
    const c4 = resolveCareerStructuralReasoning(qualified);
    expect(c4.evidence[0]).toMatchObject({ direction: 'NEUTRAL', semantic: { relevance: 'NEUTRAL', effect: 'NEUTRAL', facet: 'CONTEXT' } });
    expect(buildCareerLordRelationships({ structural: c4 })[0]).toMatchObject({ relevance: 'NEUTRAL', effect: 'NEUTRAL', facet: 'CONTEXT' });
  });
});
