# CW-01E-04C — Career hierarchy and Life Analysis

Base: `edb5dc58f70894136d9d84c9e5acbb6aa1bfdb82` (main, merged PR #243 and #244). Scope: consumer projection only.

## Phase 0 — source audit (before implementation)

| Caller / export | Classification and disposition |
|---|---|
| lifeAnalysisMapper.ts | Existing duplicate Career path (legacy timingActivations → index → synthesize → combine). Canonical-path target; remove the entire Career chain. |
| buildDashaTimingViewModel.ts (around 397–407) | Compatibility: reads legacy DomainInterpretation.timingActivations, indexes three levels, synthesizes effect-only hierarchy independently of normalized timing. E-04E only; leave untouched. |
| aiContextFactory.ts::buildCareerFact | Compatibility: synthesizes from normalized period effects/IDs if three periods available; loses canonical relationship/refinements. E-06 only; leave untouched. |
| life-analysis/index.ts | Public re-export of synthesizeCareerDashaHierarchy; retain for compatibility. |
| dashaCareerHierarchy.test.ts | Direct tests for compatibility function; retain. |
| dashaHierarchyUtils.test.ts | Unused direct import (dead import); integration tests exercise mapper/AI. Retain generic utility tests; no change to compatibility helper. |
| dashaHierarchyIntegration.test.ts | Indirect integration consumer through Life Analysis, Timing VM and AI; align only Life Analysis assertions. |
| dashaHierarchyTypes.ts / DashaCareerHierarchySynthesis | Legacy shape requires all three CareerTimingActivation records and does not carry canonical period identity, independent direction, semantic status, assessment, full hierarchy provenance or occurrence distinction. Dasha Timing DTO/card and AI remain compatibility consumers. |
| dashaCareerHierarchy.ts private buildCareerSummary | Internal to retained compatibility function. |

The legacy type cannot represent all canonical states without reinterpretation. Reuse the existing E-04B `CareerDashaProductProjection` as an additive optional Life Analysis field `canonicalDashaProjection`, holding the exact C9 object (including its optional hierarchy) and existing normalized timing projection. C11 remains separately referenced by the existing canonicalFinalSynthesis and badge/presentation fields. Keep legacy dashaHierarchy optional for historical DTO readers but stop generating it on the new path. Missing canonical input yields no canonical projection; missing canonical hierarchy stays missing, never reconstructed. Missing PD remains absent in timing, while its original C9 unavailable slot and diagnostic metadata remain in canonical source.

Shared dashaHierarchyUtils.ts (formatEffectLabel, indexDashaPeriodActivations, combineTimingHierarchy, buildHierarchyEvidence) and dashaWealthHierarchy.ts remain untouched; Wealth uses those helpers. C11 badge remains exactly `currentDashaEffect: c11?.dashaEffect ?? 'UNAVAILABLE'`. No changed C11 presentation, conclusion, or confidence.

Historical overallEffect remains read by Dasha Timing and AI compatibility paths; productAnalysisMapper reads canonical C9 overallEffect and C11-derived currentDashaEffect, not a new verdict. Historical CW-09 fields outside this path are not migrated. No selected-period, UI, AI, snapshot/export, hierarchy, evidence qualification or astrology changes.

## Verification
Pending implementation and owner acceptance. No CI/release certification inferred.
