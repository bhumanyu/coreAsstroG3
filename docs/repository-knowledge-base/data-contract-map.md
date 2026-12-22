# Data contract map

| Contract | Owner/producer | Consumers | Mutation boundary |
| --- | --- | --- | --- |
| `BirthDetails` | birth form/profile input; defined `src/types.ts` | validation, product service, engine | form/profile construction; treated as analysis input |
| `Horoscope` | `calculateHoroscope`; defined `src/types.ts` | domains, product, chart/report pages | calculation result; consumers read it |
| `AnalysisContext`/temporal state | core analysis factory/resolver | domain interpreters, product/AI | created per analysis run |
| `DomainInterpretation`/`DomainEvidence` | career and wealth interpreters | life synthesis, AI context, product mapper | deterministic domain result |
| `LifeAnalysisProductState` | `runLifeAnalysisProduct` | product service/controller | deep-frozen return; status/error/analysis fields |
| `ProductAnalysis` | `mapProductAnalysis` | overview, career, wealth, Dasha, reasoning, report UI | canonical presentation aggregate |
| `AppState` | `AppShell` React state + controller | router/page tree | controller-only async transitions; React setters |
| `ChartProfileStore` | chart-profile service/storage | birth form/workspace | localStorage read/write schema boundary |
| `AiExplanationResult` | AI service | AI panels/product aggregate | post-validation result; no domain mutation |

## AppState relationships

```mermaid
classDiagram
  class AppState {
    activePage
    birthDetails
    isBirthFormOpen
    productAnalysis
    lifeAnalysisState
    horoscope
    selectionState
    dashaTimingViewModel
    dashaTimingProjectionState
  }
  AppState --> ProductAnalysisState
  AppState --> LifeAnalysisProductState
  AppState --> Horoscope
  AppState --> SelectionState
  ProductAnalysisState --> ProductAnalysis
```

`productAnalysis` is the canonical aggregate for product views. `lifeAnalysisState` remains explicitly transitional compatibility state. `AppController` uses request IDs to prevent stale asynchronous writes.
