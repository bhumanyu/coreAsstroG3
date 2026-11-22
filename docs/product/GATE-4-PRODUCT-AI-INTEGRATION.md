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
3. **Evidence allowlist.** Every supporting/challenging evidence ID is resolved against the relevant canonical `AiContext` or selected-period evidence namespace. Unknown, ambiguous, namespace-incompatible and wrong-polarity references are omitted and surfaced as unresolved/warnings.
4. **Classification parity.** AI may explain a canonical item's classification but cannot relabel a challenging item as supporting or a neutral/unresolved item as either.
5. **Scope isolation.** Career and Wealth tasks must be grounded in the relevant canonical domain result. Dasha explanation uses the canonical active hierarchy and timing state. Selected-period tasks must cite the exact selected period and cannot silently fall back to lifetime-only evidence.
6. **Local-only default.** Product UI defaults to `LOCAL_ONLY` and `NO_FALLBACK`. Remote execution, when explicitly configured and allowed, is opt-in and retains the same schema, evidence, privacy and timeout boundaries.
7. **Failure isolation.** AI timeout, provider error, malformed output or unavailable provider produces an AI error/unavailable state only. Canonical product output remains visible and unchanged.
8. **Stale request isolation.** Chart/analysis/selected-period/task changes invalidate prior explanation state and prevent late responses from being rendered against a different canonical snapshot.
9. **No raw provider internals.** UI exposes safe provider/model/prompt/routing transparency only. Credentials, auth headers, transport payloads and secrets are never shown.
10. **No invented facts or advice.** AI cannot fabricate life events, actual financial facts, financial suitability, probabilities, guaranteed outcomes or recommendations. Astrological indication remains explicitly distinct from verified real-world fact.

## UI contract

The product report continues to show deterministic Career, Wealth, Dasha, selected-period, evidence, status and confidence sections first. An optional AI explanation is clearly labelled as an explanation of the canonical snapshot, visibly subordinate to the deterministic report, and carries its task/provider/routing/transparency metadata and unresolved/warning states.

The AI section must state that deterministic results remain authoritative. It must not present AI text as a second Career/Wealth conclusion, a forecast probability, or an independent status badge.

## Acceptance matrix

| ID | Scenario | Required assertion |
|---|---|---|
| G4-01 | Full product report | Career/C11, Wealth/CW-05, Dasha, selected-period and evidence projections all derive from the same `ProductAnalysis` snapshot |
| G4-02 | AI success | Explanation is displayed separately; canonical Career/Wealth/Dasha values are byte/deep-equal before and after |
| G4-03 | AI failure / timeout | Error is isolated; deterministic report remains present and unchanged |
| G4-04 | Malformed structured output | Invalid schema never becomes a structured success |
| G4-05 | Evidence IDs | Unknown and ambiguous IDs cannot become valid displayed evidence |
| G4-06 | Polarity | Supporting/challenging output matches the canonical evidence effect |
| G4-07 | Domain scope | Career task does not borrow Wealth-only evidence; Wealth task does not borrow Career-only evidence unless explicitly declared shared |
| G4-08 | Dasha scope | Dasha explanation uses the canonical `asOf` and MD/AD/PD facts without re-resolving time |
| G4-09 | Selected period | Period identity, interval, temporal relation, evidence and provenance match the deterministic selected-period result |
| G4-10 | Stale response | A late response for an older analysis/period/task is discarded |
| G4-11 | Provider mode | Default product route is local-only with no remote fallback |
| G4-12 | Localization | English/Hindi explanation labels and authority disclaimers remain understandable |
| G4-13 | Privacy | No raw horoscope/birth payload or provider secrets are added to UI telemetry or rendered metadata |
| G4-14 | Wealth financial boundary | AI does not infer actual exposure/history/capacity/suitability/profitability from chart propensity |
| G4-15 | Missing evidence | Unavailable/partial remains unknown, not negative; AI warnings do not upgrade completeness |
| G4-16 | Production browser | Career, Wealth, Dasha and explanation interactions survive chart changes, selection changes, retries and AI errors |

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
