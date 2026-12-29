import { randomUUID } from 'node:crypto';
import type { Pool, PoolClient } from 'pg';
import { z } from 'zod';
import { isOpaqueId, type Principal } from '../auth/identityRepository';
import { isRevisionId, SNAPSHOT_SCHEMA } from '../analysis/trustedSnapshot';
import { isAi03Task, type Ai03Task } from '../../../src/ai/types/ai03Task';
import { AI05F_MODEL, AI05F_PRICING_VERSION, estimatedCost, isProviderTokenCount, MAX_INPUT_TOKENS, type ProviderUsage } from '../ai/openAiResponses';
import { APPLICATION_CONSENT_VERSION, OLLAMA_APPLICATION_CONSENT_VERSION } from '../../../src/ai/application/applicationContract';
import { validateGovernancePolicy, utcQuotaWindow, type GovernancePolicy } from './governancePolicy';

const operationSchema = z.discriminatedUnion('kind', [
  z.object({kind:z.literal('ANALYSIS_CREATE'),consentVersion:z.enum([APPLICATION_CONSENT_VERSION,OLLAMA_APPLICATION_CONSENT_VERSION]).optional()}).strict(),
  z.object({kind:z.literal('EXPLANATION'),analysisId:z.string().refine(isRevisionId),
    revisionId:z.string().refine(isRevisionId),snapshotHash:z.string().regex(/^[0-9a-f]{64}$/),
    task:z.custom<Ai03Task>(isAi03Task),providerTarget:z.enum(['openai','ollama-dev']).optional(),consentVersion:z.enum([APPLICATION_CONSENT_VERSION,OLLAMA_APPLICATION_CONSENT_VERSION]).optional()}).strict(),
]);
export type GovernanceOperation = Readonly<z.infer<typeof operationSchema>>;
export type GovernanceLease = Readonly<{ leaseId: string; requestId: string; expiresAtMs: number; reservedCostMicrousd: number }>;
export type ReservationResult = { ok: true; lease: GovernanceLease } |
  { ok: false; reason: 'UNAVAILABLE' | 'LIMIT' | 'HALTED' | 'DUPLICATE' };
export type FinishOutcome = 'SUCCEEDED' | 'REJECTED' | 'FAILED' | 'CANCELLED';
export type ProviderSettlement = Readonly<{usage?:ProviderUsage; holdUntilExpiry?:boolean; contractViolation?:boolean}>;
type Terminal = FinishOutcome | 'PROVIDER_CONTRACT_VIOLATION' | 'EXPIRED' | 'ACCESS_REVOKED' | 'COST_OVERRUN' | 'HALTED';
type FinishResult = Readonly<{ outcome: Terminal; newlySettled: boolean }>;
type Scope = 'GLOBAL' | 'TENANT' | 'PRINCIPAL';
type ScopeLimit = { scope: Scope; key: string; dailyRequests: number; dailyCostMicrousd: number; concurrent: number };
type OperationRow = {
  lease_id: string; request_id: string; tenant_id: string; user_id: string; kind: GovernanceOperation['kind'];
  analysis_id: string|null; revision_id: string|null; snapshot_hash: string|null;
  task: Ai03Task|null; policy_fingerprint: string; window_start: Date; expires_at: Date;
  token_expires_at: Date; reserved_cost_microusd: string; outcome: Terminal|null; provider_target:'openai'|'ollama-dev'|null;
};
const NAMESPACE = 'AI-05E-v1:';
const LOCK_KEY = NAMESPACE + 'admission';
// Private rollback sentinel; only a confirmed rollback can become a typed denial.
const RESERVATION_EXPIRED = Symbol('reservation-expired');
const validPrincipal = (p: Principal) => isOpaqueId(p.subject) && isOpaqueId(p.tenantId) &&
  Number.isSafeInteger(p.expiresAtMs) && p.expiresAtMs > Date.now();

function scopes(policy: GovernancePolicy, tenantId: string, userId: string): ScopeLimit[] {
  return [
    {scope:'GLOBAL',key:NAMESPACE+'global',...policy.global},
    {scope:'TENANT',key:NAMESPACE+tenantId,...policy.tenant},
    {scope:'PRINCIPAL',key:NAMESPACE+JSON.stringify([tenantId,userId]),...policy.principal},
  ];
}

