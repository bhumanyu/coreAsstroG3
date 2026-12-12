# Phase 6 Temporal Contract

## Canonical instant

Analysis time is represented by `AnalysisContext.asOf`, normalized to a canonical
UTC ISO-8601 instant (`toISOString()` format). Explicit timestamps with offsets
are converted to the equivalent UTC instant. An omitted `asOf` is supplied by
the injected `Clock` at the product-analysis boundary; the resulting context is
resolved once and reused throughout that analysis run.

Invalid explicit inputs fail during context construction. `createAnalysisContext`
never returns an `AnalysisContext` containing an invalid, raw, or placeholder
timestamp. Invalid `Date` instances, empty strings, unparseable timestamps,
unsupported runtime types, and invalid injected-clock values all throw before
horoscope calculation or product pipeline execution. No fallback timestamp is
substituted.

The resulting context is frozen, its methodology is copied and frozen, and its
`asOf` is a canonical UTC ISO-8601 string. Once constructed, that instant is
the immutable temporal input reused throughout the analysis run. Historical
and future valid instants remain accepted and are not clamped.

## Display timezone

Canonical timestamps remain UTC. UI may localize dates for presentation, but
must not rewrite or use display-local values as analysis instants. Where no
display-timezone preference is supplied, presentation should identify/use UTC
rather than silently implying a different analysis instant.

## Intervals and historical/future analysis

All Dasha interval membership uses half-open `[start, end)` semantics: `start`
is included and `end` is excluded. A requested historical or future `asOf` is
evaluated at that exact instant; it is never silently clamped to the current
time or another supported range.

## Forecast horizon and reproducibility

No default forecast horizon has been approved. Forecast-window work remains
gated pending owner approval of the horizon and identification of a deterministic
production evaluator and `natalPromiseEstablished` producer. Until those
decisions are made, callers must not infer a default horizon or wire forecast
series into the product path.

Reproducible analysis metadata includes the canonical `asOf`, methodology,
engine version, rules version, and the selected-period identifiers where
applicable. The forecast gate additionally requires approved horizon and
evaluator provenance before production integration.

## Canonical Dasha period identity (DASHA:V1)

Vimshottari MD/AD/PD periods carry a producer-minted `periodId`
(`DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}`) plus `parentPeriodId` on
AD/PD. The semantics are fixed by `src/engine/dasha/dashaPeriodIdentity.ts`:

- **Period-local scope.** `periodId` is scoped to a single chart/dasha
  calculation. It is not a globally unique identity across charts; two charts
  may legitimately emit the same `periodId`. Any evidence, evaluation, or
  selection reference carrying `periodId` must be scoped by a stable
  chart/analysis identity (for example the product-layer `analysisId`) before
  it is persisted or correlated across runs.
- **Pending decision.** Whether `DASHA:V1` should embed a canonical chart
  identifier is undecided. Do not add one until a canonical chart-identity
  contract is agreed; scoping remains external to the ID format.
- **Canonical-period (not emitted-interval) identity.** `periodId` is minted
  from the full canonical period boundaries. When a period is clipped at
  birth or at the calculation horizon, the emitted `start`/`end` carry the
  clipped interval while `periodId` still identifies the underlying canonical
  period — the same AD keeps the same `periodId` in full and clipped
  timelines. Consumers must not correlate IDs across horizons expecting
  emitted-interval semantics.
- **Sookshma/Prana boundary.** Sookshma and Prana periods carry no canonical
  identity and must not be treated as canonical period nodes. Deeper-level
  provenance must come from the canonical producer contract, never from
  consumer-invented ID schemes.
- **Invalid-identity policy.** `calculateVimshottari` remains non-throwing and
  reports `periodIdDiagnostics` (missing IDs, collisions, level collisions,
  parent mismatches, and `DASHA_HIERARCHY_INCOMPLETE` for unexpectedly absent
  descendant levels). Canonical consumers gate on the centralized validator
  described below; they never infer identity state from the absence of
  `periodIdDiagnostics`.
- **Legacy compatibility.** Selection resolution still accepts legacy
  `v2|VIMSHOTTARI|...` resolver IDs during migration, but the two identity
  systems are distinguishable (`PeriodIdentitySystem` /
  `identitySystem`); a legacy ID is never silently treated as canonical.

## Explicit report identity state and centralized validation

`DashaInterpretationReport` carries an explicit identity state,
`DashaReportIdentityState` (`'CANONICAL' | 'LEGACY' | 'INVALID'`), resolved
by the single full-tree validator `validateDashaReportPeriodIdentity`
(`src/engine/dashaInterpretation/dashaReportIdentity.ts`; state accessor
`resolveDashaReportIdentityState`). The validator walks **every** MD/AD/PD
node in `mahadashas` plus the `current`/`activePeriods` projections (each a
separate consistency scope, so legitimately repeated `periodId`s across
scopes are not collisions), re-collects `collectDashaPeriodIdDiagnostics`
from the emitted nodes, and unions producer-reported `periodIdDiagnostics`
verbatim. State semantics:

- `CANONICAL` — every emitted node carries a valid `periodId` and all AD/PD
  `parentPeriodId` chains resolve within their scope.
- `LEGACY` — no node carries canonical identity; legacy reports remain
  resolvable through legacy resolver IDs during migration. `LEGACY` asserts
  only identity compatibility, not report completeness (see
  `reportCompleteness` below).
- `INVALID` — some nodes carry identity but the tree is inconsistent
  (missing IDs, collisions, level collisions, unresolved parents, reported
  producer diagnostics) or unexpectedly incomplete.

