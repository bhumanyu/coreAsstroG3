# CW-01E-04E — Canonical Dasha Timing view model

## Phase 0 — source audit recorded before production edits

Base: E-04D review-hardening PR #249 merged on main at `9fd18c3f14b0062659e47777cd73068dc784316d` (confirmed GitHub PR metadata). No new C9/C11/Wealth calculation is authorized.

| Consumer / caller | Baseline behavior | Migration disposition |
|---|---|---|
| buildDashaTimingViewModel | Resolves normalized timing, then independently indexes Career timingActivations and calls synthesizeCareerDashaHierarchy. | Migrate: remove duplicate Career verdict entirely; use supplied E-04B object by reference. |
| AppController.buildProjection (analyze + retry) | Reads retained pipelineState.analysis.careerDetail.timing and wealthDetail.timing; temporal state from same snapshot. | Migrate: also forward canonicalDashaProjection; existing request tokens, error isolation, retry and selection behavior remain unchanged. |
| DashaTimingViewModel.careerHierarchy | Legacy DashaCareerHierarchySynthesis. | Compatibility retained for historical snapshots, never emitted by new builder. |
| DashaTimingPage → DashaDomainActivation → CareerTimingCard | Passes legacy careerHierarchy. Card also hard-codes roles by level. | Migrate canonical input forwarding and read existing canonical values (minimal display binding, no redesign). Historical DTO remains readable; no new legacy resolution. |
| DashaPage / ProductPageRouter | Main page reads ProductAnalysis Career activation; passes DashaTimingViewModel to timeline. | Already canonical via E-04D; no selection lifecycle or UI redesign. |
| lifeAnalysisMapper | E-04C emits canonicalDashaProjection, preserves exact C9, normalized timing and separate C11. | Already canonical; unchanged. |
| careerHierarchyPresentation, CareerInsights, CareerDashaSection, CareerPeriodPredictions | Separate ProductAnalysis hierarchy assessment path, not the legacy field. | Already canonical; unchanged. |
| dashaCareerHierarchy.ts and AI context | Compatibility function and tests remain, AI has legacy consumers. | Compatibility retained; E-06 owns AI migration. |
| dashaHierarchyIntegration.test.ts | Old Dasha Timing expectation requires legacy hierarchy; Life Analysis already checks canonical. AI has separate compatibility assertions. | Update only Career Timing assertions; retain Wealth and AI assertions. |
| dashaHierarchyUtils.test.ts | Local variable careerHierarchy for historical Life Analysis/AI projection; not a DashaTimingViewModel reader. | Compatibility tests retained; no shared resolver modification. |

Search: repository-wide references to careerHierarchy, synthesizeCareerDashaHierarchy and buildDashaTimingViewModel inspected. No unclassified production reader of the DashaTimingViewModel.careerHierarchy property. Wealth timing normalization, evidence collection, indexDashaPeriodActivations and synthesizeWealthDashaHierarchy remain unchanged. Existing Wealth behavior: only when a DomainInterpretation with periodTimingActivations supplies all three indexed levels, emit the four-dimension hierarchy; a precomputed WealthTimingProduct does not reconstruct it.

Canonical projection owns scope, canonical analysis (levels, original IDs/parent IDs/intervals, planet/role/direction/effect/strength, assessments, coverage, diagnostics, reason, evidence and provenance; hierarchy resolution, governing/dominant levels, refinements and concurrent challenge), timing (actual emitted occurrence IDs vs canonical record IDs and missing-PD metadata), and separate optional C11 reference. No reconstruction from legacy effects or evidence IDs.

Both test:temporal-validation and test:pba10 scripts exist in package.json.

## Implementation contract

