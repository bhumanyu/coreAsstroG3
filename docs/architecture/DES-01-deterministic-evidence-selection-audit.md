# DES-01 — Deterministic Evidence Selection Audit

> **Audit-only report.** No production source, tests, fixtures, configs, manifests, or lockfiles were modified. The only artifact produced by this workstream is this document.

## 1. Executive Summary

DES-01 audited the deterministic evidence pipeline from canonical domain synthesis (C11 career / CW-05 wealth / LIFE_ANALYSIS) through `AiContext` projection, `ExplanationContext` graph construction, evidence ranking/deduplication, AI-02 claim validation, the server-side claim catalog, and provider/governance boundaries.

Headline findings (all **Observed** unless noted):

- `ExplanationContext` (`src/ai/types/explanationContextTypes.ts:46-59`) is a three-node graph — ASSESSMENT findings, EVIDENCE findings, and RULE link records — plus directional `ExplanationRelationship` edges (EVIDENCE → ASSESSMENT) and an optional `selectedPeriodReferences` array. It is built once per enforced task by `buildExplanationContext` (`src/ai/context/buildExplanationContext.ts:50-225`) and deep-frozen.
- Canonical conclusions are preserved intact: C11 provenance (`canonicalEvidenceIds`, `canonicalSourceIds`, `canonicalRuleIds`, `canonicalEvidenceTrace`) survives into `ExplanationContext.canonicalConclusion` via `projectCanonicalCareerC11` (`src/ai/context/careerIntelligenceProjection.ts:330-407`, fields at 398-404) and `canonical()` (`buildExplanationContext.ts:24-29`).
- Per-occurrence provenance is partially lost at the `DomainEvidence → AiEvidence` boundary: `projectDomainEvidenceToAi` (`src/ai/context/aiContextFactory.ts:1504-1625`, return object 1604-1624) drops `relatedEvidenceIds`, `rootEvidenceIds`, `provenance`, and `sourceRecordId`. Only `id`, `identityKey`, `ruleId`, and scalar fields survive.
- Ranking is owned by `rankEvidence`/`scoreEvidence` (`src/ai/providers/local/utils/evidenceScorer.ts:25-57`) for the local rules engine, but `buildExplanationContext` re-implements its own ordering (`buildExplanationContext.ts:127`) and **no computed score/rank survives into `ExplanationContext`**. The domain-layer weights in `src/domain/reasoning/reasoningWeights.ts:7-36` are a separate system consumed only by `reasoningHierarchy.ts` (weight = layerWeight × strengthWeight, `src/domain/reasoning/reasoningHierarchy.ts:115-119,229`).
- Deduplication exists at two distinct layers: semantic dedup in the domain (`deduplicateReasoningEvidence`, `src/domain/reasoning/deduplicateEvidence.ts:83-241`; `deduplicateCanonicalEvidence`, `src/domain/career/canonicalCareerEvidenceMapper.ts:~320-501`) and ID-conflict detection at the AI boundary (`isEvidenceEqual` + throw, `aiContextFactory.ts:1444-1494, 1627-1783`). `buildExplanationContext` performs its own same-ID conflict check via `JSON.stringify` comparison (`buildExplanationContext.ts:111-115`).
- AI-02 validation (`validateAi02Claims`, `src/ai/validation/validateAi02Claims.ts:26-103`) validates every claim target **against the authoritative `ExplanationContext` graph only**. Confirmed: **no package-closure check exists** — relationship and rule claims are resolved against graph maps built exclusively from `context.findings`/`context.relationships`/`context.rules` (lines 34-37), never against co-submitted endpoint findings.
- `server/src/ai/claimCatalog.ts` implements bounded catalog construction with verified constants `MAX_BYTES = 12*1024` (line 5), `MAX_CHOICES = 80` (line 6), `MAX_SELECTED_CLAIMS = 24` (line 7), and a 2048-byte per-statement cap (line 23). Insertion order is canonical → ASSESSMENT findings → EVIDENCE findings → relationships → rules (lines 29-50). `omitted` is an aggregate counter with **no per-item reasons** (line 16); `canonicalOmitted` (line 34) forces pre-dispatch rejection (`realExplanationService.ts:242-244`). `translate()` (lines 53-65) enforces the 1–24 claim window, mandatory canonical inclusion, catalog membership, kind match, and uniqueness, and rewrites provider claim IDs to `claim-N`.
- Provider/audit boundaries are strict: server path builds graph → catalog → `provider.select` → `mapAi03ClaimResponse` (strict AI-03 envelope parse, `src/ai/providers/openai/mapAi03ClaimResponse.ts:10-34`) → `catalog.translate` → `mapAi02Result` → full `validateAi02Claims` (`realExplanationService.ts:220-338`). Settlement invariants are enforced in `governanceService.finish` (`server/src/governance/governanceService.ts:245-297`). Ollama diagnostics are stdout-only and transient (`server/src/observability/logger.ts:172-176`); LA-07 audit contracts are read-only over governance tables (`server/src/activation/auditReport.ts`, migration `011_activation_audit.sql`).

DES-01 acceptance is **supported for audit completeness**: all seven workstreams produced source-cited findings. Items marked **Unknown** or **Proposed** below are explicitly not claimed as existing contract.

## 2. Scope, Method & Revision Record

### 2.1 Revision under audit

| Item | Value |
|---|---|
| Repository | `bhumanyu/coreAsstroG3` |
| Branch | `main` |
| HEAD commit | `46e1f3b3075fa30a1cdb7738145864da6ce6528e` |
| `git status` at inspection | `On branch main` / `Your branch is up to date with 'origin/main'.` / `nothing to commit, working tree clean` |

All line numbers cite the checked-out source at this revision.

### 2.2 Method

- Read-only source inspection of the files listed in the workstream plus their callers/tests.
- Every substantive finding is labeled **Observed** (directly read in source), **Inferred** (reasoned from observed code, not an existing contract), **Proposed** (recommendation, not implemented), or **Unknown** (insufficient evidence).
- No scoring formula is proposed; no inference is presented as contract.

### 2.3 Files inspected (primary)

`src/ai/context/buildExplanationContext.ts`, `src/ai/types/explanationContextTypes.ts`, `src/ai/context/aiContextFactory.ts`, `src/ai/context/evidenceOwnership.ts`, `src/ai/context/selectedPeriodEvidenceHelper.ts`, `src/ai/context/careerIntelligenceProjection.ts`, `src/ai/providers/local/utils/evidenceScorer.ts`, `src/ai/providers/local/utils/evidenceSelector.ts`, `src/ai/providers/local/localVedicRulesEngine.ts`, `src/ai/providers/local/buildLocalAi02Claims.ts`, `src/ai/providers/local/LocalVedicRulesProvider.ts`, `src/ai/providers/local/rules/*`, `src/domain/reasoning/reasoningWeights.ts`, `src/domain/reasoning/reasoningHierarchy.ts`, `src/domain/reasoning/deduplicateEvidence.ts`, `src/domain/career/canonicalCareerEvidenceMapper.ts`, `src/domain/career/careerFinalSynthesis/careerFinalSynthesis.ts`, `src/domain/career/careerFinalSynthesis/careerFinalSynthesisTypes.ts`, `src/domain/careerWealth/provenance/evidenceIdentity.ts`, `src/domain/careerWealth/provenance/careerWealthEvidence.ts`, `src/domain/careerWealth/reasoningTrace/*`, `src/ai/validation/validateAi02Claims.ts`, `src/ai/validation/ai02ClaimTypes.ts`, `src/ai/product/aiExplanationService.ts`, `src/ai/product/aiExplanationTasks.ts`, `src/ai/policy/aiAssistantTaskPolicy.ts`, `src/ai/providers/openai/mapAi03ClaimResponse.ts`, `src/ai/providers/openai/ai03ClaimSchema.ts`, `src/ai/providers/openai/ai03Prompt.ts`, `server/src/ai/claimCatalog.ts`, `server/src/ai/realExplanationService.ts`, `server/src/ai/ollamaDevelopment.ts`, `server/src/ai/openAiResponses.ts`, `server/src/ai/providerContract.ts`, `server/src/governance/governanceService.ts`, `server/src/observability/logger.ts`, `server/src/activation/auditReport.ts`, `server/migrations/011_activation_audit.sql`, plus the test files listed in §13.

## 3. DES-01A — C11 Provenance: Provenance and Coverage Matrix

### 3.1 Producer side (domain)

