# Developer change-impact guide

| Change | Primary verified files | Preserve / verify |
| --- | --- | --- |
| Add a page or navigation item | `app/routing/routes.ts`, `ProductPageRouter.tsx`, navigation constants, page test | route guard, canonical/alias behavior, lazy-loading boundary where relevant |
| Add dashboard tile | `components/home/HomePage.tsx` | no-chart behavior must open form rather than route; add component test |
| Change birth validation | `core/validation/birthDetailsValidation.ts`, `BirthFormModal.tsx` | manual coordinates/timezone handling, profile compatibility, form tests |
| Change chart calculation | `engine/astroEngine.ts`, ephemeris adapter | await adapter readiness; run engine/reference/Dasha tests |
| Change career or wealth reasoning | corresponding `DomainInterpreterV2`, evidence/conclusion modules | evidence identity/provenance, canonical career C11 boundary, golden/integration tests |
| Change Dasha logic | `engine/dasha/vimshottari.ts`, temporal resolver, timing builder | 365.25-day convention, tiling, selection state and hierarchy tests |
| Change AI explanations | AI context/request/service/router/panel | structured schema, evidence grounding, server-only credential boundary |
| Add an interpretation rule | appropriate domain rule/evidence module | produce stable evidence ID/provenance and extend domain tests |
| Add a report section | `FullNatalReportView` or relevant product section | source data ownership, loading/error/empty state, report tests |
| Change profiles | chart-profile service/storage, workspace/birth form | versioned schema, corruption/import behavior, local storage tests |
| Fix UI rendering | page/component and nearest `*.test.tsx` | callback contracts and route navigation tests |

Run at least `npm run lint` plus focused tests. For broad changes, use the package scripts described in onboarding. Do not treat a stalled full Vitest run in the current Windows environment as a passing suite.
