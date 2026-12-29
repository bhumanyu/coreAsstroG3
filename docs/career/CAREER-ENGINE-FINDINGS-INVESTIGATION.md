# Career technical-evidence engine findings — investigation record

Status: investigation complete; no production behavior changed.

## Finding 1 — Rahu dignity trace

The complete D1-to-C6 path is present:

1. `calculateHoroscope` builds `planetFacts.RAHU` with its sign, sidereal longitude,
   house and dignity.
2. `buildCareerPlanetaryConditionContext` reads `horoscope.planetFacts[RAHU]`.
3. `mapCareerDignity` supports `EXALTED`, `DEBILITATED`, own/friendly/neutral/enemy
   statuses, including the engine's node status.
4. `calculateDignity` is configured with Rahu exalted in Taurus and debilitated
   in Scorpio in `astroData.ts`; Ketu has the opposite pair. The engine therefore
   has a configured convention (Taurus/Scorpio), rather than a missing node
   convention.
5. C6 condition records are consumed by canonical natal foundation and C11
   evidence mapping.

Root cause: no unconfigured-node blocker exists in the current code. If a PDF
record claims Rahu exaltation for a chart whose Rahu sign is not Taurus, the
claim is convention/input mismatch, not a missing Rahu path. The Vaishali
fixture replayed as Rahu in Aquarius / neutral sign, so it does not establish
Rahu exaltation. No hardcoded alternative convention or global node change is
made.

## Finding 2 — Jupiter combustion modifier

The FIX-02 posture is correct for the current repository: combustion is detected
and reconciled, while modifier `applied` and C11 incorporation remain
`NOT_ASSESSED` until a validated modifier rule exists.

Methodology proposal (awaiting owner approval):

- Evaluate ten factors independently: 10th-lord role, 11th-house placement,
  dignity, combustion category/severity, and malefic-pressure evidence.
- Do not collapse these factors into a global Jupiter downgrade.
- Combustion may modify a career-relevant planet's contribution only through a
  configured, cited rule that declares:
  - applicable planet/role/house context;
  - whether combustion or deep combustion applies;
  - whether the effect is support, challenge or neutral;
  - whether a configured mitigating dignity/friendship factor changes it;
  - source provenance and C11 incorporation behavior.
- Missing or unconfigured rule coverage remains `NOT_ASSESSED`; it must not be
  inferred as absence of combustion or as a negative effect.

No rule is implemented pending owner approval.

## Finding 3 — D10 expression qualification

The overall C10 verdict and expression-level path are separate contracts.

The C10 builder supplies D10 house-lord/tenant/planet facts and expression
links. The expression assessor then applies `evaluateDimensionQualification`
to the exact linked expression source planets. It filters facts to the mode's
configured planet set.

The Vaishali replay showed valid C8 expression links for the crisis-management
and isolated-environment expressions, but no linked D10 indicators:

- expression source planet: Mars;
- expression mode: `SERVICE_EMPLOYMENT`;
- configured mode planets: Saturn and Mercury;
- resolved indicator count: 0;
- reason: `NO_LINKED_INDICATOR`.

Root cause: the expression-level D10 input is missing a configured
source-planet/indicator match. The chart's D10 fact path is available, but the
mode rule is restricted to Saturn/Mercury while the linked expression source is
Mars. This is not evidence that D10 should invent a promise or that the overall
D10 verdict is wrong. Whether the rule should admit Mars, use a different
expression mapping, or require another canonical source is methodology and
requires owner approval.

## Finding 4 — Dasha date discrepancy

The canonical Vaishali replay (Lahiri, `1988-05-08T09:30:00+05:30`,
`Asia/Kolkata`, Moon sidereal longitude `282.38713965414956°`) produces:

- Moon balance: `0.8209645259387827`;
- Rahu MD: `2003-07-24T11:45:01.237Z` to `2021-07-23T23:45:01.237Z`;
- Jupiter MD: `2021-07-23T23:45:01.237Z` to `2037-07-23T23:45:01.237Z`.

The repository's Vimshottari engine uses 365.25-day years and exact Moon
balance from the sidereal longitude. The earlier `2021-11-07` value has no
committed Vaishali birth-input replay or period-source record in the repository;
the PDF/committed golden values reproduce `2021-07-23`.

Root cause: the date discrepancy is not a hierarchy defect. It is an unresolved
input/convention provenance gap: the repository can reproduce the
`2021-07-23` canonical output, but cannot yet quantitatively reconcile
`2021-11-07` without the exact earlier chart input, ayanamsa, timezone,
Moon longitude and calculation path that produced it. No Dasha date or
hierarchy code was changed.

## Deferred regression fixtures

- Rahu: add a fixture only after the owning convention is explicitly selected
  and provenance is asserted.
- Combust Jupiter: add independent-factor fixture only after the methodology
  proposal is approved.
- D10 expression: add a trace fixture once the source-planet/mode rule input
  is approved or a missing canonical input is supplied.

All fixtures must assert provenance and linkage, not values alone.
