# CAREER-FIX-01 — Source audit, baseline and contract reconciliation

Status: proposed for owner verification; no new astrological rules certified.
Audited main: `7802f79df4b309d3d918737642c32dee0821c6aa` (merge PR #188).

## Problem and boundaries

The three Career views can show different kinds of availability and counts. Candidate discovery, qualification, Dasha hierarchy, evidence quality and ranking are not interchangeable. Before repairing these layers we need a reproducible observation of the real production path and an inventory of the approved/deferred rules and downstream contracts.

Sources: owner-provided Career recovery master plan and three 28 December Career report captures (private, not committed); current main source and tests. The captures predate the audited HEAD and are observational evidence, not expected fixtures. The attached [source audit](../docs/career/audit/CAREER-FIX-01-SOURCE-AUDIT.md) records CF-01–CF-16 and separates verified causes, approved behavior, missing methodology and runtime reproduction blockers.

## Implementation

- No changes to production code, canonical fields/identities, scores, UI behavior, dependencies, AI, LA, storage, or export formats.
- Add `src/product/analysis/__tests__/careerFix01Baseline.test.ts`: real asynchronous `ProductAnalysisService.analyzeRun` (no mocks/reimplemented engine) with fixed as-of and existing repository fixture inputs. Capture canonical C11, C8/C9/C10 internals, the B-series and the exact Career product/report selectors. Assert invariants, not predicted outcomes; distinguish diagnostic counts from policy gates.
- Run the same existing fixtures twice; compare canonical C11 and evidence identity/provenance-bearing records plus stable Career projection fields. Additional existing charts exercise the same authority boundary, including the C8/B04 candidate path (Vaishali; `CANONICAL_BIRTH_DETAILS` produces identical Career output). No new real birth inputs or generated snapshots in Git.
- Add a synthetic Dasha combination regression for the documented current unresolved policy; update it only with approval of a new hierarchy rule. This is a software contract, not validation of astrology.
- Opt-in reference capture uses a validated chart export from a local file, imports only birth inputs, uses explicit UTC as-of, disables AI execution and writes a JSON report to a newly created directory under the operating-system temporary directory. No private JSON is checked in. It is skipped unless explicitly requested via environment. Existing producer debug logs may contain private evidence; keep all capture output local.
- Count diagnostics reflect actual emitted rows: canonical occurrences, identity keys, product rows, technical stage buckets, C9 aggregate/level/link references, B04 retained and qualified statuses. Never fill missing evidence or assert legacy misleading count labels as future correctness criteria. The local report is not an interchange format, trusted snapshot, export or migration.

## Acceptance and execution

See the source audit for exact PowerShell commands, private capture procedure and finding-by-finding comparison checklist. Owner runs lint, focused Vitest, full standard test, build and UI verification. No local application/test/lint/build execution was performed by the implementer. No expected output was regenerated. Merge only after actual owner validation; if an assumption fails, diagnose rather than updating snapshots wholesale.

No astrological methodology approval is implied by this PR. All disputed mappings, weights, qualification rules and new event families remain gated until their designated PR and approval.
