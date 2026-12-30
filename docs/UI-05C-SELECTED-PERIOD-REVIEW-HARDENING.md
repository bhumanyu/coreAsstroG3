# UI-05C Selected-Period Review Hardening Record

## Scope
Presentation-only hardening of the selected-period Dasha UI (`SelectedPeriodSection`, `SelectedPeriodReport`, `DashaPage` wiring, `resources.ts`, `enumLabels.ts`) originating from PR #236 (`feat/cw-01e-03-career-evidence-provenance`, merged) and the UI-05c follow-ups. No C9/C11/CW-05, period-identity, resolution, or provenance changes.

## Findings → root cause → resolution

| # | Finding | Root cause | Resolution |
|---|---------|------------|------------|
| 1 | Selection reset was keyed to the `dashPeriodOptions` object reference | `useEffect` depended on `dashPeriodOptions`; any new object identity cleared the selection even for the same analysis | Added optional `selectionContextId` prop carrying the parent's stable analysis identity (`DashaPage` passes `sourceAnalysisId` / `analysis.analysisId`). Reset key is `selectionContextId ?? dashPeriodOptions`, preserving prior behavior when no identity is supplied. `ProductDashaPeriodOptions` itself has no identity field, so none was invented from planet+level data. |
| 2 | Elapsed duration was labeled as a period length in Hindi and shown at 3-decimal precision | `dasha.selectedPeriodReport.duration` (hi) read "अवधि की लंबाई" (period length); `formatNumber` allowed `maximumFractionDigits: 3` | Hindi label changed to "अंतराल में बीता समय" (time elapsed within the interval); precision reduced to one decimal; `elapsedDays` documented as the canonical interval's timestamp difference (`end − start`), display-only, never an astrological period calculation. Equal bounds now yield `0`; reversed/unparseable bounds yield the invalid-date copy. |
| 3 | Clipboard copy was unguarded | `selectedPeriodId` was passed to `writeText` without an emptiness check; a rejected `writeText` and a missing clipboard API shared one error path; feedback was a single unstyled live-region string | `canCopyPeriodId` guards a non-empty string; the Copy button is disabled when absent; missing API → `UNAVAILABLE`, rejection → `FAILED`, each with distinct localized copy; request counter retained; status resets when the selected ID changes; success/failure now rendered with visible color plus the live region. |
| 4 | Long period IDs could overflow the technical-details row | The `font-mono-code` span had no truncation constraint inside a `justify-between` flex row | ID span wrapped in a `min-w-0` container with `truncate` and a `title` attribute carrying the full ID; the expandable technical-details row remains available for inspection. Stored identifier unchanged. |
| 5 | Constructed-key translation for `matchBasis` and a split domain-toggle label path | `t(\`selectedPeriodReport.match.${matchBasis}\`)` renders the raw key for unrecognized values; `BOTH` bypassed the enum family via `selectedPeriodReport.domain.BOTH` | New `selectedPeriodMatchBasis` enum family (`UNAMBIGUOUS`/`AMBIGUOUS`) and `domainToggle` family (`CAREER`/`WEALTH`/`BOTH` → `analysisDomain.*` keys, with `analysisDomain.BOTH` added to both locales). `enumLabel` falls back to the raw enum value, never a constructed key. Dead `match`/`domain` sub-keys removed from both locales. The separately guarded `selectedPeriodReport.resolution.*` constructed key in `WealthDimensionRow` already falls back to `NOT_ASSESSED` for unrecognized values and was left unchanged. |
| 6 | Component could be mistaken for a validation authority | N/A — verified, no defect | `synthesis.period.selectedPeriodId` and `interval` are copied verbatim by `buildSelectedPeriodSynthesis` from the `SelectedPeriodActivationContext` produced by `createSelectedPeriodActivationContext` (validated canonical period); career/wealth activations are cross-checked for `ACTIVATION_PERIOD_MISMATCH`. `SelectedPeriodReport` only renders the DTO; `SelectedPeriodSection` revalidates selection IDs via `validateSelectedPeriod` before submit. No validation logic added to the component. |

## Localization verification
- Hindi `canonicalInterval` wording: `interval` is "प्रामाणिक अवधि". "प्रामाणिक" is the established Hindi rendering of "canonical" in this resource (53 occurrences; "कैनॉनिकल" appears 0 times). Kept unchanged.
- Copy-failure copy: EN "Could not copy the period ID. Copy it manually." / HI "अवधि आईडी कॉपी नहीं हो सकी। इसे स्वयं कॉपी करें।" — natural and parallel to the existing clipboard-unavailable message.

## Validation record
- `npx vitest run src/components/dasha/__tests__/DashaComponents.test.tsx`: 56 passed (includes new selection-identity, elapsed-duration, clipboard, truncation, and match-basis cases).
- `npx vitest run src/components/dasha src/pages/__tests__/DashaPage.test.tsx src/i18n`: 15 files, 190 passed.
- `npm run lint` (tsc --noEmit): passed.
- `npm test` (vitest.standard.config.ts): 499 files, 9,828 passed, 5 skipped, 0 failures.
- `npm run build`: passed (2,828 modules; existing chunk-size and node-builtin externalization warnings only).
