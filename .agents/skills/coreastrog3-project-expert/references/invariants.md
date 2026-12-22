# Invariants and evidence
Static source inspected at 22b91f0c8ce623437f39aacc5a87fb9497b54c06; tests below are validation targets, not executed results. PLAYBOOK.md governs changes.

| Rule / reason | Source evidence | Impact / risk | Test target |
|---|---|---|---|
| Await Swiss readiness before synchronous horoscope calculation | src/product/analysis/productAnalysisService.ts awaits adapter then calls calculateHoroscope | all charts/domains; critical | calculationValidation, product service |
| Career, wealth and life synthesis once per life pipeline; AI cannot feed back | src/product/life-analysis/lifeAnalysisProductService.ts invariant and calls; deepFreeze return | interpretation/AI; critical | lifeAnalysisProductService.test.ts |
| ProductAnalysis canonical presentation; compatibility state not authority | AppController.ts state writes; KB/data-contract-map.md | all views; high | AppController.test.ts, mapper |
| Retain baseline identity; isolate selected period and projection errors; stale request guards | src/app/AppController.ts snapshot and request IDs, projection error state | timing/UI; high | AppController.test.ts, selectedPeriodProductService |
| 365.25 days and contiguous timing | src/engine/dasha/vimshottari.ts constant and precision policy | Dasha/domain timing; critical | vimshottari.test.ts, temporal validation |
| C11 authoritative; compatibility output not source for new code | src/domain/career/CareerDomainInterpreterV2.ts comments and conclusion assignment | career/evidence; critical | CareerDomainInterpreterV2.test.ts |
| Canonical effect before direction | src/domain/career/careerDasha/careerDashaSemanticStatus.ts | career timing; high | adjacent semantic status tests |
| Ground AI in projected evidence; isolate failures; server-only credentials | src/ai/product/aiExplanationService.ts routing and KB/ai-explanation-execution-flow.md; PLAYBOOK.md | evidence/security; critical | aiExplanationService.test.ts, provider/context tests |
| Versioned local profile storage | src/features/chart-profiles/chartProfileStorage.ts schemaVersion check | saved profiles; high | chartProfileStorage.test.ts |

Do not claim the run snapshot is deeply immutable: productAnalysisService explicitly describes a frozen envelope with nested contents unfrozen. LifeAnalysisProductState is separately deep-frozen. Verify exact chart-call count on each affected path rather than generalizing to retries or selected-period runs.
