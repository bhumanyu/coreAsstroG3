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

## C2 follow-up — call-site audit and server telemetry

The production call sites in `src/ai/product/aiExplanationService.ts` and `server/src/ai/realExplanationService.ts` use `buildSelectedExplanationContext()` and explicitly branch on `READY` / `INSUFFICIENT`; neither invokes the throwing façade. `src/ai/policy/aiAssistantTaskPolicy.ts` only references the builder options type and does **not** call the builder. The compatibility façade remains exported for explicit throw-oriented legacy callers and tests; callers requiring inspection must use the typed orchestration result instead. The server's older tests spying on `buildExplanationContext()` require migration to the orchestration boundary; spying on the façade no longer intercepts server execution.

The server writes an allowlisted JSON-lines event `explanation_selection_completed` to **stdout**, for both OpenAI and Ollama, immediately after selection and before either the catalog or provider. Its fields are requestId, outcome, unique selector diagnostic codes, unique adapter diagnostic codes and a per-reason omission count. No diagnostic details, candidate IDs, evidence statements, producer records or chart/birth data are logged. This follows the existing `logOllamaDiagnostic` JSON-lines stdout transport but is intentionally provider-neutral and does not require changing the logger's Ollama-specific event schema.

Producer RULE groups are derived from accepted evidence references (the adapter's actual RULE-candidate source) for every task; canonical aggregate rule IDs add a separate diagnostic source. Missing selected RULE candidates are `SELECTION_RULE_OMITTED`, distinct from producer absence and partial rule-evidence retention. The DES-02C1 simulation suite is explicitly labeled a scaffold and now includes direct C2 materializer/catalog integration tests.

**Verification:** changes are committed remotely, but no local test runner, type check, or `git diff --check` was executed in this session. Test pass status is unknown. In particular, existing façade-mocking server tests may need migration before the full suite passes.

## Six-finding follow-up

- Rule omission diagnostics enumerate **all adapter-produced RULE candidates** grouped by their original `provenance.ruleId`, unioned with C11/CW-05 canonical aggregate rule IDs. `SELECTION_RULE_OMITTED` identifies entirely omitted producer rule groups on any task; `RULE_EVIDENCE_NOT_SELECTED` identifies partially selected groups or canonical aggregate evidence missing from the graph.
- Provider-neutral stdout JSON-lines telemetry `explanation_selection_completed` is emitted immediately after selection for **both OpenAI and Ollama**, including `outcome`, `selectionDiagnosticCodes`, `adapterDiagnosticCodes`, and `omissionReasons` as a code-to-count object. It deliberately excludes producer data, birth data, evidence statements, IDs and raw diagnostic details. It is not restricted to the development logger.
- `explanationSelectionProductionIntegration.test.ts` exercises the actual adapter → selector → materializer → claim catalog chain. `explanationSelectionIntegration.test.ts` retains its explicitly labeled selector-only simulation scaffold.
- The server governance test injects a synthetic producer context without the required canonical conclusion, exercises the actual `INSUFFICIENT` branch, and asserts no provider/catalog calls and exactly one `REJECTED` settlement. Older catalog regression tests now spy on the orchestration boundary rather than the throwing compatibility façade.
- Encoded rule ID tests cover colon, percent, whitespace and owner-suffix collisions across both CAREER and WEALTH owners. The public graph `ruleId` is unchanged.
- `legacyExplanationContextReference.ts` is a **test-only frozen copy** of the uncapped legacy builder at base `936cf73`, never imported by production. `explanationSelectionGraphParity.test.ts` compares canonical, assessment, evidence, relationship, rule, selected-period reference and diagnostic identity across all eight tasks. Diagnostic `detail` wording is deliberately excluded because selection-era diagnostic text differs from legacy wording; typed code, evidence ID, rule ID, related IDs and exclusion reasons are compared.

**Execution status:** Tests and type checking have not been run in this connector-only session. The above describes committed test intent, not verified pass results. The branch must not be merged without successful CI.

## Relationship candidate identity hardening

The shared `relationshipCandidateId(evidenceId, targetId)` builder encodes **each tuple component separately** as `relationship:${encodeURIComponent(evidenceId)}:${encodeURIComponent(targetId)}`. The adapter uses it when minting RELATIONSHIP candidates; the materializer uses the same function to reject inconsistent candidate identities. The public `ExplanationRelationship` graph shape and evidence/assessment endpoint IDs do not change. Regression coverage includes ambiguous colon partitions, percent-encoded lookalikes, whitespace, empty components, and rejection of legacy unencoded identities.

The parity suite additionally exercises >60 supplemental occurrences, conflicting duplicate fingerprints, absent/unavailable/ambiguous assessment targets, overlapping LIFE_THEME prefixes, identity-key-only period references, cross-owner rules and deterministic `maxSelected`/`maxCandidates` boundaries. **Uncapped legacy graph parity** and **capacity-boundary divergence** are distinct assertions: the selector's bounded omissions are not expected to equal the legacy fixed 60-supplemental truncation. These tests require CI execution before merging.

## Review follow-up: adversarial parity matrix and verification

| Scenario | Legacy reference | Selected path expectation |
| --- | --- | --- |
| More than 60 supplemental occurrences | Fixed 60-supplemental cap (also compare uncapped at 1000) | Capacity-controlled retention; no `SUPPLEMENTAL_EVIDENCE_TRUNCATED` |
| Conflicting duplicate occurrence fingerprints | Exclude conflict, typed diagnostic | Same excluded occurrence and conflict diagnostic |
| Missing / unavailable / ambiguous assessment | No unsupported relationship | No invented relationship; producer-unresolved distinguished from omitted endpoint |
| Overlapping LIFE_THEME prefixes | No ambiguous assessment edge | No ambiguous edge |
| Duplicate identity keys and mismatched period occurrence IDs | No identity-only bridge | No bridge; typed adapter diagnostics |
| Shared rule across CAREER and WEALTH | Public rule groups evidence by original ruleId | Per-owner RULE candidates, public ruleId unchanged |
| Tight maxSelected / maxCandidates | Legacy cap not a selector budget | Deterministic READY/PARTIAL or INSUFFICIENT; no graph on INSUFFICIENT |
| Relationship tuple ambiguity | No selector candidate identity | Encoded independent components, strict materializer validation |

The relationship-ID rejection regression first materializes a valid producer graph with identical endpoints and dependencies, then changes only the candidate ID. Tests must verify the *real* materializer rather than an invented edge graph.

**Verification status:** GitHub connector commits do not execute local tests. A container checkout attempt failed because the environment cannot resolve `github.com`; no complete Vitest, lint, typecheck, or `git diff --check` result has been obtained. Do not interpret absent/cancelled CI runs as success.
