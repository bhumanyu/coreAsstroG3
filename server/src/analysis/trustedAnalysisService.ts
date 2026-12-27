import type { Pool } from 'pg';
import { isOpaqueId, type Principal } from '../auth/identityRepository';
import { freezeJson } from './canonicalJson';
import { encodeSnapshot, decodeSnapshot } from './snapshotStorage';
import { calculateTrustedSnapshot, isBuildRevision, isRevisionId,
  SNAPSHOT_SCHEMA, type SnapshotRecord, type TrustedSnapshot } from './trustedSnapshot';

export class AnalysisAccessDenied extends Error {
  constructor() { super('Analysis unavailable'); this.name = 'AnalysisAccessDenied'; }
}

export type TrustedAnalysisReceipt = Readonly<{
  analysisId: string; revisionId: string; asOf: string; expiresAt: string; snapshotHash: string;
}>;

const activeMembership = `
  FROM tenant_memberships m JOIN users u ON u.id = m.user_id JOIN tenants t ON t.id = m.tenant_id
  WHERE m.tenant_id = $1 AND m.user_id = $2
    AND u.disabled_at IS NULL AND t.disabled_at IS NULL AND m.revoked_at IS NULL
    AND clock_timestamp() < to_timestamp($3::double precision / 1000)
`;
const principalValid = (p: Principal) => isOpaqueId(p.subject) && isOpaqueId(p.tenantId) &&
  Number.isSafeInteger(p.expiresAtMs) && p.expiresAtMs > Date.now();
const identityValues = (p: Principal) => [p.tenantId, p.subject, p.expiresAtMs];

interface StoredRow {
  id: string; revision_id: string; tenant_id: string; owner_user_id: string;
  snapshot: unknown; snapshot_hash: string; rule_version: string;
  interpretation_policy_version: string; engine_version: string; schema_version: string;
  created_at: Date; analysis_as_of: Date; expires_at: Date;
  input_fingerprint: string; configuration_fingerprint: string;
}

function rowMatches(r: StoredRow, s: TrustedSnapshot): boolean {
  const m = s.metadata, c = s.configuration;
  return r.id === m.analysisId && r.revision_id === m.revisionId && r.tenant_id === m.tenantId &&
    r.owner_user_id === m.ownerUserId && r.schema_version === s.schemaVersion &&
    r.created_at.toISOString() === m.createdAt && r.analysis_as_of.toISOString() === m.asOf &&
    r.expires_at.toISOString() === m.expiresAt && r.rule_version === c.ruleVersion &&
    r.engine_version === c.engineVersion && r.interpretation_policy_version === c.interpretationPolicyVersion &&
    r.input_fingerprint === s.inputFingerprint && r.configuration_fingerprint === s.configurationFingerprint;
}

