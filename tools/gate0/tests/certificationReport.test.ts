import { describe, expect, it } from 'vitest';
import {
  accountInventory,
  aggregateCertificationStatus
} from '../lib/certificationReport.ts';

describe('certification inventory and status', () => {
  it('rejects missing, duplicate, unexpected, and unaccounted fixtures', () => {
    const accounting = accountInventory(
      ['A', 'B'],
      ['A', 'A', 'C'],
      [{ fixtureId: 'A', status: 'PASS' }]
    );
    expect(accounting.required).toBe(2);
    expect(accounting.missingIds).toContain('B');
    expect(accounting.unexpectedIds).toContain('C');
    expect(accounting.duplicateIds).toContain('A');
    expect(accounting.unaccounted).toContain('B');
  });

  it('uses FAIL before INCOMPLETE/BLOCKED/NOT_RUN', () => {
    expect(aggregateCertificationStatus(['NOT_RUN', 'BLOCKED', 'INCOMPLETE', 'FAIL']))
      .toBe('FAIL');
    expect(aggregateCertificationStatus(['NOT_RUN', 'BLOCKED', 'INCOMPLETE']))
      .toBe('INCOMPLETE');
  });

  it('keeps failed comparisons fail even with command failure', () => {
    expect(aggregateCertificationStatus(['FAIL', 'BLOCKED'])).toBe('FAIL');
  });
});
