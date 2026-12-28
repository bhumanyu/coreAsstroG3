import type {Pool,PoolClient} from 'pg';
import {isOpaqueId} from '../auth/identityRepository';
import {readMigrations} from '../database/migrate';

export type AuditTarget={tenant:string;user:string};
export type AuditSelection={kind:'request';id:string}|{kind:'day';day:string};
export function parseAuditSelection(args:string[]):AuditSelection{
  if(args.length!==2)throw new Error('Invalid selection');
  const [mode,value]=args;
  if(mode==='request'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value))return {kind:'request',id:value};
  if(mode==='day'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&
      new Date(value).toISOString().slice(0,10)===value)return {kind:'day',day:value};
  throw new Error('Invalid selection');
}

// Reserved and terminal records are atomic. EXPIRED may also be an observation
// recorded before a late worker settles; it is not necessarily the terminal.
const evidence = `SELECT o.*,
    count(a.id) FILTER (WHERE a.event='RESERVED') AS reserved_events,
    count(a.id) FILTER (WHERE a.event=o.outcome) AS terminal_events,
    count(a.id) FILTER (WHERE a.event='EXPIRED') AS expiry_events,
    count(a.id) FILTER (WHERE a.event NOT IN ('RESERVED','EXPIRED') AND a.event IS DISTINCT FROM o.outcome) AS unexpected_events,
    count(a.id) FILTER (WHERE ROW(a.request_id,a.tenant_id,a.user_id,a.kind,a.policy_fingerprint)
      IS DISTINCT FROM ROW(o.request_id,o.tenant_id,o.user_id,o.kind,o.policy_fingerprint)) AS mismatched_events
  FROM selected o LEFT JOIN ai_governance_audit a ON a.lease_id=o.lease_id GROUP BY
    o.lease_id,o.request_id,o.tenant_id,o.user_id,o.kind,o.task,o.policy_fingerprint,o.window_start,
    o.created_at,o.expires_at,o.finished_at,o.outcome,o.reserved_cost_microusd,o.actual_cost_microusd,
    o.provider_model,o.provider_pricing_version,o.provider_count_tokens,o.provider_input_tokens,o.provider_output_tokens,
    o.hold_until_expiry,o.consent_version,o.provider_target`;
const consistent=`reserved_events=1 AND mismatched_events=0 AND unexpected_events=0
  AND (outcome IS NULL OR terminal_events=1)`;
const selectFields=`lease_id,request_id,tenant_id,user_id,kind,task,policy_fingerprint,window_start,created_at,expires_at,finished_at,
  outcome,reserved_cost_microusd,actual_cost_microusd,provider_model,provider_pricing_version,provider_count_tokens,
  provider_input_tokens,provider_output_tokens,hold_until_expiry,consent_version,provider_target`;

async function requestReport(c:PoolClient,t:AuditTarget,id:string){
  const {rows}=await c.query(`WITH selected AS (
    SELECT ${selectFields} FROM ai_governance_operations WHERE tenant_id=$1 AND user_id=$2 AND request_id=$3
  ), e AS (${evidence})
  SELECT request_id as "requestId",kind,task,consent_version as "consentVersion",provider_target as "selectedProvider",
    CASE WHEN provider_model IS NOT NULL THEN 'OPENAI_TELEMETRY'
         WHEN provider_target='ollama-dev' AND actual_cost_microusd=0 THEN 'LOCAL_ZERO_EXTERNAL_COST'
         WHEN kind='ANALYSIS_CREATE' THEN 'NO_PROVIDER'
         ELSE 'UNVERIFIED' END AS "costEvidence",
    provider_model AS "telemetryModel",provider_pricing_version AS "pricingVersion",
    provider_count_tokens AS "countTokens",provider_input_tokens AS "inputTokens",provider_output_tokens AS "outputTokens",
    reserved_cost_microusd::text AS "reservedMicrousd",actual_cost_microusd::text AS "reportedCostMicrousd",
    GREATEST(reserved_cost_microusd,COALESCE(actual_cost_microusd,0))::text AS "chargedMicrousd",
    outcome,window_start AS "windowStart",finished_at AS "finishedAt",
    CASE WHEN finished_at IS NULL AND expires_at<=transaction_timestamp() THEN 'UNSETTLED_EXPIRED'
         WHEN finished_at IS NULL THEN 'ACTIVE'
         WHEN hold_until_expiry AND expires_at>transaction_timestamp() THEN 'HELD'
         ELSE 'SETTLED' END AS state,
    expiry_events>0 AS "expiryObserved",(${consistent}) AS "auditConsistent"
    FROM e`,[t.tenant,t.user,id]);
  const denied=await c.query(`SELECT event,kind,created_at AS "recordedAt" FROM ai_governance_audit
    WHERE tenant_id=$1 AND user_id=$2 AND request_id=$3 AND lease_id IS NULL`,[t.tenant,t.user,id]);
  if(rows.length===0)return denied.rows.length===1
    ?{status:'DENIED',requestId:id,...denied.rows[0],chargedMicrousd:'0'}
    :{status:'NOT_FOUND',requestId:id};
  const r=rows[0];
  return {status:r.auditConsistent&&denied.rows.length===0&&r.state==='SETTLED'&&r.outcome==='SUCCEEDED'&&
    r.consentVersion!==null&&r.costEvidence!=='UNVERIFIED'?'VERIFIED':'REVIEW',...r,
    auditConsistent:r.auditConsistent&&denied.rows.length===0};
}

