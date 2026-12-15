# PR-9 — Career Predictive Report

**Status:** Implementation specification  
**Scope:** User-facing projection and presentation only  
**Base:** `main` after PR-8 merge  
**Domain changes:** None

## 1. Goal

Replace the technical-first opening of the Career Page with a readable, user-facing predictive report while retaining the existing analytical sections as the detailed audit trail. The report explains only conclusions already represented in canonical `ProductAnalysis`; it does not calculate astrology or introduce new predictive rules.

## 2. Approved product decisions

1. **Report + dashboard:** A readable narrative report leads; the analytical dashboard and existing evidence detail remain available below.
2. **Complete available Dasha hierarchy:** Render every MD/AD/PD period already supplied by canonical C9 ProductAnalysis. Highlight the period whose interval contains `analysis.asOf`. Do not synthesize missing subperiods.
3. **All-period data, five-year default view:** Preserve the complete supplied period collection in the view model. The report defaults to displaying periods intersecting the five-year window beginning at `analysis.asOf`; a user can expand to all supplied periods. This is a presentation filter only and does not recompute period dates.
4. **AI explains; AI never predicts:** AI may explain already concluded results only. It cannot create, modify, rank, strengthen, weaken, time, or qualify a career prediction. The deterministic ProductAnalysis result remains authoritative.
5. **Predictive report first:** The new report is the primary Career Page experience. All existing detailed Career sections remain below it; none are removed.

## 3. Architecture and authority

```
Engine -> Career Domain (C4-C11) -> B01-B06 -> ProductAnalysis
                                            |
                                            v
                             Career predictive report projection
                                            |
                                            v
                                    React presentation
```

- The view model is a pure projection over `ProductAnalysis`.
- C11 remains the sole final Career synthesis authority.
- C9 remains the sole Dasha activation/timing authority.
- D10 remains qualification-only.
- B01-B06 and C4-C11 contracts are unchanged.
- B04 profession ranking is not an employment-versus-business verdict.
- B05 compares only its explicit employment/service and independent/business candidates.
- B06 generic windows remain generic candidate windows. They must never be narrated as a specific promotion, job change, employment, business start, or guaranteed event.
- Missing/unavailable evidence is not negative evidence.
- No numeric probabilities, guarantees, new suitability claims, or unsupported recommendations.

## 4. View-model contract

A dedicated presentation projection may be added beside `careerViewModel.ts`. It must consume the existing canonical Career view model and/or `ProductAnalysis`; it must not import domain engines or invoke domain interpreters.

Every report section carries explicit provenance. At minimum, provenance identifies the exact source layer(s) and canonical ProductAnalysis field(s), for example:

- Outlook: C11 / `career.synthesis` (including C11 confidence); use `career.promise.confidence` only when C11 confidence is absent, and label that fallback provenance.
- Natal promise: C4-C8 / `career.promise`, with C11 synthesis only where present.
- Career expression: C8 / `career.expression`.
- Profession families: B04 / `career.profession`.
- Pathway comparison: B05 / `career.pathwayPotential` (derived from B02 candidates).
- Period activation: C9 / `career.activation.dasha.periods`.
- Event windows: B06 / `career.eventTimeline`.
- Supporting/challenging factors: canonical Career evidence / `career.evidence`, preserving direction, role, source and rule reference where supplied.
- Limitations: canonical availability, coverage, diagnostics, warnings and confidence fields; each item identifies its source field/layer.

No emitted sentence may claim more than its cited source fields establish. Preserve source direction, strength, qualification, status and dates verbatim in structured fields. Any human-readable copy must be deterministic template copy based on explicit enum/field values.

## 5. Period-wise no-activation semantics

Every C9 period supplied by ProductAnalysis remains represented, including periods that do not activate career.

- An explicit C9 `DOES_NOT_ACTIVATE` effect is rendered as **“No established career activation for this period.”**
- `INSUFFICIENT_DATA`, `UNKNOWN`, `UNAVAILABLE`, missing periods, and missing evidence remain distinct unavailable/unknown states. They must not be relabelled as non-activation or challenge.
- An empty evidence-ID list alone is not proof of non-activation.
- Do not omit a supplied period because its direction is neutral, challenging, unavailable, or its evidence is empty.
- Highlight CURRENT only when the canonical analysis-as-of date falls within the supplied period interval. Invalid or absent dates remain UNKNOWN; do not infer current status.

