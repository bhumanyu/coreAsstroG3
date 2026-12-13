# P2-07D Non-Dusthana Mechanism Decision Request

## Purpose and context

This document records the domain owner's confirmed CAREER_HOUSE_NETWORK evidence contract for non-dusthana career patterns. Mechanism-type mappings and resolver rules remain deferred.

The resolver registry currently contains only the three proven dusthana rules: `RULE_MECHANISM_PATTERN_DUSTHANA_8_10`, `RULE_MECHANISM_PATTERN_DUSTHANA_12_10`, and `RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10`. Non-dusthana families currently resolve to no candidates and are effectively `UNAVAILABLE` downstream.

Every emitted mechanism type MUST be an existing member of the `CareerMechanismType` union in [`careerMechanismTypes.ts`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts). This decision cannot introduce new mechanism types. Names such as `KENDRA_TRIKONA` are pattern classifications, not mechanism types.

Any future rule must conform to [`CareerMechanismResolutionRule`](../../../src/domain/career/careerMechanism/resolver/careerMechanismResolverTypes.ts): declare its `pathway`; implement `applies()` guarded on real establishing edges using canonical predicates; and implement `resolve()` so it returns only registry-valid mechanism types.

> **Guardrail:** This implementation records the confirmed CAREER_HOUSE_NETWORK evidence contract only. It does not add or register a resolver rule; rule implementation follows after the predicate tests pass. Do not repeat the earlier empty-resolve KENDRA_TRIKONA placeholder.

## Current fail-closed status

**Status: The CAREER_HOUSE_NETWORK evidence contract is CONFIRMED per this review. Its resolver rule remains unimplemented. The other four families remain inactive pending explicit owner confirmation.**

`careerMechanismResolverRules.ts` documents the staged per-family implementation template: explicit rule ID and pathway, canonical establishing-edge predicates with the provenance intersection invariant, existing `PatternLevelEstablishingEvidence`/source firewall, existing mechanism types only, deterministic precedence/deduplication, and the required family-specific tests. The template is documentation only; no rule is instantiated or registered.

No mechanism-output mapping or resolver rule is approved for CAREER_HOUSE_NETWORK by this evidence-contract decision. The proposed mapping below remains pending owner sign-off; its predicate contract is confirmed, and resolver implementation remains a separate step. No empty placeholder rule is permitted.

## Owner decision register

The CAREER_HOUSE_NETWORK evidence contract below is confirmed; its mechanism-output mapping is proposed and pending owner sign-off. Other family decisions remain open. Any outputs must be selected only from the existing `CareerMechanismType` union. The classifications listed are the known emitted classifications to decide against; they are not proposed mechanism mappings.

### CAREER_HOUSE_NETWORK family

**Status: CONFIRMED per this review — predicate/evidence contract ratified; resolver rule not yet implemented.**

Known classifications:

- `CAREER_HOUSE_NETWORK`
- `WEALTH_TO_SERVICE_TO_PROFESSION_TO_GAINS`
- `COMMUNICATION_TO_WORK_TO_PROFESSION_TO_GAINS`
- `CREATIVE_DHARMA_TO_PROFESSION`
- `SERVICE_TO_PROFESSION_TO_GAINS`
- `PROFESSION_TO_GAINS`

`CAREER_HOUSE_NETWORK` is a structural carrier per `classifyGenericCareerNetwork`, not by itself a claim of career significance, strength, qualification, or positive outcome. Mechanism evaluation is scoped to the houses established by the evaluated hub participant, not the full `pattern.houses` set.

#### Runtime evidence (observed 2026-12)

Observed on the canonical Patna chart (`1988-05-08T09:30:00+05:30`, `25.75°N, 85.4167°E`, `Asia/Kolkata`, Lahiri):

- A 6–8–11 shared-participant `STAR` pattern (`CAREER_PATTERN:CAREER_HOUSE_NETWORK:CAREER_HOUSE_NETWORK:HOUSES:6,8,11:TOPOLOGY:STAR:RELATIONSHIPS:LORD_OF:PLANET:MARS→HOUSE:11|LORD_OF:PLANET:MARS→HOUSE:6`) with hub participant `MARS` (`PLANET:MARS`, primary role `CORE`) and establishing edges `LORD_OF:PLANET:MARS→HOUSE:11` and `LORD_OF:PLANET:MARS→HOUSE:6` was detected (`patternCandidateCount: 1`).
- It passed the orchestrator eligibility gate as `INSUFFICIENT_DATA` (`METHODOLOGY_NOT_FROZEN: structural strength methodology not frozen`; `eligiblePatternCount: 1`, `qualifiedPatternCount: 0`).
- It reached mechanism resolution (`roleAssignmentSkippedPatternCount: 0`, `networkResolutionStatus: RESOLVED`) and correctly emitted zero mechanism candidates (`resolvedMechanismCount: 0`) with `INFO` diagnostic `ORCHESTRATION_NO_MECHANISM_RULE_MATCHED_CAREER_PATTERN` (`ORCHESTRATION_NO_MECHANISM_RULE_MATCHED_CAREER_PATTERN_CAREER_PATTERN:...`).
- This validates the documented fail-closed contract and provides a concrete minimal instance for scoping `applies()` before any rule is written.

