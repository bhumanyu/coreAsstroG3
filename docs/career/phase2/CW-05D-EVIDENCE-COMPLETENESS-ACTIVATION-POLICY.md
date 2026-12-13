# CW-05D — Career Evidence Completeness & Dasha Activation Policy

Status: FROZEN (implementation landed)
Scope: **Career domain only.** Wealth is explicitly out of scope — no Wealth
output may change as a result of this specification.

This document freezes the CW-05D decisions across C5, C6, C9, and the
TimingActivationEffect vocabulary, and records the boundaries that must not
be crossed by later work.

---

## 1. Scope decision

- All changes are confined to `src/domain/career/**` plus one additive,
  read-only resolver in `src/engine/planetaryInfluence/aspectInfluence.ts`
  (`resolveOutgoingPlanetaryAspects`) that reuses the canonical validated
  aspect feed.
- No Wealth domain file was modified. Wealth isolation is proven by
  `src/domain/career/__tests__/cw05dWealthIsolation.test.ts` and by the
  unchanged Wealth suites (`WealthDomainInterpreterV2.test.ts`,
  `selectedWealthDashaActivation.test.ts`) plus golden outputs.
- No changes to dignity, combustion, aspect mathematics, C11, B02/B05 gates,
  or the legacy `grahaDrishti` feed.

## 2. C6 evidence-completeness semantics (frozen)

`resolveAspectSourcesStatus` in
`src/domain/career/careerPlanetaryConditionIntegration.ts` resolves the
`aspectSources` factor from the producer's completeness status and the count
of validated, consumed aspect records:

| Producer | Validated records | Result |
|---|---|---|
| `UNAVAILABLE` or absent | any | `UNAVAILABLE` |
| `PARTIAL` / `UNKNOWN` | any | `PARTIAL` |
| `COMPLETE` | 0 (resolved-empty) | `AVAILABLE` |
| `COMPLETE` | all consumed, clean trace factor | `AVAILABLE` |
| `COMPLETE` | malformed records / rejected records / producer diagnostics / unconsumed (MIXED, unassessed, functional-only) records | `PARTIAL` |

Producer-completeness contract (frozen):

- Record validation in `resolvePlanetaryAspectsMatching`
  (`src/engine/planetaryInfluence/aspectInfluence.ts`) runs **before** the
  direction/planet filter. A malformed record for an *unrelated* planet
  still degrades the requested planet's `aspectSources` to `PARTIAL`.
  This is deliberate and conservative: a report containing any malformed
  record is not fully trustworthy, and per-planet filtering of diagnostics
  would hide producer-quality problems. Do not change this behavior.
- `producerStatus === 'COMPLETE'` from `natalGrahaDrishti` genuinely means
  all planets' aspect records were computed:
  `analyzeNatalGrahaDrishti` (`src/engine/natalGrahaDrishti.ts`) runs the
  full all-planets × all-targets pairwise pass and throws on missing
  planet facts or invalid houses rather than emitting `PARTIAL`.
  `PARTIAL`/`UNAVAILABLE` statuses arise only from normalized or
  hand-built reports.

Frozen rules:

- **Resolved-empty is not missing evidence.** A `COMPLETE` producer that
  emitted zero validated records for a planet resolved the feed as empty;
  the factor is `AVAILABLE` and the honest condition outcome is `NEUTRAL`,
  never negative.
- `missingFactors` contains only `UNAVAILABLE` factors.
  `partiallyResolvedFactors` contains `aspectSources` whenever its status is
  `PARTIAL` (malformed records, partial/unknown producer, or indeterminate
  classification).
- Missing, partial, or unavailable evidence is **never** negative evidence.
- `mapCareerAffliction` continues to return `UNAVAILABLE`; affliction stays
  optional and is never synthesized.

Regression matrix (Group Q in
`careerPlanetaryConditionIntegration.test.ts`):

