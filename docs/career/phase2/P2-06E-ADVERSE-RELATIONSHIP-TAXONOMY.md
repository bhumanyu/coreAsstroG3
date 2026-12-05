# P2-06E — Adverse Relationship Taxonomy

**Taxonomy version:** `1.0.0`  
**Status:** PROPOSED; adverse classification is not approved or wired into P2-07B.

## Purpose and boundary

This document defines a versioned contract for evaluating an explicit graph
relationship as a possible adverse relationship between a participant and a CORE
participant. It reuses `CareerGraphEdgeType` and `CareerGraphEdge`; it does not add
graph edge types, infer astrology, calculate roles, or activate
`hasChallengingRelationship()`.

All five graph edge types are structural facts. None is adverse by default.
Missing or conflicting evidence is never treated as adverse.

## Classification and availability

Classification states are distinct:

| State | Meaning |
|---|---|
| `STRUCTURAL` | A graph relationship with no approved adverse interpretation. |
| `ADVERSE` | A registered adverse composite is satisfied and approved by a durable owner decision. |
| `NON_ADVERSE` | Required evidence is available, resolves to the graph, and does not qualify under an approved adverse rule. |
| `UNRESOLVED` | Evidence is expected or supplied but its relationship, identity, provenance, direction, or approval cannot be resolved. |
| `UNAVAILABLE` | Required evidence is explicitly unavailable. This is not a negative finding. |

Availability is separately `AVAILABLE`, `UNAVAILABLE`, or `UNRESOLVED`.
`UNRESOLVED` may become `NON_ADVERSE` only after previously missing evidence
becomes available and is evaluated against an approved rule; the validator does not
silently convert missing evidence into a negative or adverse result.

## Structural edge taxonomy

Each entry is `STRUCTURAL` and `PROPOSED` in version `1.0.0`.

| `CareerGraphEdgeType` | Direction | Reciprocity | Baseline classification |
|---|---|---|---|
| `LORD_OF` | `SOURCE_TO_TARGET` | `NOT_REQUIRED` | `STRUCTURAL` |
| `OCCUPIES` | `SOURCE_TO_TARGET` | `NOT_REQUIRED` | `STRUCTURAL` |
| `ASPECTS` | `SOURCE_TO_TARGET` | `NOT_REQUIRED` | `STRUCTURAL` |
| `CONJUNCT` | `UNDIRECTED` | `INTRINSIC` | `STRUCTURAL` |
| `EXCHANGES` | `BIDIRECTIONAL` | `INTRINSIC` | `STRUCTURAL` |

`INTRINSIC` means the edge's frozen semantics already carry undirected or
bidirectional meaning; the validator does not require inventing a reverse edge.
`REVERSE_EDGE_REQUIRED` is available for future approved taxonomy entries, but none
of these initial entries uses it. Its reverse-edge behavior is tested with a
fixture entry only; the fixture does not change registered taxonomy semantics.

All validated records must resolve to an edge connecting the declared pair.
Directed entries require the endpoint order specified above; `UNDIRECTED` and
`BIDIRECTIONAL` entries accept either order. The `LORD_OF` and `OCCUPIES`
structural tests exercise planet-to-house endpoints.

The graph's other endpoint is recorded as `relationshipTargetNodeId` and may be
a planet or house. A house target is valid structural evidence, but is never a
CORE participant. An adverse candidate requires a separate `coreParticipantId`
that resolves to the same relationship-target planet node.

The taxonomy describes graph direction, not directional benefit or harm. In
particular, `ASPECTS`, `CONJUNCT`, and `EXCHANGES` alone never establish an adverse
relationship.

## Proposed composite rule

The `ASPECTS` entry contains a single explicitly **PROPOSED** candidate:

- Rule: `P2-06E-PROPOSED-ADVERSE-ASPECT-TO-CORE`
- Candidate classification: `ADVERSE`
- Required direction: participant/source → CORE participant/target
- Requirement: explicit relationship edge, resolved participants, exact graph
  provenance, a planet-valued `coreParticipantId` matching the relationship
  target, and a durable owner approval for this taxonomy version.
- A bare `ASPECTS` edge is only structural and is insufficient.

The proposal is a pipeline exercise point, not an approved taxonomy decision.
Both the versioned composite rule and a matching version-controlled approval
registry record must be approved, and that record must list the exact rule ID.
A caller-supplied approval cannot override the registry's `PROPOSED` status or
empty approved-rule set; until these are formally versioned as approved, the
validator returns `UNRESOLVED` with `APPROVAL_REQUIRED`, never `ADVERSE`.

## Directionality, reciprocity, and conflicts

Direction is checked against the actual edge endpoints and the taxonomy entry.
Reciprocity is checked only when the entry explicitly requires a reverse edge.
Conflicting evidence for one semantic identity is reported as unresolved; evidence
is not selected by input order or silently merged across classifications.

## Pending owner decisions

The Career Domain Owner must decide whether any candidate relationship may be
adverse, which directions and reciprocal forms qualify, and whether a composite
rule is needed. The owner must also approve polarity/identity semantics,
missing/conflicting evidence behavior, positive/negative/non-trigger examples,
the evidence contract, and a durable decision receipt. P2-06E does not substitute
for that approval. CW-03 remains BLOCKED until those decisions and downstream
implementation/sign-off are complete.
