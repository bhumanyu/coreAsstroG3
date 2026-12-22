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
    readonly finalStatus?: NonNullable<NonNullable<ProductAnalysis['career']['synthesis']>['finalStatus']>;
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
    readonly windows: readonly {
      readonly id: string;
      readonly start?: string;
      readonly end?: string;
      readonly type: string;
      readonly status: string;
      readonly specificEventInference: string;
      readonly qualificationBasis: string;
      readonly limitations: readonly string[];
      readonly provenance: CareerReportProvenance;
    }[];
    readonly provenance: CareerReportProvenance;
  };
  readonly limitations: {
    readonly items: readonly {
      readonly messageKey:
        | 'outlookUnavailable'
        | 'dashaUnavailable'
        | 'professionIncomplete'
        | 'pathwayUnresolved'
        | 'eventUnavailable'
        | 'professionInputUnavailable'
        | 'expressionTypeUnresolved'
        | 'd10Unavailable'
        | 'sourceWarning';
      readonly messageValue?: string;
      readonly provenance: CareerReportProvenance;
    }[];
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
    items.push({ messageKey: 'outlookUnavailable', provenance: OUTLOOK_SOURCE });
  }
  if (career.dasha.status !== 'AVAILABLE') {
    items.push({ messageKey: 'dashaUnavailable', provenance: DASHA_SOURCE });
  }
  if (career.profession.ranking.status !== 'AVAILABLE') {
    items.push({ messageKey: 'professionIncomplete', provenance: PROFESSION_SOURCE });
  }
  if (!career.pathwayPotential || career.pathwayPotential.status === 'UNAVAILABLE' || career.pathwayPotential.status === 'UNRESOLVED' || career.pathwayPotential.status === 'INSUFFICIENT_DATA') {
    items.push({ messageKey: 'pathwayUnresolved', provenance: PATHWAY_SOURCE });
  }
  if (!career.eventTimeline || career.eventTimeline.status !== 'GENERIC_WINDOWS_ONLY') {
    items.push({ messageKey: 'eventUnavailable', provenance: EVENT_SOURCE });
  }
  for (const missingInput of career.profession.missingInputs) {
    items.push({ messageKey: 'professionInputUnavailable', messageValue: missingInput, provenance: PROFESSION_SOURCE });
  }
  for (const unresolvedType of career.profession.unresolvedExpressionTypes) {
    items.push({ messageKey: 'expressionTypeUnresolved', messageValue: unresolvedType, provenance: PROFESSION_SOURCE });
  }
  if (career.d10.relationship === 'UNAVAILABLE') {
    items.push({ messageKey: 'd10Unavailable', provenance: { sourceLayer: 'C10', productAnalysisPath: 'career.d10' } });
  }
  for (const warning of analysis.warnings ?? []) {
    if (warning.domain?.toUpperCase() === 'CAREER') {
      items.push({ messageKey: 'sourceWarning', messageValue: warning.message, provenance: LIMITATION_SOURCE });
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

  return Object.freeze({
    asOf: analysis.asOf,
    outlook: Object.freeze({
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
      windows: eventWindows,
      provenance: EVENT_SOURCE
    }),
    limitations: Object.freeze({
      items: limitations,
      provenance: LIMITATION_SOURCE
    })
  });
}
