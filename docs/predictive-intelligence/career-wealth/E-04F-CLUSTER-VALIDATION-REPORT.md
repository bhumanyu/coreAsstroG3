# E-04F — Cluster Validation Report

Base source: `f2c4901e`

## Cluster disposition

### Cluster A — C9 per-level evidence

- The 15 per-level C9 hierarchy rows are canonical product occurrences.
- They remain in a separate `careerDashaHierarchyEvidence` ledger rather than replacing or
  duplicating canonical Career evidence in `career.evidence`.
- Product hierarchy projection preserves the original hierarchy rows and exact period
  identity joins.
- The acceptance resolver includes the hierarchy ledger in its resolution universe.
- `C9_DASHA` is classified and pinned in the source-family inventory.

### Cluster B — selected-period identity

- Structural selected-period validation is separated from canonical identity validation.
- Invalid canonical identities produce an `INVALID` selected-period analysis result
  with canonical IDs stripped, rather than returning `undefined`.

### Cluster C — PBA-10 selected-period DTO

- The full-suite PBA-10 discrepancies remain:
  - `qualificationStatus: UNAVAILABLE` versus canonical golden fixture value
  - `qualificationBasis: UNAVAILABLE` versus `CANONICAL_STATUS`
  - `compatibilityStatus: LEGACY_CLIPPED`
- These are recorded as the two dispositioned PBA-10 integration mismatches, not
  silently rewritten to match the old golden fixture.

### Cluster D — locale inventory

- Added explicit structured classifications for Dasha hierarchy codes, levels,
  dispositions, diagnostic fields, evidence technical dimension and planet.
- Rationale and statement narrative fields are explicitly identified as
  producer text with locale parity annotations.

### Cluster E — presentation migrations

- Optional `source.label` assertions were replaced with structured `type/source`
  assertions.
- Partial coverage copy and dynamic timing copy were updated to the canonical
  presentation contract.
- Dynamic `reports:lifeAnalysis.presentation.*` prefixes are statically recognized
  as prefix families in parity validation.

### Cluster F — release policy

- The release-policy test now uses an unexpired waiver date.
- Exact policy-version acceptance remains intentional.

## Validation

- `npm.cmd run lint`: passed.
- Focused Cluster A/B/D/E/F tests: passed except for the two dispositioned PBA-10
  integration mismatches and the final Phase 5B baseline check, which is owned by
  the canonical evidence baseline.
- Full suite at `f2c4901e`: 504 test files passed, 2 failed; 10061 tests passed,
  5 skipped, 4 failed in the latest observed full-suite run.

The remaining test files observed in the latest full-suite run are:
- PBA-10 selected-period integration (two tests).
- Phase 5B canonical evidence baseline (two mapping/baseline tests).
