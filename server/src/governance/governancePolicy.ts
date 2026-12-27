import { z } from 'zod';
import { fingerprint, freezeJson } from '../analysis/canonicalJson';

const scope = z.object({
  dailyRequests: z.number().int().min(1).max(1_000_000),
  dailyCostMicrousd: z.number().int().min(0).max(1_000_000_000_000),
  concurrent: z.number().int().min(1).max(1000),
}).strict();
const schema = z.object({
  global: scope, tenant: scope, principal: scope,
  leaseMs: z.number().int().min(1000).max(300_000),
  explanationCostMicrousd: z.number().int().min(1).max(1_000_000_000),
}).strict().superRefine((p, ctx) => {
  for (const key of ['dailyRequests','dailyCostMicrousd','concurrent'] as const) {
    if (p.principal[key] > p.tenant[key] || p.tenant[key] > p.global[key])
      ctx.addIssue({code:'custom',path:[key],message:'Principal <= tenant <= global required'});
  }
  if (p.explanationCostMicrousd > p.principal.dailyCostMicrousd)
    ctx.addIssue({code:'custom',path:['explanationCostMicrousd'],message:'Must fit principal budget'});
});

export type GovernancePolicy = Readonly<z.infer<typeof schema>>;
export const GOVERNANCE_POLICY_VERSION = 'AI-05E-v1';

// Conservative development defaults, not provider pricing or production sizing.
export const DEFAULT_GOVERNANCE_POLICY: GovernancePolicy = freezeJson({
  global: { dailyRequests: 1000, dailyCostMicrousd: 5_000_000, concurrent: 2 },
  tenant: { dailyRequests: 100, dailyCostMicrousd: 1_000_000, concurrent: 2 },
  principal: { dailyRequests: 20, dailyCostMicrousd: 250_000, concurrent: 1 },
  leaseMs: 60_000, explanationCostMicrousd: 50_000,
});

export function validateGovernancePolicy(value: unknown) {
  const policy = freezeJson(schema.parse(value));
  return Object.freeze({ policy, fingerprint: fingerprint({ version: GOVERNANCE_POLICY_VERSION, policy }) });
}

/** Fixed UTC day, independent of the connection/application time zone. */
export function utcQuotaWindow(instant: Date) {
  if (!Number.isFinite(instant.getTime())) throw new Error('Invalid quota clock');
  const start=new Date(instant); start.setUTCHours(0,0,0,0);
  return {start,end:new Date(start.getTime()+86_400_000)};
}