- C11 synthesis output carries three distinct provenance arrays — `evidenceIds` (canonical identity), `sourceIds` (provenance occurrences), `ruleIds` (rule identity) — plus a nested `evidenceTrace`, per the C11-INV-06 contract comment (`src/domain/career/careerFinalSynthesis/careerFinalSynthesisTypes.ts:179,188-190`) and field declarations (`careerFinalSynthesisTypes.ts:408-412`).
- The producer assembles them in `careerFinalSynthesis.ts`: `buildEvidenceTrace` at lines 519-527; evidence integrity validation via `validateCareerC11EvidenceIntegrity` at line 754; trace built at line 783 (`evidenceIntegrity.referencedIdentities` → `evidenceIds`); final result fields at lines 832-835.
- `canonicalCareerEvidenceMapper.ts` preserves occurrence `id`, `identityKey`, `ruleId`, `relatedEvidenceIds` (with colon→underscore normalization via `normalizeSourceIds`, ~lines 285-287), `rootEvidenceIds`, and nested `provenance` on `DomainEvidence` output (~lines 454-585 per mapper regions), and validates C11 references against `identityKey` only via `tryResolveC11SemanticIdentity` (`validateAgainstFinalSynthesis`, ~lines 1230-1254).
- `projectCanonicalCareerC11` (`src/ai/context/careerIntelligenceProjection.ts:330-407`) copies the full provenance set into `AiCareerCanonicalC11Fact` as `canonicalEvidenceIds`/`canonicalSourceIds`/`canonicalRuleIds`/`canonicalEvidenceTrace` (lines 398-404).

### 3.2 Boundary into `ExplanationContext`

- `canonical()` (`buildExplanationContext.ts:24-29`) attaches the whole canonical DTO with a `sourceModule` discriminator (`'C11'` | `'CW-05'` | `'LIFE_ANALYSIS'`; union at `explanationContextTypes.ts:7-10`).
- EVIDENCE findings clone the `AiEvidence` item verbatim (`buildExplanationContext.ts:138-139`); `AiEvidence` carries `id`, `identityKey`, `ruleId`, `derivedFromIds`, but **not** `relatedEvidenceIds`/`rootEvidenceIds`/`provenance` — those are dropped earlier in `projectDomainEvidenceToAi` (`aiContextFactory.ts:1504-1625`; returned object 1604-1624 contains no such fields).
- RULE records are derived only from `evidence.ruleId` on retained EVIDENCE findings (`buildExplanationContext.ts:172-179`); canonical aggregate rule lists are cross-checked diagnostically at lines 180-210 (`RULE_LINK_UNRESOLVED`, `RULE_EVIDENCE_NOT_SELECTED`).

### 3.3 Provenance and Coverage Matrix

| Provenance field | Producer (Observed) | `ExplanationContext` destination | Preserved? | Status |
|---|---|---|---|---|
| C11 `evidenceIds` | `careerFinalSynthesis.ts:832` | `canonicalConclusion.canonicalEvidenceIds` | Yes (verbatim copy) | Observed |
| C11 `sourceIds` | `careerFinalSynthesis.ts:833` | `canonicalConclusion.canonicalSourceIds` | Yes | Observed |
| C11 `ruleIds` | `careerFinalSynthesis.ts:834` | `canonicalConclusion.canonicalRuleIds` → cross-checked at `buildExplanationContext.ts:180-181` | Yes (as list; not per-finding) | Observed |
| C11 `evidenceTrace.*` | `careerFinalSynthesis.ts:519-527,835` | `canonicalConclusion.canonicalEvidenceTrace.*` (`careerIntelligenceProjection.ts:401-404`) | Yes | Observed |
| Occurrence `id` | `canonicalCareerEvidenceMapper.ts` (~454) | `findings[].evidence.id` → `finding:evidence:<encoded>` (`buildExplanationContext.ts:138`) | Yes | Observed |
| `identityKey` | mapper (~476); derived in `reasoningHierarchy.ts:105-219` | `findings[].evidence.identityKey` | Yes | Observed |
| `ruleId` | mapper (~466) | `findings[].evidence.ruleId`; aggregated into `rules[]` (`buildExplanationContext.ts:172-179`) | Yes | Observed |
| `relatedEvidenceIds` | mapper (~467) | none — dropped by `projectDomainEvidenceToAi` (`aiContextFactory.ts:1604-1624`) | **No** | Observed (gap) |
| `rootEvidenceIds` | mapper (~468) | none | **No** | Observed (gap) |
| `provenance` object / `sourceRecordId` | mapper / `DomainEvidence` | none | **No** | Observed (gap) |
| Reasoning-trace links (`ReasoningTraceEvidenceLink` fields: occurrence id, semantic key, producer/source rule ids, sourceRecordOccurrenceIds, root keys) | `src/domain/careerWealth/reasoningTrace/reasoningTraceCompleteness.ts:~20-38` | none — not projected into `ExplanationContext` | **No** | Observed (gap) |
| Dedup occurrence trace (`SemanticEvidenceGroup`/`EvidenceOccurrenceTrace`) | `canonicalCareerEvidenceMapper.ts` dedup region (~320-501) | none | **No** | Observed (gap) |

#### 3.3.1 Dropped-field necessity classification

The classifications below are **Proposed/Unknown assessments for DES-02**, not current contract. "Candidate eligibility" means the current owner/conflict/cap gates; "identity resolution" means resolving the evidence item's own occurrence or semantic identity; "dependency reconstruction" means rebuilding producer/source/root links; "explanation selection" means choosing what belongs in a useful bounded package; "diagnostics/deep provenance" means audit or display only.

| Dropped field/structure | Candidate eligibility | Identity resolution | Dependency reconstruction | Explanation selection | Diagnostics/deep provenance | DES-02 question |
|---|---|---|---|---|---|---|
| `relatedEvidenceIds` | Not required by current gates | Not required — `id`/`identityKey` are retained | Potentially necessary for producer/source dependency reconstruction | Unknown — may matter if selection must justify upstream support | Useful for occurrence-level audit | Is dependency closure part of selection or only provenance? |
| `rootEvidenceIds` | Not required by current gates | Not the item's own identity; references semantic root identities | Potentially necessary for root-dependency reconstruction and cycle checks | Unknown — may matter for dependency-aware selection | Useful for deep provenance | Which root links, if any, must be visible to the selector? |
| `provenance` | Not required by current gates after `identityKey`/`ruleId` projection | Not required for current identity resolution | May carry producer/domain/source semantics needed for reconstruction | Unknown — could inform task/source-aware selection | Likely diagnostics/deep provenance | Which provenance fields are selection inputs versus audit-only? |
| `sourceRecordId` | Not required by current gates | Not required — occurrence `id` remains distinct | Potentially necessary to resolve the exact upstream chart/source record | Probably not sufficient alone for selection | Strong diagnostics/audit candidate | Does deterministic selection need source-record traceability? |
| `ReasoningTraceEvidenceLink` structures | Not candidate-level eligibility fields | Carries both occurrence and semantic namespaces for trace, not current graph identity | Necessary for conclusion-to-evidence trace reconstruction if DES-02 audits end-to-end dependencies | Unknown — conclusion-node linkage could matter to task relevance | Diagnostics/deep provenance | Should trace links stay outside `ExplanationContext` unless selection needs them? |
| `SemanticEvidenceGroup`/`EvidenceOccurrenceTrace` dedup trace | Not required by current gates | Supports audit of identity groups/conflicts; not needed once `identityKey` is retained | Potentially necessary to reconstruct merged occurrence provenance | Unknown — conflict/MIXED provenance could affect sufficiency decisions | Diagnostics/deep provenance | Is dedup trace selection-relevant or audit-only? |

These classifications do **not** establish that every dropped field is unnecessary. They identify the questions DES-02 must answer. The fields should **not** all automatically be restored to `ExplanationContext`; doing so would unnecessarily expand the AI-facing data contract and could expose audit/provenance payloads to selection or provider paths. The open question is which information is essential for deterministic selection versus what can remain in domain/audit structures outside the selection graph.

### 3.4 Canonical-vs-evidence distinction

Canonical conclusions are distinguished by: dedicated top-level field (`explanationContextTypes.ts:51`), `sourceModule` tag, task-gated selection (`buildExplanationContext.ts:24-29` — C11 only for `CAREER_ANALYSIS`, CW-05 only for `WEALTH_ANALYSIS`, LIFE_ANALYSIS only for `CHART_SYNTHESIS`/`LIFE_ANALYSIS_EXPLANATION`), and `expectedConclusionSource` diagnostics (`buildExplanationContext.ts:39-48,58-63`). Tasks without a canonical source (`DASHA_ANALYSIS`, `LIFE_THEME_ANALYSIS`, `SELECTED_PERIOD_ANALYSIS`, `GENERAL_QUERY`) emit `CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK` (**Observed**).

