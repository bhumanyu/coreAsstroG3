# AI-05D/E additive schema requirements

Do not edit already-applied AI-05B migrations or their checksums. Extend them with additive migrations during AI-05D/E; backfill and validate before making fields mandatory. No route may be enabled on the basis of this note alone.

Required immutable authorized snapshot contract:
- revision_id (stable snapshot revision bound to analysis and tenant)
- analysis reference timestamp (the actual analysis as-of instant, timezone-explicit)
- producing engine version and snapshot schema version
- producing rule version and interpretation policy version
- configuration fingerprint and input fingerprint, computed using documented canonical encoding
- mandatory expires_at, enforced during load and post-execution authorization recheck
- integrity hash of the immutable snapshot, verified on load, with documented canonical serialization and hash algorithm

Preserve lifecycle timestamps and tenant/owner membership constraints. Recheck the authorized revision, membership, expiry, revocation and deletion state before returning any result. AI-05E must establish distributed quota accounting and leases, not infer it from the placeholder tables. Design migrations additively with real PostgreSQL tests and review against the approved specification.
