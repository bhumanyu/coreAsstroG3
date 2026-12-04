# CW-04 — Cutover and Rollback

**Contract:** CW-00 v1.1.0  
**Base SHA inspected:** `8984f484d5c1ecdfbab055c1a7ac1d64b6d121520`

## Cutover state

The production Career authority was already C11 at the inspected base. `interpretCareerV2` builds the final canonical C11 result, adapts it to the existing `DomainConclusion`, and stores it in `canonicalCareerFinalSynthesis`. The `careerFinalSynthesis` field is retained for compatibility, but must not be used to calculate, adjust, combine, or replace the C11 result.

This change closes two legacy leaks outside the domain result:

1. Career AI context no longer emits the legacy synthesis as a second final-synthesis fact; canonical Career output is carried through `canonicalC11`.
2. Golden acceptance adapters no longer use legacy Career synthesis when canonical C11 is missing. Wealth keeps its separate existing final-synthesis projection.

The life-analysis view model continues carrying its legacy field for compatibility and separately carries `canonicalFinalSynthesis`. Its type now marks the legacy field compatibility-only. Consumers requiring Career conclusion status/direction/strength must use the canonical field. An absent/invalid C11 result must remain absent/limited/unavailable; it must never activate a legacy fallback.

No chart, Dasha, transit, or divisional calculation changed. No C11 semantic rule or public domain return type changed. The `CareerFinalSynthesisIntegrationInput` contract remains frozen.

## Rollback / containment

- **Do not roll back to legacy authority.** A rollback must not make `careerFinalSynthesis` a source of Career final status/direction/strength or a fallback for missing/insufficient C11.
- If an AI projection regression occurs, contain it by suppressing the affected Career AI explanation/projection until canonical C11 is available. Preserve the domain C11 result and the Wealth pathway independently.
- If an integration regression affects the domain conclusion, disable/revert only the faulty downstream projection change and keep the C11 adapter as the domain authority. Do not bypass missing/insufficient C11 with legacy synthesis.
- If evidence continuity fails, surface the existing validation failure; do not lower reference requirements or merge unsupported evidence.
- CW-03 remains disabled/blocked in every rollback state. Do not activate `hasChallengingRelationship` or invent adverse-edge behavior.
- Any code rollback should be an explicit, reviewed revert against the exact affected revision, with the C11-only authority boundary preserved and focused tests rerun. No destructive workspace reset or unreviewed compatibility switch is part of this procedure.

## Current gate

The CW-04 convergence semantics have Career Domain Owner approval recorded in [CW-04-OWNER-APPROVAL.md](CW-04-OWNER-APPROVAL.md). This is not a release cutover approval: the candidate SHA is unavailable while changes are uncommitted, six Gate-1 cases remain blocked, and full exact-candidate/browser/release validation has not run. See the [validation report](CW-04-VALIDATION-REPORT.md).
