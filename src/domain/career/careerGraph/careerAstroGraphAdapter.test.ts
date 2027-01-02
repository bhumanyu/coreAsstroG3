import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS, BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { detectCareerHouseRelationships } from '../careerHouseRelationship';
import { resolveCareerStructuralReasoningFromRelationships } from '../careerStructuralReasoning';
import { buildCareerStructuralReasoning, createCareerHouseRelationshipContextFromHoroscope } from '../careerStructuralReasoningIntegration';
import { buildCareerAstroGraph, buildCareerGraphFactsFromStructural } from './index';

describe('C4 directed aspect graph provenance', () => {
  for (const type of ['LORD_ASPECT', 'HOUSE_ASPECT'] as const) {
    it.each([
      [true, false],
      [false, true],
      [true, true],
      [false, false]
    ])('preserves exactly the %s / %s source directions for ' + type, (forward, reverse) => {
      const relationships = detectCareerHouseRelationships({
        getHouseLord: house => house === 6 ? Planet.SATURN : Planet.MARS,
        getHouseOccupants: () => [],
        getPlanetHouse: planet => planet === Planet.SATURN ? 1 : 2,
        lordAspectsLord: (source, target) => type === 'LORD_ASPECT' &&
          (source === Planet.SATURN && target === Planet.MARS ? forward : reverse),
        lordAspectsHouse: (source, target) => type === 'HOUSE_ASPECT' &&
          (source === Planet.SATURN && target === 10 ? forward : reverse)
      }, 6, 10);
      const structural = resolveCareerStructuralReasoningFromRelationships(relationships);
      const facts = buildCareerGraphFactsFromStructural(structural);
      const graph = buildCareerAstroGraph({ facts });
      const expected = [
        ...(forward ? [`ASPECTS:PLANET:SATURN→${type === 'LORD_ASPECT' ? 'PLANET:MARS' : 'HOUSE:10'}`] : []),
        ...(reverse ? [`ASPECTS:PLANET:MARS→${type === 'LORD_ASPECT' ? 'PLANET:SATURN' : 'HOUSE:6'}`] : [])
      ].sort();
      const aspects = graph.edges.filter(edge => edge.type === 'ASPECTS');
      expect(aspects.map(edge => edge.identityKey).sort()).toEqual(expected);
      for (const edge of aspects) {
        expect(edge.provenance.sourceIds.length).toBeGreaterThan(0);
        expect(edge.provenance.sourceIds.every(id => structural.evidence.some(e => e.id === id && e.relationship.type === type))).toBe(true);
      }
      // Reversing graph input order preserves edge identities and provenance.
      expect(buildCareerAstroGraph({ facts: [...facts].reverse() })).toEqual(graph);
    });

    it('does not fabricate a directed edge for a legacy undirected ' + type + ' row', () => {
      const structural = resolveCareerStructuralReasoningFromRelationships([{
        type, houseA: 6, houseB: 10, lordA: Planet.SATURN, lordB: Planet.MARS,
        lordAHouse: 1, lordBHouse: 2, reason: 'Undirected legacy row.'
      }]);
      expect(structural.evidence.length).toBeGreaterThan(0);
      expect(buildCareerGraphFactsFromStructural(structural)).toEqual([]);
    });
  }

  it.each([CANONICAL_BIRTH_DETAILS, BOKARO_BIRTH_DETAILS])('grounds every aspect and every provenance owner in the original C4 predicates', birth => {
    const horoscope = calculateHoroscope(birth);
    const context = createCareerHouseRelationshipContextFromHoroscope(horoscope);
    const structural = buildCareerStructuralReasoning({ horoscope });
    const graph = buildCareerAstroGraph({ facts: buildCareerGraphFactsFromStructural(structural) });
    const expected = new Map<string, Set<string>>();
    for (const { id, relationship: r } of structural.evidence) {
      if (!r.lordA || !r.lordB || (r.type !== 'HOUSE_ASPECT' && r.type !== 'LORD_ASPECT')) continue;
      const add = (source: Planet, target: number | Planet) => {
        const house = typeof target === 'number';
        const actual = house ? context.lordAspectsHouse(source, target) : context.lordAspectsLord(source, target);
        if (!actual) return;
        const key = `ASPECTS:PLANET:${source}→${house ? 'HOUSE' : 'PLANET'}:${target}`;
        if (!expected.has(key)) expected.set(key, new Set());
        expected.get(key)!.add(id);
      };
      add(r.lordA, r.type === 'HOUSE_ASPECT' ? r.houseB : r.lordB);
      add(r.lordB, r.type === 'HOUSE_ASPECT' ? r.houseA : r.lordA);
    }
    const actual = graph.edges.filter(edge => edge.type === 'ASPECTS');
    expect(actual.length).toBeGreaterThan(0);
    expect(actual.map(e => e.identityKey).sort()).toEqual([...expected.keys()].sort());
    for (const edge of actual) {
      expect([...edge.provenance.sourceIds].sort()).toEqual([...expected.get(edge.identityKey)!].sort());
    }
  });
});
