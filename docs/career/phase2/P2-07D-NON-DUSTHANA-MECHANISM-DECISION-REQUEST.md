# P2-07D Non-Dusthana Mechanism Decision Request

## Purpose and context

This document requests the domain owner's contract for mapping non-dusthana career-pattern classifications to `CareerMechanismType` values before any resolver rule is written.

The resolver registry currently contains only the three proven dusthana rules: `RULE_MECHANISM_PATTERN_DUSTHANA_8_10`, `RULE_MECHANISM_PATTERN_DUSTHANA_12_10`, and `RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10`. Non-dusthana families currently resolve to no candidates and are effectively `UNAVAILABLE` downstream.

Every emitted mechanism type MUST be an existing member of the `CareerMechanismType` union in [`careerMechanismTypes.ts`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts). This decision cannot introduce new mechanism types. Names such as `KENDRA_TRIKONA` are pattern classifications, not mechanism types.

Any future rule must conform to [`CareerMechanismResolutionRule`](../../../src/domain/career/careerMechanism/resolver/careerMechanismResolverTypes.ts): declare its `pathway`; implement `applies()` guarded on real establishing edges using canonical predicates; and implement `resolve()` so it returns only registry-valid mechanism types.

> **Guardrail:** No registry rule will be added until this contract is confirmed and the P2-06 evidence contract is frozen. Do not repeat the earlier empty-resolve KENDRA_TRIKONA placeholder.

## Current fail-closed status

**Status: All five families remain inactive pending explicit owner confirmation; no deferral decision is recorded as approved.** There is no durable reference to an owner approval message, issue, or commit. No mechanism mapping, family-specific evidence contract, or resolver rule is approved; the existing resolver suite continues to pin the fail-closed behavior.

`careerMechanismResolverRules.ts` documents the staged per-family implementation template: explicit rule ID and pathway, canonical establishing-edge predicates with the provenance intersection invariant, existing `PatternLevelEstablishingEvidence`/source firewall, existing mechanism types only, deterministic precedence/deduplication, and the required family-specific tests. The template is documentation only; no rule is instantiated or registered.

No owner decision has been recorded as approved for any family. The mapping and evidence-contract fields below remain unapproved and `TBD`; they must be completed and frozen before any future activation in a separate per-family PR. No empty placeholder rule is permitted.

## Owner decision register

For each family below, complete every owner-decision field. Outputs must be selected only from the existing `CareerMechanismType` union. The classifications listed are the known emitted classifications to decide against; they are not proposed mechanism mappings.

### CAREER_HOUSE_NETWORK family

**Status: Inactive pending explicit owner confirmation; no deferral decision is recorded as approved.**

Known classifications:

- `CAREER_HOUSE_NETWORK`
- `WEALTH_TO_SERVICE_TO_PROFESSION_TO_GAINS`
- `COMMUNICATION_TO_WORK_TO_PROFESSION_TO_GAINS`
- `CREATIVE_DHARMA_TO_PROFESSION`
- `SERVICE_TO_PROFESSION_TO_GAINS`
- `PROFESSION_TO_GAINS`

`CAREER_HOUSE_NETWORK` is a structural carrier per `classifyGenericCareerNetwork`, not by itself a claim of career significance, strength, qualification, or positive outcome. The owner must specify whether and how it is scoped so the generic carrier does not overstate what its establishing relationships support.

#### Runtime evidence (observed 2026-12)

Observed on the canonical Patna chart (`1988-05-08T09:30:00+05:30`, `25.75°N, 85.4167°E`, `Asia/Kolkata`, Lahiri):

- A 6–8–11 shared-participant `STAR` pattern (`CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:LORD_OF:PLANET:MARS→HOUSE:11|LORD_OF:PLANET:MARS→HOUSE:6`) with hub participant `MARS` (`PLANET:MARS`, primary role `CORE`) and establishing edges `LORD_OF:PLANET:MARS→HOUSE:11` and `LORD_OF:PLANET:MARS→HOUSE:6` was detected (`patternCandidateCount: 1`).
- It passed the orchestrator eligibility gate as `INSUFFICIENT_DATA` (`METHODOLOGY_NOT_FROZEN: structural strength methodology not frozen`; `eligiblePatternCount: 1`, `qualifiedPatternCount: 0`).
- It reached mechanism resolution (`roleAssignmentSkippedPatternCount: 0`, `networkResolutionStatus: RESOLVED`) and correctly emitted zero mechanism candidates (`resolvedMechanismCount: 0`) with `INFO` diagnostic `ORCHESTRATION_NO_MECHANISM_RULE_MATCHED_CAREER_PATTERN` (`ORCHESTRATION_NO_MECHANISM_RULE_MATCHED_CAREER_PATTERN_CAREER_PATTERN:...`).
- This validates the documented fail-closed contract and provides a concrete minimal instance for scoping `applies()` before any rule is written.

| Owner decision | Decision (owner to complete) |
|---|---|
| `CareerMechanismType[]` outputs, by classification (or explicitly shared across classifications) | TBD — |
| Required establishing evidence: required edges/relationships and participant roles | TBD — |
| Rejection conditions: when the rule must NOT apply | TBD — |
| Incomplete evidence behavior: emit nothing or emit a structural candidate | TBD — |
| Is this family's P2-06 evidence contract frozen? (yes/no) | TBD — |

