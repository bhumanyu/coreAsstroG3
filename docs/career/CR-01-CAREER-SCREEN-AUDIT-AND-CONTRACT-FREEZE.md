# Career Screen CR-01 — Audit and Contract Freeze

**Baseline:** `main` at `ed385046515983ed3c80e53f8d8d78105d7f9b42`  
**Audit source:** `careerpage15dec.pdf` (24 pages; exported 2026-12-15) and the corresponding repository implementation at the baseline SHA.  
**Scope:** Presentation contract, customer-facing interpretation, cross-section status semantics, and Dasha presentation/reliability investigation.  
**Domain changes in CR-01:** None.

## 1. Executive result

The Career screen already has a deterministic predictive report and retains the analytical dashboard. The principal defects are not simply visual: the presentation conflates distinct status dimensions, repeats internal/diagnostic prose, and fails to explain the relationship between the C9 period records, the C9 hierarchy summary, the C11 synthesis, and B01 axes.

The audit distinguishes:
- confirmed presentation defects;
- legitimate differences between separate canonical contracts that need clearer labels;
- unresolved data-integrity questions requiring source-level verification;
- deliberately unavailable capabilities that must not be represented as negative findings.

CR-01 freezes the presentation rules below. CR-02–CR-04 implement them without changing C4–C11 or B01–B06 domain semantics.

## 2. Source observations from the PDF

| PDF page | Observed output | Finding |
|---|---|---|
| 2 | C11 raw synthesis sentence, template prose, enum badges, natal promise, and career outcome repeat the same conclusion | Customer-facing interpretation is repetitive and exposes internal classification wording |
| 2 | B04 unavailable and B05 partial/no mode candidate | Needs separate explanations; B04 profession family and B05 pathway are different contracts |
| 3 | MD/AD/PD each shown as separate “Current” cards | Hierarchy is not visually grouped; current status is repeated at each level |
| 3 | All three periods explicitly say `DOES_NOT_ACTIVATE` | Correctly non-activation, but must not imply an adverse life outcome |
| 3 | B06 unavailable with zero generic windows | Correctly does not infer events from Dasha alone; empty state is too verbose |
| 4–5 | Seven supporting and nine challenging factors, with long internal occurrence/rule identifiers | Evidence is useful but too dense for default view; IDs belong in technical disclosure |
| 6 | Journey tile “Activation & timing” is AVAILABLE | This is derived from the C9 Dasha section status, not the B01 Activation axis; current label can be mistaken for the B01 axis |
| 7 | Expression analysis ran with no candidates; B04 profession ranking unavailable | These are distinct execution/output states, not contradictory statuses |
| 7 | Internal stage counts and “methodology not frozen” diagnostic dominate | Keep diagnostics, but make them secondary/expandable |
| 8 | B05 pathway comparison has no mode candidates | Explain as inconclusive, not two empty pathway cards or unsuitable |
| 8 | D10 effect WEAKENS / direction CHALLENGE / VERY_WEAK | Needs a concise bounded explanation; D10 must not create natal promise |
| 9 | C9 hierarchy headline UNKNOWN while MD/AD/PD records are explicit `DOES_NOT_ACTIVATE` | Requires source-level reconciliation; do not derive an aggregate in the UI |
| 11 | B01 has five axes; Sustainability unavailable | Preserve as a capability/evidence gap; do not infer Sustainability |
| 12–13 | B06 taxonomy event categories are unvalidated/disabled | Keep disabled; present one concise capability explanation rather than a large disabled taxonomy list |
| 14–15 | B01 axes and D03 evidence/coverage use their own status vocabularies | Distinguish axis status from execution state and evidence coverage |
| 16–23 | Repeated house relationships have multiple evidence occurrences/classifications | Do not deduplicate by display text; occurrence identity is authoritative |
| 24 | Integrated C11 conclusion repeats page 2 almost verbatim | Analytical trace should remain, but repeated customer-facing prose should be removed or collapsed |

### Dasha date discrepancy requiring verification

The PDF reports:
- Jupiter MD: `2021-07-23T23:45:01.237Z` to `2037-07-23T23:45:01.237Z`.
- Mercury AD: `2026-03-24T11:45:01.237Z` to `2028-06-29T09:21:01.237Z`.
- Venus PD: `2026-09-06T01:40:13.237Z` to `2027-01-22T01:16:13.237Z`.

These dates differ from previously discussed dates for the user's chart (Jupiter MD 2021-11-07 and Jupiter–Mercury 2026-03-28). That comparison is a discrepancy signal, not proof that either set is correct.

