# CW-01 — MD/AD/PD Relationship-Aware Hierarchy Contract

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** Relationship-aware matrix frozen by CW01-DR-08; compatibility branches remain pending
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** `da39177e22b3a798895b3332b824c78021e46725`
**Prepared:** 2026-12-05
**CW-01B freeze base:** `38fa4c675c550bd5a72f0fc0999a37163a067c09` (post-#217; historical base/candidate above retained)
**Matrix version:** CW-01 v0.2.0; no new approval asserted.

This version supersedes the earlier strict MD-veto interpretation. MD governs the concurrent environment, AD has independent result-giving capacity, the MD–AD relationship qualifies AD delivery, and PD refines without erasing or manufacturing a result. The frozen relationship matrix and its status rules are recorded in [CW-01 Decision Record](CW-01-DECISION-RECORD.md), CW01-DR-08.

## 1. Resolution fields and clarifications

- `governingLevel` is always `MD`; it identifies the governing environment.
- `dominantLevel` identifies the level whose evidence determines the resolved result: `AD` for the frozen bounded-partial rows, `MD` for the adverse-relationship challenge row, and `NONE` when unresolved.
- `finalEffect` is nullable. A non-approved combination has `finalEffect: null`; never encode a missing rule as an effect.
- `resolutionStatus` is `RESOLVED | UNKNOWN | NOT_ASSESSED | INSUFFICIENT_DATA | UNAVAILABLE | BLOCKED`. `UNKNOWN` is distinct from producer `UNAVAILABLE`.
- Incomplete relationship evidence maps to `INSUFFICIENT_DATA`; a completed positional assessment with no classified rule maps to `NOT_ASSESSED`; an unavailable position producer maps to `UNAVAILABLE`.
- `CONTRADICTS` already exists in `TimingActivationEffect`; no new effect is added. Challenging-MD rows accept `CHALLENGES` or `CONTRADICTS`, and `concurrentChallenge.effect` preserves the MD's original effect.
- Existing MD `ACTIVATES` and `PARTIALLY_ACTIVATES` branches are retained only as historical compatibility baselines. They are not approved CW-01 rules and resolve to `NOT_ASSESSED`/`null` until owner review.

## 2. Frozen decision matrix

### 2.1 Non-activating MD

| MD effect | AD effect | PD effect | Relationship | Final effect | Status | Governing | Dominant | Subordinate evidence |
|---|---|---|---|---|---|---|---|---|
| `DOES_NOT_ACTIVATE` | `SUPPORTS` | Any | Not required | `PARTIALLY_ACTIVATES` | `RESOLVED` | MD | AD | AD is `BOUNDED_BY_MD_ENVIRONMENT`; PD is retained and cannot alter this row. |
| `DOES_NOT_ACTIVATE` | `ACTIVATES` | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve AD and PD as `PRESERVED_NOT_APPLIED`. |
| `DOES_NOT_ACTIVATE` | `STRONGLY_SUPPORTS` | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve AD and PD as `PRESERVED_NOT_APPLIED`. |
| `DOES_NOT_ACTIVATE` | `PARTIALLY_ACTIVATES` | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve AD and PD as `PRESERVED_NOT_APPLIED`. |
| `DOES_NOT_ACTIVATE` | `UNKNOWN` | Any | Any | `null` | `UNKNOWN` | MD | NONE | Preserve all level evidence. |
| `DOES_NOT_ACTIVATE` | `INSUFFICIENT_DATA` | Any | Any | `null` | `INSUFFICIENT_DATA` | MD | NONE | Preserve all level evidence. |
| `DOES_NOT_ACTIVATE` | `DOES_NOT_ACTIVATE` | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve all level evidence; aligned non-activation is not an approved hierarchy result. |
| `DOES_NOT_ACTIVATE` | `CHALLENGES` or `CONTRADICTS` | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve all level evidence; an AD challenge is not an approved hierarchy result. |
| `DOES_NOT_ACTIVATE` | Other effects without a frozen row | Any | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve all level evidence. |

Only the `DOES_NOT_ACTIVATE / SUPPORTS / Any PD` row is approved by CW01-DR-08. The other rows are explicit fail-closed handling, not inferred astrological effects.

### 2.2 Challenging MD

For these rows, AD is supportive only when its effect is `ACTIVATES`, `STRONGLY_SUPPORTS`, or `SUPPORTS`.

| MD effect | AD effect | Relationship class | Final effect | Status | Governing | Dominant | Additional result |
|---|---|---|---|---|---|---|---|
| `CHALLENGES` or `CONTRADICTS` | Supportive | `FAVOURABLE` | `PARTIALLY_ACTIVATES` | `RESOLVED` | MD | AD | `concurrentChallenge` retains the MD challenge; AD is bounded by the MD environment. |
| `CHALLENGES` or `CONTRADICTS` | Supportive | `NEUTRAL` | `PARTIALLY_ACTIVATES` | `RESOLVED` | MD | AD | `concurrentChallenge` retains the MD challenge; AD is bounded by the MD environment. |
| `CHALLENGES` or `CONTRADICTS` | Supportive | `ADVERSE` | `CHALLENGES` | `RESOLVED` | MD | MD | AD is `SUPPRESSED_BY_RELATIONSHIP`; preserve its evidence. |
| `CHALLENGES` or `CONTRADICTS` | Supportive | `INSUFFICIENT_DATA` | `null` | `INSUFFICIENT_DATA` | MD | NONE | Preserve MD, AD, PD, and relationship evidence. |
| `CHALLENGES` or `CONTRADICTS` | Supportive | `UNASSESSED` | `null` | `NOT_ASSESSED` | MD | NONE | Preserve all evidence; do not assume neutral or adverse. |
| `CHALLENGES` or `CONTRADICTS` | Supportive | `UNAVAILABLE` | `null` | `UNAVAILABLE` | MD | NONE | Preserve all evidence and the unavailable diagnostic. |
| `CHALLENGES` or `CONTRADICTS` | `DOES_NOT_ACTIVATE` | Any | `null` | `NOT_ASSESSED` | MD | NONE | Preserve every level; this row has no approved resolution. |
| `CHALLENGES` or `CONTRADICTS` | Other non-supportive or unresolved AD effect | Any | `null` | State-specific or `NOT_ASSESSED` | MD | NONE | Preserve every level; do not extrapolate an unlisted row. |

PD never changes the final result in these rows. Its original effect and evidence are retained in a subordinate refinement with the disposition that accurately describes its contribution. A PD challenge or contradiction MUST NOT disappear.

The three rows `DOES_NOT_ACTIVATE / DOES_NOT_ACTIVATE`, `DOES_NOT_ACTIVATE / CHALLENGES|CONTRADICTS`, and `CHALLENGES|CONTRADICTS / DOES_NOT_ACTIVATE` were previously implemented as resolved outcomes in commit `eee765f`, but no decision record approved them. They are therefore unapproved for both Career and Wealth, which share this resolver, and must remain fail-closed. This clarification does not extend or reinterpret CW01-DR-08.

### 2.3 Unresolved MD and compatibility baseline

| MD effect | Final effect | Resolution status | Governing | Dominant |
|---|---|---|---|---|
| `UNKNOWN` | `null` | `UNKNOWN` | MD | NONE |
| `INSUFFICIENT_DATA` | `null` | `INSUFFICIENT_DATA` | MD | NONE |
| `ACTIVATES`, `PARTIALLY_ACTIVATES`, or another effect without a frozen CW-01 row | `null` | `NOT_ASSESSED` | MD | NONE |

AD and PD evidence remain in the result and in `subordinateRefinements`. The old resolver results for MD `ACTIVATES` and `PARTIALLY_ACTIVATES` are a rollback/compatibility baseline only; they are not emitted as canonical resolved conclusions until owner approval.

## 3. Relationship class and positional precedence

The relationship assessment is supplied to the resolver; the resolver does not calculate positions or friendship. Use [CW-01 Relationship Assessment Contract](CW-01-RELATIONSHIP-ASSESSMENT-CONTRACT.md).

The chosen aggregation rule is: **any adverse trigger in either direction makes the positional class `ADVERSE`; otherwise classify using AD-lord-from-MD-lord position**. Thus a directional/reciprocal pair of 2/12 is `ADVERSE`, not favourable; both house numbers and the one-way/reciprocal flags remain visible. Compound friendship is separately retained and cannot override this positional classification.

## 4. Result-shape invariants

1. Preserve MD, AD, and PD `DirectionalTimingResult` objects, effects, and evidence IDs unchanged.
2. Always return `governingLevel: 'MD'`.
3. Use `dominantLevel: 'AD'` for frozen partial-activation rows and `'MD'` for the adverse relationship challenge row. Use `'NONE'` when not resolved.
4. `subordinateRefinements` preserves both AD and PD contributions; each entry refers only to the original level's actual evidence IDs.
5. `concurrentChallenge` is present for a challenging MD that remains active alongside bounded AD partial activation. It is not a new activation effect.
6. No evidence ID, source occurrence ID, root ID, period ID, or rule ID is generated by the resolver.
7. Missing relationship input is not neutral. Relationship-dependent rows return `UNAVAILABLE` when the required producer was not supplied.
8. No numeric ranking, confidence comparison, averaging, or effect precedence is permitted.
9. Results and nested collections are immutable and deterministic.

## 5. Historical P1 examples

These are historical regression examples. Under v0.2.0 neither result is emitted as `ACTIVATES`; P1-A remains NOT_ASSESSED/null and P1-B remains INSUFFICIENT_DATA/null. See §7 for exact paths and reproduction status.

### P1-A — non-activating AD

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

Old behavior was `ACTIVATES` with PD dominant. New behavior is `finalEffect: null`, `resolutionStatus: 'NOT_ASSESSED'`, and `dominantLevel: 'NONE'`.

### P1-B — insufficient AD

```ts
md = { level: 'MD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['MD_1'], confidence: 1 }
ad = { level: 'AD', effect: 'INSUFFICIENT_DATA', evidenceIds: ['AD_1'], confidence: 1 }
pd = { level: 'PD', effect: 'ACTIVATES', evidenceIds: ['PD_1'], confidence: 1 }
```

Old behavior was `ACTIVATES` with PD dominant. New behavior is `finalEffect: null`, `resolutionStatus: 'INSUFFICIENT_DATA'`, and `dominantLevel: 'NONE'`.

## 6. Approval and implementation sequence

The frozen relationship-aware model and its one explicit non-activating-MD row are recorded under CW01-DR-08. Other combinations, especially MD `ACTIVATES` and `PARTIALLY_ACTIVATES`, remain blocked from canonical resolution until separately approved. Implementation must preserve C11 and CW-05 as sole final authorities and follow the five staged boundaries in the CW-01 implementation specification.


## 7. Compatibility boundary and source reconciliation

1. Canonical C9: `CareerDomainInterpreterV2.ts::interpretCareerV2` → `careerDashaIntegration.ts::buildCareerDashaAnalysis` → `careerDashaActivation.ts::resolveCareerDashaActivation` → `resolveCareerDashaHierarchy` → `src/domain/reasoning/dashaHierarchy.ts::resolveDashaHierarchy` (default, with lord identity and relationship). Selected C9 uses the same activation resolver.
2. Explicit `compatibilityBaseline: true` invokes `resolveCompatibilityBaseline` in the same file; it bypasses DR-08, emits `DASHA_HIERARCHY_COMPATIBILITY_BASELINE`, and is not a canonical result. Keep the branch and existing Wealth compatibility behavior; no new caller.
3. Career's `evaluateCareerReasoningHierarchy` has a legacy option; the production interpreter passes `useLegacyDashaCompatibility: false`. Product `dashaCareerHierarchy.ts::synthesizeCareerDashaHierarchy` → `dashaHierarchyUtils.ts::combineTimingHierarchy` uses the default shared resolver, not the opt-in matrix; effect-only repeat resolution remains a convergence issue for CW-01E.
4. Canonical default must not produce results for unapproved legacy combinations. The four approved rows require no compatibility flag; matching final effects in some legacy rows do not make two modes equivalent (dominance/dispositions/diagnostics can differ).
5. CW-09 `careerDashaSynthesis.ts::buildCareerDashaSynthesis` → `synthesizeCareerDashaPeriods` → `careerDashaScoring.ts::resolveCombinedCareerDashaEffect` is a distinct weighted compatibility path, not the shared resolver. No legacy hierarchy or weighted result may become C11 canonical activation authority or influence any canonical transit/timing input. CW-01E must demonstrate full input isolation; this freeze does not migrate consumers or claim that isolation already exists.
6. C11 alone concludes Career; CW-05 alone concludes Wealth. No new effects, weights, confidence, producer IDs, role catalogue, period selection, or Wealth methodology. Do not reinterpret absent or unresolved as neutral/non-activation or partial activation.

**CW-01A discrepancy:** [A4 source audit](CW-01-SOURCE-AUDIT.md#hierarchy-reproduction-and-call-path-reconciliation) records historical evidence at `13724d660a481d653792643400f2865f6c2da9ca`: historical `resolveDashaHierarchy` directly returned ACTIVATES/PD for DNA/DNA/ACTIVATES. On audited `58436fad1c035213f0891f627cbb39724a377f9f` (direct probes reproduced; call chains inspected statically), canonical default returns NOT_ASSESSED/null/NONE with MD governing; explicit compatibility returns DOES_NOT_ACTIVATE/MD; product default adapter returns NOT_ASSESSED/null/NONE. CW-09 does not accept ACTIVATES in its own effect vocabulary; analogous DNA/DNA/SUPPORTS yields MIXED. PR #217 merge changed only documentation, so production resolver at the freeze base is unchanged. No current PD-override defect is asserted.

## 8. Complete canonical state matrix (normative expansion of §§2.1–2.3)

The nine existing `TimingActivationEffect` inputs are ACTIVATES, PARTIALLY_ACTIVATES, CHALLENGES, DOES_NOT_ACTIVATE, STRONGLY_SUPPORTS, SUPPORTS, CONTRADICTS, UNKNOWN, INSUFFICIENT_DATA. They are **states, not an ordinal strength scale**. Use the following two finite tables and the relationship guard to define all 6,561 cells, not a numeric ordering or a new rule.

**Outcome keys** (all govern MD):

| Key | Resolution status | finalEffect | Dominant |
|---|---|---|---|
| N | NOT_ASSESSED | null | NONE |
| U | UNKNOWN | null | NONE |
| I | INSUFFICIENT_DATA | null | NONE |
| V | UNAVAILABLE | null | NONE |
| P | RESOLVED | PARTIALLY_ACTIVATES | AD |
| F | RESOLVED | PARTIALLY_ACTIVATES | AD |
| T | RESOLVED | PARTIALLY_ACTIVATES | AD |
| A | RESOLVED | CHALLENGES | MD |
| R | See relationship table | See relationship table | See relationship table |

P is approved nonactivating MD; F/T/A are approved favourable/neutral/adverse relationship groups. All other keys are unresolved. **Identity guard:** for any MD, AD, PD, PLANET_MISMATCH (including absent MD/AD identity when a relationship is supplied) overrides the matrix with I and DASHA_RELATIONSHIP_IDENTITY_MISMATCH. Otherwise the MD/AD grid applies. Relationship modes other than mismatch affect only R; missing relationship is allowed outside R. PD never affects the final cell.

| MD \ AD | ACTIVATES | PARTIALLY_ACTIVATES | CHALLENGES | DOES_NOT_ACTIVATE | STRONGLY_SUPPORTS | SUPPORTS | CONTRADICTS | UNKNOWN | INSUFFICIENT_DATA |
|---|---|---|---|---|---|---|---|---|---|
| ACTIVATES | N | N | N | N | N | N | N | N | N |
| PARTIALLY_ACTIVATES | N | N | N | N | N | N | N | N | N |
| CHALLENGES | R | N | N | N | R | R | N | U | I |
| DOES_NOT_ACTIVATE | N | N | N | N | N | P | N | U | I |
| STRONGLY_SUPPORTS | N | N | N | N | N | N | N | N | N |
| SUPPORTS | N | N | N | N | N | N | N | N | N |
| CONTRADICTS | R | N | N | N | R | R | N | U | I |
| UNKNOWN | U | U | U | U | U | U | U | U | U |
| INSUFFICIENT_DATA | I | I | I | I | I | I | I | I | I |

Relationship completeness table (R cells only, given matching identity):

| Mode | Fixture/condition | Outcome key |
|---|---|---|
| MISSING | No supplied assessment | V |
| FAVOURABLE | COMPLETE, favourable class | F |
| NEUTRAL | COMPLETE, neutral class | T |
| ADVERSE | COMPLETE, adverse class | A |
| INSUFFICIENT_DATA | Class insufficient, even if COMPLETE | I |
| UNASSESSED | COMPLETE but unclassified | N |
| UNAVAILABLE | Completeness or class unavailable | V |
| PARTIAL | PARTIAL completeness, regardless of apparently classified position (unless unavailable) | I |
| PLANET_MISMATCH | Any supplied record with unmatched or missing lord identity | I (global guard) |

Precedence for mixed availability: identity first; then for R, unavailable class/completeness before partial/insufficient; unassessed after those; unexpected completeness (outside typed vocabulary) maps to I with DASHA_HIERARCHY_RELATIONSHIP_COMPLETENESS_INVALID unless an earlier branch applies. No new approved rows. Hence the grid × nine relationship modes × nine PD states determines all 6,561 combinations; unresolved MD/AD cannot be resolved by PD.

## 9. Result and diagnostic oracle

| Outcome | AD disposition / explanationCode | PD disposition / explanationCode | concurrentChallenge |
|---|---|---|---|
| N/U/I/V | PRESERVED_NOT_APPLIED / AD_PRESERVED_UNRESOLVED | PRESERVED_NOT_APPLIED / PD_PRESERVED_UNRESOLVED | Absent |
| P | BOUNDED_BY_MD_ENVIRONMENT / APPROVED_NON_ACTIVATING_MD_AD_SUPPORT | Bounded PD states below / PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE | Absent |
| F | BOUNDED_BY_MD_ENVIRONMENT / FAVOURABLE_RELATIONSHIP_BOUNDS_AD | Bounded PD states below / PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT | Original MD challenge, FAVOURABLE |
| T | BOUNDED_BY_MD_ENVIRONMENT / NEUTRAL_RELATIONSHIP_BOUNDS_AD | Bounded PD states below / PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT | Original MD challenge, NEUTRAL |
| A | SUPPRESSED_BY_RELATIONSHIP / AD_SUPPORT_SUPPRESSED_BY_ADVERSE_RELATIONSHIP | PRESERVED_NOT_APPLIED / PD_PRESERVED_UNDER_ADVERSE_RELATIONSHIP | Absent |

For P/F/T the PD states ACTIVATES, PARTIALLY_ACTIVATES, SUPPORTS, STRONGLY_SUPPORTS use BOUNDED_BY_MD_ENVIRONMENT; all five other states use PRESERVED_NOT_APPLIED. This is a disposition, not a change in finalEffect. Concurrent challenge preserves level MD, the actual CHALLENGES or CONTRADICTS effect, its entire evidence array, relationship class and explanationCode MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD.

Preserve relationship diagnostic codes in input order, followed by the resolver diagnostic below if applicable; ordered deduplication of diagnostics only, never deduplication of original evidence IDs. No new rule/source IDs.

| Cell | Additional resolver diagnostic |
|---|---|
| PLANET_MISMATCH | DASHA_RELATIONSHIP_IDENTITY_MISMATCH |
| R / MISSING | DASHA_HIERARCHY_RELATIONSHIP_ASSESSMENT_UNAVAILABLE |
| DNA / DNA | DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED |
| DNA / CHALLENGES | DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CHALLENGES_NOT_APPROVED |
| DNA / CONTRADICTS | DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CONTRADICTS_NOT_APPROVED |
| Challenging MD / DNA | DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE |
| Challenging MD / CHALLENGES | DASHA_HIERARCHY_CHALLENGING_MD_AD_CHALLENGES |
| Challenging MD / CONTRADICTS | DASHA_HIERARCHY_CHALLENGING_MD_AD_CONTRADICTS |
| Challenging MD / PARTIALLY_ACTIVATES | DASHA_HIERARCHY_CHALLENGING_MD_AD_EFFECT_NOT_APPROVED |
| DNA / ACTIVATES, PARTIALLY_ACTIVATES, STRONGLY_SUPPORTS; unapproved MD ACTIVATES, PARTIALLY_ACTIVATES, STRONGLY_SUPPORTS, SUPPORTS (all AD) | DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED |
| All remaining typed cells | No additional diagnostic |

DNA means DOES_NOT_ACTIVATE. Identity guard takes precedence; preserve the supplied relationship record even on mismatch. For relationship status-only invalid completeness see §8.

## 10. Verification contract

- Exhaustive declarative MD/AD grid and relationship/outcome/PD tables independent of resolver implementation; assert every cell has exact original MD/AD/PD evidence, resolution, governance, dominance, relationship, concurrent challenge, subordinate dispositions and diagnostic codes.
- Approved groups: test every PD state across all concrete approved MD/AD/class combinations, with explicit final effects, not a comparison against the first actual result.
- Relationship identity/availability: missing MD identity, missing AD identity, wrong MD, wrong AD, both wrong, matching complete relationship, missing relationship, positional-class insufficient, unclassified, unavailable, partial with apparently favourable class, and unavailable precedence. Supplied mismatches block even rows not requiring relationship.
- Evidence preservation: empty, repeated, multiple and ordered IDs in all level and relationship inputs; original confidence copied only if supplied, untouched input, frozen result/nested arrays, no generated IDs, concurrent challenge for F/T, deterministic repeated evaluation.
- Compatibility: keep legacy opt-in tests and diagnostic assertion; direct production C9 call-site guard and interpreter legacy flag guard; no consumer migration in B.
