import type { Pool } from 'pg';
import type { VerifiedIdentity } from './tokenVerifier';

export const isOpaqueId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);

// subject is CoreAstro's INTERNAL users.id, NOT the external token sub.
export type Principal = {
  readonly subject: string;
  readonly tenantId: string;
  readonly expiresAtMs: number;
  readonly scopes?: readonly string[];
};

export interface IdentityRepository {
  resolve(identity: VerifiedIdentity, tenantId: string, signal?: AbortSignal): Promise<Principal | null>;
  canAccessAnalysis(principal: Principal, analysisId: string, signal?: AbortSignal): Promise<boolean>;
}

export function createIdentityRepository(pool: Pool): IdentityRepository {
  return {
    async resolve(identity, tenantId, signal) {
      signal?.throwIfAborted();
      if (!isOpaqueId(tenantId) || identity.expiresAtMs <= Date.now()) return null;
      const result = await pool.query<{ user_id: string; tenant_id: string }>(
        `SELECT u.id AS user_id, t.id AS tenant_id
           FROM users u
           JOIN tenant_memberships m ON m.user_id = u.id
           JOIN tenants t ON t.id = m.tenant_id
          WHERE u.issuer = $1 AND u.subject = $2 AND t.id = $3
            AND u.disabled_at IS NULL
            AND t.disabled_at IS NULL
            AND m.revoked_at IS NULL
          LIMIT 1`,
        [identity.issuer, identity.externalSubject, tenantId]
      );
      signal?.throwIfAborted();
      const row = result.rows[0];
      if (!row || !isOpaqueId(row.user_id) || row.tenant_id !== tenantId ||
          identity.expiresAtMs <= Date.now()) return null;
      return { subject: row.user_id, tenantId: row.tenant_id, expiresAtMs: identity.expiresAtMs };
    },
    async canAccessAnalysis(principal, analysisId, signal) {
      signal?.throwIfAborted();
      if (!isOpaqueId(principal.subject) || !isOpaqueId(principal.tenantId) ||
          !isOpaqueId(analysisId) || !Number.isFinite(principal.expiresAtMs) ||
          principal.expiresAtMs <= Date.now()) return false;
      // Check ownership + active tenant/user/membership in ONE statement.
      // Null expiry is intentionally not authorized: AI-05D supplies trusted
      // revision/expiry metadata. This is only an access probe, not a loader.
      const result = await pool.query<{ allowed: boolean }>(
        `SELECT EXISTS (
           SELECT 1 FROM analyses a
           JOIN users u ON u.id = a.owner_user_id
           JOIN tenants t ON t.id = a.tenant_id
           JOIN tenant_memberships m
             ON m.tenant_id = a.tenant_id AND m.user_id = a.owner_user_id
           WHERE a.id = $1 AND a.tenant_id = $2 AND a.owner_user_id = $3
             AND a.deleted_at IS NULL AND a.revoked_at IS NULL
             AND a.expires_at > statement_timestamp()
             AND u.disabled_at IS NULL AND t.disabled_at IS NULL
             AND m.revoked_at IS NULL
         ) AS allowed`,
        [analysisId, principal.tenantId, principal.subject]
      );
      signal?.throwIfAborted();
      return result.rows[0]?.allowed === true && principal.expiresAtMs > Date.now();
    }
  };
}
