# CW-04 — Engineering Validation Report

**Contract:** CW-00 v1.1.0  
**Exact inspected base SHA:** `d4693669e652caa04db5825aabab1d7201c710d4`
**CW-00 declared source baseline:** `6cab11600c1809be86f5db8767b762697ed8bb55`  
**Candidate SHA:** `NOT AVAILABLE` — this verification is against the exact working-tree snapshot based on the base SHA above; no commit was created.
**Predictive validation:** `NOT RUN / NOT CLAIMED`  
**Career Domain Owner approval:** recorded in [CW-04-OWNER-APPROVAL.md](CW-04-OWNER-APPROVAL.md), dated 2026-12-04, receipt reference `1`.

## Executed checks

| Command | Result |
|---|---|
| `npx vitest run src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesis.test.ts src/domain/career/canonicalCareerEvidenceMapper.test.ts src/domain/reasoning/dashaHierarchy.test.ts src/ai/context/aiContextFactory.test.ts src/acceptance/goldenAcceptance.test.ts src/domain/interpretation/DomainInterpretationBuilder.test.ts src/product/analysis/productAnalysisMapper.test.ts src/product/life-analysis/lifeAnalysisMapper.test.tsx src/ai/context/careerIntelligenceProjection.test.ts src/domain/career/careerTrajectory/careerTrajectoryEngine.test.ts src/domain/career/careerEvents/careerEventEngine.test.ts src/domain/career/careerProfession/careerProfessionRanking.test.ts` | **PASS**, exit 0; 13 files, 859 tests. |
| `npx tsc --noEmit` | **PASS**, exit 0. |
| `git diff --check` | **PASS**, exit 0 at the review checkpoint. |

## CW-04 authority, legacy isolation, and downstream verification

The production legacy final-synthesis invocation is `synthesizeCareerFinal` in
`src/domain/career/CareerDomainInterpreterV2.ts`. Its result is retained only in
`conclusionData.careerFinalSynthesis` for compatibility. The public `DomainConclusion`,
`canonicalCareerFinalSynthesis`, trajectory input, profession-ranking direction,
AI C11 projection, and reasoning-trace synthesis node are derived from the final
(second-pass) C11 result. A regression test injects a contradictory legacy result
and checks that it is not referenced or copied into any other published interpretation
field. Removal is deferred because the compatibility field remains part of the current
`CareerConclusionData` output contract; no authoritative consumer was found reading it.

The old `DomainConclusion` primary/supporting/challenging evidence/source arrays are
intentionally empty on the Career adapter because their grouping/occurrence semantics
do not map losslessly from C11. `DomainInterpretationAiProjection.evidenceIds` remains
the legacy primary-ID projection; a separate `canonicalCareerProvenance` now carries
C11 `evidenceIds`, `sourceIds`, and `ruleIds` without conflating identity, occurrence,
and rule namespaces. Its test proves the empty compatibility array does not erase
canonical provenance or the occurrence evidence collection.

The trajectory receives the exact final C11 object; the events engine receives both
the published trajectory and the exact `internalArtifacts.canonicalDashaAnalysis`
object as its C9 input; profession ranking receives the final C11 natal direction;
the AI projection reads canonical C11; and the trace graph uses a C11-derived
legacy-shaped adapter. The legacy-final-synthesis injection test asserts output
parity with an uninjected run for these downstream surfaces and verifies that the
trace's final node matches C11.

The generic AI interpretation projection now emits
`CANONICAL_PROVENANCE_INCOMPLETE` when C11 is present but any canonical evidence,
source, or rule ID array is missing or contains a non-string value. It omits the
partial provenance object. Its tests cover valid, missing-array, and malformed-entry
cases. The canonical C11 AI projection's runtime guard validates the consumed C11
enum-like fields against their declared vocabulary; malformed `finalStatus` values
are rejected, while the supported status passes.

### Remaining integration limitation

The call-site audit found that `synthesizeCareerDashaPlanet` in
`careerDashaSynthesis.ts` delegates to `synthesizeCareerDashaPlanetary`; the exported
compatibility wrapper is the only direct production call into that implementation.
Its MD/AD/PD wrappers are used by `buildCareerDashaSynthesis`, called once from
`CareerDomainInterpreterV2.ts`. The interpreter then passes the aggregate to the
existing transit/timing synthesis and trace/AI compatibility surfaces. In particular,
`careerTimingSynthesis` is passed to the final C11 input. This means the compatibility
Dasha/timing pipeline is not independent of C11. Removing or replacing that handoff
would change timing inputs and requires separately approved CW-01/CW-02 integration
work, which is outside this request. Accordingly, the test proves isolation of the
legacy **final synthesis artifact** from authoritative output; it does not prove that
the upstream compatibility Dasha/timing input cannot influence C11 timing.