// A single row lock serializes quota decisions across all processes. It is
// held only for short DB operations, never while astrology or AI runs.
async function transaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let destroy = false;
  try {
    await client.query('BEGIN');
    await client.query("INSERT INTO quota_locks(scope,scope_key) VALUES ('GLOBAL',$1) ON CONFLICT DO NOTHING",[LOCK_KEY]);
    await client.query("SELECT 1 FROM quota_locks WHERE scope='GLOBAL' AND scope_key=$1 FOR UPDATE",[LOCK_KEY]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (rollbackError) {
      destroy = true;
      // Do not misreport an uncertain rollback as an ordinary denial.
      if (error === RESERVATION_EXPIRED) throw new Error('Governance rollback failed', {cause:rollbackError});
    }
    throw error;
  } finally { client.release(destroy); }
}

async function now(client: PoolClient): Promise<Date> {
  return (await client.query<{now:Date}>("SELECT date_trunc('milliseconds',clock_timestamp()) AS now")).rows[0].now;
}

async function authorized(client: PoolClient, principal: Principal, op: GovernanceOperation): Promise<boolean> {
  const values = [principal.tenantId, principal.subject, principal.expiresAtMs];
  const membership = await client.query(`
    SELECT 1 FROM tenant_memberships m JOIN users u ON u.id=m.user_id JOIN tenants t ON t.id=m.tenant_id
    WHERE m.tenant_id=$1 AND m.user_id=$2 AND m.revoked_at IS NULL AND u.disabled_at IS NULL AND t.disabled_at IS NULL
      AND clock_timestamp()<to_timestamp($3::double precision/1000)
    FOR SHARE OF m,u,t`,values);
  if (!membership.rowCount) return false;
  if (op.kind === 'ANALYSIS_CREATE') return true;
  const analysis = await client.query(`
    SELECT 1 FROM analyses WHERE tenant_id=$1 AND owner_user_id=$2
      AND id=$3 AND revision_id=$4 AND snapshot_hash=$5 AND schema_version=$6
      AND expires_at>clock_timestamp() AND revoked_at IS NULL AND deleted_at IS NULL
    FOR SHARE`,[principal.tenantId,principal.subject,op.analysisId,op.revisionId,op.snapshotHash,SNAPSHOT_SCHEMA]);
  return analysis.rowCount === 1;
}

function operationOf(row: OperationRow): GovernanceOperation {
  return row.kind === 'ANALYSIS_CREATE' ? {kind:row.kind} :
    {kind:row.kind,analysisId:row.analysis_id!,revisionId:row.revision_id!,snapshotHash:row.snapshot_hash!,task:row.task!};
}
function principalOf(row: OperationRow): Principal {
  return {tenantId:row.tenant_id,subject:row.user_id,expiresAtMs:row.token_expires_at.getTime()};
}
async function audit(client: PoolClient, requestId: string, leaseId: string|null, tenantId: string, userId: string,
  kind: GovernanceOperation['kind'], event: string, fingerprint: string) {
  await client.query(`INSERT INTO ai_governance_audit(request_id,lease_id,tenant_id,user_id,kind,event,policy_fingerprint)
    VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING`,[requestId,leaseId,tenantId,userId,kind,event,fingerprint]);
}

async function readPolicy(client: PoolClient, fingerprint: string) {
  await client.query('INSERT INTO ai_governance_policy(singleton,fingerprint) VALUES(true,$1) ON CONFLICT DO NOTHING',[fingerprint]);
  const row = (await client.query<{fingerprint:string;halted_at:Date|null}>('SELECT fingerprint,halted_at FROM ai_governance_policy WHERE singleton=true')).rows[0];
  if (row.fingerprint !== fingerprint) throw new Error('Governance policy mismatch');
  return row;
}

async function selectLease(client: PoolClient, lease: GovernanceLease) {
  return (await client.query<OperationRow>('SELECT * FROM ai_governance_operations WHERE lease_id=$1 AND request_id=$2',[lease.leaseId,lease.requestId])).rows[0];
}
function checkLease(lease: GovernanceLease) {
  if (!isRevisionId(lease.leaseId) || !isRevisionId(lease.requestId)) throw new Error('Invalid lease capability');
}

