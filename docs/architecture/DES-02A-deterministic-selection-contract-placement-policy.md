# DES-02A — Deterministic Selection Contract Placement Policy

> **Architecture decision record / design-only workstream.** This document does not implement the proposed selector, change `ExplanationContext`, change persistence, or modify production source, tests, fixtures, configs, manifests, or lockfiles. All contract shapes below are **PROPOSED — NOT IMPLEMENTED** unless explicitly identified as current behavior.

## 1. Executive Summary

DES-01 established that evidence selection is already implicit in `buildExplanationContext`: accepted candidates are ordered at `src/ai/context/buildExplanationContext.ts:127`, non-PRIMARY candidates are truncated at `maxSupplementalEvidence` (default 60) at lines 131-137, and only retained findings can participate in relationship and rule construction at lines 138-179. A selector placed after `ExplanationContext` therefore cannot recover evidence omitted by that upstream stage.

DES-02A evaluates a standalone deterministic selection contract and three possible insertion points:

- **A — before `buildExplanationContext`**, after `AiContext` construction.
- **B — inside graph construction, before the supplemental cap**, after eligibility/conflict admission but before truncation and dependency emission.
- **C — after `ExplanationContext`, before `buildClaimCatalog`**.

DES-02A's conditional recommendation is **B as the placement hypothesis to validate**, provided selection remains a pure, side-effect-free internal operation and does not silently override eligibility, canonical authority, or capacity rules. Option C is not viable as the sole selection point unless it is proven per task that upstream omissions cannot invalidate the targeted explanation package. Option A remains a fallback if the required provenance cannot be carried into the graph-construction boundary without expanding the AI-facing contract.

This is a **proposed placement decision pending DES-02B/DES-02C evidence**, not approval to implement.

## 2. Scope, Method, and Revision Record

### 2.1 Revision under design

| Item | Value |
|---|---|
| Repository | `bhumanyu/coreAsstroG3` |
| Branch | `main` |
| HEAD commit inspected | `08b69de29bd8920b8bc98380614ec65dfa587398` |
| `git status` at inspection | `## main...origin/main`; no working-tree changes reported |
| DES-01 revision cited | `docs/architecture/DES-01-deterministic-evidence-selection-audit.md` at the same HEAD |

All source line numbers below cite the checked-out revision above. DES-01 line numbers cite the revised audit at commit `96ca404d549c81be1952a6dae4c208fccd83b318`.

**Revision pass at HEAD `08b69de29bd8920b8bc98380614ec65dfa587398`:** this document was revised to incorporate five review findings — (1) the Option B candidate-representation ordering constraint (§4.2), (2) separation of task relevance from evidence strength (§5.1, §5.4, §7), (3) the four-category typed dependency policy (§5.3, §7), (4) the single-owner rule for the 60-item supplemental cap (§7 row 12), and (5) the three-valued selection outcome (§5.2, §5.3, §5.5, §8.6). Traceability is recorded in §10.3.

### 2.2 Method and labels

- Read-only inspection of the production AI context, graph, validation, catalog, provider, policy, and governance paths listed in §2.3.
- Findings are labeled **Observed** when directly present in source, **Inferred** when reasoned from observed behavior, **Proposed** when recommended but not implemented, and **Unknown** when evidence is insufficient.
- No new astrology rule, scoring formula, ranking authority, or persistence requirement is asserted by this document.

### 2.3 Files inspected

Primary files inspected for this design:

- `docs/architecture/DES-01-deterministic-evidence-selection-audit.md`
- `src/ai/context/buildExplanationContext.ts`
- `src/ai/context/evidenceOwnership.ts`
- `src/ai/context/selectedPeriodEvidenceHelper.ts`
- `src/ai/context/aiContextFactory.ts`
- `src/ai/types/aiRequestTypes.ts`
- `src/ai/types/aiContextTypes.ts`
- `src/ai/types/explanationContextTypes.ts`
- `src/ai/types/ai03Task.ts`
- `src/ai/types/aiTypes.ts`
- `src/ai/policy/aiAssistantTaskPolicy.ts`
- `src/ai/product/aiExplanationTasks.ts`
- `src/ai/product/aiExplanationService.ts`
- `src/ai/product/aiExplanationTypes.ts`
- `src/ai/providers/local/localVedicRulesEngine.ts`
- `src/ai/providers/local/utils/evidenceScorer.ts`
- `src/ai/providers/local/utils/evidenceSelector.ts`
- `src/ai/validation/validateAi02Claims.ts`
- `src/ai/validation/ai02ClaimTypes.ts`
- `src/ai/providers/openai/mapAi03ClaimResponse.ts`
- `src/ai/api/createAiRequest.ts`
- `server/src/ai/claimCatalog.ts`
- `server/src/ai/realExplanationService.ts`
- `server/src/governance/governanceService.ts`
- `src/domain/interpretation/DomainEvidence.ts`
- `src/domain/interpretation/DomainInterpretationAiProjection.ts`
- `src/domain/reasoning/reasoningTypes.ts`
- `src/domain/reasoning/reasoningWeights.ts`
- `src/domain/reasoning/reasoningHierarchy.ts`
- `src/domain/careerWealth/reasoningTrace/reasoningTraceCompleteness.ts`
- `src/domain/synthesis/domainSynthesisTypes.ts`

### 2.4 Task-type note

The repository defines `AiTask` as the eight-value task union at `src/ai/types/aiRequestTypes.ts:5-13`. No exported `AiAssistantTask` type was found. `AiAssistantRequestedMode` is a request mode (`AUTO | OFF | ENFORCE`), not a task type, at `src/ai/policy/aiAssistantTaskPolicy.ts:4-5`. The AI-03 server task subset is defined separately at `src/ai/types/ai03Task.ts:2-5`.

## 3. Task-Policy Matrix

The matrix below records the **current deterministic boundaries** relevant to selection. The expected canonical-source map is `buildExplanationContext.ts:39-48`; canonical selection itself is at lines 24-29. "Permitted owners" means the owner values that can pass `classifyEvidenceOwnership` for a task; it does not mean every owner must be present. `classifyEvidenceOwnership` still requires each candidate to resolve to exactly one permitted owner and rejects missing or ambiguous ownership at `src/ai/context/evidenceOwnership.ts:81-99`.

