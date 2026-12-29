# DES-02C4 — End-to-end task and regression validation

## Verified baseline

- Repository: `bhumanyu/coreAsstroG3`
- Base branch: `main`
- **Verified baseline SHA:** `58a2cccbe7d0315c7d57622b7f6806d7dbdb9d74` (GitHub comparison: `identical`, ahead 0, behind 0).
- Feature branch: `feat/des-02c4-end-to-end-regression-validation`.
- Mandatory Step 0 passed: C1B adapter with encoded relationship IDs and rule/relationship candidates, selection materializer, selected orchestration, C3 catalog types and tests, synthetic server context fixture, frozen legacy builder, parity tests, production integration tests and `explanation_selection_completed` event all exist in `main`. The frozen reference is reused at `src/ai/selection/__tests__/legacyExplanationContextReference.ts`; the existing server synthetic fixture is `server/tests/helpers/syntheticAiContext.ts`. No duplicates created.

## Pipeline and boundaries

`AiContext → adaptExplanationSelectionInput → select(getSelectionPolicy(task)) → materializeExplanationContext (READY only) → buildClaimCatalog → provider → AI-03 → translate → AI-02 → governance.finish`.

The `SelectedExplanationContextResult` union remains unchanged: `INSUFFICIENT` contains no graph, `READY` contains a materialized graph. Catalog completeness is a **separate** boundary. The catalog enforces exact UTF-8 bytes on the serialized input and independently caps choices and submitted claims. Test fixtures do not modify astrology or interpretation methods.

## Eight-task canonical matrix

| Task | Canonical source | Required | Regression |
| --- | --- | --- | --- |
| CAREER_ANALYSIS | C11 | Yes | Real pipeline, missing canonical, tight budgets, repeated execution |
| WEALTH_ANALYSIS | CW-05 | Yes | Same |
| CHART_SYNTHESIS | LIFE_ANALYSIS | Yes | Same |
| LIFE_ANALYSIS_EXPLANATION | LIFE_ANALYSIS | Yes | Same |
| DASHA_ANALYSIS | None | No | Same + injected canonical rejected |
| LIFE_THEME_ANALYSIS | None | No | Same + injected canonical rejected |
| SELECTED_PERIOD_ANALYSIS | None | No | Same + injected canonical rejected; existing strict occurrence test |
| GENERAL_QUERY | None | No | Same + injected canonical rejected |

The matrix uses the real adapter, selector, materializer and catalog, plus the real task policy. It verifies task-authorized canonical sources, graph identity, owner scope, byte equality, omission accounting and repeated determinism. It does **not** mock the materializer or catalog.

## Scenario coverage and existing regression suites

| Package | Existing coverage reused | DES-02C4 additions | Execution |
| --- | --- | --- | --- |
| A: Eight-task pipeline | C2 integration and eight-task parity | Parameterized real pipeline, canonical absence, tight capacities, injected non-authorizing canonical | Not executed |
| B: Pipeline boundaries | `buildSelectedExplanationContext` and C2 integration | READY graph/catalog equality; INSUFFICIENT has no graph; catalog bytes independent | Not executed |
| C: Legacy parity | Frozen `legacyExplanationContextReference.ts` and eight-task `explanationSelectionGraphParity.test.ts` | Reused unchanged: semantic graph parity, >60 supplemental divergence, duplicate fingerprints, owner rules, period identity | Not executed |
| D: Selector/materializer | Existing selector and materializer tests | Reused unchanged: typed dependencies, cycles, atomic admission, encoded tuples, duplicate IDs | Not executed |
| E: Catalog | C3 catalog tests (byte/choice/statement/submission boundaries, aliases, dependencies, determinism) | Invalid override matrix, repeated omission accounting | Not executed |
| F: Provider/governance | Existing OpenAI/Ollama fake-fetch tests, C3 INSUFFICIENT/PARTIAL settlement tests | Reused unchanged; no network access required by fixtures | Not executed |
| G: Determinism | C2 parity permutations and C3 catalog permutations | Eight-task repeated execution and catalog input/bytes equality | Not executed |
| H: Telemetry/privacy | Existing selection event | Assert exact stdout event keys and no raw request ID, chart hash, birth string or provider claim ID | Not executed |

**Limitations:** This phase has not yet established the requested complete cross-product of eleven adversarial scenarios × eight tasks, provider-specific privacy assertions for both OpenAI and Ollama, or actual CI pass counts. The existing suites are broader than the new additions but their results cannot be inferred without execution.

## Demonstrated C3 hardening defects

1. **Capacity override validation was missing:** `buildClaimCatalog` previously merged caller-supplied `capacity` directly into defaults without validating NaN, Infinity, fractions, zero, negatives or a submission count above the AI-02 maximum. C3 hardening now throws deterministic errors for non-positive/non-safe-integer values and for `maxSelectedClaims > 256`; no clamping, scoring, or changes to default limits. Regression cases cover the invalid values.
2. **Selection telemetry exposed a raw request identifier:** the stdout `explanation_selection_completed` event previously included `requestId`, contrary to the requested allowlist. The service now omits that field; diagnostic codes and reason counts remain. A server regression checks exact event keys and absence of sensitive markers. No routing, consent, authorization, snapshot or governance contract changed.

## Exact verification commands and actual results

The environment's local `git ls-remote https://github.com/bhumanyu/coreAsstroG3.git HEAD` failed: `Could not resolve host: github.com`. GitHub connector can inspect and commit remote files, but cannot execute the repository's Node scripts. **No command below has been executed; test counts and failures are unknown.**

```bash
# Repository root
npm ci
npm run lint
npm test -- --run
npm run build
npx vitest run src/ai/selection/__tests__/explanationSelectionProductionIntegration.test.ts
npx vitest run src/ai/selection/__tests__/explanationSelectionGraphParity.test.ts
npx vitest run src/ai/selection/__tests__/explanationSelectionMaterializer.test.ts
npx vitest run src/ai/selection
npx vitest run server/tests/claimCatalog.test.ts server/tests/realExplanation.test.ts

# Server
cd server
npm ci
npm run lint
npm test -- --run
npm run build
npx tsc --noEmit -p tsconfig.json
cd ..

# Git
git diff --check main...HEAD
git status --short
git diff --stat main...HEAD
```

| Check | Actual outcome | Passed / failed counts |
| --- | --- | --- |
| Root lint/test/build | Not executed | Unknown |
| Server lint/test/build | Not executed | Unknown |
| Focused selection and server Vitest | Not executed | Unknown |
| Server typecheck | Not executed | Unknown |
| `git diff --check` | Not executed | Unknown |
| `git status --short` / `git diff --stat` | Not executed locally | Unknown |

## Acceptance decision

**HOLD / draft PR only.** Baseline verified, tests and narrowly scoped C3 hardening committed, but full suite execution and all requested adversarial combinations remain open. No merge is authorized or claimed.
