# P2-07D Non-Dusthana Mechanism Decision Request

## Purpose and context

This document records the domain owner's approved CAREER_HOUSE_NETWORK mechanism mapping and confirmed evidence contract for non-dusthana career patterns. Its resolver rule is implemented separately.

The resolver registry currently contains only the three proven dusthana rules: `RULE_MECHANISM_PATTERN_DUSTHANA_8_10`, `RULE_MECHANISM_PATTERN_DUSTHANA_12_10`, and `RULE_MECHANISM_PATTERN_DUSTHANA_COMPOSITE_8_12_10`. Non-dusthana families currently resolve to no candidates and are effectively `UNAVAILABLE` downstream.

Every emitted mechanism type MUST be an existing member of the `CareerMechanismType` union in [`careerMechanismTypes.ts`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts). This decision cannot introduce new mechanism types. Names such as `KENDRA_TRIKONA` are pattern classifications, not mechanism types.

Any future rule must conform to [`CareerMechanismResolutionRule`](../../../src/domain/career/careerMechanism/resolver/careerMechanismResolverTypes.ts): declare its `pathway`; implement `applies()` guarded on real establishing edges using canonical predicates; and implement `resolve()` so it returns only registry-valid mechanism types.

> **Guardrail:** The CAREER_HOUSE_NETWORK evidence contract and tier mapping are approved. This record does not itself add or register a resolver rule. Do not repeat the earlier empty-resolve KENDRA_TRIKONA placeholder.

## Current fail-closed status

**Status: The CAREER_HOUSE_NETWORK evidence contract is CONFIRMED and its mechanism mapping is APPROVED. Its resolver rule remains unimplemented. The other four families remain inactive pending explicit owner confirmation.**

`careerMechanismResolverRules.ts` documents the staged per-family implementation template: explicit rule ID and pathway, canonical establishing-edge predicates with the provenance intersection invariant, existing `PatternLevelEstablishingEvidence`/source firewall, existing mechanism types only, deterministic precedence/deduplication, and the required family-specific tests. The template is documentation only; no rule is instantiated or registered.

The CAREER_HOUSE_NETWORK mechanism-output mapping below is APPROVED. Its resolver rule remains a separate implementation step. No empty placeholder rule is permitted.

## Owner decision register

The CAREER_HOUSE_NETWORK evidence contract below is confirmed and its mechanism-output mapping is approved. Other family decisions remain open. Any outputs must be selected only from the existing `CareerMechanismType` union. The classifications listed are the known emitted classifications; they do not imply additional mechanism mappings.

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
| `CareerMechanismType[]` outputs, by classification (or explicitly shared across classifications) | **APPROVED:** See the tier-composition mapping and amendments below. |
| Pattern-establishment vs mechanism-establishment | **CONFIRMED:** Separate concepts. Common-lord promotion is retained conditionally at both layers with explicit provenance; it does not imply career significance or qualification. |
| Establishing relationships | **CONFIRMED:** `OCCUPIES`, `ASPECTS` (planet→house and lord↔lord), `CONJUNCT`, and `EXCHANGES` establish binary evidence at the resolver layer. Strength evaluation is deferred to qualification/synthesis; no numeric weights. |
| `LORD_OF` | **CONFIRMED:** Establishing only through the existing common-lord-only promotion in `careerPatternPredicates.ts`; supporting otherwise. It never substitutes for establishing evidence. |
| STAR minimum and scope | **CONFIRMED:** The hub must have at least two distinct establishing relationship IDs. Established houses are deduplicated by house ID; mechanism evaluation uses only that hub's established-house set, not all of `pattern.houses`. |
| Lord-to-lord attribution | **CONFIRMED:** Attribute only pair houses that the participating hub lords. The other planet's house is not attributed to the hub solely because it is the edge's other endpoint. |
| Incomplete evidence | **CONFIRMED:** Emit a structural candidate, consistent with the resolver's `INSUFFICIENT_DATA` passthrough. |
| P2-06 evidence contract | **CONFIRMED per this review** for the CAREER_HOUSE_NETWORK predicate/evidence contract. |

#### Approved mechanism outputs by tier composition

**Status: APPROVED.** Candidate emission is gated independently for each mechanism type by the presence of at least one established house in that type's tier.

| Tier composition | Approved `CareerMechanismType` candidates |
|---|---|
| Supporting-only | `SERVICE_EMPLOYMENT`, `COMPETITION`, `WORK_ENVIRONMENT`, `ADMINISTRATIVE_FOUNDATION`, `STABILITY` |
| Challenging-only | Taxonomy-complete set: `TRANSFORMATION`, `CRISIS_MANAGEMENT`, `RESEARCH`, `INVESTIGATION`, `ISOLATED_ENVIRONMENT`, `EXPENDITURE`. This composition emits no candidates under this rule because it fails the supporting-tier eligibility requirement. |
| Mixed | Emit each type from either tier only when at least one established house belongs to that type's tier; each candidate carries its own tier-gated provenance. Do not emit a blanket union. No `MIXED` mechanism type is emitted; see the [MIXED-type removal rationale in `careerMechanismTypes.ts:42`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts#L42). |
| Taxonomy-freeze exclusions | **EXCLUDED pending taxonomy freeze:** `PROFESSIONAL_GAINS`, `BANKING_FINANCE`, `INSURANCE`, `TAXATION`, `COMPLIANCE`, `FOREIGN_WORK`, `REMOTE_WORK`, `INSTITUTIONAL_WORK` |

