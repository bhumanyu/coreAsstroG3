# CW-01B — Frozen Hierarchy Matrix Validation Report

**Current document-set / matrix version:** CW-01 v0.2.0 (unchanged)
**Status:** Documentation and deterministic test alignment; production unchanged
**Approval state:** CW01-DR-08 APPROVED as previously recorded; DR-01–DR-07 PROPOSED/pending; no new approval asserted
**Exact base SHA:** `38fa4c675c550bd5a72f0fc0999a37163a067c09` (verified latest main, merge PR #217)
**Contract freeze commit:** `287394e0a98956493519880e481ac5b1e8bf1619`
**Tested candidate SHA (all CW-01B commands below):** `85d9094423a4ed3a0759dd45e546f02da7cb4e5f`
**Final PR #218 branch head / report-only successor SHA:** `890d3a2b9f77a6fc99cddb9f9655a910b2d6dcee` (only this validation report changed; no code/test changes)
**DR-08 historical approval base (not the CW-01B execution base):** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**Branch:** `docs/cw-01b-frozen-dasha-hierarchy-matrix`
**Validation date:** 2026-12-30

The CW-01B commands were executed against the source/test contents of the tested candidate above, using the verified local mirror. The separately identified contract-freeze commit precedes testing, and the report-only successor contains no code/test changes. PR #218 merged at `69fad4f22297841940d9192eb9df13582f2dcbaa`; this metadata follow-up does not change the tested candidate or historical approval. Execution used the local mirror advanced from the verified audited 58436fad source: compare to 38fa4c67 showed only the two merged CW-01A documents; all three edited base documents, both A documents, resolver, test, integration, activation, interpreter and reasoning call sites were checked against exact-main blob SHAs. Candidate blobs were hash-verified against GitHub and candidate compare confirmed only the two contract documents and hierarchy test changed prior to this report. Local mirror object IDs differ from GitHub commit IDs.

## Current freeze scope and dispositions

| DR-08 row group | Required result | Dominance / subordinate evidence |
|---|---|---|
| DOES_NOT_ACTIVATE MD + SUPPORTS AD | PARTIALLY_ACTIVATES / RESOLVED | MD governs, AD dominant; AD bounded, PD retained within envelope |
| CHALLENGES or CONTRADICTS MD + supportive AD + COMPLETE FAVOURABLE | PARTIALLY_ACTIVATES / RESOLVED | AD dominant; original MD concurrentChallenge, AD bounded |
| Same challenging MD/supportive AD + COMPLETE NEUTRAL | PARTIALLY_ACTIVATES / RESOLVED | AD dominant; original MD concurrentChallenge, AD bounded |
| Same challenging MD/supportive AD + COMPLETE ADVERSE | CHALLENGES / RESOLVED | MD dominant; AD suppressed, PD preserved |

Supportive AD means ACTIVATES, STRONGLY_SUPPORTS or SUPPORTS for the challenging-MD groups only. Every supplied relationship must match the active MD and AD identities; otherwise null/INSUFFICIENT_DATA even outside the relationship-required rows. Unapproved combinations remain null with status-specific UNKNOWN, INSUFFICIENT_DATA, UNAVAILABLE or NOT_ASSESSED and dominant NONE. MD always governs, PD cannot create or upgrade a result, and all original IDs and evidence remain unchanged. See [complete 9×9×9×9 contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md#8-complete-canonical-state-matrix-normative-expansion-of-2123).

**Defect classification:** The earlier P1 contradiction was historical/documentation ambiguity, not a current approved-row production defect. The existing test oracle followed the production branch structure; this is a test-design deficiency, corrected by independent declarative MD/AD, relationship, outcome, diagnostics and PD disposition tables. No approved DR-08 row failed the new oracle. No production resolver fix is necessary or authorized.

## Compatibility and evidence guards

- Canonical `resolveDashaHierarchy` default: DNA/DNA/ACTIVATES → NOT_ASSESSED/null/NONE; explicit shared compatibility `resolveCompatibilityBaseline` → DOES_NOT_ACTIVATE/MD with DASHA_HIERARCHY_COMPATIBILITY_BASELINE. Replicated in the candidate test. Historical ACTIVATES/PD result belongs to 13724d66, not current main. The CW-09 weighted vocabulary is distinct.
- TypeScript AST source inspection test scans current Career production direct calls: both current and selected `buildCareerDashaAnalysis` / selected integration invoke `resolveCareerDashaActivation(context)`; activation invokes `resolveDashaHierarchy` with only MD, AD, PD and relationship. The only explicit Career compatibility resolver call is guarded in `evaluateCareerReasoningHierarchy`; its sole production interpreter caller passes false. The guard exercises the actual current source call sites, not a proof of every hypothetical future dynamic or aliased call.
- Approved rows work without compatibility, and a coincidentally equal legacy final effect does not imply equal dominance or approval. Existing compatibility branch and Wealth methodology are preserved.
- CW-01E still owns migration of all consumers and the intervention test proving CW-09 cannot influence any C11 timing/transit input; no consumer migration or full C11 timing/transit isolation is claimed here.

## CW-01B-only executed verification (tested candidate 85d90944)

Toolchain: Node v24.24.0, npm 11.21.3, Vitest 4.1.11. Used locally installed executables via npx --no-install (no dependency changes or network installation); npm emitted a proxy configuration warning.

| Executed command | Observed result |
|---|---|
| `npx --no-install vitest run src/domain/reasoning/dashaHierarchy.test.ts` | PASS, 1 file / 67 tests, exit 0. Includes 6,561 distinct matrix cells inside one exhaustive test, all approved group PD invariance, relationship states, evidence, compatibility and actual Career source guards. |
| `npx --no-install vitest run src/domain/reasoning` | PASS, 8 files / 322 tests, exit 0 (includes focused suite). |
| `npx --no-install vitest run src/domain/career` | PASS, 148 files / 4,092 tests, exit 0. |
| `npx --no-install vitest run src/domain/wealth` | PASS, 10 files / 303 tests, exit 0. |
| `npx --no-install tsc --noEmit` | PASS, exit 0. |
| `npm run lint` | PASS, exit 0 (tsc --noEmit). |
| `git diff e540646 --check` (local verified-base mirror) and `git diff --check` | PASS, exit 0; no production files changed. |

The unique test total across reasoning, Career and Wealth is 4,717 tests; the 67 focused tests overlap the reasoning suite. All 6,561 matrix cells are checked, not 6,561 separately registered Vitest tests. No full root npm test, build, browser, server verification or Gate-0 rerun was executed locally for this scoped PR.

## Release-gate and owner limitations

At base main 38fa4c67, [CI run 52689489015](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52689489015) completed **failure**: root lint/standard tests, Gate-0 tests and import-boundary passed; Gate-0 parity/certification failed, browser bundle build/scan skipped; server verify failed and container/runtime certification steps skipped. [Browser Acceptance run 52689488890](https://github.com/bhumanyu/coreAsstroG3/actions/runs/52689488890) was in progress at observation. No causal attribution to this PR or FIX-11 is made. Exact-candidate CI/release certification remains pending. FIX-11 owner-targeted verification and disposition of these gates remain prerequisites for production work as recorded by CW-01A.

Contract consistency (documented table alignment), scoped engineering test evidence, full engineering/release verification and owner approval are distinct. Passing these tests is not proof of complete engineering certification, owner approval, predictive validity or readiness for production. DR-01–DR-07 remain pending; no new role, effect, linkage, evidence identity, completeness or confidence policy approved by this implementation record. Preserve DR-08 receipt exactly; do not invent a role or receipt. Unapproved rows remain unresolved. CW-01C onward remains gated by recorded owner decisions or explicit fail-closed deferrals and FIX-11/release prerequisites. No Vimshottari, C4–C11 production, Wealth methodology, AI, or consumer changes.

---

## Historical validation archive — superseded observations, not current status

**END OF CURRENT CW-01B VALIDATION BLOCK.** Everything below is historical archive only, including CW-01D and other implementation/review follow-ups. No archived command, test count, result, SHA, or implementation status forms part of current CW-01B verification. The original report and later historical sections are retained verbatim for audit lineage; their SHAs and statuses apply only to their own revisions/dates.


# CW-01B — Contract Validation Report

**Document-set version:** CW-01 v0.1.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Contract approval:** BLOCKED — required owner receipts absent
**Validation date:** 2026-12-05
**Exact base SHA:** `d5001562890d32d3b5bd32253f954aeb62de2cb6`
**Candidate SHA:** PENDING — this document set is uncommitted
**Branch at inspection:** `main`

This report verifies document consistency and records source-backed test evidence. It does not approve the proposed rules, authorize production behavior changes, establish predictive validity, or certify release readiness.

## 1. Scope and exclusions

Created the six CW-01 documents:

1. [Per-Planet Dasha Contract](CW-01-PER-PLANET-DASHA-CONTRACT.md)
2. [Domain Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md)
3. [MD/AD/PD Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md)
4. [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md)
5. [Decision Record](CW-01-DECISION-RECORD.md)
6. [This validation report](CW-01B-VALIDATION-REPORT.md)

No production code, source types, Dasha calculations, C9/Wealth/C11/CW-05 behavior, D2 capability, transit logic, AI conclusions, or selected-period guardrails were changed.

## 2. Contract consistency checks

| Check | Result | Evidence |
|---|---|---|
| Common version, status and base SHA across six documents | PASS | Each document declares `CW-01 v0.1.0`, `IMPLEMENTED — APPROVAL PENDING`, and base `d5001562890d32d3b5bd32253f954aeb62de2cb6`. |
| Career and Wealth separation; C11/CW-05 sole final authorities | PASS as documented proposal | Contract and role matrix preserve domain-owned catalogues and final authorities; no source behavior changed. |
| Wealth evaluator bounded through existing adapter | PASS as documented proposal | Linkage matrix describes current timing/linkage role and rejects treating it as a complete activation model. |
| C5/C6 evidence-ID gap explicitly retained | PASS | Contract, matrix, identity contract, and decision record name the limitation; no IDs are invented. |
| Role catalogue requirements | PASS as documented proposal | Each approved role requires non-empty actual `ruleIds`, required/supporting families, approval reference, and version. No role is currently approved; unresolved roles remain `NOT_ASSESSED`. |
| Six assessment concepts separated | PASS | Linkage, role, condition, direction, activation effect, and completeness are separately defined. |
| Hierarchy invariants and two P1 cases | PASS as documented | Both exact current outputs and non-activation constraints are present; replacement effects remain pending. |
| Four identity classes and optional period IDs | PASS | Period, semantic, occurrence, and rule identities are separated; optional source/parent IDs are pass-through only. |
| Missing/conflict/confidence semantics | PASS as documented proposal | CW-00 states are retained; no numeric confidence; `ConfidenceAssessmentState` is `NOT_ASSESSED | BLOCKED`. |
| Approval honesty | PASS | All seven decisions are PROPOSED; owner identities, receipts, approval dates, and candidate SHA remain explicitly pending. |
| Cross-document relative links | PASS | All links checked after document creation; see final verification below. |

## 3. P1 hierarchy reproduction and test evidence

The exact cases and expected invariant are recorded in [Hierarchy Contract §4](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md). Current implementation returns `ACTIVATES`/PD dominant in both cases:

1. `DOES_NOT_ACTIVATE MD + DOES_NOT_ACTIVATE AD + ACTIVATES PD`.
2. `DOES_NOT_ACTIVATE MD + INSUFFICIENT_DATA AD + ACTIVATES PD`.

The existing regression test expects these current results. Its pass is evidence of current behavior, **not** evidence that the CW-00 invariant passes. The exact replacement effects remain pending; `PARTIALLY_ACTIVATES` has not been approved.

| Command | Result |
|---|---|
| `.\node_modules\.bin\vitest.cmd run src\domain\reasoning\dashaHierarchy.test.ts` | PASS at base SHA `d5001562890d32d3b5bd32253f954aeb62de2cb6`; 1 test file, 10 tests passed. Includes both P1 mismatch cases. |
| `npx tsc --noEmit` | PASS; exit code 0, no diagnostics. |
| Full tests, CI, browser acceptance | NOT_RUN; documentation-only scope. |

## 4. Owner approval state and unresolved decisions

All seven decisions in [CW-01 Decision Record](CW-01-DECISION-RECORD.md) are `PROPOSED`; none is `APPROVED`, `REJECTED`, or `DEFERRED` by an authorized owner. Required individual owner names, approval dates, durable references, and candidate SHA are not recorded.

Pending decisions:

- Career linkage and treatment of C5/C6 source-ID gaps.
- Wealth linkage scope and approval of bounded-adapter use.
- Career and Wealth role catalogue entries, exact rule IDs, required/supporting evidence families, and approval references.
- Exact hierarchy behavior and replacement effect for both P1 reproductions.
- Canonical period/source/parent ID policy and evidence identity handling.
- Completeness, missing, unavailable, blocked, not-assessed, and conflict mapping.
- Confidence disposition and any future Phase-4 confidence work.

Until required domain, architecture, and validation owners sign durable receipts for the exact contract version and candidate SHA, status remains **IMPLEMENTED — APPROVAL PENDING**. Production implementation is not authorized by this report.

## 5. Deferred engineering test plan

These are required for later implementation validation; they are not run or passed by this contract PR:

- MD/AD/PD decision matrix covering all-supportive, MD challenge, AD challenge with supportive PD, PD challenge under supportive MD+AD, non-activating MD with supportive PD, missing each level, all-unavailable, partial evidence, and conflict.
- Both exact P1 reproductions must fail the current `ACTIVATES` result once the owner-approved replacement effect is implemented.
- All nine Grahas in both domains, only where approved fixtures and role rules exist; positive, negative, not-linked-after-assessment, partial, unavailable, missing-condition, and contradictory cases.
- Evidence identity, occurrence preservation, source/rule provenance, period and parent relation, determinism, ordering, immutability, and Career/Wealth isolation.
- Existing C9, Career/Wealth hierarchy, Wealth producer, selected-period, temporal-state, canonical product projection, and final-authority regression suites.
- Type-check and exact-candidate CI/build evidence. Predictive validation remains a separate gate.

## 6. Final verification

- Exact repository base inspected: `d5001562890d32d3b5bd32253f954aeb62de2cb6` (`main`).
- Candidate SHA: **PENDING**; no commit containing the six documents exists at report preparation.
- `npx tsc --noEmit`: **PASS**, exit code 0, no diagnostics; no source files were changed.
- `git diff --check`: **PASS**, exit code 0.
- New-document whitespace check: **PASS**, all six documents checked; no trailing whitespace or tabs.
- Relative-link check: **PASS**, all local relative links in all six documents resolve.
- Browser/CI/full test suites: **NOT_RUN**.
- Owner receipts and predictive validation: **NOT_RUN / PENDING**, not PASS.

An exact candidate attestation must be added after the documents are committed and must distinguish test results from owner approval and predictive validation.

## 7. Engineering follow-up — Career relationship source-ID gap

The current `PlanetFact` contract exposes resolved position/house data but no source occurrence-ID field. Career relationship assessment therefore passes an empty `sourceEvidenceIds` collection and retains the explicit `DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE` diagnostic; it does not derive IDs from planet names, house numbers, or generated C9 keys. This is an upstream provenance limitation, not evidence that relationship positions are unavailable. Populate the IDs only after an upstream producer exposes actual occurrence references.

This follow-up does not change the approval state or the exact-SHA status above. The implementation and test results for subsequent code changes must be recorded against their own candidate revision; this report’s original document-only results remain scoped to the base SHA stated in §1 and §6.

## 8. Engineering follow-up — hierarchy corrections

The results in this section record the prior review iteration. The more recent corrections and validation are recorded in §9.

**Validation base HEAD:** `991ac211b154b92284b65db566362fad0c57f7ad`
**Candidate SHA:** PENDING — changes are uncommitted.

| Command | Result |
|---|---|
| `npx vitest run --config vitest.standard.config.ts src/domain/reasoning/dashaHierarchy.test.ts src/domain/reasoning/dashaRelationshipAssessment.test.ts` | PASS — 2 files, 208 tests. Includes all 144 MD/AD house pairs. |
| `npx vitest run --config vitest.standard.config.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts src/domain/career/careerDasha/careerDashaActivation.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesis.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.test.ts` | PASS — 4 files, 238 tests. |
| `npx vitest run --config vitest.standard.config.ts src/domain/wealth/selectedWealthDashaActivation.test.ts` | PASS — 1 file, 74 tests. |
| Focused Career/C11/projection tests, including `CareerDomainInterpreterV2.test.ts` | PASS — 5 files, 602 tests. Golden assertions now require unresolved status for the unapproved non-activating MD / non-supporting AD combination. |
| Resolver, relationship, Career/Wealth integration, and C11 tests | PASS — 8 files, 532 tests; 1 skipped. Includes all 144 MD/AD house pairs. |
| `npx vitest run --config vitest.standard.config.ts src/product/life-analysis/dashaHierarchyUtils.test.ts` | PASS — 1 file, 12 tests passed, 1 skipped. |
| `npx tsc --noEmit` | PASS — exit code 0. |
| `git diff --check` | PASS — exit code 0. |

These are engineering checks on the uncommitted worktree, not exact-candidate CI, owner approval, or predictive validation. Those remain pending / NOT_RUN.

## 9. Review follow-up — integrity and Wealth linkage separation

**Validation base HEAD:** `991ac211b154b92284b65db566362fad0c57f7ad`
**Candidate SHA:** PENDING — changes are uncommitted.

### Corrections and remaining limitations

| Finding | Current implementation | Validation boundary |
|---|---|---|
| Relationship MD/AD identity mismatch | Resolves as `INSUFFICIENT_DATA`, includes `DASHA_RELATIONSHIP_IDENTITY_MISMATCH`, and preserves the supplied relationship record. | Resolver unit regression covers mismatches before each sampled hierarchy branch. |
| Wealth linkage confused with hierarchy resolution | Adds `linkageStatus` (`NOT_ASSESSED`, `NOT_LINKED`, `LINKED`) separately from optional hierarchy `resolutionStatus`. The canonical resolver runs only after both MD and AD have linked level assessments; no-link and one-level-only results do not imitate a hierarchy result. Product and AI projections retain linkage status and omit absent hierarchy fields. | Selected-period evaluator, synthesis, product-mapper, and AI projection tests pass; no browser/UI workflow was run. |
| C11 unresolved-state fallback | For each of `NOT_ASSESSED`, `UNKNOWN`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, and `BLOCKED`, null hierarchy effect overrides deliberately conflicting `DOES_NOT_ACTIVATE`/`NEUTRAL` fallback inputs. C11 reports unavailable direction, insufficient-data effect projection, and unknown timing rather than a negative conclusion. | Parameterized C11 unit tests pass; canonical Career path is included in the focused interpreter test run below. |
| Positional assessment chart identity | `Horoscope` has no canonical chart identifier, and the relationship assessment input receives resolved house positions and source evidence IDs only. No chart identity is fabricated; chart-to-position identity cannot be independently validated at this boundary. | Limitation retained and documented; an upstream canonical chart identity contract is required before this can be strengthened. |
| Positional classification matrix | The full 12×12 MD/AD house matrix is tested, with explicit assertions for both 2/12 and 12/2 directional cases. | All 144 pairs and both explicit regressions pass in the focused reasoning suite. |

### Validation results

| Validation category | Result |
|---|---|
| Executed and passed | Focused 12-file run: 852 tests passed, including resolver/relationship, Wealth, C9/C11, PBA-06 synthesis, product mapping, and AI selected-period projection. |
| Executed and skipped | None in the 12-file run. The separate prior `dashaHierarchyUtils` run recorded in §8 had 12 passed and 1 skipped. |
| Type-check and diff hygiene | `npx tsc --noEmit` passed; `git diff --check` passed. |
| Not executed | Full test suite, production build, browser/UI acceptance, predictive validation, and owner approval. |
| GitHub workflows | No candidate commit or PR exists, so no workflow was started for this worktree; remote workflows were not queried. |

These are focused engineering results only. They do not validate chart identity, establish contract approval, or establish predictive validity.

## 10. Career linkage implementation follow-up

**Validation base HEAD:** `d1b442f14ae47427008874b5c22d0954f8cf0951`
**Candidate SHA:** PENDING — implementation is uncommitted.

This follow-up adds the Career-only per-period linkage assessment adapter and rule catalogue. It does not grant owner approval or change the current C9 activation effects.

### Implementation boundary and known limitations

- MD, AD, and PD are assessed independently from their supplied period planets; no period or chart calculation is introduced.
- The catalogue reuses existing identifiers found in the legacy Career Dasha rules for 10th-house lordship/occupancy/aspect and 2nd/6th/11th lordship/occupancy. It leaves 8th/12th lordship and occupancy `ruleIds` empty because no matching identifiers were found; those remain proposed candidates.
- The approval registry is empty. All catalogue entries remain `PROPOSED`; no evidence-level flag or test fixture can grant production approval. Registry validation requires a matching approved entry, reference, owner, version, scope, and rule IDs.
- The existing C5 context builder exposes source facts but not general lordship/occupancy completeness or source occurrence IDs. The adapter reports that source as `PARTIAL`; it cannot emit `NOT_LINKED` from that incomplete production boundary. Missing occurrence IDs remain absent.
- C4 relationship candidates use `CareerStructuralEvidence.id` from the C4 producer as their occurrence identity. If the C4 producer is not supplied, the adapter labels `careerRelationshipPlanets` as C5-derived, emits `CAREER_LINKAGE_C4_DERIVATION_UNVERIFIED`, and does not infer a C4 identity from the field name. C7 relationship records still expose no occurrence IDs.
- C8 expression occurrence IDs are carried in `CareerLinkageEvidence.sourceOccurrenceId` as context-only evidence; C8 does not create linkage. Coverage tracks each required C5, C4, C7, and C8 family; incomplete source coverage cannot produce `LINKED` or `NOT_LINKED`.
- C9 carries the per-level assessment on its hierarchy result without changing activation effects. C11 remains the sole final Career authority.

### Validation results

| Validation category | Result |
|---|---|
| Executed and passed | `.\node_modules\.bin\vitest.cmd run --config vitest.standard.config.ts src\domain\career\careerDasha\careerDashaLinkage.test.ts src\domain\career\careerDasha\careerDashaActivation.test.ts src\domain\career\careerDasha\careerDashaIntegration.test.ts` — 3 files, 157 tests passed. Includes lordship/occupancy mappings, C7/C8 context, approval gating, provenance, completeness (including missing C5/C7 sources), level independence, and C9 pass-through. |
| Executed but skipped | None in the focused Career run. |
| Not executed | Full test suite, production build, browser/UI acceptance, and predictive validation. |
| Type-check | `npx tsc --noEmit` — PASS on the final source worktree. |
| Git hygiene | `git diff --check` — PASS on the final tracked worktree. |
| GitHub workflows | No candidate commit or PR exists, so no workflow was started or queried. |
| Owner approval | PENDING; no Career role or rule approval receipt is present in the registry. |

### Source provenance boundary

The upstream C5 context contract still has no per-fact occurrence IDs and no general completeness signal for lordship, occupancy, yoga, or natural-karaka families. Production therefore supplies `c5SourceAvailability: PARTIAL`; the linkage service must retain these family states as unavailable and must not emit a negative `NOT_LINKED` result or a positive `LINKED` result from them. Adding the missing C5 availability and occurrence references is an upstream contract item. No IDs are synthesized from planets, houses, or C5 context fields.

These are focused engineering checks only. They do not approve the proposed catalogue, validate predictions, or certify the release.

## 12. CW-01B PR-2 — period-scoped C9 canonical evidence

**Validation base HEAD:** `64ff8a8e`
**Candidate SHA:** PENDING — changes are uncommitted.

### Implemented scope

- Canonical C9 evidence identity keys include the exact validated activation `periodId`; legacy/no-ID evidence uses `PERIOD:UNSCOPED`.
- C9 evidence carries `periodIdentityScope`, `periodId`, and `parentPeriodId`. The builder validates level and the MD/AD/PD parent chain, preserves valid producer IDs verbatim, and emits `CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID` when supplied identity is rejected.
- Canonical evidence merge checks key, level, scope, period ID, parent ID, planet, and role compatibility before merging provenance projections.
- No Dasha calculation, activation/hierarchy rule, Wealth, C11, or `DomainEvidence` changes were made. No identity is reconstructed from dates or `selectedPeriodId`.
- At the time of this PR-2 follow-up, report-level `state` and `reportCompleteness` were consumed as a gate and discarded at the Career output boundary. Their subsequent propagation is recorded in §15; selected-period analysis still does not fabricate a full-report verdict.

### Validation results

| Validation category | Result |
|---|---|
| Focused integration tests | **EXECUTED — PASS:** `npx vitest run --config vitest.standard.config.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts` — 1 file, 66 tests. Includes scoped key generation, exact period/parent propagation, invalid identity diagnostics, same/different-period merge behavior, defensive merge mismatch matrix, and hierarchy-result equivalence. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Full Career Dasha test directory | **EXECUTED — PASS:** `npx vitest run --config vitest.standard.config.ts src/domain/career/careerDasha` — 8 files, 326 tests. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Full suite, build, browser acceptance, owner approval, predictive validation | **NOT_RUN / PENDING**. |

This section records engineering evidence only. Contract approval and predictive validation remain separate gates.

### Follow-up — period-identity hardening (2026-12-12)

**Validation base HEAD:** `f572208d`
**Follow-up SHA:** `1c602468`

- Added `parseDashaPeriodId` to `src/engine/dasha/dashaPeriodIdentity.ts` as the canonical parser for `DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}`; `isCanonicalDashaPeriodId` now delegates to it, and the ad-hoc ID splitting in `careerDashaIntegration.ts` was replaced by parser output.
- `resolveCareerDashaEvidencePeriodIdentity` now verifies the period ID's embedded planet segment against `activation.planet`. A branded ID naming a different planet — or any canonical ID on an activation with no resolved planet — resolves to `UNSCOPED` with `CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID`.
- `periodIdentityScope` is now required on `CareerDashaCanonicalEvidence` (previously optional "for legacy hand-built inputs"). The builder always populates it and merge already required it, so the optional field only permitted invalid objects; hand-built test fixtures were updated to declare `UNSCOPED` explicitly.
- Corrected the C9 row-identity comment: the evidence `id` is a row identity including effect, not a source occurrence ID.
- No Dasha calculation, activation/hierarchy rule, Wealth, C11, or `DomainEvidence` behavior changes.

| Validation category | Result |
|---|---|
| Focused integration tests | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerDasha` — 8 files, 332 tests (6 new cases: wrong-planet ID, missing MD/AD ancestor identity, invalid-MD chain suppression, clean no-identity UNSCOPED, partial parent-only identity). |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Fixture-touched suites | **EXECUTED — PASS with one pre-existing failure:** mapper, interpreter, event engine, timing adapter, product, and AI-context suites — 645 passed, 1 failed. The failure (`CareerDomainInterpreterV2.test.ts` golden C11 baseline expecting unscoped `CAREER_DASHA:*` keys) reproduces identically at base HEAD `f572208d` without this change; it predates this follow-up. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Full suite, build, browser acceptance, owner approval, predictive validation | **NOT_RUN / PENDING**. |

## 11. Linkage completeness and hierarchy contract reconciliation

**Validation base HEAD:** `35cb94ca2ce676e9941b87eff562990f31e419ba`
**Candidate SHA:** PENDING — changes are uncommitted.

### Contract and implementation disposition

- The three combinations formerly resolved by `eee765f` are not approved by CW01-DR-08. They now return `NOT_ASSESSED` with `finalEffect: null`, preserving MD/AD/PD evidence and a row-specific diagnostic.
- These exclusions apply to both Career and Wealth because both consume the shared resolver. No new owner decision or approval is claimed.
- Career linkage now records assessed/unavailable coverage for C5 lordship, occupancy, aspects, yoga, natural karaka, C4 relationship, C7 relationship, and C8 expression context. C5 availability is supplied per family; the integration passes actual aspect-feed availability and keeps the other four families partial until their producers expose completeness signals. `NOT_LINKED` and `LINKED` require all families assessed; catalogue misses and missing occurrence identities downgrade coverage.
- C4 source identity is passed from `CareerStructuralEvidence.id`; C8 `item.id` is included in `CareerLinkageEvidence`. C5 and C7 occurrence-ID gaps remain explicit and no IDs are generated.
- The C7 producer currently exposes relationship endpoints but no source occurrence IDs. When a C7 relationship candidate is present, `C7_LORD_RELATIONSHIP` remains `UNAVAILABLE` until the C7 source contract exposes those IDs; this is an upstream contract dependency, not a linkage-service defect. An empty, complete C7 feed can still be assessed as having no relationship candidate.
- The production linkage approval registry remains empty. Test-only approval fixtures are named `TEST_APPROVAL_REGISTRY`.

### Validation state

| Category | State and evidence |
|---|---|
| Focused linkage/hierarchy/C11/selected-period integration | **EXECUTED — PASS:** 7 files, 348 passed, 1 skipped. Included `dashaHierarchy.test.ts`, Career linkage/activation/integration, C11 golden tests, product local-rule tests, and `selectedPeriodProjection.test.ts`. |
| Selected-period regressions | **EXECUTED — PASS:** 7 files, 222 passed (`selectedPeriodProjection`, evidence helper, product/view-model, local rules, activation context, and synthesis). |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Pre-change broad baseline | **EXECUTED — 5,103 passed, 2 failed, 1 skipped across 218 files.** Both failures were in `src/ai/context/careerIntelligenceProjection.test.ts`: missing `d10DimensionCoverage` in CAR-014 and missing `strongestExpressions` at the projection boundary. The run also logged worker termination `EPERM` and an acceptance-report source-SHA mismatch during cleanup. |
| Final focused linkage/hierarchy/C11 regression | **EXECUTED — PASS:** 6 files, 267 passed, 1 skipped. Includes linkage, hierarchy, Career interpreter, canonical foundation, golden acceptance, and product local-rule tests. |
| Final full standard suite | **EXECUTED — 7,499 passed, 2 failed, 4 skipped across 394 files.** Both failures are the previously recorded `careerIntelligenceProjection.test.ts` cases: missing `d10DimensionCoverage` and missing `strongestExpressions`. No new failing tests were reported; these match the two failures in the pre-change baseline record. |
| Type-check and diff hygiene | **EXECUTED — PASS:** `npx tsc --noEmit` and `git diff --check`, exit code 0. |
| Executed but skipped | **4 tests** in the final full standard suite; **1 test** in the final focused regression run. |
| Not executed | Production build, browser/UI acceptance, and predictive validation. |
| Acceptance evidence/report hook | **FAILED OUTSIDE VITEST:** the test-run hook reported `sourceSha does not match the expected tested revision`; this does not change the Vitest counts above. The source-SHA attestation remains pending. |
| External workflows and approval | GitHub workflows were not started or queried (no PR/candidate commit). Career owner approval remains pending. |

This section reports engineering validation only. It is not owner approval or predictive validation.

### Per-family completeness and C4/C5 consistency follow-up — 2026-12-06

**Validation base HEAD:** `55e193645a38e9b06d4614c0e5880b1de7260dab`
**Candidate SHA:** PENDING — changes are uncommitted.

- Replaced the broad C5 availability input with required per-family availability for lordship, occupancy, qualified aspects, yoga, and natural karaka. The type-level regression rejects the former single-flag input.
- C4/C5 relationship mismatches are diagnosed in both directions. C4 occurrences remain in the evidence trace when the corresponding C5 relationship entry is absent.
- Added the requested catalogue-miss, approval/context-only, occurrence-preservation, repeated-level, and complete-empty-source cases.
- C7 relationship occurrences remain unavailable until the upstream C7 contract exposes source occurrence IDs; this remains an upstream contract dependency, not a linkage-service defect.

| Validation category | Result |
|---|---|
| Linkage and Career integration tests | **EXECUTED — PASS:** 2 files, 81 tests passed. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN** for this follow-up. |
| Owner approval and predictive validation | **PENDING / NOT_RUN.** |

These focused checks validate the implementation contract only; they do not establish owner approval or predictive validity.

## 12. Linkage completeness contract corrections — 2026-12-06

**Validation base HEAD:** `553e4da40d005cfc7ef7e236c3af691a74caf669`
**Candidate SHA:** PENDING — changes are uncommitted.

### Corrections

- **Per-planet aspect availability.** The integration no longer aggregates `careerAspectFeedAvailability`/`careerHouseAspects` across all linkage contexts into one family flag. Each period's assessment receives its own context's feed completeness via `c5FamilyAvailabilityByPlanet`; one planet's incomplete aspect feed marks only that planet's `C5_QUALIFIED_ASPECT` coverage unavailable, and the `CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE` diagnostic appears only on that planet's assessment.
- **Distinct `INCONSISTENT` coverage status.** `CareerLinkageFamilyAssessmentStatus` now includes `INCONSISTENT` for present-but-conflicting C4/C5 relationship evidence in both mismatch directions, distinct from `UNAVAILABLE` (absent or incomplete data). Both statuses block `FULL`/`LINKED`/`NOT_LINKED` gating identically; the existing `CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH` diagnostic is retained.
- **C4/C5 relationship-universe verification.** Inspected both producers: the C4 side consumes `CareerStructuralEvidence[]` (`natal.structural.evidence`), and the C5 `careerRelationshipPlanets` field is derived from that same `structural.evidence` by `getCareerRelationshipPlanets` in `careerPlanetaryRelevanceIntegration.ts`. Both enumerate one relationship universe at planet granularity — the C5 field is a deduplicated planet-level projection of the same occurrences the linkage compares. They are intended to represent the same universe, so `CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH` / `INCONSISTENT` remains a genuine contradiction signal, not a definition gap; no `CAREER_LINKAGE_C4_C5_DEFINITION_GAP` diagnostic is introduced. Intent is recorded in `careerDashaLinkage.ts` at the comparison site.
- **Combined-condition coverage test.** A regression test pins the documented precedence: when one family has both a missing occurrence identity (`UNAVAILABLE`) and a C4/C5 mismatch, the family coverage collapses to `UNAVAILABLE` while `CAREER_LINKAGE_C4_C5_RELATIONSHIP_EVIDENCE_MISMATCH` remains in `diagnostics`, and the assessment stays `NOT_ASSESSED`/`PARTIAL`. The diagnostics set is the authoritative detail when the summary rank collapses two conditions.

### Tracked upstream dependency — work item CW-01C

**Work item:** `CW-01C` — C7 occurrence-ID upstream contract extension (status: OPEN, blocking).

C7 occurrence IDs are a **required upstream contract extension**. The C7 producer (`natal.lordRelationships` / `CareerLordRelationshipSemantic`) exposes relationship endpoints but no source occurrence IDs, so every C7 relationship candidate forces `C7_LORD_RELATIONSHIP` coverage to `UNAVAILABLE` and blocks `FULL` linkage assessments. This is an upstream contract gap, not a linkage-service defect; no IDs may be synthesized from planets, houses, or relationship fields. Work item CW-01C must land the C7 producer occurrence-ID contract before any `FULL` Career linkage assessment can be emitted on charts with C7 relationship candidates.

CW-01C acceptance criteria (all required before the work item can close):

- (a) The C7 producer exposes a **stable occurrence identity** for each `CareerLordRelationshipSemantic` relationship record.
- (b) That identity is **preserved through `CareerLordRelationshipSemantic`** into the linkage input boundary without regeneration or re-keying.
- (c) Tests cover **duplicate relationship endpoints with distinct occurrences**, proving each occurrence keeps its own identity.
- (d) Tests prove **missing IDs remain `UNAVAILABLE`** rather than being generated downstream; absent occurrence IDs must surface as `CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE` and `UNAVAILABLE` coverage, never as synthesized identifiers.

### Validation results

| Validation category | Result |
|---|---|
| Linkage, integration, and activation tests | **EXECUTED — PASS:** 3 files, 173 tests passed (`careerDashaLinkage.test.ts`, `careerDashaIntegration.test.ts`, `careerDashaActivation.test.ts`). Includes per-planet aspect scoping, both C4/C5 mismatch directions asserting `INCONSISTENT` + `NOT_ASSESSED`/`PARTIAL`, and the combined-condition test proving the mismatch diagnostic survives `UNAVAILABLE` coverage collapse. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN** for this follow-up. |
| Owner approval and predictive validation | **PENDING / NOT_RUN.** |

These focused checks validate the implementation contract only; they do not establish owner approval, close work item CW-01C, or establish predictive validity.

## 13. CW-01-R1 — upstream source occurrence identities

**Validation base SHA:** `91ca09447dea8536fd9192bfb7f24ebab10c33f1`
**Implementation candidate SHA:** `cf93f6a43d7865687bea93ca2d90a83da7f76bf5`
**Latest correction candidate SHA:** `f956a5350d62f43b1082a7be30177654853dd37a`
**Branch:** `cw-01-r1-source-occurrence-ids`
**Status:** IMPLEMENTED AND LOCALLY VALIDATED; PR creation and owner approval remain pending.

This section supersedes the earlier C5/C6/C7 occurrence-ID gap statements in §§10–12 for the implementation candidate above. It records source identity changes only; no linkage classifications, activation direction/effect, calculations, or approval decisions were changed.

### Producer and handoff contract

- **C5 relevance:** `careerPlanetaryRelevanceIntegration.ts` emits content-derived occurrence keys for lordship, occupancy, natural-karaka, and identifiable yoga facts. Existing yoga evidence IDs are preserved. When duplicate yoga facts have identical generated identifying fields and no upstream ID, the producer leaves those occurrences unidentified rather than asserting a false distinct identity; linkage must retain the incomplete-identity state.
- **C6 aspects:** `aspectInfluence.ts` preserves a valid supplied occurrence ID or creates a deterministic content key at the aspect producer. The ID survives into planetary influence trace records; C5 aspect details and relevance evidence preserve it.
- **C7 relationships:** `careerLordRelationshipSemantics.ts` emits deterministic IDs from relationship type, participating houses/lords, and lord placements. Linkage passes the producer value through unchanged. The semantic input keeps the ID optional so genuinely missing upstream identity remains representable and fail-closed; no ID is created by linkage or C9.
- **C9 handoff:** source IDs now come only from the carried producer/source `sourceIds` arrays. C9's own canonical row `id` remains a local row identity and is not exposed as a source occurrence ID. Rule provenance uses supplied mechanism rule IDs; generated C9 evidence keys are not presented as rule IDs.
- `careerDashaLinkageTypes.ts` already carries optional `sourceOccurrenceId`; linkage continues to preserve absent IDs and mark the corresponding evidence coverage incomplete.

### Validation state

| Category | State and evidence |
|---|---|
| Focused producer, trace, linkage, activation, and C9 tests | **EXECUTED — PASS:** 6 files, 340 tests passed. Command: `npx vitest run --config vitest.standard.config.ts src/domain/career/careerPlanetaryRelevanceIntegration.test.ts src/engine/planetaryInfluence/__tests__/planetaryInfluenceMatrix.test.ts src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaActivation.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts`. Covers deterministic C5/C6/C7 IDs, C6 trace propagation, preservation of supplied IDs, distinct C7 contexts with the same endpoints, C7 pass-through into linkage, missing-identity behavior, and C5/C6 IDs reaching C9 source provenance. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0 before the implementation commit. |
| Exact tested implementation revision | **RECORDED:** `cf93f6a43d7865687bea93ca2d90a83da7f76bf5`, parent `91ca09447dea8536fd9192bfb7f24ebab10c33f1`. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN** for R1. |
| PR/workflows, owner approval, predictive validation | **PR #88 merged** at `30646843a1296a929b6fefc01fd0b67040351212`. Owner approval and predictive validation are outside this source-identity implementation. |

These results validate the selected engineering paths only. They do not approve any linkage rule or establish predictive validity.

### R1 correction follow-up — collision-safe identity and row provenance

**Validation base SHA:** `30646843a1296a929b6fefc01fd0b67040351212`
**Implementation candidate SHA:** `f956a5350d62f43b1082a7be30177654853dd37a`

#### Semantic keys versus occurrence identities

A deterministic content/semantic key identifies a tuple of fact fields; by itself it does not prove that the source contained only one occurrence of that tuple. Such a key is treated as an occurrence identity only when the producer guarantees tuple uniqueness or the produced batch has been checked for collisions. Repeated generated keys are stripped from every colliding record, which remains in the output without an occurrence ID.

- **C5:** The current context builder reads each canonical house set once and one occupied house per planet; tuple uniqueness is not relied on as the contract. `guardCareerRelevanceOccurrenceCollisions` detects repeated generated lordship/occupancy tuples and removes those IDs while retaining both facts.
- **C6:** `analyzeNatalGrahaDrishti` emits at most one record for each ordered source-planet/target-planet pair in its computed report. Hand-built or normalized reports do not inherit that guarantee; `aspectInfluence.ts` detects repeated generated C6 tuples in each resolved batch and removes their IDs.
- **C7:** The source contract does not guarantee tuple uniqueness. The batch interpreter retains identical relationship records and removes a shared generated C7 ID from each collision. No sequence number or timestamp is used to distinguish them.

#### C9 attribution and absent-provenance behavior

`CareerDashaCanonicalEvidence.sourceIdsByEvidenceRole` now preserves the actual occurrence IDs by activation evidence role. The existing aggregate `sourceIds` projection remains for compatibility; the role map prevents relevance rows from being mistaken as supported by condition-only IDs. Mechanism source IDs and rule IDs are supplied only in the mechanism-aware path. In the normal path, the role map and `ruleIds` are omitted rather than empty-claimed; the required compatibility `sourceIds` array remains empty when no source IDs exist. Absent source IDs are not synthesized.

| Category | State and evidence |
|---|---|
| Focused identity, linkage, C9 attribution, and Career convergence tests | **EXECUTED — PASS:** 7 files, 360 tests passed. Command: `npx vitest run --config vitest.standard.config.ts src/domain/career/careerPlanetaryRelevanceIntegration.test.ts src/engine/planetaryInfluence/__tests__/planetaryInfluenceMatrix.test.ts src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerNatalConvergence.test.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaActivation.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts`. Includes identical and distinct C5/C6/C7 tuples, mixed identified/unidentified linkage occurrences, role-level C9 attribution, and mechanism-aware versus normal-path provenance. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0 before the implementation commit. |
| Exact tested implementation revision | **RECORDED:** `f956a5350d62f43b1082a7be30177654853dd37a`, parent `30646843a1296a929b6fefc01fd0b67040351212`. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN** for this correction follow-up. |
| PR/workflows, owner approval, predictive validation | **NOT_RUN / PENDING.** |

These focused results validate collision and provenance handling only. They do not establish owner approval or predictive validity.

## 14. CW-01-R1A — chart-scoped occurrence identity and C9 category provenance

**Validation base SHA:** `314aba7ffa6cc7296c9f6c1fc7dd9170c33c2b96`

**Implementation SHA:** `5fd63e960172145235bd8206722a79e0b4968792`
**Branch:** `cw-01-r1-source-occurrence-ids`

### Content keys and occurrence identity

A content-derived key identifies the fields used to describe a fact; it is not automatically a source occurrence identity. Generated keys are retained only when unique under the producer's output contract. No suffixes, counters, timestamps, or array positions are used to force uniqueness. Unique supplied IDs are preserved unchanged. Any repeated supplied ID is removed from every colliding record and diagnosed.

- **C5 relevance:** Lordship, occupancy, yoga, and natural-karaka records use the shared collision guard. Generated tuple collisions lose their IDs while all facts remain present. Repeated supplied yoga IDs are also removed and marked with `DUPLICATE_OCCURRENCE_ID`. The natural-karaka key labels a rule-derived fact; it is not a source occurrence.
- **C6 aspects:** `analyzeNatalGrahaDrishti` emits at most one record per ordered source/target pair in its computed report, but normalized or hand-built feeds do not inherit that guarantee. The resolver checks generated tuple candidates and supplied/emitted IDs chart-wide. It preserves a unique supplied ID, removes a colliding fallback ID for an otherwise identical tuple, and diagnoses duplicate supplied IDs; the aspect producer's tuple uniqueness is therefore not assumed for every input.
- **C7 relationships:** The content key is unique only for a distinct `(type, participants, placements)` tuple within one chart's C4 output. The batch interpreter checks collisions, retains every relationship record, and removes colliding IDs with an identity diagnostic. No upstream tuple-uniqueness guarantee is assumed.

### C9 provenance and completeness

`CareerDashaCanonicalEvidence.sourceIdsByCategory` now carries relevance, condition, expression, and mechanism source IDs separately. The prior `sourceIdsByEvidenceRole` compatibility projection remains, and flat `sourceIds` is documented as an aggregate rather than row-level attribution. Mechanism source IDs are added only when supplied by the mechanism-aware path; absent IDs remain absent. C9 row IDs are not included in any source-ID array. Mixed identified/unidentified occurrences for C5, C6, and C7 keep their corresponding linkage family incomplete; duplicate IDs are treated as unidentified.

### Validation results

| Category | State and evidence |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Focused suite | **EXECUTED — PASS:** 10 test files, 470 tests passed. Command: `npx vitest run src/domain/career/careerPlanetaryRelevanceIntegration.test.ts src/engine/planetaryInfluence/__tests__/planetaryInfluenceMatrix.test.ts src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerDasha`. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0 before the implementation commit. |
| Implementation revision | **RECORDED:** `5fd63e960172145235bd8206722a79e0b4968792`, parent/base `314aba7ffa6cc7296c9f6c1fc7dd9170c33c2b96`. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN.** |
| New PR/workflows, owner approval, predictive validation | **NOT_RUN / OUT OF SCOPE.** PR #88 is the earlier merged change recorded above. |

These results validate source identity and provenance only. No classification, direction, effect, calculation, linkage rule, or approval behavior was changed.

### R1B corrections follow-up — role-map merge and category↔role invariant

**Validation base SHA:** `a56b97facd218bfb60ddffb91813653dc58f667e` (PR #89 merge)

**Implementation SHA:** `054faedd464f179fa2799946282f0e4907dbcfb1`
**Branch:** `main`

Three corrections, all confined to `src/domain/career/careerDasha/` and `src/engine/planetaryInfluence/`:

- **Role-map merge on dedup:** the canonical-evidence dedup branch previously merged `sourceIds`, `sourceIdsByCategory`, `ruleIds`, and `natalRootIds` but dropped the incoming entry's `sourceIdsByEvidenceRole`. The merge (extracted as `mergeCanonicalEvidenceEntries`) now unions and sorts IDs per `CareerDashaEvidenceRole` across both entries, matching the `mergedSourceIdsByCategory` pattern.
- **Category↔role invariant:** documented on `CareerDashaCanonicalEvidence` — every category source ID claimed by a role-bearing evidence item must appear in a role projection. Flat `sourceIds` is now explicitly the **union of both maps** (role-derived ∪ category) so no identified source is dropped from the aggregate. Category IDs with no role projection remain in `sourceIdsByCategory` and surface the new diagnostic `CAREER_EVIDENCE_SOURCE_ID_UNMAPPED_ROLE` (added to `CareerDashaActivationDiagnosticCode`) instead of being silently absent from role attribution. The invariant is rechecked on merged maps, so a merge that supplies role attribution clears the diagnostic.
- **C6 malformed-record interaction:** new regression test feeds one malformed aspect record plus two valid records with identical generated tuples; the malformed record is rejected into `ignoredRecords`/`diagnostics` without masking the duplicate — both valid records lose their occurrence IDs and the feed reports `PARTIAL` with `DUPLICATE_ASPECT_OCCURRENCE_ID` ×2. No algorithm change was needed; the test passes against the existing implementation.

`buildCanonicalEvidence` and `mergeCanonicalEvidenceEntries` are exported to allow direct canonical-projection unit tests; the dedup branch is defensive (identityKeys are level-scoped) and the merge helper is the tested unit.

#### Validation results

| Category | State and evidence |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Focused suite | **EXECUTED — PASS:** 11 test files, 492 tests passed. Command: `npx vitest run src/domain/career/careerPlanetaryRelevanceIntegration.test.ts src/engine/planetaryInfluence/__tests__/planetaryInfluenceMatrix.test.ts src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerNatalConvergence.test.ts src/domain/career/careerDasha`. New coverage: role-map merge across dedup entries, unmapped-role diagnostic set/cleared on merge, category-only and role-only IDs retained in the flat `sourceIds` union, shared-ID non-diagnosis, and the C6 malformed-plus-duplicate interaction. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0 before the implementation commit. |
| Implementation revision | **RECORDED:** `054faedd464f179fa2799946282f0e4907dbcfb1`, parent/base `a56b97facd218bfb60ddffb91813653dc58f667e`. |
| Full standard suite, production build, browser/UI acceptance | **NOT_RUN.** |
| New PR/workflows, owner approval, predictive validation | **NOT_RUN / OUT OF SCOPE.** |

These results validate provenance merging and diagnostics only. No classification, direction, effect, calculation, linkage rule, or approval behavior was changed.

## 11. CW-01B acceptance item — Career report-verdict propagation

This item was initially deferred: the current-path C9 path gated period-ID pass-through on the shared report validator's `state` and `reportCompleteness`, but discarded those verdicts afterward. It is now **IMPLEMENTED** as recorded in §15: the Career analysis output carries the full report validation, including unavailable analyses. The selected-period path continues to expose only `periodIdentityState` for its selected nodes and does not fabricate a report-wide verdict.

## 15. CW-01B — per-level assessment completeness and report identity propagation

**Validation base HEAD:** `63c6ecad`
**Candidate SHA:** `c6a8ff78a2e2bc2bc5ad42539569e80742b1a8f3`

### Implemented contract

- Added the pure `assessCareerDashaPeriod` projection. Each MD/AD/PD canonical period carries frozen source coverage for relevance, condition, expression, and linkage, plus the full per-level linkage-family coverage and deterministically deduplicated diagnostics.
- Relevance is `FULL` only when all five C5 families are explicitly assessed. Missing/unavailable source coverage fails closed; overall completeness is `FULL` only for all-FULL coverage, `UNAVAILABLE` only for all-UNAVAILABLE coverage, and otherwise `PARTIAL`. Assessment does not derive from effect, direction, strength, or evidence count.
- Current-path C9 resolves and validates the Dasha report once before context construction; `reportIdentityValidation` is preserved on normal and unavailable canonical analysis output. Selected-period output computes assessments from its own level traces/linkage assessments and retains selected-node `periodIdentityState` without attaching a report verdict.
- Required `assessment` fixtures were added for existing canonical-period tests. The C11 golden fixture's Dasha identity references now include the period-scoped producer IDs; C11 production/synthesis logic was not changed.
- **C11 confidence root cause:** the quality calculation does not match evidence IDs against a reference set. `deriveCareerProducerEvidenceQuality` checks each producer record for both nonblank `sourceIds` and `ruleIds`. In the golden chart, all three current MD/AD/PD activation records carry source IDs but have empty `activationRuleIds`; canonical Dasha evidence therefore has no `provenance.ruleIds` for those rows, making the aggregate quality `MEDIUM`. Period-scoped IDs do not change this record count or provenance (there is one active node per level), so the prior `HIGH` golden value was stale under the per-record provenance contract. The golden expectation is corrected to `MEDIUM`; no C11 synthesis behavior was changed.
- The golden provenance comparison now excludes Dasha source IDs using the canonical C9 evidence's source projections, rather than relying only on the former `MD:`/`AD:`/`PD:` naming convention. This keeps the assertion focused on non-Dasha provenance while preserving the C9 source projections.
- Assessment projection now diagnoses conflicting duplicate C5 family statuses and rejects malformed condition/linkage statuses as `UNAVAILABLE` rather than passing them through.
- The fixture audit marked ordinary fully-populated C11, mapper, and selected-period success fixtures with explicit `FULL` source coverage and all five assessed C5 families. Empty assessment defaults remain in unavailable/negative-edge fixtures and in the test that explicitly contrasts FULL versus UNAVAILABLE coverage.

### Validation results

| Validation category | Result |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Career Dasha and mapper suites | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerDasha src/domain/career/canonicalCareerEvidenceMapper.test.ts` — 10 files, 667 tests. |
| C11 golden regression | **EXECUTED — PASS:** `npx vitest run src/domain/career/CareerDomainInterpreterV2.test.ts -t "C11 conclusion unchanged vs GOLDEN_C11_BASELINE"` — 1 test. |
| Assessment fixture regressions | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.test.ts src/domain/synthesis/selectedPeriodSynthesis.test.ts` — 2 files, 140 tests. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Full standard suite, browser acceptance, owner approval, predictive validation | **NOT_RUN / PENDING**. |

This follow-up distinguishes report identity, selected-node identity, per-level evidence assessment, and hierarchy resolution. It does not change activation or hierarchy rules, Vimshottari calculation, Wealth, numeric confidence, or C11 synthesis behavior.

## 16. CW-01B PR-4 — selected-period integration hardening

**Validation base HEAD:** `340dffd08c3a1393c75547b6aa3b2b2cb0ba632d`
**Candidate commit SHA:** `6e740c86ef104cbfb6c15a71716383b00a147257`

### Audit and implementation disposition

- Audited `getSelectedTimingIdentity` and `asCanonicalDashaPeriodIdForNode` against the requested selected-node cases. MD parent presence, invalid/malformed identity, node level/planet/interval mismatch, incomplete chains, mismatched AD/PD parent IDs, and canonical-MD/legacy-AD combinations resolve as `INVALID`. A wholly identity-free chain remains `LEGACY`; complete MD/AD and MD/AD/PD chains resolve `CANONICAL`.
- Confirmed selected analysis passes through the shared `assembleCareerDashaCanonicalAnalysis`, obtains independent MD/AD/PD assessments via per-level `getAssessment`, and does not attach `reportIdentityValidation`.
- Confirmed the selected activation result passes `selectedPeriodId` through verbatim. C9 period identity fields contain only validated canonical IDs; provenance and expression rows use C9 evidence IDs, not the selection key or period IDs.
- `selectedDashaInterpretation` remains unchanged; no consumer contract requires exposing the original PD node.
- No production code, parser, C9 activation/hierarchy rule, Vimshottari behavior, Wealth, C11, product orchestration, or selected-period wiring changed.

### Regression coverage

- Added the 12-case invalid selected-identity matrix, the seven-case optional-PD matrix, six MD/AD/PD completeness combinations, and independent per-level source-coverage matrices for relevance, condition, expression, and linkage to `careerDashaIntegration.test.ts`.
- Added selected-ID separation and C9 evidence-reference assertions to `selectedCareerDashaActivation.test.ts`; retained current-path isolation assertions and verified the selected path does not inherit the current report verdict.
- Updated the selected-period subsection in [CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) with the seven contract points.

### Executed validation

| Validation | Result |
|---|---|
| Focused selected activation and integration tests | **EXECUTED — PASS:** 2 files, 186 tests. |
| Selected-path assessment source matrices | **EXECUTED — PASS:** 12 tests covering per-level source projection and selected-path trace/linkage mapping. |
| Selected identity/evidence-reference regression | **EXECUTED — PASS:** 1 test; 65 skipped by test-name filter. |
| Career Dasha suite | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerDasha` — 9 files, 398 tests. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Activation/hierarchy behavior changes | **NONE:** regression tests exercise existing outputs; production implementation is unchanged. |

**Candidate implementation patch SHA:** `057012366e98d86d58719aa43fcbfedf807b55ab` (`git hash-object` SHA-1 of the binary diff for the selected-period contract document and two regression test files; excludes this report). This identifies the tested implementation patch, not a commit.

## 17. PR-5 audit — C9 → mapper → C11

The audit was completed against `main` at `04ab98930f63510bceb61e4ff1b779ec89409cdd` before changing tests.

| Area | Existing implementation/test evidence | Audit finding and action |
|---|---|---|
| C9-to-mapper-to-C11 flow | `interpretCareerV2` builds preliminary C11 from the canonical C4–C10 objects, passes those objects and that preliminary result to `mapCanonicalCareerEvidence`, then builds final C11 with timing. The final C11 result drives public conclusion fields. | No production defect found. Existing tests assert the two C11 calls, final-call C4–C10 object identity, preliminary-result isolation, conclusion parity, and legacy-synthesis isolation. They do not assert mapper input identity at the production boundary; add one focused handoff regression. |
| Mapper acceptance | `canonicalCareerEvidenceMapper.test.ts` already covers the MAPPABLE/UNAVAILABLE/CONTRADICTORY matrix, semantic-vs-occurrence C11 references, MIXED occurrence preservation, input-order deterministic deduplication, resolved/unresolved root links, and duplicate occurrence-ID rejection. | No uncovered behavior identified; avoid duplicating these tests. |
| C11 acceptance | `careerFinalSynthesis.test.ts` contains C11-INV-01 through C11-INV-12, including deterministic output and frozen results. Mapper integration tests cover valid, missing, and unreferenced C11 references, including the final-with-timing path. | Required acceptance coverage already exists; no production or duplicate test changes indicated. |
| Golden producer provenance | Baseline `npx vitest run src/domain/career/__tests__/goldenCareerAcceptance.test.ts` produced 37 passing and 1 failing test. The failing assertion expects `confidenceCoverage.quality === 'HIGH'`; the production adapter derives quality per producer record and the G01 MD/AD/PD Dasha records have source IDs but no activation rule IDs. | This is a stale golden expectation, not a C11 regression: `MEDIUM` is correct under the documented per-record provenance contract in §15. Update the golden test to expect `MEDIUM` and assert the three missing Dasha rule-provenance entries explicitly. No production change. |
| Candidate CI | `git ls-remote origin refs/heads/main` confirmed the audited SHA is the remote `main` tip. The checked-in `.github/workflows/ci.yml` runs lint, tests, Gate-0 checks, and bundle verification. GitHub Actions-run and commit lookups for the audited SHA returned HTTP 404. | CI status for the audited SHA could not be retrieved through available GitHub API access. The changes below are uncommitted, so they have no candidate commit SHA or associated Actions run; do not treat local validation as a CI pass. |

No test or production file had been edited when this audit table was recorded.

### Validation results

| Validation | Result |
|---|---|
| Initial production golden baseline | **EXECUTED — FAIL (expected stale assertion):** 37 passed, 1 failed. Failure was `confidenceCoverage.quality` expected `HIGH`, actual `MEDIUM`; provenance tracing confirmed the three Dasha-level rule-ID omissions. |
| PR-5 mapper, C11, interpreter, and golden suites | **EXECUTED — PASS:** `npx vitest run src/domain/career/canonicalCareerEvidenceMapper.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesis.test.ts src/domain/career/careerFinalSynthesis/careerFinalSynthesisIntegration.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/career/__tests__/goldenCareerAcceptance.test.ts` — 5 files, 563 tests, exit code 0. |
| Golden acceptance after correcting its producer-provenance expectation | **EXECUTED — PASS:** 1 file, 38 tests, exit code 0. |
| Production mapper handoff identity regression | **EXECUTED — PASS:** 1 focused test, exit code 0. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| GitHub Actions | **UNAVAILABLE:** lookup for audited commit `04ab98930f63510bceb61e4ff1b779ec89409cdd` returned HTTP 404. No candidate commit was created, so no CI result exists for the test patch. |
| Production behavior | **UNCHANGED:** only tests and this report were modified. |

**Candidate test patch SHA:** `7903aaf02e0aedba70ea58c96c83fc8ff45f3caf` (`git hash-object` SHA-1 of the binary diff for the two changed test files; excludes this report). This is a patch identifier, not a commit SHA or CI candidate.

## 18. CW-01C — C7 Occurrence-ID Upstream Contract Extension

**Validation base HEAD:** `9ab53aaa5b81abbb156e15297acc412cd5ba0b82`
**Candidate patch SHA:** `46ee18727584727e5d2cbaeef24aa18e3186c774` (`git hash-object` SHA-1 of the binary diff for the three production files and three test files; excludes this report). This is a patch identifier, not a commit SHA or CI candidate.

### Implemented contract

- `CareerLordRelationshipSemantic` now carries an optional `sourceOccurrenceId`, documented as the C4 `CareerStructuralEvidence.id` passthrough. It is distinct from `occurrenceId`, which remains the generated `C7:RELATIONSHIP:` content key governed by `relationshipOccurrenceId` and `removeCollidingGeneratedRelationshipIds` (both unchanged).
- `interpretCareerLordRelationships` gained an overload accepting `CareerLordRelationshipSourceInput[]` (`{ relationship, sourceOccurrenceId }` pairs) alongside the existing bare-`CareerHouseRelationship[]` signature, whose behavior is unchanged. `interpretCareerLordRelationship` accepts an optional second `sourceOccurrenceId` parameter. Ordering remains the canonical `careerHouseRelationshipKey` sort; no re-detection, no new candidates, no synthesized IDs.
- Duplicate detection on `sourceOccurrenceId`: two distinct semantics carrying the same recorded source ID lose the field and are marked `identityDiagnostic: 'DUPLICATE_OCCURRENCE_ID'` (existing literal reused; no vocabulary growth). Unrecorded values (`undefined`, blank, `NOT_RECORDED`) are not treated as identities.
- `buildCareerLordRelationships` now maps each `CareerStructuralEvidence` record to `{ relationship: evidence.relationship, sourceOccurrenceId: evidence.id }`, so the authoritative C4 identity reaches the semantic output unchanged.
- `addC7Candidates` in `careerDashaLinkage.ts` passes `relationship.sourceOccurrenceId` (not the generated `occurrenceId`) as `details.sourceOccurrenceId`. Absent/empty values continue through the existing `hasRecordedOccurrenceId` guard → `CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE` + family `UNAVAILABLE`. The `DUPLICATE_OCCURRENCE_ID` → `CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_DUPLICATE` propagation is unchanged. Family vocabulary, approval gating, and `LINKED`/`NOT_LINKED`/`NOT_ASSESSED` semantics are unchanged.

### Identity-boundary audit

| Boundary | Before | After |
|---|---|---|
| C4 `CareerStructuralEvidence.id` → C7 semantic | Dropped; replaced by generated content key | Passed through unchanged as `sourceOccurrenceId` |
| C7 generated `occurrenceId` | Used by linkage as `sourceOccurrenceId` | Retained as content key only; linkage no longer consumes it for C7 |
| C7 duplicate source IDs | Not representable | Fail closed: ID stripped from all colliders + `DUPLICATE_OCCURRENCE_ID` |
| C7 missing source ID | Generated key masked the gap | Stays absent; linkage reports `UNAVAILABLE` + diagnostic |
| C5/C6 occurrence identities | Unchanged | Unchanged |
| Vimshottari, period IDs, linkage rules/catalogue/registry, C11, Wealth, DomainEvidence schema, semantic-identity format | Unchanged | Unchanged |

### Contract decision

The C4 evidence ID is the single authoritative C7 source-occurrence identity. The generated `C7:RELATIONSHIP:` key remains a chart-scoped content key for collision detection only and is never presented downstream as a source identity. `FULL` linkage assessment for `C7_LORD_RELATIONSHIP` is now reachable only for C7 candidates carrying a recorded upstream source ID; context-only C7 candidates still cannot create linkage.

### Test updates

- `careerLordRelationshipSemantics.test.ts`: +8 tests covering passthrough, generated/source key separation, absent-not-backfilled, distinct IDs on identical content, duplicate fail-closed, unrecorded-ID non-collision, input immutability, deterministic ordering.
- `careerLordRelationshipIntegration.test.ts`: +6 tests covering per-evidence ID passthrough, key separation, identical-content distinct IDs, shared-ID fail-closed, order-independent determinism. The stale `MIXED-dedup` test (failing on base since `deduplicateRelationships` was removed) was corrected to the retention contract: distinct C4 occurrences of identical relationship content remain distinct C7 semantics, each carrying its own source ID.
- `careerDashaLinkage.test.ts`: updated the two tests that treated the generated `occurrenceId` as the C7 source identity; +4 tests covering preserved source ID on `CareerLinkageEvidence`, missing-ID `UNAVAILABLE` + diagnostic, duplicate fail-closed propagation, identified-but-unapproved context-only candidacy at `FULL` assessment state, and MD/AD/PD independence for a repeated planet.

### Validation results

| Validation | Result |
|---|---|
| Focused suites | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerLordRelationshipSemantics.test.ts src/domain/career/careerLordRelationshipIntegration.test.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts` — 3 files, 131 tests. |
| Career Dasha and identity-adjacent suites | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerDasha src/domain/career/careerNatalConvergence.test.ts src/domain/career/careerNatalAnalysis.test.ts src/domain/career/canonicalCareerEvidenceMapper.test.ts src/domain/career/CareerDomainInterpreterV2.test.ts src/domain/career/__tests__/goldenCareerAcceptance.test.ts` — 14 files, 902 tests. |
| Synthesis, expression, D10, and product-analysis suites | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerFinalSynthesis src/domain/career/careerExpressionIntegration.test.ts src/domain/career/careerD10 src/product/analysis` — 27 files, 669 tests. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0. |
| Full standard suite, browser acceptance, owner approval, predictive validation | **NOT_RUN / PENDING**. |

### Remaining limitations

- C5 families remain `PARTIAL` upstream; only the aspect family has a real availability signal. `FULL` linkage assessment therefore remains unreachable in production until C5 completeness lands.
- `C7_LORD_RELATIONSHIP` `FULL` coverage is reachable only for identified candidates; charts whose C4 evidence lacks recorded IDs still report `UNAVAILABLE` for that family.
- C7 relationship candidates remain context-only (no approved linkage rule); this change propagates identity, not linkage authority.
- The bare `interpretCareerLordRelationships` signature still cannot express source identity; callers needing it must use the pair overload.

## CW-01D — Career Dasha evidence convergence boundary

### Reconnaissance and source matrix

Implementation base: `891ed9b215cac4bb29a66b0fe5881b64f4a8618a` (CW-01C). CW-01C is an ancestor. CW-01D implementation commit: `dae90745a796d8e3b21d67aa3679896b96195781`; review follow-up commit: `7266224e9cfb3ef20eb54d075fc8f5acb8ab6030`.

The convergence boundary is implemented as an adapter around the existing per-period `EvidenceAccumulator`/`evidenceFor` linkage assembly in `careerDashaLinkage.ts`. It resolves source records against each period's explicit planet association, then carries producer metadata beside the unchanged linkage assessment. It does not introduce another linkage evaluator.

| Producer | Output / planet association | Semantic and source occurrence identity | Rule identity | Completeness / diagnostics | Current consumer and gap |
|---|---|---|---|---|---|
| C4 structural reasoning | `CareerStructuralEvidence[]`; associated by `relationship.lordA` / `lordB` | Relationship semantics; `CareerStructuralEvidence.id` is the recorded occurrence identity passed through C7 | No per-record rule ID | No per-planet completeness signal | C9 linkage and C7 relationship semantics; no source identity exists if the producer omits the ID |
| C5 planetary relevance | `CareerPlanetaryRelevanceContext[]`; explicit `planet` | Role/family evidence; occurrence IDs exist on `evidenceOccurrences` and qualified-aspect detail | No approved per-fact rule ID | Aspect-feed availability is explicit; other family completeness remains partial | C9 linkage and activation; general family completeness and some occurrence IDs are unavailable |
| C6 planetary condition | `CareerPlanetaryConditionResult[]`; explicit `planet` | Condition/factor assessment; trace aspect-source occurrence IDs remain provenance | No per-record rule ID | Optional `assessment` (`FULL` / `PARTIAL` / `UNAVAILABLE`), trace diagnostics | C9 activation; convergence reports completeness and producer diagnostics without feeding them into linkage status |
| C7 lord relationships | `CareerLordRelationshipSemantic[]`; explicit `lordA` / `lordB` | Relationship semantic; `sourceOccurrenceId` passes through the C4 identity and remains distinct from generated `occurrenceId` | No approved rule identity | Identity diagnostics are available; no general completeness signal | Context-only C9 linkage; missing source IDs and rule approval remain explicit gaps |
| C8 expression | `CareerExpressionAnalysis` / expressions; associated through `evidence[].planets` | Expression mode and evidence semantics; `evidence[].id` is the source occurrence identity | Optional mechanism provenance includes source rule IDs where supplied | Optional `analysisStatus` and mechanism provenance | C9 activation and convergence metadata; absent status/provenance remains absent |

### Implementation and regressions

- Added `convergeCareerDashaEvidence` in `careerDashaLinkage.ts`, reusing the existing linkage assembly and returning immutable per-period linkage results plus C5 family availability, C6 completeness/candidates/diagnostics, C8 analysis status/provenance, and deterministic producer-scoped duplicate-ID diagnostics.
- Kept C6 completeness and C8 analysis status reporting-only. `assessCareerDashaLinkage` retains its existing input/output contract and projects the linkage assessment from convergence. Duplicate C6 planet matches retain `CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE`, omit `c6ConditionCompleteness`, and expose every competing assessment through `c6ConditionCandidates` without selecting one.
- Wired current and selected C9 context construction through the same boundary. Each MD/AD/PD period remains independently resolved; no selected-path fallback to current Dasha was added.
- Exported the boundary and its contracts from the Career Dasha barrel.
- Added convergence tests for C5 partial-state preservation, C6/C8 metadata isolation, C8 provenance, producer-scoped ID namespaces/duplicates, repeated C6 records and candidate preservation, and independent MD/AD/PD resolution. Integration tests assert current-path projection, the C6 completeness matrix, duplicate-candidate preservation across shared MD/PD planets, and selected-path isolation.

Files changed: `careerDashaLinkage.ts`, `careerDashaLinkage.test.ts`, `careerDashaActivationTypes.ts`, `careerDashaActivation.ts`, `careerDashaIntegration.ts`, `careerDashaIntegration.test.ts`, `careerDasha/index.ts`, and this report. No C4–C8 producer, hierarchy rule, C11 implementation, or Wealth source was changed.

### Validation results

| Validation | Result |
|---|---|
| Focused linkage / activation / integration | **EXECUTED — PASS:** `npx vitest run src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts src/domain/career/careerDasha/careerDashaActivation.test.ts` — 3 files, 267 tests, exit code 0. |
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Wealth regression | **EXECUTED — PASS:** `npx vitest run src/domain/wealth` — 10 files, 280 tests, exit code 0. |
| Full Career domain | **EXECUTED — NOT GREEN:** `npx vitest run src/domain/career` — 125 files, 3,451 passed and 5 failed, exit code 1. Failures are in `careerPlanetaryInfluenceE2E.test.ts` (3), `careerDashaReconciliationTrace.test.ts` (1), and `canonicalCareerFoundationBuilder.test.ts` (1), where expected C9 evidence keys/source IDs differ from observed period-scoped IDs and producer C5/C6 source IDs. These assertions are outside the changed evidence-key and C11 implementations; this run does not establish that the failures were caused by CW-01D. |
| Diff hygiene | **EXECUTED — PASS:** `git diff --check`, exit code 0 before this report update. |

### Remaining limitations and owner decisions

- D01–D26 / §12 acceptance text was not present in the repository or supplied conversation. Literal criterion-by-criterion verification remains **PENDING**; no claim of full D01–D26 acceptance is made.
- C5 general family completeness and some occurrence IDs, C6 rule identity, and C7 source/rule identity remain upstream contract gaps. No identities were synthesized.
- C7 remains context-only; this boundary does not grant linkage authority or change approval/catalogue behavior.
- CW-01D implementation commit `dae90745a796d8e3b21d67aa3679896b96195781` and review follow-up commit `7266224e9cfb3ef20eb54d075fc8f5acb8ab6030` are recorded above.

### Review follow-up — `dae90745` findings

#### Finding 1 — full-suite failure triage

The same focused command was run at base `891ed9b215cac4bb29a66b0fe5881b64f4a8618a` and at CW-01D candidate `dae90745a796d8e3b21d67aa3679896b96195781`:

```text
npx vitest run --config vitest.standard.config.ts src/domain/career/careerPlanetaryInfluenceE2E.test.ts src/domain/career/__tests__/careerDashaReconciliationTrace.test.ts src/domain/career/orchestration/canonicalCareerFoundationBuilder.test.ts
```

Both revisions produced **5 failed / 32 passed** tests with the same expected-versus-received identity deltas:

| Suite / test | Base `891ed9b2` | Candidate `dae90745` | Classification |
|---|---:|---:|---|
| `careerPlanetaryInfluenceE2E.test.ts` — asserts actual MD/AD/PD effects, directions, and evidence IDs | FAIL | FAIL, same delta | Pre-existing; not introduced or changed by CW-01D |
| `careerPlanetaryInfluenceE2E.test.ts` — produces independent MD/AD/PD outcomes and preserves generated IDs through C11 | FAIL | FAIL, same delta | Pre-existing; not introduced or changed by CW-01D |
| `careerPlanetaryInfluenceE2E.test.ts` — quarantines malformed aspects and keeps C6/C9 direction unavailable | FAIL | FAIL, same delta | Pre-existing; not introduced or changed by CW-01D |
| `careerDashaReconciliationTrace.test.ts` — canonical C5-C9 and legacy CW-09 snapshot | FAIL | FAIL, same snapshot delta | Pre-existing; not introduced or changed by CW-01D |
| `canonicalCareerFoundationBuilder.test.ts` — `interpretCareerV2` golden baseline | FAIL | FAIL, same delta | Pre-existing; not introduced or changed by CW-01D |

The stale expectations still anticipate pre-PR-2 evidence IDs such as `CAREER_DASHA:MD:JUPITER:PRIMARY_DRIVER:...` and legacy generated source/rule IDs. The observed output matches the PR-2 period-scoped identity contract documented in §§12 and 15: canonical `DASHA:V1` IDs are embedded when valid, otherwise `PERIOD:UNSCOPED` is explicit, and C9 source IDs come from producer occurrence IDs rather than C9 row/rule identities. These are **pre-existing failures introduced earlier by the period-scoped evidence-key/source-provenance lineage, not by CW-01D**. No expected IDs were changed in this follow-up; the assertion repair remains a separate PR-2-lineage test update and must preserve the confirmed identity contract rather than force green.

#### Reconciliation and provenance scope

The convergence result reports producer-scoped duplicate diagnostics and preserves source metadata: C4/C5/C6/C7/C8 occurrence IDs remain attached to their producer evidence or candidate projections, C8 mechanism provenance remains separate, and duplicate C6 planet matches remain visible through `c6ConditionCandidates`. It does **not** perform cross-producer semantic deduplication or identity reconciliation. The same textual ID in different producer namespaces is not treated as one identity, and no producer record is selected, merged, or rewritten.

#### C5 partial propagation

`c5FamilyAvailability` is copied verbatim for each resolved period planet, including the per-planet override map. `PARTIAL` and `UNAVAILABLE` family values propagate unchanged, and no assessed-empty inference is made when a producer returns no rows. This was already correct; the follow-up records the confirmation without changing C5 behavior.

#### Current follow-up commit validation

At `7266224e9cfb3ef20eb54d075fc8f5acb8ab6030`, `npx tsc --noEmit` passed (exit code 0), and `npx vitest run src/domain/career/careerDasha` passed (9 files, 410 tests, exit code 0). The base-versus-CW-01D failure comparison above was rerun on clean worktrees at `891ed9b215cac4bb29a66b0fe5881b64f4a8618a` and `dae90745a796d8e3b21d67aa3679896b96195781`; both produced the same 5 failures and identity deltas, confirming they predate CW-01D. No expected IDs were changed.

#### C6 duplicate provenance and period boundary

When multiple C6 `CareerPlanetaryConditionResult` records match one period planet, convergence retains `CAREER_CONVERGENCE_C6_CONDITION_RESULT_DUPLICATE`, keeps `c6ConditionCompleteness` absent, and exposes `c6ConditionCandidates` containing each competing `assessment` plus that record's C6 producer diagnostics. No candidate is selected.

C6 condition results are natal-scoped producer records and carry no `periodId`; MD/AD/PD periods intentionally match them by planet only. This is an explicit boundary in `convergeCareerDashaEvidence`, not a missing period identity and not a linkage or activation change.

#### C8 analysis-status scope

`CareerDashaConvergenceInput.c8AnalysisStatus` and `CareerDashaConvergenceResult.c8AnalysisStatus` are now JSDoc-documented as analysis-level metadata for the whole C8 run. They are not per-planet expression-completeness verdicts; per-planet expression evidence remains in `c8Expressions` and `c8ExpressionProvenance`.

#### Integration coverage

`careerDashaIntegration.test.ts` now covers the C6 convergence matrix through the production C9 path: no C6 output, `FULL`/`PARTIAL`/`UNAVAILABLE` completeness values, duplicate records for the same planet, MD and PD sharing one planet with a different AD planet, candidate presence/absence, and exact completeness values rather than `hasOwnProperty` alone.

#### Follow-up validation

| Validation | Result |
|---|---|
| Type-check | **EXECUTED — PASS:** `npx tsc --noEmit`, exit code 0. |
| Linkage and integration tests | **EXECUTED — PASS:** `npx vitest run --config vitest.standard.config.ts src/domain/career/careerDasha/careerDashaLinkage.test.ts src/domain/career/careerDasha/careerDashaIntegration.test.ts` — 2 files, 179 tests, exit code 0. |
| Career Dasha directory | **EXECUTED — PASS:** `npx vitest run --config vitest.standard.config.ts src/domain/career/careerDasha` — 9 files, 410 tests, exit code 0. |
| Linkage semantics, activation rules, producer contracts | **UNCHANGED** — convergence metadata and tests only; no producer, rule, activation, or hierarchy logic was modified. |
