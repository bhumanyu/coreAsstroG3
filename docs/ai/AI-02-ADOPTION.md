# AI-02 Adoption Policy

The task policy is server-owned. A caller's requested mode is a preference only:
it cannot disable enforcement for an `ENFORCE` task or enable AI-02 for a
`LOCAL_LEGACY` task.

| Task | Policy | Rationale |
| --- | --- | --- |
| `CAREER_ANALYSIS` | `ENFORCE` | Claims must resolve to the canonical C11 conclusion or its referenced findings and evidence. |
| `WEALTH_ANALYSIS` | `ENFORCE` | Claims must resolve to the canonical CW-05 conclusion or its referenced findings and evidence. |
| `CHART_SYNTHESIS` | `ENFORCE` | Claims must resolve to the deterministic life-analysis synthesis and its referenced findings and evidence. |
| `LIFE_ANALYSIS_EXPLANATION` | `ENFORCE` | This explanation is grounded in the deterministic life-analysis synthesis and its referenced findings and evidence. |
| `DASHA_ANALYSIS` | `LOCAL_LEGACY` | There is no task-specific canonical conclusion target or complete reference-only claim mapping yet. |
| `LIFE_THEME_ANALYSIS` | `LOCAL_LEGACY` | Life-theme output has no canonical conclusion target or complete reference-only claim mapping yet. |
| `SELECTED_PERIOD_ANALYSIS` | `LOCAL_LEGACY` | Period references are available, but the task has no canonical conclusion target and its claim mapping is not adopted. |
| `GENERAL_QUERY` | `LOCAL_LEGACY` | Free-form questions do not have a stable task-specific conclusion target or claim catalog. |

Enforced tasks require recorded analysis provenance for both the producing rule
version and interpretation policy version. Missing provenance or deployment
support fails closed; the service does not silently fall back to legacy mode.
Every newly computed `ProductAnalysisService` run records the active
interpretation policy version, including runs created from a supplied context
or a partial version configuration. This does not backfill or rewrite stored
historical analyses; missing provenance on those analyses continues to fail
closed.

## Remote execution boundary

Remote-provider substitution is never permitted. `REMOTE_PRIMARY` is treated
as a local-execution request for both enforced and `LOCAL_LEGACY` tasks. A
generic `runAiExplanation` call cannot execute a remote provider, including
when passed `REMOTE_ONLY`.

Remote execution for an enforced task is available only through the server-side
`executeAi03Explanation` flow. That flow requires a server-approved
`preferredProviderId`, pins execution to that provider with `REMOTE_ONLY`, and
disables fallback; another eligible provider or a local provider is never a
substitute. `REMOTE_ONLY` remains rejected for `LOCAL_LEGACY` tasks before
provider invocation.
