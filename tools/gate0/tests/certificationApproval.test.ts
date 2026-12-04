import { describe, expect, it } from 'vitest';
import {
  CERTIFIED_ARTIFACT_SET,
  evaluateCertificationApproval
} from '../lib/certificationApproval.ts';
import { evaluateCertificationGates, inventoryIsClean } from '../lib/gateEvaluation.ts';
import { accountInventory } from '../lib/certificationReport.ts';

const HASH = 'a'.repeat(64);
const OWNER = 'bhuma';
const POLICY = { ownerRole: 'Phase 0 Calculation Validation Owner', designatedOwner: OWNER };

function scopedApproval(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    fixtureSetSha256: HASH,
    reviewer: OWNER,
    approvedAt: '2026-12-01',
    scope: {
      fixtureSetSha256: HASH,
      artifacts: [...CERTIFIED_ARTIFACT_SET]
    },
    ...overrides
  };
}

describe('owner-aware certification approval (DREC-01)', () => {
  it('approves only on exact-SHA owner approval with full artifact scope', () => {
    const result = evaluateCertificationApproval(scopedApproval(), HASH, POLICY);
    expect(result.drec01).toBe('APPROVED');
    expect(result.verdict).toBe('APPROVED');
    expect(result.deficiencies).toEqual([]);
  });

  it('keeps a non-matching historical approval UNRESOLVED', () => {
    const result = evaluateCertificationApproval(
      scopedApproval({ fixtureSetSha256: '6b9b935e'.padEnd(64, '0') }),
      HASH,
      POLICY
    );
    expect(result.drec01).toBe('UNRESOLVED');
    expect(result.verdict).toBe('STALE');
    expect(result.deficiencies).toContain('APPROVAL_FIXTURE_HASH_MISMATCH');
  });

  it('rejects wrong-scope approval as UNRESOLVED', () => {
    const result = evaluateCertificationApproval(
      scopedApproval({ scope: { fixtureSetSha256: HASH, artifacts: ['docs/readme.md'] } }),
      HASH,
      POLICY
    );
    expect(result.drec01).toBe('UNRESOLVED');
    expect(result.deficiencies).toContain('APPROVAL_SCOPE_INSUFFICIENT');

    const missing = evaluateCertificationApproval(
      scopedApproval({ scope: undefined }),
      HASH,
      POLICY
    );
    expect(missing.drec01).toBe('UNRESOLVED');
    expect(missing.deficiencies).toContain('APPROVAL_SCOPE_MISSING');
  });

  it('rejects wrong reviewer, bad date, and missing manifest', () => {
    expect(evaluateCertificationApproval(
      scopedApproval({ reviewer: 'someone-else' }), HASH, POLICY
    ).deficiencies).toContain('APPROVAL_OWNER_MISMATCH');

    expect(evaluateCertificationApproval(
      scopedApproval({ approvedAt: 'not-a-date' }), HASH, POLICY
    ).deficiencies).toContain('APPROVAL_DATE_INVALID');

    expect(evaluateCertificationApproval(null, HASH, POLICY).verdict).toBe('MISSING');
    expect(evaluateCertificationApproval({ schemaVersion: 2 }, HASH, POLICY).verdict).toBe('INVALID');

    expect(evaluateCertificationApproval(scopedApproval(), HASH, null)
      .deficiencies).toContain('APPROVAL_OWNER_UNDESIGNATED');
  });
});

describe('shared RG-09/RG-10 gate evaluation', () => {
  const cleanInventory = accountInventory(['A'], ['A'], [{ fixtureId: 'A', status: 'PASS' }]);
  const approved = evaluateCertificationApproval(scopedApproval(), HASH, POLICY);
  const unresolved = evaluateCertificationApproval(null, HASH, POLICY);

  function evidence(overrides: Record<string, unknown> = {}) {
    return {
      fixtureCount: 1,
      coverageComplete: true,
      missingCoverage: [] as readonly string[],
      inventory: cleanInventory,
      parityStatus: 'PASS' as const,
      approval: approved,
      externalReferenceParityAvailable: false,
      ...overrides
    };
  }

  it('passes RG-09 only with complete coverage, clean inventory, parity, and owner approval', () => {
    const result = evaluateCertificationGates(evidence());
    expect(result.rg09).toBe('PASS');
    expect(result.rg10).toBe('BLOCKED');
  });

  it('blocks RG-09 while DREC-01 approval is unresolved', () => {
    expect(evaluateCertificationGates(evidence({ approval: unresolved })).rg09).toBe('BLOCKED');
  });

  it('fails RG-09 on parity failure or fixture failures', () => {
    expect(evaluateCertificationGates(evidence({ parityStatus: 'FAIL' })).rg09).toBe('FAIL');
    const failed = accountInventory(['A'], ['A'], [{ fixtureId: 'A', status: 'FAIL' }]);
    expect(evaluateCertificationGates(evidence({ inventory: failed })).rg09).toBe('FAIL');
  });

  it('marks RG-09 incomplete on coverage or inventory gaps', () => {
    expect(evaluateCertificationGates(evidence({
      coverageComplete: false,
      missingCoverage: ['PLANETARY_LONGITUDE:MOON']
    })).rg09).toBe('INCOMPLETE');
    const dirty = accountInventory(['A', 'B'], ['A'], [{ fixtureId: 'A', status: 'PASS' }]);
    expect(inventoryIsClean(dirty)).toBe(false);
    expect(evaluateCertificationGates(evidence({ inventory: dirty, approval: unresolved })).rg09).toBe('BLOCKED');
  });

  it('keeps RG-10 BLOCKED without external reference parity evidence', () => {
    const result = evaluateCertificationGates(evidence({ externalReferenceParityAvailable: true }));
    expect(result.rg10).toBe('PASS');
    expect(result.decisions['RG-10'].conditions[0].id).toBe('independent-external-reference-parity');
    expect(evaluateCertificationGates(evidence()).rg10).toBe('BLOCKED');
  });
});