## Acceptance evidence and status

| Requirement | Evidence / result |
|---|---|
| One final authority on `interpretCareerV2` → `DomainInterpretation` | Existing production integration tests assert the public conclusion's strength, confidence, and statement match C11. Added integration tests capture both C11 adapter calls, assert the final call receives the exact existing natal, expression, C9, C10, and timing objects, and verify C11-only downstream inputs; events C9 input identity is asserted against `internalArtifacts.canonicalDashaAnalysis`. **Engineering evidence present.** |
| C11-INV-01..12 | All twelve invariant groups are present in `careerFinalSynthesis.test.ts` and ran in the passing targeted suite, covering natal authority, canonical hierarchy, transit/timing boundaries, missing evidence, traceability, determinism, and frozen result. |
| Evidence identity and occurrence preservation | Existing canonical mapper tests ran, including MIXED `SUPPORTING`/`CHALLENGING` occurrences sharing semantic identity while remaining distinct occurrences, and no merge of MIXED occurrences. No identity/rule/root generation was added. |
| C9/C10, D10, timing | Final-call object identity is asserted. Existing C11 tests cover canonical hierarchy, missing evidence and timing/transit boundaries. No recalculation or interpolation was added. |
| Legacy isolation / no hybrid conclusion | A contradictory legacy final-synthesis injection is retained only on its explicit compatibility field; no reference or copied marker reaches other published fields. Domain and life-analysis legacy fields remain compatibility projections. The downstream matrix passed. Upstream compatibility Dasha/timing dependency remains as documented above. Canonical provenance omissions now produce a visible diagnostic; C11 enum validation rejects arbitrary enum strings. |
| API compatibility | Public `DomainInterpretation` return contract and frozen `CareerFinalSynthesisIntegrationInput` were not changed; `tsc --noEmit` passed. |
| Exact neutral-MD regression | Existing `dashaHierarchy.test.ts` case for `MD DOES_NOT_ACTIVATE + AD CHALLENGES + PD ACTIVATES` asserts final `CHALLENGES`, dominant level `AD`. It ran in the passing suite; no re-fix was applied. |
| Determinism | C11 deterministic-output invariant test ran and passed. This is engineering determinism only, not predictive validation. |
| Career Domain Owner approval | **RECORDED** in the decision record. It approves CW-04 convergence semantics only; it is not release or predictive approval. |

## Gate-1 blocked cases carried forward

The latest recorded Gate-1 audit identifies six cases that remain blocked. Their labels were not weakened and no unsupported fixture was invented:

| Case | Recorded reason it remains blocked |
|---|---|
| **G01** | Existing Vaishali chart is MIXED/STRONG natal and MIXED/MIXED final, not the required SUPPORT/STRONG case; no approved positive strong-natal fixture exists. |
| **G03** | Existing Bokaro chart has MIXED/INSUFFICIENT_DATA D10 and MIXED natal direction; it is not an approved conflicting-D10 fixture. |
| **G06** | Production enables dispositor contexts, but the canonical chart yields no mechanism candidate/refinement; there is no non-vacuous acceptance case. |
| **G07** | Non-dusthana mechanism qualification authorization is recorded separately, but there is no accepted production qualified-mechanism output/fixture. |
| **G08** | Required Moon/Lagna semantic identity and explicit source/root lineage are not fully exposed by production evidence. |
| **G11** | The cited Saturn period does not activate Career, but the test does not establish that the active level is unrelated. |

These are carried forward from the Gate-1 audit; this run did not rerun or close those golden-case acceptance gaps.

## Not run / not established

- Candidate-SHA CI or any exact-candidate remote result: **NOT RUN**; no candidate commit SHA exists.
- Full repository test suite, production build, complete browser/E2E acceptance, release gates: **NOT RUN**.
- Independent predictive review on chart/life-event cases: **NOT RUN**.
- Release approval: **NOT RECORDED**.
- CW-03 P2-06 taxonomy/evidence contract approval: **BLOCKED**.

Therefore this report is engineering evidence for the inspected worktree, not a phase-exit, release, or predictive-validity certification.