**Frozen rule:** CR-04 must trace the PDF values to the exact canonical birth input, ayanamsa, Moon longitude/nakshatra balance, Vimshottari convention, period-generation source, and timezone conversion. It must not edit display dates or recalculate dates in the UI. If the PDF's input chart is not demonstrably the same chart as the earlier reference, record the comparison as not comparable rather than call it a calculation defect.

## 3. Repository source map at baseline

| Concern | Current source | Authority |
|---|---|---|
| Career page composition and journey statuses | `src/pages/CareerPage.tsx` | Presentation only |
| Main Career view-model | `src/product/analysis/careerViewModel.ts` | Projection from ProductAnalysis |
| Predictive report projection | `src/product/analysis/careerPredictiveReportViewModel.ts` | Projection from ProductAnalysis + Career view-model |
| Predictive report UI | `src/components/career/predictive/*` | Presentation only |
| Career Dasha detail UI | `src/components/career/CareerDashaSection.tsx` | Presentation only |
| B01 axis UI | `src/components/career/CareerAnalyticalAxesSection.tsx` | Displays B01 ProductAnalysis |
| Journey status tiles | `src/components/career/CareerJourney.tsx` | Displays per-section presentation state |
| C9 Dasha domain | `src/domain/career/careerDasha/*` | Canonical Dasha activation/hierarchy |
| C11 synthesis | `src/domain/career/careerFinalSynthesis/*` | Sole final Career synthesis |
| Dasha calculation / selectable period infrastructure | `src/core/analysis/*`, `src/core/astrology/*`, Dasha domain integration | Canonical period generation; exact call graph to be traced in CR-04 |
| ProductAnalysis projection | `src/product/analysis/productAnalysisMapper.ts` and associated types | Canonical product contract |

## 4. Frozen presentation contract

### 4.1 Authority and prohibited behavior

1. C11 remains the sole final Career synthesis authority.
2. C9 remains the sole Dasha activation/timing authority.
3. UI/view-model code must not calculate Dasha dates, derive activation, or synthesize MD/AD/PD hierarchy outcomes.
4. D10 remains qualification-only and cannot create or strengthen natal promise independently.
5. B04 profession-family ranking and B05 employment/business pathway comparison remain separate.
6. B05 consumes explicit B02 candidates only.
7. B06 remains downstream; generic windows cannot be renamed into specific event predictions.
8. Missing, absent, unavailable, unknown, and insufficient evidence are not adverse evidence.
9. No invented probability, guarantee, suitability, employability, financial readiness, preference, or event recommendation.
10. No domain enum or rule is changed inside CR-02–CR-04.

### 4.2 Status dimensions

A displayed section may expose three different dimensions. They must not be collapsed into one enum:

- **Execution:** NOT_PROVIDED, RAN, FAILED (only where the source supports it).
- **Evidence/coverage:** COMPLETE, PARTIAL, INSUFFICIENT, UNAVAILABLE (map only from an authoritative source).
- **Conclusion/result:** the original canonical result or explicit no-candidate/no-activation outcome.

Presentation-level labels:
- **Available:** the relevant capability/output is supplied and usable.
- **Partial:** a result exists but its own contract marks incomplete/conditional coverage.
- **Insufficient evidence:** analysis cannot establish the requested conclusion from available evidence.
- **Not available:** source/capability is absent or unavailable.
- **Not assessed:** the source explicitly says it was not assessed.
- **Analysis completed — no candidates:** execution completed and produced an empty candidate collection.
- **Qualification not met:** candidates existed but a specified qualification gate did not pass.

Do not map every empty collection to unavailable. Do not map every unavailable source to no candidates.

### 4.3 Cross-section labels

- Career Journey's “Activation & timing” tile describes the **C9 Dasha analysis section availability**, not the B01 Activation axis. Rename/clarify it to “Dasha analysis” or equivalent.
- B01 Activation is a separate analytical axis with its own status and coverage.
- “Career expressions: analysis completed — no candidates” describes C8 expression execution.
- “B06 event timeline unavailable/no qualified windows” describes B06 and is not the same state as C8 no-expression candidates.
- B04 no profession family candidate and B05 no pathway mode candidate must be explained separately.

### 4.4 Career outlook copy

- The main report must lead with a readable deterministic interpretation of C11's canonical conclusion.
- Raw C11 diagnostic sentence and duplicate outcome/foundation/Dasha/confidence prose must not all be shown as equivalent primary copy.
- Preserve canonical final status, direction, strength and confidence in accessible summary metadata/Advanced detail.
- A presentation template may explain only what those explicit fields establish.
- If C11 is absent, do not present a C4–C8 fallback as an integrated C11 conclusion; label its provenance and scope explicitly.
- Promise provenance must be conditional: C4–C8 only unless the C11 fields actually used by the promise projection are present.

