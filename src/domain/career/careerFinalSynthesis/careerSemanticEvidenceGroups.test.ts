import { describe, expect, it } from 'vitest';
import type { DomainEvidence } from '../../interpretation/DomainEvidence';
import type { SemanticEvidenceGroup } from '../canonicalCareerEvidenceMapper';
import { groupCareerSemanticEvidence } from './careerSemanticEvidenceGroups';
import { validateCareerNarrativeParams } from './careerNarrativeProjection';

const row: DomainEvidence = {
  id: 'occurrence-a', identityKey: 'relationship-a', sourceType: 'LORDSHIP', domain: 'CAREER',
  role: 'PRIMARY', phase: 'NATAL_PROMISE', source: 'C4_STRUCTURAL_REASONING', statement: 'Producer text.',
  polarity: 'SUPPORTING', strength: 'STRONG', priority: 1, ruleId: 'rule-a', relatedEvidenceIds: ['source-a']
};
const second: DomainEvidence = { ...row, id: 'occurrence-b', relatedEvidenceIds: ['source-b'] };
const occurrence = (record: DomainEvidence) => ({
  id: record.id, relatedEvidenceIds: record.relatedEvidenceIds, rootEvidenceIds: [],
  ruleId: record.ruleId, producerStage: record.phase, polarity: record.polarity
});
const trace = (records: readonly DomainEvidence[]): SemanticEvidenceGroup => ({
  identityKey: 'relationship-a', occurrences: records.map(occurrence), merged: records.length > 1, mixed: false
});
const qualify = new Map([[row.id, 'QUALIFIED' as const], [second.id, 'QUALIFIED' as const]]);

describe('FIX-09D semantic grouping', () => {
  it('is permutation identical and retains every raw occurrence/source independently of text', () => {
    const a = groupCareerSemanticEvidence([row, second], [trace([row, second])], new Set(), qualify);
    const b = groupCareerSemanticEvidence([{ ...second, statement: 'Changed wording.' }, row], [trace([second, row])], new Set(), qualify);
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
    expect(a).toHaveLength(1);
    expect(a[0]).toMatchObject({ direction: 'SUPPORT', qualification: 'QUALIFIED',
      evidenceOccurrenceIds: ['occurrence-a', 'occurrence-b'], sourceEvidenceIds: ['source-a', 'source-b'], ruleIds: ['rule-a'] });
  });
  it('does not silently select a winner for a conflicting occurrence', () => {
    const conflicting = { ...row, polarity: 'CHALLENGING' as const };
    const a = groupCareerSemanticEvidence([row, conflicting], [trace([row, conflicting])], new Set(), qualify);
    expect(a[0]).toMatchObject({ direction: 'MIXED', qualification: 'CONFLICTED' });
    expect(a[0].conflictCodes).toEqual(expect.arrayContaining(['DIRECTION_CONFLICT', 'OCCURRENCE_CONFLICT']));
    expect(JSON.stringify(a)).toBe(JSON.stringify(groupCareerSemanticEvidence([conflicting, row], [trace([conflicting, row])], new Set(), qualify)));
  });
  it('separates different validated identities even when display wording is identical', () => {
    const other = { ...second, identityKey: 'relationship-b' };
    const groups = groupCareerSemanticEvidence([row, other], [trace([row]), { ...trace([other]), identityKey: 'relationship-b' }], new Set(), qualify);
    expect(groups).toHaveLength(2);
    expect(new Set(groups.map(group => group.semanticKey)).size).toBe(2);
  });
});

describe('FIX-09E template parameter boundary', () => {
  it('rejects missing, extra, unknown and out-of-range values', () => {
    expect(validateCareerNarrativeParams('natal', { direction: 'MIXED', strength: 'STRONG' })).toBe(true);
    expect(validateCareerNarrativeParams('natal', { direction: 'MIXED' })).toBe(false);
    expect(validateCareerNarrativeParams('natal', { direction: 'MIXED', strength: 'STRONG', statement: 'unsupported' })).toBe(false);
    expect(validateCareerNarrativeParams('traditional', { scope: 'C9', direction: 'NEUTRAL' })).toBe(false);
    expect(validateCareerNarrativeParams('chartFact', { planet: 'Saturn', house: 13 })).toBe(false);
    expect(validateCareerNarrativeParams('limitation', { scope: 'EXPRESSION', state: 'QUALIFIED' })).toBe(false);
  });
});
