CREATE TABLE quota_buckets (
 scope text NOT NULL CHECK(scope IN ('GLOBAL','TENANT','PRINCIPAL')), scope_key text NOT NULL,
 window_start timestamptz NOT NULL, window_end timestamptz NOT NULL CHECK(window_end>window_start),
 charged_count bigint NOT NULL DEFAULT 0 CHECK(charged_count>=0), PRIMARY KEY(scope,scope_key,window_start)
);
CREATE TABLE quota_locks (scope text NOT NULL, scope_key text NOT NULL, PRIMARY KEY(scope,scope_key));
CREATE TABLE quota_leases (
 id uuid PRIMARY KEY, tenant_id text NOT NULL, user_id text NOT NULL, analysis_id text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL, released_at timestamptz,
 FOREIGN KEY(tenant_id,user_id) REFERENCES tenant_memberships(tenant_id,user_id),
 FOREIGN KEY(tenant_id,analysis_id) REFERENCES analyses(tenant_id,id), CHECK(expires_at>created_at)
);
CREATE INDEX quota_active_leases_idx ON quota_leases(tenant_id,user_id,expires_at) WHERE released_at IS NULL;
