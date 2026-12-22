# Feature-to-code map

All paths are code-traced. `AppShell` supplies controller callbacks to `ProductPageRouter`; router guards enforce chart availability before page rendering.

| Feature | Entry/UI | Controller/service/business logic | Inputs → outputs/state | Result/tests |
| --- | --- | --- | --- | --- |
| Birth details | `HomePage`/`BirthFormModal` | `AppController.analyze` → `ProductAnalysisService.analyzeRun` | `BirthDetails` → LOADING/READY/ERROR `ProductAnalysisState` | Page routing; `BirthFormModal.*.test.tsx`, controller tests |
| Place and timezone | `PlaceAutocomplete`, birth form | `searchPlacesDetailed`, `lookupTimeZoneByCoordinates` | query/coordinates → `PlaceResult`/outcome | Birth form; `PlaceAutocomplete.test.tsx` |
| Chart generation | birth submit | service awaits `ensureSwissEphemerisAdapter`, calls `calculateHoroscope` | `BirthDetails` → `Horoscope` | chart/report consumers; engine validation tests |
| Overview | `/analysis`, `OverviewPage` | consumes mapped `ProductAnalysis` only | product state → overview view model | career/wealth/reasoning navigation; `OverviewPage.test.tsx` |
| Rasi/Navamsa | `/charts/kundli`, router inline branch | `calculateHoroscope` output | `Horoscope.rasiChart`, `charts[NAVAMSA]`, facts | `KundaliChart`, `PlanetFactsTable` |
| Divisional charts | `/charts/divisional/:varga?`, lazy `DivisionalChartsView` | chart data from shared horoscope | chart + route varga → display | router/app tests |
| Planets | `/charts/planets` | shared horoscope facts | `planetFacts` → table | `PlanetFactsTable` |
| Nakshatras/relationships | research routes, lazy components | reference/engine data, no chart route guard | component state/data → explorer/matrix | component tests where present |
| Transit | `/charts/transits`, lazy `GocharaTransitView` | shared horoscope | horoscope → transit presentation | requires chart guard |
| Dasha | `DashaPage`, `SelectedPeriodSection` | `selectPeriodForRun`, `buildDashaTimingViewModel` | canonical MD/AD IDs → selected-period aggregate/projection state | `DashaPage.test.tsx`, Dasha component tests |
| Career | `CareerPage` and career sections | life pipeline/domain career interpreter, product mapper | analysis/evidence → career view model | career page/component tests |
| Wealth | `WealthPage` and wealth sections | wealth interpreter, mapper; local financial-facts manager | analysis/evidence → wealth view model | wealth page/component tests |
| Reasoning | `ReasoningPage` | consumes product evidence/reasoning; no recalculation path found | selected domain → page-local selection | `ReasoningPage.test.tsx` |
| Natal report | `/reports/natal`, `FullNatalReportView` | horoscope’s full natal analysis plus product aggregate | report data → sections | `FullNatalReportView.test.tsx` |
| Saved profiles | workspace and birth form | `ChartProfileService`/storage | profile store ↔ browser `localStorage` | `ChartWorkspacePage.test.tsx`, profile tests |
| AI explanation | analysis/AI panels | `runAiExplanation` → router/provider → map | deterministic evidence context → validated explanation/error | AI service/provider tests |
| Research validator | `/research/lab`, `EngineValidator` | client-side validator UI; dev-only route | test action → displayed result | route guard; `EngineValidator` |
| Forecast | `RashiForecastCard` | `services/horoscopeService` → `GET /api/horoscopes` | rashi/period → forecast/error state | worker + card sources |

## Unavailable or non-established features

- **UNKNOWN:** authentication, cloud profiles, database persistence, and a deployed core-analysis API.
- **VERIFIED unavailable in browser composition:** a remote AI provider is not constructed by normal client imports; only a server-only composition abstraction exists.
