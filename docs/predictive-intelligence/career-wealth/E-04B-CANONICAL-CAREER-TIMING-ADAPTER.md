# E-04B — Canonical Career Dasha timing adapter

**Base (main):** `bda044bcb250e4e685d9c67057adeeef7094279d`  
**Implementation/test candidate:** `5b5aee3083b77f71acb03f80845c4615b7f22de8`  
**Audit:** PR #242, review correction `7c9ca33561718868a3c9c7b93ef28a7779eb4d68` (documentation-only; still open when this branch was prepared).
**Owner disposition:** local npm test passed on the pre-implementation baseline; owner authorized implementation and excluded CI/other execution. No local tests, lint, TypeScript, build, server or browser checks run on this candidate. This branch is reviewable independently of the audit documentation branch. Merge audit first; do not treat this candidate as verified.

## Authority and projection contract

`projectCareerDashaProduct({ scope, canonical, finalSynthesis, evidence, asOf })` accepts an already assembled canonical C9 result and its own emitted DomainEvidence ledger. It carries the exact C9 object and optional exact C11 result by reference. Scope (CURRENT/SELECTED) is descriptive only; it does not select the period or influence the mapping. No horoscope, temporal recomputation, weighted legacy Dasha synthesis, hierarchy resolver or C11 evaluation is invoked.

`buildNormalizedCareerTiming` is the existing current-path adapter; it calls the shared projector and returns its timing DTO. Absent C9 returns UNAVAILABLE without reading any legacy effect. The complete underlying C9 hierarchy, nullable effect, relationship, subordinate refinements, concurrent challenge, provenance, rationale, report/period validation, and diagnostic codes remain on the exact canonical reference. C11 is not embedded into the timing DTO or substituted for C9. No selected-period service call-site changes in B.

| Source attribute | Projection destination / contract |
|---|---|
| level, planet, periodId, parentPeriodId, start/end | period, planet, original identities and unchanged interval strings; missing stays missing |
| effect, direction, strength, role, semanticStatus | copied independently; no NEUTRAL/WEAK substitutions |
| assessment, conditionAssessment, afflictionAssessed | unchanged, completeness is not an effect |
| expressionEvidenceCount, evidenceBasis, expressionAnalysisStatus, diagnostics, reason | copied without reinterpretation |
| canonical evidence records | retained on canonical object; actual eligible owned output IDs in canonicalEvidenceIds (not ledger occurrence IDs) |
| emitted DomainEvidence | evidenceIds references actual same-assembly rows via explicit C9 identity and occurrence ownership |
| evidence tally and statement | existing display-only tally by direction, approved human-readable formatter; never used to resolve an effect |
| aggregate direction | canonicalOverallDirection copied directly; deriveCareerTimingEffect no longer combines MD/AD or equates absence to neutral |
| full C9 and C11 | wrapper carries both source references separately; no second authoritative DTO |

The source defines MD/AD/PD slots even when a period is unavailable. Review hardening below distinguishes a genuinely absent optional PD from an unavailable supplied period. Keep the original C9 missing slot on the canonical reference, omit the product node, and preserve its assessment and diagnostic metadata separately. Existing coarse AVAILABLE/UNAVAILABLE timing status is presentation compatibility only; independent semantic status and completeness remain available. Full seven-state UI projection is E-04E.

## Evidence ownership

The former generic `mapPeriodToCanonicalEvidenceIds` helper matches only level and planet. It remains unchanged for Wealth and historical callers; canonical Career no longer uses it. Select owned C9 records with matching level, participant, exact period/parent identities and identity scope, reject bad/duplicate IDs and invalid period-identity diagnostic. Retain raw rejected records on the canonical object. Scoped and unscoped IDs cannot substitute for each other. An unscoped row is usable only within its own canonical assembly, via explicit C9 identity; it is not proof of selected-period membership.

Reuse `checkDashaEvidenceMappable` for ledger eligibility. The existing `canonicalCareerEvidenceMapper.mapDashaEvidence` contract emits an original occurrence or two distinct occurrences for MIXED; dedup preserves the MIXED pair. Validate actual ledger rows against that existing identity/occurrence contract; no synthetic occurrence is emitted. Duplicates, wrong level/planet, missing or conflicting owners degrade traceability; valid records retain only actual occurrence IDs. As clarified below, a MIXED record is accepted atomically, never as a partial pair. Canonical evidence IDs remain distinct from ledger IDs, upstream source IDs and rules. Neither missing IDs nor traceability affect C9/C11 outcomes. No producer or mapper changes.

