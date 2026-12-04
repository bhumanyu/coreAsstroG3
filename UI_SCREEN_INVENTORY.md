# CoreAstro UI Screen Inventory

**Audit baseline:** `main` at `dc9a3d663357ddca4bfdcc7886ba42158d62ebc8`  
**Redesign branch:** `feat/ui-redesign-v2`  
**Status:** Initial source-based inventory; validate against a running build before implementation.

## 1. Application foundation

| Area | Current source | Current responsibility | Redesign scope |
|---|---|---|---|
| App entry | `src/App.tsx`, `src/app/App.tsx` | Mounts AppShell | Preserve entry contract |
| Application shell | `src/app/AppShell.tsx` | App state/controller, ephemeris readiness, Header, page router, footer, birth modal, theme provider | Replace shell presentation; preserve state/controller behavior |
| Page router | `src/app/ProductPageRouter.tsx` | Switches active AppPage to feature views | Keep routing responsibilities stable; do not grow this file |
| Navigation model | `src/app/navigation/navigation.ts`, `navigationTypes.ts` | Product/research navigation and legacy page mapping | Reorganize visual navigation without breaking IDs/mappings |
| Header | `src/components/Header.tsx` | Brand, birth context, product navigation, language and theme controls | Redesign as responsive global header |
| Footer | `src/app/AppFooter.tsx` | Application footer | Restyle or simplify without removing useful metadata |
| Birth profile dialog | `src/components/BirthFormModal.tsx` | Birth details/profile input | Redesign form; preserve validation and save behavior |
| Theme | `src/context/ThemeContext.tsx`, `src/components/ui/ThemeToggle.tsx` | Light/dark state and persistence | Consolidate token-based theme styling |
| Localization | `src/i18n/`, `src/components/language/LanguageSwitcher.tsx` | English/Hindi localization | Preserve keys and language behavior |

## 2. Current route inventory

The current `AppPage` union in `src/app/navigation/navigationTypes.ts` contains the following route IDs. These IDs are compatibility anchors for the redesign.

### Product and interpretation routes

| Route ID | Current screen / source | Notes |
|---|---|---|
| `home` | `src/components/home/HomePage.tsx` | Daily Snapshot, Panchang, Rashi forecast, festivals/holidays, chart feature entry points |
| `overview` | `src/pages/OverviewPage.tsx` | Product analysis overview |
| `career` | `src/pages/CareerPage.tsx` and `src/components/career/` | Guided career analysis, D1/D10, Dasha/transit, qualifications, evidence and journey |
| `wealth` | `src/pages/WealthPage.tsx` and `src/components/wealth/` | Wealth analysis, dimensions, financial facts, D2 section, timing, risk and evidence |
| `dasha` | `src/pages/DashaPage.tsx`, `src/components/dasha/`, `src/components/dashaTiming/` | Dasha hierarchy, period selection, timing and selected-period report |
| `reasoning` | `src/pages/ReasoningPage.tsx`, `src/components/reasoning/` | Reasoning trace, qualifications, provenance and technical evidence |
| `detailed` | `src/components/fullNatalReport/FullNatalReportView.tsx` | Full natal report with chart, planets, houses, yogas, themes, periods and evidence |
| `ai` | `src/pages/AiExplanationPage.tsx` | AI explanation experience |
| `ai-explanation` | `src/pages/AiExplanationPage.tsx` | Alias route handled with `ai` |

### Research routes

| Route ID | Current screen / source | Notes |
|---|---|---|
| `horoscope` | `ProductPageRouter.tsx`, `src/components/KundaliChart.tsx`, `PlanetFactsTable.tsx` | Rasi and Navamsa charts, chart summary and planetary facts |
| `planets` | `src/components/PlanetFactsTable.tsx` | Planet facts and dignity |
| `transit` | `src/components/GocharaTransitView.tsx` | Lazy-loaded transit analysis |
| `divisional` | `src/components/DivisionalChartsView.tsx` | Lazy-loaded divisional chart explorer |
| `nakshatras` | `src/components/NakshatraExplorer.tsx` | Lazy-loaded Nakshatra explorer |
| `relationships` | `src/components/RelationshipMatrix.tsx` | Natural planetary relationship matrix |
| `validator` | `src/components/EngineValidator.tsx` | Golden vector / engine validation tool |