## 4. DES-01B — Ranking Ownership: Authority Ownership Matrix

### 4.1 What each score measures

- `scoreEvidence` (`src/ai/providers/local/utils/evidenceScorer.ts:25-43`): `STRENGTH_WEIGHT[strength]` (STRONG 3 / MODERATE 2 / WEAK 1 / UNKNOWN 0, lines 7-12) + `PRIORITY_WEIGHT[priority]` (PRIMARY 4 / SECONDARY 2 / CONFIRMATORY 2 / TIMING 1, lines 14-19) + dimension bonus (NATAL_STRUCTURE +2, CONFIRMATION +1, lines 36-40). Comment at lines 3-6,21-24 states this is reasoning prioritization only, not an astrological calculation.
- `rankEvidence` (lines 48-57): descending score, tie-break `a.id.localeCompare(b.id)` — deterministic.
- Domain weights (`src/domain/reasoning/reasoningWeights.ts:7-36`): `REASONING_LAYER_WEIGHTS` (PRIMARY_PROMISE 5.0 … TRANSIT 1.0), `EVIDENCE_STRENGTH_WEIGHTS` (VERY_STRONG 1.5 … WEAK 0.5), `MD_AD_PD_FACTOR` (MD 1.0 / AD 0.70 / PD 0.40). Consumed by `classifyReasoningEvidence` → `weight = layerWeight * strengthWeight` (`reasoningHierarchy.ts:115-119,229`). **Not** consumed by `evidenceScorer`.
- `buildExplanationContext` ordering (`buildExplanationContext.ts:15,127`): PRIMARY flag first, then local `rank` map on `strength` (STRONG 3/MODERATE 2/WEAK 1/UNKNOWN 0), then `compare(a.item.id,b.item.id)` — a **third, independent** ordering that ignores `priority` subtotals and dimension bonuses.
- Rule ordering in the engine: priority desc, id asc (`localVedicRulesEngine.ts:168-174`).

### 4.2 Callers

`rankEvidence` callers (**Observed** via import/call sites): `localVedicRulesEngine.ts:363-373` (supporting/challenging ID lists), `aiContextFactory.ts:373-377` (`strongestEvidence` top-3 for selected-period projection), and rule modules `careerRules.ts:16,65`, `wealthRules.ts:19,71,125`, `generalRules.ts:12`, `dashaRules.ts:107,237`, `chartSynthesisRules.ts:12,44,79`, `lifeThemeRules.ts:28`, `lifeAnalysisRules.ts:18,65`.

### 4.3 Metadata survival

`AiEvidence` has no `score`/`rank`/`weight` field; `ExplanationFinding.evidence` is a clone of `AiEvidence` (`explanationContextTypes.ts:19`; clone at `buildExplanationContext.ts:139`). **No ranking metadata survives into `ExplanationContext`** — only the raw `strength`, `priority`, `dimension` fields that downstream sorts re-derive from. **Observed.**

### 4.4 Authority Ownership Matrix

| Operation | Owner module | Consumers | Deterministic? | Status |
|---|---|---|---|---|
| AI-layer evidence score (`scoreEvidence`) | `evidenceScorer.ts:25-43` | `rankEvidence` callers listed above | Yes (id tie-break) | Observed |
| AI-layer ordering (`rankEvidence`) | `evidenceScorer.ts:48-57` | rules engine, rules modules, `aiContextFactory.ts:373` | Yes | Observed |
| Domain evidence weight | `reasoningHierarchy.ts:115-119,229` + `reasoningWeights.ts` | domain reasoning hierarchy only | Yes | Observed |
| Rule priority ordering | `localVedicRulesEngine.ts:168-174` | rules engine | Yes | Observed |
| `ExplanationContext` candidate ordering | `buildExplanationContext.ts:127` (re-implementation, not `rankEvidence`) | catalog/claim ordering downstream | Yes | Observed |
| Supplemental truncation selection | `buildExplanationContext.ts:52-53,127-137` (cap default 60, PRIMARY exempt) | `ExplanationContext.findings` — de facto selection for non-PRIMARY candidates | Yes | Observed |
| Computed score/rank persistence | none — no field exists | n/a | n/a | Observed (absent) |

**Gap (Observed):** two parallel scoring systems (AI heuristic vs domain weights) with no documented relationship; `buildExplanationContext` ordering is a third variant. Whether this is intentional separation or drift is **Unknown**.

### 4.5 Ordering responsibility and downstream truncation effect

The three orderings are not interchangeable responsibilities:

- `evidenceScorer.rankEvidence` is a reusable AI-layer ordering used by the local rules engine, rule modules, and selected-period strongest-evidence projection. It combines strength, priority, and dimension bonuses with an `id` tie-break.
- Domain `reasoningWeights` feed `reasoningHierarchy`'s `layerWeight * strengthWeight` model. They are domain evidentiary weights, not an `ExplanationContext` ordering contract.
- `buildExplanationContext` ordering (`buildExplanationContext.ts:15,127`) is a graph-construction order: PRIMARY flag first, then a local strength rank, then `id`.

The downstream effect of the `buildExplanationContext` ordering is material. `accepted` is sorted at line 127 before the supplemental loop at lines 131-139. The default `maxSupplementalEvidence` is 60 (lines 52-53); non-PRIMARY items beyond that cap are excluded with `SUPPLEMENTAL_EVIDENCE_TRUNCATED` (lines 133-136), while PRIMARY items are exempt. Only retained items become EVIDENCE findings (line 139); relationships are emitted only for retained findings (line 168), and RULE records are collected only from retained findings (lines 172-179). `buildClaimCatalog` later iterates `context.findings` in array order when minting FINDING choices (`server/src/ai/claimCatalog.ts:35-40`), so the graph order can also affect catalog insertion and byte-budget truncation.

Therefore the `buildExplanationContext` ordering is **not merely a presentation ordering**. In the current implementation it functions as an input-priority ordering that also acts as an eligibility/truncation mechanism and therefore an implicit selection policy: it decides which non-PRIMARY evidence enters `ExplanationContext.findings`, which relationships and rules can exist, and the order in which those findings reach the catalog. Its presentation effect is downstream and secondary to that selection effect.

`evidenceScorer.rankEvidence` must **not** be selected as the future universal ranking authority merely because it is a reusable function. DES-02 must first establish the intended semantics of each ordering — AI display priority, domain evidentiary weight, graph admission order, catalog order, and any future selection rank — and whether those semantics apply consistently across task types. Until that analysis is complete, ordering ownership remains **Unknown**.

## 5. DES-01C — Identity & Dedup: Identity and Conflict Semantics Report

### 5.1 Identity model

- Semantic identity key format `CW-<DOMAIN>-<AXIS>-<SOURCE>-<RULE_ID>-<SUBJECT_KEY>[-<OBJECT_KEY>]` built by `buildEvidenceIdentityKey` (`src/domain/careerWealth/provenance/evidenceIdentity.ts:~9-99`); occurrence ID appends effect/strength. **Observed.**
- `WeightedReasoningEvidence` carries both `identityKey` (semantic) and `evidenceId` (occurrence) plus `sourceIds` occurrence provenance (`src/domain/reasoning/reasoningTypes.ts:~81-96`). **Observed.**
- `DomainEvidence` carries `id`, optional `identityKey`, `relatedEvidenceIds`, `rootEvidenceIds`, `ruleId`, `provenance` (`src/domain/interpretation/DomainEvidence.ts:~37-80`); identity resolution helpers `resolveSemanticIdentity`/`tryResolveSemanticIdentity`/`tryResolveC11SemanticIdentity` (~99-173). "Source occurrence" is a usage pattern (occurrence IDs in `sourceIds`/`sourceOccurrenceIds`), not a distinct exported type — **Inferred**.
- `classifyReasoningEvidence` derives `identityKey` with fallbacks: producer `identityKey` → provenance-derived semantic key → `item.id` when no semantic subject (`reasoningHierarchy.ts:121-219`, fallbacks at 145-148, 181-184, 211-214, 217-218). **Observed.**

### 5.2 Dedup semantics

`deduplicateReasoningEvidence` (`deduplicateEvidence.ts:83-241`):

