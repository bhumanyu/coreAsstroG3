# Functional navigation

Read the relevant reference, then the named documents under docs/repository-knowledge-base/ (KB). All paths are repository-root relative. These are documented functional boundaries, not a complete rule inventory.

| Feature / user value | Input → output and authoritative entry | UI / dependency | Reference / KB |
|---|---|---|---|
| Birth input and chart generation | BirthDetails → ProductAnalysisService.analyzeRun → calculateHoroscope → Horoscope | BirthFormModal; validation, geocoding, Swiss adapter | horoscope.md; feature-to-code-map.md |
| Rasi, Navamsa, divisional charts, planets, transit | Horoscope → chart/fact views | KundaliChart, DivisionalChartsView, PlanetFactsTable, GocharaTransitView | horoscope.md |
| Career | Horoscope + temporal state → interpretCareerV2 → C11 conclusion/evidence | CareerPage, D10, reasoning | career.md |
| Wealth | Horoscope + temporal state → interpretWealthV2 → evidence/conclusion | WealthPage, reasoning | wealth.md |
| Dasha and selected period | birth instant/Moon longitude → calculateVimshottari; MD/AD IDs → selectPeriodForRun | DashaPage; snapshot and timing projection | dasha.md |
| Evidence and life synthesis | DomainInterpretation → buildLifeAnalysis → mapProductAnalysis | OverviewPage, ReasoningPage; canonical aggregate | career.md, wealth.md; data-contract-map.md |
| AI explanation | precomputed facts/evidence → runAiExplanation → validated result | AI panel; router/provider | ai-explanations.md |
| Navigation, dashboard, research | route and chart availability → controller/router | HomePage, AppShell, EngineValidator, research views | ui-functionality.md |
| Saved profiles, comparison, natal report | BirthDetails/profile store or Horoscope → profile/report view | workspace, birth modal, FullNatalReportView | profiles-and-reports.md |
| Rashi forecast | rashi/period → GET /api/horoscopes | RashiForecastCard; separate Worker | ui-functionality.md |

For tests and limitations see each reference. Read KB/feature-to-code-map.md, KB/business-logic-catalog.md and KB/calculation-dependency-map.md for additional handoffs; KB is shorthand, not a literal directory.
