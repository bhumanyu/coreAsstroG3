# Calculation dependency map

## Horoscope assembly

`calculateHoroscope` composes ephemeris positions with chart math and imports calculation modules for houses/lordship, yogas, graha drishti, planet analysis, functional nature, strength, interpretations, life themes, divisional interpretation, and full natal analysis. It also invokes `calculateVimshottari`.

```mermaid
flowchart LR
  SW[Swiss adapter] --> Pos[Planetary positions]
  Pos --> Math[Sign/house/nakshatra math]
  Math --> Facts[Planet facts/dignity/condition]
  Facts --> Charts[Rasi + divisional charts]
  Facts --> Rules[House/lordship/yoga/strength]
  Pos --> VD[calculateVimshottari]
  Charts --> H[Horoscope]
  Rules --> H
  VD --> H
```

**VERIFIED invariants:** public synchronous astronomy functions require `ensureSwissEphemerisAdapter()` first; `ProductAnalysisService` performs that await. `calculateVimshottari` input validation is covered by tests for invalid dates, non-finite longitude, and invalid range order.

## Domain execution boundaries

Career and wealth consume the same `Horoscope` and `DomainReasoningOptions` (analysis context + temporal state), but are invoked independently by `runLifeAnalysisProduct`. The service then builds the synthesis exactly once and passes those already-computed values to AI context construction.

**UNKNOWN:** Every lower-level engine export’s runtime reachability. A source export alone is not treated as active in this map.
