import { describe, expect, it } from 'vitest';
import { Planet } from '../../types';
import { careerHouseRelationshipKey } from './careerHouseRelationship';
import type { CareerHouseRelationship } from './careerHouseRelationship';
import { combineCareerLordDirections, resolveQualifiedRelationshipEffect } from './careerRelationshipRules';
import { interpretCareerHouseRelationships, requalifyCareerHouseRelationshipSemantics } from './careerHouseRelationshipSemantics';
import { resolveCareerLordQualification, type CareerPlanetaryConditionResult } from './careerPlanetaryCondition';
import { toDomainEvidence, toCanonicalCareerStructuralEvidence } from './careerStructuralReasoningIntegration';
import { resolveExplicitNatalRoots } from './careerDasha/careerDashaEvidenceProvenance';
import { buildCanonicalEvidence } from './careerDasha/careerDashaIntegration';
import type { CareerDashaActivation, CareerDashaActivationHierarchy } from './careerDasha/careerDashaActivationTypes';
import { EMPTY_CAREER_NATAL_ANALYSIS } from './careerNatalAnalysis';
import { classifyReasoningEvidence } from '../reasoning/reasoningHierarchy';
import { deduplicateReasoningEvidence } from '../reasoning/deduplicateEvidence';
import { resolveCareerStructuralReasoning, careerStructuralSemanticKey, careerStructuralCorrelationKey } from './careerStructuralReasoning';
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
    expect(qualify(11,'CHALLENGE','SUPPORT','UNAVAILABLE')).toMatchObject({ effect: 'NEUTRAL', qualificationStatus: 'UNQUALIFIED' });
    const initial = interpretCareerHouseRelationships([relationship(11)]);
    const partial = requalifyCareerHouseRelationshipSemantics(initial,[condition(Planet.MERCURY,'CHALLENGE','PARTIAL'),condition(Planet.VENUS,'SUPPORT')]);
    const c4 = resolveCareerStructuralReasoning(partial);
    expect(c4.primarySupport).toBe(0);
    expect(c4.primaryChallenge).toBe(0);
    expect(c4.conflicts).toEqual([]);
    expect(toDomainEvidence(c4).every(row => row.polarity === 'NEUTRAL')).toBe(true);
    expect(buildCareerLordRelationships({ structural: c4 })[0].statement).toContain('not established');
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
    const domain = toDomainEvidence(c4);
    expect(domain).toHaveLength(4);
    expect(new Set(domain.map(row => row.identityKey)).size).toBe(1);
    expect(new Set(domain.map(row => row.id)).size).toBe(4);
    expect(domain.every(row => row.statement.includes('independent facet qualification deferred'))).toBe(true);
    const weighted = classifyReasoningEvidence(domain);
    const canonical = deduplicateReasoningEvidence(weighted);
    expect(canonical).toHaveLength(1);
    expect(canonical[0].sourceIds).toHaveLength(4);
    expect(canonical[0].weight).toBe(Math.max(...weighted.map(row => row.weight)));
    const c7 = buildCareerLordRelationships({ structural: c4 });
    expect(new Set(c7.map(e=>e.occurrenceId)).size).toBe(2);
    for (const row of c7) {
      const source = c4.evidence.find(e=>e.id===row.sourceOccurrenceId)!;
      expect(row).toMatchObject({ effect: 'MIXED', relevance: source.semantic.relevance, facet: source.semantic.facet, qualificationStatus: 'QUALIFIED' });
      expect(row.statement).toContain('Effect: MIXED');
    }
  });
  it.each([[7,1],[7,9],[9,1],[3,5]])('preserves secondary contextual neutrality for %i–%i', (a,b) => {
    const initial = interpretCareerHouseRelationships([relationship(b,a)]);
    expect(initial[0]).toMatchObject({ conditional: false, facet: 'CONTEXT' });
    const qualified = requalifyCareerHouseRelationshipSemantics(initial,[condition(Planet.MERCURY,'CHALLENGE'),condition(Planet.VENUS,'SUPPORT')]);
    const c4 = resolveCareerStructuralReasoning(qualified);
    expect(c4.evidence[0]).toMatchObject({ direction: 'NEUTRAL', semantic: { relevance: 'NEUTRAL', effect: 'NEUTRAL', facet: 'CONTEXT' } });
    expect(buildCareerLordRelationships({ structural: c4 })[0]).toMatchObject({ relevance: 'NEUTRAL', effect: 'NEUTRAL', facet: 'CONTEXT' });
  });
});

