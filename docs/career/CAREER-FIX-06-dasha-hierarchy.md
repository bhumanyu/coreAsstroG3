# CAREER-FIX-06 — C9 Dasha Hierarchy

## Scope and baseline

Branch: `feat/career-fix-06-dasha-hierarchy`  
Base: `origin/main` at `52fe79f21928a8ce1529959af2e8f39fa1881566`

This change preserves the current Dasha calculations and hierarchy policy. It does not add hierarchy rules or event predictions.

## Source audit

- `CareerDomainInterpreterV2.interpretCareerV2` calls `buildCareerDashaAnalysis`; the canonical result is passed to C11 and the B01/B02/B06 consumers.
- C9 delegates composition to `resolveDashaHierarchy`. Combinations without an approved row return `finalEffect: null`, a non-resolved status, a rationale, and diagnostic codes. Per-level MD/AD/PD results remain available.
- `resolveCareerDashaHierarchy` copied the status and diagnostics into the C9 hierarchy but replaced the resolver rationale with a generic statement. `CareerDashaActivationHierarchy` had no rationale field.
- Product mapping projects C9 period rows, but not the combined C9 resolution and its reason into the Career Dasha view model. The Detailed and Insights views therefore show period-level data without the canonical combined limitation. B01 emits `C9_DASHA_OVERALL_CLASSIFICATION` for missing overall classification; this is a diagnostic, not proof of a missing C9 producer.
- `synthesizeCareerDashaHierarchy` is also used in product timing projections through `combineTimingHierarchy`. Keep these projections from becoming an alternate Career Dasha authority. The CW-09 weighted synthesis remains for existing timing/AI/reconciliation compatibility and is not changed here.

## Verified root cause and fix

**Root cause:** hierarchy resolution status and diagnostic codes were retained, but the canonical resolver rationale was lost at the C9 boundary and the combined C9 result was not projected to Career Insights/Detailed views.

**Fix:** carry the resolver rationale on the canonical C9 hierarchy, project status/effect/direction/rationale/diagnostics from that hierarchy, and display the same result alongside the existing MD/AD/PD rows. Do not calculate a replacement hierarchy or change the resolver's approved rows.

## Baseline verification before implementation

The focused C9 activation trace, reconciliation trace, B01 axis tests, and C11 authority tests passed. The CAREER-FIX-01 baseline test had three pre-existing failures:

- Two technical evidence-stage count mismatches involving C10 versus OTHER rows.
- One B04 ranking-eligibility mismatch.

These are outside CAREER-FIX-06 scope and must not be hidden by updating baselines.

## Implementation verification

- Focused C9/product/UI tests: 6 files passed, 315 tests passed.
- `npm run lint`: passed.
- `npm run build`: passed. Vite emitted Node-module externalization and large-chunk warnings.
- `npm test`: 449 test files passed and 10 failed; 9,237 tests passed, 15 failed, and 5 were skipped.
- The CAREER-FIX-01 baseline still has the same three known failures listed above. Twelve additional full-suite failures were observed in other Career/C10, golden acceptance, locale-inventory, and evidence tests; their status on the unmodified base was not established during this change. The two locale-inventory failures identify profession fields, not the C9 hierarchy projection, and were left unchanged.

The approved hierarchy rows, Dasha calculations, and D10 qualification remain unchanged. The full test suite is not green; no golden baselines were regenerated to mask failures.

## Follow-up verification — projection and presentation

Follow-up branch: `feat/career-fix-06-follow-up`

Base: post-merge `main` at `17998f41d0f0d2555f2c5e94e4923129718890ee`

### Counter reconciliation and corrected acceptance criterion

The reference-chart acceptance criterion is corrected to distinguish existing canonical producer concepts. “Canonical source references” means the distinct `sourceIds` union across the complete C9 MD/AD/PD hierarchy; it does not mean the upstream structural support tally.

