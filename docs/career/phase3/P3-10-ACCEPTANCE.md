# P3-10 acceptance scope

The original 17 scenarios and PR grouping were not provided. This change extends the existing C-34 fixture in `src/domain/career/__tests__/golden/careerBoundaryAcceptance.test.ts` with P3-07 assertions on its seed, linked and unlinked interpretations. A missing eligible natal timing root must remain distinguishable from a missing C11 semantic identity. All 15 tests in the existing golden directory passed locally. No new scenario numbers were assigned.

The five proposed P3-09 product regressions cover contradictory summary status, absent C11, absent verdict, absent strength and independent low confidence. The first two concern explicitly supplied requirements. The final three are contract-derived examples. The life mapper also tests C11 Dasha precedence and missing C11. See P3-05-D10.md for the proposed D10 checks. Neither set claims to reproduce an unavailable original list.

No snapshot was regenerated. The baseline Career planetary influence snapshot differs on C9 semantic diagnostics. Its expected data remains untouched. The existing mappability golden comparison now verifies the new integrity lists against citations before comparing the other C11 fields. Direct complete-provenance fixtures supply the semantic identity registry. The previous missing-key fallback expectation was incompatible with the frozen separation of occurrence and identity IDs.

P3-06 treats the C10 qualification at the C11 adapter as the validation boundary. P3-07 requires a mapped identity registry on the final pass. The preliminary pass cannot claim complete provenance from identifier strings alone. Neither change defines a new verdict or natal scoring policy.

## Reconstructed 17-scenario acceptance matrix

The original 17 scenario IDs were never supplied. The matrix below is reconstructed, not authoritative: the P2-11G golden-chart acceptance record reports "PASS (acceptance): 17 scenarios" at verification SHA `0be9184af5ae78e0b842117dda2a7036bf10ef76`, at which revision G06, G07 and G19 were BLOCKED and G21 was UNIT-level. That leaves exactly 17 acceptance-level scenarios from the G01–G21 catalogue: G01–G05, G08–G14, G15–G18, G20. Descriptions come from `src/domain/career/__tests__/golden/goldenCareerFixtures.ts` and the P2-11G catalogue; dispositions are the current P2-11G matrix. If the owner supplies the original list and it differs, this reconstruction is superseded.

| Scenario | Description | Disposition | Coverage |
|----------|-------------|-------------|----------|
| G01 | Strong natal support reflected in the intended C11 direction/strength pair | BLOCKED — no approved chart produces SUPPORT/STRONG | Fixture gap, not a code defect |
| G02 | Challenging Dasha modifies activation without erasing natal promise (C11-INV-01/04/07) | PASS | `goldenCareerAcceptance.test.ts` |
| G03 | Conflicting D10 qualification/effect without changing C11 policy | BLOCKED — no approved conflicting-D10 chart | Fixture gap |
| G04 | Mixed evidence survives into the trace | PASS | `goldenCareerAcceptance.test.ts` |
| G05 | Missing optional inputs → UNAVAILABLE/NOT_PROVIDED, not negative (C11-INV-05) | PASS | `goldenCareerAcceptance.test.ts` |
| G08 | Lagna/Moon source rules | BLOCKED — exact source identity/lineage contract not exposed | Contract gap |
| G09 | Duplicate evidence handled by identityKey dedup, no double count | PASS | `goldenCareerAcceptance.test.ts` |
| G10 | Identity mismatch stays unresolved | PASS | `goldenCareerAcceptance.test.ts` |
| G11 | Unrelated Dasha cannot activate natal promise | BLOCKED — no unrelated-Dasha production fixture | Fixture gap |
| G12 | Profession analysis outputs | PASS — production projection exercised | `goldenCareerAcceptance.test.ts` |
| G13 | D10 unavailable stays not-provided | PASS | `goldenCareerAcceptance.test.ts` |
| G14 | AI context/UI do not override canonical C11 | PASS | `goldenCareerAcceptance.test.ts` |
| G15 | Deterministic repetition | PASS | `goldenCareerAcceptance.test.ts` |
| G16 | Input permutation on semantically unordered collections | PASS | `goldenCareerAcceptance.test.ts` |
| G17 | Malformed temporal data follows validation/unavailable behavior | PASS | `goldenCareerAcceptance.test.ts` |
| G18 | Trajectory/Events outputs | PASS — production projection exercised | `goldenCareerAcceptance.test.ts` |
| G20 | interpretCareerV2 + CW-01 compatibility preserved | PASS | `goldenCareerAcceptance.test.ts` |

Excluded from the 17 acceptance-level set: G06 and G07 (BLOCKED at the verification revision; independently gated), G19 (BLOCKED at the verification revision, PASS in the current matrix), G21 (UNIT-level, covered in `careerEventEngine.test.ts`).

## Disposition register

| ID | Item | Disposition | Rationale |
|----|------|-------------|-----------|
| D-P3-10-01 | Baseline Career planetary influence snapshot differs on C9 semantic diagnostics | ACCEPTED-UNCHANGED — baseline expected data not regenerated | The difference is confined to C9 semantic-diagnostic fields, which are report-only diagnostics and do not alter verdicts, directions, strengths, or evidence references. P3-10 scope did not authorize baseline regeneration, and the frozen separation of occurrence and identity IDs makes the prior missing-key fallback expectation incompatible with current provenance. The difference remains visible rather than silently absorbed; any future baseline update requires semantic justification per the P3-10 rule above. |
