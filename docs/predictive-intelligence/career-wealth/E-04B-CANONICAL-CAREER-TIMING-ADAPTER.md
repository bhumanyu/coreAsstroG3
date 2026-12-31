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

The source defines MD/AD/PD slots even when a period is unavailable. Preserve the actual C9 missing-PD record and diagnostics with no planet or period/parent IDs; do not fabricate a period. Existing coarse AVAILABLE/UNAVAILABLE timing status is presentation compatibility only; independent semantic status and completeness remain available. Full seven-state UI projection is E-04E.

## Evidence ownership

The former generic `mapPeriodToCanonicalEvidenceIds` helper matches only level and planet. It remains unchanged for Wealth and historical callers; canonical Career no longer uses it. Select owned C9 records with matching level, participant, exact period/parent identities and identity scope, reject bad/duplicate IDs and invalid period-identity diagnostic. Retain raw rejected records on the canonical object. Scoped and unscoped IDs cannot substitute for each other. An unscoped row is usable only within its own canonical assembly, via explicit C9 identity; it is not proof of selected-period membership.

Reuse `checkDashaEvidenceMappable` for ledger eligibility. The existing `canonicalCareerEvidenceMapper.mapDashaEvidence` contract emits an original occurrence or two distinct occurrences for MIXED; dedup preserves the MIXED pair. Validate actual ledger rows against that existing identity/occurrence contract; no synthetic occurrence is emitted. Duplicates, wrong level/planet, missing or conflicting owners degrade traceability; retained valid references stay actual occurrence IDs. Canonical evidence IDs remain distinct from ledger IDs, upstream source IDs and rules. Neither missing IDs nor traceability affect C9/C11 outcomes. No producer or mapper changes.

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
