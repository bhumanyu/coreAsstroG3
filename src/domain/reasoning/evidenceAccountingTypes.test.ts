import { describe, it, expect } from 'vitest';
import {
  accountEvidence,
  assertUniqueAccountingSourceIds,
  classificationConflicts,
  type CanonicalEvidenceAccounting
} from './evidenceAccountingTypes';

describe('accountEvidence', () => {
  it('sorts and freezes occurrence IDs without loss', () => {
    const accounting = accountEvidence('IDENTITY_A', ['occ-2', 'occ-1', 'occ-3']);
    expect(accounting).toEqual({
      identityKey: 'IDENTITY_A',
      sourceIds: ['occ-1', 'occ-2', 'occ-3'],
      occurrenceCount: 3
    });
    expect(Object.isFrozen(accounting)).toBe(true);
    expect(Object.isFrozen(accounting.sourceIds)).toBe(true);
  });

  it('rejects an empty identityKey', () => {
    expect(() => accountEvidence('  ', ['occ-1'])).toThrow(/non-empty identityKey/);
  });

  it.each([null, undefined, 42, true, ['ok'], ''])('rejects non-string or empty occurrence %s', (occurrence) => {
    expect(() => accountEvidence('IDENTITY_A', [occurrence as string])).toThrow(/non-empty/);
  });

  it('rejects blank occurrence IDs', () => {
    expect(() => accountEvidence('IDENTITY_A', ['   '])).toThrow(/non-empty/);
  });

  it('rejects duplicate occurrence IDs within one accounting record', () => {
    expect(() => accountEvidence('IDENTITY_A', ['occ-1', 'occ-1'])).toThrow(/duplicate occurrence ID/);
  });
});

describe('assertUniqueAccountingSourceIds', () => {
  const record = (identityKey: string, sourceIds: readonly string[]): CanonicalEvidenceAccounting =>
    accountEvidence(identityKey, sourceIds);

  it('accepts disjoint per-identity aggregates', () => {
    expect(() => assertUniqueAccountingSourceIds([
      record('IDENTITY_A', ['occ-1', 'occ-2']),
      record('IDENTITY_B', ['occ-3'])
    ])).not.toThrow();
  });

  it('throws when two identities claim the same occurrence ID', () => {
    expect(() => assertUniqueAccountingSourceIds([
      record('IDENTITY_A', ['occ-1', 'occ-2']),
      record('IDENTITY_B', ['occ-2', 'occ-3'])
    ])).toThrow(/occ-2.*IDENTITY_A.*IDENTITY_B|IDENTITY_A.*IDENTITY_B/);
  });

  it('accepts the same occurrence ID listed twice under one identity', () => {
    // Within-record duplicates are already rejected by accountEvidence; a
    // hand-built record repeating an ID under the SAME identity is tolerated
    // because it does not double-count across identities.
    const handBuilt: CanonicalEvidenceAccounting = Object.freeze({
      identityKey: 'IDENTITY_A',
      sourceIds: Object.freeze(['occ-1', 'occ-1']),
      occurrenceCount: 2
    });
    expect(() => assertUniqueAccountingSourceIds([handBuilt])).not.toThrow();
  });
});

describe('classificationConflicts', () => {
  it('returns no conflicts when all occurrences agree', () => {
    const conflicts = classificationConflicts(
      'ID',
      [{ id: 'a', polarity: 'SUPPORTING' }, { id: 'b', polarity: 'SUPPORTING' }],
      'polarity',
      item => item.id,
      item => item.polarity
    );
    expect(conflicts).toEqual([]);
  });

  it('records differing classifications in stable occurrence order', () => {
    const conflicts = classificationConflicts(
      'ID',
      [
        { id: 'occ-b', direction: 'CHALLENGE' },
        { id: 'occ-a', direction: 'SUPPORT' }
      ],
      'direction',
      item => item.id,
      item => item.direction
    );
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      identityKey: 'ID',
      field: 'direction',
      classifications: [
        { occurrenceId: 'occ-a', value: 'SUPPORT' },
        { occurrenceId: 'occ-b', value: 'CHALLENGE' }
      ]
    });
  });
});
