# Phase 5B — Career Insights redesign

Status: proposed for review before PR-133. Documentation only.

Normative dependencies: [Career Experience Architecture §4.1](CAREER-EXPERIENCE-ARCHITECTURE.md#41-visible-fact-inventory), [§4.2](CAREER-EXPERIENCE-ARCHITECTURE.md#42-existing-inline-journey-state-logic-to-move), [§5](CAREER-EXPERIENCE-ARCHITECTURE.md#5-status-and-copy-contract). This is an authored extension, not a verbatim recovered review-thread contract. The exact four enum literals were not supplied in the accessible thread; the proposed literals below require review. Source vocabulary remains frozen.

## 1. Objective and frozen constraints

Present a readable career overview without a second reasoning engine. C11 alone owns the integrated verdict. P4 explains, never replaces or upgrades it. Natal promise is separately labelled context. Preserve verdict existence, C11 coverage, P4 explainability and P4 source sufficiency independently (CareerViewModel.interpretationStates). No scoring, ranking, timing calculation, inferred adverse evidence, or new domain enums. No raw enum tokens, IDs, rule names or diagnostics in copy. Existing Detailed Analysis and Technical Evidence remain unchanged; the new Insights summary is an explicit placement exception to §4.1, not a change in source ownership.

## 2. Five sections

1. Overall Outlook: C11 verdict, final direction/strength, confidence, labelled natal strength/headline and confidence when available, P4 explanation and limitations, completeness note.
2. Strengths: eligible SUPPORT evidence titles and safe explanations (see §2.1), separately labelled natal manifestations. No inferred strengths from missing challenge evidence.
3. Challenges: eligible CHALLENGE evidence titles and safe explanations (see §2.1), B01 risk assessment and limitations. No adverse inference from incomplete sources, nonactivation or unavailable D10.
4. Career Direction: C8 style/leadership/traits and expression candidates with qualification; C10 relationship; B04 candidate families and independent ranking availability; B05 comparison and per-mode candidate status. No career recommendation or suitability inference.
5. Timing: C9 aggregate activation and pressure, MD/AD/PD planet/date/effect/direction/condition; B01 indicative timing windows and B06 generic candidate windows separately; transit context; no specific event prediction.

Remove Journey from Insights; retain accessible layer tabs and compact links to Detailed Analysis and Technical Evidence. P4 is a subordinate explanation slot, not a sixth section.

### 2.1 Strengths and Challenges eligibility

The internal selector predicate evaluateEvidenceEligibility evaluates in the following order, short-circuiting at the first match. Eligibility is presentation-only and does not modify canonical evidence.

| Priority | Predicate | Eligibility |
|---|---|---|
| 1 | Occurrence ID appears in evidenceDiagnostics with CAREER_EVIDENCE_IDENTITY_CONFLICT | SUPPRESSED |
| 2 | Explicit sourcePresent flag for the record's verified owning source is false | SUPPRESSED |
| 3 | Applicable conditionAssessment is UNAVAILABLE | SUPPRESSED |
| 4 | Applicable conditionAssessment is PARTIAL | PARTIAL |
| 5 | Applicable conditionAssessment is FULL | DISPLAYABLE |
| 6 | Condition assessment is not applicable by the source contract | DISPLAYABLE |
| 7 | Applicable conditionAssessment is missing or malformed | SUPPRESSED |

An absent P4 projection or unmapped source flag is not an explicit false flag. Only use a verified source-owner mapping; do not guess from free-text source names. Unknown condition applicability must fail closed (SUPPRESSED), not be treated as not applicable.

#### Explicit source applicability classification

classifyEvidenceApplicability(technical.source) is an internal selector function returning ordinary, condition-dependent (C9 period or B04 participant), or unknown applicability. Use the producer literal families validated in src/components/career/careerEvidenceExplorer.ts (deriveEvidenceStage) and CareerEvidenceExplorer.test.tsx on main. The explorer's token regex is a navigation grouping, not sufficient proof of condition applicability: use a verified literal allowlist, not arbitrary strings containing a stage token. Normalize case consistently with deriveEvidenceStage. The following table is the initial allowlist/family contract; additional literals require producer verification and a regression test.

| Producer family | Verified literal examples / stage tokens | Applicability |
|---|---|---|
| C4–C7 structural | C4_STRUCTURAL_REASONING, C7; C4/C5/C6/C7 stage tokens | Ordinary |
| C8 | C8 | Ordinary |
| C9 | C9_DASHA, CAREER_C9_DASHA_RESULT | Condition-dependent; exact period evidenceIds linkage required |
| C10 | C10_D10, C10_D10_NATAL_PROMISE_CHECK | Ordinary |
| C11 | C11 | Ordinary |
| B01 | B01-AXIS-PROJECTION-v1, B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION | Ordinary occurrence; separate aggregate activation condition remains source-owned |
| B02 | B02_NATAL_PROMISE_AND_LINKED_ACTIVATION, B02-OUTCOME-QUALIFICATION-01 | Ordinary |
| B04 | B04, B04-PROFESSION-RANKING-v1 | Condition-dependent for participant factors; stage alone does not establish participant linkage; suppress unresolved factors, not ranking summaries |
| B05 | B05-DUAL-POTENTIAL-v1 | Ordinary |
| B06 | B06-EVENT-SPECIFIC-TIMELINE-v1, B06 | Ordinary |
| Unknown / unverified | D1, D10, DASHA, TRANSIT, CAREER_ENGINE, USER_REPORTED, empty, missing or unrecognized literal | SUPPRESSED pending verified mapping |

The examples are verified against explorer tests, not proof that every literal is emitted in a canonical fixture or that every B04 record represents a participant. Verify actual producer and linkage before admitting a factor. Unknown classification maps to LINKAGE_UNRESOLVED after higher-priority identity/source checks. conditionAssessment == null is never a not-applicable signal. Ordinary C4 structural evidence with no assessment is DISPLAYABLE (assuming no earlier suppression); a B04 participant with missing applicable assessment is SUPPRESSED with ASSESSMENT_MISSING, or LINKAGE_UNRESOLVED if the required participant cannot be linked. No ordinary classification authorizes a named adverse participant claim.

#### Type-level applicability and source boundaries

The source types on this branch establish the following distinctions:

| Category | Real interface/path | Applicability |
|---|---|---|
| Ordinary canonical evidence occurrence | ProductEvidence; CareerViewModel.evidence[number] (UserFacingEvidence) | Neither interface exposes conditionAssessment. For ordinary non-condition-dependent findings, assessment is not applicable by contract. This does not authorize condition-dependent claims. |
| C9 period-condition finding | CareerDashaPeriodViewModel.conditionAssessment; ProductAnalysis.career.activation.dasha.periods[].conditionAssessment | Applicable to period-condition findings; optional field is FULL/PARTIAL/UNAVAILABLE. Link through exact period evidenceIds, never planet-name matching. Missing field or unresolved required linkage is SUPPRESSED. |
| Pattern participant condition finding | ProductCareerPatternQualificationParticipant.conditionAssessment, sourceCondition and condition; VM.profession.patternQualifications[].participants[] | Applicable to participant-condition findings; assessment and sourceCondition are optional source fields. Missing assessment or unresolved participant linkage is SUPPRESSED. |
| B01 activation condition finding | ProductCareerAnalyticalAxes.activation.result.conditionAssessment | Applicable to aggregate activation-condition findings only; not a substitute for individual C9 or participant assessment. |
| Other source summaries (C8 candidates, C10 relationship, B04 ranking, B05 comparison, B06 windows, P4 narrative) | Corresponding source-native DTOs | Not condition assessments themselves; retain their own statuses. Do not convert qualification, availability or coverage into conditionAssessment. |

ProductEvidence does not carry a universal condition-applicability discriminator or participant-to-occurrence link. Pattern qualification participants do not expose an occurrence ID in their interface. Therefore a condition-dependent factor without verified canonical linkage cannot be safely displayed; record this as a projection gap, suppress that factor, and leave the canonical DTO unchanged. Do not infer applicability solely from whether an optional field is present. Where multiple applicable linked assessments are required, evaluate each and retain the most restrictive eligibility (SUPPRESSED before PARTIAL before DISPLAYABLE); never select the most favorable assessment.

#### Separate adverse-finding presentation gate

The separate presentation predicate evaluateParticipantAdverseNaming must have an independent test suite from evaluateEvidenceEligibility. In addition to eligibility, the component must permit naming a participant as adverse only if that participant's conditionAssessment is FULL and its assessed condition is WEAK or AFFLICTED, consistent with the architecture's pattern-qualification policy. This gate is independent of record eligibility. SUPPRESSED records never render. PARTIAL records render as qualified, neutral findings with a partial-assessment limitation, but never name a participant as adverse, even when the supplied condition is WEAK or AFFLICTED. Missing/malformed participant assessment or condition fails the naming gate. Do not reuse an unsafe title or explanation that indirectly names the adverse participant; use neutral localized copy instead.

For C9 period-condition findings with direction CHALLENGE, verified structured linkage is the sole naming authority: neutral copy is required unless `evaluateParticipantAdverseNaming` permits naming through the exact occurrence link, FULL assessment and recorded WEAK/AFFLICTED condition. Prose matching (participant names and adverse-condition wording) is restriction-only for these records — it may force neutral copy but can never waive the structured-linkage requirement, so adverse phrasing outside the recognized wording list cannot leak through. For ordinary families the prose-based gate remains an additional restriction only and never establishes naming authority either.

#### Recorded projection gap: adverse-participant naming

`CareerEvidenceViewModel` (the `UserFacingEvidence` projection consumed by Insights) does not carry pattern-participant linkage: `ProductCareerPatternQualificationParticipant` exposes `conditionAssessment`, `sourceCondition` and `condition`, but no occurrence ID that can be joined to a `CareerEvidenceViewModel.id`. Because verified B04 participant linkage cannot be established, adverse naming of B04 pattern participants remains deferred. Planet-name or title matching is explicitly not a substitute. B04-sourced evidence records therefore fail closed as SUPPRESSED (LINKAGE_UNRESOLVED) under `classifyEvidenceFamily`. The independent `evaluateParticipantAdverseNaming` predicate permits naming only with verified occurrence linkage, FULL assessment and recorded WEAK/AFFLICTED condition. For C9 period-condition prose, exact period evidenceIds linkage plus matching structured period/participant reason and condition can satisfy this gate; ordinary sources cannot borrow that authority. Ordinary DISPLAYABLE structural challenge prose remains visible subject to narrative safety and locale availability. PARTIAL findings and otherwise eligible findings with unverified participant-specific adverse wording use neutral localized finding copy, not unavailable placeholders, without changing eligibility. Legacy prose checks for planetary names and condition wording are defensive filters, not proof of linkage or exhaustive language validation; a name in prose can only restrict existing verified authority, never establish it.

#### Occurrence and risk handling

Consume VM.evidence and VM.evidenceDiagnostics directly. CareerViewModel owns first-wins occurrence deduplication; the Insights selector performs no deduplication whatsoever. Match identity-conflict diagnostics by evidenceId only (equal to VM.evidence item.id), never rule, semantic identity, planet or title. A conflict suppresses the surviving occurrence as well. Distinct occurrence IDs remain distinct even when semantic identity is shared. SUPPORT and CHALLENGE route to their respective sections; MIXED, NEUTRAL and unknown directions must not be split or recast as strengths or challenges. Mixed findings remain available in Detailed Analysis. B01 risk is a separate aggregate assessment, not an additional adverse occurrence: do not repeat a linked adverse evidence finding as a second card or add its count to evidence counts. Keep the aggregate risk label distinct and do not derive new risk from filtered findings.


### Career evidence identity-conflict diagnostic contract

`CAREER_EVIDENCE_IDENTITY_CONFLICT` identifies a specific
`ProductEvidence` occurrence.

The diagnostic carries the occurrence reference in the structured
`ProductWarning.evidenceId` field. `ProductWarning.message` is descriptive
copy and must never be parsed as an occurrence identifier. `evidenceId` is
valid only for warning codes whose contract explicitly defines an occurrence
reference (currently `CAREER_EVIDENCE_IDENTITY_CONFLICT`); other codes must
not reuse this field without a defined contract. The reference must match an
occurrence identity exactly: non-string, empty, or whitespace-padded values
are rejected, never normalized.

The mapper may retain the original evidence record for technical inspection
while rejecting a conflicting projected record and its unauthorized period
membership.

The CareerViewModel normalizes mapper-originated and pre-dedup identity
diagnostics into `CareerEvidenceDiagnostic` records.

Career Insights suppresses the exact occurrence identified by the diagnostic.
Suppression is independent of warning severity. Missing or malformed
occurrence identity cannot authorize suppression of another occurrence.

Diagnostic identity is internal technical metadata and must not be rendered
as ordinary-user copy.

## 3. Proposed TypeScript contract

All properties readonly. Source-native types are referenced rather than redefined. Undefined means not supplied, never negative. The four-value assessment is a display availability/completeness summary only; it does not replace a result. Copy keys are resolved by components. Internal source tokens are never rendered directly.

```ts
import type { ProductAnalysis } from '../../product/analysis/productAnalysisTypes';
import type { CareerViewModel } from './careerViewModel';
import type { CareerExperienceNavigationIndicator } from './careerExperienceViewModel';

type VM = CareerViewModel;
type Career = ProductAnalysis['career'];
type Synthesis = NonNullable<Career['synthesis']>;
type Axes = NonNullable<VM['analyticalAxes']>;
type Pathway = NonNullable<VM['pathwayPotential']>;
type Timeline = NonNullable<VM['eventTimeline']>;
type P4 = NonNullable<VM['integratedInterpretation']>;
type Period = VM['dasha']['periods'][number];
type Evidence = VM['evidence'][number];

export type CareerAssessmentStatus =
  | 'ASSESSED' | 'PARTIAL' | 'UNAVAILABLE' | 'NOT_ASSESSED';

type Assessment<T> = Readonly<{
  status: CareerAssessmentStatus;
  source?: T;
  navigationIndicator?: CareerExperienceNavigationIndicator;
  emptyKey?: string;
}>;
type ConditionApplicability =
  | Readonly<{ applicable: false }>
  | Readonly<{ applicable: true; conditionAssessment?: unknown }>;

export type CareerInsightFactor = Readonly<
  Pick<Evidence, 'title' | 'explanation' | 'direction'> & {
    source: Evidence['technical']['source'];
    eligibility: 'DISPLAYABLE' | 'PARTIAL' | 'SUPPRESSED';
  }
>;

type VisibleCareerInsightFactor = CareerInsightFactor &
  Readonly<{ eligibility: 'DISPLAYABLE' | 'PARTIAL' }>;

type SuppressionDiagnostic = Readonly<{
  evidenceId: string;
  reason: 'IDENTITY_CONFLICT' | 'SOURCE_ABSENT' |
    'ASSESSMENT_UNAVAILABLE' | 'ASSESSMENT_MISSING' | 'LINKAGE_UNRESOLVED';
}>;

// ConditionApplicability is an internal selector input, not a canonical DTO.
// Unknown applicability must be suppressed before constructing this input.
// Only recognized source assessments may pass the eligibility predicate.
// Participant naming permission is a separate presentation gate.
type Expression = VM['expression']['candidates'][number];
type Profession = VM['profession']['candidates'][number];
type TimingWindow = NonNullable<Axes['timing']['result']>['candidateWindows'][number];

export interface CareerInsightsViewModel {
  readonly outlook: {
    readonly status: CareerAssessmentStatus;
    readonly finalStatus?: Synthesis['finalStatus'];
    readonly finalDirection?: Synthesis['finalDirection'];
    readonly finalStrength?: Synthesis['finalStrength'];
    readonly headline?: string;
    readonly headlineSource?: VM['conclusion']['headlineSource'];
    readonly confidence?: VM['conclusion']['confidence'];
    readonly confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE' | 'UNAVAILABLE';
    readonly natal: Readonly<Pick<VM['promise'], 'strength' | 'confidence'>> &
      Readonly<{ headline?: string }>;
    readonly interpretationStates: VM['interpretationStates'];
    readonly explanation?: Readonly<Pick<P4, 'availability' | 'summary' | 'overallExplanation' | 'limitations'>>;
  };
  readonly strengths: {
    readonly factors: readonly VisibleCareerInsightFactor[];
    readonly hasSuppressedFactors: boolean;
    readonly manifestations: VM['promise']['manifestations'];
  };
  readonly challenges: {
    readonly factors: readonly VisibleCareerInsightFactor[];
    readonly hasSuppressedFactors: boolean;
    readonly risk: Assessment<Pick<Axes['risk'], 'status' | 'result'>>;
  };
  readonly direction: {
    readonly expression: Assessment<Pick<VM['expression'], 'status' | 'primaryStyle' | 'leadershipPotential' | 'secondaryTraits'>> &
      Readonly<{ candidates: readonly Pick<Expression, 'expressionType' | 'qualificationStatus'>[] }>;
    readonly d10: Assessment<VM['d10']>;
    readonly professions: Assessment<Pick<VM['profession'], 'status' | 'available' | 'd10Status'>> &
      Readonly<{
        rankingStatus: VM['profession']['ranking']['status'];
        rankedCandidates: VM['profession']['ranking']['rankedCandidates'];
        candidates: readonly Pick<Profession, 'candidateId' | 'family' | 'd10Status' | 'd10Qualification'>[];
        stageCounts?: VM['profession']['stageCounts'];
      }>;
    readonly pathways: Assessment<Pick<Pathway, 'status' | 'verdict' | 'statement' | 'limitations'>> &
      Readonly<{
        employmentStatus?: Pathway['employment']['status'];
        independentStatus?: Pathway['independent']['status'];
      }>;
  };
  readonly timing: {
    readonly dasha: Assessment<Pick<VM['dasha'], 'status' | 'currentActivation' | 'currentPressure'>> &
      Readonly<{ periods: readonly Pick<Period, 'level' | 'planet' | 'start' | 'end' | 'direction' | 'effect' | 'conditionAssessment'>[] }>;
    readonly indicative: Assessment<Pick<Axes['timing'], 'status'>> &
      Readonly<{ windows: readonly Pick<TimingWindow, 'level' | 'planet' | 'start' | 'end' | 'dated' | 'effect' | 'direction' | 'strength'>[] }>;
    readonly events: Assessment<Pick<Timeline, 'status'>> &
      Readonly<{ windows: readonly Pick<Timeline['genericWindows'][number], 'genericType' | 'status' | 'timing' | 'limitations'>[] }>;
    readonly transit: Assessment<VM['transit']>;
  };
  /** Internal only; never passed into visible copy. */
  readonly evidenceDiagnostics: VM['evidenceDiagnostics'];
  readonly suppressionDiagnostics: readonly SuppressionDiagnostic[];
}
export declare function selectCareerInsightsViewModel(
  analysis: ProductAnalysis
): CareerInsightsViewModel;
```

Selector uses selectCareerViewModel and existing experience predicates, plus direct read-only DTO fields where the existing VM loses source distinctions (notably finalStatus and raw natal headline). No modifications to either existing selector. Do not pass entire technical records into presentational cards; risk result above is internal and only assessment is visible. Source-native fields are retained for copy selection, not displayed as tokens. Source-specific emptyKey distinguishes absence, executed empty, qualification blocked and insufficient data.

### 3.1 Collection ownership

Only DISPLAYABLE/PARTIAL factors enter strengths.factors or challenges.factors. SUPPRESSED factors never enter visible collections. Retain one internal suppression diagnostic per suppressed input occurrence, with the first winning reason: identity conflict → IDENTITY_CONFLICT; explicit false source → SOURCE_ABSENT; unavailable assessment → ASSESSMENT_UNAVAILABLE; missing/malformed applicable assessment → ASSESSMENT_MISSING; unknown applicability or unresolved required linkage → LINKAGE_UNRESOLVED. No additional dedup pass. Each section's hasSuppressedFactors is true when at least one input occurrence routed by its original SUPPORT/CHALLENGE direction was suppressed. It drives a localized neutral limitation (some findings cannot be displayed because assessment or source linkage is incomplete), not an adverse conclusion. Never render diagnostics, IDs, suppression counts or scores. Mixed/neutral records are not routed to either section.

### 3.2 Direction display decision table

Evaluate dimensions independently in order C8 candidate existence → C8 qualification → B04 ranking eligibility → B04 ranking result → C10/D10 qualification. B05 pathway comparison follows as a separate source. Rows are composable; a later label does not erase an earlier candidate or qualification label.

| Dimension | Source condition | Display label / action |
|---|---|---|
| Existence | C8 or B04 candidate supplied | Candidate, not a recommendation |
| Existence | absent or executed empty | respective source empty state; no candidate label |
| Qualification | C8 QUALIFIED | Qualified expression candidate; still not a recommendation |
| Qualification | CANDIDATE or UNRESOLVED | Qualification not established; retain candidate |
| Qualification | NOT_APPLICABLE | Qualification not applicable; no negative inference |
| Ranking eligibility | explicit source eligibility or source blocking diagnostic | eligible for ranking or ranking qualification not established, respectively |
| Ranking eligibility | only aggregate stageCounts or no candidate-specific eligibility | Ranking eligibility not established for this candidate; never infer from counts or rank absence |
| Ranking result | ranking AVAILABLE/PARTIAL and linked rankedCandidates entry | source rank/result, with partial limitation if applicable; still candidate, not recommendation |
| Ranking result | UNAVAILABLE, missing or no linked result | Ranking not established; preserve candidate and qualification |
| D10 qualification | candidate d10Status/d10Qualification supplied | source-specific qualifier label; independent of rank and C8 qualification |
| D10 qualification | absent/unavailable | D10 qualification unavailable; not adverse |

Use VM.profession.ranking.status and rankedCandidates, matching candidateId or explicit supportingCandidateIds only. Preserve source order and source rank; no sorting by inferred suitability, no computed score. Candidate-level ranking eligibility is not exposed as a universal boolean on the candidate DTO; stageCounts are aggregate only, so do not fabricate eligibility. D10 remains a qualifier, never creates natal promise or a recommendation. Technical ranking payload is internal; visible copy excludes scores, IDs and trace. Existing §5.1 neutral B05 wording remains binding.

B04 eligibility guarantee (verified against `buildCareerProfessionRanking`/`buildCareerProfessionAnalysis`): ranking input is `d10QualifiedCandidates` filtered to `linkageCoverage === 'FULL' && evidenceResolution === 'RESOLVED'`, and every input candidate is partitioned into exactly one `domain::family` group whose ranked entry lists the member candidateIds in `supportingCandidateIds`. Membership of a `profession.candidates[].candidateId` in `rankedCandidates` — directly as `candidateId` or via `supportingCandidateIds` — therefore guarantees the candidate passed the ranking-eligibility gate; non-membership means eligibility is not established (ineligible, removed upstream, or ranking unavailable). When multiple ranked entries reference the same candidate, the earliest entry in `rankedCandidates` order wins — deterministic because the producer emits a total order; this is documented resolution, not silent first-match. `{ rank, partial }` is the deliberate Insights-level projection of a ranked entry; `confidence`, `score`, `scoreContributions` and `evidenceCoverage` remain available in Detailed Analysis and Technical Evidence and are never projected into Insights.

## 4. Assessment mapping

ASSESSED = source result assessed, not positive. PARTIAL = explicitly partial or conditional coverage/qualification. UNAVAILABLE = absent, unavailable, insufficient or unresolved source. NOT_ASSESSED = explicitly not assessed/not applicable. This proposed display enum is not a unified canonical status, consistent with §5. Apply each row independently; no aggregate rollup. Unknown tokens map to UNAVAILABLE with neutral copy.

| Owner / dimension | ASSESSED | PARTIAL | UNAVAILABLE | NOT_ASSESSED | Preserve separately |
|---|---|---|---|---|---|
| C11 verdict | SUPPORTED, CONDITIONALLY_SUPPORTED, MIXED, CHALLENGED | — | INSUFFICIENT_DATA or missing (distinct copy) | — | All five native verdicts; missing sixth display state; direction, strength, confidence, coverage |
| C8 execution/qualification | executed with qualified candidates only | mixed qualified and other candidates | absent; executed empty; candidates with no qualified (distinct keys) | all candidates NOT_APPLICABLE | EXECUTED/ABSENT, COMPLETE/PARTIAL/INSUFFICIENT_DATA coverage, network result, individual QUALIFIED/CANDIDATE/UNRESOLVED/NOT_APPLICABLE |
| C9 availability | AVAILABLE | PARTIAL, CONDITIONAL | UNAVAILABLE or absent | — | semantic SUPPORTIVE/CHALLENGING/NEUTRAL/MIXED/PARTIAL/UNAVAILABLE/INSUFFICIENT, effect ACTIVATES/PARTIALLY_ACTIVATES/CHALLENGES/DOES_NOT_ACTIVATE/UNKNOWN/INSUFFICIENT_DATA, hierarchy and FULL/PARTIAL/UNAVAILABLE condition |
| C10 relationship | CONFIRMS, PARTIALLY_CONFIRMS, MODIFIES, CONFLICTS | — | UNAVAILABLE or absent | — | canonical REINFORCES/QUALIFIES/MODIFIES/CONFLICTS/PRESERVES/UNAVAILABLE are not a scale; product relationship retained |
| B01 each axis | AVAILABLE | PARTIAL | UNAVAILABLE, INSUFFICIENT, BLOCKED (distinct copy) | NOT_APPLICABLE; sustainability NOT_ASSESSED | axis result, coverage COMPLETE/PARTIAL/INSUFFICIENT, confidence NOT_ASSESSED |
| B04 analysis/ranking | COMPLETE + AVAILABLE ranking | PARTIAL analysis or ranking | absent, executed empty, D1 blocked, INSUFFICIENT_DATA, UNAVAILABLE ranking (distinct keys; use §4.2 precedence) | — | candidate list, analysis status, ranking status, D10 qualification |
| B05 comparison | AVAILABLE | PARTIAL, UNRESOLVED (per §4.2 navigation) | UNAVAILABLE, INSUFFICIENT_DATA or absent | practical assessments NOT_ASSESSED | all seven verdicts, mode SUPPORTED_CANDIDATE/CONDITIONAL_CANDIDATE/NOT_IDENTIFIED; NO_MODE_CANDIDATE neutral |
| B06 timeline | GENERIC_WINDOWS_ONLY with windows | PARTIAL | absent, no source windows, suppressed windows, UNAVAILABLE (distinct keys; §4.2 precedence) | specific taxonomy UNVALIDATED/release disabled, not an assessment | native status, GENERIC_CANDIDATE_WINDOW, timing type |
| P4 explanation | AVAILABLE | PARTIAL | UNAVAILABLE, INSUFFICIENT or absent | — | source presence, coverage, claim status; no verdict |
| Transit availability | AVAILABLE | PARTIAL, CONDITIONAL | UNAVAILABLE or absent | — | effect independent |

C8 executed-empty is an executed source, not absent; the summary UNAVAILABLE means no displayable qualified result, not failure to execute. B04 candidates remain visible even when ranking unavailable. B05 NO_MODE_CANDIDATE is inconclusive, never unsuitable. B06 no windows is not no career activity. The selector derives B06 eventTimelineState by first-match precedence: ABSENT (no source), UNAVAILABLE (source status), SUPPRESSED (recognized suppression diagnostic), EXECUTED_EMPTY (no windows), WINDOWS_AVAILABLE (remaining supplied windows). Only the final state exposes narrowed candidate windows; native status remains separately preserved, and diagnostic codes do not enter presentation. C9 per-period semantics do not resolve aggregate hierarchy. B01 timing is not B06 event qualification.

## 5. Input-condition inventory

Paths relative to career unless specified; VM refers to CareerViewModel. Each row defines the only authorized display behavior. Empty text uses localized keys, not raw source fallback.

| Display field | Source | Owner | Render condition | Empty behavior |
|---|---|---|---|---|
| Outlook headline | synthesis.finalStatus; VM.conclusion.headlineSource/headline | C11 | finalStatus present; source headline only if C11 provenance and localized/safe | §5.2 missing conclusion label; never natal fallback |
| Final direction/strength | synthesis.finalDirection/finalStrength | C11 | present with verdict | omit or not assessed |
| Outlook confidence | synthesis.confidence; VM.conclusion.confidenceSource | C11 | C11 confidence present | confidence unavailable; natal confidence separately labelled |
| Natal headline | promise.headline (raw DTO, not VM.promise.headline which can contain C11 copy) | C4–C8 | present and safely localized | omit |
| Natal strength/confidence | VM.promise.strength/confidence | C4–C8 | independently present | not assessed |
| Coverage note | VM.interpretationStates.coverageComplete; confidenceCompleteness | C11/D01 | known coverage; false alone does not distinguish absent/partial | coverage not established |
| P4 explanation | VM.integratedInterpretation.summary/overallExplanation/availability | P4 | AVAILABLE or PARTIAL and safe validated text | explanation unavailable |
| P4 limitations | integratedInterpretation.limitations | P4 | recognized localized limitation | generic limitation or omit unsafe text |
| Strength titles/explanations | VM.evidence direction SUPPORT, title/explanation | evidence owners C4–C11 | §2.1 eligibility; DISPLAYABLE or PARTIAL; safe localized text | no supporting findings available, not weak |
| Natal manifestations | VM.promise.manifestations | C4–C8 | recognized nonempty values | omit |
| Challenge titles/explanations | VM.evidence direction CHALLENGE, title/explanation | evidence owners C4–C11 | §2.1 eligibility and separate adverse naming gate; no role-based inference | no challenging findings available, not risk-free |
| Risk assessment | VM.analyticalAxes.risk.result.assessment/status | B01 | explicit assessed result | risk not established; no adverse claim |
| C8 style/leadership/traits | VM.expression.primaryStyle/leadershipPotential/secondaryTraits | C8 | recognized values present | omit individual missing fields |
| C8 candidate type/qualification | VM.expression.candidates | C8 | each supplied candidate, preserve qualification | absent vs executed-empty copy per §5.1 |
| C8 assessment label | VM.expression.status/candidates and §4.2 | C8 | always | source unavailable, empty, or unqualified distinct |
| D10 relationship/statement | VM.d10.relationship/statement | C10 | relationship available; statement safe | §5.1 D10 unavailable |
| Profession family/D10 status | VM.profession.candidates | B04/C10 | each candidate, not ranked recommendation | absent vs no candidates vs blocked |
| Profession assessment/ranking | VM.profession.status/available/ranking.status/diagnostics | B04 | always; §4.2 precedence | ranking not established; keep candidates |
| Pathway verdict/status | VM.pathwayPotential.verdict/status | B05 | source present | comparison unavailable |
| Employment/independent status | VM.pathwayPotential.employment.status/independent.status | B05 | source present | mode not assessed; NOT_IDENTIFIED is not unsuitable |
| Pathway statement/limitations | VM.pathwayPotential.statement/limitations | B05 | recognized localized text; NO_MODE_CANDIDATE §5.1 | neutral comparison limitation |
| Aggregate activation/pressure | VM.dasha.currentActivation/currentPressure/status | C9 | supplied recognized values | aggregate not established; do not derive from MD |
| Period level/planet | VM.dasha.periods[].level/planet | C9 | supplied MD/AD/PD rows | period unavailable; no fabricated planet |
| Period dates | VM.dasha.periods[].start/end | C9 | valid supplied ISO values; format only | date unavailable, never estimate |
| Period direction/effect/condition | VM.dasha.periods[].direction/effect/conditionAssessment | C9 | independent supplied values | not assessed; missing evidence not nonactivation |
| Indicative window level/planet/dates | VM.analyticalAxes.timing.result.candidateWindows | B01 | supplied window; dates only when dated and valid | no indicative window or undated |
| Indicative effect/direction/strength | same window fields | B01 | supplied recognized values | not assessed |
| B01 timing status | VM.analyticalAxes.timing.status | B01 | always | timing unavailable |
| Generic window type/status/dates/limitations | VM.eventTimeline.genericWindows | B06 | supplied candidate; dates only DASHA_PERIOD_WINDOW | no generic windows vs suppressed vs unavailable |
| B06 assessment | VM.eventTimeline.status/eventTimelineDiagnostics | B06 | always | distinct empty keys per §4.2 |
| Transit effect/statement/status | VM.transit | transit | available or partial, safe copy | transit unavailable |
| Section headings, assessment labels, navigation, accessibility, no-guarantee note | resource keys | i18n | always as applicable | localized generic fallback |

No technical identifiers, counts of evidence as scores, rule diagnostics, taxonomy rows, or P4 headline are visible. Evidence diagnostics are retained unchanged internally. No standalone C5–C7 status, career suitability, numeric probability, guaranteed event, or sustainability assessment exists for these fields. No new source data is authorized. If safe bilingual source narrative is absent, use a localized structured label or omit narrative; do not fabricate a translation or claim. C9 canonical hierarchy status is not guaranteed on the legacy aggregate VM; use B01 activation resolutionStatus or P4 sourceStatus.c9 only when explicitly labelled as that source, otherwise omit hierarchy. Dasha date integrity remains a separate audit concern; this selector does not repair dates. `isB06SuppressedWindows` depends on the producer diagnostic literals `UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED` and `NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE`; new suppression codes must be added deliberately after producer verification.

## 6. Provenance

Gate source headline on headlineSource === 'C11_SYNTHESIS' AND finalStatus present. When a canonical finalStatus exists without a source headline, use the existing §5.2 localized status headline. Never use VM.conclusion.statement as a C11-only explanation because it combines dimensions. integratedSynthesisAvailable alone is insufficient. confidenceSource is C11_SYNTHESIS only for supplied C11 confidence; otherwise UNAVAILABLE for the outlook. NATAL_PROMISE is permitted by the contract for explicitly labelled secondary context only, never an outlook confidence fallback. Existing VM currently exposes only C11_SYNTHESIS/NATAL_PROMISE; UNAVAILABLE is an Insights presentation extension, not a domain enum. Raw natal headline must be secondary and pass localization safety. P4 availability and source sufficiency do not determine C11 verdict or confidence. Consume VM.evidence and VM.evidenceDiagnostics without any deduplication in the Insights selector; match diagnostics by evidenceId only. CareerViewModel alone owns first-wins occurrence deduplication.

## 7. Localization

Narrative locale policy: en and hi are explicitly registered (including their region-tagged variants). English accepts presentation-safe producer prose; Hindi requires Devanagari script presence and permits mixed-script Hindi. This is only a script heuristic, not language detection or translation validation; English-only text is unavailable in Hindi. Unsupported locales fail closed to localized fallback, and adding a UI locale requires explicitly registering a narrative-support policy. Neutral qualified-finding and P4 source-coverage copy must be bilingual.

Use career.ui.insights namespace in resources.ts, EN and HI parity. Proposed base copy (review wording before implementation):

| Key suffix | EN | HI |
|---|---|---|
| outlook.title | Overall Outlook | समग्र करियर दृष्टिकोण |
| strengths.title | Strengths | मजबूत पक्ष |
| challenges.title | Challenges | चुनौतियाँ |
| direction.title | Career Direction | करियर की दिशा |
| timing.title | Timing | समय के संकेत |
| status.assessed | Assessed | आकलित |
| status.partial | Partially assessed | आंशिक आकलन |
| status.unavailable | Unavailable | उपलब्ध नहीं |
| status.notAssessed | Not assessed | आकलन नहीं किया गया |
| empty.absent | Analysis unavailable | विश्लेषण उपलब्ध नहीं |
| empty.executedNoCandidates | No candidates identified in this analysis | इस विश्लेषण में कोई उम्मीदवार नहीं मिला |
| empty.qualificationBlocked | Candidates identified; qualification not established | उम्मीदवार मिले; योग्यता स्थापित नहीं हुई |
| empty.insufficient | Insufficient evidence | अपर्याप्त साक्ष्य |
| empty.support | No supporting findings available | सहायक निष्कर्ष उपलब्ध नहीं |
| empty.challenge | No challenging findings available | चुनौती संबंधी निष्कर्ष उपलब्ध नहीं |
| confidence.unavailable | Outlook confidence unavailable | दृष्टिकोण का विश्वास स्तर उपलब्ध नहीं |
| confidence.high | High evidence confidence | साक्ष्य पर उच्च विश्वास |
| confidence.medium | Medium evidence confidence | साक्ष्य पर मध्यम विश्वास |
| confidence.low | Low evidence confidence | साक्ष्य पर कम विश्वास |
| natal.label | Natal indications (not overall verdict) | जन्म कुंडली के संकेत (समग्र निष्कर्ष नहीं) |
| candidate.label | Candidate, not a recommendation | उम्मीदवार, अनुशंसा नहीं |
| candidate.unqualified | Qualification not established | योग्यता स्थापित नहीं |
| limitation.noGuarantee | These are indications, not guaranteed events. | ये संकेत हैं, निश्चित घटनाएँ नहीं। |
| limitation.explanationUnavailable | Explanation unavailable | व्याख्या उपलब्ध नहीं |
| limitation.coverage | Evidence coverage not established | साक्ष्य की पूर्णता स्थापित नहीं |
| timing.md | Mahadasha | महादशा |
| timing.ad | Antardasha | अंतर्दशा |
| timing.pd | Pratyantardasha | प्रत्यंतरदशा |
| timing.undated | Dates unavailable | तिथियाँ उपलब्ध नहीं |
| timing.indicative | Indicative timing | संभावित समय संकेत |
| timing.generic | Generic candidate window | सामान्य संभावित समय अवधि |
| navigation.details | Detailed Analysis | विस्तृत विश्लेषण |
| navigation.technical | Technical Evidence | तकनीकी साक्ष्य |
| navigation.aria | Career analysis layers | करियर विश्लेषण के स्तर |

Reuse §5.1/§5.2 existing bilingual keys for source-specific empty and verdict copy. Every displayed native token (directions, strengths, qualification, planet, family, pathway verdict, effects, condition, window type, transit) must have an existing verified bilingual lookup or new bilingual key in PR-133; unknown values use neutral localized unavailable copy. Dynamic narrative without bilingual support is a gap, not permission to render English in Hindi. Dates use locale-aware formatting with unchanged instants. No hard-coded English in JSX, including aria-label, empty messages and navigation announcements.

Punctuation decision (follow-up): producer narrative is preserved verbatim. `buildUserFacingEvidence.cleanStatement` removes trailing `Label: UPPERCASE_ENUM` provenance clauses and normalizes whitespace, but does not strip terminal punctuation; this spec documents no punctuation normalization, so `narrativeText` in `careerInsightsViewModel` and the evidence projection both pass producer text through unchanged. Tests asserting verbatim producer sentences (including their terminal period) are the contract.

## 7.1 Copy-safety audit (implemented boundary)

Every string rendered by `CareerInsights` was audited. Resolution paths:

| Rendered source | Resolution |
|---|---|
| Verdict, assessment labels, section headings, empty/limitation/navigation copy | Verified bilingual `career.insights.*` / `career.ui.*` keys (EN+HI parity) |
| Enum-valued fields (finalStatus, finalDirection, finalStrength, confidence, promiseStrength, d10 relationship, expression qualification, profession family/status/d10Status, pathway verdict/status/mode status, productAvailability, productDirection, activationEffect, transitEffect, careerActivationState, careerConditionAssessment, dasha level, generic window type, window timing type, risk assessment, P4 limitation codes) | `enumLabel()` allowlist families; unrecognized or missing values render neutral `insights.valueUnavailable`, never the raw token |
| `candidateId`, `expressionId`, `ruleId`, evidence occurrence IDs, ranking scores, diagnostics, `technical.*` | Never rendered; `candidateId`/`expressionId` are React keys and ranking-match identity only |
| `natalHeadline`, `p4Summary`, `p4Explanation`, `d10.statement`, `pathways.statement`, `expression.primaryStyle`/`leadershipPotential`/`secondaryTraits`, `manifestations`, period `statement`, transit `statement` | Producer narrative rendered only under the target contract below: (a) the producer marks the field presentation-safe — a structured field or a documented contract such as `buildUserFacingEvidence` — and (b) a locale-available copy exists. `isPresentationSafeText` (rejects UPPER_SNAKE enum tokens) is retained as an additional defensive filter, not a safety proof; unsafe text is dropped, not translated. Fields carry a `localeAvailable` flag and the component renders the localized unavailable fallback when it is false — in Hindi mode, English-only dynamic narrative never renders as English text |
| `evidence.title` / `evidence.explanation` | Approved user-facing prose: produced by `buildUserFacingEvidence` under the resolved bilingual `UserFacingCopyProvider` (titles are derived from structured fields, never raw `ProductEvidence.title`) |
| `expression.primaryStyle`/`leadershipPotential`/`secondaryTraits` residual prose | Approved user-facing prose (C8 capacity level + actionable takeaways); bilingual narrative remains a documented gap per §7 — structured labels are used wherever an enum exists |
| ISO period/window dates | Formatted as supplied instants; not copy |

## 8. PR-133 acceptance

PR-139 follow-up regression coverage: test the adverse-naming predicate independently of factor eligibility and confirm unrelated diagnostic codes cannot suppress an otherwise eligible occurrence. Exercise B06 source status × suppression diagnostics × window presence, including UNAVAILABLE precedence. Exercise P4 availability × explainability × source sufficiency × C11 verdict presence at the selector and rendered outlook boundary; P4 flags qualify only the subordinate explanation, never the C11 headline or confidence. Verify English-only Hindi rejection, mixed-script Hindi acceptance and unsupported-locale fallback.

- Review and approve this proposed contract and four display literals before coding. Implement pure selector and five-section skeleton with shared card/status/empty/limitation components. No changes to domain, existing selectors, or canonical DTOs.
- Unit-test every row of §§4–5 including all six C11 display states, missing C11 with natal fallback, missing/partial P4, all confidence provenance, C8 absent/empty/unqualified/mixed, C10 unavailable vs conflicts, B04 absent/blocked/empty/unranked/partial/ranked, B05 no mode vs unresolved vs dual, C9 aggregate unknown with supportive MD, B01 timing with zero B06 windows, B06 suppressed vs absent, occurrence duplicate vs semantic identity, missing dates, unknown tokens.
- Unit-test all seven §2.1 precedence rows individually, including FULL, UNAVAILABLE, PARTIAL, explicitly not applicable, applicable missing and malformed, explicit source false, and identity conflict. Assert conflict + PARTIAL is SUPPRESSED; source false + FULL is SUPPRESSED; absent source flag is not false. Distinguish not applicable from applicable missing and unknown applicability; verify unresolved condition-dependent linkage fails closed. Test duplicate occurrence conflict suppression, distinct semantic-identity occurrences, mixed-direction handling and B01 risk dedup.
- Component-test the separate adverse naming gate: FULL + WEAK and FULL + AFFLICTED may name a participant only on an eligible record; PARTIAL + WEAK shows a neutral finding without naming the adverse participant; PARTIAL + AFFLICTED, unavailable/missing/malformed assessments and FULL + non-adverse condition cannot name a participant as adverse. SUPPRESSED records render nothing, regardless of condition. Assert no unsafe title/explanation bypasses the gate.
- Independent unit suites for classifyEvidenceApplicability, evaluateEvidenceEligibility and evaluateParticipantAdverseNaming: exercise every verified literal family, unknown/unverified strings, C4 ordinary missing assessment vs B04 participant missing assessment, no null-based applicability, first-match suppression reasons, per-section suppression flags and visible collection exclusion. Test exact evidenceId matching and no selector deduplication. Test every §3.2 decision row and combinations (candidate + unqualified + unranked, qualified + ranking unavailable, ranked + partial D10).
- Canonical end-to-end test: use createGoldenAcceptanceProductionPipeline('CAREER').run() from src/acceptance/goldenAcceptanceProductionHarness.ts, with its real productAnalysis; run selectCareerViewModel and selectCareerInsightsViewModel over the same input. Assert identical canonical C11 conclusion/status and C11 confidence provenance (not raw natal fallback prose), no invented factors, no suppressed legitimate ordinary SUPPORT/CHALLENGE findings without an earlier suppression condition. Compare occurrence-level expected membership from the VM and source applicability, not just counts; ensure fixture actually exercises ordinary findings and assert suppression diagnostics only for documented reasons. Verify source literals emitted by the fixture against producer mappings; an unexpected ordinary literal is a mapping gap to resolve before acceptance, not a reason to weaken the test. No synthetic replacement of the canonical fixture.
- Test section order, one verdict headline, P4 subordinate explanation, neutral empty states, EN/HI parity and rendering, no technical IDs or raw enum tokens, accessible layer links and focus. Preserve existing Detailed Analysis and Technical Evidence components and actions; update only Insights-specific regression expectations.
- Use existing canonical production/golden fixtures and testHelpers; synthetic variants must be labelled as projection-only. No mutation, recomputation or new domain reasoning.
- Run npx vitest run src/product src/components/career src/pages, npx tsc --noEmit, npm run lint; report actual counts, failures and CI status. Documentation commit itself requests tsc/lint; do not claim success without execution.
- Unresolved review gaps: original review-thread interface and exact enum literals unavailable; this proposal is source-derived. Bilingual narrative availability must be verified in implementation. Canonical date integrity is not resolved by this spec.
