# DES-02C3 — Claim catalog capacity and completeness

## Baseline and scope

- Repository: `bhumanyu/coreAsstroG3`
- Base branch: `main`; verified identical to commit `e33ce6e894555112b22a3f435ce85af39b3b2c1a` before creating `feat/des-02c3-claim-catalog-completeness`.
- DES-02C1 / DES-02C2 integration files were present on that base; no astrology, calculation, or interpretation modules changed.
- Files: `server/src/ai/claimCatalog.ts`, `claimCatalogTypes.ts`, `realExplanationService.ts`, focused tests, and this document.

## Three distinct capacity dimensions

| Dimension | Contract | Enforcement |
| --- | --- | --- |
| Deterministic selection | `SelectionCapacity.maxSelected`, `maxCandidates`, byte budget | Selector, before materialization |
| Catalog admission | `ClaimCatalogCapacity.maxBytes = 12288`, `maxChoices = 80`, `maxStatementBytes = 2048` | Each projected catalog choice; exact `Buffer.byteLength(JSON.stringify({task,choices}), 'utf8')` |
| Provider claim submission | `ClaimCatalogCapacity.maxSelectedClaims = 24` | `translate()`, after provider response and before AI-02 mapping |

The two claim/selection numbers of 24 are not interchangeable. Catalog `maxSelectedClaims` does **not** cap catalog choice count. AI-02's independent 256 protocol claims limit remains unchanged.

## Typed omission taxonomy

Each rejected candidate contributes one `ClaimCatalogOmission` with `kind`, authoritative `sourceId`, and a single `reason`: `EMPTY_STATEMENT`, `STATEMENT_BYTE_LIMIT`, `CATALOG_CHOICE_LIMIT`, `CATALOG_BYTE_LIMIT`, `AI02_VALIDATION_FAILED`, `DEPENDENCY_NOT_ADMITTED`, `DUPLICATE_TARGET`, or `CANONICAL_UNAVAILABLE_FOR_TASK`. Missing relationship SOURCE/TARGET and missing rule ASSOCIATED_FINDING are distinguished by `endpoint`. The compatibility `omitted` count is always `omissions.length`.

No raw omissions or source IDs are logged by the production service. The established typed byte-budget reason is `CATALOG_BYTE_LIMIT` (the DES-02C3 equivalent of the requested `CAPACITY_BYTES` label); the shared `ClaimCatalogOmissionReason` type is outside this follow-up's permitted file scope, so its established name is preserved.

## Completeness and canonical authority

- **COMPLETE:** no catalog omissions.
- **PARTIAL:** only optional projection failures (for example, an unavailable finding or bounded optional choice); no canonical or required graph dependency lost.
- **INSUFFICIENT:** task-required canonical unavailable or omitted, any supplied canonical omitted, or a relationship/rule with required finding dependency absent from the admitted catalog.

Canonical is required by the existing AI-02 task mapping for `CAREER_ANALYSIS`, `WEALTH_ANALYSIS`, `CHART_SYNTHESIS`, and `LIFE_ANALYSIS_EXPLANATION`. Other tasks do not acquire a new canonical authority. A supplied canonical is never silently dropped. `canonicalOmitted` remains the compatibility flag for a supplied but unrepresentable canonical, and `translate()` retains the `Missing canonical conclusion` rejection.

Canonical omission can be distinguished as empty, statement-byte, catalog-byte, AI-02 validation, or unavailable for the task.

## Deterministic reject-and-continue byte admission

`add()` uses **reject-and-continue**: if an individual candidate would exceed the remaining serialized byte budget, that candidate receives exactly one `CATALOG_BYTE_LIMIT` omission; later smaller candidates may still be admitted. Admission uses a fixed order — canonical → assessments → evidence → relationships → rules, with stable IDs within each group. The budget uses `Buffer.byteLength` on the exact serialized catalog, not string length or estimates. There is no ranking, scoring or capacity-driven reordering. The regression fixture proves a large earlier candidate is rejected and a later smaller candidate is admitted within the configured budget (which is no greater than 12 KiB).

## Graph identity and dependencies

