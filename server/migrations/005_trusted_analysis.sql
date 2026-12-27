-- Existing AI-05B/C rows remain legacy, never trusted or promoted in place.
ALTER TABLE analyses
 ADD COLUMN revision_id uuid UNIQUE,
 ADD COLUMN analysis_as_of timestamptz,
 ADD COLUMN input_fingerprint text,
 ADD COLUMN configuration_fingerprint text,
 ADD CONSTRAINT trusted_analysis_metadata CHECK (
   (revision_id IS NULL AND analysis_as_of IS NULL AND input_fingerprint IS NULL AND configuration_fingerprint IS NULL)
   OR
   (revision_id IS NOT NULL AND analysis_as_of IS NOT NULL
     AND input_fingerprint IS NOT NULL AND input_fingerprint ~ '^[0-9a-f]{64}$'
     AND configuration_fingerprint IS NOT NULL AND configuration_fingerprint ~ '^[0-9a-f]{64}$'
     AND expires_at IS NOT NULL AND analysis_as_of <= created_at AND expires_at > created_at)
 );

CREATE FUNCTION prevent_trusted_analysis_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.revision_id IS NULL THEN
    IF NEW.revision_id IS NOT NULL THEN
      RAISE EXCEPTION 'legacy analysis cannot become a trusted revision' USING ERRCODE = '23514';
    END IF;
  ELSE
    IF ROW(NEW.id, NEW.tenant_id, NEW.owner_user_id, NEW.snapshot, NEW.snapshot_hash,
           NEW.rule_version, NEW.interpretation_policy_version, NEW.engine_version, NEW.schema_version,
           NEW.created_at, NEW.expires_at, NEW.revision_id, NEW.analysis_as_of,
           NEW.input_fingerprint, NEW.configuration_fingerprint)
       IS DISTINCT FROM
       ROW(OLD.id, OLD.tenant_id, OLD.owner_user_id, OLD.snapshot, OLD.snapshot_hash,
           OLD.rule_version, OLD.interpretation_policy_version, OLD.engine_version, OLD.schema_version,
           OLD.created_at, OLD.expires_at, OLD.revision_id, OLD.analysis_as_of,
           OLD.input_fingerprint, OLD.configuration_fingerprint)
       OR (OLD.deleted_at IS NOT NULL AND NEW.deleted_at IS DISTINCT FROM OLD.deleted_at)
       OR (OLD.revoked_at IS NOT NULL AND NEW.revoked_at IS DISTINCT FROM OLD.revoked_at)
    THEN
      RAISE EXCEPTION 'trusted analysis revision is immutable' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER analyses_immutable_revision BEFORE UPDATE ON analyses
 FOR EACH ROW EXECUTE FUNCTION prevent_trusted_analysis_mutation();
