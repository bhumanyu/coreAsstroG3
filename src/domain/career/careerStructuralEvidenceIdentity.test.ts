import { describe, expect, it } from 'vitest';
import { Planet } from '../../types';
import { resolveCareerStructuralReasoning } from './careerStructuralReasoning';
import { interpretCareerHouseRelationships, requalifyCareerHouseRelationshipSemantics } from './careerHouseRelationshipSemantics';
import type { CareerPlanetaryConditionResult } from './careerPlanetaryCondition';

import {
  buildCareerStructuralReasoning,
  toDomainEvidence
} from './careerStructuralReasoningIntegration';

import {
  MIXED_STRUCTURAL_CHART
} from './__fixtures__/structural/mixedStructuralChart.fixture';

import {
  classifyReasoningEvidence
} from '../reasoning/reasoningHierarchy';

import {
  deduplicateReasoningEvidence
} from '../reasoning/deduplicateEvidence';

// These tests exercise polarity projection of an individually qualified MIXED
// relationship, not an aggregate mixed chart or pre-C6 unqualified semantics.
function qualifiedMixedStructuralReasoning() {
  const semantics = interpretCareerHouseRelationships([{
    type: 'EXCHANGE', houseA: 10, houseB: 8,
    lordA: Planet.MERCURY, lordB: Planet.VENUS, reason: 'Synthetic qualified exchange.'
  }]);
  const conditions = [Planet.MERCURY, Planet.VENUS].map(planet => ({
    planet, relevance: 'PRIMARY', condition: 'STRONG', dignity: 'OWN_SIGN',
    affliction: 'NONE', motion: 'DIRECT', combustion: 'NOT_COMBUST',
    positiveFactors: [{ type: 'DIGNITY', effect: 'SUPPORT', statement: 'Own sign.' }],
    negativeFactors: [], relatedPlanets: [], conditional: false,
    assessment: 'FULL', statement: 'Fully assessed synthetic condition.'
  } as CareerPlanetaryConditionResult));
  return resolveCareerStructuralReasoning(requalifyCareerHouseRelationshipSemantics(semantics, conditions));
}

