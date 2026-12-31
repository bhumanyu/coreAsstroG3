# E-04D — Canonical product and selected period

Base main: 7986c3fe8f82c0a4525d54fe4207976f7dd0866b (after E-04C merge 351353b729588767325f07ca68fb8239f41e9b36).

## Phase 0 source audit (before production edits)

| Path | Existing contract / gap | Boundary |
|---|---|---|
| productAnalysisMapper.mapCareer → mapDashaPeriods | Shared generic mapper derives role from level and direction from effect; loses independent C9 assessment, strength and evidence namespace. | Career-specific projection using E-04B normalized timing; keep generic Wealth mapper unchanged. |
| projectCareerHierarchyEvidence | Existing exact level, period and parent join; emitted hierarchy IDs are reconciled with product evidence registry. | Keep ownership guards; distinguish C9 record IDs from emitted occurrence references. |
| mapDashaState | Joins current temporal nodes with Career periods by level and re-derives direction. | Require exact producer identity, participants and intervals for canonical attribution; no legacy verdict fallback. |
| createSelectedPeriodActivationContext | Selection IDs are resolver IDs (canonical or legacy); periodIdentity separately retains actual producer periodId/parentPeriodId. Optional PD supported in context but not exposed by product service. PD validation reconstructs legacy ID even for canonical selection. | Validate actual child and its identity; preserve selection namespace. |
| buildSelectedCareerDashaActivation → selectedPeriodProductService → mapSelectedPeriodSynthesis | Selected activation carries canonicalDashaAnalysis; PBA-06 assembly projects expression/wealth results but drops full C9 hierarchy and periodIdentity before product mapping. | Keep PBA-06 synthesis semantics; add selected-only projection and typed identity failure at service boundary, no current ledger borrowing. |
| productAnalysisService.analyzeRun / selectPeriodForRun | Both assemble selected inputs separately from retained domain artifacts; same contract but duplicated assembly. | Shared assembly, no horoscope or interpreter re-run; baseline remains separate. |

Existing period fields: level, planet, dates, periodId/parentPeriodId, compatibility effect/role/direction, evidenceIds, condition/reason/diagnostics. Missing: independent role/strength/semantic assessment and distinct canonical evidence vs emitted occurrence references; full hierarchy fields; selected service identity and canonical projection. C11 remains sole final-conclusion authority. Selected C9 has no independent emitted DomainEvidence ledger at this boundary; preserve actual canonical records rather than manufacture or borrow current occurrences. Historical DTO fields remain optional. No new rule, hierarchy resolution, confidence, Wealth calculation, or AI migration.

## Evidence-ID namespace ownership

- `CareerTimingProduct.canonicalEvidenceIds` and `CareerDashaCanonicalEvidence.id` own C9 canonical output-record IDs.
- `CareerTimingProduct.evidenceIds` and product `evidenceOccurrenceIds` own verified emitted `DomainEvidence.id` occurrence references only.
- Canonical record IDs must not be copied into `evidenceOccurrenceIds`; occurrence IDs are populated only by verified ledger joins in the C9 evidence projector.
- If no genuine occurrence ledger source exists, `evidenceOccurrenceIds` is empty. It is never populated from canonical evidence IDs or reconstructed by planet/level matching.

## Review-hardening record

| Finding | Root cause | Resolution |
|---|---|---|
| Incomplete canonical periods were dropped by the mapper | The projection early-exited when role or direction was missing | Canonical identity, interval, assessment and diagnostics are preserved; missing role/direction/assessment use explicit unavailable representations and retain the period row |
| Evidence namespaces could be conflated | The product mapper duplicated `evidenceIds` into `evidenceOccurrenceIds` | Canonical C9 record IDs remain in `canonicalEvidenceIds`; occurrence IDs come only from verified C9 ledger occurrences, otherwise the occurrence array is empty |
| Clipped legacy selections could look canonical | The compatibility exception lacked an explicit product status and could retain canonical-looking qualification | The selected-period result adds `LEGACY_CLIPPED` compatibility status, with no canonical C9 projection, no borrowed current evidence, and unavailable qualification |
| PD identity validation was incomplete | Canonical PD parent ownership and duplicate producer identity were not consistently enforced | Canonical PD requires exact ID plus matching AD parent; missing/wrong parent is rejected; duplicate PD producer IDs and ambiguous legacy children remain unresolved |
| `UNAVAILABLE` Dasha state could be mistaken for a negative verdict | Current-Dasha projections and UI consumers lacked an explicit regression around unavailable annotations | Product and view-model tests prove `UNAVAILABLE` remains unavailable/non-negative and UI fallback rendering does not show challenge/weak verdict copy |

## Validation

Pending implementation and owner verification.
