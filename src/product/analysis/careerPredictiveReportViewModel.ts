import type { ProductAnalysis, ProductDirection } from './productAnalysisTypes';
import type { CareerViewModel } from './careerViewModel';

/**
 * Provenance is mandatory on every report section and each projected item.
 * Paths are canonical ProductAnalysis paths, not domain-engine internals.
 */
export interface CareerReportProvenance {
  readonly sourceLayer: string;
  readonly productAnalysisPath: string;
}

export type CareerReportPeriodActivation =
  | 'ACTIVATED'
  | 'NO_CAREER_ACTIVATION'
  | 'CHALLENGING'
  | 'MIXED'
  | 'UNKNOWN'
  | 'UNAVAILABLE';

export interface CareerPredictivePeriod {
  readonly id: string;
  readonly level: 'MD' | 'AD' | 'PD';
  readonly planet?: string;
  readonly start?: string;
  readonly end?: string;
  readonly role: string;
  readonly direction: ProductDirection;
  readonly effect: string;
  readonly activation: CareerReportPeriodActivation;
  readonly isCurrent: boolean;
  readonly statement?: string;
  readonly evidenceIds: readonly string[];
  readonly provenance: CareerReportProvenance;
}

export interface CareerPredictiveReportViewModel {
  readonly asOf: string;
  readonly outlook: {
    readonly headline: string;
    readonly statement: string;
    readonly finalStatus?: string;
    readonly finalDirection?: string;
    readonly finalStrength?: string;
    /** C11 conclusion wording preserved verbatim for the technical-details section. */
    readonly conclusionHeadline?: string;
    readonly conclusionStatement?: string;
    readonly confidence: string;
    readonly confidenceProvenance: CareerReportProvenance;
    readonly provenance: CareerReportProvenance;
  };
  readonly promise: {
    readonly headline?: string;
    readonly statement?: string;
    readonly strength: string;
    readonly confidence: string;
    readonly manifestations: readonly string[];
    readonly provenance: CareerReportProvenance;
  };
  readonly development: {
    readonly professionStatus: string;
    readonly professionFamilies: readonly {
      readonly candidateId: string;
      readonly family: string;
      readonly basis: string;
      readonly d10Status: string;
      readonly ruleId: string;
      readonly provenance: CareerReportProvenance;
    }[];
    readonly pathwayStatus?: string;
    readonly pathwayVerdict?: string;
    readonly pathwayStatement?: string;
    readonly pathwayProvenance?: CareerReportProvenance;
    readonly provenance: CareerReportProvenance;
  };
  readonly periods: {
    readonly status: string;
    /** Canonical C9 hierarchy-level summary; never derived from individual cards. */
    readonly hierarchyStatus: string;
    readonly items: readonly CareerPredictivePeriod[];
    readonly provenance: CareerReportProvenance;
  };
  readonly factors: {
    readonly supporting: readonly { readonly id: string; readonly statement: string; readonly direction: ProductDirection; readonly role: string; readonly source: string; readonly ruleId?: string; readonly provenance: CareerReportProvenance }[];
    readonly challenging: readonly { readonly id: string; readonly statement: string; readonly direction: ProductDirection; readonly role: string; readonly source: string; readonly ruleId?: string; readonly provenance: CareerReportProvenance }[];
    readonly provenance: CareerReportProvenance;
  };
  readonly events: {
    readonly status: string;
    readonly statement: string;
    readonly windows: readonly {
      readonly id: string;
      readonly start?: string;
      readonly end?: string;
      readonly type: string;
      readonly status: string;
      readonly specificEventInference: string;
      readonly qualificationBasis: string;
      readonly limitations: readonly string[];
      readonly statement: string;
      readonly provenance: CareerReportProvenance;
    }[];
    readonly provenance: CareerReportProvenance;
  };
  readonly limitations: {
    readonly items: readonly { readonly message: string; readonly provenance: CareerReportProvenance }[];
    readonly provenance: CareerReportProvenance;
  };
}

