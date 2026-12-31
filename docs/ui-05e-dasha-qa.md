# UI-05E integration QA

Base: cebf7c4b5399c97f955d6f9fea4fb788a3fc89ba. PR #241 merged at 5997d8eb. Neither TransitTimingSection.tsx nor resources.ts contains neutralStatement.

## State ownership audit
- DashaPage selectDashaViewModel memo depends on analysis and language; baseline hierarchy and transit come from that projection.
- dashPeriodOptions memo refreshes on analysis snapshot; SelectedPeriodSection also receives selectionContextId.
- selectSelectedPeriod reads the selected-period result independently.
- getDashaSelectionContextIdentity prefers state.sourceAnalysisId, otherwise analysis.analysisId. submittedPeriod invalidates on source identity change or typed failure; manual dropdown changes clear it.
- deriveSelectionErrorBanner suppresses duplicate generic errors when a typed failure exists. Report requires READY selection and matching submitted MD/AD/source IDs.
- Timeline receives separate timing projection, keyed by source identity. No wall clock call in DashaTimeline.tsx.
- selectedPeriodProductService.ts is synchronous, stateless synthesis; it cannot own asynchronous publication races. AppController already guards success AND failure with selectionRequestId and currentAnalysisId, increments selectionRequestId on analyze. Do not add a global token to a pure service.

## Gate
Package scripts verify and test:e2e both exist. Tests are authored before any production fixes. No pass is asserted without execution. Separate fix commits only after reproducible failing tests. Browser evidence must identify tested revision, viewport, screenshots and logs.

## Review follow-up
Missing options omit the selector on DashaPage; empty supplied options render selection.empty. Tests distinguish these contracts. Vitest default file isolation is not disabled in vite.config.ts or vitest.standard.config.ts; tests are serial and restore language in finally. Potential localization issue from source audit: selector planet names are supplied raw and typed failure banner prints status tokens. These are not patched in this test-only commit; runtime confirmation required. Optional natal baselines are omitted instead of fake domain objects.
