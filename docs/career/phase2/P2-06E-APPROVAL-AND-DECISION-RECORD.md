# P2-06E — Approval and Decision Record

**Decision status:** PROPOSED taxonomy; CW-03 adverse-role activation DEFERRED.  
**Taxonomy version:** `1.0.0`  
**Career Domain Owner approval:** NOT RECORDED  
**Durable approval receipt:** NONE

## Version-controlled approval registry

The module's version-controlled approval registry requires `taxonomyVersion`,
`approvedRuleIds`, `decisionReference`, `ownerId`, `status`, and `scope`. The
current `1.0.0` record is `PROPOSED`, has an empty `approvedRuleIds` list, and uses
`NOT_RECORDED` sentinels for the decision reference and owner. These values
explicitly record the absence of approval; they are not receipt or owner IDs.

Only a registry entry with `status: APPROVED` and the candidate's exact `ruleId`
in `approvedRuleIds` can authorize a rule. Caller-supplied approval data cannot
add to or override this registry.

This registry is a version-controlled trust boundary. Before any `APPROVED`
entry is added, the project must define who is authorized to modify it and how
code review verifies that the `decisionReference` attests the durable owner
decision. No separate security subsystem is introduced here.

## Decision state

The five `CareerGraphEdgeType` entries are registered as `STRUCTURAL` and
`PROPOSED`. One explicit adverse composite candidate is included under `ASPECTS`
to exercise the evidence/validation pipeline, but it is also `PROPOSED`. It does
not make a bare aspect adverse and cannot activate P2-07B.

No taxonomy entry or approval-registry record is `APPROVED`. Fully formed
test-only approval objects are fixtures for proving callers cannot self-authorize;
they are not decision receipts.

## Pending owner decisions

The Career Domain Owner must provide a durable decision covering:

1. taxonomy categories and which, if any, relationship facts are adverse;
2. polarity, directionality, and reciprocity rules;
3. composite-rule necessity and exact evidence requirements;
4. identity/deduplication and provenance requirements;
5. missing, unavailable, and conflicting evidence behavior;
6. positive, negative, and non-trigger examples; and
7. explicit approval scope, version, and durable receipt reference.

These are not implied by P2-06A–D, DREC-02/G07, or engineering implementation.
Until the decision and subsequent implementation/sign-off exist, `hasChallengingRelationship()`
remains `return false`; no adverse participant-role behavior is activated.

## Scope and exclusions

This PR creates a proposal-only taxonomy, evidence contract, registry, validator,
diagnostics, tests, and documentation. It does not modify participant-role code or
policies, P2-06A–D, C4–C11, Dasha/transit/timing, or any production reasoning.
CW-03 remains BLOCKED pending P2-06 approval.
