# Career Presentation Contract Closure

## Review basis

- Production candidate: `main` at `4c47d50db172e60139eeb18fe96850f3d6afac89`.
- This closure changes presentation tests only; no career calculation, Gate-0, fixture, or C4–C11 behavior was changed.
- The source tree did not contain the originally named `src/engine/career/careerPresentation*` files. The current equivalent is implemented through `src/components/career`, `src/product/life-analysis`, and the typed user-facing copy providers.

## Seven original presentation assertions

The PR #75 changes are intentional contract changes from technical/classification wording to resolved, user-facing labels. The assertions below are now checked against rendered presentation data rather than raw enum identifiers.

| Original assertion | Current contract | Status | Evidence |
|---|---|---|---|
| English Dasha `PRIMARY` label | `Main factor` | **PASS — contract redefined** | `CareerComponents.test.tsx`; every `ProductEvidenceRole` is also checked against both copy providers. |
| English Dasha `MODIFIER` label | `Modifying factor` | **PASS — contract redefined** | `CareerComponents.test.tsx`. |
| English Dasha `REFINEMENT` label | `Refining factor` | **PASS — contract redefined** | `CareerComponents.test.tsx`; exhaustive role coverage includes `REFINEMENT` and `CONFLICTING`. |
| English evidence role label | `Main factor` | **PASS — contract redefined** | `CareerComponents.test.tsx`; rendered evidence uses resolved view-model labels. |
| English evidence direction label | `Supportive` | **PASS — contract redefined** | `CareerComponents.test.tsx`. |
| Hindi evidence role label | `मुख्य कारक` | **PASS — contract redefined** | `CareerComponents.test.tsx` and the Hindi user-facing copy provider. |
| Hindi evidence direction label | `सहायक` | **PASS — contract redefined** | `CareerComponents.test.tsx` and the Hindi user-facing copy provider. |

These are PASS under the revised, user-facing label contract; they are not claims that the old literal strings remain valid. The local component run passed 65/65 tests after reconciling the stale expectations. The pre-fix exact-SHA CI run failed on five stale component assertions (C9 disclosure visibility, unavailable Dasha/transit labels, transit label, and raw technical source text); those assertions now test the rendered contract and disclosure behavior.

## Coverage checks

- Dasha roles: every `ProductEvidenceRole` value has a non-empty label in English and Hindi, including `REFINEMENT` and `CONFLICTING`.
- Availability, activation-effect, and transit-effect values: exhaustive typed key sets are checked against both copy providers; each known value has a non-empty, non-generic label.
- Unknown classifications: both providers return their generic `notAssessed` label and never expose the unknown raw identifier.
- Locale parity: the existing `translationParity.test.ts` checks recursive resource-key parity (including `ui.dasha.*`) and non-empty values, and explicitly requires the career dynamic keys and `ui.dasha.levels.MD/AD/PD` in both `en` and `hi`. The English/Hindi labels listed above are additionally exercised through presentation tests; their semantic pairing was reviewed directly.
- Evidence source labels: the product view-model resolves source labels before rendering. The generic unknown-source fallback is retained and tested when resolved data is empty; raw `CAREER_ENGINE`, rule IDs, and evidence IDs are kept in technical details rather than presented as user-facing source labels.
- Technical evidence: the technical-evidence disclosure remains reachable. The test opens it and verifies the technical source, rule, and evidence identifiers. The canonical C9 evidence disclosure is likewise opened before asserting its content.

## Verification and remaining gate

- `npm run lint` (`tsc --noEmit`): PASS.
- Career component suite: PASS, 65/65 (focused run).
- Supporting localization, copy, evidence-presentation, and career presentation suites: PASS, 143 tests across four files in the prior focused run.
- Updated career component/page/localization tests: PASS, 96/96.
- Full root `npm test`: PASS, 389 test files; 7,005 passed and 4 skipped.
- Production build: PASS. It emits existing Vite warnings about Node built-ins imported by the Swiss Ephemeris adapter; this audit did not change engine/build configuration.
- Exact-SHA browser acceptance for `4c47d50db172e60139eeb18fe96850f3d6afac89`: FAIL, 26 failed / 1 passed. The run repeatedly times out waiting for the `Unified Life Domain Analysis` heading and the shared-chart notification. See [the browser acceptance run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693400). This is an unresolved acceptance blocker; no browser pass is claimed.
- Browser failure diagnosis: the test helper in `e2e/journeys/critical-user-journeys.spec.ts` waits for `Unified Life Domain Analysis` immediately on navigation, but the current first-run Home page shows `Enter your birth details to calculate your horoscope` and `Daily Snapshot`. A local production-browser run of E08-S17 fails in `openApp` before reaching chart export or any career presentation. The E2E setup/selectors therefore need reconciliation before this suite can serve as acceptance evidence; no E2E files were changed in this presentation-scoped pass.
- Exact-SHA CI for the same commit failed in the root test step on stale presentation assertions before the local test-only corrections; lint passed and later CI steps were skipped. See [the CI run](https://github.com/bhumanyu/coreAsstroG3/actions/runs/44997693262). A new CI run on the committed test updates is still required.