## Intentional product differences and tests

- A level/planet-only ledger row without a canonical owner no longer appears as resolved Career evidence.
- Existing positive AI-context adapter-consumer fixtures now declare actual matching synthetic C9 occurrence records and ledger identities. This is test-fixture alignment only, no AI production or schema migration, no golden snapshot changes.
- Historical timing DTOs without a canonical aggregate direction show UNAVAILABLE instead of a derived NEUTRAL. Coarse timing availability now also honors C9 semantic UNAVAILABLE/INSUFFICIENT.
- DTO additions are optional for historical snapshots; original period statement formatting and Wealth path remain unchanged.
- Tests authored: scope parity with identical C9/C11 references; field preservation, null hierarchy, independent direction, absent PD and no ID fabrication; assessed data versus missing evidence, diagnostics, duplicate and foreign-period/owner isolation, MIXED split occurrence preservation, no legacy fallback. Tests not executed on this branch (owner instruction).

## Remaining stages and verification

| Stage | Status |
|---|---|
| E-04A | Audit reviewed/corrected in PR #242; merge/owner review pending at branch creation |
| E-04B | Implemented; candidate awaiting owner local verification |
| E-04C | Life Analysis and Career hierarchy migration pending; leave shared Wealth utility untouched |
| E-04D | Product/selected/current identity and annotation convergence pending |
| E-04E | View-model parity, localization, Wealth isolation, legacy compatibility and seven states pending |
| E-04F | Full acceptance and exact-SHA validation pending; authoritative §9 17-item checklist not supplied |
| E-06 | AI production migration remains separate; current AI timing consumes existing adapter return shape, new additive fields are trace-only until E-06 review |

Owner execution (Windows PowerShell): `npx.cmd vitest run src/domain/interpretation/domainTimingAdapter.test.ts src/product/life-analysis src/product/dasha-timing src/product/analysis src/ai/context/aiContextFactory.test.ts`; `npm.cmd test`; `npm.cmd run lint`; `npm.cmd run build`; `git diff --check`. No reported candidate test results, no new rule approval, DR-05/DR-06 pending, no release certification.

## Review hardening — all eight findings

Review base: `5f5c32180d014ca2f48fbf7316af694360c935e8`. Implementation/test candidate: `ef49cb5a59e0e14a0a28ec59963c36f4efe591e3`. Report-only successor is the commit adding this record. This is the existing PR #243 branch, not another migration stage.