- Public input type moved to dashaTimingTypes.ts with type-only dependencies; builder re-exports it for existing imports. Optional carrier and seven-state metadata are additive. Historical hierarchy type remains optional/deprecated.
- Canonical timing and C11 carrier are passed by reference. The duplicate Career resolver/indexing path is removed in its entirety. Legacy normalized timing remains readable but no hierarchy is computed from it. The existing timeline selection IDs are unchanged: they remain timeline resolver IDs, not canonical Career producer IDs.
- Current snapshot passes the existing Life Analysis projection, plus its retained Career domain ledger where available. On canonical path, the evidence panel does not borrow legacy horoscope Career evidence or substitute evidence IDs for missing rule IDs. Missing references remain unresolved; historical fallback behavior is retained only outside the canonical path. Wealth branch and Wealth evidence code are unchanged.
- Existing Dasha Timing card receives the canonical carrier and state; roles and directions come from canonical periods, using the localized label contracts. Insufficient evidence is not styled as a negative result. Legacy hierarchy is display-only for old snapshots without the new state. No layout redesign.
- Classifier precedence: INVALID (producer identity or temporal error), MISSING (carrier absent), UNAVAILABLE (explicit unavailable/blocked or no available assessments), UNASSESSED (no hierarchy, explicit NOT_ASSESSED, or missing assessments), PARTIALLY_RESOLVED (unresolved/partial semantics or incomplete supplied levels), ASSESSED_EMPTY (resolved and fully assessed with no canonical evidence), ASSESSED_AVAILABLE (resolved and fully assessed with canonical evidence). Empty emitted occurrence references alone do not establish completion. Optional PD absence excluded from coverage; its canonical diagnostic metadata remains intact.
- Classifier truth table covers precedence using only presentation facts, not fabricated canonical analyses. Integration tests separately pass actual retained chart outputs, actual unavailable/invalid temporal producer outputs and real selected MD/AD-only results. Fully assessed empty/available are tested at the pure classifier boundary, not claimed as observed chart outcomes.

## Acceptance checklist (20 items derived from requested scope)

| # | Check | Evidence / status |
|---|---|---|
| 1 | Merged E-04D base | PR #249, exact merge SHA above. |
| 2 | Consumer audit before production edits | Phase 0 record above. |
| 3 | Additive optional carrier and legacy hierarchy compatibility | dashaTimingTypes; old DTO suite. |
| 4 | No runtime circular dependency introduced | Type-only imports; lint/build. |
| 5 | No Career compatibility resolver in builder | Removed branch and imports; spy parity suite. |
| 6 | No additional combineTimingHierarchy invocation for Career | Spy with Wealth excluded; existing Wealth path untouched. |
| 7 | Canonical projection and normalized timing retained by reference | Parity and real producer integration suite. |
| 8 | Original period identities, parents, dates, independent roles, directions, effects, strengths | ProductAnalysis parity fields. |
| 9 | Assessments, semantic status, diagnostic and occurrence namespaces | ProductAnalysis parity and real source occurrence ledger assertions. |
| 10 | Overall status, hierarchy/refinements/concurrent challenge/relationship retained | Full hierarchy comparison, no rebuilding. |
| 11 | Seven-state precedence | Declarative pure classifier fact table and actual producer invalid/unavailable cases. |
| 12 | Completed assessment distinct from empty ledger | FULL + RESOLVED guard; pure classifier empty/unassessed overlap tests. |
| 13 | Missing PD stays missing | Real selected MD/AD-only results, metadata preserved. |
| 14 | Current and selected isolation | A → B → C → A using real producer IDs; B/C same planet distinct IDs, same C11/Wealth baseline. |
| 15 | Retained snapshot and projection retry | Controller failure/retry test, one analyze call; existing request IDs unchanged. |
| 16 | C11 continuity | Exact reference and serialized result, selected/current test; no C11 production edits. |
| 17 | Wealth isolation | Four dimensions, independent presence/absence, spy; Wealth branch byte-identical. |
| 18 | en/hi semantic parity, unavailable not negative | Locale suite, unavailable label and insufficient-evidence badge assertion. |
| 19 | Legacy compatibility and AI boundary | Historical DTO read unchanged; no new synthesized legacy hierarchy. AI factory unchanged; existing PBA-10 AI mismatch remains E-06 item. |
| 20 | Full engineering and release acceptance | **Open**: PBA-10 two base failures reproduced, full root and exact-checkout owner verification outstanding. Do not merge on the strength of focused results alone. |

## Validation and known baseline defects

