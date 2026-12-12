# CW-01 — MD/AD/PD Relationship-Aware Hierarchy Contract

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** Relationship-aware matrix frozen by CW01-DR-08; compatibility branches remain pending
**Base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Candidate SHA:** `da39177e22b3a798895b3332b824c78021e46725`
**Prepared:** 2026-12-05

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

These are retained as regression examples of the old resolver defect. Under v0.2.0, neither result is emitted as `ACTIVATES`; neither has an approved replacement effect, so both resolve to `NOT_ASSESSED`/`null`.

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