- Pre-validation throws on empty/duplicate occurrence IDs and duplicate `sourceIds` within an item (lines 89-113) and on empty `rootEvidenceIds` entries (186-192). **Observed.**
- Groups by `deriveIdentityKey` = `identityKey` else `evidenceId` (59-67); merges direction via `mergeEvidenceDirection`, strength via max, weight = **max single-occurrence (never summed)** (132-168); layer = first in `REASONING_LAYER_PRECEDENCE` present (17-25, 205); statement = highest weight, tie-break `evidenceId` localeCompare (174-180); `ruleId` = first non-empty (194-200); output sorted by `identityKey` and frozen (236-240). `classificationConflicts` recorded diagnostic-only for direction/strength axes (216-219). **Observed.**
- `canonicalToWeighted` restores `evidenceId` from `representativeOccurrenceId` while keeping `identityKey` separate (248-270). **Observed.**
- Callers: `careerReasoningHierarchy.ts:208-209`, `wealthReasoningHierarchy.ts:329-330,481-482` — dedup runs **before** reasoning conclusions, i.e., before any AI-layer selection. **Observed.**
- `deduplicateCanonicalEvidence` (career mapper ~320-501) is a second, domain-specific dedup: groups by `identityKey` only (records without one are not merged), MIXED-polarity groups are **not** merged (both occurrences kept, marked `mixed`), and non-polarity fields must agree or it throws. **Observed.** The likely semantic rationale is boundary-specific (**Inferred**): `deduplicateReasoningEvidence` produces a canonical reasoning representation in which conflicting directions can be represented as one MIXED fact while conflicts remain diagnostic-only and weight is not summed; `deduplicateCanonicalEvidence` preserves canonical `DomainEvidence` identity for downstream C11/reference integrity, so collapsing SUPPORTING and CHALLENGING occurrences into one record could erase polarity provenance needed by canonical consumers.

### 5.3 AI-boundary identity/conflict handling

- `isEvidenceEqual` (`aiContextFactory.ts:1444-1494`): shallow field equality over 15 scalar fields plus element-wise array equality for `planets`, `houses`, `timingHouses`, `derivedFromIds` (array order significant here — unlike `areAiEvidenceRecordsIdentical` which sorts planets/houses).
- Conflict policy: identical `id` + differing content → `throw new Error('Cannot build AiContext: conflicting evidence id …')` at `buildEvidenceFromDomainInterpretations` (1637-1639), `buildDashaEvidence` (1709-1711), `buildLifeThemeEvidence` (1748-1750), and the cross-namespace merge in `buildAiContextEvidence` (1774-1778). Identical duplicates are silently kept-first. **Observed.**
- `buildAiContextEvidenceLookup` (1825-1836) indexes by both `id` and `identityKey`; `buildAiContext` asserts referential integrity — every domain-interpretation/dasha/timing `evidenceIds` entry must exist in `context.evidence`, else throw (1898-2001). **Observed.**
- `buildExplanationContext` groups candidates by `item.id` (including `selectedPeriod.availableEvidence` for `SELECTED_PERIOD_ANALYSIS`, lines 91-97) and treats same-ID/different-content as `DUPLICATE_EVIDENCE_CONFLICT` diagnostic + exclusion (111-115) — **diagnose-and-skip, not throw** (contrast with `aiContextFactory` which throws). Uses `JSON.stringify` deep equality (111). **Observed.**
- `buildSelectedPeriodEvidenceIndex` (`selectedPeriodEvidenceHelper.ts:86-154`): two namespaces (`context.evidence` vs `selectedPeriod.availableEvidence`); identical cross-namespace records → availableEvidence wins silently; materially different → `ambiguousIds` (resolved like unresolved). Field comparator `areAiEvidenceRecordsIdentical` (12-51) compares 8 scalar fields + sorted-set planets/houses. **Observed.**

### 5.4 Conflict-semantics summary

| Layer | Duplicate-ID identical | Duplicate-ID conflicting | Missing/empty ID |
|---|---|---|---|
| `deduplicateReasoningEvidence` | merged by identityKey | direction/strength conflicts recorded diagnostic-only; merge proceeds | throws (93,99,109) |
| `deduplicateCanonicalEvidence` | merged | non-polarity disagreement throws; MIXED kept separate | n/a (grouped by identityKey) |
| `buildAiContextEvidence*` | first wins | **throws** | n/a |
| `buildExplanationContext` | first wins (group[0]) | `DUPLICATE_EVIDENCE_CONFLICT` + exclusion | n/a |
| `buildSelectedPeriodEvidenceIndex` | availableEvidence wins | `ambiguousIds` | unresolved |

The differing dedup and conflict policies may reflect different semantic operations at different boundaries (**Inferred**, not established contract):

- `deduplicateReasoningEvidence` canonicalizes reasoning evidence before conclusions. Merging direction conflicts into MIXED can be appropriate for a reasoning representation because the merged fact explicitly records that support and challenge coexist, while `classificationConflicts` preserves the diagnostic detail and weight is never summed.
- `deduplicateCanonicalEvidence` protects canonical `DomainEvidence` identity. Refusing to merge SUPPORTING/CHALLENGING occurrences may be necessary to preserve canonical polarity provenance, while throwing on non-polarity disagreement prevents one semantic identity from carrying incompatible facts.
- `buildEvidenceFromDomainInterpretations`/related `aiContextFactory` paths throw because the AI boundary builds deterministic lookup structures by occurrence `id`; a conflicting duplicate cannot be projected without silently choosing one record.
- `buildExplanationContext` diagnoses and excludes because graph construction can preserve an auditable omission reason instead of either throwing away the whole context or silently selecting one duplicate.
- `buildSelectedPeriodEvidenceIndex` marks materially different cross-namespace records ambiguous because selected-period polarity cannot be assigned safely when the same reference resolves to different evidence content.

These policies should be documented before any DES-02 recommendation. Do **not** unify these implementations without proving they represent the same semantic operation; different conflict and dedup policies may be legitimate at different semantic boundaries.

## 6. DES-01D — Graph Completeness & Eligibility

### 6.1 Graph shape (**Observed**)

- Nodes: `ASSESSMENT` (`finding:assessment:<owner>:<key>`), `EVIDENCE` (`finding:evidence:<encoded occurrence id>`), plus `ExplanationRule` records (`ruleId` + `findingIds`) — `explanationContextTypes.ts:12-30`.
- Edges: `ExplanationRelationship` is strictly directional EVIDENCE→ASSESSMENT with `type ∈ {SUPPORTS, CHALLENGES, QUALIFIES, MODIFIES, DOES_NOT_ESTABLISH}` and an `evidenceId` backlink (20-25). In practice only SUPPORTS/CHALLENGES are emitted (`buildExplanationContext.ts:168`).
- `selectedPeriodReferences` (optional, `explanationContextTypes.ts:52-53`) carries explicit per-evidence period polarity for `SELECTED_PERIOD_ANALYSIS`.
- `constraints` hard-codes `authoritative: true`, `allowProviderAddedFindings/Relationships/Predictions: false` (31-36, emitted at `buildExplanationContext.ts:224`).

### 6.2 Production & referential integrity (**Observed**)

- ASSESSMENT nodes are created before evidence processing (68-90) and gated by `permitted(owner)` via `classifyEvidenceOwnership` (`evidenceOwnership.ts:81-99`).
- EVIDENCE findings are created only for accepted items (132-139); relationship emission requires a unique assessment target that is not `UNAVAILABLE` (142-154) — so emitted edges never dangle by construction.
- `rules[]` findingIds are collected only from retained EVIDENCE findings (172-179), so rule→finding links are closed by construction.
- Canonical-rule cross-check emits `RULE_LINK_UNRESOLVED` / `RULE_EVIDENCE_NOT_SELECTED` diagnostics (180-210) — canonical rules are **not** force-added to `rules[]`.
- Selected-period references require exactly one matching non-RULE reference with matching `evidenceId` (211-223); identityKey-only bridges produce `SELECTED_PERIOD_REFERENCE_MISMATCH` (105-108, 161-163, 216-218).

### 6.3 Eligibility rules (**Observed**)

| Gate | Mechanism | Failure surface |
|---|---|---|
| Ownership presence/uniqueness/scope | `buildDomainEvidenceOwners` + `classifyEvidenceOwnership` (`evidenceOwnership.ts:22-99`); task scopes at 9-20 | `OWNER_MISSING`/`OWNER_AMBIGUOUS`/`TASK_SCOPE_MISMATCH` diagnostics + `ExplanationEvidenceExclusionReason` (types 37-39) |
| Same-ID content conflict | `buildExplanationContext.ts:111-115` | `DUPLICATE_EVIDENCE_CONFLICT` |
| Supplemental cap | `maxSupplementalEvidence` default 60 (52-53); PRIMARY exempt, sort at 127, truncate at 133-136 | `SUPPLEMENTAL_EVIDENCE_TRUNCATED` |
| Assessment linkage | target resolution 142-154 | `ASSESSMENT_LINK_UNRESOLVED` |
| Canonical presence | `canonical()` 24-29, 57-63 | `MISSING_CANONICAL_CONCLUSION` / `CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK` |
| Rule linkage | 172-210 | `RULE_LINK_UNRESOLVED`, `RULE_EVIDENCE_NOT_SELECTED` |

