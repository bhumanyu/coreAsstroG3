# CAREER-FIX-03A — C8 source-integrity foundation and remaining recovery roadmap

Status: draft for owner review; static source review only, no local execution.  
Base: `62e639907c1482905007336f502e7e708c6e3f9d` (main, after #191).  
Parent specification: Career Recovery and Implementation Master Plan, 28 December 2026, §6. Private reports remain outside Git.

## 1. Review of completed work

- #189 (CAREER-FIX-01) is merged: source audit, baseline spec, frozen expectation registry, real ProductAnalysisService characterization tests, local opt-in private capture and comparator. This is a baseline, not remediation of all CF-01–16.
- #190 (CAREER-FIX-02) and #191 (hardening) are merged: D1 C4/C6/C7/weighted-evidence normalizer, additive optional product projection, localized natal section, authorized fixtures and coverage/identity tests. C4-validated relevance defines the denominator; C6 condition relevance is separate; NOT_APPLICABLE combustion is excluded; missing/invalid data stays explicit. Conflicting occurrence identities fail closed.
- #191's merged documentation still describes its then-unpublished branch, but GitHub confirms merge. It records execution of 453 files, 9,157 passing tests and 5 skips, lint/build passes. This review did not rerun them. Private capture, external whole-object digest/snapshot compatibility and owner UI review are still not independently verified here.
- FIX-02 intentionally leaves C6→C11 modifier eligibility/application, mitigation, and four proposed grouped natal themes NOT_ASSESSED/empty. No validated producer semantics or application ledger exists. Do not represent these as delivered interpretive functionality; seek separately approved rules, and revisit in FIX-09.

## 2. C8 production source map and scope

| Stage | Existing source | Verified contract |
|---|---|---|
| Natal input | careerNatalConvergence.ts, natalFoundation/careerNatalFoundation.ts | D1 evidence and additive condition inventory; not itself an expression rule. |
| Foundation | orchestration/canonicalCareerFoundationBuilder.ts | Canonical patterns, networks, resolved mechanism candidates and refinements. |
| C7 mechanisms | careerMechanism/resolver/careerMechanismResolverRules.ts | STAR network with provenance and separate supporting/challenging tiers; validated dusthana edges; other families owner-gated. The reference 6/8/11 pattern is structural, not independent proof of four professions. |
| C8 discovery | careerExpression/defaultCareerExpressionResolver.ts, careerExpressionRules.ts | Mechanism→expression mapping only, one candidate per matched rule, additive composite rules, grouping matching mechanisms, dedup by type and source set. |
| Identity | careerExpression/careerExpressionUtils.ts | Expression identity uses expression type and source mechanism set. Evidence IDs include mapping rule and source mechanism/evidence IDs. Keep these stable; semantic grouping is not occurrence identity. |
| C8 qualification | careerExpression/careerExpressionCanonicalBuilder.ts, careerExpressionQualificationRules.ts | Separate qualification matrix. No authorized rule per 23 Dec ruling; current C7 candidate lacks producer-supplied resolved mechanismId necessary for QUALIFIED. |
| Orchestration | CareerDomainInterpreterV2.ts | Legacy resolver and adapter precede canonical C8. Canonical C8 feeds C9/B04/P4; C10/C11 still receive legacy expression analysis. Do not replace consumers wholesale. |
| B04 | careerProfession/careerProfessionRules.ts, careerProfessionEngine.ts | Candidate mapping and linkage, D10 processing, C11 D1 gate, later family ranking. Scope separate from C8. |

Review reference observations: C8 candidates in the supplied three historical reports are crisis-management work, isolated-environment work, research work, service work. Candidate qualification and unavailable aggregate direction may coexist. Candidate mapping does not imply capability, assessed skill, employer type, employment arrangement, job title, or event. The reports' duplicated public-service candidates and government-administration mapping belong to FIX-04; the missing C8 stage classification belongs to FIX-09. These are observations, not newly captured goldens.

## 3. Narrow implementation in FIX-03A

Verified code defect: `sourceContinuity` accepted an evidence row referencing a mechanism anywhere in the supplied inventory, even if that mechanism was not declared by the candidate. It also accepted a declared source list with only a subset represented in evidence. Additionally `validateCareerExpressionCanonicalResult` validated the qualification matrix but could return an already-canonical CANDIDATE with missing or invalid source evidence as valid.

Changes:
1. Require every mapping evidence row's mechanism to belong to the expression's declared source list AND resolve in the mechanism inventory.
2. Require every declared source mechanism to have an evidence row with nonempty source evidence IDs that resolve on that mechanism.
3. Apply continuity checks at direct canonical validation for CANDIDATE and QUALIFIED records; preserve existing NOT_APPLICABLE and diagnostic UNRESOLVED semantics. Existing invalid-matrix diagnostics take precedence. Invalid source continuity rebuilds an UNRESOLVED record with UNAVAILABLE direction/strength and empty authorizing rules.
4. Add five focused tests to the existing canonical builder suite: unrelated-but-existing source, partially evidenced multi-source candidate, direct canonical validator with dangling evidence, missing mechanism, valid multi-source output stable under mechanism reorder. No expected registry rewrites.

Non-goals: No new qualification authority; no new fields, IDs, weights, predictions, house semantics, or profession labels. No changes to C6/D10/Dasha/C11, evidence mapper, product/UI, shared Wealth or AI/LA code. Invalid source payload is retained for diagnosis in existing UNRESOLVED records; downstream handling and semantic grouping are separate work. Existing duplicate-expression handling, duplicate mechanism/evidence conflicts, provenance consistency beyond these bidirectional links, stage attribution and base/refinement registry alignment are not certified by this slice. Keep FIX-03 open.

## 4. Next slice: FIX-03B proposal (owner review before code)

- Audit raw mechanism candidates vs adapted refinements and exact provenance roots; distinguish correlation from independent support. Verify all 6/8/11 contributions using actual establishing relationship IDs rather than house labels.
- Define duplicate semantics: same ID with equivalent payload vs conflicting payload, same expression type with distinct source sets, and different expressions that share the same underlying mechanism. Reject conflicting identities instead of first/last-wins; use a stable presentation grouping without changing canonical occurrence IDs. Neither grouping nor counts imply stronger evidence.
- Candidate blocker contract: no registered qualification authority, missing required source, conflicting source, unsupported mapping, unavailable/missing refinement. Keep discovery coverage distinct from qualification availability. Ensure consumers of unresolved candidates do not treat them as established claims. No cross-layer qualification promotion.
- Proposed definitions (presentation vocabulary only, subject to owner confirmation): research = investigation/analysis function; crisis management = responding to disruption function; service work = service/execution function, not salaried employment or public sector; isolated environment = work context, not government employment nor remote/foreign employment by itself. Different dimensions can coexist.
- Tests: conflicting inputs independent of order; same ID equivalent duplicate; same ID conflict; distinct roots; sibling preservation; candidate/qualification status and reasons; actual multi-source product path; B04/C9/P4 consumers; source-ID and frozen baseline invariants.
- Qualification policy decision (FIX-03C only after approval): leave the registry empty until owner supplies/approves durable source authority, resolved mechanism contract, specific positive/negative criteria, direction/strength methodology, conflict policy and evidence requirements. Existing mapping rules are not authorizing rules. No generic dignity or house-count proxy. If no approved methodology, release accurate candidate-only output.

## 5. Remaining PR sequence

| PR | Implementation focus | Acceptance and owner decision |
|---|---|---|
| 03B/03C | Expression integrity, semantic taxonomy, consumer continuity, then qualified expression rules only if certified | Stable provenance/noninflating grouping; approved rule source and explicit criteria for each enabled qualification; otherwise CANDIDATE/UNRESOLVED. |
| 04 | B04 family mapping and ranking | Separate retained, actually D10-qualified, local eligible, global promoted and unique ranked counts; remove/constrain unsupported sector mappings after owner decision; keep mixed D1 gate until alternative approved. |
| 05 | D10 same-expression qualification | Aggregate vs per-expression strength/direction/effect; missing D10 unavailable; no creation of D1 expression; only approved links. |
| 06 | C9 level and hierarchy classification | MD/AD/PD preserved. Existing shared hierarchy's unresolved combinations stay NOT_ASSESSED until composition policy is approved; explicit missing input vs no activation vs contradiction; Wealth unchanged. |
| 07 | Natal pathway vs B02/B05 outcomes | Work function != employment arrangement; dedicated approved natal evidence under additive contract, no outcome or practical suitability inference. |
| 08 | Sustainability, generic timing and event registry | Diagnose P2-09B input/link filtering before changing windows; explicit unavailable continuity method; each specific event off until independently approved. |
| 09 | C11, P4, evidence/narrative consistency | Scope-specific coverage; no confidence cap changes without approved evidence; clarify C8/C10 stage ownership, grouped manifestations and template completeness; revisit outstanding FIX-02 themes/ledger; project one authoritative C11; version external contracts if necessary. |
| 10 | Insights, Detailed, Technical, report UX | Common labels, localized dates and evidence refs, no duplicate families, safe text, accessible UI and print; verify live screens and exported PDFs. |
| 11 | Regression/release certification | Real production fixtures, manual private JSON before/after, cross-view consistency, snapshot/export/AI validator integration, no unexplained changes; owner sign-off. |

Every PR must use the latest merged main, disclose actual execution, preserve IDs/AI architecture and document any approved baseline difference. This is a sequence of software/interpretive-framework validation, not evidence of predictive accuracy.

## 6. Manual verification (owner; nothing executed in this PR)

From repository root after checking out the draft branch:

```powershell
git fetch origin
git switch --track origin/feat/career-fix-03a-expression-source-integrity
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerExpression
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerDasha src/domain/career/careerProfession src/domain/career/careerInterpretation
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
```

Use `git switch feat/career-fix-03a-expression-source-integrity` if the local branch already exists. Do not refresh baseline values just to make tests pass. If any normal production candidate changes to UNRESOLVED, inspect its base/refinement source inventory and provenance before deciding whether it is a legitimate fail-closed correction or a source registration defect. Manually recapture the private reference chart as per FIX-01 with remote AI disabled. Do not commit private captures.

Merge only after owner verification; no methodology approvals are implicit in this PR.
