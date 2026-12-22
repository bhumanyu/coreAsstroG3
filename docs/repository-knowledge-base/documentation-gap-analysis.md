# Documentation gap analysis

## Method

**VERIFIED:** The six first-pass documents were read against the current branch. The application contains 1,000+ TypeScript/TSX source files across `engine`, `domain`, `product`, `components`, `ai`, and `app`; the first pass describes their boundaries but not their feature-level handoffs.

| Gap | Related sources | Importance | Second-pass documentation | Verification approach |
| --- | --- | --- | --- | --- |
| Feature-to-code traceability | `AppShell`, `AppController`, pages, product service | High | `feature-to-code-map.md` | Trace props/callbacks to controller/service and tests. |
| Component and control inventory | `pages/`, `components/` | High | UI catalog and interaction matrix | Inspect JSX, props, and event handlers; label code-traced. |
| Career/wealth pipeline detail | `domain/career`, `domain/wealth`, product life analysis | High | Separate execution flows | Follow domain interpreter calls and product mapping. |
| Dasha selection and isolation | `engine/dasha`, `product/dasha-timing`, controller/page | High | Dasha execution flow | Trace selected IDs through controller and view model. |
| AI grounding and deployment boundary | `ai/product`, `ai/routing`, `ai/server` | High | AI execution flow | Follow `runAiExplanation` and server composition. |
| Contracts and ownership | `types.ts`, `AppState`, product types | High | Data-contract map | Inspect interfaces and write sites. |
| Change-entry guidance | configuration, routes, services, tests | Medium | Impact guide and onboarding | Cross-reference verified source names. |
| Export-level function inventory | hundreds of engine/domain exports | Medium | Catalog of authoritative execution functions, not a claim of every export | Confirm actual runtime callers before listing as active. |

## Remaining boundary

**UNKNOWN:** A browser runtime could not reach the local Vite server during the first pass, and the full Vitest command stalled on Windows fork cleanup. Interaction entries below are therefore **code-traced**, except where an existing test directly proves callback behavior. This pass does not assert a full interactive runtime sweep.

## Coverage report

| Area | Coverage reached | Remaining unknown |
| --- | --- | --- |
| Application entry, routing, controller, aggregate state | Execution boundaries and consumer pages mapped | Runtime behavior in a real browser session |
| Birth/chart/dashboard/profile/forecast features | UI callbacks, services, storage or Worker boundaries mapped | Deployed forecast endpoint and production configuration |
| Career, wealth, Dasha | Production interpreter/timing entry points and high-level authoritative paths mapped | Every lower-level rule export and independent astrology validation |
| AI | Context, structured request, router, provider boundary, response grounding mapped | Deployed trusted proxy/remote provider configuration |
| Tests/operations | Scripts and observed type-check/test constraints documented | Full green test execution under required Node 22/Windows worker conditions |