### 6.4 Orphan analysis

Filtering cannot leave dangling references **inside** the emitted graph because relationships/rules are only emitted from retained findings (**Observed**). However, omissions are surfaced only as diagnostics/exclusion reasons — there is no machine-readable "why was edge E absent" beyond diagnostic codes. `QUALIFIES`/`MODIFIES`/`DOES_NOT_ESTABLISH` edge types exist in the type but have no producer (**Observed** — type-level only).

### 6.5 Task policy interaction (**Observed**)

`aiAssistantTaskPolicy.ts:32-39` assigns `ENFORCE` (ExplanationContext + AI-02) only to `CAREER_ANALYSIS`, `WEALTH_ANALYSIS`, `CHART_SYNTHESIS`, `LIFE_ANALYSIS_EXPLANATION`; `DASHA_ANALYSIS`, `LIFE_THEME_ANALYSIS`, `SELECTED_PERIOD_ANALYSIS`, `GENERAL_QUERY` are `LOCAL_LEGACY` with `claimValidationMode: 'OFF'` (line 57). **Consequence (Observed):** the most complex projection logic (`SELECTED_PERIOD_ANALYSIS` branches in `buildExplanationContext.ts:91-92,155-167,211-223` and `validateAi02Claims.ts:41-45,55-56`) is exercised only when a caller explicitly supplies `explanationContextOptions` — under default policy those tasks never build an `ExplanationContext`. Whether that is intentional is **Unknown**; flagged as an architectural gap (§14).

## 7. DES-01E — AI-02 Closure Semantics: Dependency and Closure Analysis

### 7.1 What `validateAi02Claims` checks (**Observed**)

`src/ai/validation/validateAi02Claims.ts:26-103`:

- Envelope: `TASK_MISMATCH` (27), protocol `AI-02-v1` + exact keys (28-29), `AI02_MAX_CLAIMS = 256` and `AI02_MAX_OUTPUT_LENGTH = 131072` (`ai02ClaimTypes.ts:1-3`; enforced 30-33).
- Index maps built **only from the authoritative context**: `findings`, `edges` (keyed by `relationshipTargetId`), `rules`, `period` (`selectedPeriodReferences`) — lines 34-37. No map is built from `submission.claims`.
- Per-kind resolution: `CANONICAL` must equal `canonicalTargetId(context.canonicalConclusion.sourceModule)` and match `expectedSource[task]` (70-72, expected map 12-15); `FINDING` must exist in `findings` else `INVENTED_ID` (73-76); `RELATIONSHIP` must exist in `edges` else `INVENTED_ID` (77-80); `RULE` must exist in `rules`, have ≥1 findingId, and every findingId must resolve to an EVIDENCE finding whose `evidence.ruleId` matches (81-92).
- Semantic checks on graph-resolved entities: `findingFailure` (38-47: owner permission, `UNAVAILABLE` assessments rejected, selected-period reference + polarity for `SELECTED_PERIOD_ANALYSIS`); `edgeFailure` (48-58: direction EVIDENCE→ASSESSMENT, `evidenceId` backlink match, owner consistency, target availability, polarity match).
- Outcome: `PASS`/`PARTIAL`/`REJECT`; `INSUFFICIENT_CLAIMS` when nothing submitted (101-102).

### 7.2 Critical confirmation (**Observed**)

Relationship and rule claims are validated against the **authoritative graph**, not co-submitted endpoint findings: `edgeFailure` resolves endpoints via `findings.get(e.sourceFindingId)`/`findings.get(e.targetFindingId)` where `findings` derives from `context.findings` (line 34, 49). Rule claims iterate `rule.findingIds` resolved against the same map (85-90). **No package-closure check exists**: the validator never requires a RELATIONSHIP claim's endpoint FINDINGs or a RULE claim's associated FINDINGs to appear in the same submission. Test evidence: `src/ai/validation/__tests__/validateAi02Claims.test.ts:22-29` passes a RELATIONSHIP claim without co-submitted endpoints; no test expects failure for absent co-submitted endpoints (**Observed**).

### 7.3 Distinctions (**Observed**)

- **Graph validity**: guaranteed by `buildExplanationContext` construction (edges/rules only reference retained findings).
- **Claim validity**: per-claim reference + semantic checks above.
- **Package closure**: not implemented anywhere in AI-02.
- **Task sufficiency**: not assessed by AI-02 — `mapAi02Result` (`aiExplanationService.ts:271-289`) converts accepted claims into view-model sets; server path additionally requires `outcome==='PASS'`, `rejectedCount===0`, `acceptedCount≥1` (`realExplanationService.ts:331-338`).

### 7.4 Closure-policy classification

Two questions are kept separate below. "Existing AI-02 requirement" describes what `validateAi02Claims` enforces today; it is not a statement that omitted package members are acceptable for explanation quality. "Future selection sufficiency" is a DES-02 policy question.

| Dependency type | Existing AI-02 requirement | Future selection sufficiency | Basis |
|---|---|---|---|
| Claim target must exist in authoritative graph | Mandatory | n/a — graph-validity prerequisite, not a sufficiency decision | `validateAi02Claims.ts:34-37,70-92` |
| RELATIONSHIP endpoints co-submitted as FINDING claims | Not enforced by current validator | Unresolved; determine by task and relationship semantics | `validateAi02Claims.ts:34-37,77-80`; `validateAi02Claims.test.ts:22-29` |
| RULE associated findings co-submitted | Not enforced by current validator | Unresolved; determine by explanation requirements | `validateAi02Claims.ts:34-37,81-92`; `validateAi02Claims.test.ts:22-29` |
| CANONICAL claim inclusion (server path) | Not an AI-02 closure check; AI-02 validates a submitted canonical claim, while catalog translation/pre-dispatch makes inclusion mandatory server-side | Unresolved; determine whether every DES-02 package must carry the canonical conclusion | `validateAi02Claims.ts:70-72`; `claimCatalog.ts:53-56`; `realExplanationService.ts:242-244` |
| Selected-period reference + polarity | Task-specific mandatory when `ExplanationContext` is built for `SELECTED_PERIOD_ANALYSIS` | Unresolved; determine whether period tasks require additional sufficiency rules | `validateAi02Claims.ts:41-45,55-56` |
| Claim count/size limits | Mandatory | n/a — protocol/capacity constraint | `ai02ClaimTypes.ts:2-3`; `validateAi02Claims.ts:30-33` |
| Provider claim-ID uniqueness | Mandatory | n/a — submission integrity constraint | `validateAi02Claims.ts:59-68` |
| Task-level validation on/off | Task policy (`ENFORCE` vs `LOCAL_LEGACY`) | Unresolved where selection runs for non-enforced tasks | `aiAssistantTaskPolicy.ts:32-39,57` |
| Endpoint-finding closure for QUALIFIES/MODIFIES/DOES_NOT_ESTABLISH | Not enforced by current validator; the edge types have no producer | Unknown — no producer or sufficiency semantics exist | `explanationContextTypes.ts:23`; `buildExplanationContext.ts:168` |

The "Not enforced by current validator" entries mean only that AI-02 accepts a submission without co-submitted endpoints or associated findings. They do **not** establish that omitted endpoints are acceptable for a useful explanation. Whether a RELATIONSHIP claim is understandable without its endpoint FINDING claims, or whether a RULE claim is useful without its associated FINDING claims, is a DES-02 selection-policy decision. DES-02 must not inherit the assumption that omitted endpoints are always acceptable.

## 8. DES-01F — Capacity & Omission: Capacity and Omission-Risk Analysis

### 8.1 Verified constants & order (**Observed**, `server/src/ai/claimCatalog.ts`)

