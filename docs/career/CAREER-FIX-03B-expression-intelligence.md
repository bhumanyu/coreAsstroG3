# CAREER-FIX-03B — Career expression semantic intelligence and continuity

Status: proposed for owner verification. No application, npm, Vitest, build or lint executions performed by author.
Base main: `16b96144df15e09e3296dc1fa4c95ac1f793ff23` — merged PR #192 (FIX-03A).
Predecessor: [FIX-03A roadmap](CAREER-FIX-03-expression-integrity-and-roadmap.md).
Authority: P2-07D/P2-08A, P4-06-FIX-02 canonical qualification freeze. No interpretive rule or qualification authority added.

## 1. Source audit and confirmed defects

| Boundary | Verified predecessor behavior | FIX-03B |
|---|---|---|
| C7 house network — careerMechanism/resolver/careerMechanismResolverRules.ts | STAR predicate checks real established houses and hub edges; supporting/challenging tier contributions carry separate house, participant, relationship IDs | Preserve rule and contribution identity; never derive new expressions from house numbers. |
| C7 mechanism builder — careerMechanism/resolver/defaultCareerMechanismResolver.ts | PATTERN, PARTICIPANT_ROLE and RELATIONSHIP are establishing sources; supplied accepted IDs are distinct from generated candidate-level evidence IDs | Reuse same firewall at C8 boundary; generated structural ID validated using existing ID helper; evidence root IDs must match the mechanism provenance. |
| Refinement adapter — careerExpression/careerMechanismRefinementAdapter.ts | Merges base/refined records with original candidate ID, but resolver replaced candidates by last-write; canonical builder and C9/B04 used base-only inventory | Normalize base and refinement separately with deterministic duplicate/conflict rules; refine-only augmentation; pass effective inventory from resolver through interpreter to builder and all consumers. |
| C8 discovery — defaultCareerExpressionResolver.ts / careerExpressionUtils.ts | No-refinement path bypassed dedup, refinement map last-wins, utilities selected first duplicate evidence payload | Exact repeats canonicalize, conflicting IDs removed; retain diagnostics and unaffected siblings; distinct occurrence IDs remain separate. |
| Canonical C8 — careerExpressionCanonicalBuilder.ts | FIX-03A validated bidirectional membership, but duplicate expression ID was still returned twice; source rule/type, structural roles, exact occurrence and provenance continuity could be inconsistent | Validate mapping authority (candidate mapping only), source type set, exact linked evidence IDs, source role, structural evidence provenance and aggregate provenance. Equivalent repeats collapse, conflicts reject all contenders, invalid candidate becomes diagnostic-only UNRESOLVED. |
| C9 — careerDashaIntegration.ts | Merged canonical and legacy expression channels; unresolved canonical identity could still appear in active contexts | Preserve diagnostic qualification attribution, filter invalid canonical IDs from merged active channel. No hierarchy or dates changed. |
| B04 — careerProfessionEngine.ts | Expression rules could consume canonical UNRESOLVED rows if pattern linkage existed | Only CANDIDATE/QUALIFIED rows enter expression-scoped indexing. Existing mechanism-only rules, counts' definition and D1 ranking gate retained. |
| P4 — careerInterpretationAvailability.ts | COMPLETE discovery with zero expression rows could be interpreted as available | Empty qualification assessment is PARTIAL, not AVAILABLE. Existing established claims require QUALIFIED. |
| Insights/Detailed — CareerInsights.tsx/CareerExpressionSection.tsx | Each occurrence displayed as an independent expression row | One row per semantic expression type, all statuses retained, original occurrence IDs retained in product and technical data. No new translation keys. |

The earlier private report showed 6/8/11-associated work functions, not four independently established professions. Existing C7 STAR resolution calls `satisfiesStarNetworkMinimum`, `getEstablishedHouseSet`, and `getHubEstablishingEdges`; only the actual tier-scoped edges feed each contribution. C8 copies no new house classification. The intelligence projection reports exact mechanism occurrence, structural evidence, relationship and pattern references per candidate. Shared roots are correlated references, not independent votes. Dignity, conditions, D10 and Dasha do not create or qualify C8 expressions in this PR.

## 2. Design and invariants

```text
canonical foundation C7 source candidates
 -> normalize base occurrence IDs (conflict = exclude, equivalent = collapse)
 -> existing refinement adapter (same original candidate ID)
 -> normalized resolver effective source inventory + source diagnostics
 -> existing mapping rules (discovery ONLY)
 -> canonical C8: source continuity + matrix + identity validation
  -> additive intelligence projection (groups, dimensions, blockers, roots)
  -> existing legacy compatibility adapter on consumable rows only -> C10/C11
  -> C9 active expression filtering + diagnostic attribution
  -> B04 expression indexing (consumable only)
  -> P4 (no established claim unless QUALIFIED)
  -> existing product raw candidates -> group by type only at presentation
```

