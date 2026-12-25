import type { ProductAnalysis } from './productAnalysisTypes';
import type { CareerViewModel, CareerEvidenceViewModel } from './careerViewModel';
import type {
  CareerFinalDirection,
  CareerFinalStatus,
  CareerFinalStrength
} from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';

export type CareerInsightEligibility = 'DISPLAYABLE' | 'PARTIAL' | 'SUPPRESSED';
export interface CareerInsightFactor {
  readonly evidence: Pick<CareerEvidenceViewModel, 'id' | 'direction'> & { readonly title: CareerInsightNarrative; readonly explanation: CareerInsightNarrative };
  readonly eligibility: Exclude<CareerInsightEligibility, 'SUPPRESSED'>;
}

/**
 * First-match suppression reasons (CAREER-INSIGHTS-REDESIGN.md §3.1).
 * Internal only — never rendered. `SOURCE_ABSENT` is reserved for an
 * explicit verified `sourcePresent === false` owner flag; the current
 * `CareerEvidenceViewModel` DTO exposes no such verified mapping, so the
 * selector never emits it (an absent flag is not an explicit false).
 */
export type CareerInsightSuppressionReason =
  | 'IDENTITY_CONFLICT'
  | 'SOURCE_ABSENT'
  | 'ASSESSMENT_UNAVAILABLE'
  | 'ASSESSMENT_MISSING'
  | 'LINKAGE_UNRESOLVED';

export interface CareerInsightSuppressionDiagnostic {
  readonly evidenceId: string;
  readonly reason: CareerInsightSuppressionReason;
}

type CareerPathwayPotential = NonNullable<CareerViewModel['pathwayPotential']>;
/**
 * Producer narrative gated for presentation. `text` is the defensive-filtered
 * producer string; `localeAvailable` records whether a locale-available copy
 * exists for the resolved UI language. Components render localized fallback
 * copy when `localeAvailable` is false — never the raw text.
 */
export interface CareerInsightNarrative {
  readonly text: string;
  readonly localeAvailable: boolean;
}
/** Pathway comparison narrowed to the fields Insights renders; `statement` is narrative-gated. */
export type CareerInsightPathways = Readonly<{
  readonly verdict: CareerPathwayPotential['verdict'];
  readonly status: CareerPathwayPotential['status'];
  readonly statement?: CareerInsightNarrative;
  readonly employment: Readonly<{ readonly status: CareerPathwayPotential['employment']['status'] }>;
  readonly independent: Readonly<{ readonly status: CareerPathwayPotential['independent']['status'] }>;
}>;

/**
 * §3.2 per-candidate direction row. `candidateId` is an internal React key
 * and ranking-match identity only — it must never reach the DOM.
 * Eligibility and result are independent labels: a candidate can be
 * preserved with eligibility NOT_ESTABLISHED and no ranking result.
 */
export interface CareerInsightDirectionCandidate {
  readonly candidateId: string;
  readonly family: string;
  readonly d10Status?: string;
  readonly d10QualificationStatus?: string;
  readonly rankingEligibility: 'ELIGIBLE' | 'NOT_ESTABLISHED';
  readonly rankingResult?: Readonly<{ rank: number; partial: boolean }>;
}

/**
 * Transit presentation projection. `present` distinguishes a supplied
 * transit assessment from an absent one; `status` carries the source
 * availability token for the component to map to neutral copy.
 */
export interface CareerInsightTransit {
  readonly present: boolean;
  readonly status?: string;
  readonly effect?: string;
  readonly statement?: CareerInsightNarrative;
}

/**
 * Expression projection narrowed to the fields Insights renders. Narrative
 * fields are `CareerInsightNarrative`; candidate rows keep only identity,
 * type and qualification — no technical payload.
 */
export interface CareerInsightExpression {
  readonly status: CareerViewModel['expression']['status'];
  readonly primaryStyle?: CareerInsightNarrative;
  readonly leadershipPotential?: CareerInsightNarrative;
  readonly secondaryTraits: readonly CareerInsightNarrative[];
  readonly candidates: readonly {
    readonly expressionId: string;
    readonly expressionType: string;
    readonly qualificationStatus: 'QUALIFIED' | 'CANDIDATE' | 'UNRESOLVED' | 'NOT_APPLICABLE';
  }[];
}

/** D10 projection narrowed to relationship plus narrative-gated statement. */
export interface CareerInsightD10 {
  readonly relationship: CareerViewModel['d10']['relationship'];
  readonly statement?: CareerInsightNarrative;
}

