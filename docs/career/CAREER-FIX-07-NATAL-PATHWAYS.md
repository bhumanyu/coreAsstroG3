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

## Post-merge review hardening (base `c5aadf17`)

Scope: FIX-07 continuity, trace transparency and presentation only. No discovery catalogue, qualification authority, methodology version, scores, producer rules, timing/outcome calculation, AI architecture or dependencies changed.

| Finding | Root cause | Resolution |
| --- | --- | --- |
| 1. Normalization failure boundary and diagnostics | Normalizer errors were treated as duplicate-wrapper conflicts; exclusion depended on the candidate being absent from the normalized map. | Collect ERROR candidate IDs independently and reject them before the evidence builder, even if the normalizer retains an otherwise valid row. Emit `NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID` for normalization failures and the existing link-invalid diagnostic for affected wrapper joins; duplicate-conflict is reserved for conflicting duplicate C4/C7 wrapper records. Blank identities are invalid links, not duplicates. Warnings alone do not reject. |
| 2. Evidence trace | The helper accepts both supplied IDs explicitly accepted by C7 and deterministic candidate-scoped structural rows; the original DTO merged them. | Separate the disjoint ID sets (contract below). Preserve the same accepted-evidence and relationship/participant continuity checks; copy and freeze both arrays in the product mapper and display separate labels in Technical Evidence. |
| 3. Mode attribution | `find` assumes at most one rule owns each mapped mechanism type. | Keep `find`; the catalogue invariant test requires each listed mechanism type to occur exactly once across all rules (including repeated entries inside one rule). Unmapped types are intentionally ignored. No rules were added, removed or altered. |
| 4. B05 labels | Insights used legacy labels when the natal assessment was absent; the B05 explanatory JSX guard also lacked its closing brace. | Always use the clarified outcome-category labels and B05 scope copy whether or not natal data exists. Natal presence controls only the separate natal section. Test both cases. |
| 5. Unresolved linkage | The explicit notice covered PARTIAL only, although compact mode intentionally retained UNRESOLVED rows. | Show a distinct, localized UNRESOLVED notice in both compact and full rendering; leave compact filtering unchanged. Partial remains a different state with retained indicators. |

### Finding 1 verification: identical duplicate warning is non-rejecting

The suspected duplicate-warning defect was investigated and disproven. `sourceFingerprint` treats arrays as unordered sets by fingerprinting, deduplicating, and sorting their entries. In `normalizeEvidence`, identical rows sharing an evidence ID therefore produce `C8_DUPLICATE_MECHANISM_EVIDENCE_ID` at `WARNING` severity and collapse to one representative. Only blank identities or differing payload fingerprints become `ERROR`; pathway analysis rejects candidates only for normalization errors. A warning does not downgrade source coverage, break C7-to-C4 linkage, or remove retained evidence.

The standing regression in `careerNatalPathwayEngine.test.ts` uses a valid service C7 candidate with two identical evidence rows and asserts `HYPOTHESIS_IDENTIFIED` / `RESOLVED`, retained deduplicated evidence, unchanged source coverage, and no normalization-invalid or link-invalid pathway diagnostic. It also checks that the normalizer's duplicate warning is the only duplicate-related signal. This guards against future changes to fingerprinting or normalization accidentally making warnings reject valid sources.

Finding 2 detail is preserved additively on `NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID` diagnostics as optional `normalizationCode` and `normalizationEvidenceId`. These raw values remain structured technical metadata: they are copied through the existing DTO, shown only in Technical Evidence, and excluded from localized copy.

### Exact evidence trace contract

The C7 producer (`careerMechanism/resolver/defaultCareerMechanismResolver.ts`, `buildCandidateEvidence`) generates PATTERN, PARTICIPANT_ROLE and RELATIONSHIP structural rows first, separately from supplied establishing evidence it validates and records in `acceptedEstablishingEvidenceIds`. The existing `isEstablishingMechanismEvidence` continuity helper permits both the explicitly accepted IDs and rows whose deterministic ID is recomputed from the candidate ID, source, participants and relationships. It still requires establishing role, allowed structural source, candidate mechanism type, pattern ownership, provenance coverage, and exclusion of rejected/firewall-excluded IDs.

