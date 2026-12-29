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

**Scope boundary:** The eight-task matrix validates the selection/catalog pipeline, not eight-task provider/governance end-to-end execution. Provider dispatch, consent, AI-03/AI-02 processing and governance settlement are validated by the existing service tests. Add task/provider integration cases only when they expose a demonstrably untested contract. The matrix uses the real adapter, selector, materializer and catalog, plus the real task policy. It verifies task-authorized canonical sources, graph identity, owner scope, byte equality, omission accounting and repeated determinism. It does **not** mock the materializer or catalog.

## Scenario coverage and existing regression suites

| Package | Existing coverage reused | DES-02C4 additions | Execution |
| --- | --- | --- | --- |
| A: Eight-task pipeline | C2 integration and eight-task parity | Parameterized real pipeline, canonical absence, tight capacities, injected non-authorizing canonical | Not executed |
| B: Pipeline boundaries | `buildSelectedExplanationContext` and C2 integration | READY graph/catalog equality; INSUFFICIENT has no graph; catalog bytes independent | Not executed |
| C: Legacy parity | Frozen `legacyExplanationContextReference.ts` and eight-task `explanationSelectionGraphParity.test.ts` | Reused unchanged: semantic graph parity, >60 supplemental divergence, duplicate fingerprints, owner rules, period identity | Not executed |
| D: Selector/materializer | Existing selector and materializer tests | Reused unchanged: typed dependencies, cycles, atomic admission, encoded tuples, duplicate IDs | Not executed |
| E: Catalog | C3 catalog tests (byte/choice/statement/submission boundaries, aliases, dependencies, determinism) | Full four-field × six-invalid-value override matrix, positive boundary and AI02_MAX_CLAIMS/+1, repeated omission accounting | Not executed |
| F: Provider/governance | Existing OpenAI/Ollama fake-fetch tests, C3 INSUFFICIENT/PARTIAL settlement tests | Reused unchanged; no network access required by fixtures | Not executed |
| G: Determinism | C2 parity permutations and C3 catalog permutations | Eight-task repeated execution and catalog input/bytes equality | Not executed |
| H: Telemetry/privacy | Existing selection event | Assert exact selection event keys and typed value allowlists for both OpenAI and Ollama; no raw request ID, chart hash, birth string or provider claim ID | Not executed |

**Limitations:** This phase has not yet established the requested complete cross-product of eleven adversarial scenarios × eight tasks, full provider/governance eight-task cross-product, or actual CI pass counts. The existing suites are broader than the new additions but their results cannot be inferred without execution.

## Demonstrated C3 hardening defects

1. **Capacity override validation was missing:** `buildClaimCatalog` previously merged caller-supplied `capacity` directly into defaults without validating NaN, Infinity, fractions, zero, negatives or a submission count above the AI-02 maximum. C3 hardening now throws deterministic errors for non-positive/non-safe-integer values and for `maxSelectedClaims > AI02_MAX_CLAIMS (exported AI-02 contract constant; currently 256)`; no clamping, scoring, or changes to default limits. Regression cases cover the invalid values.
2. **Selection telemetry exposed a raw request identifier:** the stdout `explanation_selection_completed` event previously included `requestId`, contrary to the requested allowlist. The service now omits that field; diagnostic codes and reason counts remain. A server regression checks exact event keys and absence of sensitive markers. No routing, consent, authorization, snapshot or governance contract changed.

## Privacy and capacity test scope

For `explanation_selection_completed` **only**, the allowlist is: event literal, outcome in `COMPLETE | PARTIAL | INSUFFICIENT`, selector/adapter diagnostic codes in the exported typed code unions (represented as explicit runtime sets in tests), omission reasons in the typed selector omission union, and non-negative safe-integer reason counts. Both OpenAI and Ollama service paths exercise this event. The distinct `ollama_catalog_ready` event retains its requestId correlation and its own `catalogBytes`, `choiceCount`, and `omittedCount` contract; `server/src/observability/logger.ts` explicitly models and sanitizes that event, so this PR does not remove its correlation field. The zero `maxSelected`/`maxCandidates` test covers **selector admission/evaluation**, not catalog byte/choice/statement capacity. Those independent limits are exercised by C3 catalog tests and capacity overrides.

## Exact verification commands and actual results

Retried local `git ls-remote https://github.com/bhumanyu/coreAsstroG3.git HEAD` on this follow-up: **failed**, `Could not resolve host: github.com`. The command was executed and failed; the root/server verification commands remain blocked because the checkout is unavailable. GitHub connector can inspect and commit remote files, but cannot execute the repository's Node scripts. **No command below has been executed; test counts and failures are unknown.**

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
| Root lint/test/build | Not executed — checkout blocked by DNS | Unknown |
| Server lint/test/build | Not executed — checkout blocked by DNS | Unknown |
| Focused selection and server Vitest | Not executed — checkout blocked by DNS | Unknown |
| Server typecheck | Not executed — checkout blocked by DNS | Unknown |
| `git diff --check` | Not executed — checkout blocked by DNS | Unknown |
| `git status --short` / `git diff --stat` | Not executed locally — checkout blocked by DNS | Unknown |
| `git ls-remote` | Executed — failed DNS resolution | 0 passed / 1 blocked |

## Acceptance decision

**HOLD / draft PR only.** Baseline verified, tests and narrowly scoped C3 hardening committed, but full suite execution and all requested adversarial combinations remain open. No merge is authorized or claimed.
