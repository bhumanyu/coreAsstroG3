# DES-02C2 — Production selector integration

Base: `936cf73`. Branch: `feat/des-02c2-production-selector-integration`.

## Pipeline and authority

`AiContext → adaptExplanationSelectionInput → select → (INSUFFICIENT | materializeExplanationContext)`.

- `COMPLETE` and `PARTIAL` map to `READY`; `INSUFFICIENT` returns no graph and is never sent to a provider.
- `buildExplanationContext` is a source-compatible façade; it throws `InsufficientExplanationSelectionError` for `INSUFFICIENT`. Its deprecated `maxSupplementalEvidence` option is accepted but **ignored**. The former independent 60-supplemental truncation is removed.
- Product execution returns an existing safe error shape with `providerExecutionOutcome: NOT_STARTED`; no router request occurs.
- Server execution records `REJECTED` on `INSUFFICIENT` and uses its pre-existing single `governance.finish()` settlement path; catalog and provider are bypassed.
- `projectExplanationAssessments` owns assessment statuses, statements, IDs, source priority and duplicate-theme handling. The materializer consumes its original nodes; it never fabricates assessment text.
- Canonical candidate IDs are source locators; evidence candidate IDs are occurrence IDs. Materialization validates relationship identity, endpoint owner/kind/selection and rule-associated-finding dependencies.

## Capacity and diagnostics

Selection-stage `maxSelected` / `maxCandidates` are NOT provider catalog limits. The existing catalog still checks 24 claims, 80 choices, 12 KiB and 2048-byte statements. A `READY` selection is not a provider-valid catalog guarantee.

`SUPPLEMENTAL_EVIDENCE_TRUNCATED` is **intentionally replaced** by `SelectionResult.omissions` and associated selector diagnostics. The graph still emits compatible codes for missing canonical source (where canonical is not task-required), ownership exclusions, conflicting duplicates, unresolved assessment links, selected-period occurrence mismatch, unresolved canonical rules and rule evidence not retained. Adapter-only period-reference distinctions remain in `adapterDiagnostics`; the legacy graph schema does not enumerate their expanded diagnostic codes.

**Known parity limitations requiring review:** a selector omission is not an `ExplanationEvidenceExclusionReason`, so `RULE_EVIDENCE_NOT_SELECTED.exclusionReasons` lists only producer exclusion reasons and cannot encode selector capacity omissions. This is intentional to avoid falsifying the legacy exclusion taxonomy. A rule with evidence omitted by selection may therefore have empty `exclusionReasons` while the corresponding `SelectionResult.omissions` provides the exact cause. Unselected assessment candidates can also generate `ASSESSMENT_LINK_UNRESOLVED` for selected evidence, which is a selection-aware diagnostic rather than identical legacy behavior.

## Test matrix and verification status

**Not verified.** The assessment projection has focused synthetic tests, but the complete C2-01–C2-24 suite, graph parity across eight tasks, production provider/governance call-count tests and full test suite have not been executed. The branch must remain unmerged until those gates pass. No CI or `git diff --check` result is claimed.

## Review follow-up: producer vs selection omissions

- `ASSESSMENT_LINK_UNRESOLVED` now refers only to missing, ambiguous or unavailable **producer** assessment targets. `SELECTION_ENDPOINT_OMITTED` distinguishes a known producer target excluded by the selector.
- `SELECTION_RULE_OMITTED` distinguishes an existing producer rule candidate excluded by the selector. The selector's typed omissions remain authoritative for the reason.
- Rule candidate IDs encode ruleId and owner components independently; public `ExplanationRule.ruleId` retains the original producer string.
- Relationship dependency targets must be exactly the two distinct producer endpoint IDs.
- Product results expose `selectionObservability` with outcome and diagnostic/omission codes only; no evidence statements or producer DTOs.
- The execution policy module holds version options only; it is not a graph-building call site. The compatibility façade is for legacy/inspection consumers; production dispatch paths use the result union.
- **Remaining:** server-wide observability for adapter diagnostics, exhaustive graph parity and instrumented governance/provider regression coverage are not verified. This branch is not merge-ready.
