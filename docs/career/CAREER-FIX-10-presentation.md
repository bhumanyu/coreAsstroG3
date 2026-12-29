# CAREER-FIX-10 — presentation contracts and view consolidation

## Scope, baseline and ownership

CF-11 / CF-12 / CF-15 / CF-16; branch
`feat/career-fix-10-presentation` from verified main
`96ca404d549c81be1952a6dae4c208fccd83b318` (tree
`4ce7c440b847ce1c1218d423879d19df2fc1c4af`). FIX-09 and its G02 correction
are already merged on this base. No changes to C4/C7/C8/C9/C10/C11 producers,
methodology, weights, scores, qualification, confidence policy, canonical
evidence, AI, package dependencies or chart export schemas. No user-provided
birth details or baseline PDFs are included in the commit.

The 29-Dec reference PDFs were reviewed for presentation defects; their
original page counts (Insights 7, Detailed 17, Technical 33) are observations,
not screen-layout targets. Reuse existing FIX-01 fixture `existing-chart-c`
and its fixed as-of date for deterministic acceptance, not a copied private
chart or a new astrological baseline.

### Locale precondition

The six FIX-04 fields are already classified as STRUCTURED on this exact base:
`profession.candidates[].rankingAssessment.reasons[]`,
`profession.unresolvedExpressionTypes[]`,
`profession.candidates[].domain`,
`profession.candidates[].rankingReasons[]`,
`profession.classificationDiagnostics[]`,
`profession.rankingDiagnostics[]`.
The unchanged locale guard passed 9/9 before component changes. The FIX-10
display-only theme projection has its own explicit inventory/test for new
IDs and codes; nested claims retain the existing FIX-09 field inventory.
Formatted dates and localized labels are calculated at the render boundary,
not added as strings to exported canonical/view-model DTOs.

## 10A — projection contracts (created before view changes)

All modules under `src/product/analysis/careerPresentation/`:

| Contract | Responsibility and boundary |
|---|---|
| careerStatusLabels | Shared typed enum registry from i18n, explicit scoped families and safe missing/unknown values; legacy explanatory classification copy retained where established. |
| careerTerminology | Validated planet names, numeric house/house-lord labels, condition labels and shared narrative participant rendering; no placement or lordship calculation. |
| careerDateFormat | Display zone defaults deliberately to UTC (stable across machines, no silent local-date shifts). Explicit IANA display zone accepted by the pure formatter. Calendar-only dates stay calendar dates; invalid/ambiguous unzoned values fail closed. No change to UTC export data. |
| careerNarrativeTemplates | FIX-09 typed reason/template rendering moved out of React; retains exact parameter and provenance validation, including unknown template handling. Diagnostic families use allowlisted localized resource paths. |
| careerEvidenceThemes | Pure grouping of validated reason claims by the FIX-09 semantic reason key (rules + structured relationship/participant identity + direction; exact canonical identity fallback). Supporting and counter members stay independent; every claim, identity and occurrence retained. No new evidence eligibility or cross-direction merging. |
| careerCandidateLabels | Textual status and separate explanation for candidate, qualified and unresolved; no new qualification. |
| careerFallback | Catalogued key and optional i18next instance existence check, selected language then English then localized unavailable; blank/unknown keys and incomplete interpolation rejected. |
| careerHierarchyPresentation | Present available MD/AD/PD rows separately from C9 resolution and explicit diagnostic/rationale; period presence does not resolve a hierarchy. |

The existing enum registry is reused, not forked or redefined. Scope-specific
D10/pathway/coverage values keep source-specific wording. The theme selector
`selectCareerInsightEvidenceThemes` is intentionally display-only: no
duplicate theme payload is persisted, and canonical claim order and IDs are
unchanged.

## 10B — intentional before/after changes

