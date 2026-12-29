# CAREER-FIX-09 — C11 synthesis, evidence consistency and deterministic narrative

## Scope and prerequisite

Initial audited base: main `8076c47b3f0b3d66e836e786e30d4163858fbd05` (tree
`277c35358227cdfabe553d255bcafbe6b9d2ee7b`). During implementation main
advanced to `dc46bcdab9177a1c932633c648354aa0b769d2e8` (tree
`4d1a3232a36c93409bc3a8f1f17e77e5c3d75bfc`); the exact latest tree was
verified and the Career commit reapplied cleanly, preserving the five newer
Ollama/provider-consent commits. The only shared path was resources.ts and
the resulting diff adds only the Career locale namespace. One branch/PR with phases A–H.
No new astrological methodology, rules catalogue, weights, scoring policy, confidence
threshold, AI provider/prompt, dependence on AI, or B-series authority.
Software tests characterize repository fixtures, not empirical validation of astrology.

**Blocking regression audit:** the base already contains the repair for the reported
18-test cluster. The D10 Saturn house-11 expression-specific indicator is intentionally
not chart-wide C10 evidence; restoring the old chart-wide ID would incorrectly expand
its authority. C11 guards missing D10 assessment coverage; stage counts reflect the
C10 producer rather than the old projection; B06 expected window counts reflect
post-FIX-08; the six earlier locale fields are inventoried. The base precondition
verification passed 499 tests with one skip across 13 focused suites, before 09B.
Main's repair commit documents the owner's full run (9,309 passed, five skipped,
lint/build passed). This PR does not re-encode the faulty baseline.

## 09A — input/output dependency and authority matrix

| Layer/input | Canonical fields and producer | Derived C11 output / consumers | Boundaries |
|---|---|---|---|
| C4 natal structural reasoning, C5 relevance, C6 condition, C7 mechanisms | `CareerNatalAnalysis.structural.direction/strength`, `evidence[].identityKey/evidenceId/ruleId/sourceIds/rootEvidenceIds` | Natal direction/strength, primary promise, C11 evidence trace; C4/C7 semantic groups | C4 is the sole natal-promise authority. C5–7 contextualize and trace; not extra votes. |
| C8 expression | `CareerExpressionAnalysis.expressions/primaryExpression/analysisStatus`; direction/strength; actual evidence rows; source-mechanism continuity | expression status and mapped rows; assessed refs, separately retained context refs, scope coverage; C8 stage | Candidate evidence is not qualified career manifestation; no creation of natal promise. |
| C9 Dasha | MD/AD/PD period IDs, parents, bounds, direction/strength/effect, assessment, reason, hierarchy, canonical evidence provenance | Dasha direction/strength/effect, timing status, conflicts, confidence availability, C9 group | Existing hierarchy governs activation; exact period, natal-root, participant and condition link for factor explanation. No independent promise. |
| C10 D10 chart-wide | validated availability/effect/direction/strength, chart-wide evidence and conflicts; chart facts | D10 effect/direction/strength, relationship, conflicts, coverage, C10 groups | Qualifies only. Missing/malformed D10 must not throw or imply adverse results. Observed placement fact is not a prediction. |
| C10 exact expression-level | expression assessments, qualification and `assessmentCoverage` | existing qualified expression IDs, separately scoped coverage | Cannot silently enter chart-wide C10 or establish C8. |
| Transit timing | `CareerTimingSynthesis.transitEffect/factors` | transit direction, timing relationship, optional confidence coverage | Timing only. Mapper emits no independent canonical transit evidence; no new ledger. |
| C11 integration | all above, explicit evidence accounting identities, producer rule/source provenance, registered confidence policy | finalStatus/direction/strength, confidence, timing, natal dimensions, expression rows, conflicts, integrity, confidenceCoverage/reasons, source and rule IDs | C11 final authority; independent dimensions remain independent. |
| B01, B02, B04, B05, B06 | separate analytical axes, outcomes, profession, pathways, event windows | separate product DTOs, their existing qualification/limitations | Not new canonical evidence owners; no feedback into C11. |
| Semantic groups and narrative | read-only projection of canonical occurrences, dedup trace, validated canonical assessments | structured typed claims, limitations, scope coverage, technical navigation | Derived only. Never feeds inference, C11, scoring or AI. |
| Presentation | product/life analysis mapping; Insights, Detailed, Technical, locale copy | translated sentences, compact factor lists, technical trace | Same narrative projection; detail changes only. Legacy fallback retained when new optional field absent. |

