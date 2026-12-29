# CAREER-FIX-11 — Planetary dignity and strength

## 11A — Single-planet contract

Root cause: C6 exposes a career-oriented condition vocabulary, not a lossless independent planetary-strength assessment. A separate read-only projection isolates one planet and preserves canonical source identities. It must not call an engine calculator or change C6/C11 authority.

| Original | Corrected | Producer | Justification |
|---|---|---|---|
| No standalone single-planet contract | Explicit immutable D1 factors, coverage, source references and diagnostics | Horoscope and optional C5 relevance | Missing/invalid inputs are not negative or neutral |

No intentional canonical baseline changes. Provenance IDs use the PQ_SOURCE namespace, not occurrence IDs. All career effects and the overall qualification are NOT_ASSESSED pending approved modifier rules. Partial lordship is not exhaustive. Optional relevance, if supplied, must match the requested planet. No private chart inputs are recorded.

Remaining: 11B Rahu convention; 11C Shadbala and relationship context; 11D combustion details; 11E read-only integration.

## 11B — Rahu dignity

Original C6 vocabulary can collapse moolatrikona. Corrected projection retains the engine's exact dignity status and validates the recorded Rahu sign convention. Taurus exalted, Scorpio debilitated, all others neutral-sign. No new node lordship or dignity convention. Missing dignity remains unavailable even when the sign is known. Root cause: a reduced analytical mapping is not a full source-record vocabulary. Producer: PlanetFact.dignity. Canonical baseline unchanged. Remaining: 11C–11E.

## 11C — Jupiter independent strength factors

Root cause: C6's compact summary omits the full Shadbala record and structural context. The projection now retains the complete canonical aggregation, minimum, ratio, component evidence, D1 sign/house and sign lord, recorded house ownership, relevance and explicit dispositor condition. Incomplete aggregation stays partial and no zero is inserted. Existing C6 trace is accepted only through the single-planet integration entry point; without it aspects/conjunctions are NOT_ASSESSED. D10 is not read. Original baseline canonical results unchanged; new fields are source-only, no modifier. Remaining: 11D–11E.

## 11D — Jupiter combustion detection

Root cause: a detected combustion condition is not an approved Jupiter-specific career modifier. Original: compact condition; corrected: canonical CombustionAssessment with category, shortest separation, 11° orb, 3° deep orb, version and provenance. Detection has a separate explicit state from career effect. The layer validates the recorded rule metadata but does not recompute separation or category. No mitigation, strength downgrade or C11 application authorized. Original canonical occurrences and scores remain unchanged. Remaining: 11E integration.

## 11E — C6/C11 and product integration

Root cause: a raw condition and its canonical relationship/assessment links were not exposed as an independent planetary factor inventory. The production interpreter invokes the single-planet projection for Rahu and Jupiter **after** C11. C6 already produced the influence trace. Reuse its record (not a batch re-evaluation). The current C4 natal evidence mapper intentionally excludes C6 condition rows from natal votes: the C6 foundation combustion assessment has no separate canonical source occurrence ID. Therefore link the actual C6 record path, and preserve existing occurrence IDs only when supplied and resolved; never fabricate an occurrence. C7 relationship links are accepted only from a valid natal foundation record resolving to the original C4 producer and existing eligible C11 identities. Shadbala remains a distinct source factor (PQ_SOURCE namespace), even when the canonical minimum is met, not an additional C11 vote. No C6 batch, C4, C9, C10, B-series or C11 calculation changes.

| Original | Corrected | Producer | Justification |
|---|---|---|---|
| Compact C6/foundation records only | Additive optional planetaryQualifications in CareerConclusionData, life-analysis projection and ProductAnalysis | Existing Horoscope + C6 trace + C7 + C11 references | Full source context with explicit NOT_ASSESSED application |
| Independent combustion occurrence assumed | Exact existing source record path; empty occurrence set where producer supplies none | C6/foundation; C4-only natal mapper | No invented evidence or duplicate vote |