### Identity and source conflict policy

- Exact equivalent duplicates (object field order and unordered provenance sets do not constitute conflicts) are deduplicated. All differing payloads sharing an ID are withheld. A duplicate source ID never inflates expression links.
- Mechanism evidence IDs are scoped by mechanism candidate ID: a pattern-level evidence occurrence may be attached to several mechanism candidates (with different types). Within one mechanism, a conflicting evidence ID rejects that mechanism. Across C8 records, mapping evidence ID collisions with different payloads are invalid; no winner is selected.
- Refinement must reference a valid base candidate of the same candidate ID, pattern and type, preserve original evidence, and add only REFINING evidence of the same type. Invalid or orphan refinements are withheld; valid base and sibling sources survive. Unavailable optional refinements are warning diagnostics, not negative career findings.
- The structural firewall recognizes only existing PATTERN/PARTICIPANT_ROLE/RELATIONSHIP establishing evidence with matching mechanism/pattern identity, evidence/root/participant references. Rejected/firewall-excluded IDs do not establish. C7-generated structural records are distinguished from accepted supplied records using the existing deterministic ID helper.
- Each C8 mapping evidence row must point to a declared mechanism, use an existing matching mapping rule, reference actual evidence on that mechanism and match its existing occurrence ID formula. Every declared source needs establishing continuity. A refining-only source cannot establish an expression.
- Exact duplicate expression identity collapses; conflicting variants are excluded with rejected ID diagnostics. Duplicate mapping evidence of identical payload collapses; conflicting evidence cannot enter active expressions. Provenance is reconciled against the effective inventory. Diagnostic records do not enter the active evidence assembly, even if raw fields are retained for investigation.
- No identity is re-keyed or invented. Occurrence records remain distinguishable from semantic groups; no new score, confidence, weight or independent support count.

### Semantic intelligence and blockers

`CareerExpressionCanonicalResult.intelligence` is an additive optional internal projection. It exposes discovery coverage independently from qualification availability, missing inputs, unmapped mechanism types, rejected identity diagnostics, and stable per-type groups. Each member retains occurrence ID, qualification state, blockers, source diagnostics, candidate-discovery mapping rules (never authorizing rules), and exact establishing/refinement IDs. Groups preserve mixed statuses; no winner is inferred.

| Dimension | Examples | Exclusion |
|---|---|---|
| Work function | research/analysis, crisis response, service/execution, writing, teaching | Does not assert assessed skills, employment arrangement, employer or actual job. |
| Work environment | isolated, institutional, remote or foreign context | Not necessarily public sector, government, independent or salaried work. |
| Responsibility | authority and leadership expressions | Does not predict appointment or promotion. |
| Domain context | financial, taxation, insurance | Does not establish an industry or rank a profession. |

This taxonomy classifies existing labels only. It creates no mapping from chart evidence, and no new C8 qualification. Mapping ambiguity about isolated work vs government administration, and service vs public service, remains FIX-04 scope. The empty C8 qualification registry stays unchanged, as required by the December 23 authority ruling. FIX-03C requires separately approved methodology.

## 3. Compatibility and limitations

The raw product candidate contract and frozen baseline registry are unchanged. Existing C8 identity and rule ID formats, C11 authority, AI-05/LA providers, governance, storage, shared Wealth, Dasha hierarchy, D10 calculations, B04 profession rules and promotion gate are unchanged. Existing valid outputs are intended to remain stable. For invalid or conflicting sources, candidate counts, diagnostic statuses and active legacy evidence may legitimately differ. A refined source that previously failed base-only continuity may now be a valid candidate, never auto-qualified.

The additive internal intelligence field and effective mechanism inventory can change serialized in-memory artifacts. There is no claim of byte-for-byte whole-snapshot digest compatibility; owner must verify trusted snapshot/export/AI evidence-validator integration as applicable. No AI source file was changed. The projection certifies the records arriving at the C8 boundary, not historical raw C7 evidence already discarded by upstream producers. It does not add a C7 application ledger or parse refinement explanations to fabricate root IDs. Full stage attribution and deterministic report narrative belong to FIX-09; richer localized descriptions belong to FIX-10. No predictive validity claim.

## 4. Owner verification

