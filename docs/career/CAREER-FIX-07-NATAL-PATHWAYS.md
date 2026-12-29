# CAREER-FIX-07 — Natal work-arrangement indicators and B05 outcome separation

## Scope and baseline

Source audit baseline: main at `9ba3f3db4960906e600cf80cd21537037e593291` (merged FIX-06 follow-up). This change implements the separation and conservative discovery layer in the Career Recovery and Implementation Master Plan. It does **not** approve an astrological qualification, scientific prediction, suitability verdict, recommendation, probability, or winning route. Owner must approve and validate any arrangement-specific methodology in a separate change. No new astrological producer is introduced. The AI explanation pipeline, C11, B01/B02/B04/B05 calculations, D10, timing, and compatibility adapter are unchanged.

### FIX-06 review

The recorded FIX-06 reference counters distinguish nine canonical source IDs across MD/AD/PD, four in MD, four distinct natal roots, and the upstream structural-support tally of six. One unique supporting canonical factor and five MD evaluated occurrences are distinct quantities. C9 unresolved hierarchy remains explicitly unresolved rather than deriving a combined result; B01 consumes canonical dasha context with explicit limitations. Frozen CW01 remains unchanged. The FIX-06 documentation records 344 focused passes, lint/build success, and 9,249 full-suite passes / 15 failures / 5 skipped; three failures were baseline-known, the others were not established as baseline. These are repository-recorded results, not executions for this PR.

Follow-up static review issues (not modified here): `getCurrentDasha` still has a legacy fallback and no explicit as-of/nesting checks in that function; guard missing MD/AD period IDs. `resolveLevel` can evaluate activation effect before availability of the condition; review whether negative/positive effects should remain decisive under unknown condition. In the analytical risk axis, challenge/mixed direction is counted separately from activation effect; check inconsistent source rows. These are bounded FIX-06 follow-ups, not reasons to reinterpret the B05 or natal contract.

## Source audit and design

* `careerPathwayEngine.ts` B05 only compares explicit B02 outcome candidates after B02 natal promise + activation + linked P2-09B qualification. B02 may include an untimed candidate. Neither B02 nor B05 is a natal employment-arrangement assessment.
* `mechanismExpressionToLegacyAdapter.ts` maps communication, writing, remote and foreign expressions to legacy INDEPENDENT_WORK, and service expression to SERVICE_EMPLOYMENT. These labels are compatibility routes, not self-employment, a salary, ownership, or financial readiness. B04 profession family/rank is also not mode proof.
* The C7 resolver registry has a CAREER_HOUSE_NETWORK producer for service-related supporting hubs and the dusthana institutional-work family. A mechanism vocabulary entry is not an implemented rule: SELF_DIRECTION, CONSULTING, PARTNERSHIP, BUSINESS and ENTREPRENEURIAL_EFFORT are future-only explicit producer routes. No new C7 mechanism is created here.
* The new sibling `analyzeCareerNatalPathways({ foundation })` reads original C4/C7 records from the canonical foundation. It cannot consume a B02 outcome, compatibility label, D10/refinement, transit, B04 ranking, period dates or LLM output. Domain output passes through the existing life-analysis/product mapper and Career view models to Insights, Detailed Analysis and Technical Evidence. No new AI schema, prompt, routing, evidence occurrence or recommendation.

## Discovery matrix (not qualification)

| Mode | Exact permitted source and scope | Result |
| --- | --- | --- |
| Employment/service | SERVICE_EMPLOYMENT, accepted C7 establishing linkage. Scoped 6H and enclosing 10H STAR | Unqualified hypothesis; 2H/11H or other scope is context only. This is not proof of a direct 6–10 relationship or paid employment. |
| Corporate/salaried | No approved producer | Not assessed |
| Institutional | INSTITUTIONAL_WORK / INSTITUTIONAL_SERVICE / INSTITUTIONAL_BASE | Context only, not contract type |
| Independent practice | Explicit SELF_DIRECTION C7 record with valid links (future producer only) | Unqualified hypothesis, not proof of self-employment |
| Consulting | Explicit CONSULTING C7 record (future only) | Context only, not independent consultancy |
| Partnership | Explicit PARTNERSHIP C7 record (future only) | Context only, not partnership ownership |
| Business activity | Explicit BUSINESS or ENTREPRENEURIAL_EFFORT C7 record (future only) | BUSINESS context only; ENTREPRENEURIAL_EFFORT unqualified hypothesis |
| Business ownership | No approved producer | Not assessed |
| Hybrid | No approved producer | Not assessed even when hypotheses coexist |

Discovery rules route typed source vocabulary; the arrangement qualification registry is deliberately empty. The narrow employment hypothesis is descriptive of existing service-related scoped structure, not an approved independent rule for the 6th/10th house. No single house, planet, generic work style, income indicator, degree of strength, D10 indication or time window establishes a contract type. A later methodology proposal must specify exact structural relationship types, lord/house and participant scope, necessary and opposing evidence, exclusions, validated fixtures and owner approval. Traditional hypotheses for 6/10 service, 1/3/7 professional self-direction and 7/10 commercial interaction, with D10 considered only as separately qualified corroboration, are possible *research topics*, not rules approved by this PR. Consult primary methodology sources and validate counterexamples before activation.

