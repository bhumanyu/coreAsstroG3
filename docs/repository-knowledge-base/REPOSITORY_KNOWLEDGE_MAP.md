# CoreAstroG3 implementation knowledge map

## Start here

- [Product and repository overview](01-repository-and-product.md)
- [Architecture and data flow](02-architecture-and-data-flow.md)
- [Feature-to-code map](feature-to-code-map.md)
- [UI catalog](ui-component-catalog.md) and [interaction matrix](ui-interaction-matrix.md)
- [Business logic catalog](business-logic-catalog.md) and [calculation map](calculation-dependency-map.md)
- [Career](career-execution-flow.md), [wealth](wealth-execution-flow.md), and [Dasha](dasha-execution-flow.md) deep dives
- [AI execution flow](ai-explanation-execution-flow.md)
- [Data contracts](data-contract-map.md) and [module dependencies](module-dependency-map.md)
- [Developer impact guide](developer-change-impact-guide.md) and [onboarding](developer-onboarding.md)

## Functional directory

| Need | Begin with |
| --- | --- |
| Change chart input/calculation | `BirthFormModal` → `AppController` → `ProductAnalysisService` → `calculateHoroscope` |
| Change a user view | route → `ProductPageRouter` → page/component → adjacent test |
| Change career/wealth output | domain interpreter → evidence/conclusion → mapper → page |
| Change Dasha behavior | `calculateVimshottari` → temporal state/timing builder → controller/page |
| Change AI | context → request → router/provider → result panel |
| Change persistence | chart-profile storage/service → birth form/workspace |

## Evidence and coverage

Read [documentation gap analysis](documentation-gap-analysis.md) for scope limits, and [operations/risk record](05-operations-and-risks.md) for executed command results. The knowledge base maps authoritative execution boundaries and user-facing paths; it does not claim every exported helper was traced or runtime-validated.