New cases:
- Exact candidate/evidence duplicates; conflicting candidate/evidence IDs in reversed order; unaffected siblings.
- Valid refine-only augmentation; orphan/refinement replacement rejected; refining-only and expressly rejected evidence excluded.
- Multiple independent or correlated source IDs grouped without score/qualification; conflict identity rejected in either order.
- Invalid mapping rules and provenance; immutable/order-stable normalized sources.
- Real product-service fixture with remote AI disabled, exact source inventory continuity, C8/P4 qualification separation, B04 unresolved identity rejection.
- UI grouping mixed status records, and updated C9 diagnostic-only test for unresolved/not-applicable rows.
- Existing resolver orphan-refinement test intentionally corrected: a distinct candidate ID cannot establish a new expression via the optional refinement channel. Existing C8Q-017 fixture now generates its valid sibling from its real single-source resolver output instead of retaining unrelated aggregate provenance.

Run from repository root in PowerShell:

```powershell
git fetch origin
git switch --track origin/feat/career-fix-03b-expression-intelligence
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerExpression
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerDasha src/domain/career/careerProfession src/domain/career/careerInterpretation
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix03bExpressionAcceptance.test.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix02NatalFoundationAcceptance.test.ts
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/components/career
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check
```

If branch already exists, switch to it without --track. Compare the authorized FIX-01 baselines without rewriting them. If an existing legitimate record changes, inspect normalized source inventory, role/ID/root continuity and C9/B04 diagnostics. Record the precise difference and rationale before changing any baseline. Run the private reference capture locally via FIX-01 only, and compare Insights/Detailed/Technical with remote AI disabled. No private input/captures in Git. Verify snapshot reload/export/AI evidence validation before production release. Do not merge until owner verification.

## 5. Next

After merge, FIX-03C is a methodology decision: resolved mechanism authority, positive/negative criteria, direction and strength, counter-evidence, conflict rules and source authority. If no approved rules, retain candidate-only output and move to independently scoped FIX-04 mapping/count improvements with owner approval of policy changes.


## 6. PR #193 review follow-up

| Finding | Resolution |
|---|---|
| R1 missing declared source with nonempty evidence | The reviewed head already had a missing-ID guard before reading types; simplify to a single checked lookup loop and reuse resolved records for both type and provenance checks. No non-null assertion. Test both builder and direct validator with a real nonempty multi-source candidate and one missing mechanism. |
| R2 exact duplicate reported as rejection | Identical duplicates collapse to one representative with `C8_DUPLICATE_EXPRESSION_ID` warning only. The representative still undergoes source and qualification validation. A valid exact repeat leaves `valid: true` and both rejection registries empty. Conflicting identities remain rejected. Rejected IDs describe failed source/qualification claims, which may persist as downgraded diagnostic rows, not necessarily removed occurrences. |
| R3 qualified provenance | Verify candidate ID, declared source IDs, source evidence IDs and participant IDs against source-derived provenance; verify authorizing rule IDs agree in qualification and its provenance. A QUALIFIED record must supply a nonblank resolved mechanism ID; do not synthesize it or claim that C7 candidate inventory verifies the resolved ID itself. Preserve optional supplied semantic identity. Only own, registered rule IDs count as authority (not inherited object properties). Test positive and tampered QUALIFIED inputs using a file-local mocked synthetic rule; the real production registry remains empty. |
| R4 cross-expression evidence conflict | Keep the strict policy. One occurrence ID cannot have different payloads within a batch, even when one row was already UNRESOLVED. Both affected claims fail closed; unrelated siblings remain intact. Test both orders. This deliberately prefers evidence integrity over salvaging either conflicting identity; investigate the shared ID at its producer. |
| R5 mixed-status presentation | A group displays all localized statuses with distinct occurrence counts when mixed (e.g. Candidate (1) · Unresolved (1)); uniform groups keep the existing label. Do not choose a best status that would hide uncertainty. Counts are per status, not independent astrological support or ranking. |
| R6 real fixture continuity | No user/chart-specific exceptions, changed thresholds, or golden rewrites. Run the authorized real fixture acceptance and FIX-01 baseline, then manually compare private baseline capture. For any CANDIDATE→UNRESOLVED change, inspect its trace, mapping rule/evidence ID formula, effective mechanism inventory and establishing root references before accepting a new baseline. |

The QUALIFIED branch is still dormant with the actual registry. FIX-03C must establish a verifiable resolved-mechanism identity and approved rule methodology; the synthetic test is a software-contract test only.

No local execution performed in this review follow-up. Execute the same PowerShell sequence in §4, including the complete C8 directory (which now includes `careerExpressionQualifiedProvenance.test.ts`), the product acceptance suite and regression baseline.
