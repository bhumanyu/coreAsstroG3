-- AI-05E: preserve the AI-05B placeholder tables and historical checksums.
-- New namespace in quota_buckets prevents interpreting placeholder counters as governance usage.
ALTER TABLE quota_buckets ADD COLUMN charged_cost_microusd bigint NOT NULL DEFAULT 0
 CHECK (charged_cost_microusd >= 0);

-- All workers agree on exactly one configured policy. A cost overrun latches admission off.
CREATE TABLE ai_governance_policy (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
 halted_at timestamptz
);

-- Bind the exact immutable analysis identity and digest, rather than attaching
-- an independently valid revision ID to an unrelated analysis.
ALTER TABLE analyses ADD CONSTRAINT analyses_governance_revision_key
 UNIQUE (tenant_id,id,owner_user_id,revision_id,snapshot_hash);

CREATE TABLE ai_governance_operations (
 lease_id uuid PRIMARY KEY,
 request_id uuid NOT NULL UNIQUE,
 tenant_id text NOT NULL,
 user_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('ANALYSIS_CREATE','EXPLANATION')),
 analysis_id text,
 revision_id uuid,
 snapshot_hash text CHECK (snapshot_hash ~ '^[0-9a-f]{64}$'),
 task text CHECK (task IN ('CHART_SYNTHESIS','CAREER_ANALYSIS','WEALTH_ANALYSIS','LIFE_ANALYSIS_EXPLANATION')),
 policy_fingerprint text NOT NULL CHECK (policy_fingerprint ~ '^[0-9a-f]{64}$'),
 window_start timestamptz NOT NULL,
 created_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL CHECK (expires_at > created_at),
 token_expires_at timestamptz NOT NULL CHECK (token_expires_at > created_at),
 reserved_cost_microusd bigint NOT NULL CHECK (reserved_cost_microusd >= 0),
 finished_at timestamptz,
 outcome text CHECK (outcome IN ('SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN')),
 actual_cost_microusd bigint CHECK (actual_cost_microusd >= 0),
 CHECK ((kind='ANALYSIS_CREATE' AND analysis_id IS NULL AND revision_id IS NULL AND snapshot_hash IS NULL AND task IS NULL AND reserved_cost_microusd=0)
     OR (kind='EXPLANATION' AND analysis_id IS NOT NULL AND revision_id IS NOT NULL AND snapshot_hash IS NOT NULL AND task IS NOT NULL AND reserved_cost_microusd>0)),
 CHECK ((finished_at IS NULL AND outcome IS NULL AND actual_cost_microusd IS NULL)
     OR (finished_at IS NOT NULL AND outcome IS NOT NULL AND finished_at >= created_at)),
 FOREIGN KEY (tenant_id,user_id) REFERENCES tenant_memberships(tenant_id,user_id),
 FOREIGN KEY (tenant_id,analysis_id,user_id,revision_id,snapshot_hash)
   REFERENCES analyses(tenant_id,id,owner_user_id,revision_id,snapshot_hash)
);
CREATE INDEX ai_governance_active_idx ON ai_governance_operations(expires_at,tenant_id,user_id) WHERE finished_at IS NULL;

-- Minimal event records: no prompt, birth data, chart, token, or error payload.
CREATE TABLE ai_governance_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL,
 lease_id uuid REFERENCES ai_governance_operations(lease_id),
 tenant_id text NOT NULL,
 user_id text NOT NULL,
 kind text NOT NULL CHECK (kind IN ('ANALYSIS_CREATE','EXPLANATION')),
 event text NOT NULL CHECK (event IN ('RESERVED','DENIED_LIMIT','DENIED_HALTED','SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN')),
 policy_fingerprint text NOT NULL CHECK (policy_fingerprint ~ '^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY (tenant_id,user_id) REFERENCES tenant_memberships(tenant_id,user_id)
);
CREATE INDEX ai_governance_audit_tenant_time_idx ON ai_governance_audit(tenant_id,created_at);
CREATE UNIQUE INDEX ai_governance_audit_lease_event_idx ON ai_governance_audit(lease_id,event) WHERE lease_id IS NOT NULL;

-- Runtime updates may only settle a reservation once, not alter its identity,
-- original cost charge or deadline. Privileged retention deletion is separate.
CREATE FUNCTION prevent_governance_operation_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.finished_at IS NOT NULL OR
   ROW(NEW.lease_id,NEW.request_id,NEW.tenant_id,NEW.user_id,NEW.kind,NEW.analysis_id,NEW.revision_id,NEW.snapshot_hash,
       NEW.task,NEW.policy_fingerprint,NEW.window_start,NEW.created_at,NEW.expires_at,NEW.token_expires_at,NEW.reserved_cost_microusd)
   IS DISTINCT FROM
   ROW(OLD.lease_id,OLD.request_id,OLD.tenant_id,OLD.user_id,OLD.kind,OLD.analysis_id,OLD.revision_id,OLD.snapshot_hash,
       OLD.task,OLD.policy_fingerprint,OLD.window_start,OLD.created_at,OLD.expires_at,OLD.token_expires_at,OLD.reserved_cost_microusd)
   OR NEW.finished_at IS NULL
 THEN RAISE EXCEPTION 'governance reservation is immutable' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER ai_governance_operation_immutable BEFORE UPDATE ON ai_governance_operations
 FOR EACH ROW EXECUTE FUNCTION prevent_governance_operation_mutation();

CREATE FUNCTION prevent_governance_audit_update() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 RAISE EXCEPTION 'governance audit is append-only' USING ERRCODE='23514';
END;
$$;
CREATE TRIGGER ai_governance_audit_immutable BEFORE UPDATE ON ai_governance_audit
 FOR EACH ROW EXECUTE FUNCTION prevent_governance_audit_update();
CREATE UNIQUE INDEX ai_governance_denied_request_idx ON ai_governance_audit(request_id) WHERE lease_id IS NULL;
