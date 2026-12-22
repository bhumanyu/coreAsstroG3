# Astrology, product, and AI logic

## Calculation and interpretation layers

```mermaid
flowchart LR
  B[BirthDetails] --> V[Validation + analysis context]
  V --> E[Swiss Ephemeris positions]
  E --> H[calculateHoroscope]
  H --> C[Charts, houses, dignity, nakshatra, yoga, dasha]
  C --> L[runLifeAnalysisProduct]
  L --> CE[Career evidence/conclusion]
  L --> WE[Wealth evidence/conclusion]
  L --> LS[Life synthesis + temporal state]
  CE --> M[ProductAnalysis mapper]
  WE --> M
  LS --> M
  LS --> A[Evidence-bound AI context]
  A --> R[AI router]
  R --> Local[Local Vedic rules]
  R -. server configured only .-> OpenAI[Remote OpenAI provider]
```

## Verified engine responsibilities

`engine/astroEngine.ts` imports and composes chart math, planetary analysis, house/lordship analysis, yoga analysis, natural relationships, strength, interpretation, Vimshottari Dasha, life themes, divisional interpretation, and full natal analysis. `calculateHoroscope` is the high-level calculation entry point used by `ProductAnalysisService`.

| Layer | Source area | Output/consumer |
| --- | --- | --- |
| Raw astronomy | `engine/ephemeris`, `engine/solarTime`, `engine/chartMath` | Positions and sidereal/chart primitives |
| Horoscope facts | `engine/astroEngine.ts` | `Horoscope`, charts and planet facts |
| Time | `engine/dasha/vimshottari`, `product/dasha-timing` | Mahadasha/Antardasha and optional timing view model |
| Deterministic domain reasoning | `domain/career`, `domain/wealth`, `domain/interpretation`, `domain/synthesis` | Evidence, confidence, conclusions, provenance |
| Product projection | `product/life-analysis`, `product/analysis` | Shared `ProductAnalysis` for pages |
| Presentation | `pages/`, `components/career`, `components/fullNatalReport` | User-visible report sections |

The README specifies a 365.25-day Vimshottari year convention and continuous MD→AD→PD tiling; changing that convention changes boundaries and must be treated as a domain-affecting change.

## AI integration

`runAiExplanation` builds a context from deterministic product results, creates a structured request with prompt version `A06-GROUNDING-1`, routes it, then validates/normalizes the response into a view model.

- **VERIFIED:** default routing is local-only (`createDefaultAiRouter`) unless a caller injects a router and explicitly selects `REMOTE_PRIMARY`.
- **VERIFIED:** AI output cannot replace deterministic conclusions in `ProductAnalysisService`; failure becomes an AI error result and does not reject the deterministic analysis.
- **VERIFIED:** the service resolves response evidence IDs against the context index, preserves engine support/challenge classification, warns for unresolved IDs, and treats malformed structured output as an error rather than accepting narrative text.
- **VERIFIED:** `serverAiComposition.ts` gates OpenAI construction behind a trusted server configuration (`COREASTRO_REMOTE_AI_ENABLED`, `OPENAI_API_KEY`) and keeps that module out of the browser export boundary.
- **UNKNOWN:** a deployed server/proxy that uses this composition, the configured model, and whether remote AI is enabled in any environment.

## Failure behavior

| Boundary | Behavior |
| --- | --- |
| Swiss adapter unavailable | Analysis service catches the failure and maps an error product analysis. |
| Pipeline returns `ERROR` | Service builds failed product analysis from its error message. |
| Stale controller completion | Ignored using request IDs. |
| Optional Dasha projection | Retains base analysis; records a separate error and permits retry. |
| Place search failure | Detailed outcome distinguishes timeout, network, HTTP, abort, and invalid response. |
| AI failure/timeout/malformed output | Error view model with evidence traceability where available; deterministic results preserved. |

## Domain caution

Implementation and tests demonstrate deterministic software behavior, not astrological correctness. Existing fixtures and golden baselines establish regression expectations; the repository does not establish independent domain validation for every astrological rule.
