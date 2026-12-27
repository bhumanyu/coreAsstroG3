import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from 'jose';
import { createTokenVerifier, type VerifyToken } from '../src/auth/tokenVerifier';
import { parseAuthConfig } from '../src/auth/authConfig';
import { createAuthService, createAi03AuthAdapter } from '../src/auth/authService';
import type { IdentityRepository, Principal } from '../src/auth/identityRepository';
import { createApp } from '../src/app';
import { parseServerConfig } from '../src/config/serverConfig';

const authConfig = {
  issuer: 'https://issuer.example.invalid/',
  audience: 'coreastro-api',
  clientId: 'coreastro-web',
  jwksUrl: 'https://issuer.example.invalid/jwks'
};
const serverConfig = parseServerConfig({
  DATABASE_URL: 'postgresql://localhost/coreastro',
  ALLOWED_ORIGINS: 'http://localhost'
});

describe('AI-05C token verification', () => {
  let keyPair: Awaited<ReturnType<typeof generateKeyPair>>;
  let verify: VerifyToken;
  beforeAll(async () => {
    keyPair = await generateKeyPair('RS256');
    const pub = await exportJWK(keyPair.publicKey);
    verify = createTokenVerifier(authConfig, createLocalJWKSet({
      keys: [{ ...pub, kid: 'key1', alg: 'RS256', use: 'sig' }]
    }));
  });
  async function token(overrides: Record<string, unknown> = {},
    header: Record<string, string> = {}) {
    const now = Math.floor(Date.now()/1000);
    return new SignJWT({
      iss: authConfig.issuer, aud: authConfig.audience, sub: 'external-1',
      iat: now, exp: now + 300, jti: 'test-token-1',
      client_id: authConfig.clientId, scope: 'coreastro:read', ...overrides
    }).setProtectedHeader({ alg: 'RS256', kid: 'key1', typ: 'at+jwt', ...header })
      .sign(keyPair.privateKey);
  }
  it('accepts a signed access token with the configured identity and audience', async () => {
    expect(await verify(await token())).toMatchObject({
      ok: true, identity: { issuer: authConfig.issuer, externalSubject: 'external-1' }
    });
  });
  it('rejects wrong issuer, audience, client, scope, timestamps and missing claims', async () => {
    const now = Math.floor(Date.now()/1000);
    for (const overrides of [
      { iss: 'https://other.example.invalid/' }, { aud: 'wrong' },
      { aud: [authConfig.audience, 'other-api'] }, { client_id: 'wrong' },
      { scope: 'profile' }, { exp: now - 60, iat: now - 300 },
      { iat: now + 60, exp: now + 300 }, { nbf: now + 60 },
      { exp: now + 3600 }, { sub: '' }, { jti: '' }, { exp: undefined }
    ]) {
      expect(await verify(await token(overrides))).toEqual({ ok: false, reason: 'UNAUTHENTICATED' });
    }
  });
  it('rejects ID tokens, unknown key IDs, forged signatures and HS256', async () => {
    expect(await verify(await token({}, { typ: 'JWT' }))).toMatchObject({ ok: false });
    expect(await verify(await token({}, { kid: 'unknown' }))).toMatchObject({ ok: false });
    const jwt = await token();
    const [h,p,s] = jwt.split('.');
    const forged = `${h}.${p}.${s[0] === 'A' ? 'B' : 'A'}${s.slice(1)}`;
    expect(await verify(forged)).toEqual({ ok: false, reason: 'UNAUTHENTICATED' });
    const hs = await new SignJWT({ sub: 'external-1' }).setProtectedHeader({
      alg: 'HS256', typ: 'at+jwt', kid: 'key1'
    }).sign(new Uint8Array(32));
    expect(await verify(hs)).toEqual({ ok: false, reason: 'UNAUTHENTICATED' });
  });
  it('distinguishes key service failure and cancellation', async () => {
    const bad: JWTVerifyGetKey = async () => { throw new Error('upstream unavailable'); };
    expect(await createTokenVerifier(authConfig, bad)(await token())).toEqual({
      ok: false, reason: 'IDENTITY_UNAVAILABLE'
    });
    const controller = new AbortController();
    controller.abort();
    await expect(verify(await token(), controller.signal)).rejects.toThrow();
  });
});