### 4.5 Dasha presentation

- Render one grouped MD → AD → PD hierarchy, with each level's role and its own canonical result.
- A “Current” badge is attached only to intervals that contain canonical `analysis.asOf` under the shared interval convention; do not infer current from the level name or ordering.
- Do not describe all three levels as independent predictions.
- The hierarchy-level conclusion is taken only from canonical C9/C11 hierarchy output. Do not calculate a combined verdict in the UI.
- If the canonical hierarchy summary is UNKNOWN while period records are explicit, display both without contradiction: explain that individual periods are assessed but the hierarchy-level aggregate remains unresolved, pending source verification.
- `DOES_NOT_ACTIVATE` means no established career activation for that period; it does not mean job loss, career failure, or universally unfavourable time.
- Preserve MD/AD/PD source dates verbatim. Invalid/missing intervals remain undated/unknown.
- Period date accuracy is verified from canonical calculation provenance, not by comparing to a remembered date alone.

### 4.6 Evidence and technical detail

- Standard customer view uses concise explanations and groups evidence by canonical direction/role.
- Advanced/technical disclosure retains every distinct occurrence, source, rule ID, occurrence ID and canonical ProductAnalysis path.
- Never deduplicate distinct occurrences solely because display text matches.
- Keep provenance available for every conclusion and projected item.
- Keep evidence counts explicitly described as counts, not scores or probabilities.

### 4.7 B04/B05/D10/B06 empty states

- B04: explain that no profession family is established; do not imply no professional potential.
- B05: one combined inconclusive comparison state when no B02 mode candidates exist; do not show two empty cards or imply either mode unsuitable.
- D10: explain only its qualification of an already-established natal promise.
- B06: one concise unavailable/no-qualified-window state; keep unvalidated event taxonomy disabled and explicitly state that no event is inferred from Dasha alone.

## 5. CR-02 to CR-04 implementation scope

### CR-02 — Customer-facing Career interpretation
- Replace duplicated diagnostic-first outlook copy with a deterministic C11-led narrative.
- Separate primary conclusion from technical classification metadata.
- Make B04 and B05 empty states understandable and distinct.
- Reduce the default report's provenance noise while preserving full provenance in an accessible technical disclosure.
- Add tests for MIXED, SUPPORT, CHALLENGE, missing C11, missing promise, and confidence fallback.
- No new astrological interpretation beyond explicit fields.

### CR-03 — Cross-section status consistency
- Introduce a typed presentation status descriptor/adapter (not a replacement for domain enums).
- Preserve execution, coverage and result dimensions separately.
- Rename the Career Journey “Activation & timing” label so it cannot be confused with B01 Activation.
- Ensure C8 no-candidate, B04 no-family, B05 no-mode-candidate, B06 unavailable, B01 partial, and C9 unavailable remain distinguishable.
- Add cross-section tests using the same ProductAnalysis fixture to assert semantic consistency.

### CR-04 — Dasha reliability and hierarchy
- Trace exact PDF date values to canonical input and Dasha generation call graph.
- Verify timezone, ayanamsa, Swiss Moon longitude, nakshatra balance, year convention and boundary inclusivity.
- Do not alter the calculation engine absent a demonstrated defect and a separate domain approval.
- Improve predictive report's MD/AD/PD grouped hierarchy and current-period display.
- Resolve the UNKNOWN aggregate presentation by showing the canonical aggregate state alongside per-level states; do not synthesize aggregate status.
- Add date provenance/fixture tests and interval-boundary tests.

## 6. Files expected to change

Likely presentation files:
- `src/product/analysis/careerPredictiveReportViewModel.ts`
- `src/product/analysis/careerViewModel.ts` only if a projection gap is confirmed
- `src/pages/CareerPage.tsx`
- `src/components/career/predictive/CareerOutlookSummary.tsx`
- `src/components/career/predictive/CareerPeriodPredictions.tsx`
- `src/components/career/predictive/CareerPredictiveReport.tsx`
- `src/components/career/CareerJourney.tsx`
- `src/components/career/CareerDashaSection.tsx` only if needed for consistent Dasha hierarchy detail
- Existing Career component/page tests and new focused presentation contract tests
- English/Hindi career locale resources if user-facing copy keys are introduced

