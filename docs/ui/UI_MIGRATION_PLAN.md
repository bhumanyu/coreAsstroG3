# UI Migration Route Compatibility Requirements

Baseline: `main` at `dc9a3d663357ddca4bfdcc7886ba42158d62ebc8`.

## Route compatibility tests

Before any UI migration changes routing, retain tests for all of these
contracts:

1. The legacy `life-analysis` tab maps to the current `overview` route.
2. The current `overview` route renders `OverviewPage`.
3. `LifeAnalysisPage` remains the `ProductPageRouter` default fallback and is
   not represented as a separately navigable application route.
4. Both `ai` and `ai-explanation` independently render `AiExplanationPage`.

Do not collapse the two AI identifiers, alter legacy-tab mapping, or promote
the fallback into navigation as part of a visual/UI migration. Those changes
need an independently reviewed routing change with migration and compatibility
coverage.

## Validation boundary

Design tokens remain proposed until desktop, tablet, and mobile implementations
are visually validated. This plan intentionally makes no token decision.
