# UI component catalog

| Screen/component | Structure and dependencies | Important controls and conditional behavior |
| --- | --- | --- |
| `AppShell` | Shell, header/sidebar, router, birth modal, controller state | navigation invokes controller navigation; birth form opens/closes and saves. |
| `HomePage` | birth-context strip/empty state, journey tiles, forecast/festivals cards | Tiles route when chart exists; otherwise open birth form. Continue appears when a stored route is eligible. |
| `BirthFormModal` | profile controls, place autocomplete, date/time/timezone fields, form | submit validates/constructs `BirthDetails`; profile select applies details; delete calls profile service. |
| `OverviewPage` | domain cards, findings, shared reasoning | Career/wealth/reasoning callbacks route without recalculation. |
| `CareerPage` | loading/error/empty boundaries; hero, axes, D10, evidence, conclusion, timing | D10 button navigates with `{varga:'D10'}`; evidence/conclusion open reasoning. |
| `WealthPage` | analogous state boundaries, wealth sections | Evidence/conclusion route to reasoning; financial-facts manager is local persistence UI. |
| `DashaPage` | timing projection state, selected-period section/report, evidence | submit calls MD/AD callback; retry only recomputes projection. |
| `ReasoningPage` | selected domain state and related-view links | switches CAREER/WEALTH presentation and routes to related screens. |
| `ChartWorkspacePage` | stored profile list and comparison slots | open profile callback, set active, assign A/B slots. |
| `RashiForecastCard` | forecast loading/error/result content | period selection, retry counter, expandable detail. |
| `KundaliChart` | chart visualization and local display style | North/South style is component-local state. |

## Main navigation

```mermaid
flowchart LR
  Home -->|birth details| Modal[BirthFormModal]
  Modal -->|valid submit| Analysis[AppController.analyze]
  Analysis --> Overview
  Overview --> Career
  Overview --> Wealth
  Overview --> Reasoning
  Career -->|D10| Divisional
  Career -->|evidence| Reasoning
  Wealth -->|evidence| Reasoning
  Dasha -->|selected MD/AD| Dasha
  Workspace -->|open profile| Modal
```
