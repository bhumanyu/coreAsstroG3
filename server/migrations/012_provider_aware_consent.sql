-- Provider-aware consent: the configured provider selects the consent version.
-- Historical AI-05G-v1 and NULL (internal/older) reservations remain valid.
ALTER TABLE ai_governance_operations DROP CONSTRAINT ai_governance_operations_consent_version_check;
ALTER TABLE ai_governance_operations ADD CONSTRAINT ai_governance_operations_consent_version_check
 CHECK (consent_version IS NULL OR consent_version IN ('AI-05G-v1','AI-05G-OLLAMA-v1'));
