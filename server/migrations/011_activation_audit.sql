-- LA-07: record the selected provider at reservation time. Historical records
-- remain NULL; a zero cost or missing OpenAI telemetry cannot identify Ollama.
ALTER TABLE ai_governance_operations ADD COLUMN provider_target text
 CHECK (provider_target IS NULL OR (kind='EXPLANATION' AND provider_target IN ('openai','ollama-dev')));
ALTER TABLE ai_governance_operations ADD CONSTRAINT ai_governance_target_telemetry_check
 CHECK (provider_target IS DISTINCT FROM 'ollama-dev' OR
   (provider_model IS NULL AND (actual_cost_microusd IS NULL OR actual_cost_microusd=0)));
CREATE INDEX ai_governance_principal_window_idx ON ai_governance_operations(tenant_id,user_id,window_start);
CREATE OR REPLACE FUNCTION prevent_governance_operation_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.finished_at IS NOT NULL OR
   ROW(NEW.lease_id,NEW.request_id,NEW.tenant_id,NEW.user_id,NEW.kind,NEW.analysis_id,NEW.revision_id,NEW.snapshot_hash,
       NEW.task,NEW.policy_fingerprint,NEW.window_start,NEW.created_at,NEW.expires_at,NEW.token_expires_at,NEW.reserved_cost_microusd,NEW.consent_version,NEW.provider_target)
   IS DISTINCT FROM
   ROW(OLD.lease_id,OLD.request_id,OLD.tenant_id,OLD.user_id,OLD.kind,OLD.analysis_id,OLD.revision_id,OLD.snapshot_hash,
       OLD.task,OLD.policy_fingerprint,OLD.window_start,OLD.created_at,OLD.expires_at,OLD.token_expires_at,OLD.reserved_cost_microusd,OLD.consent_version,OLD.provider_target)
   OR NEW.finished_at IS NULL
 THEN RAISE EXCEPTION 'governance reservation is immutable' USING ERRCODE='23514';
 END IF;
 RETURN NEW;
END;
$$;
