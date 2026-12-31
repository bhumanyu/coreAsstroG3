import type { DomainInterpretation } from '../../domain/interpretation';
import {
  getCareerConclusionData,
  getWealthConclusionData,
  getWealthPeriodTimingActivations,
  buildNormalizedCareerTiming,
  buildNormalizedWealthTiming,
  deriveCareerTimingEffect,
  deriveWealthDimensionTiming,
  deriveWealthTimingEffect
} from '../../domain/interpretation';
import { synthesizeWealthDashaHierarchy } from './dashaWealthHierarchy';
import { indexDashaPeriodActivations } from './dashaHierarchyUtils';
import type { WealthDimension } from '../../domain/wealth/wealthTypes';
import type {
  SynthesisAxisStatus,
  WealthDimensionFinalSynthesis
} from '../../domain/careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes';
import type {
  LifeAnalysis,
  SharedTimingActivation
} from '../../domain/synthesis';
import type { ActiveDashaInterpretation } from '../../engine/dashaInterpretation/dashaInterpretationTypes';
import type {
  CareerDashaProductProjection,
  LifeAnalysisViewModel,
  LifeAnalysisOverallViewModel,
  LifeAnalysisDomainSummaryViewModel,
  LifeAnalysisTimingViewModel,
  LifeAnalysisConflictViewModel,
  LifeAnalysisEvidenceViewModel,
  LifeAnalysisCompletenessViewModel,
  LifeAnalysisCareerDetailViewModel,
  LifeAnalysisWealthDetailViewModel,
  LifeAnalysisStatus
} from './lifeAnalysisTypes';
import { buildDashaInterpretationProduct } from './dasha/buildDashaInterpretationProduct';
import { formatDomainDisplayName, formatCompletenessLabel, mapProductStatus } from './domainPresentationUtils';
import {
  buildWhyExperience,
  buildCareerWhyExperience,
  buildWealthWhyExperience
} from './lifeAnalysisWhy';
import { deepFreeze } from '../../ai/context/deepFreeze';
import { projectCareerIntegratedInterpretation } from '../analysis/careerIntegratedInterpretationViewModel';

const WEALTH_DASHA_AGGREGATE_DIMENSIONS = [
  'ACCUMULATION',
  'GAINS',
  'FORTUNE',
  'SPECULATION'
] as const;

type RankedWealthDashaActivationStatus = Exclude<SynthesisAxisStatus, 'INSUFFICIENT_DATA'>;

const WEALTH_DASHA_AGGREGATE_RANK: Readonly<Record<RankedWealthDashaActivationStatus, number>> = {
  CHALLENGE: 3,
  MIXED: 2,
  SUPPORT: 1,
  NEUTRAL: 0
};

/**
 * Explicit aggregate contract for the single domain-level "Current Dasha" badge.
 *
 * CW-05 wealth dasha activation is dimension-scoped
 * (ACCUMULATION / GAINS / FORTUNE / SPECULATION); there is no canonical
 * cross-dimension dasha verdict, so `wealthFinalSynthesis.activationStatus`
 * must not be projected as a universal badge. This aggregate reports the
 * most cautionary resolved dimension status (worst-of):
 *
 *   CHALLENGE > MIXED > SUPPORT > NEUTRAL
 *
 * Dimensions whose activationStatus is INSUFFICIENT_DATA abstain — missing
 * evidence is not negative evidence. If every dimension is unresolved the
 * aggregate is INSUFFICIENT_DATA; if the synthesis itself is absent the
 * mapper emits UNAVAILABLE instead of any legacy value.
 */
function aggregateWealthDashaActivationStatus(
  dimensions?: Readonly<
    Record<WealthDimension, WealthDimensionFinalSynthesis>
  >
): SynthesisAxisStatus | undefined {
  if (!dimensions) {
    return undefined;
  }

  let aggregate: SynthesisAxisStatus = 'INSUFFICIENT_DATA';
  let aggregateRank = -1;

  for (const dim of WEALTH_DASHA_AGGREGATE_DIMENSIONS) {
    const status = dimensions[dim]?.activationStatus;
    if (
      status === undefined ||
      status === 'INSUFFICIENT_DATA' ||
      !(status in WEALTH_DASHA_AGGREGATE_RANK)
    ) {
      continue;
    }
    const rank = WEALTH_DASHA_AGGREGATE_RANK[status];
    if (rank > aggregateRank) {
      aggregate = status;
      aggregateRank = rank;
    }
  }

  return aggregate;
}