| `AiTask` | Canonical conclusion source | Permitted evidence owner scope | Selected-period evidence | Assessment findings that may be produced | Execution/validation boundary |
|---|---|---|---|---|---|
| `CAREER_ANALYSIS` | `context.career.canonicalC11`, emitted as `sourceModule: 'C11'` — `buildExplanationContext.ts:24-28`, expected source at lines 39-43 | `CAREER` only — scope map `evidenceOwnership.ts:9-20`, classification `evidenceOwnership.ts:85-98` | Not merged; candidates are `context.evidence` only unless task is `SELECTED_PERIOD_ANALYSIS` — `buildExplanationContext.ts:91-92` | `CAREER` assessment only; C11 assessment preferred at lines 74, domain-interpretation fallback at lines 76-78 | `ENFORCE` / AI-02 — `aiAssistantTaskPolicy.ts:31-35,57`; allowed AI-03 task — `ai03Task.ts:2-5` |
| `WEALTH_ANALYSIS` | `context.wealth.finalSynthesis`, emitted as `sourceModule: 'CW-05'` — `buildExplanationContext.ts:25-27`, expected source at lines 39-43 | `WEALTH` only — same ownership mechanism | Not merged | `WEALTH` assessment only; CW-05 assessment preferred at line 75, domain-interpretation fallback at lines 76-78 | `ENFORCE` / AI-02; allowed AI-03 task |
| `CHART_SYNTHESIS` | `context.lifeAnalysis`, emitted as `sourceModule: 'LIFE_ANALYSIS'` — `buildExplanationContext.ts:27`, expected source at lines 39-48 | `MULTI_DOMAIN`: each candidate must still have exactly one owner, but `CAREER`, `WEALTH`, `LIFE_THEME`, and `DASHA` are in scope — `evidenceOwnership.ts:9-20,85-98` | Not merged | Potentially `CAREER`, `WEALTH`, per-theme `LIFE_THEME`, and `DASHA` assessments — `buildExplanationContext.ts:68-90` | `ENFORCE` / AI-02; allowed AI-03 task |
| `LIFE_ANALYSIS_EXPLANATION` | `context.lifeAnalysis`, `sourceModule: 'LIFE_ANALYSIS'` — same canonical branch | `MULTI_DOMAIN`, same as `CHART_SYNTHESIS` | Not merged | Same multi-owner assessment set | `ENFORCE` / AI-02; allowed AI-03 task |
| `DASHA_ANALYSIS` | None defined; emits `CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK` — `buildExplanationContext.ts:44,58-63` | `MULTI_DOMAIN`; comment at `evidenceOwnership.ts:13-15` says Dasha/Life Theme explanations may cite natal Career/Wealth evidence as well as their own evidence | Not merged | Potentially all four assessment owners if present | `LOCAL_LEGACY`, claim validation `OFF` by default — `aiAssistantTaskPolicy.ts:36,57`; not an AI-03 task |
| `LIFE_THEME_ANALYSIS` | None defined | `MULTI_DOMAIN` | Not merged | Potentially all four assessment owners; `LIFE_THEME` assessments are per theme at `buildExplanationContext.ts:79-87` | `LOCAL_LEGACY`; not an AI-03 task |
| `SELECTED_PERIOD_ANALYSIS` | None defined | `MULTI_DOMAIN` | **Yes**: candidates are `[...selectedPeriod.availableEvidence, ...context.evidence]` — `buildExplanationContext.ts:91-92`; ownership is augmented from selected-period references at `evidenceOwnership.ts:58-72` | Potentially all four assessment owners | `LOCAL_LEGACY`; not an AI-03 task. Period references require exactly one matching non-`RULE` reference and matching occurrence `evidenceId` — `buildExplanationContext.ts:155-167,211-223` |
| `GENERAL_QUERY` | None defined | `EXPLICIT_OWNER`: any one explicitly owned `CAREER`, `WEALTH`, `LIFE_THEME`, or `DASHA` candidate is allowed; missing/ambiguous owners still fail — `evidenceOwnership.ts:19,85-98` | Not merged | Potentially all four assessment owners if present | `LOCAL_LEGACY`; not an AI-03 task |

### 3.1 Matrix notes

- Canonical conclusions are task-gated, not universal. Tasks without a defined source emit `CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK` (`buildExplanationContext.ts:58-63`; tests at `src/ai/context/__tests__/buildExplanationContext.test.ts:195-213`).
- A missing expected canonical source emits `MISSING_CANONICAL_CONCLUSION` for the four canonical-bearing tasks (`buildExplanationContext.ts:57-63`).
- The server catalog makes a canonical claim mandatory only when `context.canonicalConclusion` exists: `canonicalOmitted` is set only for a non-null canonical that failed admission, and `translate` requires the canonical alias when present — `server/src/ai/claimCatalog.ts:29-34,53-56`; pre-dispatch rejection is at `server/src/ai/realExplanationService.ts:242-244`. Whether a null canonical on an enforced task should be a selection failure is a DES-02 policy question, not current contract.
- `SELECTED_PERIOD_ANALYSIS` has the richest evidence namespace and polarity rules, but the default assistant policy does not create an `ExplanationContext` for `LOCAL_LEGACY` tasks: `explanationContextOptions` are emitted only for `ENFORCE` tasks with recorded provenance — `aiAssistantTaskPolicy.ts:51-62`. Direct callers/tests can still invoke `buildExplanationContext` explicitly.
- The UI task list exposes six task options and omits `LIFE_ANALYSIS_EXPLANATION` and `GENERAL_QUERY` — `src/ai/product/aiExplanationTasks.ts:9-47`; the type-level task union still contains all eight values.

## 4. Placement Analysis

### 4.1 Option A — before `buildExplanationContext`

**Candidate insertion point (Observed):** after `buildProductAiContext` and before `buildExplanationContext`.

- Client path: `buildProductAiContext` at `src/ai/product/aiExplanationService.ts:149-156`; `buildExplanationContext` at line 201.
- Server path: `buildProductAiContext` at `server/src/ai/realExplanationService.ts:214-218`; `buildExplanationContext` at lines 220-227; `buildClaimCatalog` at line 229.

**Advantages**

- The selector sees the complete candidate pool before the implicit 60-item supplemental truncation at `buildExplanationContext.ts:52-53,127-137`.
- It can join `AiContext.domainInterpretations[].evidence`, whose projection retains `id`, `identityKey`, `sourceRecordId`, `relatedEvidenceIds`, `rootEvidenceIds`, `source`, `timing`, `statement`, `sourceType`, `role`, `polarity`, `strength`, `ruleId`, and `dimension` — `src/domain/interpretation/DomainInterpretationAiProjection.ts:17-24,259-279`.
- Canonical projections, selected-period references, life themes, Dasha facts, and unified `context.evidence` are already present in `AiContext` — `src/ai/types/aiContextTypes.ts:1041-1071`.

**Risks**

- `AiContext` is still a projection, not the full domain model. `projectDomainEvidenceToAi` returns a reduced `AiEvidence` object and omits `relatedEvidenceIds`, `rootEvidenceIds`, `provenance`, and `sourceRecordId` — `src/ai/context/aiContextFactory.ts:1504-1624`. Selected-period `availableEvidence` is likewise projected through `projectDomainEvidenceToAi` at `aiContextFactory.ts:325-367`, so raw selected-period `DomainEvidence` provenance is not retained in `AiContext`.
- To affect graph membership, the selector would need either to pre-filter `AiContext` or to pass a selection result into `buildExplanationContext`. Both are invasive: pre-filtering can remove evidence needed for assessments, ownership diagnostics, canonical cross-checks, or referential integrity; changing the builder signature changes the graph-construction contract.
- The selector would need to reproduce or share ownership, duplicate/conflict, canonical-source, assessment-linkage, selected-period-reference, and rule-linkage semantics currently concentrated in `buildExplanationContext.ts:57-210` and `evidenceOwnership.ts:22-99`. Duplication risks divergence; sharing internals risks coupling selection policy to graph construction.

**Upstream-truncation effect:** avoids the `maxSupplementalEvidence` truncation, but only for candidates present in `AiContext`. It does not by itself solve provenance loss for unified `AiEvidence` or selected-period `availableEvidence`.

### 4.2 Option B — inside graph construction, before the 60-item cap

**Candidate insertion point (Observed):** inside `buildExplanationContext`, after candidate grouping, ownership classification, and same-ID conflict handling (`buildExplanationContext.ts:93-125`) and after the deterministic `accepted.sort` at line 127, but before the supplemental truncation loop at lines 131-137 and before finding/relationship/rule materialization at lines 138-179.

**Advantages**

- The selector operates on post-eligibility candidates: ownership has already been resolved through `buildDomainEvidenceOwners` and `classifyEvidenceOwnership` (`buildExplanationContext.ts:64-65,116-125`; `evidenceOwnership.ts:81-99`), and same-ID content conflicts have already been diagnosed and excluded (`buildExplanationContext.ts:109-115`).
- It sits before the point where non-PRIMARY evidence is irreversibly omitted, so it can replace or parameterize the implicit cap rather than merely observe its diagnostics.
- It can coordinate admission with later dependency construction because relationships and rules are emitted only from retained findings (`buildExplanationContext.ts:142-179`). A pure selector result could tell graph construction which candidates to retain without the selector itself constructing graph nodes.
- Canonical conclusion handling remains separate at `buildExplanationContext.ts:24-29,57-63`, preserving canonical authority as an anchor rather than a rankable candidate.

**Risks**

- Placement inside `buildExplanationContext` can mix selection policy with graph construction. The design must keep the selector a pure internal function/module invoked by the builder, not embed ranking or omission policy throughout the builder.
- At the proposed point, finding IDs have not yet been minted (`buildExplanationContext.ts:138`), and selected-period polarity/reference validation occurs during finding emission (`buildExplanationContext.ts:155-167`) and `selectedPeriodReferences` construction (`buildExplanationContext.ts:211-223`). Dependency-sufficient selection for `SELECTED_PERIOD_ANALYSIS` may require candidate metadata or a second lookahead pass.
- Rule links are currently derived only from retained `ruleId` values (`buildExplanationContext.ts:170-179`). A selector that admits a rule-bearing candidate must preserve the invariant that rule records never reference omitted findings.
- Capacity inputs currently known to `buildExplanationContext` are `ruleVersion`, `interpretationPolicyVersion`, and `maxSupplementalEvidence` (`buildExplanationContext.ts:7-13,50-53`). Catalog limits (`MAX_CHOICES`, `MAX_SELECTED_CLAIMS`, `MAX_BYTES`, statement byte cap) live in `server/src/ai/claimCatalog.ts:5-7,17-27` and are not currently inputs to graph construction. A selector inside the graph boundary needs an explicit capacity contract or must remain scoped to graph admission only.

