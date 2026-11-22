# Gate 3 — Wealth Intelligence

## Decision

**Implementation status: IN REVIEW. Validation status: PENDING. Release decision: NOT APPROVED.**

Gate 3 applies the user-facing interpretation and production-path validation standards to Wealth while preserving the existing Wealth authority and all previously documented release blocks. This document is an implementation contract and audit record; it does not claim that blocked capabilities have become validated.

## Canonical authority and boundaries

1. **CW-05 remains the sole final Wealth conclusion authority.** The Gate 3 presentation layer is a pure projection of the canonical `ProductAnalysis.wealth` result. It must not calculate, override, upgrade, downgrade, or infer a Wealth conclusion.
2. The four canonical dimensions remain distinct: Accumulation, Gains, Fortune, and Speculation. Strength in one dimension must not be copied into another.
3. Natal promise, Dasha activation, transit timing, divisional confirmation, confidence, and data completeness are separate concepts. A timing indicator cannot create natal promise.
4. D2 remains `UNAVAILABLE` in canonical Wealth reasoning until C02A independent parity and C02B interpretation/integration approval are complete. A D2 mapping or unit test is not approval to participate in CW-05.
5. C04 lifecycle categories remain blocked while their rules are `UNVALIDATED` and `releaseEnabled: false`. No event-specific financial windows or events may be presented as qualified predictions.
6. C01 actual financial facts remain a separate namespace. User-reported or connected facts may be shown with provenance; chart indications cannot establish actual income, assets, debt, inheritance receipt, trading exposure/history, realized gain/loss, liquidity, or financial capacity.
7. Speculative propensity is an astrological indication only. It is not actual exposure, trading history, risk capacity, suitability, a signal, a probability, or a recommendation. Suitability remains unavailable.
8. Missing, partial, unresolved, or unavailable evidence must remain explicit. It is not negative evidence.
9. Technical evidence identifiers and provenance remain available in the reasoning/evidence experience, not as the primary predictive narrative.

## Gate 3 implementation

### User-facing Wealth interpretation

`src/product/analysis/wealthViewModel.ts` now retains the complete structured `UserFacingAssessment` used to create the Wealth summary. The existing structured axes are exposed to the presentation component:

- Foundation — natal promise/strength.
- Dasha support — activation direction.
- Timing — timing status, distinct from natal promise.
- Evidence confidence — evidence completeness/confidence, not astrological strength.
- Dimension details — Accumulation, Gains, Fortune, and Speculation remain individually labelled and classified.

`src/components/wealth/WealthConclusionSection.tsx` renders those axes and dimension explanations as readable content. It does not render rule IDs or derive any new astrological conclusion. The existing summary/headline and evidence-role counts remain projections of the same Wealth view model.

### Risk journey status

`src/pages/WealthPage.tsx` no longer marks the Risk journey step `AVAILABLE` merely because chart-derived speculative propensity exists. Since suitability is always unavailable under the current product contract, the step is `PARTIAL` when any relevant indication or factual input exists, and `UNAVAILABLE` when none exists. This is a presentation completeness state, not a risk rating.

### Production renderer acceptance

`src/acceptance/goldenAcceptanceRendererAdapters.test.tsx` now builds a dedicated `WEALTH` production pipeline for the Wealth renderer acceptance test. It no longer reuses the Wealth projection attached to the Career pipeline run. The assertion ties the rendered Wealth view to the production Wealth result and confirms the CW-05 version is present.

### Locale ownership decision

- `src/components/fullNatalReport/ProductAnalysisReportView.tsx` is user-facing and resolves the active i18n language through `resolveUserFacingCopy`; it must not remain English-only.
- `src/acceptance/productAnalysisReportAcceptanceAdapter.tsx` is an acceptance projection and keeps an English-canonical expected-output contract.
- `src/acceptance/goldenAcceptanceProductionHarness.ts` uses `ENGLISH_USER_FACING_COPY` intentionally for deterministic acceptance baselines.
- These acceptance/harness decisions are separate from the user-facing report surface and are not evidence of missing localization.

## Validation contract

The following are required before Gate 3 can be approved:

