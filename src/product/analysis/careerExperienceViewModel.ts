import type { CareerViewModel } from './careerViewModel';
import type {
  ProductEvidenceExperienceViewModel,
  ProductCareerAxisStatus,
  ProductCareerEventTimeline,
  ProductCareerPathwayAnalysis
} from './productAnalysisTypes';

export type CareerExperienceLayer = 'INSIGHTS' | 'DETAILED_ANALYSIS' | 'TECHNICAL_EVIDENCE';
export type CareerExperienceDisplayMode = 'FINDINGS' | 'TECHNICAL';

export type CareerExperienceSectionId =
  | 'career-overview'
  | 'career-promise'
  | 'career-conclusion'
  | 'career-integrated-interpretation'
  | 'career-expressions'
  | 'career-professions'
  | 'career-professions-technical'
  | 'career-pathways'
  | 'career-pathways-technical'
  | 'career-d10'
  | 'career-activation'
  | 'career-events'
  | 'career-events-technical'
  | 'career-risks'
  | 'career-risks-technical'
  | 'career-outcomes'
  | 'career-outcomes-technical'
  | 'career-qualifications'
  | 'career-evidence'
  | 'career-predictive-report'
  | 'career-predictive-report-technical';

export type CareerExperienceNavigationIndicator =
  | 'AVAILABLE'
  | 'PARTIAL'
  | 'ASSESSED'
  | 'UNAVAILABLE'
  | 'ABSENT'
  | 'NOT_ASSESSED'
  | 'EXECUTED_NO_CANDIDATES'
  | 'QUALIFICATION_BLOCKED';

export interface CareerExperienceLayerDefinition {
  readonly id: CareerExperienceLayer;
  readonly labelKey: string;
  readonly panelLabelKey: string;
  readonly sectionIds: readonly CareerExperienceSectionId[];
}

export interface CareerExperienceJourneyStep {
  readonly id: CareerExperienceSectionId;
  readonly layer: CareerExperienceLayer;
  readonly titleKey: string;
  readonly descriptionKey: string;
  readonly navigationIndicator: CareerExperienceNavigationIndicator;
}

export interface CareerExperienceViewModel {
  readonly layers: readonly CareerExperienceLayerDefinition[];
  readonly journeySteps: readonly CareerExperienceJourneyStep[];
}

export interface CareerExperienceProjectionSource {
  readonly profession: Pick<CareerViewModel['profession'], 'status'> & {
    readonly candidates: readonly unknown[];
    readonly ranking: Pick<CareerViewModel['profession']['ranking'], 'status' | 'diagnostics'>;
  };
  readonly pathwayPotential?: Pick<NonNullable<ProductCareerPathwayAnalysis>, 'status'>;
  readonly natalPathways?: CareerViewModel['natalPathways'];
  readonly eventTimeline?: Pick<ProductCareerEventTimeline, 'status' | 'genericWindows'>;
  readonly eventTimelineDiagnostics: readonly string[];
  readonly analyticalAxes?: {
    readonly promise: { readonly status: ProductCareerAxisStatus };
    readonly activation: { readonly status: ProductCareerAxisStatus };
    readonly risk: { readonly status: ProductCareerAxisStatus };
    readonly timing: { readonly status: ProductCareerAxisStatus };
  };
  readonly expression: Pick<CareerViewModel['expression'], 'status'> & {
    readonly candidates: readonly Pick<CareerViewModel['expression']['candidates'][number], 'qualificationStatus'>[];
  };
  readonly d10: Pick<CareerViewModel['d10'], 'relationship'>;
  readonly dasha: Pick<CareerViewModel['dasha'], 'status'>;
  readonly evidenceExperience?: Pick<ProductEvidenceExperienceViewModel, 'coverage'>;
}

