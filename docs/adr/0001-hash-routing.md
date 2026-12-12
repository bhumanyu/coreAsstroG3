# ADR 0001: Hash-based client-side routing

## Status

Accepted (PR #97).

## Context

CoreAstroG3 is a single-page application that must support:

- Deep-linkable product pages (`#/charts/divisional/D10`, `#/insights/career`).
- Existing share links of the form `#chart=<encoded birth details>` produced by
  the chart-sharing feature.
- Static hosting without server-side rewrite rules.

## Decision

All in-app navigation uses the URL **hash fragment** with paths of the form
`#/<route>` (e.g. `#/analysis`, `#/charts/divisional/D10`). The router
(`src/app/routing/useAppRouter.ts`) treats only hashes starting with `#/` as
routes.

The chart-sharing fragment `#chart=...` does **not** start with `#/`, so it is
never interpreted as a route; it resolves to the home page and is left
untouched for the share-import flow to consume.

## Consequences

- No server configuration is required; any static host works.
- Share fragments and route fragments coexist in the same `location.hash`
  space without collision because they use disjoint prefixes (`#chart=` vs
  `#/`).
- Browser refresh and direct loads preserve the selected route, including
  parameterized routes such as `#/charts/divisional/D10`.
- The last visited canonical path is persisted (`coreastro.lastVisitedPath`)
  and restored on relaunch when no explicit route or share fragment is
  present.
- Unknown `#/...` paths render an explicit Not Found state rather than
  silently falling back to home.
