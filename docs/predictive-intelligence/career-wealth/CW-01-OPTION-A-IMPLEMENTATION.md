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

## Deliberate non-goals

This implementation does not approve the proposed H2/H11/H9/H5 dimension mappings, define new Wealth role names, infer condition from planetary strength, add activation rules, or change CW-05. It does not change Career's C11 authority. These require explicit domain-owner decisions and traceable rule/evidence contracts before becoming operative.

## Validation

Tests are added for per-period independence, canonical identity preservation, non-operative catalogue behavior, and legacy evidence non-promotion. Run the repository's normal `npm run lint` and focused Vitest suites in an environment with the repository dependencies installed before merge. This document does not claim those commands have been run.
