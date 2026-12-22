# Module dependency map

```mermaid
flowchart LR
  App[app] --> Pages[pages/components]
  App --> Product[product]
  Product --> Domain[domain]
  Product --> Engine[engine]
  Product --> Core[core]
  Product --> AI[ai]
  Engine --> Core
  Domain --> Core
  Pages --> Features[features/chart-profiles]
  Pages --> Services[services]
  Services --> Worker[workers/horoscopes]
```

| Module | Depends on | High-impact consumers |
| --- | --- | --- |
| `app` | product, routing, i18n, controller | all rendered pages |
| `product/analysis` | engine, life-analysis, core, AI | AppController and product pages |
| `product/life-analysis` | career/wealth/synthesis/AI | product analysis service |
| `engine` | core validation, data, ephemeris | horoscope and domain computation |
| `domain/career`, `domain/wealth` | interpretation/synthesis/core | life analysis, AI context, UI mapping |
| `ai` | domain models and its own provider/router layers | optional product explanations |
| `features/chart-profiles` | `BirthDetails`, browser storage | birth form/workspace |

No circular-dependency conclusion is asserted: a static cycle analysis was not run in this pass.
