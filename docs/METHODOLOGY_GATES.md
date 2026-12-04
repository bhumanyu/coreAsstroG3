# Remediation methodology gates

Baseline: `0f151048122f7c51769856f0d50430ca752826d1` (`main`, verified 2026-12-04).

This document records the boundaries for remediation work that cannot be
implemented safely from the current contracts. A missing method must remain
unavailable; it must not be replaced with planet-specific heuristics, inferred
ephemeris values, or event predictions.

## Career adverse-edge detection (C-01)

`hasChallengingRelationship` deliberately remains unavailable. The canonical
`CareerGraphEdgeType` union currently contains only `LORD_OF`, `OCCUPIES`,
`ASPECTS`, `CONJUNCT`, and `EXCHANGES`. None is defined as an adverse
relationship. Treating any of them as adverse would manufacture a rule and
would violate the existing natural-maleficence guard.

Before enabling `ADVERSE_EDGE`, approve and version a taxonomy that states:

1. which edge/fact types are adverse;
2. directionality and whether the relation must be reciprocal;
3. the source evidence and rule identifiers required for each edge;
4. how conflicts with an adverse planetary condition are represented; and
5. test fixtures for adverse, non-adverse, and natural-malefic-only cases.

When that taxonomy exists, update both participant-role policies and add
regression tests that preserve the independent `isChallenging` flag without
changing a participant's primary CORE/SUPPORTING/MODIFIER role.

## Career and Wealth Dasha/transit synthesis (C-02)

The current hierarchy combines supplied timing evidence. It is not approval to
derive new per-planet Career or Wealth activation. A future proposal must keep
these concepts separate:

- structural promise and domain relationship;
- planetary strength/capacity;
- directional auspiciousness/challenge; and
- Dasha activation and transit modification.

The proposal must define the all-Graha contract, domain adapters, missing and
partial evidence behavior, MD/AD/PD interaction, and transit target/role/
strength. Career and Wealth must retain separate domain evidence and must not
share a conclusion authority. No Jupiter-specific rule or event prediction is
authorized by this gate.

## Wealth D2 confirmation (C-03)

Wealth D2 remains `UNAVAILABLE`. Do not copy D10 behavior or imply D2 support
or contradiction in product text. Implementation requires an approved D2
methodology, input/evidence contracts, independently validated reference data,
and integration tests that show unavailable data does not become a negative
conclusion.

## Independent astronomical validation and skipped tests

The Moon-anchor reference test stays skipped until values and settings from an
independent source are checked in with their provenance. Engine-generated
values cannot validate the same engine. Every other skipped test needs an
owner, rationale, review date, and an allowlist entry before release acceptance.

## Release gate

Do not mark a gated capability complete until its written methodology, source
data provenance, tests, and product-facing unavailable behavior have all been
reviewed together.
