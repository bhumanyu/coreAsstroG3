# E-04F — Cluster Validation Report

Base source: `f2c4901e`

## Cluster disposition

### Cluster A — C9 per-level evidence

- Resolved: `projectCareerHierarchyEvidence` no longer appends the 15 per-level
  C9 hierarchy rows into `career.evidence`. They live only in the separate
  `careerDashaHierarchyEvidence` ledger and reach consumers through the
  hierarchy projection (period `evidenceIds` joins), never as canonical
  Career evidence occurrences.
- Levels whose assessment is unavailable now emit no evidence rows: row
  generation for `UNAVAILABLE`/`STRUCTURAL` outcomes is suppressed at the
  source in `CareerDomainInterpreterV2.ts`, so `MISSING_EVIDENCE` produces an
  empty hierarchy-evidence ledger rather than "evidence" for unassessed levels.
- `C9_DASHA` is no longer an emitted `vm.evidence` source literal; it was
  removed from the pinned emitted-source inventory in
  `careerInsightsCanonicalAcceptance.test.ts` (the `C9_PERIOD_CONDITION`
  classification remains for the ledger contract).
- Downstream contract updates recorded with this separation:
  `careerBaselineExpectations.ts` occurrence/factor counts re-anchored
  (product/explorer rows now equal canonical occurrence counts; `C9` stage
  rows reduced to the canonical aggregate rows), stale
  `evidence[].technical.dimension`/`planet` entries removed from
  `careerLocaleFieldInventory.ts`, and the PR-145 G02 integration tests were
  rewritten to assert the ledger boundary (projection + period links present,
  canonical-evidence duplication absent) instead of pinning hierarchy rows
  inside `career.evidence`.

### Cluster B — selected-period identity

- Structural selected-period validation is separated from canonical identity validation.
- Invalid canonical identities produce an `INVALID` selected-period analysis result
  with canonical IDs stripped, rather than returning `undefined`.

### Cluster C — PBA-10 selected-period DTO

- Resolved (clipping is real): `isClippedLegacyCompatibility` only reports
  `LEGACY_CLIPPED` when the selected period has an `INVALID` canonical period
  identity on a legacy-resolver Dasha system with horizon-clipped MD/AD
  bounds, so the clipped fields genuinely cannot claim canonical qualification.
- The domain/AI value now carries the same contract as the DTO:
  `buildProductSelectedPeriodSynthesis` sets `career.qualificationBasis` to
  `UNAVAILABLE` whenever `compatibilityStatus` is `LEGACY_CLIPPED`, matching
  the `UNAVAILABLE` qualification the mapper derives for the DTO. Domain
  value, AI-context projection, and DTO now agree.
- `VALID_SELECTION_GOLDEN_FIXTURE` was updated with this justification:
  `qualificationStatus: 'UNAVAILABLE'`, `compatibilityStatus: 'LEGACY_CLIPPED'`,
  and `career.qualificationBasis: 'UNAVAILABLE'`. The earlier
  `SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.careerQualificationStatus`
  change to `UNAVAILABLE` is confirmed correct and retained.
- `selectedPeriodProductService.test.ts` expectations were updated from the
  old divergent contract (`CANONICAL_STATUS` domain value alongside an
  `UNAVAILABLE` DTO) to `UNAVAILABLE` on both paths.

### Cluster D — locale inventory

- Added explicit structured classifications for Dasha hierarchy codes, levels,
  dispositions, and diagnostic fields. (The `evidence[].technical.dimension`
  and `evidence[].technical.planet` entries added here were later removed as
  stale once Cluster A stopped emitting hierarchy rows into `vm.evidence`.)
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

## Resolution validation (post-E-04F follow-up)

- `careerPhase5bCanonicalAcceptance.test.ts`: 10/10 passed — hierarchy rows no
  longer merged into `career.evidence`; `MISSING_EVIDENCE` emits no
  unavailable-level rows.
- `productAnalysisService.integration.test.ts`: 43/43 passed — PBA-10 parity
  holds with `qualificationBasis: 'UNAVAILABLE'` on both domain and DTO paths.
- `selectedPeriodProductService.test.ts`, `careerFix01Baseline.test.ts`,
  `careerInsightsCanonicalAcceptance.test.ts`,
  `careerLocaleFieldGuard.test.ts`,
  `careerInsightsCanonicalProducerIntegration.test.tsx`: all passed after the
  contract-aligned baseline/inventory/test updates above.
- `src/domain/career`, `src/product/life-analysis`, `src/components/career`,
  `src/components/dasha`: 184 files / 4917 tests passed.
