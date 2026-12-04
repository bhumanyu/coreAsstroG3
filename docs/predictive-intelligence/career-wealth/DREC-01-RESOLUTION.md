# DREC-01 Resolution Record

**Final decision:** UNRESOLVED

| Resolution field | Record |
|---|---|
| Authoritative fixture inventory | `src/engine/validation/calculationReferenceFixtures.generated.ts` |
| Candidate engine/calculation SHA | `061fd93dc64548f20ba96eaea40bd63ff94f8be2` |
| Validation-tool evidence commit SHA | `b86a81aa924f9dd4ae1babc908c29d3b2756e762` |
| Report-generation evidence SHA | `PENDING_COMMIT` until this report is committed |
| Manifest approval status | NOT APPROVED; actual owner approval evidence is outstanding |
| Provenance/hash/convention completeness | INCOMPLETE |
| Matrix-vs-policy agreement | Matrix and policy agree on D1 representation, D2, PADA, house systems, and INCOMPLETE semantics |
| Owner | Phase 0 Calculation Validation Owner |
| Approval | Not recorded; DREC-01 remains UNRESOLVED |
| Exact evidence revision | Validation implementation `b86a81aa924f9dd4ae1babc908c29d3b2756e762`; report revision pending commit |
| RG-09 | BLOCKED |
| RG-10 | BLOCKED |

P0-02/P0-03 evidence may record calculation mismatch or incompleteness, but this record remains UNRESOLVED until a Phase 0 Calculation Validation Owner provides actual manifest approval evidence.

The current fixture-set SHA `53d59c1f5b3f83c6a5f1ddcb05b3ddf2a2a096db86ddd87a6f5a34dd18aeb88a` is not covered by the prior `6b9b935e…` approval; earlier SHAs `765363a51d94662bbb45e202701fac3827111f89f967f5b7a61b606d24d58c56` and `2238c113bffe11e6348549db07bb07e1688a2e2e1b72cb8eb298200e5ec1fd6c` remain pending fresh approval. This does not resolve DREC-01.

Fixture-level `reviewer`, `captureMethod`, `captureDate`, and `toleranceUnit` describe capture metadata only. They do not constitute manifest-level owner approval. DREC-01 therefore remains UNRESOLVED until the Phase 0 Calculation Validation Owner provides actual approval evidence.

P0-04 certification and verifier evidence do not resolve DREC-01. Durable approval must cover the exact certified fixture-set SHA.
