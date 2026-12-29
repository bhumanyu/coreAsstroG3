# CAREER-FIX-05 — D10 Dasamsa analytical qualification

Base: main at d8276cec0801ae3c8e393d8f4ef8f224a2ee8884 (merged CAREER-FIX-04).
Scope: CF-06 / C10, exact C8–C10 continuity, B04 consumption, C11 diagnostic handoff, presentation and tests.
Status: implementation proposed; owner execution and real-chart baseline refresh required before merge.

## 1. Methodology and boundaries

D10 is traditionally used for professional activity, power and position, alongside the natal Rasi chart. The classical Dasamsa calculation divides each sign into ten three-degree portions; odd signs start at the sign itself, even signs at its ninth sign. This is a chart-construction rule, not a quantitative percentage of a career prediction. See BPHS, chapters 6 (division) and 7 (divisional use). The repository's existing chart and divisional interpretation are consumed, never recalculated. Traditional astrological interpretive claims should not be represented as scientifically validated predictions.

Review references:
- Brihat Parashara Hora Shastra, chapter 6, Shodasha Varga: https://www.wisdomlib.org/hinduism/book/brihat-parashara-hora-shastra
- Chapter 7, Divisional Considerations (power/position from Dasamsa), same text.
- Repository: docs/career/B03-D1-D10-HIERARCHY-ACCEPTANCE.md; docs/career/phase3/P3-05-D10.md; docs/career/audit/CAREER-RULE-AUDIT-REGISTER.md; src/engine/divisionalInterpretation/divisionalInterpretationTypes.ts.

No new astrological weights, thresholds, profession labels, independent/employment inference, yoga activation, event semantics, or timing gates. No changes to calculation engines, C8 qualification authority registry, AI architecture, wealth or Dasha. No 60/40 or other fabricated D1/D10 weighting.

## 2. Source-code audit and resolution

| Finding | Resolution |
|---|---|
| C10 dimension coverage deduplicated planet/house, while votes re-walked the raw lord, tenant and placement records | one reconciled planet/house fact per dimension; position > lord > tenant; same-source contradictions excluded. Existing thresholds applied to unique resolved indicators. |
| C8-to-C10 reverse mode mapping was not expression-specific | explicitly validated C8 expression ID, declared C7 mechanism IDs and accepted establishing C7 evidence IDs; D10 indicator must share the planet of the actual cited participant. |
| Direction/effect/strength summaries could be attached to unqualified expressions | canonical expression factors carry their own direction, actual source/rule IDs, and typed fact ID; chart evidence stays chart-scoped. No fallback to natal direction masquerading as D10 evidence. |
| Mode mapping may represent several distinct expression types, e.g. research and innovation, foreign and communication, teaching and management | explicit MODE scope for all proxies; exact-type scope only for authority, leadership and institutional expression. Mode evidence is not a sector or work-arrangement conclusion. |
| No explicit processing versus qualification count | exhaustive statuses and reconciled counts: total = assessed + unavailable + unresolved; assessed = supported + challenged + mixed + neutral. Qualified is a subset of directional exact-type assessed rows whose C8 was already QUALIFIED. |
| Chart aggregate relationship, effect, direction and strength were visually conflated | separate typed measures both in Career Insights and D10 detailed section; chart inventory and per-expression factor drill-down. |
| D10 source in the explorer fell into OTHER | map canonical D10 source to C10. |
| B04 matching by mode could incorrectly share a verdict | exact expression ID and full C7 ownership, with independent source-linked analytical references; mode-only cannot affect points. |
| C11 previously had all expression factor evidence mixed into chart-wide varga evidence | production canonical path sends chart-level resolution evidence to C11, plus separate linked qualification coverage and qualified IDs. No new C11 vote, new D1 promise, or C8 promotion. |

## 3. Supported analytical dimensions and limits

| Dimension | Current support |
|---|---|
| D10 ascendant, all 12 signs/houses, D10 lagna lord, D10 tenth lord | factual inventory including lord placement/sign/dignity/occupants; existing portfolio and dignity policy unchanged. Lordship refers to ruled house; placement refers to occupied house. |
| Planet position and dignity | canonical 9-planet order, available D10 placements and dignity, retrograde fact; unavailable dignity not assigned neutral or moderate strength. |
| D1-D10 correspondence | same planet via exact accepted C7 source evidence, D1 sign/house and existing D10 vargottama fact; no new vargottama scoring. |
| 10H, 11H, 6H, 2H, 3H, 5H, 7H and relevant mode planets | existing configured dimension sets, unique indicators only; other houses retained in chart inventory. |
| D10 yogas, aspects, conjunctions, exchanges, dispositor chains, D10-specific combustion/retrogradation strength, divisional functional benefic/malefic classification, D10-specific dasha activation, birth-time sensitivity | not newly interpreted or scored. D10 yogas explicitly NOT_CALCULATED in divisional interpretation. Need separately reviewed rule sources, scope, test fixtures, precedence and owner approval before activation. |
| Modern profession labels / business vs service / event promises | not established by D10 alone, even when a proxy mode is directional. |

The existing chart-level hierarchy/weights remain deliberately unchanged. The per-dimension deduplication fixes a counting defect, not a new hierarchy. A single unique strong indicator now yields STRONG, rather than VERY_STRONG from duplicate representations. Neutral observed factors are distinct from missing data.

## 4. Processing and consumers

