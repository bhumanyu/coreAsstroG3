# UI interaction matrix

| Screen | Element | Handler | State/action | Target/result | Status |
| --- | --- | --- | --- | --- | --- |
| Home | Journey tile | inline `onClick` | route or `onOpenBirthForm` | target page or modal | Code-traced |
| Birth form | Submit | `handleSubmit` | invokes `onSave(BirthDetails)` | controller analysis | Code-traced/tests |
| Birth form | Place row | `handleSelectPlace` | applies coordinates/timezone candidate | form fields update | Code-traced |
| Birth form | Saved profile/delete | `applyBirthDetails` / `handleDeleteProfile` | local profile read/delete | fields/profile store update | Code-traced/tests |
| Overview | Career/wealth cards | `onOpen` | `onNavigate` | career/wealth | Tests assert navigation |
| Career | D10 link | `onOpenD10Chart` | navigation callback | divisional D10 | Code-traced |
| Career/wealth | Evidence/conclusion link | `onOpenReasoning` | navigation callback | reasoning | Component/page tests |
| Dasha | Period submit | `handleSelectPeriod` | calls `onSelectPeriod` with canonical IDs | selected synthesis | Code-traced/tests |
| Dasha | Retry timing | inline callback | `retryDashaTiming` | projection-only retry | Code-traced |
| Reasoning | domain buttons | `handleSelectDomain` | page-local domain selection | evidence pane changes | Code-traced |
| Workspace | Open/active/compare | inline callbacks | profile service/slot state | profile action | Code-traced/tests |
| Forecast | period/retry/expand | local setters | component-local request/UI state | forecast update/detail | Code-traced |

```mermaid
flowchart TD
  D[DashaPage] --> S[SelectedPeriodSection]
  S -->|MD/AD ids| C[AppController.selectPeriod]
  C --> P[ProductAnalysisService.selectPeriodForRun]
  P --> R[SelectedPeriodReport]
  R -->|details toggle| R
```

```mermaid
flowchart TD
  W[ChartWorkspacePage] --> L[ChartProfileService.list]
  W --> O[onOpenProfile]
  W --> A[setActive]
  W --> B[assignSlot A/B]
  O --> F[Birth form applies profile details]
  A --> LS[(localStorage)]
```