**Ordering constraint at the proposed insertion point (Observed):** at `buildExplanationContext.ts:127-137`, the Option B boundary sits at a point where (a) evidence candidates have already been grouped, ownership-classified, and admitted or excluded (`buildExplanationContext.ts:93-125`); (b) conflicting duplicate IDs have already been diagnosed and excluded (lines 109-115); (c) final graph finding IDs have NOT yet been minted for evidence — `finding:evidence:...` IDs are assigned only during the retention loop at line 138 (assessment finding IDs are minted earlier, at lines 70-84); (d) selected-period reference validation and polarity resolution happen later, during finding emission at lines 155-167 and `selectedPeriodReferences` construction at lines 211-223; and (e) `ExplanationRelationship` records (line 168) and rule records (lines 172-179) are materialized only after evidence retention is decided. Consequently the selector cannot operate on final graph nodes; it requires a well-defined intermediate candidate representation that preserves everything later graph construction requires — candidate identity, resolved owner, PRIMARY flag, task, selected-period reference inputs, rule-bearing `ruleId`, and the ordering inputs consumed by the `accepted.sort` at line 127.

**Unresolved design question (DES-02B):** how will the selector identify candidate relationship and rule dependencies before graph node IDs and relationship records are materialized? At the insertion point there is no `ExplanationFinding.id` for evidence candidates, no `relationships` array, and no `rules` array. Dependency identification must therefore work on candidate-level identifiers (occurrence `id`/`identityKey`, `ruleId`, selected-period reference fields) or on an enrichment map supplied by the builder; the exact mechanism is unresolved.

**Hard constraint:** the selector must NOT reconstruct dependency logic independently of the existing graph-building code. Dependency materialization — assessment-link resolution (`buildExplanationContext.ts:140-154`), selected-period polarity/reference validation (lines 155-167, 211-223), relationship emission (line 168), and rule-link construction (lines 170-179) — must remain owned by the existing graph-construction path. The selector may consume dependency information or request it through a defined interface, but it must not duplicate or fork that logic; an independent reimplementation would recreate the implicit-selection divergence DES-01 documented.

**Upstream-truncation effect:** directly addresses the truncation because it runs before lines 131-137. It does not recover candidates already excluded for ownership or duplicate conflicts; those remain eligibility outcomes, not selection-ranking outcomes.

### 4.3 Option C — after `ExplanationContext`, before `buildClaimCatalog`

**Candidate insertion point (Observed):** server path after `buildExplanationContext` returns the deep-frozen graph and before `buildClaimCatalog(graph)` — `server/src/ai/realExplanationService.ts:220-229`.

**Advantages**

- Smallest integration surface: the selector consumes the authoritative `ExplanationContext` shape (`src/ai/types/explanationContextTypes.ts:46-59`) and does not require changes to `AiContext` construction or `buildExplanationContext`.
- It sees canonical conclusion, findings, relationships, rules, selected-period references, constraints, and diagnostics in one immutable object.
- It can optimize or reorder catalog admission without touching domain projections.

**Risks / irreversibility**

- It cannot recover candidates omitted before graph materialization. Truncated non-PRIMARY evidence is represented only by `SUPPLEMENTAL_EVIDENCE_TRUNCATED` diagnostics and exclusion reasons (`buildExplanationContext.ts:133-136`; `explanationContextTypes.ts:37-45`), not by selectable payloads.
- It cannot reconstruct relationships or rules that were never emitted because their endpoint findings were truncated (`buildExplanationContext.ts:142-179`).
- `buildClaimCatalog` already performs bounded admission with per-candidate AI-02 validation, choice/byte limits, canonical-first insertion, and aggregate omission accounting (`server/src/ai/claimCatalog.ts:5-7,12-50`). A post-graph selector would create a second admission layer unless it explicitly replaces or feeds that layer.
- It sees only the AI-03 server path for four tasks (`ai03Task.ts:2-5`; `realExplanationService.ts:39-49`), so it cannot be the universal selection point for `DASHA_ANALYSIS`, `LIFE_THEME_ANALYSIS`, `SELECTED_PERIOD_ANALYSIS`, or `GENERAL_QUERY` unless those tasks are brought under the same boundary.

**Viability condition:** option C is viable only if, for every targeted task, upstream omissions are proven not to invalidate the required explanation package — for example, all task-relevant candidates are known to fit within the supplemental cap, or omitted candidates are proven irrelevant to canonical, assessment, relationship, rule, and selected-period sufficiency. No such proof exists today. DES-01 records the 60-item cap as implicit selection and warns that downstream ordering cannot recover omitted evidence (`DES-01-deterministic-evidence-selection-audit.md:123,136-140`).

### 4.4 Placement evaluation

| Placement | Information available | Upstream omissions | Integration cost | Main risk |
|---|---|---|---|---|
| A — before graph | Full `AiContext`, including richer `domainInterpretations[].evidence`; still not full domain provenance for all namespaces | Avoids supplemental cap; still subject to `AiContext` projection losses | High — must feed selection into graph construction or filter context | Duplicates graph eligibility semantics; coupling to `AiContext`/domain structures |
| B — inside graph before cap | Post-eligibility `AiEvidence` candidates, owner, PRIMARY flag, task, selected-period candidate namespace | Avoids supplemental cap; ownership/conflict exclusions remain | Medium — requires pure selector boundary inside or alongside builder | Mixing selection policy with graph construction; capacity contract not currently local |
| C — after graph | Immutable `ExplanationContext` only | Cannot recover supplemental/eligibility omissions | Low — server-only catalog boundary | Insufficient information for guaranteed task sufficiency; second admission layer |

**DES-02A recommendation:** validate **B** as the preferred placement hypothesis because it is the latest point that still sees pre-truncation candidates while operating after eligibility/conflict admission. This recommendation is conditional on DES-02B proving that a pure selector can be invoked without changing `ExplanationContext` semantics or persistence, and on DES-02C proving that the approved boundary preserves AI-02/AI-03 and governance. If B cannot carry the minimum candidate information in §6 without expanding the AI-facing contract, **A** becomes the fallback. **C** should be treated only as a possible catalog-admission optimization after per-task sufficiency is proven.

## 5. Minimum Selection Contract — PROPOSED, NOT IMPLEMENTED

### 5.1 Contract intent

The proposed contract is an internal, deterministic, side-effect-free selection model. It does not change `ExplanationContext`, `AiEvidence`, persistence, provider protocols, or governance. Its purpose is to make ranking, dependency sufficiency, capacity, provenance, and omission reasons explicit before any provider-visible catalog is built.

The contract must preserve these distinct concepts. Items 1-5 are the five selection axes and must remain separate; they must NOT be combined into an invented numerical score (§5.4):

1. **Eligibility** — whether a candidate may enter the task-scoped graph at all (ownership, conflict policy, canonical authority, task scope).
2. **Task relevance** — whether an eligible candidate is useful for the requested task under existing deterministic projections. This is distinct from evidence strength: a strong evidence item can be irrelevant to the requested explanation.
3. **Existing evidence strength** — the candidate's existing deterministic strength/priority/dimension fields, carried as data. Strength is not recomputed into relevance and is not a task-relevance signal by itself.
4. **Dependency sufficiency** — whether selected relationships/rules have the endpoint or associated findings required for a useful package, under the four-category dependency policy in §7.
5. **Capacity priority** — how candidates compete for bounded capacity (catalog choices, selected-claim count, serialized byte budget, per-statement byte cap, and any graph supplemental limit) once eligibility, relevance, dependency, and strength are known.
6. **Provenance** — enough identity/source/rule/version information to explain why a candidate was eligible or omitted.
7. **Omission reason** — a typed reason for every non-selected candidate; omissions must not be silent.

### 5.2 Illustrative contract shape