/** Period row narrowed to the fields the Insights timing panel renders. */
export interface CareerInsightDashaPeriod {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly planet?: string;
  readonly direction: CareerViewModel['dasha']['periods'][number]['direction'];
  readonly effect: CareerViewModel['dasha']['periods'][number]['effect'];
  readonly start?: string;
  readonly end?: string;
  readonly statement?: CareerInsightNarrative;
  readonly conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE';
}

/** Dasha projection narrowed to aggregate state plus picked period fields. */
export interface CareerInsightDasha {
  readonly status: CareerViewModel['dasha']['status'];
  readonly currentActivation?: string;
  readonly currentPressure?: string;
  readonly periods: readonly CareerInsightDashaPeriod[];
}

/**
 * Verified producer families for `CareerEvidenceViewModel.technical.source`.
 * Mirrors the literal-allowlist approach of `deriveEvidenceStage`: the
 * normalized source literal must match a verified producer literal exactly —
 * a stage token appearing inside an arbitrary string is not proof of family.
 *
 * - `ORDINARY`: canonical evidence whose contract carries no applicable
 *   condition assessment. Eligible under the ordinary contract regardless of
 *   any period linkage.
 * - `C9_PERIOD_CONDITION`: period-condition findings. Eligibility requires
 *   exact `evidenceIds` linkage to Dasha periods and their
 *   `conditionAssessment`; never planet-name matching.
 * - `B04_PARTICIPANT`: pattern-participant condition findings. The
 *   `CareerEvidenceViewModel` DTO does not carry verified participant
 *   linkage, so these fail closed (see CAREER-INSIGHTS-REDESIGN.md).
 * - `UNKNOWN`: unverified or missing literals fail closed.
 */
export type CareerEvidenceFamily =
  | 'ORDINARY'
  | 'C9_PERIOD_CONDITION'
  | 'B04_PARTICIPANT'
  | 'UNKNOWN';

const C9_PERIOD_CONDITION_SOURCES: ReadonlySet<string> = new Set([
  'C9_DASHA',
  'CAREER_C9_DASHA_RESULT'
]);

const B04_PARTICIPANT_SOURCES: ReadonlySet<string> = new Set([
  'B04',
  'B04-PROFESSION-RANKING-V1'
]);

const ORDINARY_SOURCES: ReadonlySet<string> = new Set([
  'C4',
  'C4_STRUCTURAL_REASONING',
  'C5',
  'C6',
  'C7',
  'C8',
  'C10_D10',
  'C10_D10_NATAL_PROMISE_CHECK',
  'C11',
  'B01-AXIS-PROJECTION-V1',
  'B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION',
  'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
  'B02-OUTCOME-QUALIFICATION-01',
  'B05-DUAL-POTENTIAL-V1',
  'B06',
  'B06-EVENT-SPECIFIC-TIMELINE-V1'
]);

/**
 * Classifies a `technical.source` literal into a verified evidence family.
 * Case-insensitive like `deriveEvidenceStage`; unknown or empty sources are
 * UNKNOWN and must fail closed.
 */
export function classifyEvidenceFamily(source: string | undefined): CareerEvidenceFamily {
  if (!source) return 'UNKNOWN';
  const literal = source.trim().toUpperCase();
  if (!literal) return 'UNKNOWN';
  if (C9_PERIOD_CONDITION_SOURCES.has(literal)) return 'C9_PERIOD_CONDITION';
  if (B04_PARTICIPANT_SOURCES.has(literal)) return 'B04_PARTICIPANT';
  if (ORDINARY_SOURCES.has(literal)) return 'ORDINARY';
  return 'UNKNOWN';
}

/**
 * Defensive copy filter, NOT a safety proof: producer narrative is only
 * passed through when it cannot carry a raw enum token. UPPER_SNAKE tokens
 * (e.g. `CAREER_ENGINE`, `B04_PROFESSION`) are the signature of technical
 * identifiers; ordinary prose, planet names and localized strings never
 * contain them. Presentation safety is established by the producer contract
 * (structured field or documented builder such as `buildUserFacingEvidence`)
 * plus the `localeAvailable` gate; this regex is an additional guard.
 */
const ENUM_TOKEN_PATTERN = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/;

export function isPresentationSafeText(text: string | null | undefined): text is string {
  return typeof text === 'string' && text.trim().length > 0 && !ENUM_TOKEN_PATTERN.test(text);
}

/** True when the text contains at least one Devanagari code point (U+0900–U+097F). */
function containsDevanagari(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x0900 && code <= 0x097f) return true;
  }
  return false;
}