### Identity and evidence contract

- `identityKey` is canonical semantic identity; `id`/producer `evidenceId` is
  occurrence identity. Raw source IDs, related evidence IDs, rule IDs, and
  natal root identity IDs are separate namespaces. Do not treat a rule, claim,
  assessment, source record or chart fact reference as a ledger identity.
- Each C11 authority citation uses eligible semantic identity. The mapper
  and integration share C8 `shouldExpressionEmitEvidence`. Assessed evidence
  uses actual evidence rows, not the unverified declarations in
  `supportingEvidenceIds`. Unavailable-direction candidate rows still emit
  the existing neutral/weak structural evidence and are separately cited by
  `expressionContextEvidenceIds`. This retains ledger data without treating
  it as evidence of a qualified manifestation. Other unmappable rows remain
  excluded. C4/D10 strength and C9 direction/effect mappability gates remain.
- The existing accounting trace and C11 integrity validation remain the
  authority. Technical groups contain canonical projected occurrence IDs,
  original occurrence IDs, and upstream source/rule IDs (no replacement
  of the canonical ledger).
- Earlier C8 rows have source D1 and phase MODIFIER, while C9 rows have
  source DASHA and phase DASHA_ACTIVATION. The explorer previously relied
  on source token matching; membership in canonical groups now establishes
  the correct stage. The original source remains intact. C10 chart-wide
  stage remains C10, not expression-scoped C10.

## 09B — independent scope coverage and confidence

`CareerEvidenceScopeCoverage` is additive and optional on C11; it is not
`CareerConfidenceLayerAvailability`. Six deterministic ordered scopes:
NATAL, EXPRESSION, DASHA, D10, D10_EXPRESSION, TRANSIT. Candidate/qualified
counts represent source units in each scope, not comparable score weights
(natal/chart-wide evidence rows, C8 rows, Dasha period levels, linked D10
assessments and transit assessment). A source list can include records not
admitted into projection; `excludedIdentityIds` identifies explicit
unprojected declarations and source identities absent from supplied accounting.

| State | Meaning |
|---|---|
| NOT_PROVIDED | Optional input absent or explicitly unavailable in C8 |
| NO_CANDIDATES | Input executed or present but no usable candidates |
| CANDIDATES_ONLY | Source observed but no qualified/assessed findings |
| PARTIALLY_QUALIFIED | Only subset or partial source/hierarchy completeness |
| QUALIFIED | Scope assessed under its existing producer contract |
| CONFLICTED | Mixed or explicit conflicting assessment; both sides retained |
| INVALID_SOURCE | Failed normalization, malformed source or unresolved continuity |

C11 confidence keeps its current requirements, caps and reasons. A C8
primary direction/strength alone cannot make the layer available without a
matching actual eligible source row. Direct legacy synth callers without the
optional flag retain previous contract. Candidate-only coverage reports
CANDIDATES_ONLY while confidence availability remains UNAVAILABLE. The
EXPRESSION `SUPPORTING_LAYER_UNAVAILABLE` existing MEDIUM cap remains
policy-mandated; neither presence of neutral structural evidence nor a
template may upgrade it. Scope coverage and existing confidenceReasons
together show absent vs unqualified vs malformed and the applied cap.
No confidence value, natal verdict or integrated verdict changed in the
three protected fixture baselines.

## 09C — factor eligibility

The factor selector is read-only. Neutral rows and expression context are
contextual, never directional findings. C4 requires an exact identity/rule
match to its producer and matching assessed polarity. C9 requires the
canonical activation identity, exact period match, root identity, matching
participant, approved relevance/activation eligibility, fully assessed
condition, and compatible effect, direction and condition; partial or
incompatible conditions do not become support or adverse assertions. C10
requires validated chart-wide qualification and matching directional source.
All other sources remain contextual or unavailable. The conflict projection
cannot convert opposing evidence into a single factor. Existing locale and
safe-text controls remain secondary. A strong natal promise may coexist with
mixed integrated outlook, partial Dasha and conflicting D10; incoming
dimensions are not recomputed or collapsed.