The following shape is illustrative only and is **PROPOSED — NOT IMPLEMENTED**:

```ts
// PROPOSED — NOT IMPLEMENTED
type SelectionCandidateKind =
  | 'CANONICAL'
  | 'ASSESSMENT'
  | 'EVIDENCE'
  | 'RELATIONSHIP'
  | 'RULE';

interface SelectionCandidate {
  readonly candidateId: string;          // internal stable ID, not a provider alias
  readonly kind: SelectionCandidateKind;
  readonly task: AiTask;
  readonly eligibility: 'ELIGIBLE' | 'INELIGIBLE';
  readonly eligibilityReasons?: readonly string[];
  readonly relevance?: 'REQUIRED' | 'RELEVANT' | 'UNKNOWN';
  readonly strength?: AiEvidence['strength']; // existing field carried verbatim; NOT a relevance score
  readonly dependencyIds?: readonly string[];
  readonly provenance?: Readonly<Record<string, string | readonly string[]>>;
}

interface SelectionCapacity {
  readonly maxSupplementalEvidence?: number;
  readonly maxCatalogChoices?: number;    // current catalog value: 80
  readonly maxSelectedClaims?: number;    // current catalog value: 24
  readonly maxCatalogBytes?: number;      // current catalog value: 12 * 1024
  readonly maxStatementBytes?: number;    // current catalog value: 2048
}

interface SelectionPolicy {
  readonly policyVersion: string;
  readonly ranking: 'TASK_POLICY_V1';     // placeholder; semantics must be defined per task
  readonly dependencyClosure: 'REQUIRED_FOR_ADMISSION' | 'REQUIRED_FOR_PACKAGE' | 'DEFERRED';
  readonly omissionPolicy: 'EXPLICIT_TYPED_OMISSIONS';
}

interface SelectionRequest {
  readonly task: AiTask;
  readonly candidates: readonly SelectionCandidate[];
  readonly capacity: SelectionCapacity;
  readonly policy: SelectionPolicy;
}

interface SelectionOmission {
  readonly candidateId: string;
  readonly reason:
    | 'INELIGIBLE_OWNER'
    | 'OWNER_AMBIGUOUS'
    | 'TASK_SCOPE_MISMATCH'
    | 'DUPLICATE_EVIDENCE_CONFLICT'
    | 'NOT_TASK_RELEVANT'
    | 'RELEVANCE_UNKNOWN'
    | 'DEPENDENCY_UNSATISFIED'
    | 'CAPACITY_CHOICE_LIMIT'
    | 'CAPACITY_SELECTED_CLAIM_LIMIT'
    | 'CAPACITY_BYTE_LIMIT'
    | 'CAPACITY_STATEMENT_LIMIT'
    | 'SUPPLEMENTAL_EVIDENCE_TRUNCATED'
    | 'CANONICAL_REQUIRED';
  readonly detail?: string;
}

interface SelectionDiagnostic {
  readonly code: string;
  readonly candidateId?: string;
  readonly relatedCandidateIds?: readonly string[];
  readonly detail?: string;
}

interface SelectionResult {
  readonly outcome: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT'; // PROPOSED; exact TS representation deferred to DES-02B (§5.5)
  readonly selectedIds: readonly string[];
  readonly omissions: readonly SelectionOmission[];
  readonly diagnostics: readonly SelectionDiagnostic[];
}
```

The exact field names may change in DES-02B; the required distinctions may not.

### 5.3 Contract rules

- **Deterministic:** identical `SelectionRequest` inputs must produce identical `selectedIds`, `omissions`, and `diagnostics` ordering. Ties require a documented stable tie-break; no wall-clock, randomness, provider output, or mutable global state.
- **Side-effect-free:** the selector must not mutate `AiContext`, `ExplanationContext`, domain objects, governance state, or persistence. It must not call a provider.
- **Eligibility before ranking:** ranking may order eligible candidates but must never convert an ineligible candidate into a selected one.
- **Canonical authority before ranking:** a canonical conclusion is an authority anchor, not a scoreable evidence item. If canonical authority is required by task policy and cannot be represented within capacity, the result must expose an explicit omission/diagnostic or insufficiency outcome; it must not be silently dropped or outranked by supplemental evidence.
- **Dependencies before optional capacity:** any candidate declared dependency-sufficient must have its dependencies selected first or produce a typed omission. The exact closure policy remains open in §9.
- **Omissions are first-class:** every candidate not selected must have exactly one primary omission reason, with additional diagnostics allowed. Aggregate counts alone are insufficient for DES-02 diagnostics.
- **No silent dedup/conflict merging:** conflicting identities or duplicate IDs must remain distinct diagnostic outcomes unless an existing boundary-specific dedup policy has already resolved them before the selector sees the candidate.
- **No invented composite score:** eligibility, task relevance, existing evidence strength, dependency sufficiency, and capacity priority are separate axes (§5.1, §5.4). The selector must not collapse them into a single invented numerical score; any deterministic ordering must be a documented policy over the separate axes.
- **Typed dependency categories, not binary mandatory/optional:** every dependency is classified REQUIRED, CONDITIONAL, OPTIONAL, or UNKNOWN per §7. Transitive closure is NOT implemented automatically.
- **Three-valued outcome:** `SelectionResult.outcome` distinguishes COMPLETE, PARTIAL, and INSUFFICIENT (§5.5). INSUFFICIENT must never be silently downgraded to PARTIAL.

### 5.4 Task relevance is distinct from strength — PROPOSED

**Observed:** `AiEvidence` carries `strength`, `priority`, `dimension`, `source`, `effect`, and related ordering fields (`src/ai/types/aiContextTypes.ts:859-885`), and `buildExplanationContext` sorts accepted candidates by PRIMARY flag, then strength rank, then id (`buildExplanationContext.ts:15,127`). None of these fields encode task relevance. Strength/priority fields are NOT task relevance: a strong evidence item can be irrelevant to the requested explanation.

Per-task relevance needs, enumerated only from existing deterministic projections:

| Task | Relevance basis required |
|---|---|
| `CAREER_ANALYSIS` | Career promise and qualification evidence — CAREER-owned candidates bearing on the C11 canonical conclusion and its career assessment (`buildExplanationContext.ts:24-28,74`; owner scope `evidenceOwnership.ts:9-20`). |
| `WEALTH_ANALYSIS` | Wealth-specific evidence — WEALTH-owned candidates bearing on the CW-05 `finalSynthesis` assessment (`buildExplanationContext.ts:25,75`). |
| `DASHA_ANALYSIS` | Activation/timing relevance — DASHA-owned candidates and timing facts relevant to the requested dasha interpretation (`buildExplanationContext.ts:88-90`; dasha facts `aiContextTypes.ts:1052-1053`). |
| `SELECTED_PERIOD_ANALYSIS` | Exact period linkage and polarity — candidates must resolve to exactly one matching selected-period `EVIDENCE` reference with matching occurrence `evidenceId`; `classification`/`polarity` determines effect (`buildExplanationContext.ts:91-92,155-167,211-223`). |
| `CHART_SYNTHESIS` | Multiple evidence owners — `MULTI_DOMAIN` scope admits CAREER, WEALTH, LIFE_THEME, and DASHA owners (`evidenceOwnership.ts:9-20`); relevance must be established per owner/assessment target without collapsing owners into one score (`buildExplanationContext.ts:68-90`). |

`LIFE_ANALYSIS_EXPLANATION`, `LIFE_THEME_ANALYSIS`, and `GENERAL_QUERY` follow the same `MULTI_DOMAIN`/`EXPLICIT_OWNER` scope rules (`evidenceOwnership.ts:9-20,85-98`); their per-candidate relevance bases remain task-policy questions for DES-02B. Where no deterministic relevance basis exists, the candidate must be `UNKNOWN`/unranked rather than assigned invented astrology semantics (consistent with §7 row 2).

### 5.5 Three-valued selection outcome — PROPOSED

In addition to `selectedIds`, `omissions`, and `diagnostics`, `SelectionResult` must carry a three-valued `outcome`:

- **Complete** — all mandatory claims and dependencies fit within capacity (24 selected claims / 80 catalog choices / 12 KiB serialized catalog, per `server/src/ai/claimCatalog.ts:5-7,17-27,53-65`).
- **Partial** — a valid package was selected, but optional eligible evidence was omitted; every omission carries a typed reason.
- **Insufficient** — mandatory claims or dependencies cannot fit within the capacity limits; the package cannot satisfy task sufficiency.