async function dayReport(c:PoolClient,t:AuditTarget,day:string){
  // Retention can remove operations after 30 days while preserving quota.
  const date=await c.query<{ok:boolean}>(`SELECT $1::date BETWEEN (transaction_timestamp() AT TIME ZONE 'UTC')::date-29
    AND (transaction_timestamp() AT TIME ZONE 'UTC')::date AS ok`,[day]);
  if(date.rows[0]?.ok!==true)throw new Error('Outside reconciliation window');
  const {rows}=await c.query(`WITH selected AS (
    SELECT ${selectFields} FROM ai_governance_operations WHERE tenant_id=$1 AND user_id=$2
      AND window_start=($3::date::timestamp AT TIME ZONE 'UTC')
  ), e AS (${evidence})
  SELECT count(*)::text AS "expectedRequests",
    COALESCE(sum(GREATEST(reserved_cost_microusd,COALESCE(actual_cost_microusd,0))),0)::text AS "expectedChargeMicrousd",
    COALESCE(sum(actual_cost_microusd) FILTER (WHERE provider_model IS NOT NULL),0)::text AS "openAiEstimatedMicrousd",
    count(*) FILTER (WHERE provider_target='ollama-dev')::text AS "localSelected",
    count(*) FILTER (WHERE provider_target='ollama-dev' AND actual_cost_microusd=0)::text AS "localReportedZero",
    count(*) FILTER (WHERE kind='EXPLANATION' AND provider_model IS NULL AND
      (provider_target IS DISTINCT FROM 'ollama-dev' OR actual_cost_microusd IS DISTINCT FROM 0))::text AS "unverifiedProviderCosts",
    count(*) FILTER (WHERE kind='EXPLANATION' AND consent_version IS NULL)::text AS "missingConsent",
    count(*) FILTER (WHERE finished_at IS NULL AND expires_at>transaction_timestamp())::text AS active,
    count(*) FILTER (WHERE finished_at IS NULL AND expires_at<=transaction_timestamp())::text AS "unsettledExpired",
    count(*) FILTER (WHERE hold_until_expiry AND expires_at>transaction_timestamp())::text AS held,
    count(*) FILTER (WHERE NOT (${consistent}))::text AS "auditAnomalies",
    count(*) FILTER (WHERE outcome='SUCCEEDED')::text AS succeeded,
    count(*) FILTER (WHERE outcome IS NOT NULL AND outcome<>'SUCCEEDED')::text AS "otherSettled"
    FROM e`,[t.tenant,t.user,day]);
  const bucket=(await c.query(`SELECT charged_count::text AS "chargedRequests",charged_cost_microusd::text AS "chargedMicrousd"
    FROM quota_buckets WHERE scope='PRINCIPAL' AND scope_key=$1 AND window_start=($2::date::timestamp AT TIME ZONE 'UTC')`,
    ['AI-05E-v1:'+JSON.stringify([t.tenant,t.user]),day])).rows[0]??{chargedRequests:'0',chargedMicrousd:'0'};
  const denied=(await c.query(`SELECT count(*)::text AS denied FROM ai_governance_audit
    WHERE tenant_id=$1 AND user_id=$2 AND lease_id IS NULL AND created_at>=($3::date::timestamp AT TIME ZONE 'UTC')
    AND created_at<(($3::date+1)::timestamp AT TIME ZONE 'UTC')`,[t.tenant,t.user,day])).rows[0];
  const row=rows[0], matches=row.expectedRequests===bucket.chargedRequests&&row.expectedChargeMicrousd===bucket.chargedMicrousd;
  return {status:matches&&row.auditAnomalies==='0'&&row.unsettledExpired==='0'&&row.active==='0'&&row.held==='0'&&
    row.missingConsent==='0'&&row.unverifiedProviderCosts==='0'?'RECONCILED':'REVIEW',day,quotaMatches:matches,...row,...bucket,...denied};
}

/** Offline operator tool only. A single repeatable-read snapshot prevents a
 * settlement between reads from appearing as a false accounting discrepancy. */
export async function auditReport(pool:Pool,target:AuditTarget,selection:AuditSelection,database:string,
  migrationDirectory:URL=new URL('../../migrations/',import.meta.url)){
  if(!isOpaqueId(target.tenant)||!isOpaqueId(target.user)||!database)throw new Error('Invalid audit target');
  // Tests load this module from server/src/activation; the operator CLI is bundled
  // into server/dist. The caller supplies the directory relative to its entrypoint.
  // Never fall back to a partial ledger or skip checksum comparison.
  const migrations=await readMigrations(migrationDirectory);
  const c=await pool.connect();let destroy=false;
  try{
    await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const db=await c.query('SELECT current_database() AS name');
    if(db.rows[0]?.name!==database)throw new Error('Unexpected database');
    const ledger=await c.query<{name:string;checksum:string}>('SELECT name, checksum FROM schema_migrations');
    if(ledger.rows.length!==migrations.length||!migrations.every(m=>ledger.rows.some(r=>r.name===m.name&&r.checksum===m.checksum)))
      throw new Error('Migration ledger mismatch');
    const member=await c.query('SELECT 1 FROM tenant_memberships WHERE tenant_id=$1 AND user_id=$2',[target.tenant,target.user]);
    if(member.rowCount!==1)throw new Error('Unknown audit principal');
    const policy=await c.query('SELECT halted_at IS NOT NULL AS halted FROM ai_governance_policy WHERE singleton=true');
    const data=selection.kind==='request'?await requestReport(c,target,selection.id):await dayReport(c,target,selection.day);
    await c.query('COMMIT');
    return {schemaVersion:'LA-07-v1',policyHalted:policy.rows[0]?.halted??null,...data};
  }catch(e){try{await c.query('ROLLBACK');}catch{destroy=true;}throw e;}
  finally{c.release(destroy);}
}
