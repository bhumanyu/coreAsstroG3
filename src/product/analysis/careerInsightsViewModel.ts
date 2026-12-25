import type { ProductAnalysis } from './productAnalysisTypes';
import type { CareerViewModel, CareerEvidenceViewModel } from './careerViewModel';

export type CareerInsightEligibility = 'DISPLAYABLE' | 'PARTIAL' | 'SUPPRESSED';
export interface CareerInsightFactor {
  readonly evidence: CareerEvidenceViewModel;
  readonly eligibility: Exclude<CareerInsightEligibility, 'SUPPRESSED'>;
}
export interface CareerInsightsViewModel {
  readonly outlook: {
    readonly verdictExists: boolean;
    readonly finalStatus?: ProductAnalysis['career']['synthesis'] extends infer S ? S extends { finalStatus?: infer V } ? V : never : never;
    readonly finalDirection?: string;
    readonly finalStrength?: string;
    readonly confidence: string;
    readonly confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE';
    readonly natalStrength: string;
    readonly natalConfidence: string;
    readonly natalHeadline?: string;
    readonly p4Available: boolean;
    readonly p4Summary?: string;
    readonly p4Explanation?: string;
    readonly p4Limitations: readonly string[];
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
    const linkedPeriods = periodsByEvidence.get(evidence.id) ?? [];
    // C9-linked condition findings require every exact linked assessment to be known.
    // Never infer linkage by planet name or use an unrelated aggregate assessment.
    if (linkedPeriods.length > 0) {
      if (linkedPeriods.some(period => period.conditionAssessment === undefined
        || period.conditionAssessment === 'UNAVAILABLE')) return 'SUPPRESSED';
      if (linkedPeriods.some(period => period.conditionAssessment === 'PARTIAL')) return 'PARTIAL';
    }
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
  return Object.freeze({
    outlook: {
      verdictExists: Boolean(synthesis?.finalStatus),
      ...(synthesis?.finalStatus ? { finalStatus: synthesis.finalStatus } : {}),
      ...(synthesis?.finalDirection ? { finalDirection: synthesis.finalDirection } : {}),
      ...(synthesis?.finalStrength ? { finalStrength: synthesis.finalStrength } : {}),
      confidence: c11Confidence ?? career.promise.confidence,
      confidenceSource: c11Confidence ? 'C11_SYNTHESIS' : 'NATAL_PROMISE',
      natalStrength: career.promise.strength,
      natalConfidence: career.promise.confidence,
      ...(career.promise.headline ? { natalHeadline: career.promise.headline } : {}),
      p4Available: Boolean(p4 && (p4.availability === 'AVAILABLE' || p4.availability === 'PARTIAL')),
      ...(p4?.summary ? { p4Summary: p4.summary } : {}),
      ...(p4?.overallExplanation ? { p4Explanation: p4.overallExplanation } : {}),
      p4Limitations: p4?.limitations ?? [],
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
