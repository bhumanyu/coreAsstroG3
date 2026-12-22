# Wealth execution flow

`runLifeAnalysisProduct` calls `interpretWealthV2(horoscope, domainOptions)` once, alongside career. `WealthDomainInterpreterV2` imports the wealth evidence producer/mapper/linker, manifestation and conclusion builders, confidence/conflict logic, timing hierarchy, and final synthesis utilities.

```mermaid
flowchart TD
  H[Horoscope + temporal state] --> W[interpretWealthV2]
  W --> P[produceWealthDomainEvidence]
  P --> M[build/classify/link wealth evidence]
  M --> X[Manifestations + timing + conflicts/confidence]
  X --> C[Wealth conclusion data]
  C --> L[buildLifeAnalysis / product mapper]
  L --> UI[WealthPage sections]
```

## Consumption and rules

- Evidence mapping functions (`buildWealthEvidence`, classification/role/phase/source/polarity/strength mapping) transform engine theme evidence into domain evidence.
- `linkWealthEvidence` and `resolveRelatedWealthPromiseEvidenceIds` create traceable relationships; confidence/conflict helpers influence conclusion presentation.
- `WealthPage` receives canonical product state, shows loading/error/empty/ready states, and routes evidence/conclusion actions to `ReasoningPage`.
- `WealthFinancialFactsManager` supplies an additional browser-local facts UI. Its storage behavior is separate from deterministic horoscope inference.

Tests include wealth interpreter/reasoning tests, reasoning-trace integration tests, `WealthPage.test.tsx`, wealth component tests, and `wealthGoldenBaseline.ts`. **UNKNOWN:** external data/account synchronization for financial facts; no such backend is established.