| Area | Before (baseline) | After |
|---|---|---|
| Insights factors | Each of seven supportive relationships shown at full length; four D10 assessment axis challenge sentences repeated | Scope-labelled theme disclosure, member count and independently expandable original sentences. D10 axes remain distinct underneath the single D10 theme; dedup only identical semantic keys, not merely similar words. |
| Repeated conflict explanation | Same natal conflict sentence repeated for each group | Insights/Detailed show one scoped explanation and number of conflict groups; Technical keeps every claim and its own provenance. No inference of conflict direction. |
| Insights empty factors | Both narrative and compatibility factor lists could print the same empty notice | One empty notice, exact-linked pre-existing G02 hierarchy factors preserved. |
| Candidate/qualified | Status label alone could imply endorsement | Explicit explanation of candidate-only, qualified-in-scope or unresolved source; label text in addition to color. |
| Detailed date ranges and as-of | UTC ISO text in period, timing, outcome, event and report summaries | Locale-specific date/time with UTC label, canonical raw values unchanged. |
| Detailed Dasha | Combined summary could say Unknown while individual period cards exist | Actual C9 resolution/diagnostic/rationale shown in the report and Dasha section; available/missing levels listed independently. |
| Profession family | Predictive report repeated family titles or exposed raw ANALYTICAL_RESEARCH | Reuse family grouping in predictive summary, localize family names, preserve distinct D10 statuses; existing domain/family grouping in Insights and Detailed retained; Technical has per-candidate diagnostics. |
| Unavailable outcome/timing | Separate repeated unavailable cards | Single grouped limitation notice with original reasons and keyboard-accessible Technical navigation; section IDs retained for deep links. Independent axis limitations remain separate. |
| Technical | Long IDs and duplicate scope classifications in dense blocks | Native disclosures, explicit source/stage scope, break-all code, full-ID per-reference copy and failure feedback, including narrative, explorer and profession references. No truncation, deletion or ledger change. Existing machine codes remain accessible inside technical traces. |
| Printing | Global section avoid-break can create very long pages | Career-scoped print-only pagination and safe code wrapping, copy buttons hidden. Printed disclosures reflect the owner's chosen expansion state; no screen layout change solely for PDF. |

Known output distinction: the generic canonical reason templates retain
the FIX-09 semantics even when more verbose source labels exist. Group headings
are display summaries only, not new findings. Existing producer-owned prose
is not rewritten or translated speculatively; localized structured labels,
diagnostics and templates use the approved keys and fallback.

## 10E — post-merge review hardening

| Finding | Root cause | Resolution |
|---|---|---|
| 1 — grouped theme claims | Expansion rendered only `member.claims[0]`, so later claims and their occurrence references were hidden. | Each semantic member now renders a nested claim list, preserving every claim statement and its existing technical occurrence trace. |
| 2 — display timezone | The pure formatter supported IANA zones but report callers hardcoded UTC and there was no report-level selection. | A report-level timezone selector defaults to UTC and is threaded through Dasha, predictive period and pathway date formatting; explicit IANA zones use that zone and label. |
| 3+6 — predictive technical IDs | Long candidate, rule, period, event, factor and provenance IDs were ordinary text. | Predictive technical provenance and references now use `CareerTraceReferences`, providing expandable, individually copyable, safe-wrapped controls. |
| 7 — Dasha rationale localization | Raw `hierarchy.rationale || hierarchy.statement` could leak English into Hindi. | Diagnostic codes are localized first. Producer rationale is used only when i18next confirms the specific rationale key exists; otherwise the localized diagnostic/unavailable explanation is shown, never raw producer prose. |

These are presentation-only corrections: no astrology calculation, synthesis,
ranking, Dasha hierarchy resolution or confidence policy changed.

## 10F — second review hardening pass

| Finding | Root cause | Resolution |
|---|---|---|
| Career Outlook hierarchy | The Insights page repeated mixed verdict, confidence and direction in several blocks. | Reprojected the existing C11/natal/D10/Dasha fields into a five-line labeled hierarchy with concise explanations. |
| Profession diagnostic repetition | Candidate-family, ranking, D1, B05 and no-candidate limitations were repeated at the top level. | A D1-gate ranking-unavailable case now has one consolidated explanation; technical reasons remain in the expandable technical section. |
| Five independent axes | Detailed axes were present only as separate cards without a compact status overview. | Added a five-card status overview for Promise, Activation, Sustainability, Risk and Timing without combining their scores. |
| Empty qualification interpolation | D10 prose could retain an empty parenthetical parameter pair. | Empty/placeholder parenthetical qualification text is removed at presentation, and the structured D10 table retains the actual attributes. |
| Combustion transparency | Condition reconciliation did not label detection, evaluation, application and C11 incorporation distinctly. | Natal technical records now show the four states explicitly, including `NOT_ASSESSED` when no effect was incorporated. |
| Technical D10 formatting | Repeated D10 prose obscured its attribute/result structure. | D10 effect, direction, strength and qualified direction are rendered in a two-column table; canonical facts are exposed separately. |
| Coverage/completeness terminology | Condition coverage and career-evidence completeness were presented with ambiguous shared wording. | Labels now explicitly identify condition coverage and career-evidence completeness as separate dimensions. |
| D10 dignity/condition trace | Technical D10 detail did not expose the canonical fact contributions consistently. | Expandable D10 facts now show planet, house, role, source and condition contribution. |
| Repeated limitations | Some unavailable/partial explanations were duplicated across nested sections. | Consolidated the D1 profession-gate limitation at the highest user-facing level while retaining technical diagnostics. |