Structured product/snapshot consumers can inspect the optional projection; no new user-facing text or export format change. Old snapshots lack this field, not a negative assessment. No new private fixture data. No methodology approval outstanding for read-only projection; Jupiter-specific career modifier, new Shadbala weighting and alternative Rahu conventions remain blocked pending owner approval.

Product DTO source references use lowercase property paths (`horoscope.planetFacts[...]`) rather than the internal type name. They are strings/IDs, never an embedded Horoscope. C11 links additionally require resolved, non-duplicate, non-excluded evidence identities.

## FIX11-R1–R5 — Review hardening

Base: main `58a2cccbe7d0315c7d57622b7f6806d7dbdb9d74` (including prior FIX-11 changes). This is a validation/projection-only change.

| Finding / original behavior | Corrected contract | Existing producer / justification |
| --- | --- | --- |
| R1: one coverage value conflated missing career context with core strength | `coverage.core`, `coverage.contextual`, `coverage.provenance` use FULL/PARTIAL/UNAVAILABLE/INVALID_SOURCE independently | Horoscope / C6 trace; contextual absence cannot downgrade core |
| R2: trace arrays were consumed before validating coverage and row identity | Reject malformed shape, aspect pair/type or occurrence duplicates, conflicting natures, invalid source/target, conjunction membership, and co-location mismatches; withhold the relevant trace factor on partial producer availability | `planetaryInfluenceTrace.ts`, `aspectInfluence.ts`, `planetaryRelationships.ts`; no aspect/relationship calculations |
| R3: C6 linkage accepted unknown source paths and silently trimmed failed occurrence references | Validate the C6 record path, category, source identity, uniqueness and entire declared occurrence list against existing foundation and C11 references. Missing sources remain NOT_ASSESSED; inconsistent ones INVALID_SOURCE. Detection stays independent. | C6 condition, C7 natal foundation and C11 reference integrity. No repair IDs or extra votes. |
| R4: complete aggregation accepted an incomplete component inventory | Validate the producer's completeness manifest, minimum-result consistency, component records and planet ownership; retain all accepted values verbatim | `shadbala.ts` requires five aggregate component/subcomponent rows and separately provided completeKalaBala; no reconstruction of totals, ratio or components |
| R5: additive DTO compatibility was only implicitly tested | Explicit tests for optional-field absence through both mappers, legacy JSON round trip, unchanged evidence, exact source/status projection, and serializability | CareerConclusionData → LifeAnalysisCareerDetailViewModel → CareerProductAnalysis; no new authority |

Coverage axis definitions:
- Core: dignity, placement, lordship and canonical combustion (including explicit NOT_APPLICABLE), plus Shadbala for the seven classical planets with a minimum requirement. Rahu/Ketu retain their existing incomplete Shadbala factor unchanged; producer node policy makes it non-mandatory for core. A partial core factor remains partial.
- Contextual: career relevance, dispositor, aspects and conjunctions. Missing optional inputs count as unavailable, never as negative. Trace factors depend on their own producer availability, not unrelated overall trace coverage. Partial trace data is not exposed as a finding.
- Provenance: INVALID_SOURCE if any factor rejects a source; PARTIAL if a supplied trace declares partial integrity for a consumed factor; FULL if accepted factor references exist and none are invalid/partial-trace; UNAVAILABLE when there are no accepted references. Absence of optional context alone does not affect provenance. The downstream combustion link retains its separate status.
- Core/contextual aggregation: invalid wins within its own axis; all required rows available = FULL; some available/partial = PARTIAL; none = UNAVAILABLE. No factor is promoted to improve coverage.

The existing product mappers are structural pass-throughs of the optional projection. There were no scalar-coverage consumers in C11, product mappers or UI; the canonical engine does not use this projection for scoring. Persisted snapshots without planetaryQualifications remain unchanged. The coverage shape intentionally changes for newly generated FIX-11 projections; previously persisted FIX-11 scalar projections are not silently migrated or interpreted by this work (no scalar readers exist). No dependencies, engine, methodology or evidence ledger changes.

Regression tests added; execution deferred to owner per request. See acceptance report for commands. No baseline output is certified until owner verification.
