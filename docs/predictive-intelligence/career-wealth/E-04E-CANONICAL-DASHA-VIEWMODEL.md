# CW-01E-04E — Canonical Dasha Timing view model

## Phase 0 — source audit recorded before production edits

Base: E-04D review-hardening PR #249 merged on main at `9fd18c3f14b0062659e47777cd73068dc784316d` (confirmed GitHub PR metadata). No new C9/C11/Wealth calculation is authorized.

| Consumer / caller | Baseline behavior | Migration disposition |
|---|---|---|
| buildDashaTimingViewModel | Resolves normalized timing, then independently indexes Career timingActivations and calls synthesizeCareerDashaHierarchy. | Migrate: remove duplicate Career verdict entirely; use supplied E-04B object by reference. |
| AppController.buildProjection (analyze + retry) | Reads retained pipelineState.analysis.careerDetail.timing and wealthDetail.timing; temporal state from same snapshot. | Migrate: also forward canonicalDashaProjection; existing request tokens, error isolation, retry and selection behavior remain unchanged. |
| DashaTimingViewModel.careerHierarchy | Legacy DashaCareerHierarchySynthesis. | Compatibility retained for historical snapshots, never emitted by new builder. |
| DashaTimingPage → DashaDomainActivation → CareerTimingCard | Passes legacy careerHierarchy. Card also hard-codes roles by level. | Migrate canonical input forwarding and read existing canonical values (minimal display binding, no redesign). Historical DTO remains readable; no new legacy resolution. |
| DashaPage / ProductPageRouter | Main page reads ProductAnalysis Career activation; passes DashaTimingViewModel to timeline. | Already canonical via E-04D; no selection lifecycle or UI redesign. |
| lifeAnalysisMapper | E-04C emits canonicalDashaProjection, preserves exact C9, normalized timing and separate C11. | Already canonical; unchanged. |
| careerHierarchyPresentation, CareerInsights, CareerDashaSection, CareerPeriodPredictions | Separate ProductAnalysis hierarchy assessment path, not the legacy field. | Already canonical; unchanged. |
| dashaCareerHierarchy.ts and AI context | Compatibility function and tests remain, AI has legacy consumers. | Compatibility retained; E-06 owns AI migration. |
| dashaHierarchyIntegration.test.ts | Old Dasha Timing expectation requires legacy hierarchy; Life Analysis already checks canonical. AI has separate compatibility assertions. | Update only Career Timing assertions; retain Wealth and AI assertions. |
| dashaHierarchyUtils.test.ts | Local variable careerHierarchy for historical Life Analysis/AI projection; not a DashaTimingViewModel reader. | Compatibility tests retained; no shared resolver modification. |

Search: repository-wide references to careerHierarchy, synthesizeCareerDashaHierarchy and buildDashaTimingViewModel inspected. No unclassified production reader of the DashaTimingViewModel.careerHierarchy property. Wealth timing normalization, evidence collection, indexDashaPeriodActivations and synthesizeWealthDashaHierarchy remain unchanged. Existing Wealth behavior: only when a DomainInterpretation with periodTimingActivations supplies all three indexed levels, emit the four-dimension hierarchy; a precomputed WealthTimingProduct does not reconstruct it.

Canonical projection owns scope, canonical analysis (levels, original IDs/parent IDs/intervals, planet/role/direction/effect/strength, assessments, coverage, diagnostics, reason, evidence and provenance; hierarchy resolution, governing/dominant levels, refinements and concurrent challenge), timing (actual emitted occurrence IDs vs canonical record IDs and missing-PD metadata), and separate optional C11 reference. No reconstruction from legacy effects or evidence IDs.

Both test:temporal-validation and test:pba10 scripts exist in package.json.