1. `COMPLETE` + empty → `FULL`
2. `COMPLETE` + valid → `FULL`
3. `COMPLETE` + malformed → `PARTIAL`
4. `PARTIAL` + empty → `PARTIAL`
5. `UNAVAILABLE`/absent + empty → `UNAVAILABLE` (missing, never negative)
6. `COMPLETE` + only-mixed → `PARTIAL`, no negative inference

## 3. C5 qualified career-house aspect evidence (frozen)

`CareerPlanetaryRelevance` and `CareerPlanetaryRelevanceContext` expose an
optional `careerHouseAspects: readonly CareerHouseAspectDetail[]` field.
Each detail carries:

- `aspectType` — canonical natal aspect type,
- `targetHouse` — the house the planet aspects,
- `targetPlanet`,
- `houseCategory` — `PRIMARY` (10H) / `SUPPORTING` (2, 6, 11) / `CHALLENGING` (8, 12),
- `qualified` — true only for primary career-house (10H) targets,
- `sourceNature` — `NATURAL_BENEFIC` / `NATURAL_MALEFIC` /
  `FUNCTIONAL_BENEFIC` / `FUNCTIONAL_MALEFIC` / `MIXED` / `UNASSESSED`,
- optional `naturalNature` / `functionalNature` provenance.

Frozen rules:

- The detail is produced exclusively from the canonical
  `natalGrahaDrishti` aspect table via the shared validated resolver
  `resolveOutgoingPlanetaryAspects` — **no drishti math is duplicated** and
  the legacy `grahaDrishti` feed is never consulted.
- **Outgoing/incoming separation is preserved:** C5 exposes what the planet
  aspects; C6 continues to consume what aspects the planet receives
  (`resolvePlanetaryAspects`, direction `INCOMING`).
- Aspects onto non-career houses are filtered out. Aspects onto
  supporting/challenging career houses remain visible for provenance but
  carry `qualified: false`.
- Absent detail is missing evidence, not negative evidence.

## 4. C9 conditional activation eligibility (frozen)

`resolveCareerDashaPlanetDirection` in
`src/domain/career/careerDasha/careerDashaActivationRules.ts` extends the
empty-expression `SUPPORT` fallback beyond `PRIMARY` planets:

- `PRIMARY` + strong/moderate condition + empty expressions after a
  successfully `EXECUTED` C8 analysis → `SUPPORT` (unchanged).
- `SUPPORTING` + strong/moderate condition + empty expressions after
  `EXECUTED` C8 analysis + **at least one qualified career-house aspect**
  satisfying the eligibility policy → `SUPPORT` (new, CW-05D).

Qualified-aspect eligibility policy (`hasQualifiedCareerAspectEligibility`):

- **Benefic** aspect on a primary career house (`qualified: true`) with
  adequate condition → eligible. Benefic eligibility requires a *resolved*
  benefic classification: `NATURAL_BENEFIC` or `FUNCTIONAL_BENEFIC`.
  These are treated as equivalent **for eligibility** — eligibility is only
  a permissive gate (the planet still needs adequate condition and an
  `EXECUTED` empty C8 expression analysis), and the upstream classifier
  already resolves every natural/functional conflict to `MIXED`, so a
  benefic `sourceNature` cannot silently mask a functional malefic. The
  predicate re-checks carried provenance defensively: a benefic
  `sourceNature` contradicted by `functionalNature` `MALEFIC`/`MIXED`
  (natural benefic) or by `naturalNature` `MALEFIC` / a missing `BENEFIC`
  `functionalNature` (functional benefic) is unresolved classification —
  never positive.
- **Malefic** aspect (`NATURAL_MALEFIC` or `FUNCTIONAL_MALEFIC`) →
  evaluated on condition + functional nature; eligible only when
  `functionalNature === 'BENEFIC'` and the carried `naturalNature` does
  not contradict it (`!== 'BENEFIC'`). Never auto-eligible. The malefic
  path is deliberately stricter than the benefic path: a malefic
  classification is presumptively non-supporting, so only an explicit
  functional `BENEFIC` resolution counts.