describe('qualification authority and stable occurrence identity', () => {
  it('does not infer assessment from factors', () => {
    const { assessment: _assessment, ...missing } = condition(Planet.MERCURY,'MIXED');
    expect(resolveCareerLordQualification(missing)?.qualificationStatus).toBe('UNQUALIFIED');
  });
  it('pins base policy for dedicated pairs and assessed neutral conditions', () => {
    for (const house of [8,12]) {
      expect(qualify(house,'NEUTRAL','NEUTRAL').effect).toBe('CHALLENGE');
      expect(qualify(house,'SUPPORT','SUPPORT').effect).toBe('MIXED');
    }
    for (const house of [7,11]) {
      expect(qualify(house,'NEUTRAL','NEUTRAL').effect).toBe('SUPPORT');
      expect(qualify(house,'CHALLENGE','CHALLENGE').effect).toBe('MIXED');
    }
    expect(qualify(8,'SUPPORT','SUPPORT','FULL',6).effect).toBe('MIXED');
  });
  it('keeps stable keys across status changes and distinct facets', () => {
    const [employment, adversity] = interpretCareerHouseRelationships([relationship(6)]);
    expect(careerStructuralSemanticKey(employment)).not.toBe(careerStructuralSemanticKey(adversity));
    expect(careerStructuralSemanticKey(employment)).toBe(careerStructuralSemanticKey({...employment, qualificationStatus:'QUALIFIED'}));
    const c4 = resolveCareerStructuralReasoning([employment, adversity]);
    expect(careerStructuralCorrelationKey({...c4.evidence[0], id:'opaque:id'})).toBe(careerStructuralCorrelationKey(c4.evidence[1]));
  });
  it('retains contradictory semantic versions without confident votes or duplicate canonical IDs', () => {
    const [base] = interpretCareerHouseRelationships([relationship(11)]);
    const support = {...base, effect:'SUPPORT' as const, qualificationStatus:'QUALIFIED' as const};
    const challenge = {...support, effect:'CHALLENGE' as const};
    const result = resolveCareerStructuralReasoning([support, challenge]);
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].conflictingSemantics?.map(row => row.effect).sort()).toEqual(['CHALLENGE','SUPPORT']);
    expect(result.evidence[0].semantic.qualificationStatus).toBe('UNQUALIFIED');
    expect(result.primarySupport + result.primaryChallenge).toBe(0);
    expect(toDomainEvidence(result)).toEqual([]);
  });
  it('keeps conjunction/aspect facets and conflicting qualification states distinct', () => {
    const [employment, adversity] = interpretCareerHouseRelationships([{...relationship(6), type:'LORD_CONJUNCTION'}]);
    const aspect = {...employment, relationship:{...employment.relationship, type:'LORD_ASPECT' as const}, relationshipType:'LORD_ASPECT' as const, qualificationStatus:'PARTIALLY_QUALIFIED' as const};
    const result = resolveCareerStructuralReasoning([employment, adversity, aspect]);
    expect(result.evidence).toHaveLength(3);
    expect(result.evidence.map(row => row.semantic.qualificationStatus)).toContain('PARTIALLY_QUALIFIED');
    expect(new Set(result.evidence.map(row => row.semantic.facet)).size).toBe(2);
  });
});

describe('one occurrence per structural relationship and facet', () => {
  it.each(['COMMON_LORD','LORD_ASPECT','LORD_IN_HOUSE','EXCHANGE','LORD_CONJUNCTION','HOUSE_ASPECT'] as const)('preserves every sixth-house facet for %s across requalification', type => {
    const relationships = Array.from({length: 12}, (_,i)=>i+1).filter(h=>h!==6)
      .flatMap(h=>[{...relationship(h,6),type},{...relationship(6,h),type}]);
    for (const rel of relationships) {
      const initial = interpretCareerHouseRelationships([rel,rel]);
      const before = resolveCareerStructuralReasoning(initial);
      const after = resolveCareerStructuralReasoning(requalifyCareerHouseRelationshipSemantics(initial,[
        condition(Planet.MERCURY,'SUPPORT'),condition(Planet.VENUS,'CHALLENGE')
      ]));
      expect(before.evidence).toHaveLength(2);
      expect(after.evidence.map(row=>row.semantic.facet).sort()).toEqual(['ADVERSITY_DISPUTE','EMPLOYMENT_SERVICE']);
      expect(new Set(after.evidence.map(row=>row.id)).size).toBe(2);
      expect(new Set(after.evidence.map(careerStructuralCorrelationKey)).size).toBe(1);
      expect(after.evidence.map(row=>row.id).sort()).toEqual(before.evidence.map(row=>row.id).sort());
      const domain = toDomainEvidence(after);
      expect(domain.some(row=>row.id.includes(':EMPLOYMENT_SERVICE'))).toBe(true);
      expect(domain.some(row=>row.id.includes(':ADVERSITY_DISPUTE'))).toBe(true);
      expect(deduplicateReasoningEvidence(classifyReasoningEvidence(domain))).toHaveLength(1);
    }
  });
  it('counts duplicate qualified primary relationships once, retaining both sixth-house views', () => {
    const input = interpretCareerHouseRelationships([relationship(6),relationship(6)]);
    const result = resolveCareerStructuralReasoning(requalifyCareerHouseRelationshipSemantics(input,[
      condition(Planet.MERCURY,'SUPPORT'),condition(Planet.VENUS,'CHALLENGE')
    ]));
    expect(result.evidence).toHaveLength(2);
    expect(result.primarySupport + result.primaryChallenge).toBe(3);
  });
  it('keeps exactly one CONTEXT record per secondary pair', () => {
    const houses = [1,3,5,7,9];
    const pairs = houses.flatMap((a,i)=>houses.slice(i+1).map(b=>relationship(b,a)));
    const result = resolveCareerStructuralReasoning(interpretCareerHouseRelationships([...pairs,...pairs]));
    expect(result.evidence).toHaveLength(pairs.length);
    expect(result.evidence.every(row=>row.semantic.facet==='CONTEXT' && row.direction==='NEUTRAL')).toBe(true);
    expect(new Set(result.evidence.map(row=>careerHouseRelationshipKey(row.relationship)+':'+row.semantic.facet)).size).toBe(pairs.length);
  });
});