- `MAX_BYTES = 12 * 1024` (line 5) — applied to `JSON.stringify({task, choices})` cumulative size at line 24.
- `MAX_CHOICES = 80` (line 6) — checked at line 19 before validation.
- `MAX_SELECTED_CLAIMS = 24` (line 7, exported) — enforced in `translate` at line 54.
- 2048-byte per-statement cap via `Buffer.byteLength(statement) > 2048` (line 23) — byte-accurate for UTF-8 (tests use `'é'.repeat(1025)` ≈ 2050 bytes, `server/tests/realExplanation.test.ts:~97`).
- Insertion order: canonical first (29-34), then ASSESSMENT findings then EVIDENCE findings (35-40), then relationships (41-45), then rules (46-50). **Observed.**
- Per-candidate eligibility: every `add()` runs a single-claim `validateAi02Claims` (line 20); non-PASS → `omitted++`, no alias (21). Statement emptiness/size/byte-budget failure → `omitted++` (23-26). Relationship/rule candidates whose endpoint aliases were never minted are omitted without calling `add` (44, 49). **Observed.**
- `omitted` is a bare counter (16); **no per-item reasons or IDs are retained** — not recoverable from the return value. **Observed.**
- `canonicalOmitted = c !== null && canonicalAlias === undefined` (34): true only when a canonical existed but failed admission; `null` canonical yields `false`. Caller rejects pre-dispatch when `!catalog.size || catalog.canonicalOmitted` (`realExplanationService.ts:242-244`) and downgrades to PARTIAL when `catalog.omitted` (341-349). **Observed.**
- `translate()` (53-65): rejects empty or >24 claims; requires canonical inclusion whenever a canonical alias exists or `canonicalOmitted`; requires every selected alias to exist in `targets`, match `kind`, and be unique; rewrites `claimId` to `claim-<i+1>` (provider IDs untrusted, comment 62). **Observed.**

### 8.2 Capacity scenarios (synthetic; **Inferred** unless noted)

1. **>24 selectable claims:** catalog admits up to 80 choices, but `translate` hard-caps selection at 24 — provider must choose; omission of unselected valid claims is normal, not counted in `omitted`. **Inferred.**
2. **Canonical over 2048 bytes or failing single-claim validation:** `canonicalOmitted=true` → request rejected before provider dispatch (`realExplanationService.ts:242`). Covered by tests (`realExplanation.test.ts:~100-117`). **Observed (test-backed).**
3. **Many relationships/rules:** if endpoint findings were omitted (capacity/validation), dependents increment `omitted` without per-item attribution — operators see only a count plus the `ollama_catalog_ready` diagnostic fields `choiceCount`/`omittedCount` (dev-only, `realExplanationService.ts:232-240`). **Observed.**
4. **Byte-budget ordering sensitivity:** because insertion is canonical→ASSESSMENT→EVIDENCE→relationships→rules and the byte check is cumulative, late EVIDENCE findings can be dropped while earlier relationships referencing them are then auto-omitted; conversely a large canonical/assessment prefix can starve all evidence. No rebalancing exists. **Inferred.**
5. **`MAX_BYTES` vs `MAX_CHOICES` interplay:** 80 choices × ≤2048-byte statements can far exceed 12 KB, so `MAX_BYTES` typically binds first for text-heavy graphs; exact crossover is data-dependent. **Inferred.**

## 9. DES-01G — Provider & Audit: Compatibility and Invariants Report

### 9.1 Provider boundaries (**Observed**)

- Server providers share a `select(input, beforeDispatch, signal, diagnostics?)` contract returning `{body, usage?, cost, contractViolation}`: OpenAI (`server/src/ai/openAiResponses.ts`) certified as `AI05F_MODEL='gpt-6-luna'`, `AI05F_PRICING_VERSION='AI-05F-luna-ceiling-v1'` (`server/src/ai/providerContract.ts`); Ollama dev restricted to loopback `127.0.0.1:11434`, model `qwen2.5:3b`, zero cost (`server/src/ai/ollamaDevelopment.ts`).
- Client-side default router registers `LocalVedicRulesProvider` only unless a remote provider is explicitly injected (`src/ai/routing/createDefaultAiRouter.ts`); `LocalVedicRulesProvider` emits claims via `buildLocalAi02Claims` (`LocalVedicRulesProvider.ts:54`).
- `buildLocalAi02Claims` (`src/ai/providers/local/buildLocalAi02Claims.ts:6-20`) constructs CANONICAL + RELATIONSHIP claims (or FINDING claims when no relationships), validates each candidate individually through `validateAi02Claims`, and caps at `AI02_MAX_CLAIMS`/output length — construction-time filtering, then the same validator runs again post-hoc in `mapAi02Result` (`aiExplanationService.ts:271-275`).

### 9.2 AI-03 parsing (**Observed**)

`mapAi03ClaimResponse` (`src/ai/providers/openai/mapAi03ClaimResponse.ts:10-34`): requires `claimProtocol==='AI-02-v1'` + `STRUCTURED` + 2xx; body ≤256 KB (`MAX_BYTES`, line 6), `status:'completed'`, no error/incomplete_details; exactly one assistant message with one `output_text` part; parses JSON; requires exact keys `{schemaVersion,claims}`, `schemaVersion==='AI-02-v1'`, ≤256 claims; per-claim exact keys `{kind,claimId,targetId}`, non-empty strings, kind enum, unique `claimId`. All failures throw `Error('Invalid AI-03 response')` — no failure-reason differentiation (**Observed**). JSON Schema counterpart `ai03ClaimSchema.ts` enforces structure but not claimId uniqueness (enforced in parser).

### 9.3 AI-02 validation points (**Observed**)

| Path | Points |
|---|---|
| Server (OpenAI & Ollama identical flow) | catalog admission per candidate (`claimCatalog.ts:20`); AI-03 parse (`mapAi03ClaimResponse`); alias translation (`claimCatalog.ts:298` call site → 53-65); full `validateAi02Claims` inside `mapAi02Result` (`aiExplanationService.ts:275`) invoked at `realExplanationService.ts:302-329`; PASS/rejectedCount/acceptedCount gate at 331-338 |
| Client local rules | per-candidate during `buildLocalAi02Claims` (line 15); full validation in `mapAi02Result` (`aiExplanationService.ts:275`) |

### 9.4 Settlement invariants (**Observed**, `governanceService.ts:245-297`)

- `finish` validates outcome enum + non-negative integer cost (247-249); rejects `holdUntilExpiry`/`contractViolation` with `SUCCEEDED` (252); validates provider usage against certified model/pricing/token bounds and recomputed cost (253-258); analysis-create rows cannot carry provider cost (264-265); `ollama-dev` rows cannot report OpenAI usage or nonzero cost (266-267, backed by migration `011_activation_audit.sql` check + immutability trigger).
- Inside transaction: unknown/mismatched lease → throw (261-262); already-settled → `{newlySettled:false}` (263); cost overrun → charge extra to quota buckets + halt policy, terminal `COST_OVERRUN` (269-279); contract violation → halt, `PROVIDER_CONTRACT_VIOLATION` (280-282); expiry → `EXPIRED` (283,288); SUCCEEDED rechecks halt + authorization + token expiry → `HALTED`/`ACCESS_REVOKED` (284-289); writes terminal outcome + provider telemetry (291-294); audit event (295). Settlement works post-revocation/expiry by design (comment 243-244). Service-level post-settlement gates at `realExplanationService.ts:397-449` (duplicate → `DUPLICATE`, terminal mapping, authorization recheck before success).

### 9.5 Diagnostics: persisted vs transient (**Observed**)

- `logOllamaDiagnostic` writes redacted JSON lines to **stdout only** (`server/src/observability/logger.ts:172-176`); no diagnostic table/migration exists → **transient**.
- Six event types (`logger.ts:38-80`); `ollama_catalog_ready` emitted only on the dev path with `catalogBytes`, `choiceCount`, `omittedCount` (`realExplanationService.ts:232-240`); `ollama_settlement_completed` at 406-412; dispatch/response/failure events inside `ollamaDevelopment.ts`. OpenAI path emits none of these.

### 9.6 LA-07 audit contracts (**Observed**)

- Schema version `'LA-07-v1'` (`server/src/activation/auditReport.ts`); request-level audit returns VERIFIED/DENIED/NOT_FOUND/REVIEW with `costEvidence` classes `LOCAL_ZERO_EXTERNAL_COST`/`OPENAI_TELEMETRY`/`UNVERIFIED_PROVIDER_COSTS`; day reconciliation counts `localSelected`/`localReportedZero`/`unverifiedProviderCosts`.
- Migration 011 adds immutable `provider_target` (`'openai'|'ollama-dev'`), DB check forcing ollama zero cost, and immutability trigger. Docs: `docs/ai/LA-07-AUDIT-RECONCILIATION.md`. LA-07 is read-only audit; it does not gate runtime behavior.

## 10. Consolidated Four-Operation Responsibility Matrix