/**
 * Locales with an explicit narrative-availability policy. `en` accepts any
 * presentation-safe producer narrative (English is the producer narrative
 * language); `hi` additionally requires Devanagari script content. Any other
 * locale is unsupported and takes the documented English-safe fallback —
 * adding a locale is a deliberate policy change here, never an accident of a
 * fallthrough branch.
 */
const SUPPORTED_NARRATIVE_LOCALES: ReadonlySet<string> = new Set(['en', 'hi']);

/**
 * Locale-availability gate for producer narrative. `hi` requires Devanagari
 * content so English-only producer prose cannot leak into the Hindi UI; the
 * Devanagari check is a script heuristic, not a language detector — it
 * verifies script presence, not Hindi fluency. `en` accepts any
 * presentation-safe text. Unsupported locales fall back to the same
 * English-safe path as `en` (producer narrative is English), which is a
 * documented fallback rather than an implicit else.
 */
function isLocaleAvailableNarrative(text: string, language: string): boolean {
  const base = language.trim().toLowerCase().split(/[-_]/, 1)[0];
  if (base === 'hi') return containsDevanagari(text) && !/[A-Za-z]/.test(text);
  if (SUPPORTED_NARRATIVE_LOCALES.has(base)) return true;
  // Unsupported locale: fall back to the English-safe path. The resolved UI
  // language has no verified narrative locale, so availability is decided by
  // the same rule as 'en'. Components must not treat this as proof of
  // localization — `localeAvailable` only means "safe to render the producer
  // narrative", which is English regardless of the UI locale.
  return false;
}

export interface CareerInsightsViewModel {
  readonly outlook: {
    readonly verdictExists: boolean;
    readonly finalStatus?: CareerFinalStatus;
    readonly finalDirection?: CareerFinalDirection;
    readonly finalStrength?: CareerFinalStrength;
    readonly confidence?: string;
    /**
     * Presentation-level provenance for `confidence`. 'C11_SYNTHESIS' only
     * when a C11 synthesis confidence was supplied; otherwise 'UNAVAILABLE'.
     * Natal confidence is never an outlook-confidence fallback — it lives in
     * the explicitly labelled natal context fields below.
     */
    readonly confidenceSource: 'C11_SYNTHESIS' | 'UNAVAILABLE';
    readonly natalStrength: string;
    readonly natalConfidence: string;
    readonly natalHeadline?: CareerInsightNarrative;
    readonly p4Available: boolean;
    readonly p4Summary?: CareerInsightNarrative;
    readonly p4Explanation?: CareerInsightNarrative;
    readonly p4Limitations: readonly NonNullable<CareerViewModel['integratedInterpretation']>['limitations'][number]['code'][];
    readonly coverageComplete: boolean;
    readonly p4Explainable: boolean;
    readonly p4SourcesSufficient: boolean;
  };
  readonly strengths: {
    readonly factors: readonly CareerInsightFactor[];
    readonly hasSuppressedFactors: boolean;
  };
  readonly challenges: {
    readonly factors: readonly CareerInsightFactor[];
    readonly hasSuppressedFactors: boolean;
  };
  readonly manifestations: readonly CareerInsightNarrative[];
  readonly riskAssessment?: string;
  readonly expression: CareerInsightExpression;
  readonly d10: CareerInsightD10;
  readonly profession: {
    readonly status: CareerViewModel['profession']['status'];
    readonly d10Status: string;
    readonly rankingStatus: CareerViewModel['profession']['ranking']['status'];
    readonly candidates: readonly CareerInsightDirectionCandidate[];
  };
  readonly pathways?: CareerInsightPathways;
  readonly dasha: CareerInsightDasha;
  readonly transit: CareerInsightTransit;
  readonly axes?: Readonly<{
    timing: Readonly<{
      status: NonNullable<CareerViewModel['analyticalAxes']>['timing']['status'];
      result?: Readonly<{ candidateWindows: readonly Pick<
        NonNullable<NonNullable<CareerViewModel['analyticalAxes']>['timing']['result']>['candidateWindows'][number],
        'level' | 'planet' | 'dated' | 'start' | 'end' | 'direction' | 'effect'
      >[] }>;
    }>;
  }>;
  readonly eventTimeline?: Readonly<{
    status: NonNullable<CareerViewModel['eventTimeline']>['status'];
    genericWindows: readonly Pick<NonNullable<CareerViewModel['eventTimeline']>['genericWindows'][number], 'genericType' | 'timing'>[];
  }>;
  readonly eventsSuppressed: boolean;
  /** Internal only; never rendered, counted or otherwise surfaced. */
  readonly suppressionDiagnostics: readonly CareerInsightSuppressionDiagnostic[];
}