| Area | Required evidence | Current status |
|---|---|---|
| CW-05 authority | Production interpreter result remains the canonical source; product/UI projections do not mutate it | Existing authority contract retained; candidate CI pending |
| Dimension isolation | Accumulation, Gains, Fortune, and Speculation remain independently represented | Existing CW-05 tests plus Gate 3 projection tests; candidate CI pending |
| User-facing interpretation | Foundation, Dasha support, timing, confidence, and four dimension details render as readable localized copy | Implemented; candidate CI pending |
| Financial facts | C01 source classification, provenance, unavailable states, and no astrology-to-fact conversion | Existing C01 coverage retained; candidate CI pending |
| Propensity/exposure/suitability | Chart propensity remains separate from actual exposure/history; suitability stays unavailable | Existing C03 coverage retained; journey-state regression added; candidate CI pending |
| D2 | No D2 participation or availability upgrade in CW-05 | BLOCKED by C02A/C02B; unchanged |
| Lifecycle/event timing | No event-specific candidate windows without approved event rules | BLOCKED by C04; unchanged |
| Production surfaces | Wealth UI, AI context, product-AI context, reasoning trace, JSON export, and selected-period projection remain checked by the Wealth golden production gate | Existing Wealth production acceptance contract retained; dedicated renderer fixture corrected; candidate CI pending |
| Browser acceptance | Real chart reaches Wealth page and the user-facing interpretation renders in browser | NOT RUN for this candidate |

## Required scenario coverage

The Wealth production acceptance suite must continue to cover:

- Standard production chart and the canonical CW-05 baseline.
- Missing-evidence production run: no evidence must remain `INSUFFICIENT_DATA`, not a negative Wealth conclusion.
- Four-dimension isolation, including supported accumulation with challenged speculation.
- D2 forced unavailable even if upstream input claims a confirming relationship.
- Dasha activation linked to natal promise; Dasha-only evidence cannot create promise.
- Transit as timing-only evidence.
- Financial facts with explicit provenance versus unavailable facts.
- Chart propensity does not make exposure/history available and never makes suitability available.
- C04 blocked state emits no candidate windows.
- UI, AI, product-AI, trace, export, and selected-period projections preserve their allowed provenance and status contracts.
- English and Hindi user-facing copy remain classification-safe; unknown classifications fail closed to “not assessed”/localized equivalent.

Existing domain/product suites and the golden production harness provide much of this coverage. Gate 3 adds focused assertions for the Wealth narrative projection, renderer pipeline ownership, and risk-journey completeness state; it does not claim that blocked D2/C04 capabilities have been completed.

### Wealth scenario matrix

- Missing evidence: `INSUFFICIENT_DATA`, no negative/negative-facts inference.
- Dimension isolation: four independent Accumulation/Gains/Fortune/Speculation statuses.
- Dasha: linked support, challenge, partial and unavailable states; Dasha-only never creates natal promise.
- Transit: timing-only input, never a natal-promise upgrade.
- D2: C02A/C02B boundary remains unavailable; no canonical availability upgrade.
- C04: lifecycle remains blocked, with no candidate windows.

## Files changed in this implementation

- `src/product/analysis/wealthViewModel.ts`
- `src/components/wealth/WealthConclusionSection.tsx`
- `src/pages/WealthPage.tsx`
- `src/product/analysis/__tests__/wealthViewModel.test.ts`
- `src/components/wealth/__tests__/wealthComponents.test.tsx`
- `src/pages/__tests__/WealthPage.test.tsx`
- `src/acceptance/goldenAcceptanceRendererAdapters.test.tsx`

## Validation record

No local Node/npm execution or browser session was available while making these GitHub-backed edits. Therefore this candidate does **not** claim that tests, lint/typecheck, production build, or browser acceptance passed. The repository's previous green `npm test` run is a baseline observation for its then-tested revision, not proof for this Gate 3 candidate.

Approval requires exact-head CI results, including the full test suite, lint/typecheck, production build and required browser acceptance. Any skipped test must be individually accounted for under the release policy. Gate 2's C02A/C02B/C04 and other release blockers remain open and must not be silently promoted to PASS.
