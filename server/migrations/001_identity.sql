CREATE TABLE tenants (
 id text PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(), disabled_at timestamptz
);
CREATE TABLE users (
 id text PRIMARY KEY, issuer text NOT NULL, subject text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), disabled_at timestamptz, UNIQUE(issuer,subject)
);
CREATE TABLE tenant_memberships (
 tenant_id text NOT NULL REFERENCES tenants(id), user_id text NOT NULL REFERENCES users(id), created_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz, PRIMARY KEY(tenant_id,user_id)
);
