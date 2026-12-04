# CW-04 — Current Career Authority Map

**Contract:** CW-00 v1.1.0  
**Repository base SHA inspected:** `8984f484d5c1ecdfbab055c1a7ac1d64b6d121520`  
**CW-00 declared source baseline:** `6cab11600c1809be86f5db8767b762697ed8bb55`  
**Scope:** Career synthesis authority and handoff only. This is not predictive validation or owner approval.

## Finding

The migration is substantially present in the inspected tree. `interpretCareerV2` already publishes the canonical C11 result as the Career conclusion authority and retains `careerFinalSynthesis` as a compatibility artifact. The foundation builder is in the production interpreter path; the older claim that `CanonicalCareerOrchestrator` is entirely outside production is stale. No C11 semantic rewrite or calculation change is needed for the current authority boundary.

The CW-00 declared SHA predates the inspected repository SHA. Findings below describe `8984f484…`; they must not be attributed to `6cab116…` without inspecting that revision independently.

## Production dependency path

```text
interpretCareerV2
  ├─ buildCareerNatalAnalysis
  │    └─ canonical natal aggregate (C4–C7 input to C11)
  ├─ buildCanonicalCareerFoundation (reuses precomputed structural/relevance/condition)
  │    └─ graph facts → astro graph → house networks → patterns
  │         → CanonicalCareerOrchestrator → resolved mechanisms/refinements
  │              └─ Career expression resolver/adapter (C8)
  ├─ buildCareerDashaAnalysis (canonical Career C9)
  ├─ buildCareerD10Analysis (canonical D10 qualification, C10)
  ├─ preliminary buildCareerFinalAnalysis (evidence-reference validation dependency)
  ├─ mapCanonicalCareerEvidence (canonical evidence/identity assembly)
  ├─ canonical timing synthesis (existing intervals; no C11 interval calculation)
  └─ final buildCareerFinalAnalysis(natal, expression, dasha, d10, timing)
       ├─ canonicalCareerFinalSynthesis
       ├─ DomainConclusion strength/confidence/statement adapter
       └─ downstream projections (not alternate synthesis authorities)
```

The frozen `CareerFinalSynthesisIntegrationInput` is adapter-only and receives `CareerNatalAnalysis`, `CareerExpressionAnalysis`, `CareerDashaCanonicalAnalysis`, `CareerD10CanonicalAnalysis`, and optional canonical timing. C4–C7 are handed off in the natal aggregate; C8–C10 are handed off as existing canonical analysis objects. The final C11 call receives the same analysis objects used by the interpreter; it does not reconstruct the Dasha hierarchy. A preliminary C11 pass exists to supply canonical evidence IDs to the evidence mapper, followed by the final pass after timing synthesis.

The builder's orchestration is a composition/input producer, not a second final Career conclusion. Its C4–C8 outputs flow through existing adapters into C11. This map does not assert that every mechanism produces an accepted/non-empty result for every chart.

## Authority and consumer inventory

| Surface | Current source/use | Authority assessment |
|---|---|---|
| `interpretCareerV2` return `conclusion` | Adapted from final C11 `finalStrength`, `confidence`, and `statement` | C11-authoritative; public `DomainInterpretation` return type is preserved. |
| `conclusionData.canonicalCareerFinalSynthesis` | Final `buildCareerFinalAnalysis` result | Sole final Career synthesis authority on this path. |
| `conclusionData.careerFinalSynthesis` | Legacy `synthesizeCareerFinal`, generated after C11 | Compatibility-only. It must not be merged into, used to change, or used as fallback for C11. |
| `productAnalysisMapper.ts` | Reads canonical Career confidence metadata and maps the canonical foundation; Career conclusion display is sourced through the life-analysis view model | No direct legacy C11 status/direction/strength selection found. |
| `lifeAnalysisMapper.ts` | Carries both legacy `finalSynthesis` and `canonicalFinalSynthesis` fields | Projection-only. Retaining the legacy field is compatibility; consumers must select the canonical field for Career conclusions. |
| `careerIntelligenceProjection.ts` | Reads only `canonicalCareerFinalSynthesis`; explicit missing/invalid result returns `undefined` | Canonical-only; no legacy fallback. |
| `aiContextFactory.ts` | Before CW-04 isolation, projected legacy Career `finalSynthesis` alongside canonical `canonicalC11` | Legacy leakage removed in this change: Career AI context now gets only the canonical C11 conclusion field. Wealth's separate `finalSynthesis` projection is unchanged. |
| Golden acceptance harness | Canonical domain baseline reads C11; AI parity adapters previously fell back to legacy Career `finalSynthesis` when `canonicalC11` was missing | Career fallback removed; Wealth fallback remains isolated to Wealth. |
| `scripts/captureGoldenBaseline.ts` | Captures `canonicalCareerFinalSynthesis` | Canonical baseline source. |

No evidence was found that the life-analysis legacy field is used to calculate or mutate a conclusion. It remains a compatibility projection, not an accepted source for Career final authority.

## Handoff constraints

- **C4–C8:** Existing producers and adapters are reused. C4 MIXED split occurrences share semantic `identityKey` and retain distinct occurrence IDs; the canonical evidence mapper preserves MIXED splits and does not collapse distinct occurrences.
- **C9:** The existing canonical Career Dasha hierarchy is handed to C11. Career and Wealth Dasha analyses remain separate. No hierarchy is rebuilt in C11.
- **C10:** Existing D10 qualification is passed through as refinement/qualification. D10 does not establish D1 promise; missing D10 is unavailable/insufficient, not negative.
- **Timing/transit:** Existing timing intervals are handed to C11. Transit is a timing modifier; it cannot change natal direction or strength. No interval recalculation or interpolation is part of this migration.
- **Evidence:** Semantic identity, occurrence/source provenance, and rule identity remain distinct. No new source, root, rule, or occurrence IDs are authorized.
- **CW-03:** `hasChallengingRelationship` remains non-operative. No adverse-edge taxonomy or semantics are added by CW-04.

## Verification sources

The inspected tree already contains:

- all C11-INV-01 through C11-INV-12 tests in the C11 unit suite;
- production tests that pin `DomainConclusion` to C11 and allow documented legacy parity differences;
- identity/dedup and MIXED-occurrence tests in the canonical evidence mapper;
- a golden acceptance baseline and G01–G21 fixtures;
- the exact neutral-MD regression in `dashaHierarchy.test.ts`: non-activating MD + challenging AD + supportive PD resolves to `CHALLENGES`, AD dominant.

See the [migration plan](CW-04-MIGRATION-PLAN.md) and [validation report](CW-04-VALIDATION-REPORT.md) for phase status and limitations.
