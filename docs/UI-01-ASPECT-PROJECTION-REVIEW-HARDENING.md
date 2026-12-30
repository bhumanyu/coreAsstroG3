# UI-01 Review Hardening Record

## Scope
This record documents review-hardening changes to the chart-scoped aspect projection on `feat/ui-01-chart-scoped-aspect-projection`.

## Authoritative inputs
Planetary longitude and the selected chart's own ascendant sign determine sign and whole-sign house for aspect projection. Stored `position.house` is redundant consistency metadata only.

## House mismatch behavior
When a finite longitude and valid chart-local ascendant are available, a contradictory stored house produces a `POSITION_HOUSE_MISMATCH` diagnostic containing the planet, `storedHouse`, and `derivedHouse`. The planet is retained and `derivedHouse` is used for outgoing and incoming relationship projection. The overall result is `PARTIAL`.

A missing stored house is not an error; the derived house is used and the result can remain `COMPLETE`.

Invalid longitude excludes that planet. Missing/invalid positions are diagnosed. A missing/invalid ascendant makes house-based projection `UNAVAILABLE`.

## Longitude precedence
Use `eclipticLongitude`, then `longitude`, then `siderealLongitude`. Fallback occurs only when a higher-priority field is undefined. A supplied but non-finite higher-priority field is rejected; lower-priority fields are not used to conceal it.

## D1 producer follow-up (separate)
Source inspection identified that D1 chart construction can retain generated positions whose `house` field is the placeholder `1`, while D1 `planetFacts` separately calculate natal houses. This is a producer-boundary inconsistency, not an aspect-projection rule.

Required future invariant:
```typescript
position.house === calculateWholeSignHouse(
  chart.ascendantSign,
  position.sign
)
```

The producer correction is intentionally excluded from UI-01 review hardening. No changes to `astroEngine.ts`, generated positions, existing analytical consumers, or astrological methodology are authorized here.

## Validation status
Code and regression tests are updated in this review-hardening revision. Targeted tests, full test suite, lint, and production build must be run against the resulting commit; no validation is claimed by this document.
