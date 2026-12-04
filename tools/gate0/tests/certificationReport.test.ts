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

  it('rejects duplicate fixtureIds in results and reconciles per-fixture', () => {
    const accounting = accountInventory(
      ['A', 'B'],
      ['A', 'B'],
      [
        { fixtureId: 'A', status: 'PASS' },
        { fixtureId: 'A', status: 'FAIL' },
        { fixtureId: 'B', status: 'PASS' }
      ]
    );
    expect(accounting.duplicateIds).toContain('A');
    expect(accounting.executed).toBe(2);
    expect(accounting.failed).toBe(1);
    expect(accounting.passed).toBe(1);
  });

  it('accounts each required fixture exactly once across multi-track results', () => {
    const accounting = accountInventory(
      ['D1', 'D2'],
      ['D1', 'D2'],
      [
        { fixtureId: 'D1', status: 'PASS' },
        { fixtureId: 'D1', status: 'PASS' },
        { fixtureId: 'D2', status: 'FAIL' }
      ]
    );
    expect(accounting.required).toBe(2);
    expect(accounting.executed).toBe(2);
    expect(accounting.duplicateIds).toContain('D1');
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
