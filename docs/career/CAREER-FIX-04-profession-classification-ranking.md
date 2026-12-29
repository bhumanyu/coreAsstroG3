# CAREER-FIX-04 — Profession-family classification and ranking policy

Base main: `d1bacc91c8f961e7c1b631f978a13f156a1ae472` (merged FIX-03C).
Scope: B04 only, its product/view projections, localized UI, and regression tests. C8 discovery and qualification authority, C7, C9, D10 calculation/qualification methodology, C11, B01/B02/B05/B06, shared Wealth and AI runtime are unchanged. No private birth details added.

## Source audit

- `careerProfessionRules.ts`: four expression-only rules inferred a public-sector family from generic work function or environment, without dedicated sector evidence. The historical P2-10A registry is a candidate mapping catalogue, not independent sector proof.
- `careerProfessionEngine.ts`: `applyD10Qualification` maps every candidate and never removes one; the old funnel used the length of that array as the number D10-qualified. It also labeled ranking input count as eligible and ranking rows as ranked candidates, without distinguishing candidate promotion and domain/family grouping.
- `careerProfessionRanking.ts`: C11 SUPPORT/CONDITIONAL is an intentional global gate. MIXED is explicitly contested; the existing PR-8 acceptance and B04 policy document already freeze this. The engine filtered for FULL linkage and RESOLVED expression evidence before ranking, but direct ranking callers could obtain a rule-only ranking. Reuse the existing gate at both boundaries with actual linked occurrence presence.
- Existing B04 scores count each distinct rule and each canonical occurrence once per domain/family, not independent root evidence. D10 qualification dedup previously depended on the order of occurrence IDs. Sorting and set-normalizing the proof identity corrects duplicate counting; no point values or thresholds change.
- `CareerProfessionStatusSection` and `CareerInsights`: raw pattern-scoped records were rendered as separate family headings. The Insights projection inferred eligibility only from actual rank membership; a globally gated but structurally eligible candidate was therefore reported as not established.
- Product and ViewModel carry the new assessment and stage counters without deriving or recomputing them. Existing external/legacy fixtures lacking the new fields retain their compatibility semantics, with old D10 retained counts relabeled rather than presented as qualified.

## Sector classification

| Historical rule | Input | Withheld output | Reason |
| --- | --- | --- | --- |
| RULE_PROFESSION_SERVICE | SERVICE_WORK | SERVICE / PUBLIC_SERVICE | Service activity does not establish public sector |
| RULE_PROFESSION_CRISIS_MANAGEMENT | CRISIS_MANAGEMENT_WORK | SERVICE / PUBLIC_SERVICE | Crisis handling is a work function across sectors |
| RULE_PROFESSION_INSTITUTIONAL | INSTITUTIONAL_WORK_EXPRESSION | INSTITUTIONAL / GOVERNMENT_ADMINISTRATION | Institutional work can be public or private |
| RULE_PROFESSION_ISOLATED | ISOLATED_WORK_EXPRESSION | INSTITUTIONAL / GOVERNMENT_ADMINISTRATION | Isolation is an environment, not a sector |

The historical descriptors are retained in a withheld registry; they are absent from the active registry. No substitute profession family is invented. Their source C8 candidate remains visible in expression intelligence and B04 unresolvedExpressionTypes. The diagnostic PROFESSION_SECTOR_MAPPING_WITHHELD records the classification boundary. Existing other B04 catalogue mappings are retained pending an explicit methodology review, not newly validated by this PR. In particular foreign/remote describe context, innovation alone does not establish leadership, and compliance or communication may span sectors; these are remaining catalogue-review questions. Approve dedicated criteria before adding/remapping any families.

## Reconciled producer funnel

| Field | Meaning |
| --- | --- |
| inputExpressions | Received expression rows including diagnostic-only rows |
| examinedExpressions | Consumable expression rows passed into pattern resolution |
| matchedRules | Pattern-scoped matches, not unique rules or independent evidence |
| generatedCandidates | Raw emitted pattern/rule candidates |
| deduplicatedCandidates | Raw rows collapsed by candidate ID (existing identity contract) |
| d10ProcessedCandidates | Unique candidates submitted to qualification-only adapter |
| retainedCandidates | Unique candidates retained after D10 |
| d10QualifiedCandidates | Retained rows whose actual D10 status is QUALIFIED |
| d10RemovedCandidates | Processed minus retained (zero under present map-only adapter) |
| uniqueCandidateFamilies | Distinct domain/family pairs among retained rows |
| rankingEligibleCandidates | Retained candidates meeting existing FULL linkage and RESOLVED evidence entry requirements, with actual linked occurrences |
| promotedCandidates | Distinct source candidate IDs represented by final ranked rows |
| rankedUniqueFamilies | Unique ranked domain/family rows (rankedCandidates compatibility alias) |

Generated = deduplicated + processed; processed = retained + removed. Qualified and eligible are independent subsets of retained, not successive stages. Promoted <= eligible; ranked unique families <= promoted and <= unique candidate families. Zero ranks is valid. D10 missing, unmapped or challenged remains distinct from qualification and is not a default rejection.