#### Approved amendments and resolver eligibility contract

**APPROVED:**

- **Amendment 1 — per-tier provenance gate:** Each emitted candidate must cite at least one established house of its own tier from `getEstablishedHouseSet`. Candidate provenance includes only that tier's established houses and the qualifying hub's establishing relationship IDs; candidates cannot inherit evidence from the whole network.
- **Amendment 2 — challenging-only composition:** The challenging-only mapping is taxonomy-complete, but it emits no candidates under this rule because it fails the supporting-tier eligibility requirement.
- **Amendment 3 — structural meaning:** Mechanism candidates describe structural pathways only. Favorable/unfavorable evaluation belongs to qualification and C11 synthesis.

`satisfiesStarNetworkMinimum` + `getEstablishedHouseSet().length >= 2` + ≥1 established house with `classifyCareerHouse(house) === 'SUPPORTING'` + approved types only + INSUFFICIENT_DATA passthrough + no numeric weighting.

The supporting-tier eligibility and each candidate's provenance are scoped to the evaluated hub's established-house set, not the whole network. The resolver rule must preserve the `INSUFFICIENT_DATA` structural passthrough.

**Resolver PR cleanup item:** `CareerMechanismType` currently repeats `RISK`, `CRISIS`, and `CRISIS_MANAGEMENT` in both the Business and Transformation union sections ([`careerMechanismTypes.ts`](../../../src/domain/career/careerMechanism/careerMechanismTypes.ts#L109-L120)). Remove the duplicate-union-membership defect as part of the resolver PR.

#### Ratified contract

Pattern establishment and mechanism establishment are separate decisions. The existing conditional common-lord promotion remains available at both layers only when the canonical predicate identifies common lordship as the establishing relationship. Promoted edges retain explicit provenance. Neither pattern establishment nor mechanism establishment is evidence of career significance or qualification.

`OCCUPIES`, `ASPECTS` (both planet→house and lord↔lord), `CONJUNCT`, and `EXCHANGES` are binary establishing relationships at the resolver layer. Their strength is evaluated later during qualification/synthesis; no numeric weights are assigned here. `LORD_OF` establishes only through the existing common-lord-only promotion in `careerPatternPredicates.ts`; otherwise it is supporting context and cannot replace establishing evidence.

For a STAR network, the hub must have at least two distinct establishing relationship IDs. The house set is deduplicated by house ID and mechanism evaluation is scoped to the hub's established-house set, not the pattern's full house set. If evidence is incomplete, retain a structural candidate in keeping with the existing `INSUFFICIENT_DATA` passthrough. The approved type mapping and resolver eligibility amendments are recorded above; this contract does not itself instantiate the resolver rule.

#### Resolved interpretation — classification-layer provenance (2026-12-17)

The following interpretation is RESOLVED and recorded here because this document owns carrier semantics (see the GENERIC CARRIER EXCEPTION in `careerPatternProvenance.ts`):

- A generic carrier (`CAREER_HOUSE_NETWORK` via `classifyGenericCareerNetwork`) may span all network houses, but `pattern.provenance.establishingRelationshipIds` must carry only canonical establishing evidence — the union of `getDirectHouseRelationshipIdsWithSeparation` establishing IDs across the carrier's house pairs. Non-promoted `LORD_OF` edges are demoted to `supportingRelationshipIds`.
- `classifyNineTen` uses the same canonical-establishing rule, scoped to the 9↔10 house pair only.
- Emitting all `LORD_OF` edges as establishing was incorrect: it let supporting context satisfy the resolver's provenance intersection invariant (`pairEstablishingIds ∩ pattern.provenance.establishingRelationshipIds`) without real establishing evidence. With honest provenance, `getHubEstablishingEdges` intersects correctly and `satisfiesStarNetworkMinimum` can pass for hubs whose canonical establishing edges are present.
- This clarification does not change `identityKey` derivation; identity continues to consume `establishingRelationshipIds` only, so pattern identity now reflects canonical establishing evidence rather than all `LORD_OF` edges.

#### Confirmed lord-to-lord attribution

**CONFIRMED: Hub-lorded-houses-only attribution.** For a planet↔planet `CONJUNCT`, `ASPECTS`, or `EXCHANGES` edge, `getEstablishedHouseSet` includes only the pair houses that the participating hub itself lords. The other planet's house is not attributed to the hub solely because it is the edge's other endpoint.

Eligibility remains based on at least two distinct establishing relationship IDs; this attribution decision scopes `getEstablishedHouseSet` for downstream mechanism evaluation. Mechanism output remains subject to the approved tier mapping and eligibility amendments above.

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
| Confirmed per this review; name not recorded | 2026-12-13 | CAREER_HOUSE_NETWORK predicate/evidence contract, tier mapping, amendments, and eligibility contract; resolver rule implementation | APPROVED; resolver rule pending implementation and tests. Other four families remain pending. | TBD — user to provide reference |