The live `C9-LIVE-DIAGNOSTIC` producer path yields:

| Existing producer/value | Meaning | Reference-chart value |
| --- | --- | ---: |
| Distinct `CareerDashaCanonicalEvidence.identityKey` values with `direction === 'SUPPORT'` | Unique supporting canonical factor identities | 1 |
| Distinct `id` values in `hierarchy.md.evidence` | Evaluated MD rule/evidence occurrences | 5 |
| Distinct `sourceIds` across all `canonicalDasha.evidence` MD/AD/PD rows | Canonical producer/source occurrence references across C9 | 9 |
| Distinct `sourceIds` on the canonical MD evidence rows | MD-only canonical producer/source references | 4 |
| Distinct `canonicalDasha.rootEvidenceIds` | Canonical natal identity references | 4 |
| `careerAvailabilityDiagnosticTrace.structuralPrimarySupportPassedToC9` | Upstream structural primary-support tally; not a source-reference collection | 6 |

These counts are not contradictory: they count factor identities, evaluated occurrences, canonical source references, natal roots, and an upstream support tally respectively. The former assumed “6 canonical source references” acceptance value conflated the last concept with the third. The regression now asserts each value independently against its existing producer; no production counter or evidence mutation was introduced.

Canonical evidence construction deduplicates evidence by `identityKey` and merges its source IDs using set semantics. Repeated source IDs therefore do not create extra canonical factor identities. Source IDs remain occurrence provenance, not additional analytical support. Provenance gaps are surfaced: unavailable upstream IDs produce `C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE`, and category source IDs without a role mapping produce `CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE`; neither is silently treated as resolved evidence.

### Before/after behavior

- Before: the acceptance test expected six source references by reusing the numeric structural-support tally, although the canonical C9 MD/AD/PD source union contains nine.
- After: the test independently asserts 1 supporting identity, 5 MD occurrence IDs, 9 complete-hierarchy source IDs, 4 MD source IDs, 4 natal root IDs, and the separate structural tally of 6.
- The hierarchy assessment is rendered independently of period availability, known resolver diagnostics are localized in English and Hindi at the presentation layer, and B01 preserves coexisting hierarchy/provenance/partial-condition diagnostics without inferring adverse risk from incomplete evidence.

No hierarchy methodology, scoring, ranking, astronomy, canonical evidence, or golden baseline was changed for this follow-up.

### Follow-up validation

- Focused C9 activation, product mapper, B01 axes, Insights, Detailed/Technical component coverage, and golden acceptance: 7 files passed, 344 tests passed. After tightening the live projection assertions, the golden acceptance file passed again (38 tests), and the affected component/B01/golden files passed (137 tests).
- CAREER-FIX-01 baseline: 8 passed, 3 failed, 1 skipped. The known failures remain: chart A/B technical evidence-stage counts classify 7/4 rows as C10 rather than OTHER; chart C reports ranking eligibility `ELIGIBLE` where the baseline expects `NOT_ESTABLISHED`.
- `npm run lint`: passed after correcting test fixture typing.
- `npm run build`: passed; Vite reported existing Node-module externalization and large-chunk warnings.
- `npm test`: 449 files passed and 10 failed; 9,249 tests passed, 15 failed, and 5 were skipped. The three CAREER-FIX-01 failures above plus 12 failures in other golden acceptance, evidence explorer, profession localization, Career/C10, counter reasoning, locale guard, and Phase 5B acceptance tests remain. Their status on an unmodified `main` worktree was not re-established in this follow-up; no baselines were regenerated.
- Local `npm run dev` smoke check with the canonical chart inputs displayed the active Jupiter MD, Mercury AD, and Venus PD with dates; the combined hierarchy remained explicitly “Not assessed” with its resolver rationale, AD/PD stayed neutral/non-activating, and B06 reported generic event windows unavailable. The unrelated forecast/place-search service was unreachable, but did not prevent chart calculation or Career rendering.
