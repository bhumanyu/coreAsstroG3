# Runtime architecture and data flow

## System architecture

```mermaid
flowchart LR
  U[User] --> UI[React AppShell]
  UI --> C[AppController]
  C --> PAS[ProductAnalysisService]
  PAS --> EP[Swiss Ephemeris adapter]
  PAS --> HE[calculateHoroscope]
  PAS --> LP[runLifeAnalysisProduct]
  LP --> D[Domain evidence and synthesis]
  LP --> AI[runAiExplanation]
  AI --> Local[Local Vedic rules]
  AI -. configured server-only path .-> Remote[OpenAI provider abstraction]
  PAS --> PA[ProductAnalysis mapper]
  PA --> UI
  UI --> LS[localStorage: profiles, theme, language, last route]
  UI --> Geo[Open-Meteo geocoding/timezone]
  UI --> Forecast[Optional /api/horoscopes Worker]
```

The dashed remote path is deliberate: `serverAiComposition.ts` says it must only be imported by a trusted server; no such server entry point is found in this revision.

## Startup, routing, and state

- `src/main.tsx` imports i18n and global CSS, then uses `ReactDOM.createRoot` under `React.StrictMode`.
- `AppShell` owns UI composition; `useAppRouter` translates hash-path routes in `src/app/routing/routes.ts` into an `AppPage` and persists the last visited path.
- `createAppController` owns asynchronous request identities and transition state. It protects against stale analysis, selected-period, and Dasha-projection completions by comparing incrementing request IDs.
- `AppState` contains `birthDetails`, page/modal state, canonical `productAnalysis`, transitional `lifeAnalysisState`, horoscope, selected-period state, and optional Dasha timing projection state. It is React in-memory state, not a global external store.

## Analysis execution flow

```mermaid
sequenceDiagram
  participant UI as Birth form / AppShell
  participant AC as AppController.analyze
  participant PS as ProductAnalysisService
  participant SE as Swiss adapter
  participant AE as calculateHoroscope
  participant LP as runLifeAnalysisProduct
  participant PM as ProductAnalysis mapper
  UI->>AC: analyze(BirthDetails)
  AC->>AC: state = LOADING; clear old results
  AC->>PS: analyzeRun(details)
  PS->>SE: await readiness if needed
  PS->>AE: synchronous horoscope calculation
  PS->>LP: deterministic life pipeline
  LP-->>PS: life state + evidence + temporal state (+ AI result)
  PS->>PM: map product aggregate
  PM-->>AC: ProductAnalysisRun snapshot
  AC-->>UI: READY or ERROR state
```

### Authoritative boundaries

| Responsibility | Authoritative implementation | Notes |
| --- | --- | --- |
| Birth validation | `core/validation/birthDetailsValidation.ts` | Engine callers also use validation safeguards. |
| Ephemeris readiness | `engine/ephemeris/swissEphemerisAdapter.ts` | README documents fail-closed synchronous engine APIs. |
| Horoscope calculation | `engine/astroEngine.ts#calculateHoroscope` | Produces chart/facts consumed by product pipeline. |
| Product orchestration | `product/analysis/productAnalysisService.ts#ProductAnalysisService` | Chart-calculated-once invariant documented in code. |
| Aggregate mapping | `product/analysis/productAnalysisMapper.ts` | Converts pipeline output for product/UI consumption. |
| Route rendering | `app/ProductPageRouter.tsx` | Enforces no-chart and dev-only guards. |

## Persistence and external calls

| Data | Mechanism | Source |
| --- | --- | --- |
| Chart profiles | `localStorage` key `coreastro.chartProfiles`; versioned schema and import/export logic | `features/chart-profiles/chartProfileStorage.ts` |
| Theme, language, sidebar state, last route | local browser storage | `context/ThemeContext.tsx`, `i18n/`, `app/layout/AppSidebar.tsx`, `routing/useAppRouter.ts` |
| Place search / timezone | Browser calls to Open-Meteo, abortable with bounded timeout | `services/geocoding.ts` |
| Horoscope forecast | Browser `fetch` to configured `/api/horoscopes`; separate Worker validates and caches | `services/horoscopeService.ts`, `workers/horoscopes/src/index.ts` |
| Core calculation results | In-memory state only | `AppState` / `AppController` |

There is no verified database schema or application authentication flow.
