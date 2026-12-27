-- Additive AI-05H operational controls. Prior migrations are immutable.
-- A runtime login may latch a halt, but only the schema owner (or an explicitly
-- authorized owner-role member) can clear a halt or change the policy fingerprint.
CREATE FUNCTION protect_governance_policy() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.fingerprint IS DISTINCT FROM OLD.fingerprint
      OR (OLD.halted_at IS NOT NULL AND NEW.halted_at IS DISTINCT FROM OLD.halted_at))
    AND NOT pg_has_role(current_user, (SELECT relowner FROM pg_class WHERE oid=TG_RELID), 'USAGE')
  THEN
    RAISE EXCEPTION 'governance policy change is restricted to owner' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER ai_governance_policy_protected BEFORE UPDATE ON ai_governance_policy
 FOR EACH ROW EXECUTE FUNCTION protect_governance_policy();

-- Bounded offline retention candidate and FK-reference lookups.
CREATE INDEX analyses_retention_idx ON analyses(expires_at,id) WHERE expires_at IS NOT NULL;
CREATE INDEX ai_governance_retention_idx ON ai_governance_operations(finished_at,lease_id) WHERE finished_at IS NOT NULL;
CREATE INDEX ai_governance_analysis_ref_idx ON ai_governance_operations(analysis_id) WHERE analysis_id IS NOT NULL;
CREATE INDEX ai_governance_denied_retention_idx ON ai_governance_audit(created_at,id) WHERE lease_id IS NULL;
CREATE INDEX quota_leases_analysis_ref_idx ON quota_leases(analysis_id);
CREATE INDEX ai_audit_analysis_ref_idx ON ai_audit(analysis_id);
