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

If a catalogue entry passes the operative-entry check but this scaffold has no validated application adapter for it, the overall result is `BLOCKED`; its dimensions remain `NOT_ASSESSED`.

## Layer placement decision

The per-planet evaluator scaffold remains temporarily under `src/engine/themeInterpretation/wealthPerPlanetDasha/`. This is an integration-stage placement: it currently consumes `WealthTimingEvidence`, which is owned by the theme-interpretation layer, and is exposed only through that layer's context adapter. It contains no approved Wealth role or activation reasoning. This is not the intended long-term parallel to Career's `src/domain/career/careerDasha/`; the CW-01 spec's domain-module placement remains the target.

Migration path: once the Wealth owner has approved the role, evidence, and application contracts, move the evaluator, catalogue, and domain-owned period/assessment types into `src/domain/wealth/wealthDasha/`. Keep the theme adapter in `src/engine/themeInterpretation/` and have it translate `WealthTimingEvidence` into a domain-owned timing-only input contract. The domain package must not import engine/theme types. Move the focused tests with the domain package and update only the adapter imports; retain the current non-promotion behavior during the move.

## Deliberate non-goals

This implementation does not approve the proposed H2/H11/H9/H5 dimension mappings, define new Wealth role names, infer condition from planetary strength, add activation rules, or change CW-05. It does not change Career's C11 authority. These require explicit domain-owner decisions and traceable rule/evidence contracts before becoming operative.

## Validation

Implementation SHA: `a1c45e603bbfb50866785ab8091f63ab7d01cffa`

Validation was run on branch `feat/cw-01-contract-safe-catalogue-wealth-dasha` at `e1ffb5f7bdcd6ef4b902ae9a0575feac86442298`, after merging main. The evaluator and test files are unchanged between the implementation SHA and validated revision.

| Check | Result |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Focused Wealth and Career Dasha tests | **EXECUTED — PASS:** 9 test files, 312 tests passed. Command: `npx vitest run src/engine/themeInterpretation/wealthPerPlanetDasha src/domain/career/careerDasha`. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| `npm run lint`, full test suite, production build | **NOT_RUN.** |
