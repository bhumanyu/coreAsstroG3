# CW-01 — Decision Record

**Document-set version:** CW-01 v0.2.0
**Status:** IMPLEMENTED — APPROVAL PENDING
**Decision state:** CW01-DR-08 APPROVED; earlier decisions remain PROPOSED unless explicitly superseded
**DR-08 historical approval base SHA:** `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`
**CW-01B contract-freeze SHA:** `287394e0a98956493519880e481ac5b1e8bf1619`
**CW-01B tested candidate SHA:** `85d9094423a4ed3a0759dd45e546f02da7cb4e5f`
**CW-01B final branch head (PR #218, report-only successor):** `890d3a2b9f77a6fc99cddb9f9655a910b2d6dcee`
**Proposal date:** 2026-12-05
**Approval date:** None recorded

`IMPLEMENTED — APPROVAL PENDING` records engineering status, not predictive validation or release certification. CW01-DR-08 records the explicit user-provided approval for the relationship-aware hierarchy scope. It supersedes the earlier strict-veto proposal only for the scope stated below. Other decision areas remain pending; authorship, tests, and merge do not approve a decision.

## 1. Decision summary

| ID | Decision | Status | Required owner(s) | Durable approval reference |
|---|---|---|---|---|
| CW01-DR-01 | Career linkage | PROPOSED | Career Domain Owner | PENDING |
| CW01-DR-02 | Wealth linkage | PROPOSED | Wealth Domain Owner | PENDING |
| CW01-DR-03 | Domain role semantics/catalogues | PROPOSED | Career and Wealth Domain Owners | PENDING |
| CW01-DR-04 | MD/AD/PD hierarchy and P1 ruling | PROPOSED | Career and Wealth Domain Owners; Reasoning Architecture Owner | PENDING |
| CW01-DR-05 | Evidence and period identity | PROPOSED | Domain Owners; Architecture Owner | PENDING |
| CW01-DR-06 | Completeness and missing/conflict semantics | PROPOSED | Domain Owners; Validation Owner | PENDING |
| CW01-DR-07 | Confidence disposition | PROPOSED | Domain Owners; Validation Owner | PENDING |
| CW01-DR-08 | Relationship-aware hierarchy and enumerated status mappings | APPROVED | Bhumanyu (role not specified in approval) | Recorded in this entry; no external receipt ID |

Each proposal carries the following record fields:

- **Owner:** role listed above; individual owner not recorded.
- **Date:** proposal recorded `2026-12-05`; this is not an approval date.
- **Reference:** this decision ID and relevant CW-00/source-audit sections.
- **Contract version:** `CW-01 v0.2.0`.
- **Decision-specific candidate SHA:** pending for DR-01–DR-07 (no approved decision candidate asserted); distinct from the CW-01B engineering candidate in the header.
- **Receipt/status:** `PENDING`; status remains `PROPOSED`.

## 2. Decision details

### CW01-DR-01 — Career linkage

- **Proposal:** Career linkage uses only Career-owned C4–C8 evidence through the existing C9 path. A natural-significator label alone cannot establish linkage. C5/C6 evidence-ID absence remains explicit.
- **Basis:** CW-00 v1.1.0 §§3–4; [CW-01A Source Audit](CW-01-SOURCE-AUDIT.md) §3; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §2.
- **Rejected alternatives (proposal):** natural-significator-only linkage; parsing generated IDs to infer missing C5/C6 provenance; importing Wealth evidence.
- **Owner/date/reference/version/SHA:** Career Domain Owner (individual pending); proposed 2026-12-05; `CW01-DR-01`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-02 — Wealth linkage

- **Proposal:** Reuse `wealthDashaEvaluator` only through the existing domain adapter as bounded timing/linkage evidence. It does not define a complete per-planet Wealth role or activation. No natural-significator-only linkage, Career import, or D2 promotion.
- **Basis:** CW-00 v1.1.0 §§3–6; [CW-01A Source Audit](CW-01-SOURCE-AUDIT.md) §4; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §3.
- **Rejected alternatives (proposal):** duplicating or reinterpreting the timing evaluator as a full activation model; moving its behavior without an approved Wealth rule contract; borrowing Career rules; activating D2.
- **Owner/date/reference/version/SHA:** Wealth Domain Owner (individual pending); proposed 2026-12-05; `CW01-DR-02`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-03 — Role semantics and catalogues

- **Proposal:** Maintain separate versioned Career and Wealth catalogues. Each approved role must specify non-empty actual `ruleIds`, required/supporting evidence families, approval reference, and version. Until those fields and owner approval exist, role status is `NOT_ASSESSED`.
- **Basis:** CW-00 v1.1.0 §§3–4; [Linkage and Role Matrix](CW-01-DOMAIN-LINKAGE-AND-ROLE-MATRIX.md) §§1–4; existing Career C5 and C9 source vocabularies inventoried in [CW-01A](CW-01-SOURCE-AUDIT.md).
- **Rejected alternatives (proposal):** a shared Career/Wealth catalogue; generic role labels without a source rule and approval; treating a period-position label as a planet's domain role.
- **Owner/date/reference/version/SHA:** Career and Wealth Domain Owners (individuals pending); proposed 2026-12-05; `CW01-DR-03`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-04 — MD/AD/PD hierarchy and P1 ruling

- **Proposal:** The earlier strict-veto and P1 replacement proposal is superseded by approved CW01-DR-08 for its enumerated rows. Other compatibility and combination rows remain pending.
- **Basis:** CW-00 v1.1.0 §5; [CW-01A](CW-01-SOURCE-AUDIT.md) §5; [Hierarchy Contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md) §§1–5; CW01-DR-08.
- **Rejected alternatives (proposal):** supportive PD overriding a non-activating MD; PD erasing challenging AD; resolving any effect by numeric ranking; assuming an unapproved legacy combination is resolved.
- **Owner/date/reference/version/SHA:** Career and Wealth Domain Owners plus Reasoning Architecture Owner (individuals pending); proposed 2026-12-05; `CW01-DR-04`; CW-01 v0.2.0; candidate SHA pending; superseded within the CW01-DR-08 scope.
- **Approval receipt:** PENDING.

### CW01-DR-05 — Evidence and period identity

- **Proposal:** Separate canonical period reference, semantic identity, source occurrence identity, and actual rule identity/version. Preserve optional source period and parent IDs only when supplied upstream. Generated C9 keys are not source occurrence IDs or rule IDs.
- **Engineering follow-up:** Selected Career analysis reports its selected-node identity state. Current-path report-verdict propagation (`state` and `reportCompleteness`) remains a CW-01B acceptance item deferred to the C9/C11 integration PR (PR-3 or later); period-ID pass-through alone does not complete this identity contract.
- **Basis:** CW-00 v1.1.0 §4; [CW-01A](CW-01-SOURCE-AUDIT.md) §3; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §§1–4.
- **Rejected alternatives (proposal):** fabricating period/evidence/rule/root IDs; using generated IDs as rule IDs; merging distinct occurrences; deriving links by parsing strings.
- **Owner/date/reference/version/SHA:** Domain Owners and Architecture Owner (individuals pending); proposed 2026-12-05; `CW01-DR-05`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-06 — Completeness and missing/conflict semantics

- **Proposal:** Keep assessment completeness separate from effect and adopt CW-00's `MISSING`, `INSUFFICIENT_DATA`, `UNAVAILABLE`, `BLOCKED`, and `NOT_ASSESSED` meanings. `NOT_LINKED` is emitted only after a complete, available, approved linkage assessment. Preserve C6 resolved-empty semantics.
- **Basis:** CW-00 v1.1.0 and Evidence/Confidence Contract §§1–2; [CW-01A](CW-01-SOURCE-AUDIT.md) §§3,7; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §§5–7.
- **Rejected alternatives (proposal):** missing→not-linked; unavailable→zero/neutral; blocked→adverse; not-assessed→insufficient; collapsing completeness into effect.
- **Owner/date/reference/version/SHA:** Domain Owners and Validation Owner (individuals pending); proposed 2026-12-05; `CW01-DR-06`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

#### CW-01C — DR-05 / DR-06 implementation evidence (not approval)

- Exact base `69fad4f22297841940d9192eb9df13582f2dcbaa`. C4 owns the recorded structural occurrence ID; C7 already passes it through without reconstruction. CW-01C hardens unavailable/sentinel handling, deterministic equal-key ordering, producer-scoped collision quarantine and per-level diagnostic isolation at C7/linkage boundaries. The four identity namespaces and existing period assessment are retained.
- Scoped verification: see [CW-01C validation](CW-01C-VALIDATION-REPORT.md). No new rule, role, completeness vocabulary, confidence policy or relationship rule; C7 stays CONTEXT_ONLY. C5/C6 source coverage limitations and legacy generated C9 rule-key/root migration remain open.
- **DR-05 and DR-06 remain PROPOSED; receipts pending.** Engineering verification does not establish owner approval, predictive validity or release certification. DR-08 approval remains unchanged.

### CW01-DR-07 — Confidence disposition

- **Proposal:** Add no numeric confidence. The draft `ConfidenceAssessmentState` is limited to `NOT_ASSESSED | BLOCKED`. Existing numeric legacy fields are non-authoritative and are not copied into the CW-01 contract.
- **Basis:** CW-00 v1.1.0 §§4,6 and Evidence/Confidence Contract §3; [CW-01A](CW-01-SOURCE-AUDIT.md) §6; [Evidence Identity and Completeness](CW-01-EVIDENCE-IDENTITY-AND-COMPLETENESS.md) §7.
- **Rejected alternatives (proposal):** interpreting legacy 0/0.5/1 or heuristic values as calibrated confidence; using confidence to rank levels; using evidence count as a confidence score.
- **Owner/date/reference/version/SHA:** Domain Owners and Validation Owner (individuals pending); proposed 2026-12-05; `CW01-DR-07`; CW-01 v0.2.0; candidate SHA pending.
- **Approval receipt:** PENDING.

### CW01-DR-08 — Relationship-aware hierarchy

- **Decision:** Approve the relationship-aware model and its explicit matrix: MD governs; AD has independent result-giving capacity qualified by positional MD–AD relationship; PD is preserved as refinement. Approve `DOES_NOT_ACTIVATE / SUPPORTS / Any PD → PARTIALLY_ACTIVATES` with MD governing and AD dominant. For challenging MD, supportive AD plus favourable/neutral relationship resolves partial activation with a concurrent MD challenge; adverse relationship resolves to `CHALLENGES` with AD support retained as suppressed subordinate evidence. Unlisted combinations are `NOT_ASSESSED` with `finalEffect: null`.
- **Clarifications:** Add `UNKNOWN` to `resolutionStatus`; map incomplete relationship evidence to `INSUFFICIENT_DATA`, assessed-but-unclassified position to `NOT_ASSESSED`, and unavailable position producer to `UNAVAILABLE`; retain existing `CONTRADICTS`; treat legacy MD `ACTIVATES`/`PARTIALLY_ACTIVATES` branches as unapproved compatibility baseline and return `NOT_ASSESSED`/`null` until review.
- **Positional precedence:** Any adverse 6/8/12 trigger in the directional or reciprocal relative house makes the positional class `ADVERSE`; otherwise use AD-from-MD grouping. Preserve both house values and `reciprocalAdverse`.
- **Resolver scope and excluded rows:** This record approves only its enumerated hierarchy rows for the shared Career/Wealth resolver. It does not approve `DOES_NOT_ACTIVATE / CHALLENGES|CONTRADICTS`, `DOES_NOT_ACTIVATE / DOES_NOT_ACTIVATE`, or `CHALLENGES|CONTRADICTS / DOES_NOT_ACTIVATE`; those combinations remain `NOT_ASSESSED` with `finalEffect: null` in both domains. Their prior resolved implementations in `eee765f` were not supported by a separate owner decision and are reverted to the contract's fail-closed behavior.
- **Rejected alternatives:** Strict MD veto for all AD effects; unsupported lower-level promotion; treating an unassessed relationship as neutral; friendship overriding positional classification; numeric ranking; applying legacy resolver branches as approved rules.
- **Owner/date/scope/reference/version/SHA:** Bhumanyu (organizational owner role not stated in the response); 2026-12-05; hierarchy rows and four clarifications above; `CW01-DR-08`; CW-01 v0.2.0; base `bfc0ad07bbc8538caa80f6bc6079b9ebc4a77649`; candidate SHA pending.
- **Receipt:** Direct user confirmation captured in this session as “Bhumanyu”; this decision entry is the repository record. No external receipt identifier was provided.

#### CW-01B — Frozen Matrix Implementation Record

- **Matrix version:** CW-01 v0.2.0 (unchanged); **exact verified main base:** `38fa4c675c550bd5a72f0fc0999a37163a067c09` (PR #217 merged). This is a documentation/test alignment record under DR-08, not DR-09 or a domain decision. **No new approval asserted.** DR-08 remains APPROVED exactly as recorded above; DR-01–DR-07 remain PROPOSED/pending outside its explicitly superseded scope.
- **Four approved row groups:** non-activating MD + SUPPORTS AD → PARTIALLY_ACTIVATES (AD dominant); CHALLENGES or CONTRADICTS MD + ACTIVATES, STRONGLY_SUPPORTS or SUPPORTS AD → PARTIALLY_ACTIVATES for complete FAVOURABLE relationship, PARTIALLY_ACTIVATES for complete NEUTRAL relationship (both AD dominant with concurrent MD challenge), CHALLENGES for complete ADVERSE relationship (MD dominant; AD suppressed). MD always governs.
- **Unapproved/missing:** null finalEffect, status-specific UNKNOWN/INSUFFICIENT_DATA/UNAVAILABLE/NOT_ASSESSED, dominantLevel NONE, original evidence preserved; never invent PARTIALLY_ACTIVATES. PD cannot create, override or upgrade results; retain its original effect and evidence.
- **Relationship:** required only for challenging MD + supportive AD. Any supplied assessment must match both actual MD and AD planet identities, even outside relationship-required rows; mismatch precedes matrix resolution. Missing relationship is not neutral; no new relationship or friendship rule.
- **Compatibility:** `resolveDashaHierarchy` default is canonical; explicit `compatibilityBaseline: true` invokes non-canonical `resolveCompatibilityBaseline`. Compatibility results cannot feed C11 as activation authority or change any canonical timing/transit inputs; CW-01E owns remaining consumer migration. Preserve existing Wealth compatibility, no methodology change.
- **Test freeze:** [complete contract](CW-01-MD-AD-PD-HIERARCHY-CONTRACT.md) defines every cell of 9×9×9×9 and preservation rules; [validation report](CW-01B-VALIDATION-REPORT.md) records engineering results separately from approval and certification. No production changes are authorized merely by this freeze.

### Wealth per-planet Dasha catalogue approval policy

- **Rule-set semantics:** A registry row is an exact approval record for the catalogue entry, not a superset grant. Compare normalized rule-ID sets bidirectionally; reject empty, unrecorded, or duplicate IDs on either side. An additional registry rule ID requires a separately updated catalogue entry and approval record.
- **Version semantics:** Catalogue approval is gated to the current catalogue version. A version bump invalidates prior approvals until they are explicitly re-confirmed at the new version. Historical-version approvals are not supported; if needed later, add an explicit `approvedVersions` field to the registry row rather than weakening the current-version gate.
- **Implementation gate:** Approval alone does not establish an applied assessment. `ASSESSED` requires verified per-period, per-planet execution evidence: the evaluator accepts `WealthDashaRuleExecution` records (`ruleId`, `periodLevel`, `planet`, `producedEvidenceFamilies`, `evidenceIds`) and, for each approved catalogue entry, requires a matching execution for every `ruleId` at the exact period level and planet under assessment, with every `requiredEvidenceFamily` covered by the produced families of those executions. Caller-declared string arrays cannot produce `ASSESSED`. An approved entry with any rule ID lacking a matching execution record is `BLOCKED`; implemented entries whose produced evidence does not cover required families remain `NOT_ASSESSED`. Executions recorded for a different planet or period level never satisfy the check.
- **Integration boundary:** `ruleExecutions` is a domain-level capability with no live producer. No production path currently constructs `WealthDashaRuleExecution` records; the engine adapter calls `evaluateWealthPerPlanetDasha` without them. A future producer must convert validated Wealth rule results into execution records — each record must carry a nonempty canonical `periodId`, nonempty traceable `evidenceIds`, and produced families backed by those IDs. A producer must not construct executions from catalogue declarations (rule IDs or required families listed in `WealthDashaCatalogueEntry`) or from legacy timing evidence (`WealthDashaLegacyEvidence` / `WEALTH_DASHA_TIMING_001` observations), which remain bounded linkage evidence only. Executions are unique per `ruleId + periodLevel + planet + periodId`; duplicates are rejected as unimplemented with `WEALTH_DASHA_DUPLICATE_EXECUTION`, and an execution with empty `evidenceIds` contributes no families. Evidence records supplied via `evidenceRecords` are mandatory for `ASSESSED`: each claimed evidence ID must resolve to exactly one `WealthDashaEvidenceRecord` matching the execution's rule ID, evidence family, period level, planet, and `periodId`. A nonempty canonical `periodId` is mandatory on both the execution and the evidence record for `ASSESSED`; absent or empty identity is a rejection, never a match — absent-matches-absent does not satisfy a family, and unidentified executions or records emit `WEALTH_DASHA_PERIOD_IDENTITY_MISSING` alongside `WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING`. An execution that matches on `ruleId + periodLevel + planet` but lacks canonical `periodId` (or is assessed against a period lacking canonical `periodId`) is invalid provenance: it is never returned as an implementation match, the entry resolves `BLOCKED` via `WEALTH_DASHA_CATALOGUE_ENTRY_UNIMPLEMENTED` rather than `NOT_ASSESSED`, and `WEALTH_DASHA_PERIOD_IDENTITY_MISSING` is emitted. A concrete `periodId` mismatch between execution and period is likewise unimplemented but does not emit the identity-missing diagnostic. Unverified IDs never satisfy a family — when records are not supplied, or none resolve, the dimension remains `NOT_ASSESSED` with `WEALTH_DASHA_REQUIRED_EVIDENCE_PENDING` (plus `WEALTH_DASHA_EVIDENCE_RECORDS_UNAVAILABLE` when records were omitted entirely). An evidence ID shared by more than one record is ambiguous, satisfies nothing, and emits `WEALTH_DASHA_DUPLICATE_EVIDENCE_ID`.
- **Checklist — producer contract:** The canonical producer contract has landed: `periodId` is now required (non-optional) on `WealthDashaCanonicalPeriod` and is passed through verbatim from the Vimshottari `DASHA:V1` producer via the theme adapter, which emits no canonical periods when producer diagnostics are non-empty or identity is missing. `periodId` remains optional on `WealthDashaRuleExecution` and `WealthDashaEvidenceRecord` because no live producer constructs those records yet; when that producer lands, `periodId` becomes required (non-optional, nonempty) on both and producers must always supply it. `periodId` is period-local to a single chart calculation — all comparisons must stay within one evaluation scope (one report/analysis run); cross-run correlation requires an external stable chart/analysis identity, and embedding a chart ID in `DASHA:V1` is a pending decision. The fail-closed matching and invalid-provenance semantics above remain unchanged.
- **Four-state contract:** Catalogue evaluation progresses through four distinct states that must not be conflated: (1) `APPROVED` — an owner-approved catalogue entry resolved through the approval registry; (2) `IMPLEMENTED` — a `WealthDashaRuleExecution` record exists for each of the entry's rule IDs scoped to the current period level and planet; (3) `EVIDENCE_SATISFIED` — the produced evidence families of those executions cover every `requiredEvidenceFamily`; (4) `ASSESSED` — the dimension status returned only when every approved entry for that dimension reaches `EVIDENCE_SATISFIED`. `ASSESSED` certifies verified execution coverage only; it is not proven Wealth activation. `roleStatus` therefore remains `NOT_ASSESSED` until an actual Wealth role/linkage evaluation exists, and `linkageStatus`, `conditionStatus`, `direction`, and `activationEffect` are unchanged by catalogue recognition alone.
- **Scope/status:** This is the catalogue resolver and evaluator contract, not approval of any Wealth role or activation rule. The production catalogue and registry remain empty.

## 3. Approved vocabulary and receipts

CW01-DR-08 approves only the relationship-aware hierarchy scope stated in that entry. Other vocabulary and domain decisions remain pending:

- decision status: `PROPOSED | APPROVED | REJECTED | DEFERRED`;
- completeness: `FULL | PARTIAL | UNAVAILABLE`;
- CW-00 evidence/program states: `MISSING | INSUFFICIENT_DATA | UNAVAILABLE | BLOCKED | NOT_ASSESSED`;
- confidence assessment state: `NOT_ASSESSED | BLOCKED`;
- Career activation eligibility: existing `DIRECT | CONDITIONAL_ASPECT | NONE`;
- activation effect: existing `TimingActivationEffect` vocabulary only.

The seven earlier decisions remain pending except where CW01-DR-08 explicitly supersedes their hierarchy scope. Additional approvals require an individually identified authorized owner, date, exact scope, contract/catalogue version, durable reference, candidate SHA, and recorded receipt.

### CW-01E development execution instruction (not a domain decision)

Owner reports local checks passed and instructs assistant to ignore CI/build/test execution and work on PR. This permits development from fresh main `7e8efa4b9ffb8914ad76b7c187691febd8cdbae0` with owner-performed verification; no remote CI success, Gate-0 waiver, release approval or new Jyotish rule is inferred. E-01 candidate `53509fabd8816416d44053686ce788bc66942305`; stage acceptance pending manual execution. DR-05/DR-06 remain pending, DR-08 unchanged. No new DR number, approval receipt or owner role asserted.
