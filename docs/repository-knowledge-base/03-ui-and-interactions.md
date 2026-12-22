# UI and interaction map

## Route matrix

`src/app/routing/routes.ts` is the source of truth for canonical hash routes. A guard returns `NoChartEmptyState` for chart-required routes with no birth details, and `RouteStatusPage` for development-only routes in production.

| Route | Page / main component | Requires chart | Result |
| --- | --- | ---: | --- |
| `/` | `HomePage` | No | Start or continue analysis; opens birth form |
| `/analysis` | `OverviewPage` | Yes | Unified life-analysis overview |
| `/charts/kundli` | `KundaliChart`, `PlanetFactsTable` | Yes | Rasi/Navamsa and summary facts |
| `/charts/planets` | `PlanetFactsTable` | Yes | Planet facts and dignity |
| `/charts/divisional/:varga?` | lazy `DivisionalChartsView` | Yes | Divisional chart selection |
| `/charts/nakshatras` | lazy `NakshatraExplorer` | No | Reference/explorer screen |
| `/charts/dasha` | `DashaPage` | Yes | Dasha/timing and period selection |
| `/charts/transits` | lazy `GocharaTransitView` | Yes | Transit view |
| `/insights/career` | `CareerPage` | Yes | Career evidence and conclusions |
| `/insights/wealth` | `WealthPage` | Yes | Wealth evidence and conclusions |
| `/insights/reasoning` | `ReasoningPage` | Yes | Trace/evidence presentation |
| `/research/relationships` | lazy `RelationshipMatrix` | No | Planet relationship reference |
| `/research/lab` | lazy `EngineValidator` | No, dev only | Calculator validation lab |
| `/reports/natal` | `FullNatalReportView` | Yes | Classical natal report |
| `/workspace` | `ChartWorkspacePage` | No | Saved profile workspace |

`/ai` and `/ai-explanation` exist as guarded routes that redirect to `/analysis`; they do not render dedicated router branches.

## Primary interaction traces

| User action | Handler / component | State or service transition | Outcome | Status |
| --- | --- | --- | --- | --- |
| Create/edit birth details | `BirthFormModal` | calls `AppController.analyze` after form validation | Modal closes through shell flow and analysis becomes loading/ready/error | Code-traced |
| Search a place | `PlaceAutocomplete` → `searchPlacesDetailed` | browser request with timeout/abort | Results, no-results, or typed failure state; manual coordinates remain possible | Code-traced |
| Navigate a sidebar/menu item | shell/router navigation callback | URL/hash and active page change | Router selects a guarded page | Code-traced |
| Choose Dasha period | `DashaPage` → `onSelectPeriod` | `AppController.selectPeriod` → `ProductAnalysisService.selectPeriodForRun` | Replaces product aggregate with selected-period synthesis while preserving source analysis ID | Code-traced |
| Retry Dasha timing projection | `DashaPage` → `onRetryDashaTiming` | recomputes optional view model from retained run snapshot | Independent READY/ERROR state; does not re-run base horoscope | Code-traced |
| Save/manage chart profiles | workspace/birth-profile components | `ChartProfileService` reads/writes versioned local storage | Browser-local profile changes | Code-traced |

## Navigation and component hierarchy

```mermaid
flowchart TD
  Main[main.tsx] --> App[App]
  App --> Shell[AppShell]
  Shell --> Router[useAppRouter]
  Shell --> Controller[AppController]
  Shell --> Birth[BirthFormModal]
  Shell --> Page[ProductPageRouter]
  Page --> Product[Overview / Career / Wealth / Dasha / Reasoning]
  Page --> Charts[Chart, planet, divisional, transit views]
  Page --> Research[Research tools]
  Page --> Reports[FullNatalReportView]
  Page --> Workspace[ChartWorkspacePage]
```

## UX behavior and gaps

- **VERIFIED:** research chunks are lazily loaded and show `ResearchChunkFallback` while loading.
- **VERIFIED:** product pages receive loading/error/ready state via `ProductAnalysisState`; optional Dasha projection failure is displayed separately from base analysis failure.
- **VERIFIED:** route metadata, navigation constants, and router switch branches overlap. The router file itself warns against adding more branches, which is a maintainability signal rather than a runtime defect.
- **UNKNOWN:** accessibility audit results, visual regression coverage, and real-device mobile behavior are not established by code inspection alone.