## 6. AI explanation and deterministic fallback

The report must render without an AI provider. Deterministic template strings in the report projection are the required baseline and fallback.

Source inspection verified that the existing `CAREER_ANALYSIS` task projects canonical C11 and profession information alongside a broader `AiContext`; the context factory also projects evidence. `LocalVedicRulesProvider` returns a deterministic structured conclusion, but its career task aggregates C11/profession and legacy context and is not a section-scoped report renderer. It therefore does not satisfy the concluded-results-only contract for per-section report copy. PR-9 uses deterministic templates as its shipped fallback and does not wire this broader task into the report. A future AI enhancement requires a dedicated section-scoped concluded-results context/task contract; reusing the current evidence-oriented task would violate this spec.

- AI output is optional explanatory copy and must be checked against the section's allowed concluded fields.
- AI errors, timeout, malformed output, provider absence or refusal fall back to deterministic template copy.
- AI failure never hides the deterministic report and never mutates ProductAnalysis.
- LocalVedicRulesProvider must be verified for the intended task before it is treated as sufficient fallback. If not proven, use the deterministic view-model template.

### Follow-up: section-scoped AI explanation (deferred)

AI-generated section explanations are explicitly deferred out of PR-9. The existing `CAREER_ANALYSIS` task is NOT wired into the report. A future implementation requires:

- A dedicated section-scoped AI context contract that receives only the concluded fields for the section being explained.
- Inputs limited to concluded ProductAnalysis fields; no raw astrological evidence reinterpretation.
- AI output validated against the section's `sourceLayer` provenance before it can be displayed.
- Deterministic template fallback for provider absence, error, malformed output, or refusal.

Until that contract exists, the deterministic view-model templates are the only shipped explanation path.

## 7. Presentation

Create `src/components/career/predictive/` with:
- `CareerPredictiveReport.tsx`: top-level report.
- `CareerOutlookSummary.tsx`: C11-led outlook with confidence.
- `CareerPeriodPredictions.tsx`: full available MD/AD/PD hierarchy, current period highlighted, five-year default filter and all-period expansion.
- `CareerEventTimelineNarrative.tsx`: B06 generic-window wording and explicit limitations.
- `CareerUncertaintySection.tsx`: coverage gaps, unavailable inputs and caveats.

Reuse established Career design tokens and SelectedPeriodReport presentation patterns where appropriate; do not copy its domain/evidence reasoning or Dasha calculations.

## 8. Acceptance criteria

1. The report is the first substantive Career section after page loading and is above all existing technical sections.
2. Existing detailed sections and navigation remain intact.
3. Every report section exposes provenance with source layer and ProductAnalysis path.
4. All supplied MD/AD/PD periods are retained in the view model; current period is highlighted only from the canonical as-of interval.
5. Five-year default is a UI filter only; an all-periods view exposes the full supplied collection.
6. Explicit `DOES_NOT_ACTIVATE` renders the no-career-activation message.
7. Unknown, unavailable, insufficient, absent and empty-evidence cases are not converted into non-activation or negative claims.
8. B04 family rankings and B05 pathway verdicts remain separate and retain their canonical qualification/status.
9. B06 windows retain generic-window language; no specific event claim is introduced.
10. AI unavailable/declined/failed yields deterministic template copy; report remains visible.
11. No ProductAnalysis, domain, engine, C4-C11 or B01-B06 contract is changed.
12. Tests prove every report field is traceable to source inputs and no unsupported claim is emitted.

## 9. Exclusions

- No domain engine or rule changes.
- No Dasha calculation or date regeneration.
- No changes to B01-B06 or C4-C11.
- No numeric probability, guarantee, specific event prediction, or fabricated positive result.
- No deletion or replacement of existing detailed Career sections.
- No AI prompt that asks a model to reinterpret raw astrological evidence.

## 10. Verification plan

Run and report actual results for:

```bash
npx vitest run src/product
npx vitest run src/components/career
npx vitest run src/pages
npx tsc --noEmit
npm run lint
```

Also inspect GitHub Actions for the exact PR head SHA. A command listed here is not evidence that it was executed; CI status must be reported separately.
