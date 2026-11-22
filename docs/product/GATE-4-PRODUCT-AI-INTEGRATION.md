# Gate 4 — Product and AI Integration

## Objective

Connect the canonical Career, Wealth, Dasha, product explanations and AI explanation surfaces through a coherent product experience while preserving deterministic ownership.

## Authority model

| Artifact | Sole authority | AI/presentation permission |
|---|---|---|
| Career lifetime conclusion | C11 | Explain and cite only; no reclassification |
| Wealth lifetime conclusion | CW-05 | Explain and cite only; no reclassification |
| Dasha periods and temporal state | Canonical Dasha engine / `resolveAnalysisTemporalState` | Explain supplied periods only; no date, period or activation recalculation |
| Selected-period synthesis | Canonical selected-period synthesis service | Explain supplied synthesis only; no re-synthesis |
| Product status/confidence | Canonical `ProductAnalysis` and domain-owned confidence metadata | Display/project; no upgrade or downgrade |
| Evidence and provenance | Domain-owned evidence plus canonical AI context resolver | Resolve known IDs only; unknown/ambiguous IDs remain unresolved |
| AI explanation | Downstream `AiExplanationResult` | Narrative, explanation, uncertainty and focus only; never authority |

## Required data flow

```text
Canonical analysis pipeline
  ├─ ProductAnalysis (C11 / CW-05 / Dasha / selected period / confidence)
  ├─ canonical DomainInterpretations + LifeAnalysis + temporalState
  └─ user-facing Product ViewModels
          │
          └── optional explanation request
                  ↓
           buildProductAiContext
                  ↓
              createAiRequest
                  ↓
                AiRouter
                  ↓
         schema/evidence validation
                  ↓
           AiExplanationResult
                  ↓
       explanation-only product section
```

The product presentation must not trigger a second deterministic calculation. AI receives the precomputed canonical domain interpretations, LifeAnalysis and canonical temporal state. Selected-period context is additive and must carry the same canonical period IDs, interval, as-of instant, temporal relation, and evidence collections used by the deterministic selected-period result.

## Integration rules

1. **No canonical write-back.** AI results are stored/rendered as separate explanation state. They must never be merged into `ProductAnalysis.career`, `ProductAnalysis.wealth`, Dasha facts, confidence metadata, selected-period synthesis or domain conclusion records.
2. **No status authority.** AI `SUCCESS`, `PARTIAL`, `ERROR`, provider availability, confidence language or narrative sentiment cannot change product/domain status, promise, direction, strength, timing or data completeness.
3. **Evidence allowlist.** Every supporting/challenging evidence ID is resolved against the relevant canonical `AiContext` or selected-period evidence namespace. Unknown, ambiguous, namespace-incompatible and wrong-polarity references are omitted and surfaced as unresolved/warnings. If any referenced evidence cannot be resolved, the view model remains `kind: 'SUCCESS'` but is downgraded to `status: 'PARTIAL'`; it is not rejected as malformed output and canonical inputs are not rewritten.
4. **Classification parity.** AI may explain a canonical item's classification but cannot relabel a challenging item as supporting or a neutral/unresolved item as either.
5. **Scope isolation.** Career and Wealth tasks must be grounded in the relevant canonical domain result. Dasha explanation uses the canonical active hierarchy and timing state. Selected-period tasks must cite the exact selected period and cannot silently fall back to lifetime-only evidence.
6. **Local-only default.** Product UI defaults to `LOCAL_ONLY` and `NO_FALLBACK`. Remote execution, when explicitly configured and allowed, is opt-in and retains the same schema, evidence, privacy and timeout boundaries.
7. **Failure isolation.** AI timeout, provider error, malformed output or unavailable provider produces an AI error/unavailable state only. Canonical product output remains visible and unchanged.
8. **Stale request isolation.** Chart/analysis/selected-period/task changes invalidate prior explanation state and prevent late responses from being rendered against a different canonical snapshot.
9. **No raw provider internals.** UI exposes safe provider/model/prompt/routing transparency only. Credentials, auth headers, transport payloads and secrets are never shown.
10. **No invented facts or advice.** AI cannot fabricate life events, actual financial facts, financial suitability, probabilities, guaranteed outcomes or recommendations. Astrological indication remains explicitly distinct from verified real-world fact.