Potentially inspected but not changed without proof/domain approval:
- `src/domain/career/careerDasha/*`
- `src/domain/career/careerFinalSynthesis/*`
- `src/core/analysis/*` Dasha period calculation and timezone utilities
- `src/product/analysis/productAnalysisMapper.ts`

## 7. Acceptance matrix

| ID | Acceptance condition | Evidence required |
|---|---|---|
| CR01-A | Every Career screen section mapped to canonical source and owner | This document + source map |
| CR01-B | Status dimensions separated | Typed presentation contract and tests |
| CR01-C | No C11/C9/B01/B04/B05/B06 authority overlap | Review and tests |
| CR02-A | Customer can understand overall outlook without reading internal enum sentence | Component tests and visual review |
| CR02-B | No duplicated equivalent conclusion in primary report | Rendered text assertions |
| CR02-C | No unsupported positive/negative claim in all fallback states | View-model tests |
| CR03-A | Journey tile cannot be confused with B01 Activation axis | Accessible label and UI tests |
| CR03-B | C8 no-candidate, B04 unavailable, B05 no-mode-candidate, B06 unavailable remain distinct | Cross-section fixture tests |
| CR03-C | Execution/coverage/result statuses are not collapsed | Typed tests |
| CR04-A | Dasha period values traced to exact canonical inputs and source function | Provenance trace report |
| CR04-B | PDF dates are not silently changed by UI | Exact-value projection tests |
| CR04-C | MD/AD/PD shown as one hierarchy; no UI aggregate calculation | Component tests |
| CR04-D | Current badge uses canonical as-of interval only | Boundary tests |
| CR04-E | UNKNOWN aggregate is represented honestly alongside per-period outcomes | Component tests |

## 8. Verification commands

Run from repository root and report exact outputs for:
```bash
npx vitest run src/product/analysis
npx vitest run src/components/career
npx vitest run src/pages/__tests__/CareerPage.test.tsx
npx vitest run src/domain/career/careerDasha
npx tsc --noEmit
npm run lint
npm test
```

Browser acceptance must also be run against the exact final PR head. A passing unit suite does not establish browser acceptance. Do not claim a command passed unless its output is available.

## 9. Explicit deferrals / decisions not made

- Section-scoped AI explanation remains deferred to a separate contract. The current broad `CAREER_ANALYSIS` context must not be wired into the report.
- C9 candidate-expression activation policy remains a domain-owner decision.
- B01 Sustainability remains unavailable until its required canonical evidence family and acceptance contract are established.
- B06 specific event taxonomy remains disabled until event-specific rules and fixtures are validated.
- No new job suitability, employability, salary, financial readiness, preference, or recommendation inference is introduced.
- No astrology calculation correction is made solely to align with previously discussed dates; CR-04 must establish the canonical inputs and trace first.


## 10. CR-02 to CR-04 implementation record on `feat/career-screen-cr01-cr04`

The following presentation changes have been made after the CR-01 freeze:

### CR-02 — Customer-facing interpretation
- Predictive outlook headline and paragraph are now deterministic copy selected from the canonical C11 `finalStatus`; no new astrology inference is performed.
- The primary outlook no longer prints the diagnostic C11 sentence, nor repeats the full foundation/Dasha/confidence summary.
- Canonical status, direction, strength and provenance remain available in an expandable analytical detail.
- Natal promise is summarized by strength/confidence; its full repetitive statement is not shown as another primary paragraph.
- B04 no-candidate state now explicitly says no profession family is established and does not imply absent potential or unsuitability.
- B05 `NO_MODE_CANDIDATE` is shown as one inconclusive comparison, not as a verdict that either pathway is unsuitable.
- Evidence occurrence IDs, rule IDs and source-layer paths were moved into expandable technical details; no evidence records were removed.
- B06 no-window state is simplified and explicitly avoids event inference from Dasha alone.

### CR-03 — Cross-section status semantics
- Career Journey tile label changed from “Activation & timing” to “Dasha analysis”.
- Its description explicitly says this tile reports C9 Dasha-period analysis availability and is separate from the B01 Activation axis.
- C8 expression execution, B04 profession-family output, B05 pathway comparison, B06 timeline, and B01 axes retain their own status contracts; no domain enums were normalized or overwritten.
- C9 hierarchy summary is now projected separately from individual period assessments. The UI can therefore state that the aggregate is UNKNOWN while the supplied MD/AD/PD records have explicit results, without synthesizing a new aggregate.

