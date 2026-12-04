# UI Screen and Route Inventory

Baseline: `main` at `dc9a3d663357ddca4bfdcc7886ba42158d62ebc8`.

This inventory distinguishes rendered components, legacy compatibility values,
and current application routes. A component import is not by itself an
independent application route.

## Overview and life-analysis compatibility

| Item | Classification | Source-backed behavior |
| --- | --- | --- |
| `OverviewPage` | Current `AppPage` route: `overview` | `ProductPageRouter` explicitly renders `OverviewPage` for `overview`. |
| `life-analysis` | Legacy `AppTab` value | `mapLegacyPageToAppPage('life-analysis')` resolves to `overview`. It is not a current `AppPage` route. |
| `LifeAnalysisPage` | Router fallback component | `ProductPageRouter` renders it only from its `default` branch for an unhandled runtime page value. It remains a defensive fallback, not an independently navigable screen. |

## AI route compatibility

`ai` and `ai-explanation` are both valid `AppPage` identifiers. `ProductPageRouter`
intentionally renders `AiExplanationPage` for each identifier. Preserve both
identifiers until a separately reviewed routing migration changes that contract.

## Design-token status

Colors, typography, and breakpoints proposed by UI planning work remain
provisional. This inventory does not promote those values into an implemented
design-system contract.
