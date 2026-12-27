import type { Ai03Auth } from '../../../src/ai/server/ai03Execution';
import { isOpaqueId, type IdentityRepository, type Principal } from './identityRepository';
import type { VerifyToken } from './tokenVerifier';

export type AuthFailure = 'UNAUTHENTICATED' | 'FORBIDDEN' | 'INVALID_TENANT' | 'IDENTITY_UNAVAILABLE';
export type AuthResult = { ok: true; principal: Principal } | { ok: false; reason: AuthFailure };

export interface AuthService {
  authenticate(authorization: unknown, selectedTenant: unknown, signal?: AbortSignal): Promise<AuthResult>;
  canAccessAnalysis(principal: Principal, analysisId: string, signal?: AbortSignal): Promise<boolean>;
}

function bearer(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 8192) return null;
  // Exactly one signed compact JWT. Reject concatenated and duplicate values.
  const match = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i.exec(value);
  return match?.[1] ?? null;
}

export function createAuthService(verify: VerifyToken, repository: IdentityRepository): AuthService {
  return {
    async authenticate(authorization, selectedTenant, signal) {
      const token = bearer(authorization);
      if (!token) return { ok: false, reason: 'UNAUTHENTICATED' };
      try {
        signal?.throwIfAborted();
        const verified = await verify(token, signal);
        signal?.throwIfAborted();
        if (!verified.ok) return verified;
        if (!isOpaqueId(selectedTenant)) return { ok: false, reason: 'INVALID_TENANT' };
        const principal = await repository.resolve(verified.identity, selectedTenant, signal);
        signal?.throwIfAborted();
        if (verified.identity.expiresAtMs <= Date.now()) return { ok: false, reason: 'UNAUTHENTICATED' };
        if (!principal) return { ok: false, reason: 'FORBIDDEN' };
        if (principal.expiresAtMs <= Date.now()) return { ok: false, reason: 'UNAUTHENTICATED' };
        return { ok: true, principal: { ...principal, ...(verified.identity.scopes?{scopes:Object.freeze([...verified.identity.scopes])}:{}) } };
      } catch {
        signal?.throwIfAborted();
        return { ok: false, reason: 'IDENTITY_UNAVAILABLE' };
      }
    },
    canAccessAnalysis: (principal, id, signal) => repository.canAccessAnalysis(principal, id, signal)
  };
}

// Existing shared contract compatibility, deliberately NOT mounted to AI routes.
// AI-05F must retain token expiry and exact revision authorization through
// execution and recheck immediately before delivering the result.
export function createAi03AuthAdapter(service: AuthService): Ai03Auth {
  return {
    async authenticate(request) {
      try {
        const result = await service.authenticate(
          request.headers.get('authorization'),
          request.headers.get('x-coreastro-tenant'),
          request.signal
        );
        if (result.ok) return { ok: true, principal: result.principal };
        return { ok: false, reason: result.reason === 'IDENTITY_UNAVAILABLE'
          ? 'IDENTITY_UNAVAILABLE' : 'UNAUTHENTICATED' };
      } catch { return { ok: false, reason: 'IDENTITY_UNAVAILABLE' }; }
    }
  };
}