## 09D — deterministic semantic aggregation

`groupCareerSemanticEvidence` groups actual canonical semantic identity and
structured scope/role/planet/house/rule/period/root relationship attributes.
No display text or source-array position is used. Identical occurrences
collapse in set-valued trace fields, but each distinct raw occurrence ID is
retained. Incompatible relationship fingerprints, contradictory polarity,
reused occurrence ID, unresolved identity or missing accounting produce
explicit conflict codes. No winning row is selected; conflicts cannot emit
directional claims. Ordering uses stable ordinal string comparison and
sorted sets; permutation tests assert byte-identical JSON. Unprojected trace
groups are retained as unavailable.

## 09E — claims and catalog

`CAREER-NARRATIVE-v1` is a pure optional sibling projection. The claim union
isolates each template's typed parameters and claim class. Runtime validation
requires the exact fields and allowed enum/value ranges; no arbitrary free
text is accepted. Assessment reference namespaces are C11:NATAL/INTEGRATED,
COVERAGE, SEMANTIC_GROUP and D10_CHART_FACT. Each claim has stable ID, reason,
rule, occurrence and identity references and READY or UNAVAILABLE with
reason. Domain never composes localized prose.

| Class/template | Required grounding |
|---|---|
| QUALIFIED_CONCLUSION/natal | Assessed C11 natal direction/strength and linked rule-bearing natal groups |
| QUALIFIED_CONCLUSION/integrated | C11 final status/direction/strength/confidence, complete evidence integrity and confirmed natal foundation |
| TRADITIONAL_INTERPRETATION/traditional | Directional qualified semantic group, validated existing rule IDs and resolved identities |
| LIMITATION/limitation or conflict | Scoped coverage assessment or conflicting group, never directional finding |
| CHART_FACT/chartFact | Validated D10, unique planet and house record; matching sign and occupancy; house 1–12 |

Unavailable is a complete localized sentence, not a partial interpolation.
English and Hindi share semantic claims and translate enum values only at
render time. Technical view exposes raw trace. Rule catalogues are not
extended and no prediction is created by templates.

## 09F — Unified view

Interpreter computes one projection after final C11; Life Analysis mapper,
product mapper, CareerViewModel and InsightsViewModel pass the same object.
Insights shows conclusions and limitations plus compact directional factor
claims (condensed by typed scope/direction); Detailed shows all claims;
Technical shows all claims plus assessment, rule, occurrence, identity,
source and grouping/coverage trace. Existing C11 outlook and separate
B-series views are preserved. Older snapshots without projection retain their
existing rendering. Punctuation-only statements fall back to complete
localized evidence summary, while producer evidence and non-Career callers stay unchanged.

## 09G — compatibility inventory

| Consumer | Contract |
|---|---|
| Product/life analysis, selectors | New optional nested `narrativeProjection`/ `careerNarrativeProjection`; existing fields retained. |
| Pipeline/snapshot | Existing serializable conclusionData retains C11 and new sibling; JSON round-trip covered. |
| Chart export V1/V2 | Existing explicitly whitelisted export schema unchanged; raw projected occurrence ID, rule, source, original statement preserved. New narrative and semantic grouping are not inserted into the portable export schema; use technical view/pipeline snapshot for the complete trace. |
| AI C11 projection | Reads existing authoritative C11, evidenceTrace, coverage and confidence fields; no prompt, provider, request schema or claim-authority changes. Optional sibling absent or present yields identical AI DTO for the same C11. |
| Legacy product/AI readers | Optional additive fields; no migration required. No new claim is an AI instruction. |

## 09H — acceptance and intentional baseline differences

Registry `career-fix-01-baseline-v3-fix09-projection`. All changes below are
presentation-only. Values observed from existing production fixtures.

| Fixture | Original → corrected | Producer / root cause / justification |
|---|---|---|
| A | C9 15→18; OTHER 3→0 | Canonical C9 DASHA phase records lacked C9 source token; classify by verified occurrence membership. |
| B | C9 15→18; OTHER 3→0 | Same producer and correction. |
| C | C9 15→18; C8 0→4; OTHER 7→0 | C9 and C8 structural D1 MODIFIER rows previously unstaged; retain scope and source. |
| A | Strength factors 8→6; challenge 7→5; challenge suppressed true→false; suppressed diagnostics 4→0 | Direction alone admitted contextual/ineligible factors; use source-qualified groups first; legacy text suppression applies only to eligible factors. Qualified C9 condition occurrences now survive the selector as exact period-linked challenge factors. |
| B | Strength 6→4; challenge 6→4; challenge suppressed true→false; diagnostics 5→4 | Same factor policy, including exact C9 condition-occurrence admission. |
| C | Strength 12→7; challenge 5→2; strength suppressed true→false; diagnostics 6→4 | Same factor policy; C8 context not directional finding. |

