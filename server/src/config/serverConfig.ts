import { z } from 'zod';
import { AI05F_MODEL } from '../ai/providerContract';
const integer = (min: number, max: number, fallback: number) => z.string().regex(/^\d+$/).default(String(fallback)).transform(Number).pipe(z.number().int().min(min).max(max));
const origin = z.string().refine(v => { try { const u = new URL(v); return ['http:', 'https:'].includes(u.protocol) && u.origin === v; } catch { return false; } }, 'Expected exact HTTP origin');
const schema = z.object({
  NODE_ENV: z.enum(['development','test','production']).default('production'),
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: integer(1,65535,8080),
  DATABASE_URL: z.string().refine(v => { try { return ['postgres:','postgresql:'].includes(new URL(v).protocol); } catch { return false; } }),
  ALLOWED_ORIGINS: z.string().min(1).transform(v => v.split(',').map(x => x.trim())).pipe(z.array(origin).min(1)),
  DB_TLS_REQUIRED: z.enum(['true','false']).default('false').transform(v=>v==='true'),
  SHUTDOWN_TIMEOUT_MS: integer(1000,120000,45000),
  DB_POOL_MAX: integer(1,100,10),
  DB_CONNECT_TIMEOUT_MS: integer(1,10000,3000),
  DB_STATEMENT_TIMEOUT_MS: integer(1,15000,5000),
  DB_LOCK_TIMEOUT_MS: integer(1,5000,1000),
  GLOBAL_INGRESS_LIMIT: integer(1,1000,64),
  REQUEST_DEADLINE_MS: integer(1,30000,30000),
  COREASTRO_APPLICATION_AI_ENABLED: z.enum(['true','false']).default('false').transform(v => v === 'true'),
  COREASTRO_BUILD_REVISION: z.string().regex(/^[0-9a-f]{40}$/).optional(),
  COREASTRO_REMOTE_AI_ENABLED: z.enum(['true','false']).default('false').transform(v => v === 'true'),
  // This is an entirely separate, loopback-only development provider. Never a production fallback.
  COREASTRO_DEV_OLLAMA_ENABLED: z.enum(['true','false']).default('false').transform(v => v === 'true'),
  COREASTRO_DEV_OLLAMA_MODEL: z.literal('qwen2.5:3b').default('qwen2.5:3b'),
  COREASTRO_DEV_OLLAMA_TIMEOUT_MS: integer(1000,29000,25000),
  OPENAI_API_KEY: z.string().trim().min(1).optional(),
  OPENAI_MODEL: z.enum(['gpt-5.6','gpt-5-mini','gpt-4.1-mini',AI05F_MODEL]).optional(),
  OPENAI_TIMEOUT_MS: integer(1,15000,15000),
  OPENAI_ENDPOINT: z.literal('https://api.openai.com/v1/responses').default('https://api.openai.com/v1/responses')
}).superRefine((v,ctx) => {
  if (v.COREASTRO_APPLICATION_AI_ENABLED && !v.COREASTRO_BUILD_REVISION) ctx.addIssue({code:'custom',path:['COREASTRO_BUILD_REVISION'],message:'Required when application AI enabled'});
  if (v.COREASTRO_REMOTE_AI_ENABLED) for (const key of ['OPENAI_API_KEY','OPENAI_MODEL'] as const) if (!v[key]) ctx.addIssue({code:'custom',path:[key],message:'Required when remote enabled'});
  if (v.COREASTRO_DEV_OLLAMA_ENABLED) {
    // No reachable LAN bind, production use, remote-OpenAI fallback, or browser origins outside loopback.
    const loopback = (value:string) => {
      try { return ['localhost','127.0.0.1','[::1]'].includes(new URL(value).hostname); }
      catch { return false; }
    };
    if (v.NODE_ENV!=='development' || v.COREASTRO_REMOTE_AI_ENABLED || !v.COREASTRO_APPLICATION_AI_ENABLED ||
        !['localhost','127.0.0.1','::1','[::1]'].includes(v.HOST) ||
        v.ALLOWED_ORIGINS.some(origin => !loopback(origin)) ||
        v.COREASTRO_DEV_OLLAMA_TIMEOUT_MS>=v.REQUEST_DEADLINE_MS)
      ctx.addIssue({code:'custom',path:['COREASTRO_DEV_OLLAMA_ENABLED'],message:'Local development only: loopback bind/origins, app AI enabled, OpenAI remote disabled, timeout below deadline'});
  }
  if (v.DB_TLS_REQUIRED) {
    try {
      const url=new URL(v.DATABASE_URL);
      // pg connection-string TLS parameters can override the explicit SSL object.
      if ([...url.searchParams.keys()].some(k=>/^(ssl|uselibpqcompat)/i.test(k)))
        ctx.addIssue({code:'custom',path:['DATABASE_URL'],message:'Use explicit DB_TLS_REQUIRED without URL SSL parameters'});
    } catch {/* DATABASE_URL already validated */}
  }
  if (v.DB_LOCK_TIMEOUT_MS > v.DB_STATEMENT_TIMEOUT_MS) ctx.addIssue({code:'custom',path:['DB_LOCK_TIMEOUT_MS'],message:'Exceeds statement timeout'});
});
export type ServerConfig = z.infer<typeof schema>;
export function parseServerConfig(env: NodeJS.ProcessEnv): ServerConfig {
  const result = schema.safeParse(env);
  if (!result.success) throw new Error('Invalid server configuration: ' + [...new Set(result.error.issues.map(i => i.path.join('.')))].join(', '));
  return result.data;
}