describe('mixed C4 source lineage', () => {
  it('retains stable occurrence IDs across qualification and effect changes', () => {
    const initial = interpretCareerHouseRelationships([relationship(8)]);
    const before = resolveCareerStructuralReasoning(initial);
    const after = resolveCareerStructuralReasoning(requalifyCareerHouseRelationshipSemantics(initial, [
      condition(Planet.MERCURY,'SUPPORT'), condition(Planet.VENUS,'SUPPORT')
    ]));
    expect(before.evidence[0].semantic.qualificationStatus).toBe('UNQUALIFIED');
    expect(after.evidence[0].semantic.qualificationStatus).toBe('QUALIFIED');
    expect(after.evidence[0].semantic.effect).toBe('MIXED');
    expect(after.evidence[0].id).toBe(before.evidence[0].id);
    expect(after.evidence[0].id).toBe('CAREER_STRUCTURAL:' + careerHouseRelationshipKey(initial[0].relationship) + ':CAREER');
  });

  it('preserves the explicit C4 owner through a MIXED MD root without changing activation rules', () => {
    const structural = resolveCareerStructuralReasoning(requalifyCareerHouseRelationshipSemantics(
      interpretCareerHouseRelationships([relationship(8)]),
      [condition(Planet.MERCURY,'SUPPORT'), condition(Planet.VENUS,'SUPPORT')]
    ));
    const source = structural.evidence[0];
    expect(source.direction).toBe('MIXED');
    const projected = toDomainEvidence(structural);
    expect(projected).toHaveLength(2);
    expect(projected.every(row => row.sourceRecordId === source.id)).toBe(true);
    const evidence = toCanonicalCareerStructuralEvidence(structural);
    expect(evidence).toHaveLength(1);
    const owner = evidence[0];
    expect(owner.sourceIds).toEqual(expect.arrayContaining([source.id, ...projected.map(row=>row.id)]));
    expect(owner.weight).toBe(Math.max(...classifyReasoningEvidence(projected).map(row=>row.weight)));
    const natal = { ...EMPTY_CAREER_NATAL_ANALYSIS, structural, evidence };
    // Scoped activation/linkage fixture: this tests provenance assembly, not astrology or activation eligibility.
    const md: CareerDashaActivation = {
      level:'MD', planet:Planet.MERCURY, role:'PRIMARY_DRIVER', effect:'ACTIVATES',
      direction:'SUPPORT', strength:'STRONG', statement:'Synthetic MD', evidence:[],
      active: true, activatedPromiseEvidenceIds: [], challengedPromiseEvidenceIds: [],
      expressionEvidenceIds: []
    };
    const hierarchy = {
      md, ad:{...md,level:'AD'}, pd:{...md,level:'PD'},
      linkageAssessments:[{level:'MD',planet:Planet.MERCURY,evidence:[{
        source:'C4',kind:'RELATIONSHIP',sourceOccurrenceId:source.id,
        relatedPlanet:Planet.VENUS,relationshipHouses:[10,8]
      }]}]
    } as unknown as CareerDashaActivationHierarchy;
    const roots = resolveExplicitNatalRoots(hierarchy,natal,'MD',md);
    expect(roots.ids).toEqual([owner.identityKey]);
    expect(roots.diagnostics).not.toContain('C9_ROOT_C4_OWNER_UNSUPPORTED');
    const canonical = buildCanonicalEvidence(hierarchy,natal,new Set(['AD','PD'] as const));
    expect(canonical[0].provenance.natalRootIds).toEqual([owner.identityKey]);
    expect(resolveExplicitNatalRoots(hierarchy,{...natal,evidence:[owner,owner]},'MD',md).ids).toEqual([]);
    expect(resolveExplicitNatalRoots(hierarchy,{...natal,structural:{...structural,evidence:[source,source]}},'MD',md).ids).toEqual([]);
  });
});
