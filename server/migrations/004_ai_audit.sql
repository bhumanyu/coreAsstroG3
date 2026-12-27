CREATE TABLE ai_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, request_id uuid NOT NULL,
 tenant_id text NOT NULL, user_id text NOT NULL, analysis_id text NOT NULL,
 task text NOT NULL, outcome_code text NOT NULL, accepted_count integer NOT NULL DEFAULT 0 CHECK(accepted_count>=0), rejected_count integer NOT NULL DEFAULT 0 CHECK(rejected_count>=0),
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(tenant_id,user_id) REFERENCES tenant_memberships(tenant_id,user_id),
 FOREIGN KEY(tenant_id,analysis_id) REFERENCES analyses(tenant_id,id)
);
CREATE INDEX ai_audit_tenant_time_idx ON ai_audit(tenant_id,created_at);