**Report completeness is a separate axis.** `validateDashaReportPeriodIdentity`
additionally returns `reportCompleteness: 'COMPLETE' | 'INCOMPLETE'`, assessed
independently of identity state. A report is `COMPLETE` only when it carries a
real MD→AD→PD hierarchy (non-empty `mahadashas`; every MD has ≥1 AD; every AD
has ≥1 PD) or declares `periodIdentityScope: 'PARTIAL'` with a structurally
present node set — for `PARTIAL` the validator walks every emitted node at
every depth and requires each present child array (`antardashas`,
`pratyantardashas`, including the `current`/`activePeriods` projections) to
contain only object nodes; it does not check only the top-level MDs. An empty
`mahadashas` array, an absent hierarchy, or missing required levels resolve
`INCOMPLETE` even when identity state is `LEGACY` — such reports must not be
treated as valid `LEGACY` selection contexts. Completeness means "structure
present", not "field-valid": it asserts the hierarchy nodes exist as objects,
not that their fields pass identity or interval validation (that remains the
identity gate's and the resolvers' job).

**Declared partial hierarchy.** `DashaInterpretationReport.periodIdentityScope`
may be `'PARTIAL'` when a producer deliberately emits a subset of the
MD→AD→PD hierarchy. The declaration distinguishes an intended partial
report from a malformed one (e.g. MD/AD present but PD unexpectedly absent);
it never relaxes `periodId`/`parentPeriodId` validation, and a
declared-partial report with broken parent chains is still `INVALID`.
Absent means `'FULL_TREE'`.

`'PARTIAL'` is a **producer trust declaration, not a consumer option**. Only
producer code that deliberately emits a subset may set it; consumers,
adapters, and hand-built or foreign reports must never set it to make a
malformed hierarchy pass validation. There is no producer-side marker
gating the field today — the documentation constraint plus the existing
broken-identity rejection (`INVALID` on unresolved parent chains, missing
IDs, and collisions) is the enforced boundary. A producer-side partial
marker remains an **open hardening item**.

**Canonical validation boundaries — gate enforced.** The shared validator is
called at every canonical boundary and its verdict is now enforced, not just
computed:

- `resolveFutureDasha` requires `CANONICAL` identity across the whole
  timeline (via `vimshottariPeriodIdentityScopes` +
  `assessDashaPeriodIdentityScopes`, replacing the previous active-chain-only
  check) **and** a complete MD→AD→PD hierarchy. `LEGACY`/`INVALID` identity
  fails with `INVALID_DASHA_IDENTITY`; an incomplete hierarchy fails closed
  with `DASHA_HIERARCHY_INCOMPLETE` before any active period is resolved.
- `resolveSelectedMdAdPeriod`/`listSelectableMdAdPeriods` enforce the full
  selection policy: `INVALID` identity (any completeness) is rejected with
  `INVALID_DASHA_PERIOD_IDENTITY`; `INCOMPLETE` reports (any non-invalid
  identity state) are rejected with the distinct `DASHA_REPORT_INCOMPLETE`
  diagnostic; `CANONICAL`+`COMPLETE` resolves directly; `LEGACY`+`COMPLETE`
  remains resolvable through legacy resolver IDs during migration (recorded
  per entry via `identitySystem: 'LEGACY_RESOLVER_ID'`). A declared `PARTIAL`
  report selects only nodes that actually exist — it never makes missing
  descendants selectable.
- The Wealth per-planet Dasha adapter
  (`adaptWealthDashaCanonicalPeriods`) emits canonical periods only for
  `CANONICAL` reports (including explicitly declared partial reports whose
  emitted nodes remain identity-consistent) **and** only when
  `reportCompleteness` is `COMPLETE`; `INCOMPLETE` reports emit nothing and
  surface `WEALTH_DASHA_REPORT_INCOMPLETE`.

**Wealth adapter semantics.** `adaptWealthDashaCanonicalPeriods` emits
canonical periods only when the report identity state is `CANONICAL`
(including explicitly declared partial reports whose emitted nodes remain
identity-consistent) and the report is `COMPLETE`. `LEGACY` reports emit
nothing. `INCOMPLETE` reports emit nothing and surface
`WEALTH_DASHA_REPORT_INCOMPLETE` — an incomplete report must not produce
assessments. `INVALID` reports emit nothing and surface a diagnostic through
`WealthThemeInterpretationMetadata.dashaPeriodIdentityDiagnostics`:
`WEALTH_DASHA_INCOMPLETE_HIERARCHY` when the failure is an unexpectedly
incomplete hierarchy, otherwise `WEALTH_DASHA_PERIOD_IDENTITY_INVALID`.
Declared partial hierarchies that emit a subset are marked
`WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED`.

**Domain provenance guard.** `WealthDashaCanonicalPeriod.periodId`,
`WealthDashaRuleExecution.periodId`, and `WealthDashaEvidenceRecord.periodId`
(and its `timing.periodId` fallback) are typed as the branded
`CanonicalDashaPeriodId`, which admits only `DASHA:V1` producer identities.
The evaluator additionally enforces `isCanonicalDashaPeriodId` at runtime, so
legacy resolver IDs are never accepted as evidence provenance even via
unsafe casts. `isCanonicalDashaPeriodId` validates the complete canonical
format — `DASHA:V1` prefix, a supported `DashaPeriodLevel`, a valid `Planet`
identifier, two parseable ISO timestamps, and start strictly before end —
shared by every boundary that consumes canonical IDs.