const OUTLOOK_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C11',
  productAnalysisPath: 'career.synthesis'
});
const PROMISE_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C4-C8 + C11',
  productAnalysisPath: 'career.promise + career.synthesis'
});
const PROMISE_ONLY_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C4-C8',
  productAnalysisPath: 'career.promise'
});
const OUTLOOK_FALLBACK_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C11 unavailable; C4-C8 fallback',
  productAnalysisPath: 'career.synthesis (unavailable) + career.promise'
});
const PROFESSION_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'B04',
  productAnalysisPath: 'career.profession'
});
const PATHWAY_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'B05',
  productAnalysisPath: 'career.pathwayPotential'
});
const DASHA_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C9',
  productAnalysisPath: 'career.activation.dasha.periods'
});
const EVIDENCE_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'C4-C11 canonical evidence',
  productAnalysisPath: 'career.evidence'
});
const EVENT_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'B06',
  productAnalysisPath: 'career.eventTimeline'
});
const LIMITATION_SOURCE: CareerReportProvenance = Object.freeze({
  sourceLayer: 'ProductAnalysis coverage and diagnostics',
  productAnalysisPath: 'career + warnings'
});

function periodActivation(effect: string, direction: ProductDirection): CareerReportPeriodActivation {
  if (effect === 'DOES_NOT_ACTIVATE') return 'NO_CAREER_ACTIVATION';
  if (effect === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (effect === 'UNKNOWN' || effect === 'INSUFFICIENT_DATA') return 'UNKNOWN';
  if (direction === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (direction === 'MIXED') return 'MIXED';
  if (effect === 'CHALLENGES' || effect === 'CONTRADICTS') return 'CHALLENGING';
  if (effect === 'ACTIVATES' || effect === 'PARTIALLY_ACTIVATES'
    || effect === 'STRONGLY_SUPPORTS' || effect === 'SUPPORTS') return 'ACTIVATED';
  return 'UNKNOWN';
}

function isCurrentPeriod(asOf: string, start?: string, end?: string): boolean {
  if (!start || !end) return false;
  const point = Date.parse(asOf);
  const from = Date.parse(start);
  const until = Date.parse(end);
  return Number.isFinite(point) && Number.isFinite(from) && Number.isFinite(until)
    && from <= point && point < until;
}

function buildLimitations(analysis: ProductAnalysis, career: CareerViewModel) {
  const items: CareerPredictiveReportViewModel['limitations']['items'][number][] = [];
  if (!career.conclusion.integratedSynthesisAvailable) {
    items.push({ message: 'The integrated C11 career synthesis is unavailable; no overall conclusion is inferred.', provenance: OUTLOOK_SOURCE });
  }
  if (career.dasha.status !== 'AVAILABLE') {
    items.push({ message: 'Career Dasha activation is not fully available in the supplied analysis.', provenance: DASHA_SOURCE });
  }
  if (career.profession.ranking.status !== 'AVAILABLE') {
    items.push({ message: 'Profession-family ranking is not fully available; this is not a negative career finding.', provenance: PROFESSION_SOURCE });
  }
  if (!career.pathwayPotential || career.pathwayPotential.status === 'UNAVAILABLE' || career.pathwayPotential.status === 'UNRESOLVED' || career.pathwayPotential.status === 'INSUFFICIENT_DATA') {
    items.push({ message: 'Employment/service versus independent/business pathway comparison is unavailable or unresolved.', provenance: PATHWAY_SOURCE });
  }
  if (!career.eventTimeline || career.eventTimeline.status !== 'GENERIC_WINDOWS_ONLY') {
    items.push({ message: 'No qualified B06 event window is available in the supplied analysis.', provenance: EVENT_SOURCE });
  }
  for (const missingInput of career.profession.missingInputs) {
    items.push({ message: `Profession analysis input unavailable: ${missingInput}.`, provenance: PROFESSION_SOURCE });
  }
  for (const unresolvedType of career.profession.unresolvedExpressionTypes) {
    items.push({ message: `Profession expression type remains unresolved: ${unresolvedType}.`, provenance: PROFESSION_SOURCE });
  }
  if (career.d10.relationship === 'UNAVAILABLE') {
    items.push({ message: 'D10 qualification is unavailable and has not been used to create or strengthen a natal career promise.', provenance: { sourceLayer: 'C10', productAnalysisPath: 'career.d10' } });
  }
  for (const warning of analysis.warnings ?? []) {
    if (warning.domain?.toUpperCase() === 'CAREER') {
      items.push({ message: warning.message, provenance: LIMITATION_SOURCE });
    }
  }
  return items;
}

/**
 * Pure report projection. It does not calculate or reinterpret astrological results.
 * AI is intentionally not called here: existing AI tasks receive general context/evidence
 * and are not a section-scoped concluded-results-only contract.
 */
export function selectCareerPredictiveReportViewModel(
  analysis: ProductAnalysis,
  career: CareerViewModel
): CareerPredictiveReportViewModel {
  const periods = career.dasha.periods.map((period, index) => ({
    id: `${period.level}:${period.planet ?? 'UNKNOWN'}:${period.start ?? index}`,
    level: period.level,
    ...(period.planet ? { planet: period.planet } : {}),
    ...(period.start ? { start: period.start } : {}),
    ...(period.end ? { end: period.end } : {}),
    role: period.role,
    direction: period.direction,
    effect: String(period.effect),
    activation: periodActivation(String(period.effect), period.direction),
    isCurrent: isCurrentPeriod(analysis.asOf, period.start, period.end),
    ...(period.statement ? { statement: period.statement } : {}),
    evidenceIds: [...period.evidenceIds],
    provenance: DASHA_SOURCE
  }));

  const professionFamilies = career.profession.candidates.map(candidate => ({
    candidateId: candidate.candidateId,
    family: candidate.family,
    basis: candidate.basis,
    d10Status: candidate.d10Status,
    ruleId: candidate.ruleId,
    provenance: PROFESSION_SOURCE
  }));
  const eventWindows = (career.eventTimeline?.genericWindows ?? []).map(window => ({
    id: window.windowId,
    ...(window.timing.type === 'DASHA_PERIOD_WINDOW' ? { start: window.timing.start, end: window.timing.end } : {}),
    type: window.genericType,
    status: window.status,
    specificEventInference: window.specificEventInference,
    qualificationBasis: window.qualificationBasis,
    limitations: [...window.limitations],
    statement: 'Generic career opportunity window only. No specific career event is inferred.',
    provenance: EVENT_SOURCE
  }));

  const projectFactor = (item: CareerViewModel['evidence'][number]) => {
    const source = analysis.career.evidence.find(candidate => candidate.id === item.id);
    return {
      id: item.id,
      statement: item.explanation,
      direction: item.direction,
      role: item.role,
      source: source?.source ?? 'UNAVAILABLE',
      ...(source?.ruleId ? { ruleId: source.ruleId } : {}),
      provenance: {
        sourceLayer: source?.source ?? EVIDENCE_SOURCE.sourceLayer,
        productAnalysisPath: `career.evidence[${item.id}]`
      }
    };
  };
  const supporting = career.evidence.filter(item => item.direction === 'SUPPORT').map(projectFactor);
  const challenging = career.evidence.filter(item => item.direction === 'CHALLENGE').map(projectFactor);

  const pathway = career.pathwayPotential;
  const limitations = buildLimitations(analysis, career);
  const synthesis = analysis.career.synthesis;
  const promiseSynthesisContributed = Boolean(
    synthesis?.finalStatus ||
    synthesis?.natalDirection ||
    synthesis?.natalStrength ||
    synthesis?.dashaDirection
  );

  const c11Status = analysis.career.synthesis?.finalStatus;
  const outlookCopy: Record<string, { headline: string; statement: string }> = {
    SUPPORTED: { headline: 'Supportive career outlook', statement: 'The canonical Career synthesis is supportive overall. This describes the chart assessment; it is not a guarantee of a particular career event or outcome.' },
    CONDITIONALLY_SUPPORTED: { headline: 'Conditionally supportive career outlook', statement: 'The canonical Career synthesis is conditionally supportive. The conclusion remains qualified and should not be read as an assured career outcome.' },
    MIXED: { headline: 'Mixed career outlook', statement: 'The canonical Career synthesis is mixed. The available analysis contains both supportive and challenging indications and does not establish a uniformly supportive or challenging overall result.' },
    CHALLENGED: { headline: 'Challenging career indications', statement: 'The canonical Career synthesis is challenged. This describes the balance of chart indications; it does not by itself predict job loss, career failure, or an adverse event.' },
    INSUFFICIENT_DATA: { headline: 'Career outlook not established', statement: 'The available canonical analysis does not contain sufficient evidence to establish an overall Career conclusion.' }
  };
  const resolvedOutlook = c11Status ? outlookCopy[c11Status] : undefined;
  // The status-generic customer-facing copy in outlookCopy is intentional: this
  // selector deliberately does not interpret C11 finalDirection/finalStrength
  // nuance into prose. C11's own wording is preserved verbatim via
  // conclusionHeadline/conclusionStatement and surfaced in the report's
  // technical-details section rather than overriding this controlled copy.

  return Object.freeze({
    asOf: analysis.asOf,
    outlook: Object.freeze({
      headline: resolvedOutlook?.headline ?? 'Career outlook not established',
      statement: resolvedOutlook?.statement ?? 'An overall Career conclusion is not available from the supplied canonical synthesis. No integrated conclusion is inferred from partial inputs.',
      ...(analysis.career.synthesis?.finalStatus ? { finalStatus: analysis.career.synthesis.finalStatus } : {}),
      ...(analysis.career.synthesis?.finalDirection ? { finalDirection: analysis.career.synthesis.finalDirection } : {}),
      ...(analysis.career.synthesis?.finalStrength ? { finalStrength: analysis.career.synthesis.finalStrength } : {}),
      ...(career.conclusion.headline ? { conclusionHeadline: career.conclusion.headline } : {}),
      ...(career.conclusion.statement ? { conclusionStatement: career.conclusion.statement } : {}),
      confidence: analysis.career.synthesis?.confidence ?? career.conclusion.confidence,
      confidenceProvenance: analysis.career.synthesis?.confidence
        ? OUTLOOK_SOURCE
        : PROMISE_ONLY_SOURCE,
      provenance: career.conclusion.integratedSynthesisAvailable
        ? OUTLOOK_SOURCE
        : OUTLOOK_FALLBACK_SOURCE
    }),
    promise: Object.freeze({
      ...(career.promise.headline ? { headline: career.promise.headline } : {}),
      ...(career.promise.statement ? { statement: career.promise.statement } : {}),
      strength: String(career.promise.strength),
      confidence: career.promise.confidence,
      manifestations: [...career.promise.manifestations],
      provenance: promiseSynthesisContributed ? PROMISE_SOURCE : PROMISE_ONLY_SOURCE
    }),
    development: Object.freeze({
      professionStatus: career.profession.ranking.status,
      professionFamilies,
      ...(pathway ? { pathwayStatus: pathway.status, pathwayVerdict: pathway.verdict, pathwayStatement: pathway.statement, pathwayProvenance: PATHWAY_SOURCE } : {}),
      provenance: PROFESSION_SOURCE
    }),
    periods: Object.freeze({
      status: career.dasha.status,
      // Vocabulary note: this passthrough can carry either the legacy C11
      // timing-status vocabulary emitted by CareerDomainInterpreterV2
      // (ACTIVE/PARTIALLY_ACTIVE/INACTIVE/LOW/UNKNOWN) or the CW-01 hierarchy
      // vocabulary retained on CareerConclusionData (STRONG/MODERATE/LOW/
      // INSUFFICIENT_DATA), plus free-form legacy timing strings. The report
      // formats all of them via formatCurrentActivation without reinterpreting.
      hierarchyStatus: career.dasha.currentActivation ?? 'UNKNOWN',
      items: periods,
      provenance: DASHA_SOURCE
    }),
    factors: Object.freeze({
      supporting,
      challenging,
      provenance: EVIDENCE_SOURCE
    }),
    events: Object.freeze({
      status: career.eventTimeline?.status ?? 'UNAVAILABLE',
      statement: career.eventTimeline?.statement ?? 'B06 event timeline is unavailable; no event window is inferred.',
      windows: eventWindows,
      provenance: EVENT_SOURCE
    }),
    limitations: Object.freeze({
      items: limitations,
      provenance: LIMITATION_SOURCE
    })
  });
}