#### Draft proposal (awaiting owner confirmation)

> **Note:** Every item below is **PROPOSED — pending owner sign-off**. The `TBD —` owner-decision table above and the `## Sign-off` table remain unapproved and unchanged until the owner explicitly confirms and freezes the contract.

| Draft field | Proposed value (awaiting owner confirmation) |
|---|---|
| Mechanism outputs scoped by tier composition | `PROPOSED — pending owner sign-off`: For supporting+challenging mixed networks mediated by a single participant, draw candidate types from existing `CareerMechanismType` union members such as `SERVICE_EMPLOYMENT`, `COMPETITION`, `TRANSFORMATION`, and `CRISIS_MANAGEMENT`. `PROFESSIONAL_GAINS` is explicitly flagged as pending the borderline-domain taxonomy-freeze review before use (`careerMechanismTypes.ts`). |
| Required establishing evidence | `PROPOSED — pending owner sign-off`: A hub participant with ≥2 establishing edges (`OCCUPIES`, `ASPECTS`, `CONJUNCT`, `EXCHANGES`) into distinct career-relevant houses; `LORD_OF`-only connectivity is insufficient. |
| Rejection conditions | `PROPOSED — pending owner sign-off`: Reject single-edge hubs, supporting-edge-only networks, and networks with no supporting-tier house. |
| Incomplete evidence behavior | `PROPOSED — pending owner sign-off`: Emit a structural candidate, consistent with the resolver's documented `INSUFFICIENT_DATA` passthrough. |
| P2-06 evidence contract freeze | `PROPOSED — pending owner sign-off`: Left open for the owner to decide and record before any rule is added. |

### KENDRA_TRIKONA family

**Status: Inactive pending explicit owner confirmation; no deferral decision is recorded as approved.**

Known classifications emitted by `kendraTrikonaDetector.ts`:

- `DHARMA_KARMA_ALIGNMENT`
- `AUTHORITY_PATTERN`
- `PROFESSIONAL_RISE_PATTERN`

| Owner decision | Decision (owner to complete) |
|---|---|
| `CareerMechanismType[]` outputs, by classification (or explicitly shared across classifications) | TBD — |
| Required establishing evidence: required edges/relationships and participant roles | TBD — |
| Rejection conditions: when the rule must NOT apply | TBD — |
| Incomplete evidence behavior: emit nothing or emit a structural candidate | TBD — |
| Is this family's P2-06 evidence contract frozen? (yes/no) | TBD — |

### UPACHAYA_PROGRESSION family

**Status: Inactive pending explicit owner confirmation; no deferral decision is recorded as approved.**

Known classification:

- `UPACHAYA_PROGRESSION`

Existing but unwired candidate chain in `careerPatternClassificationRules.ts`:

- `UPACHAYA_MECHANISM_CHAIN` = `SELF_EFFORT`, `SKILL_DEVELOPMENT`, `PROFESSIONALIZATION`, `PROFESSIONAL_GAINS`

The chain is recorded as an existing candidate only; the owner must confirm whether this is the intended mapping and whether its evidence contract is frozen.

| Owner decision | Decision (owner to complete) |
|---|---|
| `CareerMechanismType[]` outputs, including explicit confirmation or rejection of the existing candidate chain | TBD — |
| Required establishing evidence: required edges/relationships and participant roles | TBD — |
| Rejection conditions: when the rule must NOT apply | TBD — |
| Incomplete evidence behavior: emit nothing or emit a structural candidate | TBD — |
| Is this family's P2-06 evidence contract frozen? (yes/no) | TBD — |

### PARIVARTANA_YOGA family

**Status: Inactive pending explicit owner confirmation; no deferral decision is recorded as approved.**

Known sub-types:

- `SERVICE_PROFESSION_EXCHANGE`
- `DHARMA_KARMA_EXCHANGE`
- `TRANSFORMATION_PROFESSION_EXCHANGE`
- `GAINS_PROFESSION_EXCHANGE`

| Owner decision | Decision (owner to complete) |
|---|---|
| `CareerMechanismType[]` outputs, by sub-type (or explicitly shared across sub-types) | TBD — |
| Required establishing evidence: required exchange edges/relationships and participant roles | TBD — |
| Rejection conditions: when the rule must NOT apply | TBD — |
| Incomplete evidence behavior: emit nothing or emit a structural candidate | TBD — |
| Is this family's P2-06 evidence contract frozen? (yes/no) | TBD — |

### CAREER_YOGA_STRUCTURE family

**Status: Inactive pending explicit owner confirmation; no deferral decision is recorded as approved.**

Known classification from `careerYogaDetector.ts`:

- `CAREER_YOGA_STRUCTURE`

| Owner decision | Decision (owner to complete) |
|---|---|
| `CareerMechanismType[]` outputs | TBD — |
| Required establishing evidence: required yoga relationships/edges and participant roles | TBD — |
| Rejection conditions: when the rule must NOT apply | TBD — |
| Incomplete evidence behavior: emit nothing or emit a structural candidate | TBD — |
| Is this family's P2-06 evidence contract frozen? (yes/no) | TBD — |

## Sign-off

| Owner | Decision date | All family mappings and evidence contracts confirmed? | Status |
|---|---|---|---|
| Not recorded | — | No; an auditable approval reference is required | All five families inactive pending explicit owner confirmation; no deferral decision is recorded as approved |
