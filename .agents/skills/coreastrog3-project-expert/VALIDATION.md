# Validation report
Static author-side walkthrough, not a fresh agent eval. Source baseline 22b91f0c8ce623437f39aacc5a87fb9497b54c06. Expected and walkthrough answers below are navigation checks; no application tests run.

| Scenario / expected | Walkthrough answer and source | Assessment / missing |
|---|---|---|
| Career complete flow | career.md -> CareerDomainInterpreterV2 -> natal/foundation/expression/Dasha/D10/C11/evidence/mapper | mapped; lower-level rules not audited |
| Dasha authority | dasha.md -> engine/dasha/vimshottari.ts calculateVimshottari, 365.25 | static source match |
| Selected period | dasha.md -> AppController retained snapshot -> selectPeriodForRun, separate result | static boundary match; runtime untested |
| Wealth conclusion | wealth.md -> WealthDomainInterpreterV2 and producer/conclusion utilities | boundary match; exact weights unknown |
| AI grounding | ai-explanations.md -> aiExplanationService, projected evidence, structured validation | documented match; full provider audit pending |
| Dashboard navigation | ui-functionality.md -> HomePage, AppShell, controller/router, chart guard | KB match; browser untested |
| Safe rule change | workflows.md -> trace production, preserve evidence and conventions, focused tests | procedure present; execution untested |
| ProductAnalysisService tests | workflows.md and dasha.md -> npm run test:pba10, service/mapper/selection/AI/Dasha tests, lint | package script verified; no run |

Fresh-session discovery, automatic activation, independent agent responses and runtime test outcomes: NOT RUN. To validate, start a fresh Codex session for each prompt, record actual response and source paths, compare against expected behavior, note missing information, and test an unrelated task for nonactivation. Do not count this walkthrough as eight passing agent evaluations.