describe('AI-05C configuration and HTTP boundaries', () => {
  const principal = (): Principal => ({ subject: 'internal-1', tenantId: 'tenant-a', expiresAtMs: Date.now()+60000 });
  const setup = () => {
    const repository: IdentityRepository = {
      resolve: vi.fn(async (_identity, tenant) => tenant === 'tenant-a' ? principal() : null),
      canAccessAnalysis: vi.fn(async (_principal, id) => id === 'chart-a')
    };
    const verify = vi.fn<VerifyToken>(async () => ({
      ok: true, identity: { issuer: authConfig.issuer, externalSubject: 'external-1', expiresAtMs: Date.now()+60000 }
    }));
    const auth = createAuthService(verify, repository);
    return { repository, verify, auth };
  };
  const headers = { authorization: 'Bearer a.b.c', 'x-coreastro-tenant': 'tenant-a' };

  it('defaults off and enforces configured HTTPS endpoints', () => {
    expect(parseAuthConfig({})).toBeNull();
    expect(() => parseAuthConfig({ COREASTRO_AUTH_ENABLED: 'yes' })).toThrow();
    expect(() => parseAuthConfig({ COREASTRO_AUTH_ENABLED: 'true' })).toThrow();
    const env = {
      COREASTRO_AUTH_ENABLED: 'true', COREASTRO_AUTH_ISSUER: authConfig.issuer,
      COREASTRO_AUTH_AUDIENCE: authConfig.audience, COREASTRO_AUTH_JWKS_URL: authConfig.jwksUrl,
      COREASTRO_AUTH_CLIENT_ID: authConfig.clientId
    };
    expect(parseAuthConfig(env)).toEqual(authConfig);
    expect(() => parseAuthConfig({ ...env, COREASTRO_AUTH_JWKS_URL: 'http://localhost/key' })).toThrow();
  });

  it('reuses only successful verification within a request, never tenant authorization', async () => {
    const { auth, verify, repository } = setup();
    const authenticate = auth.createRequestAuthenticator!();
    expect(await authenticate(headers.authorization, 'tenant-a')).toMatchObject({ ok: true });
    expect(await authenticate(headers.authorization, 'tenant-b')).toEqual({ ok: false, reason: 'FORBIDDEN' });
    expect(verify).toHaveBeenCalledTimes(1);
    expect(repository.resolve).toHaveBeenCalledTimes(2);
    expect(await authenticate('Bearer d.e.f', 'tenant-a')).toMatchObject({ ok: true });
    expect(verify).toHaveBeenCalledTimes(2);
    expect(await auth.createRequestAuthenticator!()('Bearer d.e.f', 'tenant-a')).toMatchObject({ ok: true });
    expect(verify).toHaveBeenCalledTimes(3);
  });

  it('rejects expired cached claims and cancellation; does not cache verifier failures', async () => {
    const { auth, verify, repository } = setup();
    const authenticate = auth.createRequestAuthenticator!();
    const expiry = Date.now()+60000;
    verify.mockResolvedValueOnce({ok:false,reason:'IDENTITY_UNAVAILABLE'})
      .mockResolvedValueOnce({ok:true,identity:{issuer:authConfig.issuer,externalSubject:'external-1',expiresAtMs:expiry}});
    expect(await authenticate(headers.authorization, 'tenant-a')).toEqual({ok:false,reason:'IDENTITY_UNAVAILABLE'});
    expect(await authenticate(headers.authorization, 'tenant-a')).toMatchObject({ok:true});
    const dateNow=vi.spyOn(Date,'now').mockReturnValue(expiry);
    try {
      expect(await authenticate(headers.authorization, 'tenant-a')).toEqual({ok:false,reason:'UNAUTHENTICATED'});
      expect(repository.resolve).toHaveBeenCalledTimes(1);
      const controller=new AbortController();
      controller.abort();
      await expect(authenticate(headers.authorization, 'tenant-a',controller.signal)).rejects.toThrow();
      expect(verify).toHaveBeenCalledTimes(2);
    } finally { dateNow.mockRestore(); }
  });

  it('rejects missing or malformed bearer and verifies tenant membership', async () => {
    const { auth, verify, repository } = setup();
    const app = createApp(serverConfig, { ready: async () => true, auth });
    try {
      expect((await app.inject('/v1/auth/me')).statusCode).toBe(401);
      expect((await app.inject({ url: '/v1/auth/me', headers: { authorization: 'Bearer a.b.c, Bearer d.e.f' } })).statusCode).toBe(401);
      expect(verify).not.toHaveBeenCalled();
      expect((await app.inject({ url: '/v1/auth/me', headers: { authorization: 'Bearer a.b.c' } })).statusCode).toBe(400);
      expect((await app.inject({ url: '/v1/auth/me', headers: { ...headers, 'x-coreastro-tenant': 'tenant-b' } })).statusCode).toBe(403);
      const own = await app.inject({ url: '/v1/auth/me', headers });
      expect(own.statusCode).toBe(200);
      expect(own.json()).toEqual({ userId: 'internal-1', tenantId: 'tenant-a' });
      expect(own.headers['cache-control']).toBe('no-store');
      expect(repository.resolve).toHaveBeenCalledWith(expect.objectContaining({ externalSubject: 'external-1' }), 'tenant-a', expect.any(AbortSignal));
    } finally { await app.close(); }
  });

  it('uses a uniform 404 for absent or inaccessible chart IDs and never returns snapshot data', async () => {
    const { auth } = setup();
    const app = createApp(serverConfig, { ready: async () => true, auth });
    try {
      const allowed = await app.inject({ url: '/v1/analyses/chart-a/access', headers });
      expect(allowed.statusCode).toBe(200);
      expect(allowed.json()).toEqual({ authorized: true });
      for (const id of ['chart-b','missing']) {
        const response = await app.inject({ url: `/v1/analyses/${id}/access`, headers });
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({ error: 'NOT_FOUND' });
      }
      expect((await app.inject({ url: '/v1/auth/me', headers: { ...headers, origin: 'https://evil.invalid' } })).statusCode).toBe(403);
    } finally { await app.close(); }
  });

  it('does not mount auth routes by default or AI routes when auth is enabled', async () => {
    const { auth } = setup();
    const off = createApp(serverConfig, { ready: async () => true });
    const on = createApp({ ...serverConfig, COREASTRO_REMOTE_AI_ENABLED: true }, { ready: async () => true, auth });
    try {
      expect((await off.inject('/v1/auth/me')).statusCode).toBe(404);
      expect((await on.inject({ method: 'POST', url: '/v1/ai/explanations',
        headers: { ...headers, origin: 'http://localhost' }, payload: {} })).statusCode).toBe(404);
    } finally { await off.close(); await on.close(); }
  });

  it('maps database errors to sanitized 503; adapter preserves internal subject', async () => {
    const { auth, repository } = setup();
    const adapter = createAi03AuthAdapter(auth);
    const request = new Request('https://coreastro.invalid', { headers });
    expect(await adapter.authenticate(request)).toMatchObject({ ok: true, principal: { subject: 'internal-1', tenantId: 'tenant-a' } });
    vi.mocked(repository.resolve).mockRejectedValueOnce(new Error('PRIVATE_DB_DETAIL'));
    const app = createApp(serverConfig, { ready: async () => true, auth });
    try {
      const response = await app.inject({ url: '/v1/auth/me', headers });
      expect(response.statusCode).toBe(503);
      expect(response.json()).toEqual({ error: 'IDENTITY_UNAVAILABLE' });
    } finally { await app.close(); }
  });

  it('keeps ingress capacity occupied while authentication work settles after timeout', async () => {
    const { auth, repository } = setup();
    let finish!: (value: Principal | null) => void;
    vi.mocked(repository.resolve).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    const app = createApp({ ...serverConfig, REQUEST_DEADLINE_MS: 50, GLOBAL_INGRESS_LIMIT: 1 },
      { ready: async () => true, auth });
    try {
      expect((await app.inject({ url: '/v1/auth/me', headers })).statusCode).toBe(408);
      expect((await app.inject('/health/live')).statusCode).toBe(503);
      finish(null);
      await vi.waitFor(async () => expect((await app.inject('/health/live')).statusCode).toBe(200));
    } finally { finish?.(null); await app.close(); }
  });
});
