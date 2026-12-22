# AI explanation execution flow

## Actual path

```mermaid
flowchart LR
  UI[Analysis/AI panel] --> PA[ProductAnalysis state]
  PA --> L[runLifeAnalysisProduct precomputed values]
  L --> X[runAiExplanation]
  X --> CTX[buildProductAiContext]
  CTX --> REQ[createAiRequest: STRUCTURED]
  REQ --> RT[AiRouter]
  RT --> LR[LocalVedicRulesProvider]
  RT -. only injected REMOTE_PRIMARY .-> RP[OpenAiProvider]
  LR --> MAP[Structured response validation/evidence resolution]
  RP --> MAP
  MAP --> VM[AiExplanationResult/ViewModel]
  VM --> UI
```

## Contracts and constraints

- `runAiExplanation` input includes `Horoscope`, task, already-calculated domain interpretations, life analysis, temporal state, optional selected-period data/evidence, and optional router/routing settings.
- The prompt version is `A06-GROUNDING-1`; `createAiRequest` requests `STRUCTURED` output.
- Context is constructed before provider routing. Evidence traceability IDs are extracted before the call so failures retain available provenance.
- `mapRoutingResultToViewModel` validates structured output and resolves evidence IDs only against the projected context. It preserves engine support/challenge classifications and reports unresolved/ambiguous IDs instead of inventing support.
- A timeout/error/malformed output produces an error result; it does not mutate or invalidate deterministic analysis.

## Provider selection and deployment

`createDefaultAiRouter` supplies local rules. Remote selection occurs only if the caller supplies a router and `routingMode: 'REMOTE_PRIMARY'`; otherwise `runAiExplanation` uses `LOCAL_ONLY` with no fallback. If a configured remote provider is selected, fallback is allowed by routing options.

`ai/server/serverAiComposition.ts` constructs `OpenAiProvider` only from trusted server configuration and explicitly says it is not a browser export. **UNKNOWN:** a deployed server route/proxy importing this module. Do not infer deployed OpenAI use from the abstraction.

Tests: `ai/product/aiExplanationService.test.ts`, local/remote/OpenAI provider tests, router tests, context tests, and `AiExplanationPanel.test.tsx` (including a regression check that rendering does not recompute the deterministic pipeline).
