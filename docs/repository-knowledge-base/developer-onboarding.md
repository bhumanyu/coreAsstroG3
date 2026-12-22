# Developer onboarding

## Prerequisites and setup

`package.json` specifies Node `^22.20.0` and npm `10.9.2`.

```powershell
git clone https://github.com/bhumanyu/coreAsstroG3.git
Set-Location coreAsstroG3
npm ci
npm run dev
```

The Vite server is configured for port 3000 and may choose another port if occupied. The Android wrapper uses `npm run cap:sync` after a build.

## First orientation

1. Read `src/main.tsx`, `src/app/AppShell.tsx`, routes, and `AppController.ts`.
2. Follow `ProductAnalysisService.analyzeRun` into the Swiss adapter, horoscope engine, life-analysis service, and product mapper.
3. Pick a page test adjacent to the feature before changing the view.

## Commands

| Command | Use |
| --- | --- |
| `npm run lint` | Type-check without writes |
| `npm test` | Standard Vitest suite |
| `npm run build` | Production build |
| `npm run test:e2e` | Build + Playwright + acceptance verification |
| `npm run test:calculation-validation` | Astronomy calculation validation |
| `npm run verify:release` | Release gate |

## Common pitfalls

- Do not call synchronous public astronomy APIs before Swiss Ephemeris readiness.
- Do not place AI credentials in browser configuration; remote provider composition is server-only.
- Do not recompute career/wealth/life analysis in presentation code; the life product service computes them once.
- Treat browser local storage as optional and user-cleared. There is no verified cloud profile service.
- The current documentation verification environment used Node 21, not the required Node 22; see the first-pass operations record for actual results.