/** Internal service. Never accept principal, cost, policy, or lease from HTTP request JSON. */
export function createGovernanceService(pool: Pool, configuredPolicy: unknown) {
  const {policy,fingerprint} = validateGovernancePolicy(configuredPolicy);
  return {
    async reserve(principal: Principal, operation: GovernanceOperation, requestId: string, signal?: AbortSignal): Promise<ReservationResult> {
      signal?.throwIfAborted();
      const parsed = operationSchema.safeParse(operation);
      if (!validPrincipal(principal) || !parsed.success || !isRevisionId(requestId)) return {ok:false,reason:'UNAVAILABLE'};
      const p = {...principal}, op = parsed.data;
      return transaction<ReservationResult>(pool, async client => {
        signal?.throwIfAborted();
        const state = await readPolicy(client,fingerprint);
        if (!await authorized(client,p,op)) return {ok:false,reason:'UNAVAILABLE'};
        const prior = await client.query("SELECT 1 FROM ai_governance_operations WHERE request_id=$1 UNION ALL SELECT 1 FROM ai_governance_audit WHERE request_id=$1 AND lease_id IS NULL LIMIT 1",[requestId]);
        if (prior.rowCount) return {ok:false,reason:'DUPLICATE'};
        const deny = async (reason:'LIMIT'|'HALTED'):Promise<ReservationResult> => {
          await audit(client,requestId,null,p.tenantId,p.subject,op.kind,reason==='LIMIT'?'DENIED_LIMIT':'DENIED_HALTED',fingerprint);
          signal?.throwIfAborted();
          return {ok:false,reason};
        };
        if (state.halted_at) return deny('HALTED');
        const instant = await now(client);
        if (p.expiresAtMs <= instant.getTime()) return {ok:false,reason:'UNAVAILABLE'};
        const {start:windowStart,end:windowEnd}=utcQuotaWindow(instant);
        const cost = op.kind === 'EXPLANATION' ? policy.explanationCostMicrousd : 0;
        const limits = scopes(policy,p.tenantId,p.subject);
        const concurrency = (await client.query<{global_count:string;tenant_count:string;principal_count:string}>(`
          SELECT count(*) AS global_count,
            count(*) FILTER (WHERE tenant_id=$1) AS tenant_count,
            count(*) FILTER (WHERE tenant_id=$1 AND user_id=$2) AS principal_count
          FROM ai_governance_operations WHERE (finished_at IS NULL OR hold_until_expiry) AND expires_at>$3`,
          [p.tenantId,p.subject,instant])).rows[0];
        const active = [concurrency.global_count,concurrency.tenant_count,concurrency.principal_count];
        for (let i=0;i<limits.length;i++) {
          const l=limits[i];
          const bucket = (await client.query<{charged_count:string;charged_cost_microusd:string}>(
            'SELECT charged_count,charged_cost_microusd FROM quota_buckets WHERE scope=$1 AND scope_key=$2 AND window_start=$3',
            [l.scope,l.key,windowStart])).rows[0];
          if (BigInt(active[i]) >= BigInt(l.concurrent) || BigInt(bucket?.charged_count??0)+1n > BigInt(l.dailyRequests) ||
              BigInt(bucket?.charged_cost_microusd??0)+BigInt(cost)>BigInt(l.dailyCostMicrousd)) return deny('LIMIT');
        }
        for (const l of limits) await client.query(`
          INSERT INTO quota_buckets(scope,scope_key,window_start,window_end,charged_count,charged_cost_microusd)
          VALUES($1,$2,$3,$4,1,$5)
          ON CONFLICT(scope,scope_key,window_start) DO UPDATE SET
            charged_count=quota_buckets.charged_count+1,
            charged_cost_microusd=quota_buckets.charged_cost_microusd+EXCLUDED.charged_cost_microusd`,
          [l.scope,l.key,windowStart,windowEnd,cost]);
        const leaseId = randomUUID(), expiresAt = new Date(instant.getTime()+policy.leaseMs);
        await client.query(`INSERT INTO ai_governance_operations
          (lease_id,request_id,tenant_id,user_id,kind,analysis_id,revision_id,snapshot_hash,task,policy_fingerprint,
           window_start,created_at,expires_at,token_expires_at,reserved_cost_microusd,consent_version,provider_target)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
          [leaseId,requestId,p.tenantId,p.subject,op.kind,op.kind==='EXPLANATION'?op.analysisId:null,
            op.kind==='EXPLANATION'?op.revisionId:null,op.kind==='EXPLANATION'?op.snapshotHash:null,
            op.kind==='EXPLANATION'?op.task:null,fingerprint,windowStart,instant,expiresAt,new Date(p.expiresAtMs),cost,op.consentVersion??null,op.kind==='EXPLANATION'?op.providerTarget??null:null]);
        await audit(client,requestId,leaseId,p.tenantId,p.subject,op.kind,'RESERVED',fingerprint);
        signal?.throwIfAborted();
        const finalTime=await now(client);
        signal?.throwIfAborted();
        if (p.expiresAtMs <= finalTime.getTime()) throw RESERVATION_EXPIRED;
        return {ok:true,lease:Object.freeze({leaseId,requestId,expiresAtMs:expiresAt.getTime(),reservedCostMicrousd:cost})};
      }).catch((error:unknown):ReservationResult=>{
        if (error===RESERVATION_EXPIRED) return {ok:false,reason:'UNAVAILABLE'};
        throw error;
      });
    },

    /** Owner-only current-day usage; never expose global or other-user counters. */
    async readOwnUsage(principal: Principal, signal?: AbortSignal) {
      signal?.throwIfAborted();
      if (!validPrincipal(principal)) return null;
      const p={...principal};
      return transaction(pool,async client=>{
        const state=await readPolicy(client,fingerprint);
        if (!await authorized(client,p,{kind:'ANALYSIS_CREATE'})) return null;
        const instant=await now(client);
        const {start,end}=utcQuotaWindow(instant);
        const scope=scopes(policy,p.tenantId,p.subject)[2];
        const usage=(await client.query<{charged_count:string;charged_cost_microusd:string}>(
          'SELECT charged_count,charged_cost_microusd FROM quota_buckets WHERE scope=$1 AND scope_key=$2 AND window_start=$3',
          [scope.scope,scope.key,start])).rows[0];
        const active=(await client.query<{count:string}>(`SELECT count(*) AS count FROM ai_governance_operations
          WHERE tenant_id=$1 AND user_id=$2 AND (finished_at IS NULL OR hold_until_expiry) AND expires_at>$3`,[p.tenantId,p.subject,instant])).rows[0];
        signal?.throwIfAborted();
        if (p.expiresAtMs<=(await now(client)).getTime()) return null;
        return Object.freeze({ windowStart:start.toISOString(),windowEnd:end.toISOString(),
          chargedRequests:Number(usage?.charged_count??0),chargedCostMicrousd:usage?.charged_cost_microusd??'0',
          activeLeases:Number(active.count),limits:Object.freeze({...policy.principal}),halted:!!state.halted_at });
      });
    },

    async isActive(lease: GovernanceLease, signal?: AbortSignal): Promise<boolean> {
      signal?.throwIfAborted(); checkLease(lease);
      return transaction(pool,async client=>{
        const state=await readPolicy(client,fingerprint);
        const row=await selectLease(client,lease);
        if (state.halted_at || !row || row.outcome || row.policy_fingerprint!==fingerprint ||
            row.expires_at <= await now(client)) return false;
        const allowed=await authorized(client,principalOf(row),operationOf(row));
        signal?.throwIfAborted();
        const time=await now(client);
        return allowed && row.expires_at>time && row.token_expires_at>time;
      });
    },

    // Expired leases are excluded from active counts immediately. This bounded
    // maintenance operation writes missing expiry events without settling the
    // lease, so a late worker can still report actual cost and overrun.
    async recordExpired(limit=100): Promise<number> {
      if (!Number.isInteger(limit) || limit<1 || limit>1000) throw new Error('Invalid expiry batch');
      return transaction(pool,async client=>{
        await readPolicy(client,fingerprint);
        const result=await client.query(`
          INSERT INTO ai_governance_audit(request_id,lease_id,tenant_id,user_id,kind,event,policy_fingerprint)
          SELECT o.request_id,o.lease_id,o.tenant_id,o.user_id,o.kind,'EXPIRED',o.policy_fingerprint
          FROM ai_governance_operations o
          WHERE o.finished_at IS NULL AND o.expires_at<=clock_timestamp()
            AND NOT EXISTS (SELECT 1 FROM ai_governance_audit a WHERE a.lease_id=o.lease_id AND a.event='EXPIRED')
          ORDER BY o.expires_at,o.lease_id LIMIT $1
          ON CONFLICT DO NOTHING`,[limit]);
        return result.rowCount??0;
      });
    },

    // Settling does not require a still-active principal: cleanup must work
    // after revocation, expiration, and caller abort. Requests/cost are never refunded.
    async finish(lease: GovernanceLease, outcome: FinishOutcome, actualCostMicrousd?: number, provider?: ProviderSettlement): Promise<FinishResult> {
      checkLease(lease);
      if (!['SUCCEEDED','REJECTED','FAILED','CANCELLED'].includes(outcome) ||
          (actualCostMicrousd!==undefined && (!Number.isSafeInteger(actualCostMicrousd) || actualCostMicrousd<0)))
        throw new Error('Invalid governance settlement');
      const details=provider ? {...provider,usage:provider.usage ? {...provider.usage}:undefined}:undefined;
      const u=details?.usage;
      if ((details?.holdUntilExpiry || details?.contractViolation) && outcome==='SUCCEEDED') throw new Error('Invalid provider settlement');
      if (u && (u.model!==AI05F_MODEL || u.pricingVersion!==AI05F_PRICING_VERSION ||
          !Number.isInteger(u.countTokens) || u.countTokens<1 || u.countTokens>MAX_INPUT_TOKENS ||
          !isProviderTokenCount(u.inputTokens) || !isProviderTokenCount(u.outputTokens) ||
          !isProviderTokenCount(u.inputTokens+u.outputTokens) ||
          estimatedCost(u.countTokens+u.inputTokens,u.outputTokens)!==actualCostMicrousd))
        throw new Error('Invalid provider usage');
      return transaction(pool,async client=>{
        const state=await readPolicy(client,fingerprint);
        const row=await selectLease(client,lease);
        if (!row || row.policy_fingerprint!==fingerprint) throw new Error('Unknown governance lease');
        if (row.outcome) return {outcome:row.outcome,newlySettled:false};
        if (row.kind==='ANALYSIS_CREATE' && (details || (actualCostMicrousd!==undefined && actualCostMicrousd!==0)))
          throw new Error('Analysis creation cannot report provider cost');
        if(row.provider_target==='ollama-dev' && (u || (actualCostMicrousd!==undefined && actualCostMicrousd!==0)))
          throw new Error('Ollama cannot report OpenAI cost or usage');
        const reserved=BigInt(row.reserved_cost_microusd);
        const overrun=actualCostMicrousd!==undefined && BigInt(actualCostMicrousd)>reserved;
        let terminal:Terminal=outcome;
        if (overrun) {
          terminal='COST_OVERRUN';
          const extra=BigInt(actualCostMicrousd!)-reserved;
          for (const l of scopes(policy,row.tenant_id,row.user_id)) {
            const updated=await client.query(`UPDATE quota_buckets SET charged_cost_microusd=charged_cost_microusd+$4
              WHERE scope=$1 AND scope_key=$2 AND window_start=$3`,[l.scope,l.key,row.window_start,extra.toString()]);
            if (updated.rowCount!==1) throw new Error('Missing governance charge');
          }
          await client.query('UPDATE ai_governance_policy SET halted_at=COALESCE(halted_at,clock_timestamp()) WHERE singleton=true');
        } else if (details?.contractViolation) {
          terminal='PROVIDER_CONTRACT_VIOLATION';
          await client.query('UPDATE ai_governance_policy SET halted_at=COALESCE(halted_at,clock_timestamp()) WHERE singleton=true');
        } else if (row.expires_at<=await now(client)) terminal='EXPIRED';
        else if (outcome==='SUCCEEDED') {
          if (state.halted_at) terminal='HALTED';
          else if (!await authorized(client,principalOf(row),operationOf(row))) terminal='ACCESS_REVOKED';
          const time=await now(client);
          if (row.expires_at<=time) terminal='EXPIRED';
          else if(terminal!=='HALTED' && row.token_expires_at<=time) terminal='ACCESS_REVOKED';
        }
        await client.query(`UPDATE ai_governance_operations SET finished_at=clock_timestamp(),outcome=$2,actual_cost_microusd=$3,
          provider_model=$4,provider_pricing_version=$5,provider_count_tokens=$6,provider_input_tokens=$7,provider_output_tokens=$8,hold_until_expiry=$9 WHERE lease_id=$1`,
          [row.lease_id,terminal,actualCostMicrousd??null,u?.model??null,u?.pricingVersion??null,u?.countTokens??null,
            u?.inputTokens??null,u?.outputTokens??null,details?.holdUntilExpiry??false]);
        await audit(client,row.request_id,row.lease_id,row.tenant_id,row.user_id,row.kind,terminal,fingerprint);
        return {outcome:terminal,newlySettled:true};
      });
    },
  };
}
export type GovernanceService = ReturnType<typeof createGovernanceService>;