## Existing global policy retained (approval required to change)

| Global C11 natal direction | Candidate classification | Ranking |
| --- | --- | --- |
| SUPPORT / CONDITIONAL | Retain linked candidates, including counter-evidence | Existing v1 eligibility and ranking |
| MIXED | Retain candidates and all conflicting evidence | Unavailable: D1_NATAL_PROMISE_MIXED_CONTESTED |
| CHALLENGE / NEUTRAL / UNAVAILABLE | Retain classification when supported by source linkage | Unavailable: D1_NATAL_PROMISE_NOT_ESTABLISHED |
| Missing direction | Retain classification; no promise assumed | Unavailable: D1_PROMISE_DIRECTION_NOT_PROVIDED |

No new minimum score, D10 eligibility requirement, absolute suitability claim, or alternative gate. Candidate-level blockers distinguish incomplete linkage, unresolved evidence, and missing occurrence IDs; eligible-but-not-promoted carries the global reason. The same eligibility contract runs inside direct ranking, so rule presence alone cannot create ranked output.

**Proposed decision (not enabled):** if mixed but potentially sufficiently evidenced cases are to be ranked in future, define an independently approved candidate-specific natal support and counter-evidence policy, exact source/coverage and unresolved-state requirements, and negative/mixed/positive fixtures. Do not override C11 for a desired reference-chart output. Contested candidates in an otherwise permitted global gate retain both directions and existing signed policy points. Incomplete candidate linkage is not eligible; missing D10 is partial, not adverse.

## Ranking review

Keep B04-PROFESSION-RANKING-v1 weights (5/8 rule points, signed strength x bounded priority, existing +/-3 D10 adjustment), competition rank and stable code-point tie ordering. Normalize D10 proof sets before dedup; normalize D10 reference selection; describe every equal score as tied, including the first displayed row. No change to numeric scores for distinct canonical occurrences merely sharing a semantic or root ID. Root correlation and rule/evidence dependence are known limitations of v1; occurrence points are not independent evidentiary votes. A root-aware weighting/threshold/coverage change requires a versioned, separately approved policy and fixtures. Scores are not probabilities, employability, salary, forecasts or recommendations.

## Presentation

Both Career family displays group by domain/family (stable pair), retaining every source candidate and its own D10/eligibility/promotion status, technical provenance and counter-evidence. No blanket family qualification is synthesized. Ranking output already groups by the same pair. Localized EN/HI reason codes expose the specific global blocker and sector boundary. Legacy funnel data without new counts is shown as retained, not inferred qualified.

## Expected reference-chart delta (static expectation, owner confirmation required)

The previous FIX-01 baseline captured four C8 expressions, four B04 candidates, zero ranks, and D1 MIXED. With four sector mappings withheld, the reference chart's research classification should remain; crisis management, service and isolated work remain C8 candidates but do not establish public-sector profession families. Expected B04 raw/processed/retained/eligible = 1, actual D10 qualified = 0, promoted/ranked = 0. C8 remains four; other canonical stage counts remain unchanged. Updated only B04-specific baseline observations; do not weaken upstream snapshots. A different observed result needs investigation, not an invented ranking.

## FIX-01 selector reconciliation on current main

The production run confirms the FIX-04 boundary for existing-chart-c. The stale report expectation `professionFamilyCount: 4` is corrected to `1`: the producer emits only the ANALYTICAL_RESEARCH family, while the other three C8 expression types remain unresolved because their sector mappings are withheld. The report's three `expressionTypeUnresolved` limitation keys are therefore retained rather than suppressed.

The selector parity test also conflated ranking eligibility with actual rank membership. Under `getProfessionRankingBlockers`, this candidate has complete source linkage, resolved evidence, and present evidence occurrences, so its independent `rankingAssessment.eligible` is true. The global D1 MIXED gate still prevents promotion and yields no `rankingResult`. The corrected parity assertion compares eligibility to the producer's blocker assessment and rank-result presence to actual ranking rows; it does not relax the D1 gate or infer a rank.

## Owner verification

No test, lint, build or application run by the implementation author. Run locally:

```powershell
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/domain/career/careerProfession
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix04ProfessionAcceptance.test.ts src/product/analysis/__tests__/careerPhase5bCanonicalAcceptance.test.ts
npx.cmd --no-install vitest run --config vitest.standard.config.ts src/components/career/CareerProfessionStatusSection.test.tsx src/components/career/CareerInsights.test.tsx src/product/analysis/careerInsightsViewModel.test.ts src/i18n
npm.cmd run lint
npm.cmd test
npm.cmd run build
git diff --check origin/main...HEAD
```

Check real reference chart, both UI languages, source record IDs, actual per-candidate D10 statuses, mixed gate reason, and all previous Career fixes. Synthetic support/conditional ranking tests verify software behavior only. Production positive ranking remains unverified until an approved chart with real linked candidates passes the global gate.
