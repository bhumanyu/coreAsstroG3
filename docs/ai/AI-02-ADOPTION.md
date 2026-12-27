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
The current interpretation policy version is recorded with each newly created
product analysis and is not supplied by UI callers.
