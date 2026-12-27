-- Distinguish a cluster-wide cost safety halt from identity/revision revocation.
-- Keep 006 immutable even if it was already applied to a developer database.
ALTER TABLE ai_governance_operations
 DROP CONSTRAINT ai_governance_operations_outcome_check,
 ADD CONSTRAINT ai_governance_operations_outcome_check
 CHECK (outcome IN ('SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN','HALTED'));

ALTER TABLE ai_governance_audit
 DROP CONSTRAINT ai_governance_audit_event_check,
 ADD CONSTRAINT ai_governance_audit_event_check
 CHECK (event IN ('RESERVED','DENIED_LIMIT','DENIED_HALTED','SUCCEEDED','REJECTED','FAILED','CANCELLED','EXPIRED','ACCESS_REVOKED','COST_OVERRUN','HALTED'));