An **Insufficient** outcome must NOT be silently downgraded to Partial: a package missing a mandatory claim or dependency is not a valid-but-incomplete package. The exact TypeScript representation (enum vs. discriminated union vs. derived field) is deferred to DES-02B; the three-valued distinction itself is required. All interfaces in §5 remain **PROPOSED — NOT IMPLEMENTED**.

## 6. Candidate Sufficiency Analysis

### 6.1 Minimum per-candidate information

The minimum information below is what DES-02A believes a deterministic selector needs to distinguish eligibility, relevance, dependency sufficiency, capacity, provenance, and omission reason. "Present today" means present in `AiContext`, `ExplanationContext`, or `AiEvidence` at the inspected revision; "internal model" means it should be carried by the selection layer without necessarily expanding the AI-facing contract.

| Information | Why selection needs it | Authoritative/current source | Present in `AiContext`/`ExplanationContext`/`AiEvidence`? | DES-02 handling |
|---|---|---|---|---|
| Candidate identity | Stable selection, omission, and dependency references | `AiEvidence.id` — `src/ai/types/aiContextTypes.ts:859-860`; finding IDs minted at `buildExplanationContext.ts:138`; finding ID types at `explanationContextTypes.ts:15-19` | Yes | Use occurrence/finding identity; provider aliases remain catalog-local (`claimCatalog.ts:17-27,58-64`) |
| Semantic identity | Distinguish occurrence identity from semantic identity for dedup/trace joins | `AiEvidence.identityKey` — `aiContextTypes.ts:868`; `DomainEvidence.identityKey` — `src/domain/interpretation/DomainEvidence.ts:73`; namespace rules at `DomainEvidence.ts:147-173` | Yes when projected | Carry optional `identityKey`; never substitute it for occurrence ID |
| Owner | Task eligibility and assessment linkage | `classifyEvidenceOwnership` / `buildDomainEvidenceOwners` — `evidenceOwnership.ts:22-99`; finding `owner` — `explanationContextTypes.ts:17-19` | Yes on `ExplanationFinding.owner`; not on raw `AiEvidence` | Internal candidate must carry resolved owner or owner-resolution inputs |
| Strength / priority / dimension / source / effect | Current deterministic ordering and task-relevance inputs | `AiEvidence` fields — `aiContextTypes.ts:859-885`; current graph ordering — `buildExplanationContext.ts:15,127`; scorer — `evidenceScorer.ts:25-57` | Yes | Carry raw fields; do not treat any one ordering as universal authority |
| Task relevance source | Determine whether evidence is relevant without inventing astrology rules | Task scope — `evidenceOwnership.ts:9-20`; canonical membership varies by sourceModule — C11 `aiContextTypes.ts:554-558`, CW-05 `aiContextTypes.ts:480-481`, LIFE_ANALYSIS `aiContextTypes.ts:58-68` + `src/domain/synthesis/domainSynthesisTypes.ts:96-113`; selected-period refs — `aiContextTypes.ts:991-1003`; domain occurrence/identity lists — `DomainInterpretationAiProjection.ts:87-90`; life themes/Dasha facts — `aiContextTypes.ts:1052-1053` | Partially; no unified relevance field | Internal model should carry explicit relevance basis and reason |
| Rule dependency reference | Rule-to-finding closure and provenance | `AiEvidence.ruleId` — `aiContextTypes.ts:867`; graph rule records — `explanationContextTypes.ts:26-30`; rule construction — `buildExplanationContext.ts:170-179` | Yes | Use explicit producer `ruleId` only; canonical aggregate rule lists are not per-finding proof |
| Evidence dependency references | Dependency reconstruction and sufficiency | `AiEvidence.derivedFromIds` — `aiContextTypes.ts:884`; `DomainEvidence.relatedEvidenceIds`, `rootEvidenceIds`, `sourceRecordId`, `provenance` — `DomainEvidence.ts:53-63`; `DomainEvidenceAiProjection` preserves some fields — `DomainInterpretationAiProjection.ts:17-24,259-279`; `WeightedReasoningEvidence` — `src/domain/reasoning/reasoningTypes.ts:81-96`; `ReasoningTraceEvidenceLink` — `reasoningTraceCompleteness.ts:20-38` | Partially; unified `AiEvidence` drops deep provenance via `projectDomainEvidenceToAi` — `aiContextFactory.ts:1604-1624` | Carry only fields proven necessary for selection; deep provenance remains internal unless required |
| Selected-period classification/polarity | `SELECTED_PERIOD_ANALYSIS` eligibility and relationship polarity | `AiSelectedPeriodContext.evidence` refs — `aiContextTypes.ts:991-1003`; selected-period references — `explanationContextTypes.ts:52-53`; strict matching — `buildExplanationContext.ts:155-167,211-223` | Yes for graph-retained evidence | Must preserve exact occurrence `evidenceId` match; identityKey-only bridge is insufficient — tests at `buildExplanationContext.test.ts:166-181` |
| Canonical membership/provenance | Ensure canonical-linked evidence is not silently outranked or omitted | Canonical fields vary by sourceModule — C11 `aiContextTypes.ts:529-559`, CW-05 `aiContextTypes.ts:452-486`, LIFE_ANALYSIS `aiContextTypes.ts:58-68` + `src/domain/synthesis/domainSynthesisTypes.ts:96-113`; canonical projection — `buildExplanationContext.ts:24-29`; canonical rule cross-check — `buildExplanationContext.ts:180-210` | Yes for canonical conclusion; per-candidate membership not unified | Internal model may need canonical membership flags derived from canonical ID lists |
| Conflict/omission state | Prevent silent merge and explain exclusions | `ExplanationEvidenceExclusionReason` — `explanationContextTypes.ts:37`; diagnostics — `explanationContextTypes.ts:38-45`; conflict handling — `buildExplanationContext.ts:99-115,131-136` | Yes for graph-visible outcomes | Selection omissions must map to typed reasons, not aggregate counts |
| Rule/policy version | Reproducibility and audit of selection policy | `BuildExplanationContextOptions` — `buildExplanationContext.ts:7-13`; context fields — `explanationContextTypes.ts:46-51` | Yes at context level | Carry at request level, not necessarily per candidate |

### 6.2 What exists today versus what must be internal

**Already available in `AiContext`/`ExplanationContext`/`AiEvidence`:**

- Occurrence `id`, optional `identityKey`, `source`, `effect`, `strength`, `statement`, `priority`, `dimension`, `ruleId`, `derivedFromIds`, and other `AiEvidence` projection fields — `aiContextTypes.ts:859-885`.
- `ExplanationFinding.owner`, assessment status, evidence payload, relationships, rules, canonical conclusion, selected-period references, constraints, and diagnostics — `explanationContextTypes.ts:17-59`.
- Canonical conclusion provenance fields vary by sourceModule: C11 carries `canonicalEvidenceIds`, `canonicalSourceIds`, `canonicalRuleIds`, and `canonicalEvidenceTrace` (`aiContextTypes.ts:554-558`); CW-05 carries `evidenceIds`/`ruleIds` (`aiContextTypes.ts:480-481`); LIFE_ANALYSIS carries `evidenceIds` (`src/domain/synthesis/domainSynthesisTypes.ts:96-113` via `aiContextTypes.ts:58-68`).
- Selected-period reference fields (`classification`, `polarity`, `stage`, `provenanceStage`, `referenceKind`, `ruleId`, `level`) — `aiContextTypes.ts:991-1003`.

**Would need to be carried in the internal selection model rather than added to the AI-facing contract, unless DES-02 proves otherwise:**

- `DomainEvidence.relatedEvidenceIds`, `rootEvidenceIds`, `sourceRecordId`, and full `provenance` — present on `DomainEvidence` (`DomainEvidence.ts:53-63`) and partially on `DomainEvidenceAiProjection` (`DomainInterpretationAiProjection.ts:17-24`), but not on unified `AiEvidence` (`aiContextFactory.ts:1604-1624`).
- `ReasoningTraceEvidenceLink` structures — `reasoningTraceCompleteness.ts:20-38`.
- Dedup/occurrence trace structures such as semantic evidence groups and occurrence traces identified by DES-01 (`DES-01-deterministic-evidence-selection-audit.md:71-75,83-90`).
- Domain reasoning layer/weight fields such as `WeightedReasoningEvidence.layer`, `direction`, `weight`, `sourceIds`, and `occurrenceCount` — `reasoningTypes.ts:81-96`; these are domain reasoning metadata, not currently `AiEvidence` fields.
- Any task-relevance explanation metadata that is not already derivable from the fields above.