Filtered contextual/conflicted/unavailable rows are retained in the technical
projection, and not counted as text-suppressed qualified factors. All
canonical occurrence counts, identities, C10 chart-wide rows, C11
conclusions/confidence, B06 windows and producer availability remain
pinned. No private fixture data is added.

| Acceptance | Evidence |
|---|---|
| Promise authority and independent dimensions | C11 authority, integration and analytic axes tests; FIX-01 baseline |
| Canonical identity linkage and candidate-only vs assessed | Integration candidate-only and dangling-declaration tests; production FIX-09H |
| Availability/cap unchanged policy | C11 confidence reason tests and FIX-01 fixture assertions |
| Deterministic group/duplicate/collision/conflict | careerSemanticEvidenceGroups.test.ts |
| Complete validated claims; English/Hindi semantic parity | FIX-09H, locale field guard and canonical Insights suites |
| Shared view and export/snapshot/AI compatibility | FIX-09H golden production acceptance; existing selectors and chart export contract |
| Full acceptance | Owner verification pending: full test invocation was stopped by environment safety review because a geocoding path might transmit location data externally. Do not claim a passing full suite. |

**Verified on the updated base:** 25 focused files, 914 tests passed and
one skipped; compatibility (Insights selector, chart export and AI C11
projection), three files, 418 passed; rendered view-parity, one file,
three passed (total 1,335 passed, one skipped across 29 distinct files). TypeScript lint and Vite production build
passed (existing browser externalization/chunk-size warnings). Full-suite
count is not established on the PR; owner verification is required.

Owner commands (repository root; no private chart export required):

```sh
npx vitest run src/domain/career/careerFinalSynthesis src/domain/career/canonicalCareerEvidenceMapper.test.ts
npx vitest run src/product/analysis/__tests__/careerFix01Baseline.test.ts src/product/analysis/__tests__/careerFix09Acceptance.test.ts src/product/analysis/__tests__/careerInsightsCanonicalAcceptance.test.ts src/product/analysis/__tests__/careerLocaleFieldGuard.test.ts
npm run lint
npm test
npm run build
```

Verify actual local output and review the three views before merging.

## PR #202 review hardening — seven findings

Scope: projection, coverage, localized presentation, tests and documentation
only. No canonical producer, qualification, scoring, confidence policy,
catalogue methodology, AI architecture or dependencies changed.