export const CAREER_EXPERIENCE_LAYERS: readonly CareerExperienceLayerDefinition[] = Object.freeze([
  Object.freeze({
    id: 'INSIGHTS',
    labelKey: 'ui.experienceLayer.insights',
    panelLabelKey: 'ui.experienceLayer.insightsPanel',
    sectionIds: Object.freeze([
      'career-overview',
      'career-promise',
      'career-conclusion',
      'career-integrated-interpretation'
    ] as const)
  }),
  Object.freeze({
    id: 'DETAILED_ANALYSIS',
    labelKey: 'ui.experienceLayer.detailedAnalysis',
    panelLabelKey: 'ui.experienceLayer.detailedAnalysisPanel',
    sectionIds: Object.freeze([
      'career-expressions',
      'career-professions',
      'career-pathways',
      'career-d10',
      'career-activation',
      'career-outcomes',
      'career-events',
      'career-risks',
      'career-predictive-report'
    ] as const)
  }),
  Object.freeze({
    id: 'TECHNICAL_EVIDENCE',
    labelKey: 'ui.experienceLayer.technicalEvidence',
    panelLabelKey: 'ui.experienceLayer.technicalEvidencePanel',
    sectionIds: Object.freeze([
      'career-professions-technical',
      'career-pathways-technical',
      'career-events-technical',
      'career-risks-technical',
      'career-outcomes-technical',
      'career-qualifications',
      'career-evidence',
      'career-predictive-report-technical'
    ] as const)
  })
]);