### Evidence-resolution contract

- A structurally valid `AiExplanationStructuredOutput` may cite evidence IDs. The service resolves each ID only inside the task-appropriate canonical namespace: unified `context.evidence` for ordinary tasks, or the selected-period primary/fallback namespaces for `SELECTED_PERIOD_ANALYSIS`.
- Unknown IDs, ambiguous selected-period IDs, IDs outside the Career/Wealth task scope, and IDs whose canonical polarity does not match the requested supporting/challenging role are omitted from `supportingEvidence`/`challengingEvidence`.
- Any omitted reference makes the successful view model `PARTIAL`, adds the omitted IDs to `unresolvedQuestions`, and adds an unresolved-reference warning. This is the approved Gate 4 contract: partial grounding is preferable to rejecting a structurally valid explanation or silently accepting an unverifiable citation.
- A malformed structured payload is different: if `structuredOutput` is present but fails schema validation, or the provider declares `STRUCTURED` without a valid payload, the result is a typed `ERROR`. Textual content must not bypass structured validation.
- Canonical `ProductAnalysis`, `DomainInterpretation`, `LifeAnalysis`, Dasha/temporal-state and selected-period objects are inputs only; AI execution must leave them byte/deep-equal.

## UI contract

The product report continues to show deterministic Career, Wealth, Dasha, selected-period, evidence, status and confidence sections first. An optional AI explanation is clearly labelled as an explanation of the canonical snapshot, visibly subordinate to the deterministic report, and carries its task/provider/routing/transparency metadata and unresolved/warning states.

The AI section must state that deterministic results remain authoritative. It must not present AI text as a second Career/Wealth conclusion, a forecast probability, or an independent status badge.

## Acceptance matrix

| ID | Scenario | Required assertion | Current evidence |
|---|---|---|---|
| G4-01 | Full product report | Career/C11, Wealth/CW-05, Dasha, selected-period and evidence projections all derive from the same `ProductAnalysis` snapshot | `productAnalysisService.integration.test.ts` snapshot-reference regression; `canonicalPath.test.ts` |
| G4-02 | AI success | Explanation is displayed separately; canonical Career/Wealth/Dasha values are byte/deep-equal before and after | `aiExplanationService.test.ts` canonical-input byte-equality; `LifeAnalysisPage.test.tsx` ordering |
| G4-03 | AI failure / timeout | Error is isolated; deterministic report remains present and unchanged | `aiExplanationService.test.ts` failure/timeout regressions; selected-period AI throw integration test |
| G4-04 | Malformed structured output | Invalid schema never becomes a structured success | Marked/unmarked malformed-output tests in `aiExplanationService.test.ts` |
| G4-05 | Evidence IDs | Unknown and ambiguous IDs cannot become valid displayed evidence | Unknown-ID `PARTIAL` regression; selected-period invented/ambiguous ID tests |
| G4-06 | Polarity | Supporting/challenging output matches the canonical evidence effect | Wrong-polarity regression in `aiExplanationService.test.ts` |
| G4-07 | Domain scope | Career task does not borrow Wealth-only evidence; Wealth task does not borrow Career-only evidence unless explicitly declared shared | Career/Wealth namespace-isolation regression in `aiExplanationService.test.ts` |
| G4-08 | Dasha scope | Dasha explanation uses the canonical `asOf` and MD/AD/PD facts without re-resolving time | Dasha/selected-period identity passthrough regression; temporal-state integration tests |
| G4-09 | Selected period | Period identity, interval, temporal relation, evidence and provenance match the deterministic selected-period result | Selected-period DTO parity and evidence-wiring tests in `productAnalysisService.integration.test.ts` |
| G4-10 | Stale response | A late response for an older analysis/period/task is discarded | `AppController.test.ts` out-of-order selection races; `AiExplanationPanel.test.tsx` stale-chart guards |
| G4-11 | Provider mode | Default product route is local-only with no remote fallback | Local-only service tests; `serverAiComposition.test.ts`; remote opt-in integration test |
| G4-12 | Localization | English/Hindi explanation labels and authority disclaimers remain understandable | `translationParity.test.ts`; `LifeAnalysisPage.test.tsx` AI metadata/warning assertions |
| G4-13 | Privacy | No raw horoscope/birth payload or provider secrets are added to UI telemetry or rendered metadata | `ai/security/browserBoundary.test.ts`; server composition credential-gating tests |
| G4-14 | Wealth financial boundary | AI does not infer actual exposure/history/capacity/suitability/profitability from chart propensity | Product report/mapper boundary assertions and AI authority copy |
| G4-15 | Missing evidence | Unavailable/partial remains unknown, not negative; AI warnings do not upgrade completeness | Evidence-resolution `PARTIAL` contract tests; selected-period sparse-context tests |
| G4-16 | Production browser | Career, Wealth, Dasha and explanation interactions survive chart changes, selection changes, retries and AI errors | Playwright critical journeys on the exact candidate build |

