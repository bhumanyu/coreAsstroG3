import { z } from 'zod';

const httpsUrl = z.string().max(2048).refine(value => {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password &&
      !u.hash && !u.search;
  } catch { return false; }
}, 'Expected configured HTTPS URL without credentials, query or fragment');

const nonempty = z.string().min(1).max(256).refine(v => v.trim() === v);

export type AuthConfig = {
  readonly issuer: string;
  readonly audience: string;
  readonly jwksUrl: string;
  readonly clientId: string;
};

const enabledSchema = z.enum(['true', 'false']).default('false');
const authSchema = z.object({
  COREASTRO_AUTH_ISSUER: httpsUrl,
  COREASTRO_AUTH_AUDIENCE: nonempty,
  COREASTRO_AUTH_JWKS_URL: httpsUrl,
  COREASTRO_AUTH_CLIENT_ID: nonempty
});

export function parseAuthConfig(env: NodeJS.ProcessEnv): AuthConfig | null {
  const enabled = enabledSchema.safeParse(env.COREASTRO_AUTH_ENABLED);
  if (!enabled.success) throw new Error('Invalid COREASTRO_AUTH_ENABLED');
  if (enabled.data === 'false') return null;
  const result = authSchema.safeParse(env);
  if (!result.success) {
    throw new Error('Invalid authentication configuration: ' +
      result.error.issues.map(i => i.path.join('.')).join(', '));
  }
  const c = result.data;
  return {
    issuer: c.COREASTRO_AUTH_ISSUER,
    audience: c.COREASTRO_AUTH_AUDIENCE,
    jwksUrl: c.COREASTRO_AUTH_JWKS_URL,
    clientId: c.COREASTRO_AUTH_CLIENT_ID
  };
}