Catalog relationships use the existing injective `relationshipTargetId()` without modification. Source and target finding aliases are looked up **independently**, and no relationship is projected unless both exist. Rule `ruleId` remains the producer ID, and all explicitly associated finding aliases must exist. Neither relationship nor rule aliases are fabricated from identity keys or partial dependencies.

Admission and provider submission are **different closure checks**. For provider submission, the catalog projects the adapter's explicitly REQUIRED `RELATIONSHIP_ENDPOINT` and `RULE_ASSOCIATED_FINDING` edges into direct submission dependencies. It also supports caller-supplied `CatalogSubmissionDependency` records with the existing DES-02B `SelectionDependencyCategory` values. REQUIRED dependencies block when their target is absent; CONDITIONAL blocks only when the supplied condition is active; OPTIONAL never blocks; UNKNOWN rejects rather than silently satisfying. Only **direct**, caller-declared dependencies are checked: no inferred universal finding requirements and no transitive closure.

**P1 decision — explicit deferral (acceptable alternative):** `ExplanationContext` does not retain arbitrary selector dependency category/condition metadata, and the current `SelectedExplanationContextResult` does not expose a fully mapped catalog target-identity dependency contract. Rather than inventing condition tokens or deriving category from unrelated graph semantics, the server leaves `submissionDependencies` absent. The default `missingMetadataPolicy: 'DISABLE_ADDITIONAL_CHECKS'` disables **only additional category-aware metadata checks**; the two adapter-defined REQUIRED kinds, `RELATIONSHIP_ENDPOINT` and `RULE_ASSOCIATED_FINDING`, remain enforced in all modes. Callers can instead use `missingMetadataPolicy: 'REJECT'` to reject translation when metadata is absent. No REQUIRED edge is silently downgraded to OPTIONAL. Full end-to-end parity for future conditional dependencies requires a trusted projection from selected candidates; this is explicitly deferred.

## Production behavior

The server branches on `catalog.completeness === 'INSUFFICIENT' || catalog.size === 0 || catalog.canonicalOmitted` before provider dispatch. It sets `REJECTED` and uses the pre-existing single `governance.finish()` settlement path. PARTIAL proceeds only through the unchanged AI-03 parsing and AI-02 validation path; successful responses receive `status: PARTIAL` and existing warning text. COMPLETE preserves the existing success path.

No authorization, consent, provider routing, snapshots, governance reservation/settlement, AI-02 validator, or AI-03 parser was modified.

## Test matrix and actual results

| Test area | Test source | Actual execution |
| --- | --- | --- |
| Four node kinds, admission omissions, canonical reasons | `server/tests/claimCatalog.test.ts` | Not executed |
| Exact 12287/12288/12289-byte and 80/81-choice boundaries, UTF-8, 1/24/25-claim submission | `server/tests/claimCatalog.test.ts` | Not executed |
| Missing relationship endpoints, rule dependencies, shared findings | `server/tests/claimCatalog.test.ts` | Not executed |
| REQUIRED/OPTIONAL/CONDITIONAL/UNKNOWN, absent metadata default, byte reject-and-continue, duplicate aliases, deterministic ordering | `server/tests/claimCatalog.test.ts` | Not executed |
| Catalog INSUFFICIENT settlement and PARTIAL path | `server/tests/realExplanation.test.ts` | Not executed |
| Real selector → materializer → catalog | `src/ai/selection/__tests__/explanationSelectionProductionIntegration.test.ts` | Not executed |
| Full server and root checks | TypeScript, lint, build, diff | Not executed |

### Verification commands

Run against a local checkout of this branch:

```bash
npx vitest run server/tests/claimCatalog.test.ts
npx vitest run server/tests/realExplanation.test.ts
npx vitest run src/ai/selection/__tests__/explanationSelectionProductionIntegration.test.ts src/ai/selection/__tests__/explanationSelectionMaterializer.test.ts
npx vitest run src/ai/selection
npx tsc --noEmit -p server/tsconfig.json
npm run lint
npm run build
git diff --check e33ce6e894555112b22a3f435ce85af39b3b2c1a...HEAD
```

**Verification limitation:** The connector can commit files but cannot run repository commands; container access to `github.com` failed DNS resolution. No test, typecheck, lint, build, diff-check or CI success is claimed.
