# CoreAstro UI Redesign — Migration Plan

**Repository:** `bhumanyu/coreAsstroG3`  
**Base branch:** `main`  
**UI branch:** `feat/ui-redesign-v2`  
**Baseline commit:** `dc9a3d663357ddca4bfdcc7886ba42158d62ebc8`  
**Status:** Planning only; no UI implementation changes included in this commit.

## 1. Branching and change isolation

- All redesign work is isolated to `feat/ui-redesign-v2`.
- The branch was created directly from `main` at the baseline SHA above.
- Do not work on, rebase, reset, or push to existing feature branches for this redesign.
- Do not merge the UI branch until milestone PRs have passed review and regression checks.
- Prefer small PRs from this branch into `main`, or a staged integration strategy approved by the repository owner.
- Keep backend/domain/engine changes out of UI redesign PRs.

## 2. Migration guardrails

1. Preserve `AppPage` route identifiers and legacy page mappings.
2. Preserve `AppController`, `AppState`, birth context, analysis lifecycle and selection flows.
3. Preserve all API/DTO and view-model contracts.
4. Do not add domain calculations or astrology rules to React components.
5. Preserve loading, error, unavailable, partial and retry states.
6. Preserve English/Hindi localization keys and behavior.
7. Preserve theme preference persistence under `coreastro_theme` unless a deliberate compatibility migration is reviewed.
8. Preserve chart export/import/share behavior.
9. Keep `ProductPageRouter.tsx` as a wiring layer; its source comment explicitly says not to expand it.
10. Use current Vitest and Playwright coverage as a regression baseline; add visual/accessibility tests as needed.

## 3. Proposed milestones and PR boundaries

### UI-00 — Audit baseline and design specification
**Deliverables:** `UI_SCREEN_INVENTORY.md`, `DESIGN_SYSTEM_SPEC.md`, `UI_MIGRATION_PLAN.md`.  
**Acceptance:** Routes and major components mapped; current theme/navigation behavior documented; no application code changed.

### UI-01 — Design tokens and shared primitives
**Scope:** Semantic CSS variables for both themes, typography, spacing, elevation, focus states, buttons, cards, form controls, dialogs, badges, tabs, empty/loading/error states.  
**Acceptance:** Existing UI remains functional; tokens render correctly in both themes; shared primitive tests pass; no feature calculation changes.

The semantic success, warning, and danger tokens are adopted in migrated files. The remaining roughly 35 files that still use emerald, amber, or rose status utilities are deferred to a follow-up sweep.

### UI-02 — Responsive application shell and navigation
**Scope:** Header, sidebar/drawer, active navigation, profile selector, breadcrumbs, global action area, footer.  
**Acceptance:** Every current route remains reachable; legacy mappings continue to work; keyboard and mobile navigation tested; birth-profile editing, language and theme controls remain functional.

### UI-03 — Homepage / Overview
**Scope:** Personalized home dashboard, chart snapshot, current Dasha summary, quick links, Daily Snapshot, Panchang, Rashi forecast and festivals/holidays.  
**Acceptance:** Existing home content and empty/loading/error states are retained; data is sourced from existing calculations/services; no fabricated values.

### UI-04 — Chart and calculation modules
**Scope:** Kundli, planetary facts/strengths, dignity, yoga, divisional charts, Nakshatra and relationships.  
**Acceptance:** Chart values and interactions match baseline; chart accessibility and responsive behavior tested; existing research routes remain reachable.

### UI-05 — Timing and transit modules
**Scope:** Dasha hierarchy, Dasha timeline, selected period, transit analysis and timing views.  
**Acceptance:** Period selection, boundaries, retry/error handling and existing Dasha regression tests pass; presentation-only changes.

### UI-06 — Career, Wealth and life analysis
**Scope:** Career, Wealth and Overview/life analysis journeys.  
**Acceptance:** Existing view models and canonical analysis remain the only data authority; no new scoring/calculation logic; all qualification, risk and limitation semantics preserved.

### UI-07 — Reports, AI and reasoning
**Scope:** Full natal report, AI explanation, reasoning, evidence details and predictive report presentation.  
**Acceptance:** User-facing interpretation is primary where the existing product contract supports it; technical evidence remains accessible; confidence/completeness labels are grounded in existing typed data.

### UI-08 — Research workspace and validation
**Scope:** Research tools, Golden Vector Test Suite, calculation views and advanced presentation mode.  
**Acceptance:** Technical workflows remain available and readable; no test tools or diagnostics removed.

### UI-09 — Responsive, accessibility and release hardening
**Scope:** Cross-route visual QA, mobile/tablet, keyboard, contrast, reduced motion, performance and regression.  
**Acceptance:** All routes checked at agreed viewport sizes; `npm run verify`, E2E and release gates pass or deviations are documented.

## 4. Suggested implementation order

1. Capture baseline screenshots and test results on `main`.
2. Establish semantic tokens without changing feature markup broadly.
3. Build and test reusable primitives.
4. Replace the global shell/navigation.
5. Redesign the homepage to establish visual language.
6. Migrate modules in coherent feature groups.
7. Complete advanced reports and research views.
8. Perform responsive/accessibility and full regression pass.

Do not attempt a one-shot rewrite of all components. Use a strangler-style migration: replace presentation boundaries incrementally while retaining feature contracts and old behavior until parity is demonstrated.

## 5. Validation commands

Run from the repository root:
- `npm run lint`
- `npm test`
- `npm run build`
- `npm run verify`
- `npm run test:e2e` (full browser journey)
- `npm run verify:release` when release-gate context is available

Use targeted tests during each PR, then the full suite at milestone boundaries. Record baseline and post-change outcomes.

## 6. Required test coverage additions

- Theme token coverage in light and dark mode.
- Route reachability for every `AppPage`.
- Navigation behavior at desktop, tablet and mobile sizes.
- Birth profile dialog open/save/cancel and validation.
- English/Hindi layout and overflow.
- Chart rendering parity using deterministic fixtures.
- Dasha period selection and selected-period report parity.
- Career/Wealth status semantics and evidence disclosure.
- Empty/loading/error/unavailable states.
- Keyboard navigation, focus management and reduced-motion behavior.

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Large component surface | Migrate by route/feature and reuse shared primitives |
| Existing dark Tailwind classes and CSS overrides | Introduce semantic tokens gradually; avoid deleting compatibility overrides before coverage |
| Route regressions | Preserve route IDs and add route reachability tests |
| Chart rendering regressions | Keep chart calculation/rendering inputs stable; add visual and data parity checks |
| Localization overflow | Test English and Hindi at all target widths |
| Hidden engine changes | Keep UI PRs presentation-only and review changed paths for domain/engine leakage |
| Print layout differs from screen layout | Treat print-specific behavior as a separate requirement and test explicitly |

## 8. Completion criteria

The redesign is complete only when:
- every existing route and feature remains available or has an explicitly approved replacement;
- desktop, tablet and mobile layouts are coherent;
- light and dark themes are consistent;
- beginner and advanced information depths are usable;
- computed facts, interpretations, predictions and evidence are distinguishable;
- all existing API/domain/engine contracts remain intact;
- standard tests, build, E2E and relevant release gates pass;
- the final migration and known deviations are documented.

## 9. Immediate next task

Before UI-01, run the application from the baseline branch and capture a route-by-route screenshot set at desktop and mobile sizes. Use that as the visual regression baseline and complete the audit limitations listed in `UI_SCREEN_INVENTORY.md`.