describe('C4 MIXED evidence identity contract', () => {
  it('does not promote unqualified chart relationships into mixed polarity evidence', () => {
    const before = buildCareerStructuralReasoning({ horoscope: MIXED_STRUCTURAL_CHART });
    const conditional = before.evidence.filter(row => row.semantic.conditional);
    expect(conditional.length).toBeGreaterThan(0);
    expect(conditional.every(row => row.semantic.qualificationStatus === 'UNQUALIFIED' && row.direction === 'NEUTRAL')).toBe(true);
    const rows = toDomainEvidence(before);
    expect(rows.every(row => row.polarity === 'NEUTRAL')).toBe(true);
  });

  it('preserves unique occurrence ids for non-MIXED structural evidence', () => {
    const structuralReasoning =
      buildCareerStructuralReasoning({
        horoscope: MIXED_STRUCTURAL_CHART
      });
    const sourceEvidence = structuralReasoning.evidence.find(
      (evidence) => evidence.direction !== 'MIXED'
    );

    expect(sourceEvidence).toBeDefined();

    const mappedEvidence = toDomainEvidence(structuralReasoning).find(
      (evidence) => evidence.provenance?.evidenceId === sourceEvidence?.id
    );

    expect(mappedEvidence?.id).toBe(sourceEvidence?.id);
    expect(mappedEvidence?.id).not.toBe(mappedEvidence?.ruleId);
  });

  it('produces distinct occurrence ids for the SUPPORTING and CHALLENGING occurrences', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const mixedEvidence =
      structuralReasoning.evidence.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedEvidence.length)
      .toBeGreaterThan(0);

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    for (const mixed of mixedEvidence) {
      const occurrences =
        domainEvidence.filter(
          (evidence) =>
            evidence.id.startsWith(mixed.id)
        );

      expect(occurrences)
        .toHaveLength(2);

      const supporting =
        occurrences.find(
          (evidence) =>
            evidence.polarity === 'SUPPORTING'
        );

      const challenging =
        occurrences.find(
          (evidence) =>
            evidence.polarity === 'CHALLENGING'
        );

      expect(supporting)
        .toBeDefined();

      expect(challenging)
        .toBeDefined();

      expect(supporting!.id)
        .not.toBe(challenging!.id);
    }
  });

  it('preserves one shared semantic rule identity across MIXED occurrences', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const mixedEvidence =
      structuralReasoning.evidence.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedEvidence.length)
      .toBeGreaterThan(0);

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    for (const mixed of mixedEvidence) {
      const occurrences =
        domainEvidence.filter(
          (evidence) =>
            evidence.id.startsWith(mixed.id)
        );

      expect(occurrences)
        .toHaveLength(2);

      const ruleIds =
        new Set(
          occurrences.map(
            (evidence) =>
              evidence.ruleId
          )
        );

      expect(ruleIds.size)
        .toBe(1);

      const [ruleId] =
        Array.from(ruleIds);

      expect(ruleId)
        .toBeDefined();

      expect(ruleId)
        .not.toContain('SUPPORTING');

      expect(ruleId)
        .not.toContain('CHALLENGING');
    }
  });

  it('preserves MIXED effect in provenance for both occurrences', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const mixedOccurrences =
      domainEvidence.filter(
        (evidence) =>
          evidence.notes?.includes(
            'C4 structural direction: MIXED'
          )
      );

    expect(mixedOccurrences.length)
      .toBeGreaterThan(0);

    for (const evidence of mixedOccurrences) {
      expect(
        evidence.provenance
      ).toBeDefined();

      expect(
        evidence.provenance?.source
      ).toBe(
        'C4_STRUCTURAL_REASONING'
      );

      expect(
        evidence.provenance?.effect
      ).toBe('MIXED');
    }
  });

  it('uses the same semantic subject/object identity for both MIXED occurrences', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const mixedEvidence =
      structuralReasoning.evidence.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedEvidence.length)
      .toBeGreaterThan(0);

    for (const mixed of mixedEvidence) {
      const occurrences =
        domainEvidence.filter(
          (evidence) =>
            evidence.id.startsWith(mixed.id)
        );

      expect(occurrences)
        .toHaveLength(2);

      const supporting =
        occurrences.find(
          (evidence) =>
            evidence.polarity === 'SUPPORTING'
        );

      const challenging =
        occurrences.find(
          (evidence) =>
            evidence.polarity === 'CHALLENGING'
        );

      expect(supporting)
        .toBeDefined();

      expect(challenging)
        .toBeDefined();

      expect(supporting!.house)
        .toBe(challenging!.house);

      expect(
        supporting!.provenance?.domain
      ).toBe(
        challenging!.provenance?.domain
      );

      expect(
        supporting!.provenance?.axis
      ).toBe(
        challenging!.provenance?.axis
      );

      expect(
        supporting!.provenance?.ruleId
      ).toBe(
        challenging!.provenance?.ruleId
      );
    }
  });

  it('derives the same identityKey for both MIXED occurrences', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const mixedEvidence =
      structuralReasoning.evidence.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedEvidence.length)
      .toBeGreaterThan(0);

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    for (const mixed of mixedEvidence) {
      const occurrences =
        domainEvidence.filter(
          (evidence) =>
            evidence.id.startsWith(mixed.id)
        );

      expect(occurrences)
        .toHaveLength(2);

      const occurrenceIds =
        new Set(
          occurrences.map(
            (evidence) =>
              evidence.id
          )
        );

      expect(occurrenceIds.size)
        .toBe(2);

      const weightedOccurrences =
        weighted.filter(
          (evidence) =>
            occurrenceIds.has(
              evidence.evidenceId
            )
        );

      expect(weightedOccurrences)
        .toHaveLength(2);

      expect(
        weightedOccurrences[0].identityKey
      ).toBe(
        weightedOccurrences[1].identityKey
      );
    }
  });

  it('maps each individual C4 MIXED occurrence pair to exactly one identityKey', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    const mixedEvidence =
      structuralReasoning.evidence.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedEvidence.length)
      .toBeGreaterThan(0);

    for (const mixed of mixedEvidence) {
      const occurrenceIds =
        new Set(
          domainEvidence
            .filter(
              (evidence) =>
                evidence.id.startsWith(mixed.id)
            )
            .map(
              (evidence) =>
                evidence.id
            )
        );

      expect(occurrenceIds.size)
        .toBe(2);

      const weightedOccurrences =
        weighted.filter(
          (evidence) =>
            occurrenceIds.has(
              evidence.evidenceId
            )
        );

      expect(weightedOccurrences)
        .toHaveLength(2);

      expect(
        weightedOccurrences[0].identityKey
      ).toBe(
        weightedOccurrences[1].identityKey
      );
    }
  });

  it('deduplicates MIXED occurrences into exactly one canonical semantic fact', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    const mixedWeighted =
      weighted.filter(
        (evidence) =>
          evidence.identityKey.includes(
            'CAREER'
          ) &&
          evidence.ruleId?.startsWith(
            'CAREER_STRUCTURAL_'
          )
      );

    const canonical =
      deduplicateReasoningEvidence(
        mixedWeighted
      );

    const mixedCanonical =
      canonical.filter(
        (evidence) =>
          evidence.direction === 'MIXED'
      );

    expect(mixedCanonical.length)
      .toBeGreaterThan(0);

    for (const evidence of mixedCanonical) {
      expect(evidence.occurrenceCount)
        .toBeGreaterThanOrEqual(2);

      expect(evidence.identityKey)
        .toBeDefined();
    }
  });

  it('retains both occurrence ids as sourceIds after semantic deduplication', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    const canonical =
      deduplicateReasoningEvidence(
        weighted
      );

    const mixedCanonical =
      canonical.filter(
        (evidence) =>
          evidence.direction === 'MIXED' &&
          evidence.ruleId?.startsWith(
            'CAREER_STRUCTURAL_'
          )
      );

    expect(mixedCanonical.length)
      .toBeGreaterThan(0);

    for (const evidence of mixedCanonical) {
      expect(
        evidence.sourceIds.length
      ).toBe(
        evidence.occurrenceCount
      );

      expect(
        new Set(evidence.sourceIds).size
      ).toBe(
        evidence.sourceIds.length
      );

      expect(
        evidence.sourceIds.length
      ).toBeGreaterThanOrEqual(2);
    }
  });

  it('does not add the two MIXED occurrences together as evidentiary weight', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    const canonical =
      deduplicateReasoningEvidence(
        weighted
      );

    const mixedOccurrences =
      weighted.filter(
        (evidence) =>
          evidence.ruleId?.startsWith(
            'CAREER_STRUCTURAL_'
          )
      );

    const mixedCanonical =
      canonical.filter(
        (evidence) =>
          evidence.ruleId?.startsWith(
            'CAREER_STRUCTURAL_'
          ) &&
          evidence.direction === 'MIXED'
      );

    expect(mixedCanonical.length)
      .toBeGreaterThan(0);

    for (const canonicalEvidence of mixedCanonical) {
      const occurrences =
        mixedOccurrences.filter(
          (evidence) =>
            evidence.identityKey ===
            canonicalEvidence.identityKey
        );

      expect(occurrences.length)
        .toBeGreaterThanOrEqual(2);

      const maximumSingleOccurrenceWeight =
        Math.max(
          ...occurrences.map(
            (evidence) =>
              evidence.weight
          )
        );

      const summedOccurrenceWeight =
        occurrences.reduce(
          (sum, evidence) =>
            sum + evidence.weight,
          0
        );

      expect(
        canonicalEvidence.weight
      ).toBe(
        maximumSingleOccurrenceWeight
      );

      expect(
        canonicalEvidence.weight
      ).toBeLessThan(
        summedOccurrenceWeight
      );
    }
  });

  it('is deterministic regardless of SUPPORTING/CHALLENGING occurrence order', () => {
    const structuralReasoning =
      qualifiedMixedStructuralReasoning();

    const domainEvidence =
      toDomainEvidence(
        structuralReasoning
      );

    const weighted =
      classifyReasoningEvidence(
        domainEvidence
      );

    const forward =
      deduplicateReasoningEvidence(
        weighted
      );

    const reverse =
      deduplicateReasoningEvidence(
        [...weighted].reverse()
      );

    expect(reverse)
      .toEqual(forward);
  });
});