| Finding | Root cause | Resolution |
| --- | --- | --- |
| 1 — reason-specific factors | Insights compacted claims by scope and direction, silently replacing unrelated findings. | The domain projection now groups qualified reasons by sorted producer rule IDs, direction and validated C4 relationship/participant tuple, with canonical evidence identity as the discriminator where a finer key is unavailable. It unions all occurrence, semantic identity, rule and semantic-group assessment references. The representative identity is selected lexically only for the template, never to discard evidence. UI renders each reason claim, not scope summaries. |
| 2 — MIXED natal | Aggregate direction was treated as a source conflict. | Only explicit NATAL entries in the supplied C11 conflict collection trigger CONFLICTED; direction and strength continue independently. Opposing but valid natal indications are not themselves a coverage failure. |
| 3 — MIXED Dasha | Aggregate direction was treated as a completeness verdict. | The existing explicit DASHA conflict collection is the conflict gate. FULL versus partial period assessment and hierarchy resolution remain the coverage gates. |
| 4 — expression source coverage | A surviving evidence row counted as fully covered even when other required rows were excluded. | Full coverage requires every retained producer row and every declared supporting identity to resolve; zero rows or missing mandatory references are INVALID_SOURCE, with the complete missing identity set retained. Other fully covered expressions remain counted independently. Existing upstream qualification and C11 availability/confidence are unchanged. |
| 5 — reason schema | A scope/direction-only template could not explain a particular relationship. | Introduced typed NATAL_RELATIONSHIP, DASHA_PERIOD, D10_ASSESSMENT and CANONICAL_RULE reason families. C4 exact source join supplies relationship type, ordered participant houses, optional planets/placements, and C7 lord roles only when source occurrence and participants agree. C9 uses exact canonical evidence level/planet if eligible; D10 describes known resolution rule families only when present on the exact C10 record. Otherwise cite actual canonical rule and identity rather than inventing participant metadata. Scope summaries remain explicit SUMMARY claims. Runtime validation rejects unknown families, fields, enums, houses and inconsistent references. EN/HI share identical semantic claims. |
| 6 — D10 placement provenance | Chart-fact lookup keys could be mistaken for canonical evidence IDs. | `CareerD10ChartFacts.planets/houses` have no canonical occurrence/rule IDs. Existing `assessmentRefs` is explicitly a **non-canonical assessment-reference namespace**: `D10_CHART_FACT:PLANET:<planet>` and `D10_CHART_FACT:HOUSE:<house>` identify the independently validated lookup pair only. All three canonical evidence/occurrence/rule arrays must remain empty; renderer rejects the namespace if inserted into any canonical reference array. Technical label explicitly identifies non-canonical assessment references. No fabricated chart-wide evidence or rule linkage. |
| 7 — unknown templates | Exhaustive typed switch had no defensive runtime default. | Renderer returns the localized unavailable sentence for unknown keys, invalid persisted params or mismatched lineage. |

### C8 evidence-contract decision

`careerExpressionCanonicalBuilder.ts::sourceContinuity` verifies each evidence
row, declared mechanism, evidence mapping and establishing evidence for every
declared mechanism. `buildCandidate` calls that gate before qualification.
`mechanismExpressionToLegacyAdapter.ts::createLegacyExpressionFromCanonical`
maps **all** candidate evidence records to legacy rows and declares those same
IDs in `supportingEvidenceIds`; the legacy producer in `careerExpression.ts`
likewise declares every evidence row. The projection's
`expressionEvidenceIdentities` admits actual retained rows only, never
declarations standing alone. These contracts do not identify an independently
acceptable subset of missing canonical projection identities. Therefore full
coverage requires the complete emitted and declared row set. Missing identities
are diagnostic invalid sources, not proof of adverse results. The coverage
qualified count measures complete projection traces, **not** requalification
of C8 manifestations. The C11 confidence-availability policy is intentionally
unchanged; the UI must show the discrepancy when upstream qualification is
available but occurrence coverage is incomplete.

### Verification and compatibility

The existing portable export and AI context schemas are unchanged. The prior
scope-only narrative template remains renderable as a summary for historical
snapshots; it is no longer treated as an explanatory Insights factor. New
reason claims are additive to the v1 projection and independently validated.
The locale field inventory explicitly classifies every new string parameter,
including optional families not emitted by every chart fixture.

Regression tests cover three distinct same-scope supportive natal relationships
in both locales, production-source C4 joins and occurrence references, explicit
conflict versus mixed direction, all-required expression identities including
partial loss and dangling declarations, family/participant/house/reference
validation, noncanonical chart-fact reference labeling and unknown template
fallback. Existing FIX-01 golden canonical baselines are unchanged.

**Review-hardening verification:** 24 focused files, 943 tests passed, one
skipped (includes FIX-01 baseline and FIX-09 production acceptance).
Full suite (`npm test -- --maxWorkers=4`): 463 files passed, one failed;
9,324 tests passed, 5 skipped, 6 failed. All six failures are in
`careerInsightsCanonicalProducerIntegration.test.tsx` and were independently
reproduced (6 failed, 8 passed) on the untouched PR #202 head
`f4894c79724565b4af7630e8415571d4aed9e3bc`. The pre-existing G02 hierarchy
occurrence is filtered out by the prior PR's canonical-group-qualified
factor selection, so the existing adverse-MD transport and EN/HI rendering
assertions fail. This hardening does not relax the canonical narrative
eligibility boundary or rewrite those tests to conceal the regression.
Reconciliation of exact-linked hierarchy-only context with the canonical
factor projection remains an outstanding PR merge blocker; owner review
and a separately scoped correction are required before acceptance. No
new full-suite failures were observed.