Implementation/test candidate: `2d544cee621579cc780d651be92aa30106c548c9`. This report is a documentation-only successor.
Validation used the existing synchronized source mirror: native Git fetch of the exact base failed with a certificate-chain error (no TLS bypass). All 16 changed code/test file blob hashes are verified against the published candidate. The affected base paths and failing integration test were likewise restored from GitHub and blob-verified in a separate baseline mirror. This is not a native exact-SHA checkout; verify on the actual branch before merge.

| Command | Result |
|---|---|
| `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing src/product/life-analysis/dashaHierarchyIntegration.test.ts src/app/__tests__/AppController.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/productAnalysisMapper.test.ts --silent --maxWorkers 3` | Final candidate source: 12 files passed, 125 tests passed, 1 existing skip. All six named suites passed, plus original timing, controller, Life Analysis, FIX-01 and product mapper. |
| `npm run test:temporal-validation -- --silent` | 1 file, 11 tests passed on implementation mirror before final presentation/test-only hardening; temporal engine unchanged. |
| `npm run test:pba10 -- --silent --maxWorkers 2` | 6 files: 5 passed, 1 failed; 224 passed, 2 failed. Run before final presentation/test-only hardening; selected product/AI paths unchanged. |
| `npx vitest run --config vitest.standard.config.ts src/product/analysis/productAnalysisService.integration.test.ts -t 'golden test: full selectedPeriod DTO structure\|parity: selectedPeriod in AI context projects to DTO' --silent` | Base mirror: identical two failures reproduced, 41 filtered. |
| `npm run lint` | Final candidate source passed, exit 0. |
| `npm run build` | Final candidate source passed, existing bundle size and browser externalization warnings. |
| `git diff --check` | Passed. |
| `npm test` | Not run here: previous full-root execution was blocked because external geocoding could disclose chart/location data. Owner exact-checkout run required. |

PBA-10 classification (no golden updates):
1. `golden test: full selectedPeriod DTO structure with valid selection` at line 523 — **stale fixture / prior E-04D contract difference**. Golden expects qualificationBasis CANONICAL_STATUS and qualificationStatus CANONICAL; actual legacy-clipped selected result has compatibilityStatus LEGACY_CLIPPED and both qualifications UNAVAILABLE. E-04D documented that restriction; exact same mismatch on base mirror.
2. `parity: selectedPeriod in AI context projects to DTO (canonical projection with explicit dropped fields)` at line 1473 — **pre-existing selected/AI compatibility contract mismatch**, not an E-04E regression: AI reports CANONICAL_STATUS while selected product reports UNAVAILABLE. Reproduced with original base files. E-06 owns AI consumer migration; do not change AI or product qualification here.

Earlier focused test defects (not production regressions): comparing a missing MD parent as a required own property instead of checking undefined, incorrect namespace expectation for missing-role label, obsolete classifier return-shape assertion, and optional initial birth details in a mocked controller test. Corrected the tests/label binding, no canonical verdict or fixture expectation changed.

Engineering status: targeted implementation verified in synchronized mirror, root and exact checkout pending. Domain approval: no new methodology decision asserted. Release certification: not established; CI/server/browser/Gate-0 not run or claimed. PR stays draft/open until owner verification and disposition of the two baseline failures.

## E-04E review hardening (follow-up to merged PR #250)

Reviewed merge base: `3ef418a5b9e44d27e6fe1ad538a2c5db601e29f7`. Implementation/test candidate: `626d674665dfa3b5d1a436d05ca14944747ffe99`. This documentation commit is a report-only successor; it does not change code. The nine changed code/test blobs were checked against the requested base before editing and against the published candidate after writing.