- `MIXED` / `UNASSESSED` source nature is unresolved evidence — never
  positive.
- `qualified: false` aspects (supporting/challenging houses) never qualify.
- Planet condition evidence must be resolved (`!== 'UNAVAILABLE'` /
  `'INSUFFICIENT_DATA'`) before aspect evidence counts toward eligibility.
  Aspect detail records carry no per-record condition/strength fields;
  planet-level condition adequacy is enforced by the caller's
  STRONG/MODERATE gate.
- `activationEligibility: 'DIRECT'` means "resolved through the standard
  relevance/condition/expression path" — a provenance marker, not an
  eligibility claim; `CHALLENGES` effects are also `DIRECT` because they
  resolved normally.

Preserved outcomes:

- Planets with no Career connection → `DOES_NOT_ACTIVATE`.
- `SUPPORTING` planets without a qualified aspect → `NEUTRAL` (no fallback).
- `UNAVAILABLE` / `INSUFFICIENT_DATA` condition → `UNAVAILABLE` (unchanged).

`CareerDashaPlanetContext` carries `careerHouseAspects` populated by
`careerDashaIntegration.ts` from the C5 relevance result — C9 never
re-derives drishti.

## 5. TimingActivationEffect decision (frozen)

**No new union member was added.** `CareerDashaActivationEffect` and
`TimingActivationEffect` keep their existing vocabularies. Conditional
eligibility is carried as a marker on the result object:

- `CareerDashaActivation.activationEligibility`:
  `DIRECT` | `CONDITIONAL_ASPECT` | `NONE`.
- `CONDITIONAL_ASPECT` is emitted only when a `SUPPORTING` planet activates
  through the qualified-aspect fallback, and is accompanied by the
  diagnostic `C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK`.
- The same marker is exposed per level in
  `CareerDashaActivationDiagnosticTrace.levels[]`.

Rationale: Wealth consumes `TimingActivationEffect` through `resolveEffect`
and `combineTimingHierarchy`; adding a union member would have required
exhaustive handling audits across both domains for zero semantic gain. The
marker preserves the effect vocabulary while keeping the conditional nature
of the activation explicit and auditable.

## 6. MD/AD/PD independence (frozen)

Conditional eligibility is evaluated **per level** inside `resolveLevel` in
`careerDashaActivation.ts`. `careerDashaPlanetarySynthesis.ts` performs no
eligibility inheritance — each of MD, AD, and PD resolves direction, effect,
strength, and eligibility from its own planet context. Eligibility computed
at MD never propagates to AD or PD.

## 7. C7 gate preservation (frozen)

`src/domain/career/careerPatternQualification/policies/careerHouseNetworkPolicy.ts`
is unchanged. The structural-strength `METHODOLOGY_NOT_FROZEN` gate remains
closed: generic Career House Network patterns still cannot become
`QUALIFIED`. The C6 resolved-empty fix changes planetary *condition*
assessments only; it does not route around or weaken the C7 methodology
gate. Career qualification deltas observed after the C6 fix are limited to
condition/assessment fields (e.g. resolved-empty aspect feeds now yield
`FULL`/`NEUTRAL` instead of `PARTIAL`/`INSUFFICIENT_DATA`), which is the
intended semantic correction, not a gate bypass.

## 8. Wealth isolation policy (frozen)

- Wealth production files are untouched; `git diff` shows zero Wealth-domain
  modifications.
- `src/domain/career/__tests__/cw05dWealthIsolation.test.ts` pins the Wealth
  regression matrix:
  - promise-linked → `ACTIVATES`
  - promise without linkage → `PROMISE_NOT_LINKED`
  - linked neutral-only → `UNKNOWN`
  - linked support + challenge → `PARTIALLY_ACTIVATES`
  - Career artifacts (`activationEligibility`, `careerHouseAspects`,
    `CONDITIONAL_ASPECT`, `C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK`) never
    appear in Wealth output; evaluation is deterministic.