**Boundary note:** option A can join `domainInterpretations[].evidence` to recover some deep provenance because that projection preserves `relatedEvidenceIds`, `rootEvidenceIds`, and `sourceRecordId` (`DomainInterpretationAiProjection.ts:17-24,259-279`). Option B inside `buildExplanationContext` currently does not perform that join; if B is selected, the internal candidate model must either receive an enrichment map or the builder must pass already-enriched candidates. Option C cannot recover these fields for omitted candidates.

## 7. Policy Decisions

| # | Decision | DES-02A disposition | Rationale / required evidence |
|---|---|---|---|
| 1 | PRIMARY handling: upstream cap exemption versus downstream 24-claim / 80-choice / 12 KiB limits | **Resolved invariant; exact cap policy deferred** | PRIMARY exemption is current graph behavior (`buildExplanationContext.ts:125,131-137`), not a universal capacity entitlement. Downstream limits remain hard: `MAX_BYTES`, `MAX_CHOICES`, `MAX_SELECTED_CLAIMS`, and 2048-byte statement cap at `claimCatalog.ts:5-7,17-27`, and `translate` enforces 1-24 claims at lines 53-65. DES-02B must decide whether the internal selector preserves, replaces, or parameterizes the upstream exemption. |
| 2 | Task relevance sourcing without inventing new astrology rules | **Resolved constraint** | Relevance must be derived only from existing deterministic projections: owner/task scope, canonical membership IDs, selected-period references, domain occurrence/identity lists, life-theme/Dasha facts, rule IDs, and existing evidence fields. If no deterministic relevance basis exists, the candidate must be `UNKNOWN`/unranked rather than assigned invented astrology semantics. |
| 3 | Ranking authority: reuse `evidenceScorer.rankEvidence` / `reasoningWeights` or separate selection policy | **Deferred** | `rankEvidence` is a real AI-layer ordering (`evidenceScorer.ts:48-57`) but DES-01 warns it must not become universal authority without per-task semantics (`DES-01-deterministic-evidence-selection-audit.md:130-140`). Domain weights are a separate system (`reasoningWeights.ts:7-36`; `reasoningHierarchy.ts:115-119,229`). DES-02B must define selection ordering semantics per task before reuse. |
| 4 | Relationship endpoint closure | **Typed dependency policy defined; per-relationship category deferred to DES-02B** | Dependency classification is four-category, not binary mandatory/optional: REQUIRED (selection invalid without the dependency), CONDITIONAL (required under a defined condition), OPTIONAL (omittable without invalidating package sufficiency), UNKNOWN (engine semantics cannot establish the requirement). A relationship endpoint can be necessary for explanation completeness without being mandatory for every relationship — necessity is per-candidate, not per-kind. Observed admission/validation facts (unchanged, per DES-01): the catalog admits a relationship choice only when both endpoint aliases were minted (`claimCatalog.ts:41-45`), and AI-02 validates the relationship against the graph without requiring co-submitted endpoint FINDING claims (`validateAi02Claims.ts:34-37,48-58,77-80`; DES-01 §7.4 lines 252-264). These are admission/validation facts, not selection-sufficiency policy; DES-02B must assign each dependency a category with evidence. |
| 5 | Rule-to-finding closure | **Typed dependency policy defined; per-rule category deferred to DES-02B** | Same four-category policy applies. A rule may be independently meaningful in one explanation while requiring associated findings in another — the category is per rule/explanation pair, not a global property of RULE candidates. Observed facts (unchanged): the catalog adds a RULE choice only when every `findingId` has an alias (`claimCatalog.ts:46-49`), and AI-02 validates each rule finding reference (`validateAi02Claims.ts:81-90`), but neither enforces package closure. DES-02B must decide, per task and per rule, whether a selected RULE claim requires its associated FINDING claims (REQUIRED/CONDITIONAL) or may stand alone (OPTIONAL/UNKNOWN). |
| 6 | Conflict handling and dedup | **Resolved: preserve boundary-specific policies** | Do not unify dedup/conflict implementations without proving they perform the same semantic operation. `aiContextFactory` throws on conflicting IDs, `buildExplanationContext` diagnoses/excludes, and selected-period indexing marks ambiguity (`DES-01-deterministic-evidence-selection-audit.md:161-187`). Selection must preserve canonical identity and emit typed conflict/omission diagnostics; no silent merging. |
| 7 | Minimum provenance fields | **Resolved minimum; deep fields conditional** | Minimum request-level provenance is task, rule version, interpretation policy version, candidate identity/semantic identity, owner, source/rule references needed for eligibility, and omission reasons. Deep fields (`relatedEvidenceIds`, `rootEvidenceIds`, `sourceRecordId`, `provenance`, reasoning-trace links) remain internal unless dependency reconstruction proves them necessary — consistent with DES-01 §3.3.1 (`DES-01-deterministic-evidence-selection-audit.md:77-90`). |
| 8 | Deterministic capacity behavior when dependencies exceed 24 claims / 80 choices / 12 KiB | **Partially resolved; algorithm deferred to DES-02B** | Capacity behavior must be deterministic, total, and typed. Canonical authority must not be silently omitted; mandatory dependencies must be reserved before optional candidates or produce an explicit insufficiency/omission diagnostic. The exact reservation algorithm and behavior when mandatory dependencies alone exceed capacity must be defined and tested in DES-02B. |
| 9 | In-memory omission diagnostics versus persistence | **Resolved: in-memory first** | `SelectionResult.omissions`/`diagnostics` should remain internal unless a later audit requirement proves persistence necessary. Current catalog already exposes only aggregate `omitted` (`claimCatalog.ts:16,51-52`), and DES-01 lists persistence as an open option, not a prerequisite (`DES-01-deterministic-evidence-selection-audit.md:419,430-431`). |
| 10 | Preserve AI-02 / AI-03 / governance | **Resolved invariant** | Selection must occur before provider dispatch and must not weaken strict AI-03 parsing (`mapAi03ClaimResponse.ts:10-34`), catalog translation (`claimCatalog.ts:53-65`), AI-02 validation (`validateAi02Claims.ts:26-103`), or governance settlement (`server/src/governance/governanceService.ts:245-297`; server path at `realExplanationService.ts:220-338`). |
| 11 | `LOCAL_LEGACY` task coverage | **Deferred** | Only four tasks are AI-03/enforced by default (`aiAssistantTaskPolicy.ts:31-40,57`; `ai03Task.ts:2-5`). DES-02 must decide whether the selector applies only to enforced server tasks or also to local-legacy tasks; if the latter, it must define how selection interacts with non-AI-02 paths. |
| 12 | Interaction with `maxSupplementalEvidence` | **Single-owner rule established; end-state choice is an explicit DES-02B decision** | There must be ONE documented owner for candidate selection at this boundary — DES-02B must not create two competing selection mechanisms. The current cap is implicit selection (`buildExplanationContext.ts:52,127-137`, default 60 via `options.maxSupplementalEvidence ?? 60` at line 52). Two acceptable end-states: **(a)** the selector chooses the complete bounded candidate set and the existing cap is demoted to a safety limit that only guards against selector defects; or **(b)** the selector implements the cap itself via a deterministic capacity policy and the builder's truncation loop is removed or bypassed for selector-managed candidates. DES-02A recommends end-state (a) — selection policy lives in one place and the cap becomes a defensive bound — but the final choice is deferred to DES-02B with required evidence: proof that the non-selected mechanism cannot silently re-truncate or re-order selector output, plus differential tests against current truncation diagnostics (`SUPPLEMENTAL_EVIDENCE_TRUNCATED`, `buildExplanationContext.ts:133-136`). Keeping both as independent selection authorities would recreate the implicit-selection problem DES-01 discovered (`DES-01-deterministic-evidence-selection-audit.md:123,136-140`). Option C cannot treat post-cap findings as complete regardless of end-state. |
| 13 | Transitive dependency closure | **Resolved: do NOT implement automatically** | The selector must not compute transitive dependency closure on its own. Only explicitly declared, per-candidate dependency categories (§7 rows 4-5) participate in sufficiency; any deeper closure requires DES-02B evidence that the existing graph-construction path exposes the needed references, per the hard constraint in §4.2. |
| 14 | Task relevance vs. evidence strength conflation | **Resolved constraint** | Strength/priority fields are NOT task relevance (§5.4). The five axes — eligibility, task relevance, existing evidence strength, dependency sufficiency, capacity priority — remain separate and must not be fused into an invented numerical score (§5.1, §5.3). A STRONG/PRIMARY candidate may still be irrelevant or ineligible for the requested task. |
| 15 | Selection outcome cardinality | **Resolved shape; representation deferred** | `SelectionResult` carries a three-valued outcome — COMPLETE / PARTIAL / INSUFFICIENT (§5.5). INSUFFICIENT must not be silently downgraded to PARTIAL. Exact TypeScript representation is deferred to DES-02B. |