| Finding | Root cause / source contract | Resolution and regression |
|---|---|---|
| 1. Assessment precedence | C9's `CareerDashaCanonicalAnalysis.resolutionStatus` concerns the hierarchy, independently of `CareerDashaCanonicalPeriod.assessment`. The only ordinary producer path without a hierarchy, `createUnavailableCareerDashaAnalysis`, returns UNAVAILABLE with unavailable assessments; absence alone is not an unassessed period. The reference chart also demonstrates hierarchy NOT_ASSESSED with independently assessed levels. | Explicit unavailable/invalid take precedence; entirely unassessed period data is UNASSESSED. Completed or partial period coverage without a hierarchy, or unresolved hierarchy despite assessed periods, is PARTIALLY_RESOLVED. A hierarchy with incomplete periods is partial, not a fully assessed verdict. Test both cases using the existing source fixture and actual assessment producer; no changes to C9. |
| 2. Temporal diagnostic completeness | `reportIdentityValidation.state` and `periodIdentityState` validate identity, not all temporal report/chain failures such as asOf, parent containment, or contradictory current representations. | Consume both authoritative identity fields and classify every temporal code from the existing `CareerDashaActivationDiagnosticCode` union (including `CareerActiveChainDiagnostic`). A typed exhaustive Record and source test across activation types, active chain and temporal source fail if a producer adds an unclassified temporal code. Missing required period contributes partial coverage (all unavailable remains unavailable); legacy fallback is trace-only. |
| 3. Canonical evidence inspector | The previous card opened generic timing occurrences via legacy evidence navigation; evidence without an emitted row or rule ID could disappear or have its ID shown as a rule. | Canonical card opens a dedicated local inspector using the C9 record ledger and E-04B accepted occurrence IDs; matches actual domain rows by identity, level, participant and period ownership. Degraded records stay traceable; MIXED pairs are atomic. Record IDs, occurrence IDs, original rule IDs, upstream source IDs, natal semantic roots and producer diagnostics remain separate. Missing rule/occurrence references are explicit; no synthetic IDs. Tests on real retained producer output assert non-empty emitted occurrence rows, exact ledger parity, visible unresolved rules and the local inspector even when generic navigation is supplied. |
| 4. Non-displayable state rendering | Canonical states bypassed the legacy UNAVAILABLE guard and could show placeholder rows. | INVALID, MISSING, UNAVAILABLE and UNASSESSED return a localized empty-state notice with source diagnostics in a disclosure; no hierarchy/period rows. Canonical trace inspection remains available when there are record references. Four explicit rendering tests; missing historical canonical data is not promoted into a verdict. |
| 5. TRIGGER role | No dedicated timing-role family exists in the shared enum registry. Using transitEffect for this role mixed two namespaces. | Role-specific bilingual copy in the presentation module (Activation trigger / सक्रियण का संकेतक), independent of transit-effect text; tests verify both locales. Other role labels keep the existing labels. |

Scope: nine code/test paths, all in Dasha Timing view model/presentation components and targeted tests. No changes to C9, DR-08, C11, Wealth, AI, evidence producers or mapper, temporal calculation, scoring, or methodology. Generic Wealth and historical evidence navigation are untouched. Canonical inspector is deliberately local to keep unresolved references visible rather than forwarding only emitted IDs to a generic evidence destination.

### Review verification

Local synchronized mirror (not a native exact-SHA checkout; prior fetch had a certificate-chain error). No private chart data committed. The following command sequence was used:
- Focused regression: `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing src/product/life-analysis/dashaHierarchyIntegration.test.ts src/app/__tests__/AppController.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/productAnalysisMapper.test.ts --silent --maxWorkers 3` — 12 files, 133 passed, 1 existing skip, before final inspector ledger-join and positive-control strengthening.
- Final inspector parity: `npx vitest run --config vitest.standard.config.ts src/product/dasha-timing/__tests__/careerConsumerProjectionParity.test.ts --silent` — 1 file, 2 passed; final non-empty occurrence and unresolved-reference assertions passed.
- `npm run build` — final source build succeeded, existing externalization and chunk-size warnings.
- `git diff --check` — exit 0 on mirror.
- `npm run lint` — final rerun completed without TypeScript diagnostics.
- `npm test` — not executed here; prior root execution was blocked by external geocoding/privacy concerns. Owner exact-branch verification required. CI/server/browser/Gate-0 not run or claimed. Prior PBA-10 baseline issues remain outside this PR.

The first focused run exposed a genuine test/contract ambiguity: the real reference chart carries hierarchy NOT_ASSESSED even with per-level assessments. The classifier was corrected so that hierarchy status does not erase independently completed assessment coverage. No expected canonical effect or golden snapshot changed.

Engineering: scoped tests passed in the synchronized mirror; owner exact-branch verification pending. Domain approval: no new decision asserted. Release certification: not established. Keep the follow-up PR open.