| Finding | Root cause / source audit | Resolution and authored regression |
|---|---|---|
| 1 — real mapper contract | Private `canonicalCareerEvidenceMapper.mapDashaEvidence` emits the original C9 ID for SUPPORT/CHALLENGE/NEUTRAL; MIXED emits the original ID with terminal :SUPPORTING and :CHALLENGING and matching polarities. Public `mapCanonicalCareerEvidence` calls it and preserves both MIXED occurrences in deduplication. Previous fixtures manually assembled ledger rows and adapter interpolated comparison keys; it retained a valid half of an incomplete pair. | Inspect existing ledger ID suffix/base instead of constructing a key. Accept each record atomically, requiring exactly the two distinct MIXED polarities. Tests use the public real mapper path for four directions, malformed/absent IDs, foreign-period records, duplicate rows and both incomplete MIXED variants. No mapper change. |
| 2 — global ownership | Previous global count checked identical canonical base IDs and ledger IDs but missed a MIXED child colliding with an ordinary C9 record. | Check every canonical claimant against the existing occurrence ID before accepting an owner. Reject both claimants, no traversal-order winner; incomplete/ambiguous owners yield DEGRADED and absent occurrence references. Preserve independent valid sibling records, canonical raw facts and status. Assert canonical mapper itself rejects the colliding graph. |
| 3 — distinct states | The old timing DTO had only coarse availability and aggregate direction, so reduced consumers could lose the canonical resolution/semantic dimensions. | Add optional verbatim canonicalOverallEffect (including null), canonicalSemanticStatus, canonicalResolutionStatus. Preserve existing per-level semanticStatus, assessment and coverage. Test present unassessed, assessed-empty, explicitly unavailable, absent PD, available levels with unresolved hierarchy, resolved hierarchy and absent canonical input. No new resolution enum; resolved partial semantic coverage is also tested separately. |
| 4 — historical direction | Compatibility DTO can lack canonicalOverallDirection. | Dedicated serialized pre-E-04B fixture with MD/AD effects asserts UNAVAILABLE; only an explicit canonical NEUTRAL renders neutral. |
| 5 — missing PD | Selected builder produces an unavailable PD slot for optional missing PD, with no node attributes, reason PERIOD_UNAVAILABLE and producer diagnostics. The prior projection surfaced that slot as a product period. | For absent PD with existing MD/AD participants, no node attributes, producer unavailable reason/effect/direction, and no recorded temporal failure, omit pratyantardasha and retain missingPratyantardasha metadata (semantic status, assessment, diagnostics, reason). Keep original canonical slot intact. Invalid supplied periods retain their unresolved representation. Source scope is not consulted. Extend the real selected builder's existing no-PD test; compare MD/AD fields and full projection parity. |
| 6 — scope invariance | Prior test compared timing alone. | Assert entire wrapper deep equivalence excluding scope and exact canonical object identity; same inputs preserve exact identities, not merely planet/level. Also verify missing PD parity. |
| 7 — AI fixture ownership | Earlier synthetic rows equated occurrence and semantic IDs or used shortened IDs inconsistent with buildCanonicalEvidence; some hand-made ledger rows supplied a ruleId which the C9 canonical mapper does not select. | Replace five affected AI adapter-consumer fixture cases with producer-shaped C9 records using exported buildCareerDashaEvidenceIdentity and effect-qualified ID conventions, and actual public mapper output. Foreign/unavailable cases intentionally remove or introduce real emitted rows. The test-only shared fixture supplies empty unrelated layers, no new astrology rule, no hand-generated DomainEvidence. Existing AI production file remains unchanged. |
| 8 — Wealth isolation | Shared helpers must retain non-Career behavior. | GitHub base/candidate comparison: no src/domain/wealth changes. Byte-equivalent function bodies for mapPeriodToCanonicalEvidenceIds, buildNormalizedWealthTiming, deriveWealthDimensionTiming and deriveWealthTimingEffect. Blob equality for dashaHierarchyUtils.ts (c92a1093569fb93a862a1acd3bf010b46405a8b9), dashaWealthHierarchy.ts (0f60fd94ac45356c7d24d54971d2b3244d15308c), aiContextFactory.ts (ae1851d74fd0ad3ce430619e9df7dfd814207d75), canonicalCareerEvidenceMapper.ts (040b448bff8a2c588d6bdb855ea85e434aedb0da). Runtime Wealth regression remains owner verification, not claimed from static comparison. |

**Compatibility decisions:** omission of the optional PD product node is based on the canonical unavailable slot's absence of planet/identity/interval, recorded absence reason and no temporal error. It is not based on projection scope, and no replacement period is invented. New missing-slot and aggregate fields are optional for historical snapshots and trace-only. Existing reduced AI consumers may receive these additive fields via the existing adapter; AI production migration remains E-06, and presentation migration is E-04C–E-04E.

**Verification:** no local tests, TypeScript, lint, build, CI or release checks executed per owner's existing manual-verification instruction. The public mapper tests invoke production mapping when the owner runs them; no pass result is claimed now. Suggested focused commands (PowerShell):

- `npx.cmd vitest run src/domain/interpretation/domainTimingAdapter.test.ts src/domain/career/canonicalCareerEvidenceMapper.test.ts src/domain/career/careerDasha/selectedCareerDashaActivation.test.ts src/ai/context/aiContextFactory.test.ts`
- `npx.cmd vitest run src/domain/wealth src/product/life-analysis src/product/dasha-timing`
- `npm.cmd test`

Engineering implementation complete pending candidate test results; no methodology/DR-08/C11 policy changes, no owner domain approval added, no release certification. Keep PR open/draft until local acceptance.
