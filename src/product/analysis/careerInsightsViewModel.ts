import type { ProductAnalysis } from './productAnalysisTypes';
import type { CareerViewModel, CareerEvidenceViewModel } from './careerViewModel';
import type {
  CareerFinalDirection,
  CareerFinalStatus,
  CareerFinalStrength
} from '../../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';

export type CareerInsightEligibility = 'DISPLAYABLE' | 'PARTIAL' | 'SUPPRESSED';
export interface CareerInsightFactor {
  readonly evidence: CareerEvidenceViewModel;
  readonly eligibility: Exclude<CareerInsightEligibility, 'SUPPRESSED'>;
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

export interface CareerInsightsViewModel {
  readonly outlook: {
    readonly verdictExists: boolean;
    readonly finalStatus?: CareerFinalStatus;
    readonly finalDirection?: CareerFinalDirection;
    readonly finalStrength?: CareerFinalStrength;
    readonly confidence?: string;
    readonly confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE';
    readonly natalStrength: string;
    readonly natalConfidence: string;
    readonly natalHeadline?: string;
    readonly p4Available: boolean;
    readonly p4Summary?: string;
    readonly p4Explanation?: string;
    readonly p4Limitations: readonly NonNullable<CareerViewModel['integratedInterpretation']>['limitations'][number]['code'][];
    readonly coverageComplete: boolean;
  };
  readonly strengths: readonly CareerInsightFactor[];
  readonly challenges: readonly CareerInsightFactor[];
  readonly manifestations: readonly string[];
  readonly riskAssessment?: string;
  readonly expression: CareerViewModel['expression'];
  readonly d10: CareerViewModel['d10'];
  readonly profession: CareerViewModel['profession'];
  readonly pathways?: CareerViewModel['pathwayPotential'];
  readonly dasha: CareerViewModel['dasha'];
  readonly transit: CareerViewModel['transit'];
  readonly axes?: CareerViewModel['analyticalAxes'];
  readonly eventTimeline?: CareerViewModel['eventTimeline'];
}

/**
 * Presentation-only Insights projection. It never recalculates domain results.
 * Occurrence identity remains the first-wins identity established by CareerViewModel.
 */
export function selectCareerInsightsViewModel(
  analysis: ProductAnalysis,
  source: CareerViewModel
): CareerInsightsViewModel {
  const career = analysis.career;
  const conflicted = new Set(source.evidenceDiagnostics.map(item => item.evidenceId));
  const periodsByEvidence = new Map<string, CareerViewModel['dasha']['periods'][number][]>();
  for (const period of source.dasha.periods) {
    for (const id of period.evidenceIds) {
      const linked = periodsByEvidence.get(id) ?? [];
      linked.push(period);
      periodsByEvidence.set(id, linked);
    }
  }

  const classify = (evidence: CareerEvidenceViewModel): CareerInsightEligibility => {
    if (conflicted.has(evidence.id)) return 'SUPPRESSED';
    const family = classifyEvidenceFamily(evidence.technical.source);
    // Unknown families and B04 participant factors fail closed: the DTO does
    // not carry verified participant linkage, so no condition assessment can
    // be resolved for them.
    if (family === 'UNKNOWN' || family === 'B04_PARTICIPANT') return 'SUPPRESSED';
    if (family === 'ORDINARY') return 'DISPLAYABLE';
    // C9 period-condition findings require verified linkage to every exact
    // linked period assessment; the most restrictive result wins.
    const linkedPeriods = periodsByEvidence.get(evidence.id) ?? [];
    if (linkedPeriods.length === 0) return 'SUPPRESSED';
    // Missing, UNAVAILABLE or malformed assessments fail closed; PARTIAL is
    // the weakest displayable eligibility across all linked periods.
    if (linkedPeriods.some(period => period.conditionAssessment !== 'FULL'
      && period.conditionAssessment !== 'PARTIAL')) return 'SUPPRESSED';
    if (linkedPeriods.some(period => period.conditionAssessment === 'PARTIAL')) return 'PARTIAL';
    return 'DISPLAYABLE';
  };

  const factors = source.evidence.flatMap(evidence => {
    if (evidence.direction !== 'SUPPORT' && evidence.direction !== 'CHALLENGE') return [];
    const eligibility = classify(evidence);
    return eligibility === 'SUPPRESSED' ? [] : [{ evidence, eligibility }];
  });

  const synthesis = career.synthesis;
  const p4 = source.integratedInterpretation;
  const c11Confidence = synthesis?.confidence;
  const confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE' = c11Confidence ? 'C11_SYNTHESIS' : 'NATAL_PROMISE';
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
      ...(career.promise.headline ? { natalHeadline: career.promise.headline } : {}),
      p4Available: Boolean(p4 && (p4.availability === 'AVAILABLE' || p4.availability === 'PARTIAL')),
      ...(p4?.summary ? { p4Summary: p4.summary } : {}),
      ...(p4?.overallExplanation ? { p4Explanation: p4.overallExplanation } : {}),
      p4Limitations: (p4?.limitations ?? []).map(limitation => limitation.code),
      coverageComplete: source.interpretationStates.coverageComplete
    },
    strengths: factors.filter(item => item.evidence.direction === 'SUPPORT'),
    challenges: factors.filter(item => item.evidence.direction === 'CHALLENGE'),
    manifestations: source.promise.manifestations,
    riskAssessment: source.analyticalAxes?.risk.result?.assessment,
    expression: source.expression,
    d10: source.d10,
    profession: source.profession,
    pathways: source.pathwayPotential,
    dasha: source.dasha,
    transit: source.transit,
    axes: source.analyticalAxes,
    eventTimeline: source.eventTimeline
  });
}
