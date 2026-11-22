# CoreAstroEngine

PR-001A Repository Foundation

## Architecture
- React 18
- TypeScript
- Vite (development, build, and preview)
- Vitest (test runner)
- Tailwind CSS v4

## Getting Started
- `npm run dev`: Start the development server
- `npm test`: Run the test suite with Vitest
- `npm run build`: Compile and build production assets

## Development Guide
See [PLAYBOOK.md](./PLAYBOOK.md) for the comprehensive guide on planning and safely making changes, including layer responsibilities, non-negotiable invariants, and testing guardrails.

## Place search
Place autocomplete uses the Open-Meteo geocoding service from the browser. A failed search is not proof that a place does not exist; users can enter latitude, longitude, and time zone manually. Searches do not automatically retry.

## Horoscope forecast API
The Home Rashi forecast uses `GET /api/horoscopes`. For web deployments, configure `VITE_HOROSCOPE_API_BASE_URL` as the API origin (without the `/api/horoscopes` path). For example:

```env
VITE_HOROSCOPE_API_BASE_URL=https://coreastro-horoscopes.<account>.workers.dev
```

This value is public configuration, not a secret. It must be set at build time for Capacitor/Android builds: a relative API URL resolves against `capacitor://localhost` or `https://localhost` instead of your deployed Worker. See [the horoscope Worker README](./workers/horoscopes/README.md) for deployment and CORS configuration.

## Vimshottari Dasha Engine (PR-041)
- **Year Length Convention**: 1 Vimshottari year = 365.25 days; this materially affects MD/AD/PD boundaries and must match the chosen reference software/source (`VIMSHOTTARI_YEAR_DAYS`).
- **Date Arithmetic**: Fractional years added via deterministic date arithmetic (`addFractionalYears`).
- **Tiling Guarantees**: Continuous MD → AD → PD tiling with zero cumulative drift or gap.
- **Integration**: `getActiveDasha` state maps directly to PR-039 `DashaState` for transit correlation.

## Swiss Ephemeris initialization
The public astronomy engine APIs are synchronous. Before their first use,
callers must await `ensureSwissEphemerisAdapter()` from
`src/engine/ephemeris/swissEphemerisAdapter.ts`. This applies to
`calculateHoroscope`, `generatePlanetaryPositions`, `calculateAscendant`,
`calculateSiderealLuminaries`, solar-time/ayanamsa functions, Panchang,
transit-position, and dependent strength calculations.

Calling one of these APIs before initialization resolves throws the
documented readiness error. Initialization failures reject all awaiters and
are retained; later synchronous calls throw the initialization error rather
than using partial data. The application analysis service awaits readiness
before invoking the synchronous engine.