| Operation | Definition | Current owner(s) | Evidence |
|---|---|---|---|
| **Ranking** | Ordering evidence/rules by priority for selection & display | `evidenceScorer.rankEvidence` (AI layer); `reasoningHierarchy` weights (domain layer); `buildExplanationContext.ts:127` sort (graph layer); `localVedicRulesEngine.ts:168-174` (rule order) | §4 — three independent orderings, no shared score persisted |
| **Eligibility** | Deciding what may enter `ExplanationContext`/catalog | `evidenceOwnership.classifyEvidenceOwnership` + `buildDomainEvidenceOwners` (`evidenceOwnership.ts:22-99`); `buildExplanationContext` gates (duplicate/conflict, cap, assessment/rule linkage); `claimCatalog.add` per-candidate `validateAi02Claims` (`claimCatalog.ts:17-28`) | §6, §8 — layered, all diagnostic-bearing |
| **Selection** | Choosing the bounded provider-visible claim set | `buildClaimCatalog` (`claimCatalog.ts:12-67`) on server; `buildLocalAi02Claims` (`buildLocalAi02Claims.ts:6-20`) client-side; provider's 1–24 pick enforced by `translate` (`claimCatalog.ts:53-65`) | §8 — canonical-first insertion, aggregate `omitted` |
| **Validation** | Checking submitted claims against authoritative graph | `validateAi02Claims` (`validateAi02Claims.ts:26-103`) — sole validator, invoked at catalog admission, local construction, and `mapAi02Result` (`aiExplanationService.ts:275`) | §7 — graph-only; no package closure |

## 11. Consolidated Responsibility Ownership Matrix

| Concern | Single owner? | Owner | Notes |
|---|---|---|---|
| Evidence semantic identity | Yes | `evidenceIdentity.ts` + `reasoningHierarchy.classifyReasoningEvidence` | fallbacks to occurrence id documented |
| Domain dedup | Two owners | `deduplicateReasoningEvidence` (reasoning) vs `deduplicateCanonicalEvidence` (career mapper) | different MIXED semantics (§5.2) |
| AI-boundary ID conflict | Yes | `aiContextFactory.isEvidenceEqual` + throw sites | throws, unlike graph layer which diagnoses |
| Graph construction | Yes | `buildExplanationContext` | deep-frozen output |
| AI-layer ranking | Yes (but bypassed by graph) | `evidenceScorer.rankEvidence` | graph uses own sort |
| Domain weighting | Yes | `reasoningWeights.ts`/`reasoningHierarchy.ts` | not visible to AI layer |
| Claim protocol limits | Shared constants | `ai02ClaimTypes.ts` (256/128 KiB) vs `claimCatalog.ts` (80/24/12 KiB/2 KiB) | two limit layers, distinct purposes |
| AI-02 validation | Yes | `validateAi02Claims` | all paths converge here |
| Catalog construction/translation | Yes (server) | `claimCatalog.ts` | only server path has bounded catalog |
| Settlement/governance | Yes | `governanceService.finish` | DB-enforced invariants |
| Diagnostics | Split | `logOllamaDiagnostic` (transient stdout) vs `ExplanationContext.diagnostics`/`Ai02ValidationResult.diagnostics` (structured, returned) vs LA-07 audit tables (persisted, read-only) | §9.5-9.6 |

## 12. Selection-Package Closure Assessment

Classification of each dependency type (per §7.4, with sources). "Existing AI-02 requirement" is separated from "Future selection sufficiency" because validator non-enforcement is not a selection-policy decision.

| Dependency | Existing AI-02 requirement | Future selection sufficiency | Source |
|---|---|---|---|
| Claim target resolvable in authoritative `ExplanationContext` | Mandatory | n/a — validation invariant | `validateAi02Claims.ts:34-37,70-92` |
| Canonical claim selected (server path) | Not an AI-02 closure rule; AI-02 validates a submitted canonical claim, while catalog translation/pre-dispatch makes inclusion mandatory server-side | Unresolved; determine whether canonical conclusion is required in every DES-02 package | `validateAi02Claims.ts:70-72`; `claimCatalog.ts:29-34,53-56`; `realExplanationService.ts:242-244` |
| Relationship endpoint findings co-submitted | Not enforced by current validator | Unresolved; determine by task and relationship semantics | `validateAi02Claims.ts:34-37,77-80`; `validateAi02Claims.test.ts:22-29` |
| Rule-associated findings co-submitted | Not enforced by current validator | Unresolved; determine by explanation requirements | `validateAi02Claims.ts:34-37,81-92`; `validateAi02Claims.test.ts:22-29` |
| Selected-period polarity/reference (when task context built) | Task-specific mandatory under current validator | Unresolved; determine whether additional period-sufficiency rules are needed | `validateAi02Claims.ts:41-45,55-56` |
| Provider claim count 1–24, unique aliases, kind match | Not an AI-02 rule by itself; AI-02 validates submitted shape/limits/uniqueness, while catalog translation enforces the server alias contract | Unresolved; determine the DES-02 capacity contract independently of the provider picker | `claimCatalog.ts:53-63`; `validateAi02Claims.ts:30-33,59-68` |
| AI-02 validation on/off per task | Task policy, not package closure | Unresolved for tasks currently `LOCAL_LEGACY` | `aiAssistantTaskPolicy.ts:32-39,57` |
| QUALIFIES/MODIFIES/DOES_NOT_ESTABLISH closure semantics | Not enforced by current validator; no producer emits these types | Unknown — no producer or sufficiency semantics exist | `explanationContextTypes.ts:23`; `buildExplanationContext.ts:168` |

Rows marked "Not enforced by current validator" record only what AI-02 checks today. They do not decide whether a useful explanation package is sufficient; that remains a DES-02 selection-policy question.

## 13. Test Coverage Matrix

| Area | Existing tests | Coverage | Gaps |
|---|---|---|---|
| `buildExplanationContext` | `src/ai/context/__tests__/buildExplanationContext.test.ts` (~215 lines: canonical per task, dedup-conflict equality, truncation, selected-period refs, option validation) | Good | No test asserting ranking-metadata absence/presence contract; no QUALIFIES/MODIFIES producer tests (none exist) |
| `validateAi02Claims` | `src/ai/validation/__tests__/validateAi02Claims.test.ts` | Good for graph-only semantics, INVENTED_ID, polarity, period refs, local-claims builder | No package-closure tests (consistent with non-enforcement); no fuzz/property tests |
| `deduplicateReasoningEvidence` | `src/domain/reasoning/deduplicateEvidence.test.ts` (44 matches), `canonicalEvidenceIdentity.contract.test.ts` | Strong (determinism, permutation, conflicts, round-trip) | Interaction with downstream truncation untested |
| Identity/conflict at AI boundary | `aiContextFactory.test.ts`, `aiContextSanitization.test.ts`, `careerStructuralEvidenceIdentity.test.ts`, `canonicalCareerEvidenceMapper.test.ts` | Partial-good | `isEvidenceEqual` array-order sensitivity vs `areAiEvidenceRecordsIdentical` sorted-set semantics divergence untested cross-layer |
| Selected-period index | `selectedPeriodEvidenceHelper.test.ts`, `selectedPeriodProjection.test.ts`, `selectedPeriodRules.test.ts` | Good | — |
| Claim catalog | `server/tests/realExplanation.test.ts:~89-124` (omitted counts, canonicalOmitted, translate throws, PARTIAL downgrade) | Partial | **No dedicated `claimCatalog.test.ts`**; `MAX_BYTES`/`MAX_CHOICES` boundaries untested; no per-item omission-reason tests (none exist to test) |
| AI-03 mapping | `mapAi03ClaimResponse` via `server/tests/ollamaDevelopment.test.ts:139`, `OpenAiResponseMapper.test.ts`, `ai03ClaimIntegration.test.ts` | Good for reject paths | Single generic error — failure-reason coverage N/A |
| Service integration | `aiExplanationService.test.ts` (incl. `buildLocalAi02Claims` at 1789), `ai00EvidenceResolutionAudit.test.ts`, `buildProductAiContext.test.ts` | Good | — |
| Governance/settlement | `server/tests/governance.test.ts`, `migrations.integration.test.ts`, `liveRelease.test.ts`, `production.test.ts` | Good | — |
| Diagnostics | none dedicated | — | `ollama_catalog_ready` fields untested for content (transient stdout) |

## 14. Known Architectural Gaps

