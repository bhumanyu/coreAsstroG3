# CW-01E — Career Dasha consumer convergence

## Stage E-01 candidate (manual acceptance pending)

- Fresh main: `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0` (merged PR #228 and subsequent main changes, 16-file delta from earlier local mirror fetched and blob-verified).
- Branch: `feat/cw-01e-career-dasha-consumer-convergence`.
- E-01 implementation/test candidate: `53509fabd8816416d44053686ce788bc66942305`; local mirror commit `9ab0a63930aa8efb4fe1176865970b6cb5cd1b4c`; changed blobs match published records.
- Owner instruction: ignore local/CI execution; owner reports local checks passed and requests PR development. This supersedes the previous development prerequisite for starting this branch, not the release-certification gate. Prior observed exact-merge CI 52731979720 failed Gate-0 parity/certification and Browser Acceptance 52731979721 was in progress. No new remote verification or local test/lint/build execution requested/performed. No receipt ID or domain approval asserted.
- E-01 code authored; acceptance pending owner execution of its tests. E-02 inventory prepared; its production migration and E-03–07 are not implemented. Ordered per-stage gate retained. Do not merge this draft as a completed CW-01E.

## E-01 call-site migration matrix

| Caller | Previous | Candidate |
|---|---|---|
| `CareerDomainInterpreterV2::interpretCareerV2` | Flattened C9 into effect-only MD/AD/PD and passed to a second hierarchy resolver. | Pass same canonical analysis object later stored in internalArtifacts and passed to C11; no effect-only input. |
| `careerReasoningHierarchy::evaluateCareerReasoningHierarchy` | Resolve effect-only levels with or without compatibility flag. | Own-property canonical input chooses read-only `projectCareerDashaTimingHierarchy`; original hierarchy exposed by reference in reasoning result, old shape derived from it, no resolver invocation. Missing hierarchy gives explicit UNAVAILABLE/null and empty level evidence; does not borrow dashaTimings. Legacy direct-call resolver remains, guarded and not the interpreter path. |
| `mapC11Manifestations` production calls | Used CW-01 derived manifestation modes (values already C11-owned). | Use existing CAREER_MANIFESTATION_RULES mode catalogue only, retain C11 values and evidence mapping; removal of CW-01 manifestation projection cannot alter the final list. |

The legacy TimingHierarchyResult requires governingLevel MD even when unavailable; this is a compatibility shape, not an asserted resolved governing period. The existing legacy per-level confidence derivation is retained in the compatibility projection only to preserve baseline trace assertions; no new numeric scores or canonical use. Compatibility evidence IDs now reference the existing C9 hierarchy's activation evidence IDs (not new IDs or replacements for domain evidence occurrence IDs). No C9 producer, DR-08 matrix, C11 evaluator, Wealth, or activation-methodology edit.

## E-02 pre-migration inventory (A5)

Search: `rg -n 'buildCareerDashaSynthesis|synthesizeCareerDashaPlanetary|calculatePlanetaryScores|careerTransitSynthesis|synthesizeCareerTiming|resolveCombinedCareerDashaEffect' src server --glob '!*.snap' --glob '!*.md'`. Counts below are matching lines, including imports/definitions/comments; classify by actual use, not number of calls.

| File (relative to src/domain) | Matches | Classification |
|---|---:|---|
| career/CareerDomainInterpreterV2.ts | 6 | Authoritative leak: buildCareerDashaSynthesis → synthesizeCareerTransit → synthesizeCareerTiming → finalCanonicalC11Input.timing. Also derived legacy manifestation and final-synthesis artifacts. |
| career/careerDasha/careerDashaSynthesis.ts | 5 | Legacy producer called by interpreter; weighted combined effect, planetary producer and scorer. Currently influences canonical timing indirectly. |
| career/careerDasha/careerDashaPlanetarySynthesis.ts | 2 | Legacy weighted producer (definition/comment); indirect authoritative leak through previous file. |
| career/careerDasha/careerDashaPlanetaryScoring.ts | 1 | Deprecated-compatible standalone scoring definition; no direct production call found. |
| career/careerDasha/careerDashaScoring.ts | 1 | Legacy effect resolver definition; transit/timing leak through synthesis, diagnostic guardrail through legacy final. |
| career/careerDasha/index.ts | 1 | Public legacy export, compatibility. |
| careerWealth/finalSynthesis/dashaActivationGuardrails.ts | 3 | Legacy final-synthesis consistency diagnostic, not canonical C11 authority. Shared module remains untouched. |
| timing/careerWealthTiming/careerTransitSynthesis.ts | 1 | Timing combiner definition. Actual transitive dependency: section 5 matches legacy factors by planet, adds dashaEvidenceIds and amplifies existing supports by 1.25 if legacy weight >=2; mapTransitEffect sees altered factors. Combined legacy effect and synthetic confidence enter timing DTO. |
| timing/careerWealthTiming/index.ts | 1 | Barrel export. |
| career/careerDasha/careerDashaPlanetarySynthesis.test.ts | 30 | Test/legacy regression. |
| career/careerDasha/careerDashaSynthesis.test.ts | 13 | Test/legacy regression. |
| timing/careerWealthTiming/ascendantIntegration.test.ts | 4 | Test/legacy timing regression. |
| timing/careerWealthTiming/careerTimingSynthesis.test.ts | 3 | Test/legacy timing regression. |
| timing/careerWealthTiming/careerTransitSynthesis.test.ts | 1 | Test/legacy transit regression. |

Indirect downstream: `careerFinalSynthesisIntegration.ts` reads timing.transitEffect into C11; `careerManifestationSynthesis.ts` consumes legacy timing/Dasha; `aiContextFactory.ts` projects legacy timing synthesis including confidence/factors and manifestation synthesis. DTO snapshots expose legacy fields. None migrated by E-01. Actual E-02 intervention must compare whole C11 timing input, C9 and C11 under removal, contradictions, reorder/duplicate, weight/confidence and reference perturbations; positive control changes independent transit fact. Do not retire producer until that test passes. Unknown or unapproved weighted fields stay unavailable; no legacy weight translation into C9. E-03 provenance limitations (C5/C6 missing IDs, generated C9 rule keys/parsed roots), E-04–06 migrations remain open.

## Manual validation gate

**No test, lint, build, or CI command executed by assistant per owner instruction.** Tests written, not execution-verified. Owner should verify E-01 on the candidate before E-02:

```powershell
npx.cmd vitest run src/domain/career/careerReasoningHierarchy.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/reasoning/dashaHierarchy.test.ts src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts
npm.cmd run lint
```

Test counts/skips/failures: NOT RUN (candidate). No golden snapshot updates. E-07 nine-stage acceptance still pending, no CI/browser/server release assertion. DR-05/DR-06 pending; DR-08 unchanged. FIX-11 targeted owner acceptance and Gate-0 release disposition not inferred from local checks. Report-only successor identified by PR description.
