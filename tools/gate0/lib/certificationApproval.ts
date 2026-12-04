import type { CertificationStatus, InventoryAccounting } from './certificationReport.ts';

/**
 * Owner-aware DREC-01 approval evaluation.
 *
 * An approval resolves DREC-01 only when every condition holds:
 *  - `fixtureSetSha256` exactly equals the recomputed current fixture hash;
 *  - `reviewer` matches the designated Phase 0 Calculation Validation Owner
 *    recorded in the release policy (`calculationValidation.designatedOwner`);
 *  - `approvedAt` is a valid date;
 *  - `scope` covers the certified artifact set (parity report, certification
 *    manifest, certification report) for the current fixture set.
 * Anything less is UNRESOLVED with each deficiency recorded.
 */
export type ApprovalDeficiency =
  | 'APPROVAL_MISSING'
  | 'APPROVAL_INVALID_SCHEMA'
  | 'APPROVAL_FIXTURE_HASH_MISMATCH'
  | 'APPROVAL_OWNER_UNDESIGNATED'
  | 'APPROVAL_OWNER_MISMATCH'
  | 'APPROVAL_DATE_INVALID'
  | 'APPROVAL_SCOPE_MISSING'
  | 'APPROVAL_SCOPE_INSUFFICIENT';

export interface CertificationApprovalEvaluation {
  readonly drec01: 'UNRESOLVED' | 'APPROVED';
  readonly verdict: 'APPROVED' | 'STALE' | 'INVALID' | 'MISSING';
  readonly deficiencies: readonly ApprovalDeficiency[];
}

/** Artifacts an owner approval must explicitly scope to count as coverage. */
export const CERTIFIED_ARTIFACT_SET = Object.freeze([
  'artifacts/release/calculation-parity-report.v1.json',
  'artifacts/release/calculation-certification-manifest.v1.json',
  'artifacts/release/calculation-certification.v1.json'
] as const);

export interface ReleasePolicyApprovalConfig {
  readonly ownerRole?: string;
  readonly designatedOwner?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isValidApprovalDate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value)) {
    return false;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed)
    && new Date(parsed).toISOString().slice(0, 10) === value.slice(0, 10);
}

function approvalScopeArtifacts(scope: unknown): readonly string[] {
  if (!isRecord(scope)) return [];
  const artifacts = scope.artifacts ?? scope.coveredArtifacts ?? scope.artifactSet;
  if (!Array.isArray(artifacts)) return [];
  return artifacts
    .map(item => (typeof item === 'string'
      ? item
      : isRecord(item) && typeof item.path === 'string' ? item.path : null))
    .filter((item): item is string => item !== null);
}

export function evaluateCertificationApproval(
  approval: unknown,
  currentFixtureSetSha256: string,
  policyConfig: ReleasePolicyApprovalConfig | null
): CertificationApprovalEvaluation {
  if (approval === null || approval === undefined) {
    return {
      drec01: 'UNRESOLVED',
      verdict: 'MISSING',
      deficiencies: ['APPROVAL_MISSING']
    };
  }
  if (!isRecord(approval) || approval.schemaVersion !== 1) {
    return {
      drec01: 'UNRESOLVED',
      verdict: 'INVALID',
      deficiencies: ['APPROVAL_INVALID_SCHEMA']
    };
  }

  const deficiencies: ApprovalDeficiency[] = [];
  const approvedHash = approval.fixtureSetSha256;
  const hashMatches = typeof approvedHash === 'string'
    && /^[a-f0-9]{64}$/.test(approvedHash)
    && approvedHash === currentFixtureSetSha256;
  if (!hashMatches) deficiencies.push('APPROVAL_FIXTURE_HASH_MISMATCH');

  const designatedOwner = policyConfig?.designatedOwner;
  if (typeof designatedOwner !== 'string' || designatedOwner.trim().length === 0) {
    deficiencies.push('APPROVAL_OWNER_UNDESIGNATED');
  } else if (approval.reviewer !== designatedOwner) {
    deficiencies.push('APPROVAL_OWNER_MISMATCH');
  }

  if (!isValidApprovalDate(approval.approvedAt)) {
    deficiencies.push('APPROVAL_DATE_INVALID');
  }

  const scope = approval.scope;
  if (!isRecord(scope)) {
    deficiencies.push('APPROVAL_SCOPE_MISSING');
  } else {
    const scopeHash = scope.fixtureSetSha256;
    const artifacts = approvalScopeArtifacts(scope);
    const coversArtifacts = CERTIFIED_ARTIFACT_SET.every(required =>
      artifacts.some(artifact => artifact === required || artifact.endsWith(required))
    );
    const scopeHashOk = scopeHash === undefined || scopeHash === currentFixtureSetSha256;
    if (!coversArtifacts || !scopeHashOk) {
      deficiencies.push('APPROVAL_SCOPE_INSUFFICIENT');
    }
  }

  const drec01 = deficiencies.length === 0 ? 'APPROVED' as const : 'UNRESOLVED' as const;
  const verdict = drec01 === 'APPROVED'
    ? 'APPROVED' as const
    : !hashMatches
      ? 'STALE' as const
      : 'INVALID' as const;
  return { drec01, verdict, deficiencies };
}