1. **Provenance loss at `DomainEvidence → AiEvidence`** — `relatedEvidenceIds`, `rootEvidenceIds`, `provenance`, and `sourceRecordId` are dropped (`aiContextFactory.ts:1504-1625`); reasoning-trace and dedup-trace structures never reach `ExplanationContext`. §3.3.1 classifies these fields by possible necessity, but they should not all be restored automatically. **Observed; DES-02 necessity Unknown.**
2. **Three independent orderings** — `evidenceScorer`, domain weights, and `buildExplanationContext.ts:127` sort; no persisted rank/score. The graph ordering is not merely presentational: with the default supplemental cap it truncates non-PRIMARY findings and thereby affects graph membership, relationship/rule eligibility, and catalog order. Future ordering ownership is unresolved; `rankEvidence` must not be adopted solely because it is reusable. **Observed mechanics; ownership Unknown.**
3. **Dedup semantic divergence** — `deduplicateReasoningEvidence` merges direction conflicts to MIXED; `deduplicateCanonicalEvidence` refuses to merge MIXED groups. The policies may be legitimate at different semantic boundaries; unification requires proof that they perform the same operation. **Observed; rationale Inferred.**
4. **Conflict-policy asymmetry** — `aiContextFactory` throws on ID conflict; `buildExplanationContext` diagnoses-and-excludes; `buildSelectedPeriodEvidenceIndex` marks ambiguous. Three different severities for the same class of defect. **Observed.**
5. **`SELECTED_PERIOD_ANALYSIS` dead complexity under default policy** — richest projection/validation branches exist but the task is `LOCAL_LEGACY` (`aiAssistantTaskPolicy.ts:38`), so `ExplanationContext` is only built if a caller opts in. **Observed; intent Unknown.**
6. **Aggregate-only omission accounting** — `omitted` count without reasons/IDs hampers diagnosis; only dev-mode stdout diagnostic partially compensates. **Observed.**
7. **Unused relationship types** — `QUALIFIES`/`MODIFIES`/`DOES_NOT_ESTABLISH` have no producer. **Observed.**
8. **AI-02 validates references, not sufficiency** — a provider can return PASS with a minimal claim set; nothing measures coverage of the graph. **Observed.**

## 15. Explicit Unresolved Questions

1. Is the dual weighting system (AI heuristic vs domain `reasoningWeights`) intentional separation or technical debt? **Unknown.**
2. Which ordering should own future explanation selection, and do `evidenceScorer`, domain weights, and `buildExplanationContext` ordering have task-consistent semantics? **Unknown.**
3. Should `SELECTED_PERIOD_ANALYSIS` (and other `LOCAL_LEGACY` tasks) ever run under `ENFORCE`/AI-02 in production? **Unknown.**
4. Is dropping `relatedEvidenceIds`/`rootEvidenceIds`/`provenance`/`sourceRecordId` at the AI boundary an intentional minimization or an oversight, and which fields are essential for deterministic selection versus outside the selection graph? **Unknown.**
5. Are the three conflict-severity policies (throw / diagnose / ambiguous) deliberately layered? **Unknown.**
6. Do the two dedup implementations perform the same semantic operation, or are the MIXED-policy differences legitimate at their respective boundaries? **Unknown.**
7. What package-closure or sufficiency rules should DES-02 require for relationship endpoints and rule-associated findings? **Unknown.**
8. Is aggregate `omitted` sufficient for production audit, or should per-item omission diagnostics be retained in an internal selection result before deciding whether persistence is required? **Unknown.**
9. Does the current `ExplanationContext` contain enough task and provenance information to determine a bounded eligible package before provider dispatch safely? **Unknown.**

## 16. DES-02 Contract Assessment (PROPOSED — NOT IMPLEMENTED)

### 16.1 Current flow versus illustrative future flow

Current server path (**Observed**): `ExplanationContext` → `buildClaimCatalog` (per-candidate eligibility checks, fixed canonical → ASSESSMENT → EVIDENCE → relationships → rules insertion, `MAX_BYTES`/`MAX_CHOICES`/2048-byte limits, aggregate `omitted`) → provider returns an AI-03 claim response → AI-03 parse → alias translation (which enforces the 1–24 selected-claim window) → AI-02 validation → governance/settlement. The client local-rules path differs before validation but still converges on AI-02 validation.

Illustrative future flow (**Illustrative architecture only — DES-01 has not implemented or approved this flow**): `ExplanationContext` → deterministic selection handling task relevance, dependency policy, capacity, provenance and omission reasons → bounded eligible claim catalog → optional provider narration/formatting → existing AI-02 validation and governance.

Key architectural insight (**Proposed**): the selector should potentially determine the bounded package **before** a provider is called; the provider should not be responsible for discovering the most important evidence from a large, arbitrarily ordered catalog. A DES-02 investigation question is whether the current `ExplanationContext` contains enough task and provenance information to do that safely (§15, question 9).

### 16.2 Contract assessment

Any DES-02 "deterministic evidence selection" contract must reckon with the following **Observed** realities:

- A single authoritative selection point does not exist today: ordering happens in multiple places, eligibility is layered, and selection differs between server (bounded catalog) and client (local claims builder) paths.
- Ranking metadata is not persisted into `ExplanationContext`. A deterministic selector could maintain ranking and omission metadata in an internal selection result without changing `ExplanationContext` or production persistence; a schema change is an option only if that metadata must cross a boundary or be persisted.
- Package closure is absent by design. If DES-02 requires closed packages, submission-side dependency checks are a possible implementation, not an established necessity.
- Omission accounting lacks per-item reasons in the catalog result. Selection diagnostics could be evaluated in memory before deciding whether persistence is required.
- Provenance fields needed for end-to-end traceability are dropped at the AI boundary. Only fields proven essential for deterministic selection should be restored or re-derived; §3.3.1 warns against restoring every domain provenance field.

### 16.3 DES-02 decisions and options — not prerequisites

DES-02 should first establish the **minimum information contract**, then decide where that information belongs: an internal selection result, an `ExplanationContext` extension, catalog telemetry, or persisted audit records are all possible options. Schema or persistence changes are **not** prerequisites unless DES-02 demonstrates them unavoidable.

Possible decision points (**Proposed**):

- (a) Establish the intended semantics and ownership of each ordering; do not assume `evidenceScorer.rankEvidence` is the universal ranking authority (§4.5).
- (b) Decide which ranking, omission, dependency, and provenance fields are essential for deterministic selection versus audit-only.
- (c) Decide package-closure/sufficiency policy per dependency type; validator non-enforcement does not answer that question (§7.4, §12).
- (d) Decide whether omission diagnostics remain in memory, enter catalog output, or require persistence.
- (e) Resolve whether dedup and conflict policies are the same semantic operation or legitimately boundary-specific (§5.4).
- (f) Resolve the `SELECTED_PERIOD_ANALYSIS` policy question before relying on its projection semantics.

## 17. DES-01 Acceptance Checklist

| Criterion | Status | Evidence |
|---|---|---|
| Branch/HEAD/git-status recorded before inspection | Met | §2.1 |
| DES-01A provenance traced & matrix produced | Met | §3 |
| DES-01B ranking ownership & matrix produced | Met | §4 |
| DES-01C identity/dedup & conflict semantics | Met | §5 |
| DES-01D graph completeness & eligibility | Met | §6 |
| DES-01E AI-02 closure semantics verified incl. tests | Met | §7 (graph-only confirmed; no closure tests exist because none is enforced) |
| DES-01F capacity constants/order/omission/translate verified | Met | §8 |
| DES-01G provider/audit boundaries & invariants | Met | §9 |
| Four-operation responsibility matrix | Met | §10 |
| Responsibility ownership matrix | Met | §11 |
| Closure classification separates current AI-02 enforcement from DES-02 selection sufficiency | Met | §7.4, §12 |
| Ordering responsibility and truncation effect analyzed; no `rankEvidence` default assumption | Met | §4.5, §14.2 |
| Dropped provenance fields classified by necessity; no blanket restoration | Met | §3.3.1, §14.1 |
| Dedup boundary semantics documented; unification not assumed | Met | §5.4, §14.3 |
| DES-02 prerequisites reframed as options; illustrative flow labeled | Met | §16 |
| Test coverage matrix with gaps | Met | §13 |
| Architectural gaps, unresolved questions, DES-02 assessment/options, checklist | Met | §14-17 |
| Findings labeled Observed/Inferred/Proposed/Unknown | Met | throughout |
| No inference presented as contract; no new scoring formula proposed | Met | §2.2, §16 |
| Only `docs/architecture/DES-01-deterministic-evidence-selection-audit.md` changed; no source/test/config changes | Verified post-write (§18) | §18 |

## 18. Post-Write Verification

Executed after the requested DES-01 revisions at HEAD `0a05d8c4f663d859b5f9bb47e24d971b18a8c8c5`:

- `git diff --check` → clean (no output).
- `git status --porcelain` → ` M docs/architecture/DES-01-deterministic-evidence-selection-audit.md` — only the audit document is modified; no staged changes.
- `git diff --name-only` → only `docs/architecture/DES-01-deterministic-evidence-selection-audit.md`.
- `git diff --stat` → one file changed.
- Confirmed: no production source, test, fixture, config, manifest, or lockfile was created, modified, or deleted.