No canonical contract, calculation, synthesis, ranking, Dasha hierarchy,
qualification, confidence or astrology policy was changed.

## 10G — timezone propagation and trace hardening

| Finding | Root cause | Resolution |
|---|---|---|
| 4 — display timezone bypasses | The page-level selector existed, but career date consumers still passed UTC or relied on the formatter default. | The selected IANA zone is now threaded through Career Insights, analytical axes, outcome/event timing, pathways, predictive periods/events and report as-of dates. UTC remains the component fallback. |
| 5 — raw technical references | Natal Foundation technical references and diagnostic codes were joined inline. | Assessment occurrence IDs, correlation identities and diagnostic codes now live in expandable, copy-enabled `CareerTraceReferences` disclosures. |

Timezone persistence is deferred. The page-level selector remains in-memory;
UTC is restored on reload. No astrology or canonical presentation contract
changed.

## 10C — localization / accessibility / compatibility

EN and HI both contain the new status, theme, limitation, reference, candidate,
hierarchy, terminology and evidence qualification keys. Runtime fallback never
echoes an unknown enum or missing key; invalid narrative claims continue to show
the existing unavailable sentence. Tests check the shared typed enum registry
against actual translations. Native details/summary keyboard behavior is
retained; focused tabs retain existing roving-tab navigation, Technical link
moves focus to the Technical tab, copy labels include the full ID and report
success/failure. Responsive grid and flex layout remain, trace text is
wrap-safe, and badge status is distinguishable by text rather than color.

Existing versioned C11/narrative, export/import, snapshots and AI context
remain unchanged. FIX-09 acceptance and FIX-01 baselines are retained.
The screen/print artifact must be manually evaluated for contrast and layout
at mobile, tablet and desktop widths; automated DOM tests do not certify
visual contrast or the actual browser PDF.

## 10D — acceptance and owner verification

- Theme identity, support/counter split, duplicate evidence occurrence union,
  permutation stability, D10 four-axis grouping and repeated conflict count.
- Full enum registry, English fallback with missing Hindi resource and
  unavailable fallback; date/timezone validation and candidate label distinctions.
- Reference-chart acceptance imports the existing FIX-01 fixture and checks
  mixed/strong D1, medium confidence, combust Jupiter 10L in 11H, D10 very
  weak/challenge, localized screen text and full occurrence trace preservation.
- FIX-01, FIX-09, locale guard, G02, all Career component and page/localization
  suites; exact verification results recorded below.
- No full-suite pass is claimed: environment privacy review blocked the run
  because a geocoding path might transmit birth/location data externally.
  Run locally with approved network behavior. No workaround was attempted.

Owner (PowerShell, repository root):
```powershell
git fetch origin
git switch feat/career-fix-10-presentation
git pull --ff-only
npx.cmd vitest run src/product/analysis/careerPresentation src/components/career
npx.cmd vitest run src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix09Acceptance.test.ts src/product/analysis/__tests__/careerLocaleFieldGuard.test.ts
npx.cmd vitest run src/pages/__tests__/CareerPage.test.tsx src/pages/__tests__/UserFacingLocalization.integration.test.tsx
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Manual: open the same chart and evaluation context used for the supplied
29-Dec PDFs; compare each tab, expand themes and Technical trace, copy a long
ID, navigate via keyboard and limitation link, switch EN/HI, inspect at
mobile/tablet/desktop widths, check contrast, round-trip JSON export/import,
and print each view with the desired disclosure state. Compare semantics
and evidence counts, not page count. Record results without committing
private chart exports or screenshots. Keep PR open pending owner verification.

### Verified implementation results

Final focused run on the completed code: **26 files passed, 821 tests
passed, 1 existing skipped, 0 failed.** Includes the new contract and
reference-chart acceptance tests, FIX-01, FIX-09, G02, locale inventory,
translation parity, Career components, CareerPage and localization
integration. TypeScript lint (`npm run lint`) and production build
(`npm run build`) passed. Existing ephemeris browser-externalization
and bundle-size warnings remain. Full suite, actual local interactive
responsive/contrast assessment, and the three new PDF artifacts remain
owner verification requirements. No live private chart was sent to an
external tool.