The current navigation arrays are `PRODUCT_NAVIGATION` and `RESEARCH_NAVIGATION` in `src/app/navigation/navigation.ts`. Research links are currently rendered through `ResearchToolsPanel` within selected research views. The redesign may change their placement, but must preserve access to every route.

## 3. Shared feature components

- Birth/chart: `BirthFormModal`, `DateTimeSelector`, `PlaceAutocomplete`, `KundaliChart`, `DivisionalChartsView`, `PlanetFactsTable`, `RelationshipMatrix`, `NakshatraExplorer`.
- Home: `HomePage`, `FestivalsCard`, `RashiForecastCard`, `featureTiles`.
- Product analysis: `OverviewPage`, `CareerPage`, `WealthPage`, `DashaPage`, `LifeAnalysisPage`.
- Reports: `FullNatalReportView` and `src/components/fullNatalReport/**`.
- AI/reasoning: `AiExplanationPage`, `ReasoningPage`, `src/components/ai/**`, `src/components/reasoning/**`.
- Shared UI primitives: `src/components/ui/Button.tsx`, `Card.tsx`, `Modal.tsx`, `PageLayout.tsx`, `ThemeToggle.tsx`.

## 4. Styling and dependencies observed

- React 18, TypeScript, Vite.
- Tailwind CSS v4 via `@tailwindcss/vite`.
- Global styles and theme extensions in `src/index.css`.
- Existing theme provider supports `light` and `dark`, persists under `coreastro_theme`, and sets root theme classes/data attribute.
- Existing fonts declared in CSS: Plus Jakarta Sans, Cinzel, Space Mono.
- Icons: `lucide-react`.
- Motion dependency: `motion`.
- Existing CSS includes extensive light-mode overrides for components with hardcoded dark Tailwind classes. The redesign should replace this patchwork incrementally with semantic tokens rather than break the current theme during migration.
- No dedicated charting library is listed in `package.json`; chart visuals currently include application-owned components such as `KundaliChart`. Verify any additional chart implementation before choosing new dependencies.

## 5. State, integration and non-UI boundaries

- `AppShell` owns app-level React state and creates the `AppController`.
- `ProductPageRouter` passes canonical product analysis, horoscope, Dasha timing and navigation callbacks into feature pages.
- `AppState` and domain/product view models define the current data contracts.
- Career and Wealth pages explicitly describe themselves as presentation over canonical `ProductAnalysis`; they must not add astrology or financial calculations in UI components.
- The application warms `ensureSwissEphemerisAdapter()` and invokes analysis through the controller.
- Birth context is derived by `buildBirthContext`.
- Preserve API/DTO mapping, controller behavior, selection state, error states, loading states, retry flows, and chart profile import/export/share flows.

## 6. Existing quality gates

Observed scripts in `package.json`:
- `npm run lint` — TypeScript check.
- `npm test` — Vitest standard suite.
- `npm run build` — Vite production build.
- `npm run verify` — lint, tests and bundle verification.
- `npm run test:e2e` — build plus Playwright and E2E result verification.
- Playwright specs under `e2e/`: application smoke, failure recovery and critical user journeys.

## 7. Audit limitations / follow-up

This inventory is based on source inspection of `main`, not a live browser crawl. Before implementation:
1. Run the app and enumerate all reachable states, including empty/loading/error states.
2. Inspect the complete Header interactions and mobile menu behavior.
3. Capture screenshots for every route at desktop and mobile widths.
4. Inspect all feature modules not individually expanded in this initial audit.
5. Confirm which routes are intentionally hidden or legacy-compatible.
6. Record the current visual baseline and test outcomes before changing shared styling.
