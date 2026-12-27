import type { Pool } from 'pg';

const tables = ['schema_migrations','users','tenants','tenant_memberships','analyses',
  'quota_buckets','quota_locks','ai_governance_policy','ai_governance_operations','ai_governance_audit',
  'quota_leases','ai_audit'] as const;
const required = [
  ['schema_migrations','SELECT'],['users','SELECT'],['tenants','SELECT'],['tenant_memberships','SELECT'],
  ['analyses','SELECT'],['analyses','INSERT'],['quota_buckets','SELECT'],['quota_buckets','INSERT'],
  ['quota_locks','SELECT'],['quota_locks','INSERT'],['ai_governance_policy','SELECT'],['ai_governance_policy','INSERT'],
  ['ai_governance_operations','SELECT'],['ai_governance_operations','INSERT'],['ai_governance_audit','SELECT'],['ai_governance_audit','INSERT']
];
const columns:Record<string,readonly string[]>={
  // FOR SHARE/UPDATE requires UPDATE on at least one column. Immutable metadata
  // columns on trusted analyses are protected by the existing trigger.
  users:['created_at'],tenants:['created_at'],tenant_memberships:['created_at'],analyses:['updated_at'],
  quota_locks:['scope_key'],quota_buckets:['charged_count','charged_cost_microusd'],
  ai_governance_policy:['halted_at'],ai_governance_operations:['finished_at','outcome','actual_cost_microusd',
    'provider_model','provider_pricing_version','provider_count_tokens','provider_input_tokens','provider_output_tokens','hold_until_expiry']
};

/** Fail startup on an owner/admin role or missing runtime permissions. Direct
 * grants only, no SET ROLE escape through group membership. External DB/network
 * privilege review remains necessary, including privileges outside public. */
export async function assertRuntimeRole(pool:Pool):Promise<void> {
  const result=await pool.query<{ok:boolean}>(`
    SELECT NOT (r.rolsuper OR r.rolcreatedb OR r.rolcreaterole OR r.rolreplication OR r.rolbypassrls)
      AND NOT EXISTS (SELECT 1 FROM pg_auth_members WHERE member=r.oid)
      AND NOT has_database_privilege(current_user,current_database(),'CREATE')
      AND NOT has_schema_privilege(current_user,'public','CREATE')
      AND NOT EXISTS (
        SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
        WHERE n.nspname='public' AND c.relname=ANY($1::text[]) AND pg_has_role(current_user,c.relowner,'USAGE'))
      AND NOT EXISTS (
        SELECT 1 FROM unnest($1::text[]) t(name) CROSS JOIN unnest(ARRAY['DELETE','TRUNCATE','TRIGGER','UPDATE','REFERENCES']) p(priv)
        WHERE has_table_privilege(current_user,'public.'||t.name,p.priv))
      AND NOT EXISTS (
        SELECT 1 FROM unnest($1::text[]) t(name) CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','REFERENCES']) p(priv)
        WHERE has_any_column_privilege(current_user,'public.'||t.name,p.priv||' WITH GRANT OPTION'))
      AND NOT EXISTS (
        SELECT 1 FROM unnest(ARRAY['schema_migrations','users','tenants','tenant_memberships','quota_leases','ai_audit']) t(name)
        WHERE has_any_column_privilege(current_user,'public.'||t.name,'INSERT'))
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements($2::jsonb) v
        WHERE NOT has_table_privilege(current_user,'public.'||(v->>0),v->>1))
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_each($3::jsonb) e CROSS JOIN LATERAL jsonb_array_elements_text(e.value) col(name)
        WHERE NOT has_column_privilege(current_user,'public.'||e.key,col.name,'UPDATE'))
      AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns c
        WHERE c.table_schema='public' AND c.table_name=ANY($1::text[])
          AND has_column_privilege(current_user,'public.'||c.table_name,c.column_name,'UPDATE')
          AND NOT COALESCE(($3::jsonb->c.table_name) ? c.column_name,false))
      AND has_sequence_privilege(current_user,'public.ai_governance_audit_id_seq','USAGE') AS ok
    FROM pg_roles r WHERE r.rolname=current_user
  `,[tables,JSON.stringify(required),JSON.stringify(columns)]);
  if(result.rows[0]?.ok!==true) throw new Error('Runtime database role is not least privilege');
}
