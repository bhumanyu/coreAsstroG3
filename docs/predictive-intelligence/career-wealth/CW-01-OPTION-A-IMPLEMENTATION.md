# CW-01 Option A — Contract-safe implementation boundary

**Catalogue version:** Career Dasha Linkage 0.1.0; Wealth per-planet Dasha 0.1.0
**Implementation state:** Contract-safe engineering scaffold; owner approval pending
**Base:** `c1a4c3454804aece28cdaad5bb55997c00b54f5a`

## Career catalogue closure

The existing Career catalogue remains the authoritative candidate inventory. Its entries remain `PROPOSED`, the approval registry remains empty, and the existing approval resolver remains the only route to an operative Career linkage rule. No role vocabulary or house mapping is upgraded by this implementation. The new closure test protects these invariants.

Existing Career C4–C8 evidence collection, C9 hierarchy resolution, and C11 final authority are not replaced. Missing C5/C6 evidence identity remains missing; no occurrence, root, parent, or rule identifiers are manufactured.

## Independent Wealth per-planet Dasha model

The new Wealth evaluator emits one independent result for each supplied canonical MD, AD, and PD period. It preserves supplied period identity and interval values and does not recalculate Vimshottari periods.

The model exposes four independent dimensions: `ACCUMULATION`, `GAINS`, `FORTUNE`, and `SPECULATION`. Because the Wealth role catalogue has no owner-approved entries, every dimension currently returns:

- linkage: `NOT_ASSESSED`;
- role: `NOT_ASSESSED`;
- condition: `NOT_ASSESSED`;
- direction: `UNAVAILABLE`;
- activation effect: `null`.

The existing `WEALTH_DASHA_TIMING_001` observation can be passed through as bounded legacy timing evidence. It is never interpreted as a role, Wealth strength, direction, or activation effect. No Career evidence or Career rule is imported. D2 remains outside this model and unavailable.

An entry becomes operative only when the registry validates its owner, approval reference, dimension-specific scope, version, and every rule ID. If an operative entry has no application adapter, only its own dimension is `BLOCKED`; its linkage, role, condition, direction, and activation fields remain non-operative.

## Layer placement decision

Domain-owned period, catalogue, approval, assessment types, evaluator, and evaluator tests now live under `src/domain/wealth/wealthDasha/`, parallel to Career's `src/domain/career/careerDasha/`. The package owns a timing-only input contract and does not import engine/theme types.

The adapter remains in `src/engine/themeInterpretation/wealthPerPlanetDasha/`. It translates the canonical Dasha interpretation and already-produced `WEALTH_DASHA_TIMING_001` evidence into domain inputs; it does not recalculate timing. `interpretWealthTheme` exposes the per-planet assessments as a separate additive output after synthesizing its existing conclusion. They are not added to the theme evidence or conclusion inputs, and are not passed to `interpretWealthV2`; CW-05 remains the sole final Wealth authority.

Each catalogue entry is checked only against its own dimension. Overall status uses the explicit worst-dimension order `BLOCKED`, `UNAVAILABLE`, `NOT_ASSESSED`, then `ASSESSED`; accordingly, a single unimplemented operative Gains entry blocks Gains and makes the aggregate `BLOCKED`, while other dimensions remain independently `NOT_ASSESSED`. Approval-pending and unimplemented-entry diagnostics are distinct.

## Deliberate non-goals

This implementation does not approve the proposed H2/H11/H9/H5 dimension mappings, define new Wealth role names, infer condition from planetary strength, add activation rules, or change CW-05. It does not change Career's C11 authority. These require explicit domain-owner decisions and traceable rule/evidence contracts before becoming operative.

## Validation

The original scaffold was validated at implementation SHA `a1c45e603bbfb50866785ab8091f63ab7d01cffa` on branch `feat/cw-01-contract-safe-catalogue-wealth-dasha` at `e1ffb5f7bdcd6ef4b902ae9a0575feac86442298`, after merging main. That historical validation covered 9 test files and 312 tests.

Implementation SHA: `ea7a33779be044b0bfff4649d98f2da1bbbdedca`

The domain migration and pipeline integration were validated from the working tree based on branch HEAD `e8e7156f7f3e4baf7655d4b88b2966f0eebb8470`; that validated source state is implementation SHA `ea7a33779be044b0bfff4649d98f2da1bbbdedca`.

| Check | Result |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Focused Wealth and Career Dasha tests | **EXECUTED — PASS:** 11 test files, 413 tests passed. Command: `npx vitest run src/domain/wealth/wealthDasha src/engine/themeInterpretation/tests/wealthThemeInterpretation.test.ts src/domain/wealth/WealthDomainInterpreterV2.test.ts src/domain/career/careerDasha`. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| `npm run lint`, full test suite, production build | **NOT_RUN.** |
