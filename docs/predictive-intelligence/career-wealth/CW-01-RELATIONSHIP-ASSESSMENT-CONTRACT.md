# CW-01 — MD/AD Relationship Assessment Contract

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision:** Positional grouping and directional/reciprocal precedence frozen by CW01-DR-08
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** PENDING — implementation is uncommitted
**Prepared:** 2026-12-05

## 1. Ownership and scope

This assessment supplies a deterministic MD-lord/AD-lord relationship to the canonical Dasha hierarchy. The shared function consumes already-resolved planet house positions; it does not read chart state, calculate planetary placements, calculate Dasha periods, or infer relationship from final activation effects. Career and Wealth adapters own acquisition of the position inputs and must not share domain evidence.

The hierarchy consumes this assessment as an input. It does not reconstruct the assessment. Compound friendship is a separate, optional source dimension and does not change the frozen positional result.

## 2. Positional classification

Inputs are actual natal house numbers for the MD and AD lords, each an integer from 1 through 12. The assessment retains both directional relative positions:

- `adLordFromMdLordHouse`: AD lord's house counted from MD lord;
- `mdLordFromAdLordHouse`: MD lord's house counted from AD lord.

The relative house is calculated from supplied houses only:

```text
relativeHouse(from, to) = ((to - from + 12) % 12) + 1
```

No placement is derived or recalculated by the caller-independent assessment function.

| Relative position | Classification when used as the AD-from-MD position |
|---|---|
| 2, 3, 4, 5, 9, 10 | `FAVOURABLE` |
| 11 | `NEUTRAL` |
| 6, 8, 12 | `ADVERSE` |
| 1, 7, or any unlisted value | `UNASSESSED` |

### Directional and reciprocal precedence

Both directions are classified and retained. The approved precedence is:

1. If either the AD-from-MD position or the reciprocal MD-from-AD position is in 6/8/12, the positional class is `ADVERSE`.
2. Otherwise use the AD-from-MD position's grouping in the table above.
3. If that position is 1, 7, or unlisted, the result is `UNASSESSED`; reciprocal favourable/neutral classification does not fill in an unclassified forward result.

Consequences:

- AD in 2nd from MD and MD in 12th from AD: positional class `ADVERSE`, `reciprocalAdverse: true`.
- AD in 12th from MD and MD in 2nd from AD: positional class `ADVERSE`, `reciprocalAdverse: false`; the adverse trigger is directional, not reciprocal.
- AD in 11th from MD and MD in 3rd from AD: positional class `NEUTRAL`; forward classification controls because neither direction is adverse.
- Same-house or seventh-from relationship: `UNASSESSED`, not `NEUTRAL`.

The rule IDs emitted by the implementation are:

- `CW-01-REL-POSITIONAL-CLASSIFICATION-V1` for the position-grouping rule;
- `CW-01-REL-RECIPROCAL-ADVERSE-V1` when the reciprocal adverse trigger is true.

These are the versioned IDs for the frozen rules in this contract. Do not generate rule IDs from planet names, house numbers, or text.

## 3. Friendship dimension

`compoundFriendship` is independently supplied when an approved producer provides it:

`FRIEND | NEUTRAL | ENEMY | MIXED | UNAVAILABLE | NOT_ASSESSED`

The assessment function does not calculate natural, temporary, or compound friendship. It preserves the supplied compound result separately from `positionalClass`. When supplied friendship conflicts with the positional classification, retain both and emit `DASHA_RELATIONSHIP_COMPOUND_FRIENDSHIP_CONFLICT`; the hierarchy uses the positional class only. No weights or friendship-to-position override are permitted.

## 4. Relationship state and completeness

`DashaRelationshipClass` values:

- `FAVOURABLE`, `NEUTRAL`, `ADVERSE`: positions were assessed and classified.
- `UNASSESSED`: required positions were available, but no positional class is defined by this rule.
- `INSUFFICIENT_DATA`: required position evidence is incomplete or invalid.
- `UNAVAILABLE`: the position producer is unavailable.

`DashaRelationshipCompleteness` is separate:

- `COMPLETE`: both valid house positions were assessed;
- `PARTIAL`: one or both positions are missing, invalid, or explicitly incomplete;
- `UNAVAILABLE`: position producer cannot provide the data.

Mappings:

| Position evidence | Positional class | Completeness | Hierarchy resolution when relation is required |
|---|---|---|---|
| Both positions complete and grouped | Grouped result | `COMPLETE` | Apply the matching frozen relationship row. |
| Both positions complete but 1/7/unclassified | `UNASSESSED` | `COMPLETE` | `NOT_ASSESSED`; do not default to neutral. |
| Missing/invalid/partial position | `INSUFFICIENT_DATA` | `PARTIAL` | `INSUFFICIENT_DATA`. |
| Position producer unavailable | `UNAVAILABLE` | `UNAVAILABLE` | `UNAVAILABLE`. |

`reciprocalAdverse` semantics:

- `true`: the reciprocal position was assessed and is in 6/8/12;
- `false`: the reciprocal position was assessed and is not in 6/8/12;
- `null`: the reciprocal position could not be determined.

## 5. Provenance and diagnostics

`sourceEvidenceIds` is an exact pass-through of actual input occurrence IDs. Preserve order and do not fabricate IDs. The current Horoscope position contract may not provide occurrence IDs; in that case preserve an empty array and add `DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE`. Missing IDs are not replaced with generated planet/house strings.

`appliedRuleIds` contains only the versioned relationship rule IDs that were actually applied. `diagnosticCodes` identifies incomplete, unavailable, invalid, unclassified, missing-provenance, or friendship-conflict conditions. All arrays and the assessment object are immutable.

## 6. Implementation and authority

The pure implementation is [dashaRelationshipAssessment.ts](../../../src/domain/reasoning/dashaRelationshipAssessment.ts), with focused cases in [dashaRelationshipAssessment.test.ts](../../../src/domain/reasoning/dashaRelationshipAssessment.test.ts). It is shared structural logic for a frozen domain rule, not a second final-synthesis authority. C11 remains the sole Career final authority; CW-05 remains the sole Wealth final authority.

The relationship-aware hierarchy's row semantics and owner record are in [CW-01 MD/AD/PD Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md) and [CW-01 Decision Record](CW-01-DECISION-RECORD.md).
