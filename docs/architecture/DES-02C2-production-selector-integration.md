# DES-02C2 — Production selector integration (work in progress)

Base: `936cf73`. Branch: `feat/des-02c2-production-selector-integration`.

## Intended contract

1. Producer `AiContext` passes through `adaptExplanationSelectionInput` before evidence truncation.
2. `select` returns `COMPLETE`, `PARTIAL` or `INSUFFICIENT`.
3. `INSUFFICIENT` returns no `ExplanationContext` and must not dispatch to a provider. The server must still settle any reserved governance lease as `REJECTED`.
4. `COMPLETE` and `PARTIAL` can materialize a graph (`READY`), subject to strict provenance/dependency validation.
5. Selection-stage `maxSelected`, `maxCandidates` and optional byte measurement are **not** the catalog's 24 claims / 80 choices / 12 KiB / 2048-byte statement constraints. The existing catalog remains authoritative for serialized provider admission.
6. Canonical candidate IDs are source locators; evidence candidate IDs are occurrence IDs. Relationship and rule materialization must validate dependencies against selected candidate IDs, never semantic aliases.

## Failure behavior

- Missing required canonical: no READY graph.
- Missing selected evidence source reference: throw.
- Selected relationship with missing endpoint or invalid provenance: throw.
- Selected rule with unresolved, unselected or wrongly typed associated finding dependency: throw.
- Invalid selected-period reference: no derived period reference, relationship or claim target.

## Verification status

**Not yet integrated or validated.** The current branch contains the new orchestration and strict materializer modules, but does not yet contain the legacy builder façade, product/server wiring or the C2-01–C2-24 regression matrix. Do not merge or enable this branch in production until those changes and full CI are complete.

## Open parity work

- Move `assessmentStatus` to a shared module to remove the adapter/builder import cycle before introducing the façade.
- Preserve legacy diagnostics, including producer exclusions and unresolved assessment/rule links, or explicitly specify a verified compatible replacement.
- Compare all graph node kinds against uncapped legacy graph behavior using synthetic contexts.
- Verify mandatory failure settlement in both production paths.
