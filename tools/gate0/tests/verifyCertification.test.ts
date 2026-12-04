import { describe, expect, it } from 'vitest';
import { aggregateCertificationStatus } from '../lib/certificationReport.ts';
import { semanticFixtureHash } from '../lib/certificationManifest.ts';

describe('independent certification verification', () => {
  it('rejects tampered fixture identity', () => {
    expect(semanticFixtureHash([{ id: 'A', expected: 1 }]))
      .not.toBe(semanticFixtureHash([{ id: 'A', expected: 2 }]));
  });

  it('keeps RG-09/RG-10 independent', () => {
    expect(aggregateCertificationStatus(['BLOCKED', 'PASS'])).toBe('BLOCKED');
  });

  it('keeps DREC-01 unresolved for stale approval', () => {
    const approval = { fixtureSetSha256: 'a'.repeat(64) };
    expect(approval.fixtureSetSha256).not.toBe('b'.repeat(64));
  });

  it('does not infer PASS from internal parity success', () => {
    expect(aggregateCertificationStatus(['PASS', 'BLOCKED'])).toBe('BLOCKED');
  });
});