export function selectCareerExperienceViewModel(
  source: CareerExperienceProjectionSource
): CareerExperienceViewModel {
  const professionDiagnostics = source.profession.ranking.diagnostics;
  const professionState: CareerExperienceNavigationIndicator =
    professionDiagnostics.includes('PROFESSION_ANALYSIS_NOT_PROVIDED')
      ? 'ABSENT'
      : professionDiagnostics.includes('NO_PROFESSION_FAMILY_CANDIDATES_AVAILABLE')
        ? 'EXECUTED_NO_CANDIDATES'
        : professionDiagnostics.includes('D1_NATAL_PROMISE_NOT_ESTABLISHED')
          && source.profession.candidates.length > 0
          ? 'QUALIFICATION_BLOCKED'
          : source.profession.ranking.status === 'AVAILABLE'
            && source.profession.status === 'COMPLETE'
            ? 'AVAILABLE'
            : source.profession.ranking.status === 'PARTIAL'
              || source.profession.status === 'PARTIAL'
              ? 'PARTIAL'
              : 'UNAVAILABLE';

  const hasNatalPathwayContext = source.natalPathways?.modes.some(item =>
    item.status === 'HYPOTHESIS_IDENTIFIED' || item.status === 'CONTEXT_ONLY') === true;
  const pathwayState: CareerExperienceNavigationIndicator = source.pathwayPotential?.status === 'AVAILABLE'
    ? 'AVAILABLE'
    : hasNatalPathwayContext || source.pathwayPotential?.status === 'PARTIAL' || source.pathwayPotential?.status === 'UNRESOLVED'
      ? 'PARTIAL'
      : source.pathwayPotential || source.natalPathways ? 'UNAVAILABLE' : 'ABSENT';

  const eventState: CareerExperienceNavigationIndicator = !source.eventTimeline
    ? 'ABSENT'
    : source.eventTimelineDiagnostics.includes('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE')
      ? 'EXECUTED_NO_CANDIDATES'
      : source.eventTimeline.genericWindows.length === 0
        && source.eventTimelineDiagnostics.includes('UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED')
        ? 'QUALIFICATION_BLOCKED'
        : source.eventTimeline.status === 'GENERIC_WINDOWS_ONLY'
          && source.eventTimeline.genericWindows.length > 0
          ? 'AVAILABLE'
          : source.eventTimeline.status === 'PARTIAL'
            ? 'PARTIAL'
            : 'UNAVAILABLE';

  const axesState: CareerExperienceNavigationIndicator = !source.analyticalAxes
    ? 'ABSENT'
    : (() => {
      // Sustainability is deliberately excluded: it is NOT_ASSESSED by design, not missing coverage.
      const assessedAxes = [
        source.analyticalAxes.promise,
        source.analyticalAxes.activation,
        source.analyticalAxes.risk,
        source.analyticalAxes.timing
      ];
      const allAvailable = assessedAxes.every(axis => axis.status === 'AVAILABLE');
      const hasPartialCoverage = assessedAxes.some(axis =>
        axis.status === 'AVAILABLE' || axis.status === 'PARTIAL'
      );
      const allBlocked = assessedAxes.every(axis => axis.status === 'BLOCKED');

      if (allAvailable) return 'AVAILABLE';
      if (allBlocked) return 'QUALIFICATION_BLOCKED';
      if (hasPartialCoverage) return 'PARTIAL';
      return 'UNAVAILABLE';
    })();

  const expressionState: CareerExperienceNavigationIndicator =
    source.expression.status === 'ABSENT'
      ? 'ABSENT'
      : source.expression.status === 'EXECUTED_NO_CANDIDATES'
        ? 'EXECUTED_NO_CANDIDATES'
        : source.expression.candidates.length > 0
          && source.expression.candidates.every(candidate =>
            candidate.qualificationStatus === 'NOT_APPLICABLE'
          )
          ? 'NOT_ASSESSED'
          : source.expression.candidates.length > 0
            && !source.expression.candidates.some(candidate =>
              candidate.qualificationStatus === 'QUALIFIED'
            )
            ? 'QUALIFICATION_BLOCKED'
            : source.expression.candidates.some(candidate =>
              candidate.qualificationStatus !== 'QUALIFIED'
            )
              ? 'PARTIAL'
              : 'AVAILABLE';

  const journeySteps: readonly CareerExperienceJourneyStep[] = Object.freeze([
    {
      id: 'career-overview',
      layer: 'INSIGHTS',
      titleKey: 'journey.overview',
      descriptionKey: 'journey.overviewDescription',
      navigationIndicator: 'AVAILABLE'
    },
    {
      id: 'career-promise',
      layer: 'INSIGHTS',
      titleKey: 'journey.promise',
      descriptionKey: 'journey.promiseDescription',
      navigationIndicator: 'AVAILABLE'
    },
    {
      id: 'career-expressions',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.expressions',
      descriptionKey: 'journey.expressionsDescription',
      navigationIndicator: expressionState
    },
    {
      id: 'career-professions',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.professions',
      descriptionKey: 'journey.professionsDescription',
      navigationIndicator: professionState
    },
    {
      id: 'career-pathways',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.pathways',
      descriptionKey: 'journey.pathwaysDescription',
      navigationIndicator: pathwayState
    },
    {
      id: 'career-d10',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.d10',
      descriptionKey: 'journey.d10Description',
      // Available D10 relationships share a neutral navigation indicator; C10 remains authoritative.
      navigationIndicator: source.d10.relationship === 'UNAVAILABLE'
        ? 'UNAVAILABLE'
        : 'ASSESSED'
    },
    {
      id: 'career-activation',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'ui.journey.dashaAnalysis',
      descriptionKey: 'ui.journey.dashaAnalysisDescription',
      navigationIndicator: source.dasha.status === 'AVAILABLE'
        ? 'AVAILABLE'
        : source.dasha.status === 'PARTIAL'
          ? 'PARTIAL'
          : source.dasha.status === 'CONDITIONAL'
            ? 'ASSESSED'
            : 'UNAVAILABLE'
    },
    {
      id: 'career-events',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.events',
      descriptionKey: 'journey.eventsDescription',
      navigationIndicator: eventState
    },
    {
      id: 'career-risks',
      layer: 'DETAILED_ANALYSIS',
      titleKey: 'journey.risks',
      descriptionKey: 'journey.risksDescription',
      navigationIndicator: axesState
    },
    {
      id: 'career-evidence',
      layer: 'TECHNICAL_EVIDENCE',
      titleKey: 'journey.evidence',
      descriptionKey: 'journey.evidenceDescription',
      navigationIndicator: source.evidenceExperience
        ? source.evidenceExperience.coverage === 'COMPLETE'
          ? 'AVAILABLE'
          : source.evidenceExperience.coverage === 'PARTIAL'
            ? 'PARTIAL'
            : source.evidenceExperience.coverage === 'INSUFFICIENT'
              ? 'ASSESSED'
              : source.evidenceExperience.coverage === 'BLOCKED'
                ? 'QUALIFICATION_BLOCKED'
                : source.evidenceExperience.coverage === 'NOT_APPLICABLE'
                  ? 'NOT_ASSESSED'
                  : 'UNAVAILABLE'
        : 'UNAVAILABLE'
    }
  ]);

  return Object.freeze({
    layers: CAREER_EXPERIENCE_LAYERS,
    journeySteps
  });
}