function formatSharedTimingTitle(st: SharedTimingActivation): string {
  if (st.source === 'DASHA') {
    const level = st.level
      ? st.level.charAt(0).toUpperCase() + st.level.slice(1).toLowerCase()
      : 'Dasha';
    const key = st.planet ?? st.periodKey;
    return key ? `${level} (${key})` : `${level} Activation`;
  }
  const transitKey = st.planet ?? st.periodKey;
  return transitKey ? `Transit (${transitKey})` : 'Active Transits';
}

export function buildLifeAnalysisViewModel(
  analysis: LifeAnalysis,
  career: DomainInterpretation,
  wealth: DomainInterpretation,
  evidence: readonly LifeAnalysisEvidenceViewModel[],
  activeDasha?: ActiveDashaInterpretation
): LifeAnalysisViewModel {
  const status = mapProductStatus(analysis.dataCompleteness.overall);
  const careerConclusionData = getCareerConclusionData(career);

  const mappedActiveDasha = activeDasha
    ? buildDashaInterpretationProduct(
        activeDasha,
        careerConclusionData?.internalArtifacts?.canonicalDashaAnalysis
      )
    : undefined;

  const overall: LifeAnalysisOverallViewModel = {
    status: analysis.conclusion.status,
    statement: analysis.conclusion.statement,
    strongestDomainNames: analysis.strongestDomains.map(formatDomainDisplayName),
    challengedDomainNames: analysis.challengedDomains.map(formatDomainDisplayName)
  };

  const domainSummaries: LifeAnalysisDomainSummaryViewModel[] = analysis.domains.map(
    (d) => ({
      domain: d.domain,
      displayName: formatDomainDisplayName(d.domain),
      status: d.status as LifeAnalysisStatus,
      strength: d.strength,
      confidence: d.confidence,
      conclusion: d.primaryConclusion,
      supportingEvidenceCount: d.supportingEvidenceIds.length,
      challengingEvidenceCount: d.challengingEvidenceIds.length
    })
  );

  const strongestDomains: LifeAnalysisDomainSummaryViewModel[] = analysis.strongestDomains
    .map((domId) => domainSummaries.find((d) => d.domain === domId))
    .filter((d): d is LifeAnalysisDomainSummaryViewModel => d !== undefined);

  const sharedTiming: LifeAnalysisTimingViewModel[] = analysis.sharedTiming.map(
    (st) => ({
      source: st.source,
      title: formatSharedTimingTitle(st),
      period: st.periodKey,
      domains: st.participatingDomains.map((d) => ({
        domain: d,
        effect: st.effects[d] ?? 'UNKNOWN'
      })),
      statement: st.statement,
      evidenceCount: st.evidenceIds.length,
      isConflict: st.isConflict
    })
  );

  const conflicts: LifeAnalysisConflictViewModel[] = analysis.conflicts.map(
    (c) => ({
      type: c.type,
      severity: c.severity,
      domains: c.participatingDomains.map(formatDomainDisplayName),
      statement: c.description,
      evidenceCount: c.evidenceIds.length
    })
  );

  const completeness: LifeAnalysisCompletenessViewModel = {
    overall: analysis.dataCompleteness.overall,
    label: formatCompletenessLabel(analysis.dataCompleteness.overall)
  };

  // Extract typed Career conclusion data
  const careerD10Varga = career.vargaConfirmations.find((v) => v.varga === 'D10');
  const careerTiming = buildNormalizedCareerTiming(career, activeDasha?.at ?? career.asOf ?? career.generatedAt);
  const c11 = careerConclusionData?.canonicalCareerFinalSynthesis;
  const canonicalDasha = careerConclusionData?.internalArtifacts?.canonicalDashaAnalysis;
  // Reuse the E-04B timing projection and retain the exact canonical analysis,
  // including its optional hierarchy. A legacy effect-only DTO cannot express
  // the missing-period, identity, assessment and unresolved hierarchy contract.
  // C11 is carried separately, never used to fill an unresolved C9 result.
  const canonicalDashaProjection: CareerDashaProductProjection | undefined =
    canonicalDasha && careerTiming
      ? {
          scope: 'CURRENT',
          canonical: canonicalDasha,
          timing: careerTiming,
          ...(c11 !== undefined ? { finalSynthesis: c11 } : {})
        }
      : undefined;
  const integratedInterpretation = projectCareerIntegratedInterpretation(
    careerConclusionData?.careerIntegratedInterpretation
  );
  const careerDetail: LifeAnalysisCareerDetailViewModel = {
    ...(integratedInterpretation ? { integratedInterpretation } : {}),
    ...(careerConclusionData?.planetaryQualifications ? { planetaryQualifications: careerConclusionData.planetaryQualifications } : {}),
    ...(careerConclusionData?.natalFoundation
      ? { natalFoundation: careerConclusionData.natalFoundation }
      : {}),
    natalPromise: career.natalPromise.strength,
    d10Relationship:
      careerD10Varga?.relationship ??
      careerConclusionData?.d10Relationship ??
      'UNAVAILABLE',
    // Dasha badge source: reads C11's synthesized `dashaEffect`, which C11
    // derives from the canonical C9 hierarchy `overallEffect` (C11-INV-02/09).
    // It deliberately does NOT read `canonicalDashaAnalysis.overallEffect`
    // directly: C11 is the authoritative synthesis boundary, so the badge stays
    // consistent with the verdict it accompanies, and degrades to UNAVAILABLE
    // when C11 is absent rather than falling back to legacy activation fields.
    currentDashaEffect: c11?.dashaEffect ?? 'UNAVAILABLE',
    currentTransitEffect: career.transitTrigger.effect,
    currentActivation: careerConclusionData?.currentActivation,
    currentPressure: careerConclusionData?.currentPressure,
    dominantManifestations: careerConclusionData?.dominantManifestations,
    // Headline/statement are owned exclusively by the C11 presentation object.
    // The diagnostic `statement` field, `careerConclusionData.headline`, and
    // any legacy conclusion strings are never presentation sources — canonical
    // C11 presentation or undefined.
    headline: c11?.presentation?.headline,
    statement: c11?.presentation?.statement,
    timing: careerTiming,
    currentTimingEffect: deriveCareerTimingEffect(careerTiming),
    manifestationSynthesis: careerConclusionData?.careerManifestationSynthesis,
    finalSynthesis: careerConclusionData?.careerFinalSynthesis,
    canonicalFinalSynthesis: careerConclusionData?.canonicalCareerFinalSynthesis,
    ...(careerConclusionData?.careerNarrativeProjection ? { careerNarrativeProjection: careerConclusionData.careerNarrativeProjection } : {}),
    canonicalExpressionAnalysis: careerConclusionData?.internalArtifacts?.canonicalExpressionAnalysis
      ?? careerConclusionData?.internalArtifacts?.canonicalExpression,
    c8ExpressionCoverage: careerConclusionData?.internalArtifacts?.careerAvailabilityDiagnosticTrace?.c8ExpressionCoverage,
    careerOrchestrationQuarantineRecords:
      careerConclusionData?.internalArtifacts?.careerOrchestrationQuarantineRecords,
    analyticalAxes: careerConclusionData?.careerAnalyticalAxes,
    careerOutcomeAnalysis: careerConclusionData?.careerOutcomeAnalysis,
    ...(careerConclusionData?.careerNatalPathwayAssessment ? { careerNatalPathwayAssessment: careerConclusionData.careerNatalPathwayAssessment } : {}),
    careerEventTimeline: careerConclusionData?.careerEventTimeline,
    confidenceCoverage: careerConclusionData?.canonicalCareerFinalSynthesis?.confidenceCoverage,
    confidenceReasons: careerConclusionData?.canonicalCareerFinalSynthesis?.confidenceReasons,
    traceCompleteness: careerConclusionData?.reasoningTraceGraph?.traceCompleteness,
    profession: careerConclusionData?.careerProfessionAnalysis,
    ...(career.diagnostics && career.diagnostics.length > 0
      ? { diagnostics: career.diagnostics }
      : {}),
    ...(canonicalDashaProjection ? { canonicalDashaProjection } : {})
  };

  // Extract typed Wealth conclusion data
  const wealthConclusionData = getWealthConclusionData(wealth);
  const wealthTiming = buildNormalizedWealthTiming(wealth, activeDasha?.at ?? wealth.asOf ?? wealth.generatedAt);
  const wealthActivations = getWealthPeriodTimingActivations(wealth);
  const { md: mdWealth, ad: adWealth, pd: pdWealth } = indexDashaPeriodActivations(wealthActivations);
  const wealthDashaHierarchy =
    mdWealth && adWealth && pdWealth
      ? synthesizeWealthDashaHierarchy(mdWealth, adWealth, pdWealth)
      : undefined;

  const wealthDetail: LifeAnalysisWealthDetailViewModel = {
    natalPromise: wealth.natalPromise.strength,
    d2Relationship: 'UNAVAILABLE',
    d2AvailabilityReason: 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.',
    // Wealth dasha activation is dimension-scoped in CW-05; the badge uses the
    // documented worst-of aggregate over resolved dimension statuses rather
    // than the legacy interpretation.dashaActivation.effect or the
    // accumulation-only top-level activationStatus.
    currentDashaEffect:
      aggregateWealthDashaActivationStatus(
        wealthConclusionData?.wealthFinalSynthesis?.dimensions
      ) ?? 'UNAVAILABLE',
    currentTransitEffect: wealth.transitTrigger.effect,
    overallStatus: wealthConclusionData?.overallStatus ?? 'UNAVAILABLE',
    accumulationStatus: wealthConclusionData?.accumulationStatus ?? 'UNAVAILABLE',
    gainsStatus: wealthConclusionData?.gainsStatus ?? 'UNAVAILABLE',
    fortuneStatus: wealthConclusionData?.fortuneStatus ?? 'UNAVAILABLE',
    speculationStatus: wealthConclusionData?.speculationStatus ?? 'UNAVAILABLE',
    dimensions: wealthConclusionData?.dimensions,
    dominantManifestations: wealthConclusionData?.dominantManifestations,
    headline: wealthConclusionData?.headline,
    statement: wealth.conclusion.statement,
    timing: wealthTiming,
    dimensionTiming: deriveWealthDimensionTiming(wealthTiming) as any,
    currentTimingEffect: deriveWealthTimingEffect(wealthTiming),
    manifestationSynthesis: wealthConclusionData?.wealthManifestationSynthesis,
    finalSynthesis: wealthConclusionData?.wealthFinalSynthesis,
    traceCompleteness: wealth.conclusionData?.reasoningTraceGraph?.traceCompleteness,
    ...(wealth.diagnostics ? { diagnostics: wealth.diagnostics } : {}),
    ...(wealth.dataCompleteness && 'evidenceProduction' in wealth.dataCompleteness
      ? { evidenceProduction: wealth.dataCompleteness.evidenceProduction }
      : {}),
    ...(wealthDashaHierarchy ? { dashaHierarchy: wealthDashaHierarchy } : {})
  };

  const viewModel: LifeAnalysisViewModel = {
    status,
    overall,
    strongestDomains,
    domains: domainSummaries,
    sharedTiming,
    conflicts,
    confidence: analysis.confidence,
    completeness,
    evidence,
    why: buildWhyExperience({
      analysis,
      domainInterpretations: [career, wealth]
    }),
    careerWhy: buildCareerWhyExperience({
      analysis,
      domainInterpretations: [career, wealth]
    }),
    wealthWhy: buildWealthWhyExperience({
      analysis,
      domainInterpretations: [career, wealth]
    }),
    careerDetail,
    wealthDetail,
    activeDasha: mappedActiveDasha
  };

  return deepFreeze(viewModel);
}
