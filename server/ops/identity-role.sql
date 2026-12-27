-- Run with psql as schema owner against the dedicated application database.
-- Create a fresh restricted LOGIN separately. Never grant this to the HTTP role.
\set ON_ERROR_STOP on
BEGIN;
GRANT USAGE ON SCHEMA public TO :"identity_role";
GRANT SELECT ON public.schema_migrations, public.users, public.tenants, public.tenant_memberships TO :"identity_role";
GRANT INSERT(id) ON public.tenants TO :"identity_role";
GRANT INSERT(id,issuer,subject) ON public.users TO :"identity_role";
GRANT INSERT(tenant_id,user_id), UPDATE(revoked_at) ON public.tenant_memberships TO :"identity_role";
-- PostgreSQL row locking requires UPDATE on at least one column.
GRANT UPDATE(created_at) ON public.users, public.tenants TO :"identity_role";
COMMIT;
