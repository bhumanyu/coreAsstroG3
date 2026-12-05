import { describe, expect, it } from 'vitest';
import {
  assessDashaLordRelationship,
  DASHA_RELATIONSHIP_POSITION_RULE_ID,
  DASHA_RELATIONSHIP_RECIPROCAL_ADVERSE_RULE_ID
} from './dashaRelationshipAssessment';

function assess(
  mdLordHouse: number | undefined,
  adLordHouse: number | undefined,
  overrides: Partial<Parameters<typeof assessDashaLordRelationship>[0]> = {}
) {
  return assessDashaLordRelationship({
    mdPlanet: 'SATURN',
    adPlanet: 'MERCURY',
    mdLordHouse,
    adLordHouse,
    positionCompleteness: 'COMPLETE',
    sourceEvidenceIds: ['MD_POSITION_OCCURRENCE', 'AD_POSITION_OCCURRENCE'],
    ...overrides
  });
}

describe('assessDashaLordRelationship', () => {
  it.each([
    [2, 'ADVERSE'],
    [3, 'FAVOURABLE'],
    [4, 'FAVOURABLE'],
    [5, 'FAVOURABLE'],
    [9, 'FAVOURABLE'],
    [10, 'FAVOURABLE'],
    [11, 'NEUTRAL'],
    [6, 'ADVERSE'],
    [8, 'ADVERSE'],
    [12, 'ADVERSE'],
    [1, 'UNASSESSED'],
    [7, 'UNASSESSED']
  ] as const)('classifies AD lord at relative house %i as %s', (relativeHouse, expected) => {
    const result = assess(1, relativeHouse);

    expect(result.adLordFromMdLordHouse).toBe(relativeHouse);
    expect(result.positionalClass).toBe(expected);
    expect(result.completeness).toBe('COMPLETE');
  });

  it('marks a reciprocal-only adverse relationship while retaining both house numbers', () => {
    const result = assess(1, 2);

    expect(result.adLordFromMdLordHouse).toBe(2);
    expect(result.mdLordFromAdLordHouse).toBe(12);
    expect(result.positionalClass).toBe('ADVERSE');
    expect(result.reciprocalAdverse).toBe(true);
    expect(result.appliedRuleIds).toEqual([
      DASHA_RELATIONSHIP_POSITION_RULE_ID,
      DASHA_RELATIONSHIP_RECIPROCAL_ADVERSE_RULE_ID
    ]);
  });

  it('marks a one-way adverse relationship without claiming reciprocity', () => {
    const result = assess(1, 12);

    expect(result.adLordFromMdLordHouse).toBe(12);
    expect(result.mdLordFromAdLordHouse).toBe(2);
    expect(result.positionalClass).toBe('ADVERSE');
    expect(result.reciprocalAdverse).toBe(false);
    expect(result.appliedRuleIds).toEqual([DASHA_RELATIONSHIP_POSITION_RULE_ID]);
  });

  it('keeps an assessed but unclassified seventh relationship distinct from missing evidence', () => {
    const result = assess(1, 7);

    expect(result.positionalClass).toBe('UNASSESSED');
    expect(result.completeness).toBe('COMPLETE');
    expect(result.reciprocalAdverse).toBe(false);
  });

  it('returns insufficient data for missing positions instead of defaulting to neutral', () => {
    const result = assess(undefined, 4);

    expect(result.positionalClass).toBe('INSUFFICIENT_DATA');
    expect(result.completeness).toBe('PARTIAL');
    expect(result.reciprocalAdverse).toBeNull();
    expect(result.diagnosticCodes).toContain('DASHA_RELATIONSHIP_POSITION_INVALID');
  });

  it('returns insufficient data when relationship evidence is explicitly partial', () => {
    const result = assess(1, 4, { positionCompleteness: 'PARTIAL' });

    expect(result.positionalClass).toBe('INSUFFICIENT_DATA');
    expect(result.completeness).toBe('PARTIAL');
    expect(result.reciprocalAdverse).toBeNull();
  });

  it('returns unavailable when the position producer is unavailable', () => {
    const result = assess(undefined, undefined, { positionCompleteness: 'UNAVAILABLE' });

    expect(result.positionalClass).toBe('UNAVAILABLE');
    expect(result.completeness).toBe('UNAVAILABLE');
    expect(result.reciprocalAdverse).toBeNull();
  });

  it('preserves conflicting compound friendship without changing positional classification', () => {
    const result = assess(1, 6, { compoundFriendship: 'FRIEND' });

    expect(result.positionalClass).toBe('ADVERSE');
    expect(result.compoundFriendship).toBe('FRIEND');
    expect(result.diagnosticCodes).toContain('DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_CONFLICT');
  });

  it('preserves source occurrence IDs and freezes output collections', () => {
    const sourceEvidenceIds = ['MD_POS_1', 'AD_POS_1'];
    const result = assess(1, 3, { sourceEvidenceIds });

    expect(result.sourceEvidenceIds).toEqual(sourceEvidenceIds);
    expect(result.sourceEvidenceIds).not.toBe(sourceEvidenceIds);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.sourceEvidenceIds)).toBe(true);
    expect(Object.isFrozen(result.appliedRuleIds)).toBe(true);
    expect(Object.isFrozen(result.diagnosticCodes)).toBe(true);
  });

  it('does not fabricate source evidence IDs when the source provides none', () => {
    const result = assess(1, 3, { sourceEvidenceIds: [] });

    expect(result.positionalClass).toBe('FAVOURABLE');
    expect(result.sourceEvidenceIds).toEqual([]);
    expect(result.diagnosticCodes).toContain('DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE');
  });
});
