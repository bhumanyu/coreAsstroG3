import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import type { AuthConfig } from './authConfig';

export type VerifiedIdentity = {
  readonly issuer: string;
  readonly externalSubject: string;
  readonly expiresAtMs: number;
  readonly scopes?: readonly string[];
};
export type Verification =
  | { readonly ok: true; readonly identity: VerifiedIdentity }
  | { readonly ok: false; readonly reason: 'UNAUTHENTICATED' | 'IDENTITY_UNAVAILABLE' };
export type VerifyToken = (token: string, signal?: AbortSignal) => Promise<Verification>;

// Treat unknown failures, invalid key sets and upstream outages as unavailable.
// Invalid, expired, wrong-audience, wrong-algorithm and unknown-key tokens are 401.
const invalidCodes = new Set([
  'ERR_JWT_INVALID', 'ERR_JWT_EXPIRED', 'ERR_JWT_CLAIM_VALIDATION_FAILED',
  'ERR_JWS_INVALID', 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED',
  'ERR_JOSE_ALG_NOT_ALLOWED', 'ERR_JWKS_NO_MATCHING_KEY',
  'ERR_JOSE_NOT_SUPPORTED'
]);

const claimString = (v: unknown, max = 256): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= max && v.trim() === v;

export function createTokenVerifier(
  config: AuthConfig,
  // This injection is for tests. Production constructs the resolver once from
  // the configured URL, never from a token header or caller-controlled URL.
  key: JWTVerifyGetKey = createRemoteJWKSet(new URL(config.jwksUrl), {
    timeoutDuration: 3000, cooldownDuration: 30000, cacheMaxAge: 300000
  })
): VerifyToken {
  return async (token, signal) => {
    try {
      signal?.throwIfAborted();
      const { payload, protectedHeader } = await jwtVerify(token, key, {
        algorithms: ['RS256'],
        issuer: config.issuer,
        audience: config.audience,
        typ: 'at+jwt',
        requiredClaims: ['iss', 'sub', 'aud', 'exp', 'iat', 'jti', 'client_id'],
        maxTokenAge: 900,
        clockTolerance: 5
      });
      signal?.throwIfAborted();
      const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
      if (!claimString(protectedHeader.kid) ||
          aud.length !== 1 || aud[0] !== config.audience ||
          !claimString(payload.sub, 255) || !claimString(payload.jti) ||
          payload.client_id !== config.clientId ||
          typeof payload.iat !== 'number' || typeof payload.exp !== 'number' ||
          !Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp) ||
          payload.exp <= payload.iat || payload.exp - payload.iat > 900 ||
          payload.exp * 1000 <= Date.now() ||
          typeof payload.scope !== 'string' ||
          !payload.scope.split(/\s+/).includes('coreastro:read')) {
        return { ok: false, reason: 'UNAUTHENTICATED' };
      }
      return { ok: true, identity: {
        issuer: config.issuer, externalSubject: payload.sub,
        expiresAtMs: payload.exp * 1000, scopes: Object.freeze(payload.scope.split(/\s+/))
      } };
    } catch (error) {
      signal?.throwIfAborted();
      const code = (error as { code?: unknown } | null)?.code;
      return { ok: false, reason: typeof code === 'string' && invalidCodes.has(code)
        ? 'UNAUTHENTICATED' : 'IDENTITY_UNAVAILABLE' };
    }
  };
}
