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
See implementation record below. No CI/release certification inferred.

## Implementation and acceptance record

Implementation/test candidate: `f845b3508bd9897280bccfcd2266d3b620f6db85`. Audit commit: `508236748bc5e7f00828aa3d72c6b88681638aeb`. The report-only successor of this candidate adds only this record. Remote branch base is the exact main SHA above. The local checkout could not fetch GitHub natively (TLS certificate error); validation ran against the existing source mirror (starting commit `60eeb2d7984fbaabb29a8c7abcc5cbb7e6bd30cd`), synchronized with the subsequent remote main compare via GitHub connector. Fetched changed blobs and all six candidate source/test blobs were hash-verified; this is source-mirror engineering validation, not an exact native Git checkout or exact-merge CI certification.

### Changed files
- `lifeAnalysisMapper.ts`: removes the duplicate Career hierarchy chain; additive exact-source projection reuses normalized timing. No C11/Wealth changes.
- `lifeAnalysisTypes.ts`: optional canonicalDashaProjection; old dashaHierarchy remains optional/deprecated for DTO compatibility.
- `dashaCareerHierarchy.ts`: deprecation comment only; compatibility logic retained.
- `lifeAnalysisMapper.test.tsx`: C4C-001–034; existing actual file is .tsx, not .ts.
- `dashaHierarchyIntegration.test.ts`: real producer reference identity and period ID assertions instead of legacy projection assertions; Wealth and AI/Dasha Timing assertions retained.
- `domainTimingAdapter.test.ts`: inherited E-04B historical-snapshot fixture lacked required natalPromise; corrected test input only, no adapter production change. Additionally corrected the new mapper fixture's domain confidence vocabulary (MODERATE, not C11's MEDIUM). Initial lint caught both; no suppression or baseline rewrite.

### Acceptance coverage
| IDs | Coverage |
|---|---|
| C4C-001–012 | All four canonical directions, null effect, status, governing/dominant levels, refinements, concurrent challenge, relationship, diagnostics and rationale, exact per-period normalized data, actual mapper MIXED ledger occurrences distinct from C9 output IDs, absent optional PD and diagnostic metadata. |
| C4C-013–018 | Legacy contradiction, C9 absent with legacy present, conflicting/duplicate legacy records, legacy absent, incomplete hierarchy, same planet with different level/period identities. |
| C4C-019–024 | C11 agrees/disagrees with C9; C11 absence; confidence, independent direction and strength, presentation, badge unchanged. |
| C4C-025–030 | Exact existing Wealth synthesis, missing data, dimension effects, C9/evidence perturbation isolation, four shared Wealth utility calls. |
| C4C-031–034 | Historical DTO shape preserved, missing direction unavailable, Wealth snapshot shape readable, old hierarchy not promoted to canonical. |

Three negative tests (C4C-005, 013, 014) spy on resolveDashaHierarchy, combineTimingHierarchy and synthesizeCareerDashaHierarchy with empty Wealth periods, and confirm zero calls, no legacy hierarchy, exact period identity or no period as appropriate. Tests C4C-012, 015–017, 034 reuse the same no-resolution guard. No production resolver, canonical mapper or AI code changes.

### Final candidate commands and results (local source mirror)
| Command | Result |
|---|---|
| `npx vitest run src/product/life-analysis/lifeAnalysisMapper.test.tsx src/domain/interpretation/domainTimingAdapter.test.ts --silent --maxWorkers 2` | 2 files passed; 98 tests passed (includes 46 mapper tests and 52 adapter tests). 19.60s. |
| `npx vitest run src/product/life-analysis src/domain/interpretation/domainTimingAdapter.test.ts src/product/dasha-timing src/domain/wealth --silent --maxWorkers 2` | 23 files passed; 602 passed, 1 pre-existing skipped, 0 failed. 78.11s. Contains the mapper, Life Analysis, adapter, Dasha Timing and Wealth requested suites. Counts overlap with focused run; do not sum. |
| `npm run lint` | Passed (tsc --noEmit; exit 0) after both fixture corrections. |
| `npm run build` | Passed (2,829 modules; 33.42s; existing Vite externalization/chunk warnings). |
| `git diff --check` | Passed for local synchronized source; connector compare confirms only the documented candidate files changed. |
| `npm test` | Not run here: previous root-suite execution was blocked on potential external geocoding of chart/location data. Owner local verification required; no full-suite pass claimed. |
| CI, server, Browser Acceptance, Gate-0 | Not executed or asserted. |

Earlier intermediate focused mapper run: 46/46; intermediate combined regression 602 passed/1 skipped; intermediate build passed. Initial TypeScript run failed on the two fixture type errors identified above; final checks supersede it.

Static protection: unchanged blobs for dashaHierarchyUtils.ts `c92a1093569fb93a862a1acd3bf010b46405a8b9`, dashaWealthHierarchy.ts `0f60fd94ac45356c7d24d54971d2b3244d15308c`, aiContextFactory.ts `ae1851d74fd0ad3ce430619e9df7dfd814207d75`, buildDashaTimingViewModel.ts `54bbe47cc0a584589740bd1c439be81e0db98a29`. No Wealth, C9, C11, AI production, selected-period or Dasha page source changed. The original 17-item E-04F checklist remains outstanding.

**Engineering:** targeted suites, type check, build and diff passed on source mirror; exact checkout/full root verification pending owner. **Domain approval:** no new methodology asserted. **Release certification:** not granted. Draft PR #245 remains open; E-04D/E/F and E-06 remain separate.