## 8. Representative Scenarios

All scenarios are synthetic and contain no personal data. IDs such as `E1`, `A_CAREER`, and `RULE-CAREER-X` are illustrative candidate identifiers, not real chart evidence.

### 8.1 Canonical-only package

- **Task:** `CAREER_ANALYSIS`.
- **Input:** canonical C11 conclusion exists; no eligible CAREER evidence findings.
- **Expected selection:** canonical anchor selected; no evidence omissions.
- **Current behavior:** `buildExplanationContext` emits the canonical conclusion and diagnostics as applicable (`buildExplanationContext.ts:24-29,57-63`); catalog can mint a CANONICAL choice (`claimCatalog.ts:29-34`) and `translate` requires it when present (`claimCatalog.ts:53-56`).
- **DES-02 note:** canonical authority must not be displaced by ranking; if the canonical statement exceeds catalog limits, the result must be explicit rejection/omission, not silent downgrade.

### 8.2 Canonical plus findings

- **Task:** `CAREER_ANALYSIS`.
- **Input:** canonical C11; assessment `A_CAREER`; evidence `E1` SUPPORT/STRONG/PRIMARY, `E2` SUPPORT/MODERATE/SECONDARY, `E3` CHALLENGE/WEAK/SECONDARY, all owned by CAREER.
- **Expected selection:** canonical + assessment + eligible evidence in deterministic policy order; relationships `E1→A_CAREER SUPPORTS`, `E2→A_CAREER SUPPORTS`, `E3→A_CAREER CHALLENGES` if assessment status permits (`buildExplanationContext.ts:142-168`).
- **DES-02 note:** PRIMARY status affects current upstream ordering/exemption but must not bypass downstream capacity.

### 8.3 Canonical plus relationships with and without endpoints

- **Input:** canonical + `A_CAREER` + `E1`, `E2`; relationships `R1(E1→A_CAREER)` and `R2(E2→A_CAREER)`.
- **Case A — endpoints selected:** both relationship candidates may be admitted if capacity allows.
- **Case B — `E2` omitted:** `R2` cannot be usefully admitted; current catalog already omits it when endpoint aliases are absent (`claimCatalog.ts:41-45`). Proposed `SelectionResult` should record `R2` with `DEPENDENCY_UNSATISFIED` rather than silently dropping it.
- **Open policy:** AI-02 does not require `R1`'s endpoint FINDING claim to be co-submitted (`validateAi02Claims.ts:77-80`); DES-02 must decide whether package sufficiency requires endpoint closure.

### 8.4 Rule plus associated findings

- **Input:** rule `RULE-CAREER-X` explicitly linked to `E1` and `E2` via `AiEvidence.ruleId`; graph rule record contains both finding IDs (`buildExplanationContext.ts:170-179`).
- **Expected selection:** RULE candidate depends on `E1` and `E2`. Current catalog admits RULE only if all finding aliases exist (`claimCatalog.ts:46-49`); AI-02 validates the rule's finding references (`validateAi02Claims.ts:81-90`).
- **Capacity case:** if `E2` is omitted, RULE must be omitted or the package rejected according to the deferred closure policy; it must not be silently admitted with a partial finding set.

### 8.5 More than 24 valid claims

- **Input:** canonical + assessment + relationships + rules produce 80 valid catalog choices.
- **Current behavior:** catalog can admit up to 80 choices (`claimCatalog.ts:6,17-27`), but provider submission is limited to 24 claims by `translate` (`claimCatalog.ts:7,53-65`).
- **DES-02 note:** the selection contract must distinguish catalog admission capacity from final selected-claim capacity. If `selectedIds` represents the final package, canonical and mandatory dependencies must be reserved before optional candidates; if it represents catalog admission only, the provider still chooses up to 24 and package sufficiency remains unresolved.

### 8.6 Mandatory dependencies exceeding limits

- **Input:** canonical + assessment + relationship endpoints + rule-associated findings exceed 80 choices, exceed 12 KiB serialized catalog bytes, or exceed 24 final claims.
- **Required deterministic behavior:** never exceed the relevant limit; never silently omit canonical authority; reserve mandatory dependencies before optional candidates; if mandatory dependencies alone cannot fit, emit an explicit insufficiency diagnostic/omission outcome rather than arbitrary dropping. The `SelectionResult.outcome` for this scenario is **INSUFFICIENT** (§5.5) and must not be reported as PARTIAL. Exact algorithm is deferred to DES-02B.
- **Current behavior:** catalog omits candidates that fail choice, validation, statement-size, or cumulative byte checks and increments only aggregate `omitted` (`claimCatalog.ts:16-27,51-52`).

### 8.7 Byte budget exhausted early

- **Input:** canonical statement consumes most of the 12 KiB budget; assessments and early evidence consume the remainder.
- **Current behavior:** `add` computes cumulative `JSON.stringify({task, choices})` size and omits candidates once `MAX_BYTES` would be exceeded (`claimCatalog.ts:23-26`). Late evidence can be omitted while earlier choices remain.
- **DES-02 note:** selection should precompute serialized budget impact deterministically and record per-candidate `CAPACITY_BYTE_LIMIT` omissions; canonical failure must set the same rejection semantics as `canonicalOmitted` (`claimCatalog.ts:34`; `realExplanationService.ts:242-244`).

### 8.8 Supplemental truncation at 60 interacting with selection

- **Input:** `CAREER_ANALYSIS` with 61 eligible non-PRIMARY CAREER evidence candidates after the deterministic sort at `buildExplanationContext.ts:127`.
- **Current behavior:** the first 60 non-PRIMARY candidates are retained; the 61st receives `SUPPLEMENTAL_EVIDENCE_TRUNCATED` (`buildExplanationContext.ts:131-137`). If the truncated item was the only evidence for a canonical rule, `RULE_EVIDENCE_NOT_SELECTED` is diagnosed (`buildExplanationContext.ts:172-210`; test at `buildExplanationContext.test.ts:107-151`).
- **Placement consequence:** option C cannot recover the omitted payload; option B can choose before the cap; option A can choose before graph construction but must preserve eligibility semantics.

### 8.9 Additional boundary note — selected-period namespace and polarity

- **Input:** `SELECTED_PERIOD_ANALYSIS` with candidates from both `selectedPeriod.availableEvidence` and `context.evidence` (`buildExplanationContext.ts:91-92`).
- **Rule:** `RULE` references never authorize evidence; exactly one matching `EVIDENCE` reference with matching occurrence `evidenceId` is required (`buildExplanationContext.test.ts:152-181`; `buildExplanationContext.ts:155-167,211-223`). IdentityKey-only bridges produce `SELECTED_PERIOD_REFERENCE_MISMATCH`.
- **DES-02 note:** selected-period dependency sufficiency must carry `referenceKind`, `classification`/`polarity`, `stage`, and occurrence identity; it must not infer period polarity from `identityKey` alone.

## 9. Open DES-02 Decisions

The following are explicitly **DES-02 decisions**, not DES-01 defects:

1. **Whether `ExplanationContext` suffices for every task.** Current evidence shows it suffices for the graph it constructs, but not necessarily for pre-truncation selection or deep dependency reconstruction. Required evidence: per-task candidate/provenance sufficiency analysis and DES-02B contract tests.
2. **Whether one ranking policy serves all tasks.** `evidenceScorer`, domain `reasoningWeights`, and graph ordering have different semantics (`DES-01-deterministic-evidence-selection-audit.md:96-140`). Required evidence: task-by-task ranking semantics and comparative DES-03 results.
3. **Whether relationship/rule closure is always desirable.** AI-02 does not enforce package closure today (`validateAi02Claims.ts:34-37,77-90`; DES-01 §7.4/§12). Required evidence: explanation-quality criteria per task and capacity impact analysis.
4. **Whether selection needs additional provenance fields.** Minimum fields are defined in §6, but `relatedEvidenceIds`, `rootEvidenceIds`, `sourceRecordId`, `provenance`, and reasoning-trace links may or may not be necessary for dependency sufficiency. Required evidence: dependency-reconstruction tests showing which fields are actually consumed.
5. **Whether a selector can replace catalog admission without behavior change.** Current catalog admission already enforces per-candidate AI-02 validity and byte/choice limits (`claimCatalog.ts:17-28`). Required evidence: differential tests proving identical admitted catalog choices or an approved intentional behavior change.
6. **How the selector identifies relationship and rule dependencies before graph materialization (Option B).** At the §4.2 insertion point, evidence finding IDs, relationships, and rules do not yet exist; dependency identification must use candidate-level identifiers or a builder-supplied enrichment map, and must not reimplement graph dependency logic (§4.2 hard constraint). Required evidence: a candidate-representation design and DES-02B contract tests demonstrating dependency references resolvable without final graph node IDs.
7. **Which end-state owns the 60-item supplemental cap.** End-state (a) — selector chooses the bounded set, cap demoted to safety limit — versus end-state (b) — selector implements the cap via deterministic capacity policy (§7 row 12). DES-02A recommends (a); final choice requires evidence that the non-selected mechanism cannot silently re-truncate selector output.
8. **Exact TypeScript representation of the three-valued outcome.** COMPLETE / PARTIAL / INSUFFICIENT semantics are fixed (§5.5); enum vs. discriminated union vs. derived field is deferred to DES-02B.

## 10. PR Sequence and Acceptance Criteria

### 10.1 Planned sequence

1. **DES-02A — this design document.** Documentation only; establishes task matrix, placement analysis, proposed contract, sufficiency analysis, policy dispositions, scenarios, and open decisions.
2. **DES-02B — pure deterministic selector.** Implement only after approval: side-effect-free, no provider integration, no persistence, unit tests covering the contract and representative scenarios. It must not change `ExplanationContext` or production behavior unless explicitly approved.
3. **DES-02C — integration at approved boundary.** Integrate at the placement approved by DES-02A/B evidence while preserving AI-02 validation, AI-03 parsing, catalog translation, and governance settlement.
4. **DES-03 — comparative evaluation.** Run comparative evaluation on identical synthetic inputs to compare current implicit selection versus the proposed deterministic selector across omissions, dependency sufficiency, capacity behavior, and diagnostics.

### 10.2 DES-02A acceptance checks

The request did not provide a separate numbered list titled "DES-02A acceptance criteria" and DES-01 contains no such list. The ten operative acceptance checks below therefore quote the request clauses verbatim and map them to report sections. If the requester has a different canonical list, it must be reconciled before DES-02B.

| # | Verbatim request clause | Report section | Status |
|---|---|---|---|
| 1 | "Record branch, HEAD commit, and `git status` in the doc; cite exact line numbers from the inspected revision." | §2.1-2.3 | Met |
| 2 | "Enumerate supported `AiTask`/`AiAssistantTask` values (see `expectedConclusionSource` map at lines 40-48 and `src/ai/types/` task types) and document what evidence each task needs: canonical conclusion source, permitted owners (`classifyEvidenceOwnership` in `src/ai/context/evidenceOwnership.ts`), selected-period evidence (`context.selectedPeriod.availableEvidence`, line 91-92), and assessment findings." | §2.4, §3 | Met; no `AiAssistantTask` type exists, documented explicitly |
| 3 | "Compare three insertion points with advantages/risks, explicitly accounting for upstream truncation" | §4 | Met for options A/B/C; recommendation conditional, not final approval |
| 4 | "Evaluate (do not implement) a standalone internal model — `SelectionRequest { task, candidates, capacity, policy }` / `SelectionResult { selectedIds, omissions, diagnostics }` — that keeps ranking/omission metadata internal without changing `ExplanationContext` or persistence." | §5 | Met as PROPOSED — NOT IMPLEMENTED |
| 5 | "Define the minimum per-candidate information (identity, owner, strength/priority, task relevance, dependency references, provenance fields) and map each item to its authoritative source from DES-01." | §6 | Met |
| 6 | "For each decision, resolve or explicitly defer with rationale" | §7 | Met; each row states resolved/deferred/partially resolved and rationale |
| 7 | "Synthetic examples only (no personal data)" | §8 | Met |
| 8 | "Document the planned sequence DES-02A (this design) → DES-02B (pure deterministic selector, side-effect-free, unit tests, no provider integration) → DES-02C (integration at approved boundary preserving AI-02/AI-03 and governance) → DES-03 (comparative evaluation on identical synthetic inputs)." | §10.1 | Met |
| 9 | "Explicitly record as open DES-02 decisions (not DES-01 defects)" | §9 | Met |
| 10 | "At completion: `git diff --check`, verify only the doc file was added, report exact commit inspected and working-tree status." | §11 | Met |

### 10.3 Revision traceability — five findings applied in this pass

| Finding | Topic | Section(s) |
|---|---|---|
| 1 | Option B candidate-representation problem: ordering constraint, unresolved dependency-identification question, hard constraint against independent dependency reconstruction | §4.2; §9 item 6 |
| 2 | Task relevance distinct from strength; five separate selection axes; per-task relevance enumeration; no invented composite score | §5.1, §5.3, §5.4; §7 rows 2, 14 |
| 3 | Four-category typed dependency policy (REQUIRED / CONDITIONAL / OPTIONAL / UNKNOWN); no automatic transitive closure; DES-01 admission/validation facts kept separate | §5.3; §7 rows 4, 5, 13; §8.3, §8.4 |
| 4 | Single owner for the 60-item `maxSupplementalEvidence` cap; end-states (a)/(b); DES-02B decision with required evidence | §7 row 12; §9 item 7 |
| 5 | Three-valued selection outcome (COMPLETE / PARTIAL / INSUFFICIENT); no silent downgrade; TS representation deferred to DES-02B | §5.2, §5.3, §5.5; §7 row 15; §8.6; §9 item 8 |

## 11. Post-Write Verification

Executed after writing this document at HEAD `96ca404d549c81be1952a6dae4c208fccd83b318`:

- `git diff --check` → clean (no output). Because the new document is untracked, the check was also run with `git add -N` so the new file was included in the diff; the intent-to-add index entry was reset afterward and `git diff --check` produced no whitespace errors.
- `git status --porcelain` → `?? docs/architecture/DES-02A-deterministic-selection-contract-placement-policy.md` — the only working-tree entry.
- `git status --short --branch` → `## main...origin/main` plus the same single untracked documentation file.
- `git diff --name-only` / `git diff --cached --name-only` → no tracked or staged changes.
- `git ls-files --others --exclude-standard` → only `docs/architecture/DES-02A-deterministic-selection-contract-placement-policy.md`.
- Confirmed: no production source, test, fixture, config, manifest, or lockfile was created, modified, or deleted.

### 11.1 Revision-pass verification (HEAD `08b69de29bd8920b8bc98380614ec65dfa587398`)

Executed after applying the five findings at HEAD `08b69de29bd8920b8bc98380614ec65dfa587398` on branch `main`:

- `git status --porcelain` at inspection → clean (no output) before editing.
- `git diff --check` → clean (no output).
- `git status --porcelain` after editing → ` M docs/architecture/DES-02A-deterministic-selection-contract-placement-policy.md` — the only working-tree entry.
- `git diff --stat` → `1 file changed, 77 insertions(+), 11 deletions(-)` for the same single documentation file.
- Confirmed: no production source, test, fixture, config, manifest, or lockfile was created, modified, or deleted; all contract shapes remain labeled PROPOSED — NOT IMPLEMENTED.