C7 accepted establishment → canonical C8 (CANDIDATE/QUALIFIED only) → upstream validated link inventory → C10 chart facts and mode factors → per-expression assessment with reason/coverage → B04 exact consumed expression and full mechanism ownership → C11 aggregate plus diagnostic metadata → Product/Career view.

A canonical producer failure supplies an empty link inventory, not legacy proof. D10-only charts cannot create expressions. No C8 authority is invented. C8 candidate with positive linked factor stays CANDIDATE; B04 receives PARTIAL with no ranking bonus/penalty. A qualified exact-type source-linked directional assessment can be consumed using existing B04 status contract. Missing or diagnostic-only expression is unavailable/unresolved. C11 remains final verdict authority. Legacy expressionQualifications remain for backward compatibility; canonical expressionAssessments is the authority for production linkage. The analytical factor IDs are not DomainEvidence IDs or natal root identities.

Relationship/modification interpretation: MODIFIES is the canonical relationship when chart EFFECT=WEAKENS; CHALLENGE is chart evidence direction; VERY_WEAK is chart strength. They are not competing verdicts. C11 consumes validated aggregate D10 values, not factor votes. B04 candidate count must not be inferred from chart status.

## Post-merge evidence reconciliation

The missing `CAREER_D10:D10_D10_HOUSE_11_LORD_SATURN:PRIMARY` record was traced to the intended FIX-05 projection boundary, not a rejected or missing producer:

- Producer: `qualifyExpressionSemantically` creates `D10_HOUSE_11_LORD_SATURN` under a qualified expression's `expressionQualifications[].evidence`. Production `interpretCareerV2` supplies `expressionSources`; `buildCareerD10Analysis` then constructs chart-wide canonical occurrences from `result.evidence` only. The expression factor remains expression-scoped and is not emitted as chart-wide C10 evidence.
- Linkage: production builds `expressionSources` from canonical C8 and the mechanism inventory. This evidence was not lost through normalization, quarantine, or continuity rejection; the old record is specifically the expression-level factor projection.
- Root cause / contract: before FIX-05, this expression factor also entered the C10 chart-wide evidence set consumed by C11. FIX-05 deliberately separated linked expression assessments from chart-level resolution evidence so one expression factor cannot become an additional C11 vote. Reintroducing it would violate the documented C11 boundary.
- Original → corrected: the reference chart had five C10 canonical evidence identities (four chart-level resolution records plus this expression factor); it now has four. The C10 varga confirmation changes `MIXED` → `WEAK` and `LOW` → `UNDETERMINED`. The canonical C11 evidence-ID count changes 20 → 19, and the fixture evidence count changes 27 → 26. The C11 overall conclusion remains unchanged. CW-07's D10 conflict disposition changes `PARTIALLY_CONFIRMED` → `CONFIRMED`, because only chart-wide D10 challenge evidence remains in that claim.
- Justification: these are expression-vs-chart evidence scope corrections, not new methodology, score, or astronomy. The source-linked expression assessment remains separately available; the chart-level C10 resolution records continue to reach C11.

The related FIX-01 explorer-stage correction is presentation-only: exact source `D10` is attributed to C10, not OTHER. Measured technical-stage counts changed for existing-chart-a C10 `0 → 7` / OTHER `10 → 3`, existing-chart-b `0 → 4` / `7 → 3`, and existing-chart-c `0 → 4` / `12 → 7`. Chart C also loses the one non-chart-wide C10 occurrence: canonical/explorer/product counts `27 → 26` / `42 → 41`, with 24 → 23 unique resolved identities. These are traced projections of the same excluded expression factor and exact D10 stage mapping, not regenerated goldens masking a producer change.

## 5. Owner verification (not run by generator)

Run on a clean branch using the repository's established Node/npm versions:

    npm run lint
    npm test -- src/domain/career/careerD10 src/components/career/CareerEvidenceExplorer.test.tsx
    npm test -- src/domain/career/careerProfession src/domain/career/careerFinalSynthesis
    npm test -- src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix04ProfessionAcceptance.test.ts
    npm test
    npm run build

Do not overwrite the recorded FIX-01 fixture registry with estimated counts. The stage attribution and removal of unqualified mode factors from chart-wide evidence intentionally change some recorded technical evidence counts and may change downstream B04 partial statuses / presentation counts. The baseline check remains strict (soft assertions only collect all failures in one run); record actual measured values on each public fixture, review deltas, then version the registry according to the FIX-01 audit contract. This is an explicit outstanding owner verification/refresh gate, not an already-passed test. Do not merge until the full suite passes.

Reference chart manual checks:
- D1 promise and C8 source IDs/status unchanged.
- D10 source chart facts match the divisional workspace (lagna, lagna lord, 10H, 10L, dignities).
- Chart-wide direction, effect, strength and relationship reconciled.
- Expression rows display each D1 expression separately, exact linkage, factor scope and unique coverage. Verify supported/challenged/mixed/neutral/unavailable examples.
- Check a candidate with support for one expression and no linked data for another remains only partial, and no D10-only profession is generated.
- Check missing D10 and neutral evidence differ; no hidden natal support fallback.
- C10 explorer count is attributed to C10, not OTHER; C11 evidence IDs still resolve; no duplicate mode votes in chart-level evidence.
- Check Hindi/English rendering, existing AI workflow, and no Dasha/Wealth regressions.

## 6. Release decision

This change is a conservative analytical/source-integrity implementation. It does not claim all traditional D10 interpretive techniques have been implemented or validated. Unsupported dimensions are explicitly recorded above; expand only through approved, tested rules rather than unreviewed internet assertions.