## Continuity and semantics

* Require valid canonical contract, C4 identity/qualification, C7 wrapper/candidate/candidate-set identity, matching source fingerprints and accepted evidence inventory. A source pattern qualified for a structural purpose is not a qualified employment arrangement. INSUFFICIENT_DATA is retained as explicitly unqualified source context; UNQUALIFIED, quarantined, absent and conflicting links do not establish a hypothesis.
* Require source-provenance establishing relationships and mechanism evidence owned by the exact candidate and pattern, with structural firewall; relationship classification IDs are shown only if directly linked, never invented. Generated structural candidate evidence is accepted by the existing C7 continuity helper; refining or rejected rows cannot establish a pathway. Houses are separately scoped to the candidate vs enclosing pattern. Exact duplicates collapse; conflicts are not resolved according to iteration order. Results are frozen and sorted.
* AVAILABLE describes source inventory, not complete method coverage; PARTIAL describes known missing/conflicting sources. NOT_IDENTIFIED applies only to current producer categories with available sources and no relevant indication, NOT_ASSESSED to unknown/unimplemented or unresolved categories; neither means unsuitable.
* Every mode has qualification/confidence NOT_ASSESSED. Coexistence is not hybrid, relative superiority or a recommendation. Timing/outcome corroboration is NOT_ASSESSED because no approved exact same-pathway link exists. Skills, experience, financial readiness, preference and market/opportunity remain unknown. No practical financial decisions are inferred.
* Existing B05 results and evidence IDs remain available and unchanged, but UI explicitly labels outcome categories and clarifies the compatibility scope. New natal evidence is optional for persisted older records, is deep-copied at product boundary, and rendered independently of B05 availability. English and Hindi copy supplied. Technical source IDs only appear in Technical Evidence.

## Review follow-up: mode-level continuity and informational notices

The primary hypothesis/context status and reason describe retained evidence. They intentionally do not downgrade a valid hypothesis just because another source for the same mode fails. The separate, required `sourceLinkageStatus` states what happened in the mode's observed source inventory:

| Linkage status | Meaning |
| --- | --- |
| RESOLVED | At least one source was linked, with no known rejected/unresolved sibling for this mode. Not a qualification or complete methodology claim. |
| PARTIAL | At least one source linked and at least one sibling was unresolved or ineligible. |
| UNRESOLVED | At least one unresolved or ineligible source and no retained link. |
| NOT_ASSESSED | Neither retained links nor known unresolved source rows for this mode. |

Missing wrapper/candidate joins now always emit a source-link-invalid diagnostic and downgrade overall source coverage to PARTIAL, even if normalization emitted no error. Dropped wrapper IDs are accounted for across all affected declared modes; retained unique wrapper IDs are processed once. Exact duplicate records do not create false partial status. Compact and detailed UI expose the partial-linkage limitation without showing technical IDs outside Technical Evidence. The two permanent methodology-boundary codes always remain informational notices, grouped separately from source diagnostics; they are not error states and never downgrade source coverage. New tests cover partial hypothesis/context, silent join failure, conflicting wrapper modes, exact collapse, independent linkage state, English/Hindi presentation and the informational grouping.

## Validation checklist (owner executes manually)

Tests added for absent/partial/empty, generic service and institution, scoped employment, independent future producer, both/coexistence, neither, ambiguous/missing/quarantined records, source identity, deterministic deduplication, immutable output, no qualification or practical recommendation, and independent UI/DTO availability when B05 is absent. Future-producer fixtures are synthetic and do not establish live coverage or validate a natal rule. Existing B05 regression tests remain.

From repository root (PowerShell or shell):

```sh
npx vitest run --config vitest.standard.config.ts src/domain/career/careerPathway src/domain/career/CareerDomainInterpreterV2.test.ts src/product/analysis/__tests__/productAnalysisMapper.test.ts src/components/career/CareerPathwayComparisonSection.test.tsx src/components/career/CareerInsights.test.tsx src/pages/__tests__/CareerPage.test.tsx
npm run lint
npm run build
npm test
```

No local test, lint, build, or chart execution was performed for this PR. Compare complete-suite failures with main; do not dismiss new failures as baseline without a matching baseline run. On the reference chart inspect Insights, Detailed Analysis, Technical Evidence in English and Hindi, and compare B01/B02/B05/C11 and C9 counts against main. Verify any 6H scoped hypothesis traces to actual C7 candidate, C4 pattern and accepted establishing IDs; if source links cannot be resolved the row must not claim a hypothesis. Observe absence of actual independent/ownership qualification on today's C7 inventory. Do not demand a pathway winner, D10 upgrade, or a particular candidate count. Approval gate: review the discovery scope before merge; separate validated methodology approval is necessary to ever enable arrangement qualification.
