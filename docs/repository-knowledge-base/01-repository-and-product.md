# Repository and product overview

## Executive summary

**VERIFIED:** CoreAstroG3 is a TypeScript/React Vite application for browser and Android WebView delivery. It collects birth details, calculates a sidereal Vedic horoscope using Swiss Ephemeris assets, and renders chart, timing, natal-report, career, wealth, reasoning, and research views. `src/main.tsx` mounts `src/App.tsx`, which renders `src/app/AppShell.tsx`.

The central user task is: enter/select birth details, calculate a chart once, and explore a shared `ProductAnalysis` result. `ProductAnalysisService.analyzeRun` is the orchestration boundary. It awaits the ephemeris adapter, calls `calculateHoroscope`, runs the life-analysis pipeline, and maps the result for product screens.

## Verified technology inventory

| Area | Directory / file | Purpose | Key dependencies |
| --- | --- | --- | --- |
| Web client | `src/` | React UI, routing, product/domain logic | React 18, TypeScript, Vite, Tailwind v4 |
| Astronomy | `src/engine/`, `src/data/` | Ephemeris adapter, chart math, dasha, interpretation engines | `@kuntay/swisseph`, `@kuntay/swisseph-data` |
| Product/domain | `src/product/`, `src/domain/`, `src/core/` | Pipeline orchestration, analysis aggregates, evidence and temporal context | internal modules |
| AI | `src/ai/` | Local rules provider, routing, remote-provider abstractions, evidence validation | browser `fetch` only at remote transport boundary |
| Persistence | `src/features/chart-profiles/` | Browser-local saved chart profiles | `localStorage` |
| Forecast service | `workers/horoscopes/` | Cloudflare Worker `GET /api/horoscopes` | KV binding and Stars API provider configuration |
| Android shell | `android/`, `capacitor.config.ts` | Capacitor Android wrapper | Capacitor 7 |
| Tests | `src/**/*.test.*`, `e2e/`, `playwright.config.ts` | Vitest unit/integration and Playwright E2E coverage | Vitest, Testing Library, Playwright |
| Documentation | `docs/`, `documents/`, root Markdown | Existing product, architecture, career, reliability material | Markdown |

### Readable tree

```text
src/
  app/                 shell, hash routing, navigation, controller state
  components/          reusable UI and product presentation
  pages/               route-level product pages
  engine/              astronomy and Vedic calculation engines
  domain/              career, wealth, interpretation, synthesis models/rules
  product/             canonical analysis orchestration and view-model mapping
  ai/                  provider, routing, grounding, server-only composition
  features/            chart-profile persistence
  services/            geocoding and horoscope client
  core/                validation and analysis context
workers/horoscopes/    optional forecast API Worker
e2e/                   browser tests
android/               Capacitor Android project
```

## Product capabilities and status

| Capability | Evidence | Status |
| --- | --- | --- |
| Birth-detail entry, place search, and manual coordinates | `BirthFormModal`, `services/geocoding.ts` | Implemented; network search has a manual-entry fallback |
| Horoscope and charts | `ProductAnalysisService`, `engine/astroEngine.ts`, `ProductPageRouter` | Implemented; requires successful ephemeris initialization |
| Rasi, Navamsa, divisional, planets, nakshatra, relationships, transit views | routes and router branches | Implemented UI routes; individual calculation completeness varies by engine |
| Career and wealth interpretations | `domain/career`, `domain/wealth`, `pages/CareerPage.tsx`, `pages/WealthPage.tsx` | Implemented deterministic pipelines |
| Vimshottari timing and selected periods | `engine/dasha`, `product/dasha-timing`, controller selection | Implemented with independent optional projection failure state |
| Saved chart profiles | `features/chart-profiles` | Implemented in local browser storage; no cloud account is verified |
| AI explanation | `ai/product/aiExplanationService.ts` | Local rules fallback is implemented; production remote-AI host is not present |
| Rashi forecast | `services/horoscopeService.ts`, Worker | Client and Worker implementation present; deployed endpoint/provider configuration UNKNOWN |

## Intended users and limits

**INFERRED:** The information architecture targets people exploring their own birth chart and advanced/research-oriented users. The separate Research group exposes calculator-oriented screens and a development-only validator; the Insights group exposes career, wealth, reasoning, and timing.

**VERIFIED limitations:** no repository code establishes user authentication, a database, cloud chart history, an API for the core analysis, or a running remote AI proxy. Birth data is stored locally when saved as a profile, and browser storage can be unavailable or user-cleared.