/**
 * B06 diagnostics that mean candidate windows existed upstream but were
 * suppressed before display (blocked), as opposed to an executed analysis
 * that simply produced no windows.
 */
const B06_SUPPRESSED_WINDOW_DIAGNOSTICS: ReadonlySet<string> = new Set([
  'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED',
  'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE'
]);

export function isB06SuppressedWindows(diagnostics: readonly string[]): boolean {
  return diagnostics.some(diagnostic => B06_SUPPRESSED_WINDOW_DIAGNOSTICS.has(diagnostic));
}

export interface CareerInsightsSelectorOptions {
  /**
   * Resolved UI language (e.g. `i18n.language`). Used only for the narrative
   * locale-availability gate; defaults to 'en'.
   */
  readonly language?: string;
}

/**
 * Presentation-only Insights projection. It never recalculates domain results.
 * Occurrence identity remains the first-wins identity established by CareerViewModel.
 */
export function selectCareerInsightsViewModel(
  analysis: ProductAnalysis,
  source: CareerViewModel,
  options?: CareerInsightsSelectorOptions
): CareerInsightsViewModel {
  const language = options?.language ?? 'en';
  const career = analysis.career;
  const narrativeText = (value: string | null | undefined): CareerInsightNarrative | undefined =>
    isPresentationSafeText(value)
      ? { text: value, localeAvailable: isLocaleAvailableNarrative(value, language) }
      : undefined;
  const conflicted = new Set(source.evidenceDiagnostics.filter(item => item.code === 'CAREER_EVIDENCE_IDENTITY_CONFLICT').map(item => item.evidenceId));
  const periodsByEvidence = new Map<string, CareerViewModel['dasha']['periods'][number][]>();
  for (const period of source.dasha.periods) {
    for (const id of period.evidenceIds) {
      const linked = periodsByEvidence.get(id) ?? [];
      linked.push(period);
      periodsByEvidence.set(id, linked);
    }
  }

  const classify = (evidence: CareerEvidenceViewModel): {
    eligibility: CareerInsightEligibility;
    reason?: CareerInsightSuppressionReason;
  } => {
    if (conflicted.has(evidence.id)) return { eligibility: 'SUPPRESSED', reason: 'IDENTITY_CONFLICT' };
    const family = classifyEvidenceFamily(evidence.technical.source);
    // Unknown families and B04 participant factors fail closed: the DTO does
    // not carry verified participant linkage, so no condition assessment can
    // be resolved for them.
    if (family === 'UNKNOWN' || family === 'B04_PARTICIPANT') {
      return { eligibility: 'SUPPRESSED', reason: 'LINKAGE_UNRESOLVED' };
    }
    if (family === 'ORDINARY') return { eligibility: 'DISPLAYABLE' };
    // C9 period-condition findings require verified linkage to every exact
    // linked period assessment; the most restrictive result wins.
    const linkedPeriods = periodsByEvidence.get(evidence.id) ?? [];
    if (linkedPeriods.length === 0) return { eligibility: 'SUPPRESSED', reason: 'LINKAGE_UNRESOLVED' };
    const assessments = linkedPeriods.map(period => period.conditionAssessment);
    if (assessments.some(assessment => assessment === 'UNAVAILABLE')) {
      return { eligibility: 'SUPPRESSED', reason: 'ASSESSMENT_UNAVAILABLE' };
    }
    // Missing or malformed applicable assessments fail closed. A present but
    // unrecognized token is malformed, never "not applicable".
    if (assessments.some(assessment => assessment !== 'FULL' && assessment !== 'PARTIAL')) {
      return { eligibility: 'SUPPRESSED', reason: 'ASSESSMENT_MISSING' };
    }
    if (assessments.some(assessment => assessment === 'PARTIAL')) return { eligibility: 'PARTIAL' };
    return { eligibility: 'DISPLAYABLE' };
  };

  const suppressionDiagnostics: CareerInsightSuppressionDiagnostic[] = [];
  const visible: { support: CareerInsightFactor[]; challenge: CareerInsightFactor[] } = {
    support: [],
    challenge: []
  };
  let supportSuppressed = false;
  let challengeSuppressed = false;
  for (const evidence of source.evidence) {
    if (evidence.direction !== 'SUPPORT' && evidence.direction !== 'CHALLENGE') continue;
    const { eligibility, reason } = classify(evidence);
    if (eligibility === 'SUPPRESSED') {
      if (reason) suppressionDiagnostics.push({ evidenceId: evidence.id, reason });
      if (evidence.direction === 'SUPPORT') supportSuppressed = true;
      else challengeSuppressed = true;
      continue;
    }
    const safeFactorText = (value: string): CareerInsightNarrative => {
      const narrative = narrativeText(value);
      // Never display participant-specific adverse prose without verified linkage.
      if (evidence.direction === 'CHALLENGE' || eligibility === 'PARTIAL') {
        return { text: '', localeAvailable: false };
      }
      return narrative ?? { text: '', localeAvailable: false };
    };
    const factor: CareerInsightFactor = {
      evidence: {
        id: evidence.id,
        direction: evidence.direction,
        title: safeFactorText(evidence.title),
        explanation: safeFactorText(evidence.explanation)
      },
      eligibility
    };
    if (evidence.direction === 'SUPPORT') visible.support.push(factor);
    else visible.challenge.push(factor);
  }

  // §3.2 direction candidates: per-candidate rows keyed on candidateId,
  // matched to ranking.rankedCandidates via candidateId/supportingCandidateIds
  // only. Candidates are preserved even when ranking is unavailable; eligibility
  // is never inferred from aggregate stageCounts. Membership in a ranked entry
  // guarantees ranking eligibility (the B04 producer partitions every eligible
  // candidate into exactly one ranked group); when several entries reference
  // the same candidate the earliest entry in rankedCandidates order wins —
  // deterministic documented resolution, matching producer total order.
  const ranking = source.profession.ranking;
  const ranked = ranking.status === 'AVAILABLE' || ranking.status === 'PARTIAL'
    ? ranking.rankedCandidates
    : [];
  const directionCandidates: CareerInsightDirectionCandidate[] = source.profession.candidates.map(candidate => {
    const match = ranked.find(entry =>
      entry.candidateId === candidate.candidateId ||
      entry.supportingCandidateIds.includes(candidate.candidateId));
    return {
      candidateId: candidate.candidateId,
      family: candidate.family,
      ...(candidate.d10Status ? { d10Status: candidate.d10Status } : {}),
      ...(candidate.d10Qualification?.status ? { d10QualificationStatus: candidate.d10Qualification.status } : {}),
      rankingEligibility: match ? 'ELIGIBLE' : 'NOT_ESTABLISHED',
      ...(match ? { rankingResult: { rank: match.rank, partial: ranking.status === 'PARTIAL' } } : {})
    };
  });

  // Transit: absent (no source result) vs unavailable vs present are distinct
  // neutral states. The raw activation payload is read defensively because the
  // type marks it required while producers may omit it.
  const transitSource = (career.activation as { transit?: CareerViewModel['transit'] } | undefined)?.transit;
  const transitStatement = transitSource === undefined ? undefined : narrativeText(transitSource.statement);
  const transit: CareerInsightTransit = transitSource === undefined
    ? { present: false }
    : {
        present: true,
        status: transitSource.status,
        ...(transitSource.effect !== undefined ? { effect: String(transitSource.effect) } : {}),
        ...(transitStatement ? { statement: transitStatement } : {})
      };

  const synthesis = career.synthesis;
  const p4 = source.integratedInterpretation;
  const c11Confidence = synthesis?.confidence;
  const confidenceSource: 'C11_SYNTHESIS' | 'UNAVAILABLE' = c11Confidence ? 'C11_SYNTHESIS' : 'UNAVAILABLE';
  const natalHeadline = narrativeText(career.promise.headline);
  const p4Summary = narrativeText(p4?.summary);
  const p4Explanation = narrativeText(p4?.overallExplanation);
  const sourceExpression = source.expression;
  const expressionPrimaryStyle = narrativeText(sourceExpression.primaryStyle);
  const expressionLeadership = narrativeText(sourceExpression.leadershipPotential);
  const expression: CareerInsightExpression = {
    status: sourceExpression.status,
    ...(expressionPrimaryStyle ? { primaryStyle: expressionPrimaryStyle } : {}),
    ...(expressionLeadership ? { leadershipPotential: expressionLeadership } : {}),
    secondaryTraits: (sourceExpression.secondaryTraits ?? [])
      .map(item => narrativeText(item))
      .filter((item): item is CareerInsightNarrative => item !== undefined),
    candidates: sourceExpression.candidates.map(item => ({
      expressionId: item.expressionId,
      expressionType: item.expressionType,
      qualificationStatus: item.qualificationStatus
    }))
  };
  const d10Statement = narrativeText(source.d10.statement);
  const d10: CareerInsightD10 = {
    relationship: source.d10.relationship,
    ...(d10Statement ? { statement: d10Statement } : {})
  };
  const pathways = source.pathwayPotential;
  const pathwayStatement = pathways ? narrativeText(pathways.statement) : undefined;
  const dasha: CareerInsightDasha = {
    status: source.dasha.status,
    ...(source.dasha.currentActivation !== undefined ? { currentActivation: source.dasha.currentActivation } : {}),
    ...(source.dasha.currentPressure !== undefined ? { currentPressure: source.dasha.currentPressure } : {}),
    periods: source.dasha.periods.map(period => {
      const statement = narrativeText(period.statement);
      return {
        level: period.level,
        ...(period.planet !== undefined ? { planet: period.planet } : {}),
        direction: period.direction,
        effect: period.effect,
        ...(period.start !== undefined ? { start: period.start } : {}),
        ...(period.end !== undefined ? { end: period.end } : {}),
        ...(statement ? { statement } : {}),
        ...(period.conditionAssessment !== undefined ? { conditionAssessment: period.conditionAssessment } : {})
      };
    })
  };
  return Object.freeze({
    outlook: {
      verdictExists: Boolean(synthesis?.finalStatus),
      ...(synthesis?.finalStatus ? { finalStatus: synthesis.finalStatus } : {}),
      ...(synthesis?.finalDirection ? { finalDirection: synthesis.finalDirection } : {}),
      ...(synthesis?.finalStrength ? { finalStrength: synthesis.finalStrength } : {}),
      ...(c11Confidence ? { confidence: c11Confidence } : {}),
      confidenceSource,
      natalStrength: career.promise.strength,
      natalConfidence: career.promise.confidence,
      ...(natalHeadline ? { natalHeadline } : {}),
      p4Available: source.interpretationStates.p4Explainable && Boolean(p4 && (p4.availability === 'AVAILABLE' || p4.availability === 'PARTIAL')),
      ...(p4Summary ? { p4Summary } : {}),
      ...(p4Explanation ? { p4Explanation } : {}),
      p4Limitations: (p4?.limitations ?? []).map(limitation => limitation.code),
      coverageComplete: source.interpretationStates.coverageComplete,
      p4Explainable: source.interpretationStates.p4Explainable,
      p4SourcesSufficient: source.interpretationStates.p4SourcesSufficient
    },
    strengths: { factors: visible.support, hasSuppressedFactors: supportSuppressed },
    challenges: { factors: visible.challenge, hasSuppressedFactors: challengeSuppressed },
    manifestations: source.promise.manifestations
      .map(item => narrativeText(item))
      .filter((item): item is CareerInsightNarrative => item !== undefined),
    riskAssessment: source.analyticalAxes?.risk.result?.assessment,
    expression,
    d10,
    profession: {
      status: source.profession.status,
      d10Status: source.profession.d10Status,
      rankingStatus: ranking.status,
      candidates: directionCandidates
    },
    ...(pathways
      ? {
          pathways: {
            verdict: pathways.verdict,
            status: pathways.status,
            ...(pathwayStatement ? { statement: pathwayStatement } : {}),
            employment: { status: pathways.employment.status },
            independent: { status: pathways.independent.status }
          }
        }
      : {}),
    dasha,
    transit,
    axes: source.analyticalAxes ? {
      timing: {
        status: source.analyticalAxes.timing.status,
        result: source.analyticalAxes.timing.result ? {
          candidateWindows: source.analyticalAxes.timing.result.candidateWindows.map(w => ({
            level: w.level, planet: w.planet, dated: w.dated,
            start: w.start, end: w.end, direction: w.direction, effect: w.effect
          }))
        } : undefined
      }
    } : undefined,
    eventTimeline: source.eventTimeline ? {
      status: source.eventTimeline.status,
      genericWindows: isB06SuppressedWindows(source.eventTimelineDiagnostics) ? [] :
        source.eventTimeline.genericWindows.map(w => ({
          genericType: w.genericType,
          timing: { type: w.timing.type, start: w.timing.start, end: w.timing.end }
        }))
    } : undefined,
    eventsSuppressed: isB06SuppressedWindows(source.eventTimelineDiagnostics),
    suppressionDiagnostics: Object.freeze(suppressionDiagnostics)
  });
}
