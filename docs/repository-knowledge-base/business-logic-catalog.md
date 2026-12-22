# Business logic catalog

This is a catalog of **authoritative execution-boundary exports**, not an assertion that every exported helper in the large domain tree is live.

| Function | Source | Contract and callers | Error/tests |
| --- | --- | --- | --- |
| `calculateHoroscope` | `engine/astroEngine.ts` | `BirthDetails` (+ optional positions/as-of) → `Horoscope`; called by product service | requires ready Swiss adapter; engine validation/tests |
| `calculateVimshottari` | `engine/dasha/vimshottari.ts` | birth instant + Moon sidereal longitude → `VimshottariTimeline` | validates finite/input order; `vimshottari.test.ts`, calculation validation |
| `resolveAnalysisTemporalState` | `core/analysis/resolveAnalysisTemporalState.ts` | horoscope/context → temporal state | feeds life pipeline; own tests |
| `interpretCareerV2` | `domain/career/CareerDomainInterpreterV2.ts` | horoscope + domain options (+ observed outcomes) → `DomainInterpretation` | production career entry; career and integration tests |
| `interpretWealthV2` | `domain/wealth/WealthDomainInterpreterV2.ts` | horoscope + domain options → `DomainInterpretation` | production wealth entry; wealth/reasoning tests |
| `buildLifeAnalysis` | `domain/synthesis` | domain interpretations → synthesis | called once by life product service |
| `runLifeAnalysisProduct` | `product/life-analysis/lifeAnalysisProductService.ts` | horoscope/context/options → frozen product state | catches deterministic failures; AI failure is isolated |
| `mapProductAnalysis` | `product/analysis/productAnalysisMapper.ts` | pipeline results → `ProductAnalysis` | mapping tests and product consumers |
| `ProductAnalysisService.analyzeRun` | `product/analysis/productAnalysisService.ts` | birth details/options → analysis + immutable snapshot | maps exceptions to failed aggregate |
| `buildDashaTimingViewModel` | `product/dasha-timing/buildDashaTimingViewModel.ts` | temporal state/horoscope/domain timing → view model | optional caller projection, integration tests |
| `runAiExplanation` | `ai/product/aiExplanationService.ts` | deterministic context inputs → explanation result/error | no deterministic-state mutation; service tests |

## Calculation dependency map

```mermaid
flowchart TD
  BD[BirthDetails] --> CH[calculateHoroscope]
  CH --> HT[Horoscope + Vimshottari]
  HT --> TS[resolveAnalysisTemporalState]
  HT --> CA[interpretCareerV2]
  HT --> WA[interpretWealthV2]
  TS --> CA
  TS --> WA
  CA --> LA[buildLifeAnalysis]
  WA --> LA
  LA --> LP[runLifeAnalysisProduct]
  LP --> MP[mapProductAnalysis]
  LP --> AI[runAiExplanation]
```

## Legacy/disconnected signals

**VERIFIED:** `CareerDomainInterpreterV2` comments label the older `careerWealth/finalSynthesis/careerFinalSynthesis.ts` output as retained for compatibility while `canonicalCareerFinalSynthesis` is the authoritative production conclusion. Its comments also state the deferred `CanonicalCareerOrchestrator` is intentionally outside production synthesis. These comments are implementation evidence; no removal is proposed.
