# CAREER-FIX-06 — C9 Dasha Hierarchy

## Scope and baseline

Branch: `feat/career-fix-06-dasha-hierarchy`  
Base: `origin/main` at `52fe79f21928a8ce1529959af2e8f39fa1881566`

This change preserves the current Dasha calculations and hierarchy policy. It does not add hierarchy rules or event predictions.

## Source audit

- `CareerDomainInterpreterV2.interpretCareerV2` calls `buildCareerDashaAnalysis`; the canonical result is passed to C11 and the B01/B02/B06 consumers.
- C9 delegates composition to `resolveDashaHierarchy`. Combinations without an approved row return `finalEffect: null`, a non-resolved status, a rationale, and diagnostic codes. Per-level MD/AD/PD results remain available.
- `resolveCareerDashaHierarchy` copied the status and diagnostics into the C9 hierarchy but replaced the resolver rationale with a generic statement. `CareerDashaActivationHierarchy` had no rationale field.
- Product mapping projects C9 period rows, but not the combined C9 resolution and its reason into the Career Dasha view model. The Detailed and Insights views therefore show period-level data without the canonical combined limitation. B01 emits `C9_DASHA_OVERALL_CLASSIFICATION` for missing overall classification; this is a diagnostic, not proof of a missing C9 producer.
- `synthesizeCareerDashaHierarchy` is also used in product timing projections through `combineTimingHierarchy`. Keep these projections from becoming an alternate Career Dasha authority. The CW-09 weighted synthesis remains for existing timing/AI/reconciliation compatibility and is not changed here.

## Verified root cause and fix

**Root cause:** hierarchy resolution status and diagnostic codes were retained, but the canonical resolver rationale was lost at the C9 boundary and the combined C9 result was not projected to Career Insights/Detailed views.

**Fix:** carry the resolver rationale on the canonical C9 hierarchy, project status/effect/direction/rationale/diagnostics from that hierarchy, and display the same result alongside the existing MD/AD/PD rows. Do not calculate a replacement hierarchy or change the resolver's approved rows.

## Baseline verification before implementation

The focused C9 activation trace, reconciliation trace, B01 axis tests, and C11 authority tests passed. The CAREER-FIX-01 baseline test had three pre-existing failures:

- Two technical evidence-stage count mismatches involving C10 versus OTHER rows.
- One B04 ranking-eligibility mismatch.

These are outside CAREER-FIX-06 scope and must not be hidden by updating baselines.

## Implementation verification

- Focused C9/product/UI tests: 6 files passed, 315 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed. Vite emitted Node-module externalization and large-chunk warnings.
- `npm test`: 449 test files passed and 10 failed; 9,237 tests passed, 15 failed, and 5 were skipped.
- The CAREER-FIX-01 baseline still has the same three known failures listed above. Twelve additional full-suite failures were observed in other Career/C10, golden acceptance, locale-inventory, and evidence tests; their status on the unmodified base was not established during this change. The two locale-inventory failures identify profession fields, not the C9 hierarchy projection, and were left unchanged.

The approved hierarchy rows, Dasha calculations, and D10 qualification remain unchanged. The full test suite is not green; no golden baselines were regenerated to mask failures.