| Owner decision | Decision / status |
|---|---|
| `CareerMechanismType[]` outputs, by classification (or explicitly shared across classifications) | **PROPOSED — pending owner sign-off.** See tier-composition mapping below. |
| Pattern-establishment vs mechanism-establishment | **CONFIRMED:** Separate concepts. Common-lord promotion is retained conditionally at both layers with explicit provenance; it does not imply career significance or qualification. |
| Establishing relationships | **CONFIRMED:** `OCCUPIES`, `ASPECTS` (planet→house and lord↔lord), `CONJUNCT`, and `EXCHANGES` establish binary evidence at the resolver layer. Strength evaluation is deferred to qualification/synthesis; no numeric weights. |
| `LORD_OF` | **CONFIRMED:** Establishing only through the existing common-lord-only promotion in `careerPatternPredicates.ts`; supporting otherwise. It never substitutes for establishing evidence. |
| STAR minimum and scope | **CONFIRMED:** The hub must have at least two distinct establishing relationship IDs. Established houses are deduplicated by house ID; mechanism evaluation uses only that hub's established-house set, not all of `pattern.houses`. |
| Lord-to-lord attribution | **CONFIRMED:** Attribute only pair houses that the participating hub lords. The other planet's house is not attributed to the hub solely because it is the edge's other endpoint. |
| Incomplete evidence | **CONFIRMED:** Emit a structural candidate, consistent with the resolver's `INSUFFICIENT_DATA` passthrough. |
| P2-06 evidence contract | **CONFIRMED per this review** for the CAREER_HOUSE_NETWORK predicate/evidence contract. |

#### Proposed mechanism outputs by tier composition

**Status: PROPOSED — pending owner sign-off.** These outputs are not confirmed.

| Tier composition | Proposed `CareerMechanismType` candidates |
|---|---|
| Supporting-only | `SERVICE_EMPLOYMENT`, `COMPETITION`, `WORK_ENVIRONMENT`, `ADMINISTRATIVE_FOUNDATION`, `STABILITY` |
| Challenging-only | `TRANSFORMATION`, `CRISIS_MANAGEMENT`, `RESEARCH`, `INVESTIGATION`, `ISOLATED_ENVIRONMENT`, `EXPENDITURE` |
| Mixed | The union of the supporting-only and challenging-only candidates, emitted as separate candidates with per-candidate provenance. No `MIXED` mechanism type is emitted; see the [MIXED-type removal rationale in `careerMechanismTypes.ts:42`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts#L42). |
| Taxonomy-freeze exclusions | **EXCLUDED pending taxonomy freeze:** `PROFESSIONAL_GAINS`, `BANKING_FINANCE`, `INSURANCE`, `TAXATION`, `COMPLIANCE`, `FOREIGN_WORK`, `REMOTE_WORK`, `INSTITUTIONAL_WORK` |

#### Proposed resolver eligibility contract

**PROPOSED — pending owner sign-off:**

`satisfiesStarNetworkMinimum` + `getEstablishedHouseSet().length >= 2` + ≥1 supporting-tier house via `classifyCareerHouse` + only approved existing `CareerMechanismType` values + `INSUFFICIENT_DATA` passthrough + no numeric weighting.

The supporting-tier house check is scoped to the established-house set and uses `classifyCareerHouse`. This proposal does not add a resolver rule.

**Resolver PR cleanup item:** `CareerMechanismType` currently repeats `RISK`, `CRISIS`, and `CRISIS_MANAGEMENT` in both the Business and Transformation union sections ([`careerMechanismTypes.ts`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts#L109-L120)). Remove the duplicate-union-membership defect as part of the resolver PR.

#### Ratified contract

Pattern establishment and mechanism establishment are separate decisions. The existing conditional common-lord promotion remains available at both layers only when the canonical predicate identifies common lordship as the establishing relationship. Promoted edges retain explicit provenance. Neither pattern establishment nor mechanism establishment is evidence of career significance or qualification.

`OCCUPIES`, `ASPECTS` (both planet→house and lord↔lord), `CONJUNCT`, and `EXCHANGES` are binary establishing relationships at the resolver layer. Their strength is evaluated later during qualification/synthesis; no numeric weights are assigned here. `LORD_OF` establishes only through the existing common-lord-only promotion in `careerPatternPredicates.ts`; otherwise it is supporting context and cannot replace establishing evidence.

For a STAR network, the hub must have at least two distinct establishing relationship IDs. The house set is deduplicated by house ID and mechanism evaluation is scoped to the hub's established-house set, not the pattern's full house set. If evidence is incomplete, retain a structural candidate in keeping with the existing `INSUFFICIENT_DATA` passthrough. This contract does not approve any mechanism-type mapping or resolver rule.

#### Confirmed lord-to-lord attribution

**CONFIRMED: Hub-lorded-houses-only attribution.** For a planet↔planet `CONJUNCT`, `ASPECTS`, or `EXCHANGES` edge, `getEstablishedHouseSet` includes only the pair houses that the participating hub itself lords. The other planet's house is not attributed to the hub solely because it is the edge's other endpoint.

Eligibility remains based on at least two distinct establishing relationship IDs; this attribution decision scopes `getEstablishedHouseSet` for downstream mechanism evaluation. This confirmation does not approve any mechanism-type mapping or resolver rule.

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

| Owner | Decision date | Confirmed scope | Status | Sign-off reference (user to complete) |
|---|---|---|---|---|
| Confirmed per this review; name not recorded | 2026-12-13 | CAREER_HOUSE_NETWORK predicate/evidence contract only; no mechanism mapping or resolver rule | CONFIRMED; resolver rule pending implementation and tests. Other four families remain pending. | TBD — user to provide reference |
