# P2-06E — Adverse Relationship Evidence Contract

**Contract version:** `1.0.0`  
**Status:** PROPOSED; no adverse edge is active in production.

## Record shape

`AdverseRelationshipEvidence` references existing P2-01 graph types and P2-07B
`ParticipantId` values. It carries:

- taxonomy version, relationship type, and rule ID;
- participant ID and graph `relationshipTargetNodeId`;
- optional `coreParticipantId`, present only when the edge's other endpoint is a
  planet node;
- the exact graph edge `identityKey`;
- evidence identity, candidate classification, direction, and availability;
- a copy of the graph edge's `CareerGraphProvenance`.

`candidateClassification` is a proposal made by the constructor, not a validated
finding. Only the validator's result `classification` is authoritative. The module
does not add a parallel graph model or infer source, rule, or parent IDs.

## Evidence identity

The semantic identity formula is:

```text
P2-06E:EVIDENCE:{taxonomyVersion}:{ruleId}:{participantId}:{relationshipTargetNodeId}:{relationshipIdentityKey}
```

Each component is encoded independently with `encodeURIComponent` before joining
with colons. This keeps existing colon-containing participant IDs and graph
identity keys unambiguous. The identity is opaque: consumers must not parse it.
Using `relationshipTargetNodeId` keeps house-endpoint structural evidence uniquely
identified without treating a house as a CORE participant.

Deduplication is by this semantic identity. Exact duplicate occurrences are
deduplicated only when every semantic field, including provenance, agrees after
deterministic set normalization. A disagreement in candidate classification,
direction, availability, relationship type, participant IDs, rule ID, or
provenance under one identity is an explicit error or an `UNRESOLVED`
`CLASSIFICATION_CONFLICT`; first-wins behavior is prohibited. Distinct source
records are not silently merged by P2-06E: upstream graph construction owns
combining distinct sources into the resolved edge provenance.

## Provenance validation

Evidence must resolve `relationshipIdentityKey` to exactly an edge in the supplied
`CareerAstroGraph`, with matching `CareerGraphEdgeType`, and connect exactly the
declared participant/relationship-target pair. Directed relationships must use
the endpoint order declared by the taxonomy; undirected and bidirectional
relationships accept either endpoint order. `LORD_OF` and `OCCUPIES` may identify
a graph house node as `relationshipTargetNodeId`, but a house is not a CORE
participant and cannot qualify an ADVERSE candidate.

An ADVERSE candidate additionally requires a present `coreParticipantId` that
resolves to a `PLANET` node and equals the planet relationship target. Missing
core nodes report `CORE_PARTICIPANT_NOT_FOUND`; a missing or non-planet core
reports `CORE_PARTICIPANT_NOT_PLANET`.

The constructor rejects an explicitly requested composite adverse rule when the
relationship target is not a planet. If the composite rule would otherwise be
selected implicitly for a house-targeted edge, it instead emits structural
evidence using the taxonomy entry's structural rule ID. This is a construction
guard only: the validator independently rejects any hand-constructed ADVERSE
record without a valid planet CORE participant.

Evidence `sourceIds`, `ruleIds`, and `parentIds` must match the resolved edge's
provenance exactly after deterministic set normalization. `sourceIds` and `ruleIds`
must be non-empty; `parentIds` may be empty. This validates provenance
**continuity**—the evidence copy matches the resolved graph edge. Provenance
**authenticity**—whether source and rule IDs are real—is owned by upstream graph
construction. P2-06E cannot detect fabricated IDs if the same IDs are already
present on the edge. Repeated occurrences of the same edge with the same resolved
provenance are duplicates; distinct source records must be combined and validated
upstream before the evidence is constructed.

The validator does not parse graph identity strings. It uses exact `identityKey`
lookup and verifies participants against graph nodes and edge endpoints.

## Classification and approval

The taxonomy and its five base entries are PROPOSED. A candidate `ADVERSE` record
cannot produce an accepted adverse result unless:

1. its relationship resolves to an actual edge;
2. participant membership, direction, relationship type, and provenance validate;
3. its rule matches the registered composite rule; and
4. the versioned composite rule itself is marked `APPROVED`;
5. a version-controlled approval registry record matches the taxonomy version,
   lists the exact rule in `approvedRuleIds`, and has a durable `decisionReference`,
   `ownerId`, and `scope`.

The optional caller-supplied approval is only checked against the version-controlled
registry; it cannot authorize a rule. The current registry contains only a
`PROPOSED` record with an empty `approvedRuleIds` set and explicit
`NOT_RECORDED` decision/owner sentinels. Therefore the adverse candidate remains
`UNRESOLVED` with `APPROVAL_REQUIRED`, even if a caller supplies a fully formed
`APPROVED` object. Test fixtures are not owner approvals or production records.

Natural maleficence, weakness, debilitation, or conjunction-only inference is not
an adverse evidence source. The evidence contract has no such input field. No
missing value is treated as negative evidence.

## Conflict and availability policy

- `UNAVAILABLE`: the source explicitly states required evidence is unavailable.
- `UNRESOLVED`: identity, graph membership, provenance, direction, rule, or approval
  cannot be validated.
- `NON_ADVERSE`: available and valid structural evidence does not qualify under an
  approved adverse rule.
- `ADVERSE`: only an approved and fully validated composite rule may produce it.

If duplicate semantic identities disagree on classification, the batch result is
`UNRESOLVED` with `CLASSIFICATION_CONFLICT`. No result is chosen by ordering.

All evidence/result records and arrays emitted by this module are frozen. Sorting
uses deterministic lexical ordering.
