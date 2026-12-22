# Operations, quality, risks, and safe changes

## Running the project

`package.json` requires Node `^22.20.0` and npm `10.9.2`.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite development server on port 3000 |
| `npm run lint` | TypeScript `--noEmit` type check |
| `npm test` | Standard Vitest configuration (excludes release-only tests) |
| `npm run build` | Production Vite build targeting ES2022 |
| `npm run test:e2e` | Build, Playwright test, and acceptance-result verification |
| `npm run verify:release` | Release-gate script |
| `npm run cap:sync` | Build and sync Capacitor Android project |

Vite excludes `@kuntay/swisseph` from pre-bundling because rewriting its `import.meta.url` breaks WASM asset loading. ES2022 is intentional because ephemeris initialization uses top-level await.

## Test architecture

- Standard Vitest tests use jsdom, one fork, a 120-second timeout, and `src/test/setupTests.ts`.
- `vitest.standard.config.ts` excludes engine validation and a release acceptance report; those are invoked by dedicated scripts.
- Tests co-locate broadly with code: components/pages, engine validation, AI providers/routing, domains, product services, and app controller/routing.
- Playwright assets/configuration and acceptance scripts are present. **UNKNOWN:** CI workflow execution history and actual deployed acceptance results for this revision.

## Verification record for this documentation branch

| Check | Result | Notes |
| --- | --- | --- |
| `npm ci` | Completed | Installed lockfile dependencies. The environment was Node 21.7.1/npm 10.5.0; the repository requires Node `^22.20.0`/npm 10.9.2, so npm emitted engine warnings. |
| `npm run lint` | Passed | TypeScript `tsc --noEmit` exited 0. |
| `npm test` | Inconclusive | Vitest began, but Windows fork-worker cleanup reported `kill EPERM` and termination timeouts. The command was interrupted after it remained stalled; it must not be reported as passing. |
| Browser smoke test | Blocked | The local Vite server started on port 3001 because 3000 was occupied, but the available browser surface timed out when opening `http://localhost:3001/`. No UI behavior is claimed as runtime-verified. |

## Security and privacy observations

- Birth details and saved profiles can contain personal data and are stored client-side when the profile feature is used.
- Remote AI credentials are deliberately documented as server-only and must not come from `VITE_*` variables or client input.
- The forecast Worker applies origin checks, GET/OPTIONS-only handling, timeout behavior, input parsing, and best-effort KV caching; deployment bindings and allowed-origin values are environment configuration, not verified here.
- There is no verified login/account identity system. Local browser data should not be represented as cloud-backed history.

## Architectural risks and maintenance guide

| Risk / limitation | Evidence | Safe-change guidance |
| --- | --- | --- |
| Large router composition | `ProductPageRouter.tsx` contains an explicit anti-monolith warning | Add route/page wiring in extracted modules and preserve guard behavior. |
| Boundary-sensitive astronomy | Swiss adapter initialization and Vimshottari conventions | Run relevant engine/validation and golden tests; do not call synchronous engine APIs before readiness. |
| Mixed canonical and transitional state | `AppState` retains `lifeAnalysisState` for compatibility alongside `productAnalysis` | Preserve canonical `ProductAnalysis` as the product-screen source and test both during migrations. |
| Browser-local persistence | profiles, theme, language, route use local storage | Handle unavailable/corrupt storage and preserve schema migration/import behavior. |
| Remote AI is an abstraction, not a deployed host | server-only composition exists without server entry point | Do not expose credentials in the client; introduce a trusted proxy/deployment only as a separate, reviewed change. |
| Optional external APIs | Open-Meteo and forecast Worker calls | Retain timeout/error/manual-entry paths; do not treat failure as negative domain data. |

## Recommended next steps

These are recommendations, not claims about current behavior:

1. Add a CI-visible documentation verification job that checks Markdown links and Mermaid syntax.
2. Keep a small, versioned runtime smoke-test record for the birth-to-analysis and selected-period journeys.
3. If remote AI is deployed, document the proxy contract, retention policy, provider configuration, and operational observability separately from the client code.