* `establishingEvidenceIds`: exactly the sorted unique explicitly accepted IDs, all verified by the continuity helper. A nonempty accepted inventory is still necessary for this FIX-07 evidence link; a generated row alone never establishes a mode.
* `structuralEvidenceIds`: sorted unique IDs of the remaining continuity-valid rows, with deterministic candidate-scoped identity and not explicitly accepted. If a deterministic ID is explicitly accepted, it appears only in the first array. The two sets are disjoint; their union is the prior continuity-valid trace.
* Relationship and participant references continue to derive from the same validated union; no change to the discovery role, qualification, confidence or same-pathway timing status. Refining, rejected, invalid and firewall-excluded rows enter neither set.
* Fresh outputs always include both arrays, including an empty structural array where applicable. A legacy persisted record without the new field retains its unsplit IDs with a legacy label; no acceptance split is fabricated. Both fields are technical-only.

English and Hindi use the existing `career.ui.natalPathways` locale namespace in `src/i18n/resources.ts` (the location of the diagnostic and linkage copy). Regression tests exercise normalizer error containment, genuine wrapper conflicts, exact evidence sets, catalogue uniqueness, product trace copying, B05 presence/absence and localized notices. The existing FIX-07 interpreter assertion now uses the typed conclusion accessor to avoid an implicit-any error; no production interpreter change.

## Validation checklist (owner executes manually)

Tests added for absent/partial/empty, generic service and institution, scoped employment, independent future producer, both/coexistence, neither, ambiguous/missing/quarantined records, source identity, deterministic deduplication, immutable output, no qualification or practical recommendation, and independent UI/DTO availability when B05 is absent. Future-producer fixtures are synthetic and do not establish live coverage or validate a natal rule. Existing B05 regression tests remain.

From repository root (PowerShell or shell):

```sh
npx vitest run --config vitest.standard.config.ts src/domain/career/careerPathway src/domain/career/CareerDomainInterpreterV2.test.ts src/product/analysis/__tests__/productAnalysisMapper.test.ts src/components/career/CareerPathwayComparisonSection.test.tsx src/components/career/CareerInsights.test.tsx src/pages/__tests__/CareerPage.test.tsx
npm run lint
npm run build
npm test
```

No local test, lint, build, or chart execution was performed for the **original** FIX-07 PR; see the post-merge hardening verification record below for the requested new executions. Compare complete-suite failures with main; do not dismiss new failures as baseline without a matching baseline run. On the reference chart inspect Insights, Detailed Analysis, Technical Evidence in English and Hindi, and compare B01/B02/B05/C11 and C9 counts against main. Verify any 6H scoped hypothesis traces to actual C7 candidate, C4 pattern and accepted establishing IDs; if source links cannot be resolved the row must not claim a hypothesis. Observe absence of actual independent/ownership qualification on today's C7 inventory. Do not demand a pathway winner, D10 upgrade, or a particular candidate count. Approval gate: review the discovery scope before merge; separate validated methodology approval is necessary to ever enable arrangement qualification.

## Post-merge hardening verification record

Executed on base `c5aadf17` plus the above hardening with Node 22.20.0, npm 10.9.2 and locked Vitest 4.1.11. No package or lockfile changes. The checks use repository fixtures, not a private reference chart.

- Focused pathway/domain, CareerInsights/view-model and product mapper suites: 551 passed across six files. The separately included CAREER-FIX-01 suite had 8 passed, 3 failed and 1 skipped (combined: 559 passed, 3 failed, 1 skipped).
- Untouched main CAREER-FIX-01 reproduction: the exact same three failures (chart A/B C10 vs OTHER bucket counts; chart C ranking eligibility). No baseline expectations were changed.
- `npm run lint`: passed after using the typed conclusion accessor in the existing FIX-07 integration assertion. Main had a JSX parse error in the pre-existing conditional B05 scope copy; hardening removes that guard.
- `npm run build`: passed, with existing Vite browser-externalization and chunk-size warnings.
- Locale inventory: explicitly classified the FIX-07 structured fields in both view models, including the new trace and optional diagnostic source ID. The separate locale/Insights canonical acceptance run had 20 passed and 2 failed; only pre-existing profession inventory fields remain unclassified, outside this scope.
- `npm test`: initial full run was killed (exit 137) while other checks were running. Retried with `npm test -- --maxWorkers=4` (same complete suite, reduced worker concurrency); completed: **450 files passed, 10 failed; 9,275 tests passed, 15 failed, 5 skipped** (190.39 seconds). The full run started before the final test-only locale inventory update and its cached locale guard still reported the natal paths; the subsequent targeted locale/Insights run on the final inventory confirmed those paths are now classified. Final lint was rerun after that test-only change and passed.
- All 15 full-suite failing test names were reproduced on untouched main by running the nine affected test files (13 failures) and the locale field guard separately (2 failures). The final targeted locale guard has only unrelated profession fields outstanding. No new failing test names were observed. Do not regenerate golden baselines or adjust unrelated production methods to make this hardening pass.