- Wealth golden outputs and `WealthDomainInterpreterV2.test.ts` /
  `selectedWealthDashaActivation.test.ts` are unchanged and green.

## 9. Invariants

- Missing/partial/unavailable evidence is never negative evidence.
- No chart-specific rules.
- Canonical resolvers only — no duplicate aspect/drishti implementations.
- `natalGrahaDrishti` is the only aspect source for C5/C6; `grahaDrishti`
  remains legacy and unused.

## 10. Hierarchy-inconsistency policy (addendum)

`resolveDashaActivationGuardrail` (`dashaActivationGuardrails.ts`) recomputes
the activation effect from the canonical MD/AD/PD inputs via CW-02
`resolveCombinedCareerDashaEffect` rather than trusting the flattened
`combined.combinedEffect` or the declared hierarchy roles. The explicit
policy when `hierarchyConsistent === false` (either the recomputed effect
disagrees with `combinedEffect`, or the MD/AD/PD roles are not the canonical
PRIMARY/MODIFIER/REFINEMENT):

- **Effect stays authoritative.** The recomputed effect is retained; it is
  derived from canonical inputs, not from the inconsistent metadata.
- **Confidence is capped at `LOW`.** A defined `combinedConfidence` is
  downgraded to `LOW` whenever the hierarchy is inconsistent.
- **Diagnostics are surfaced.** `diagnosticCodes` carries
  `CW05_DASHA_EFFECT_INCONSISTENT` and/or
  `CW05_DASHA_HIERARCHY_ROLES_INCONSISTENT`, and the summary retains the
  "CW-05 recomputed the activation" annotation. The codes propagate as frozen
  `diagnosticCodes` on the CW-05 final-synthesis result and are mapped onto
  the standard `DomainInterpretation.diagnostics` channel (WARNING severity)
  by `CareerDomainInterpreterV2`; they are structured metadata only and never
  enter the user-facing statement.
- **Activation is not blocked.** Inconsistency qualifies confidence; it does
  not veto the resolved effect.

Evidence-source counting follows the same rule: Dasha contributes to
`evidenceSourceCount` only when the guardrail-resolved effect is defined and
not `INSUFFICIENT_DATA` — never from the flattened `combinedEffect`.

## 11. Wealth cross-dimension dasha badge aggregation (decision record)

CW-05 wealth dasha activation is dimension-scoped
(`ACCUMULATION` / `GAINS` / `FORTUNE` / `SPECULATION`); there is no canonical
cross-dimension dasha verdict. The single domain-level "Current Dasha" badge in
the life-analysis view model therefore uses an explicit **worst-of aggregate**
(`CHALLENGE > MIXED > SUPPORT > NEUTRAL`) over resolved dimension
`activationStatus` values, implemented in
`aggregateWealthDashaActivationStatus` (`src/product/life-analysis/lifeAnalysisMapper.ts`).
Dimensions whose status is `INSUFFICIENT_DATA` abstain — missing evidence is
not negative evidence — and an absent synthesis maps to `UNAVAILABLE`.

**Decision (product, recorded — aggregation logic unchanged):** the badge is a
*conservative cross-dimension summary*, not a canonical verdict. It must never
be presented as a unified wealth-dasha activation. The per-dimension statuses
(`accumulationStatus`, `gainsStatus`, `fortuneStatus`, `speculationStatus`)
remain the authoritative detail and are already exposed in the view model. A
future revision may either relabel the badge as a conservative summary or
replace it with the four dimension statuses; that choice is deferred and does
not change CW-05 aggregation semantics.

The aggregate rank table is keyed by
`Exclude<SynthesisAxisStatus, 'INSUFFICIENT_DATA'>` so TypeScript enforces
exhaustiveness over the ranked status vocabulary.
