# P2-06E — Adverse Relationship Evidence Contract

**Contract version:** `1.0.0`  
**Status:** PROPOSED; no adverse edge is active in production.

## Record shape

`AdverseRelationshipEvidence` references existing P2-01 graph types and P2-07B
`ParticipantId` values. It carries:

- taxonomy version, relationship type, and rule ID;
- participant and CORE participant IDs;
- the exact graph edge `identityKey`;
- evidence identity, candidate classification, direction, and availability;
- a copy of the graph edge's `CareerGraphProvenance`.

The module does not add a parallel graph model or infer source, rule, or parent IDs.

## Evidence identity

The semantic identity formula is:

```text
P2-06E:EVIDENCE:{taxonomyVersion}:{ruleId}:{participantId}:{coreParticipantId}:{relationshipIdentityKey}
```

Each component is encoded independently with `encodeURIComponent` before joining
with colons. This keeps existing colon-containing participant IDs and graph
identity keys unambiguous. The identity is opaque: consumers must not parse it.

Deduplication is by this semantic identity. Identical records are deduplicated and
provenance arrays are canonicalized (unique, sorted, frozen). Conflicting
classification/direction/availability under one identity is an explicit error or
an `UNRESOLVED` conflict diagnostic; first-wins behavior is prohibited.

## Provenance validation

Evidence must resolve `relationshipIdentityKey` to exactly an edge in the supplied
`CareerAstroGraph`, with matching `CareerGraphEdgeType`. Evidence `sourceIds`,
`ruleIds`, and `parentIds` must match that edge's provenance exactly after
deterministic set normalization. `sourceIds` and `ruleIds` must be non-empty;
`parentIds` may be empty. Missing or fabricated provenance yields a diagnostic and
`UNRESOLVED`.

The validator does not parse graph identity strings. It uses exact `identityKey`
lookup and verifies participants against graph nodes and edge endpoints.

## Classification and approval

The taxonomy and its five base entries are PROPOSED. A candidate `ADVERSE` record
cannot produce an accepted adverse result unless:

1. its relationship resolves to an actual edge;
2. participant membership, direction, relationship type, and provenance validate;
3. its rule matches the registered composite rule; and
4. the versioned composite rule itself is marked `APPROVED`; and
5. an `APPROVED` decision matches the taxonomy version and includes a non-empty
   durable `ownerReference` and `ownerId`.

With the current proposal registry, the composite rule is marked `PROPOSED`, so
the adverse candidate remains `UNRESOLVED` with `APPROVAL_REQUIRED`, even if a
test caller supplies an approved decision object. The test fixture cannot override
the versioned taxonomy and is not an owner approval or production record.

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