### CR-04 — Dasha presentation and date audit
- Predictive report now identifies MD → AD → PD as one nested Vimshottari hierarchy; interval-based “Current” badges are explicitly described as interval labels, not independent predictions.
- Each period card uses customer-readable direction and role labels; canonical effect, raw direction, role, evidence count and provenance are expandable.
- C9 hierarchy-level status is displayed separately from each period effect. UNKNOWN is not overwritten by period-level DOES_NOT_ACTIVATE.
- Five-year filtering remains presentation-only and period dates are copied from ProductAnalysis.

#### Date provenance trace established
- The Career predictive report reads periods from `career.activation.dasha.periods` through `selectCareerViewModel`.
- `mapCareer()` in `src/product/analysis/productAnalysisMapper.ts` builds the Career activation period collection from `detail.timing` using `mapDashaPeriods()`.
- `mapDashaPeriods()` copies each supplied MD/AD/PD start and end field verbatim; the mapper does not recalculate Vimshottari boundaries.
- The Career report's `isCurrent` and five-year filtering are presentation checks over those copied interval values.

#### Date verification limitation
The PDF does expose the birth identity on page 12: Vaishali, Bihar, India; 8 May 1988, 9:30 AM IST; Lahiri ayanamsa. It does not expose the exact latitude/longitude or the serialized ProductAnalysis/horoscope object used for that browser session. The repository's `careerGoldenBaseline.ts` and C9 reconciliation snapshot contain the same Jupiter MD boundary (`2021-07-23T23:45:01.237Z`) and Mercury AD boundary (`2026-03-24T11:45:01.237Z`) shown in the PDF. `src/engine/dasha/vimshottari.ts` explicitly fixes one Vimshottari year at 365.25 days. `DASHA-GOLDEN-MOON-VERIFICATION.md` records the Swiss Moon longitude as 282.38713965414956° (Shravana) and a 24.034958-day reduction in the initial Moon Mahadasha balance compared with the prior approximate Moon value. These are the repository's declared calculation conventions and golden values; they demonstrate reproducibility in committed regression data, but not independent ephemeris validation of the exact exported chart.

The earlier dates supplied in conversation (Jupiter MD 2021-11-07 and Jupiter–Mercury 2026-03-28) remain different. The code's 365.25-day convention and the Swiss Moon-balance change are documented explanations for why historical Dasha outputs may differ, but they do not yet quantitatively reconcile the full 107-day MD-start difference and 4-day AD-start difference. We must not claim that they do.

**CR-04 date-integrity gate remains OPEN, but the source trace is narrowed.** The PDF birth date/time/place/ayanamsa are now known, and the PDF MD/AD values match committed golden regression values. To close the gate, replay the exact Vaishali chart input (including the exact coordinates used by the PDF session) through the canonical chart and Vimshottari pipeline and compare all MD/AD/PD boundaries at exact instants. Separately capture the source/convention that produced the earlier 2021-11-07 / 2026-03-28 dates and reconcile both outputs. No date or calculation code was changed; this is intentional until a demonstrated engine defect and separate approval exist.

## 11. Verification state

Repository writes were made through GitHub's contents API on branch `feat/career-screen-cr01-cr04`. The current branch has not been executed in a local checkout in this environment.

**Not yet verified:** Vitest suites, TypeScript, lint, production build, PDF export, browser acceptance, exact Dasha replay. No test pass is claimed.

Required commands on the exact branch head:
```bash
npx vitest run src/product/analysis/__tests__/careerPredictiveReportViewModel.test.ts
npx vitest run src/components/career/predictive
npx vitest run src/pages/__tests__/CareerPage.test.tsx
npx vitest run src/domain/career/careerDasha
npx tsc --noEmit
npm run lint
npm test
```


### CR-03/CR-04 completion boundary
- The C9-versus-B01 naming ambiguity and C9 aggregate-versus-period-result presentation are fixed.
- A universal typed execution/coverage/result adapter and exhaustive status matrix across every C8/B04/B05/B06/B01 section are not included in this first implementation pass. The domain status contracts are intentionally preserved separately; the audit matrix remains the acceptance reference for that additional consistency pass.
- Exact Dasha dates are copied and regression-tested at the projection boundary; the remaining open question is exact-coordinate replay of the PDF chart and independent reconciliation with the earlier date set.


### CI result on the current implementation head
- GitHub Actions `CI Workflows #1448`: **failed** (`build-and-test`).
- GitHub Actions `Release Gate #320`: **failed** (`release-gate`).
- Attempts to retrieve both job logs returned GitHub `BlobNotFound` / HTTP 404, so the failure cause is not established.
- These are current-head failures and block acceptance. Do not merge based on `mergeable: true`; that flag is not a test result.
