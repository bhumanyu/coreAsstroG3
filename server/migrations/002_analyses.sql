CREATE TABLE analyses (
 id text PRIMARY KEY, tenant_id text NOT NULL, owner_user_id text NOT NULL,
 snapshot jsonb NOT NULL, snapshot_hash text NOT NULL CHECK (snapshot_hash ~ '^[0-9a-f]{64}$'),
 rule_version text NOT NULL CHECK (length(trim(rule_version))>0),
 interpretation_policy_version text NOT NULL CHECK (length(trim(interpretation_policy_version))>0),
 engine_version text NOT NULL, schema_version text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz, deleted_at timestamptz, revoked_at timestamptz,
 FOREIGN KEY(tenant_id,owner_user_id) REFERENCES tenant_memberships(tenant_id,user_id), UNIQUE(tenant_id,id)
);
CREATE INDEX analyses_owner_idx ON analyses(tenant_id,owner_user_id);