/** Internal service only. Principal MUST come from AI-05C auth, never request JSON. */
export function createTrustedAnalysisService(pool: Pool, buildRevision: string) {
  if (!isBuildRevision(buildRevision)) throw new Error('Invalid producing build revision');
  async function recheckAuthorization(principal: Principal, analysisId: string, revisionId: string,
    hash: string, signal?: AbortSignal): Promise<boolean> {
    signal?.throwIfAborted();
    if (!principalValid(principal) || !isRevisionId(analysisId) || !isRevisionId(revisionId) ||
        !/^[0-9a-f]{64}$/.test(hash)) return false;
    const p = { ...principal };
    const result = await pool.query(`
      SELECT 1 FROM analyses a JOIN users u ON u.id = a.owner_user_id
      JOIN tenants t ON t.id = a.tenant_id
      JOIN tenant_memberships m ON m.user_id = a.owner_user_id AND m.tenant_id = a.tenant_id
      WHERE a.tenant_id = $1 AND a.owner_user_id = $2
        AND clock_timestamp() < to_timestamp($3::double precision / 1000)
        AND a.id = $4 AND a.revision_id = $5 AND a.schema_version = $6 AND a.snapshot_hash = $7
        AND a.deleted_at IS NULL AND a.revoked_at IS NULL AND a.expires_at > clock_timestamp()
        AND u.disabled_at IS NULL AND t.disabled_at IS NULL AND m.revoked_at IS NULL
    `, [...identityValues(p), analysisId, revisionId, SNAPSHOT_SCHEMA, hash]);
    signal?.throwIfAborted();
    return result.rowCount === 1 && principalValid(p);
  }
  return {
    recheckAuthorization,
    // Metadata-only retrieval: never decompress an unmetered snapshot on a read.
    async readReceipt(principal:Principal,analysisId:string,revisionId:string,signal?:AbortSignal):Promise<TrustedAnalysisReceipt|null> {
      signal?.throwIfAborted();
      if (!principalValid(principal)||!isRevisionId(analysisId)||!isRevisionId(revisionId)) return null;
      const p={...principal};
      const row=(await pool.query<{snapshot_hash:string;analysis_as_of:Date;expires_at:Date}>(`
        SELECT snapshot_hash,analysis_as_of,expires_at FROM analyses WHERE tenant_id=$1 AND owner_user_id=$2
          AND id=$3 AND revision_id=$4 AND schema_version=$5 AND deleted_at IS NULL AND revoked_at IS NULL
          AND expires_at>clock_timestamp()`,[p.tenantId,p.subject,analysisId,revisionId,SNAPSHOT_SCHEMA])).rows[0];
      if (!row || !await recheckAuthorization(p,analysisId,revisionId,row.snapshot_hash,signal)) return null;
      signal?.throwIfAborted();
      return Object.freeze({analysisId,revisionId,snapshotHash:row.snapshot_hash,asOf:row.analysis_as_of.toISOString(),expiresAt:row.expires_at.toISOString()});
    },
    async create(principal: Principal, input: unknown, signal?: AbortSignal): Promise<TrustedAnalysisReceipt> {
      signal?.throwIfAborted();
      if (!principalValid(principal)) throw new AnalysisAccessDenied();
      // Copy the verified identity across async boundaries.
      const p = { ...principal };
      const identity = identityValues(p);
      const initial = await pool.query('SELECT 1 ' + activeMembership, identity);
      signal?.throwIfAborted();
      if (!initial.rowCount || !principalValid(p)) throw new AnalysisAccessDenied();
      const record = await calculateTrustedSnapshot(p, input, new Date(), buildRevision, signal);
      const s = record.snapshot, m = s.metadata, c = s.configuration;
      const encoded = encodeSnapshot(record);
      signal?.throwIfAborted();
      if (!principalValid(p)) throw new AnalysisAccessDenied();
      const client = await pool.connect();
      let destroy = false;
      try {
        await client.query('BEGIN');
        // Lock authorization rows only during the short persistence transaction.
        // A concurrent revocation either wins before this check or waits until commit.
        const allowed = await client.query('SELECT 1 ' + activeMembership + ' FOR SHARE OF m,u,t', identity);
        signal?.throwIfAborted();
        if (!allowed.rowCount || !principalValid(p)) throw new AnalysisAccessDenied();
        const result = await client.query(`
          INSERT INTO analyses (id, revision_id, tenant_id, owner_user_id, snapshot, snapshot_hash,
            rule_version, interpretation_policy_version, engine_version, schema_version,
            created_at, updated_at, expires_at, analysis_as_of, input_fingerprint, configuration_fingerprint)
          SELECT $4,$5,$1,$2,$6::jsonb,$7,$8,$9,$10,$11,$12,$12,$13,$14,$15,$16
          WHERE clock_timestamp() < to_timestamp($3::double precision / 1000)
            AND clock_timestamp() < $13::timestamptz
        `, [...identity, m.analysisId, m.revisionId, encoded, record.hash, c.ruleVersion,
          c.interpretationPolicyVersion, c.engineVersion, SNAPSHOT_SCHEMA, m.createdAt, m.expiresAt,
          m.asOf, s.inputFingerprint, s.configurationFingerprint]);
        signal?.throwIfAborted();
        if (result.rowCount !== 1 || !principalValid(p)) throw new AnalysisAccessDenied();
        await client.query('COMMIT');
      } catch (error) {
        try { await client.query('ROLLBACK'); } catch { destroy = true; }
        throw error;
      } finally { client.release(destroy); }
      // A cancellation during COMMIT can leave a valid but unreturned revision.
      signal?.throwIfAborted();
      if (!await recheckAuthorization(p, m.analysisId, m.revisionId, record.hash, signal)) throw new AnalysisAccessDenied();
      return Object.freeze({ analysisId: m.analysisId, revisionId: m.revisionId, asOf: m.asOf,
        expiresAt: m.expiresAt, snapshotHash: record.hash });
    },

    async loadAuthorized(principal: Principal, analysisId: string, revisionId: string,
      signal?: AbortSignal): Promise<SnapshotRecord | null> {
      signal?.throwIfAborted();
      if (!principalValid(principal) || !isRevisionId(analysisId) || !isRevisionId(revisionId)) return null;
      const p = { ...principal };
      const result = await pool.query<StoredRow>(`
        SELECT a.* FROM analyses a
        JOIN users u ON u.id = a.owner_user_id JOIN tenants t ON t.id = a.tenant_id
        JOIN tenant_memberships m ON m.user_id = a.owner_user_id AND m.tenant_id = a.tenant_id
        WHERE a.tenant_id = $1 AND a.owner_user_id = $2
          AND clock_timestamp() < to_timestamp($3::double precision / 1000)
          AND a.id = $4 AND a.revision_id = $5 AND a.schema_version = $6
          AND a.deleted_at IS NULL AND a.revoked_at IS NULL AND a.expires_at > clock_timestamp()
          AND u.disabled_at IS NULL AND t.disabled_at IS NULL AND m.revoked_at IS NULL
      `, [...identityValues(p), analysisId, revisionId, SNAPSHOT_SCHEMA]);
      signal?.throwIfAborted();
      const row = result.rows[0];
      if (!row || !principalValid(p)) return null;
      const decoded = decodeSnapshot(row.snapshot, row.snapshot_hash);
      signal?.throwIfAborted();
      if (!decoded || !principalValid(p) || !rowMatches(row, decoded.snapshot) || row.expires_at.getTime() <= Date.now()) return null;
      const snapshot = freezeJson(decoded.snapshot);
      if (!await recheckAuthorization(p, analysisId, revisionId, row.snapshot_hash, signal)) return null;
      return Object.freeze({ snapshot, hash: row.snapshot_hash });
    },
  };
}