## Baseline architecture preserved

- `P-026-AIProductIntegration.md` remains the UI/task/provider contract.
- `A06-AI-EXECUTION-INDEPENDENCE-AND-GROUNDING.md` remains the detailed execution and test contract.
- `buildProductAiContext → runAiExplanation` remains the product AI path.
- `ProductAnalysisReportView` selectors remain pure projections.
- C11, CW-05, Dasha calculation and `resolveAnalysisTemporalState` are not modified by this Gate 4 presentation/integration slice.

## Implementation record

### Completed in this branch

- Added report-level English/Hindi authority text explicitly subordinating AI to C11, CW-05, canonical Dasha and selected-period results.
- Added a visible authority section in `ProductAnalysisReportView`, after the deterministic Career/Wealth/financial-facts/Dasha sections and before evidence/provenance.
- Added report regression assertions ensuring the authority section appears while canonical Career, Wealth and Dasha regions remain present.
- Hardened `runAiExplanation`: a supplied malformed structured payload now returns a typed ERROR instead of being accepted as free-form text. This applies whether or not the provider sets the `format` marker, so a malformed structured response cannot bypass evidence-ID resolution through the text fallback.
- Added AI service regressions for malformed marked/unmarked structured responses and preservation of canonical domain/temporal input objects after AI errors.
- Corrected the stale fallback assertions: malformed structured output now expects typed `ERROR` plus the malformed-output warning, and the unknown-evidence fixture now proves the approved `SUCCESS`/`PARTIAL` unresolved-reference contract.
- Tightened `runAiExplanation` evidence resolution so unknown, ambiguous, wrong-domain and wrong-polarity references are omitted and force `PARTIAL`; Career/Wealth tasks cannot resolve each other's domain-owned evidence, and selected-period references must match canonical classification/polarity.
- Added service regressions for wrong-polarity references, Career/Wealth namespace isolation, byte-identical canonical inputs across AI success/partial/failure/timeout, and unchanged Dasha `asOf`/MD/AD/PD plus selected-period identity passthrough.
- Added a product integration regression proving life-analysis and selected-period explanation requests reuse the same canonical horoscope, domain interpretations, LifeAnalysis and temporal-state snapshot.
- Extended the life-analysis AI section to surface provider name, localized status, routing mode, prompt version, unresolved references and warnings while keeping the section after all deterministic content.
- Added English/Hindi copy for the new AI metadata/warning labels; translation parity remains covered.
- No changes to calculation, C11, CW-05, Dasha or temporal-state authority code.

### Explicitly retained existing behavior

- `P-026` still governs the supported tasks and existing AI panel contract.
- `A06` still governs canonical context projection, evidence namespaces and provider traceability.
- The product report authority section is a guardrail/contract statement; it does not itself invoke or persist an AI explanation. The existing AI explanation page/panel remains the execution surface.

## Validation status

This branch implementation must be evaluated on its exact head SHA. No validation result from a previous branch/commit is automatically inherited. Required checks are full tests, lint/typecheck, production build, AI integration tests, product report tests, and browser acceptance. Gate 4 cannot be called PASS while any required scenario is missing or a deterministic authority boundary is violated.

At this point, no local npm test, typecheck, production build or browser run has been executed for this branch candidate. Do not infer success from earlier green test totals or from GitHub workflow steps that have not completed.

## Explicit non-goals

No changes to astrology calculations, C11, CW-05, Dasha rules or temporal resolution; no new AI authority; no AI-generated domain statuses; no change to D2/C04 validation gates; no remote-provider enablement by this contract.
