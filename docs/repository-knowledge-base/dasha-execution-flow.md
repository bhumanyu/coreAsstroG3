# Dasha execution flow

## Core timeline

`calculateVimshottari` takes a `VimshottariInput` containing birth datetime and Moon sidereal longitude and returns a timeline. The engine represents Mahadasha and nested Antardasha/Pratyantardasha periods; the README states the convention is 365.25 days per Vimshottari year and that MD→AD→PD tiling must have no cumulative gap/drift.

## Product and selected-period path

```mermaid
sequenceDiagram
  participant H as calculateHoroscope
  participant L as Life analysis pipeline
  participant C as AppController
  participant S as ProductAnalysisService
  participant U as DashaPage
  H->>L: timeline/current dasha in Horoscope/temporal state
  L->>S: canonical run snapshot
  U->>C: selectPeriod(mahadashaId, antardashaId)
  C->>S: selectPeriodForRun(snapshot, ids, true)
  S-->>C: selected-period ProductAnalysis
  C-->>U: selection READY/ERROR
```

`AppController` retains the canonical run snapshot and source analysis ID in closure state. Without either, selection becomes an explicit `NO_ACTIVE_ANALYSIS`-style error state rather than recomputing silently. It treats selected-period analysis as separate from base request state.

## Projection and failure isolation

`buildDashaTimingViewModel` receives temporal state, horoscope, career/wealth timing, and injected `computeSookshmas`/`computePranas`. The controller builds it after successful baseline analysis and stores a separate `dashaTimingProjectionState`. Projection failure leaves the base product analysis available; `retryDashaTiming` reruns only the projection from the retained snapshot.

Relevant tests: `engine/dasha/vimshottari.test.ts`, calculation validation, `DashaPage.test.tsx`, Dasha component tests, Dasha hierarchy integration, and controller tests.
