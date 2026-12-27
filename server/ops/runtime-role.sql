-- Run with psql as the dedicated migration/schema owner AFTER migrations.
-- Pass -v runtime_role=coreastro_runtime. Create the LOGIN separately, without
-- superuser, CREATEDB, CREATEROLE, replication, bypass RLS or group memberships.
-- Use a dedicated database; do not run against a shared public schema.
\set ON_ERROR_STOP on
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM :"runtime_role";
GRANT USAGE ON SCHEMA public TO :"runtime_role";
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM :"runtime_role";
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM :"runtime_role";
-- Existing column grants are not necessarily removed by table-level REVOKE.
-- Use a fresh dedicated runtime login; startup additionally checks column grants.
GRANT SELECT ON public.schema_migrations, public.users, public.tenants, public.tenant_memberships TO :"runtime_role";
GRANT SELECT, INSERT ON public.analyses, public.quota_locks, public.quota_buckets,
 public.ai_governance_policy, public.ai_governance_operations, public.ai_governance_audit TO :"runtime_role";
GRANT UPDATE(created_at) ON public.users, public.tenants, public.tenant_memberships TO :"runtime_role";
GRANT UPDATE(updated_at) ON public.analyses TO :"runtime_role";
GRANT UPDATE(scope_key) ON public.quota_locks TO :"runtime_role";
GRANT UPDATE(charged_count,charged_cost_microusd) ON public.quota_buckets TO :"runtime_role";
GRANT UPDATE(halted_at) ON public.ai_governance_policy TO :"runtime_role";
GRANT UPDATE(finished_at,outcome,actual_cost_microusd,provider_model,provider_pricing_version,
 provider_count_tokens,provider_input_tokens,provider_output_tokens,hold_until_expiry)
 ON public.ai_governance_operations TO :"runtime_role";
GRANT USAGE ON SEQUENCE public.ai_governance_audit_id_seq TO :"runtime_role";
COMMIT;
