# Career execution flow

## Entry and contract

`runLifeAnalysisProduct` calls `interpretCareerV2(horoscope, domainOptions, observedCareerOutcomes?)` once. Its output is a `DomainInterpretation`; its career-specific conclusion data and internal artifacts are retained in product state, mapped into `ProductAnalysis`, and rendered by `CareerPage`.

```mermaid
flowchart TD
  H[Horoscope + temporal state] --> C[interpretCareerV2]
  C --> N[buildCareerNatalAnalysis]
  N --> F[buildCanonicalCareerFoundation]
  F --> E[Career expression resolver/adapter]
  E --> D[buildCareerDashaAnalysis]
  E --> D10[buildCareerD10Analysis]
  D --> C11[buildCareerFinalAnalysis]
  D10 --> C11
  C11 --> Ev[mapCanonicalCareerEvidence]
  Ev --> VM[Product mapper → CareerPage]
```

## Authoritative rules and outputs

- **VERIFIED:** Source comments designate the canonical C11 final synthesis as the single authoritative production career conclusion.
- `buildCareerNatalAnalysis`, `buildCanonicalCareerFoundation`, mechanism-based expression resolution, Dasha/D10 analysis, and `buildCareerFinalAnalysis` are invoked by the interpreter’s production path.
- `mapCanonicalCareerEvidence` produces canonical evidence; source comments say legacy evidence paths are disabled to avoid double-counting and identity keys are deduplicated.
- UI sections include career hero, analytical axes, D10, evidence, Dasha/timing, event timeline, conclusion, profession status, and pathway/outcome components. `CareerPage` routes D10 to `/charts/divisional/D10` and evidence/conclusion links to reasoning.

## Tests and limitations

Relevant suites include `CareerDomainInterpreterV2`-related domain tests, `careerWealthReasoningTraceIntegration.test.ts`, career page/component tests, golden baseline fixtures, and life-analysis service tests. **UNKNOWN:** independent astrological validity beyond regression/fixture coverage.
