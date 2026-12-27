-- Additive provider accounting. No prompt, provider response, or secret is persisted.
ALTER TABLE ai_governance_operations
 DROP CONSTRAINT ai_governance_operations_outcome_check,
 ADD CONSTRAINT ai_governance_operations_outcome_check
 CHECK (outcome IN ('SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN','HALTED','PROVIDER_CONTRACT_VIOLATION')),
 ADD COLUMN provider_model text,
 ADD COLUMN provider_pricing_version text,
 ADD COLUMN provider_count_tokens integer,
 ADD COLUMN provider_input_tokens integer,
 ADD COLUMN provider_output_tokens integer,
 ADD COLUMN hold_until_expiry boolean NOT NULL DEFAULT false,
 ADD CONSTRAINT ai_governance_provider_usage_check CHECK (
   (provider_model IS NULL AND provider_pricing_version IS NULL AND provider_count_tokens IS NULL AND provider_input_tokens IS NULL AND provider_output_tokens IS NULL)
   OR (kind='EXPLANATION' AND finished_at IS NOT NULL AND actual_cost_microusd IS NOT NULL
       AND provider_model IS NOT NULL AND provider_model='gpt-6-luna'
       AND provider_pricing_version IS NOT NULL AND provider_pricing_version='AI-05F-luna-ceiling-v1'
       AND provider_count_tokens IS NOT NULL AND provider_count_tokens BETWEEN 1 AND 24000
       AND provider_input_tokens IS NOT NULL AND provider_input_tokens BETWEEN 0 AND 10000000
       AND provider_output_tokens IS NOT NULL AND provider_output_tokens BETWEEN 0 AND 10000000)),
 ADD CONSTRAINT ai_governance_provider_hold_check CHECK (NOT hold_until_expiry OR
   (kind='EXPLANATION' AND finished_at IS NOT NULL AND outcome <> 'SUCCEEDED'));
CREATE INDEX ai_governance_held_idx ON ai_governance_operations(expires_at,tenant_id,user_id) WHERE hold_until_expiry;
ALTER TABLE ai_governance_audit
 DROP CONSTRAINT ai_governance_audit_event_check,
 ADD CONSTRAINT ai_governance_audit_event_check
 CHECK (event IN ('RESERVED','DENIED_LIMIT','DENIED_HALTED','SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN','HALTED','PROVIDER_CONTRACT_VIOLATION'));
