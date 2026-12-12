import type { Horoscope, Planet } from '../../types';
import {
  WealthEvidenceFamily,
  type WealthEvidence
} from '../../engine/themeInterpretation/wealthThemeInterpretationTypes';
import {
  createHoroscopeForecastContext
} from '../../core/analysis';
import {
  buildDomainInterpretation,
  createDomainEvidence,
  createNatalPromise,
  createDashaActivation,
  createTransitTrigger,
  createVargaConfirmation,
  createDomainConclusion,
  calculateEvidenceConfidence,
  detectDomainConflicts
} from '../interpretation';
import type {
  DomainEvidence,
  DomainInterpretation,
  DomainStrength,
  VargaRelationship,
  TimingActivationEffect,
  TransitTriggerEffect,
  DomainManifestation,
  NatalPromise,
  DashaActivation,
  TransitTrigger,
  VargaConfirmation
} from '../interpretation';
import type {
  WealthDimension,
  WealthDimensionStatus,
  WealthDimensionInterpretation,
  WealthDataCompleteness,
  WealthTimingActivation,
  WealthPeriodTimingActivation,
  WealthConclusionData,
  WealthEvidenceClassification,
  WealthManifestationMode
} from './wealthTypes';
import {
  buildWealthEvidence,
  classifyWealthEvidence,
  mapWealthRole,
  mapWealthPhase,
  mapWealthSource,
  mapWealthPolarity,
  mapWealthStrength,
  mapWealthPriority,
  mapWealthDimension,
  mapWealthDashaPeriod,
  isWealthTransitEvidence
} from './wealthEvidenceMapper';
import {
  linkWealthEvidence,
  resolveRelatedWealthPromiseEvidenceIds
} from './wealthEvidenceLinker';
import {
  deriveWealthManifestations,
  buildWealthManifestations,
  calculateManifestationConfidence,
  WEALTH_ACCUMULATION_FAMILIES,
  WEALTH_GAINS_FAMILIES,
  WEALTH_FORTUNE_FAMILIES,
  WEALTH_SPECULATION_FAMILIES
} from './wealthManifestations';
import {
  buildWealthConclusion,
  buildWealthConclusionData,
  buildWealthHeadline,
  resolveWealthConclusionStrength,
  calculateDomainStrength,
  calculateVargaStrength,
  buildWealthNatalStatement,
  buildWealthDashaStatement,
  buildWealthTransitStatement,
  buildD2Statement
} from './wealthConclusion';
import { calculateWealthDataCompleteness } from './wealthDataCompleteness';
import { produceWealthDomainEvidence } from './wealthEvidenceProducer';
import { calculateWealthConfidence } from './wealthConfidence';
import { detectWealthConflicts } from './wealthConflicts';
import type {
  DomainReasoningOptions,
  TimingActivationEffect as ReasoningTimingActivationEffect
} from '../reasoning/reasoningTypes';
import {
  assessWealthDashaLordRelationship,
  evaluateWealthReasoningHierarchy
} from './wealthReasoningHierarchy';
import { evaluateWealthPerPlanetDashaFromContext } from '../../engine/themeInterpretation/wealthPerPlanetDasha/wealthPerPlanetDashaAdapter';
import { synthesizeWealthTiming, type WealthTimingSynthesis } from '../timing/careerWealthTiming';
import { synthesizeWealthManifestations } from './manifestation/wealthManifestationSynthesis';
import type { WealthManifestationSynthesis } from './manifestation/wealthManifestationTypes';
import { synthesizeWealthFinal } from '../careerWealth/finalSynthesis/wealthFinalSynthesis';
import type { CareerWealthFinalSynthesis } from '../careerWealth/finalSynthesis/careerWealthFinalSynthesisTypes';
import {
  ReasoningTraceBuilder,
  validateEvidenceNodes,
  validateReasoningTrace,
  mapActivationStatusToEdgeType,
  mapTimingStatusToEdgeType,
  mapDivisionalRelationshipToEdgeType,
  mapManifestationStatusToEdgeType,
  mapPromiseStatusToEdgeType,
  type ReasoningEdgeType,
  type ReasoningTraceGraph,
  buildReasoningTraceCompleteness,
  type ReasoningTraceEvidenceReference
} from '../careerWealth/reasoningTrace';
import { analysisAsOfDate } from '../../core/analysis/analysisTime';
import { evaluateWealthLifecycle } from './wealthLifecycleEngine';

function toDomainTimingActivationEffect(
  effect: ReasoningTimingActivationEffect | null
): TimingActivationEffect {
  switch (effect) {
    case 'ACTIVATES':
    case 'PARTIALLY_ACTIVATES':
    case 'DOES_NOT_ACTIVATE':
    case 'CHALLENGES':
    case 'UNKNOWN':
    case 'INSUFFICIENT_DATA':
      return effect;
    default:
      return 'INSUFFICIENT_DATA';
  }
}

export function interpretWealthV2(
  horoscope: Horoscope,
  options: DomainReasoningOptions
): DomainInterpretation {
  const context = options.context;
  const asOfDate = analysisAsOfDate(context);

  const wealthProduction = produceWealthDomainEvidence({
    horoscope,
    dashaInterpretation: options.temporalState.dashaInterpretation
  });
  const producerDiagnostics = wealthProduction.ruleErrors.map((ruleError) => ({
    code: 'WEALTH_EVIDENCE_RULE_FAILED',
    severity: 'ERROR' as const,
    evidenceFamily: ruleError.evidenceFamily,
    message: `Wealth evidence rule ${ruleError.ruleId} failed: ${ruleError.error}`,
    relatedIds: [ruleError.ruleId]
  }));
  const rawMappedEvidence = buildWealthEvidence(wealthProduction.evidence);
  const evidence = linkWealthEvidence(rawMappedEvidence);

  const supportingEvidence = evidence.filter(
    (item) => item.polarity === 'SUPPORTING'
  );
  const challengingEvidence = evidence.filter(
    (item) => item.polarity === 'CHALLENGING'
  );

  const natalEvidence = evidence.filter((item) => item.phase === 'NATAL_PROMISE');
  const natalSupporting = supportingEvidence.filter((e) => e.phase === 'NATAL_PROMISE');
  const natalChallenging = challengingEvidence.filter((e) => e.phase === 'NATAL_PROMISE');
  const natalPromiseEvidenceIds = natalEvidence.map((item) => item.id).sort();

  // D2 Varga confirmation
  const d2Evidence = evidence.filter((item) => item.source === 'D2');
  const d2Relationship = wealthProduction.d2Relationship;

  // Dasha Timing & Multi-dimension evaluation
  const dashaEvidence = evidence.filter(
    (item) => item.phase === 'DASHA_ACTIVATION' || item.source === 'DASHA'
  );
  const dashaSupporting = dashaEvidence.filter((item) => item.polarity === 'SUPPORTING');
  const dashaChallenging = dashaEvidence.filter((item) => item.polarity === 'CHALLENGING');

  const rawDashaPromiseLinks = dashaEvidence.flatMap((item) =>
    item.relatedEvidenceIds.filter((id) => natalPromiseEvidenceIds.includes(id))
  );
  const dashaPromiseEvidenceIds = Array.from(new Set(rawDashaPromiseLinks)).sort();
  const dashaEffect = evaluateDashaEffect(dashaEvidence, dashaPromiseEvidenceIds);

  const accumulationDasha = evaluateAccumulationDasha(dashaEvidence, evidence);
  const gainsDasha = evaluateGainsDasha(dashaEvidence, evidence);
  const fortuneDasha = evaluateFortuneDasha(dashaEvidence, evidence);
  const speculationDasha = evaluateSpeculationDasha(dashaEvidence, evidence);

  // Per-dimension evaluation
  const dimensions: readonly WealthDimensionInterpretation[] = Object.freeze([
    evaluateWealthDimension('ACCUMULATION', evidence, accumulationDasha),
    evaluateWealthDimension('GAINS', evidence, gainsDasha),
    evaluateWealthDimension('FORTUNE', evidence, fortuneDasha),
    evaluateWealthDimension('SPECULATION', evidence, speculationDasha)
  ]);

  // Transit Trigger evaluation
  const transitEvidence = evidence.filter(
    (item) => item.phase === 'TRANSIT_TRIGGER' || item.source === 'TRANSIT'
  );
  const transitSupporting = transitEvidence.filter((item) => item.polarity === 'SUPPORTING');
  const transitChallenging = transitEvidence.filter((item) => item.polarity === 'CHALLENGING');

  const rawTransitPromiseLinks = transitEvidence.flatMap((item) =>
    item.relatedEvidenceIds.filter((id) => natalPromiseEvidenceIds.includes(id))
  );
  const transitPromiseEvidenceIds = Array.from(new Set(rawTransitPromiseLinks)).sort();
  const transitEffect = evaluateTransitEffect(transitEvidence, transitPromiseEvidenceIds);

  // Conflicts and completeness
  const conflicts = detectWealthConflicts(evidence, d2Relationship, dimensions, transitEvidence)
    .map((conflict) => Object.freeze({
      ...conflict,
      positiveEvidenceIds: Object.freeze([...conflict.positiveEvidenceIds].sort()),
      negativeEvidenceIds: Object.freeze([...conflict.negativeEvidenceIds].sort())
    }));
  const hasVargaConflict = conflicts.some((c) => c.tier === 'PRIMARY_VS_VARGA');
  const hasPrimaryChallenge = conflicts.some((c) => c.tier === 'PRIMARY_VS_PRIMARY');

  const dataCompleteness = applyProducerCompleteness(
    calculateWealthDataCompleteness(evidence),
    wealthProduction
  );
  const natalStrength = calculateDomainStrength(natalSupporting, natalChallenging);

  const natalConfidence = calculateEvidenceConfidence(natalEvidence, {
    dataCompleteness: dataCompleteness.primaryFactors === 'AVAILABLE' ? 'COMPLETE' : (dataCompleteness.primaryFactors === 'PARTIAL' ? 'PARTIAL' : 'INSUFFICIENT'),
    hasPrimaryChallenge,
    hasVargaConflict: false
  });

  const natalPromise = createNatalPromise({
    domain: 'WEALTH',
    strength: natalStrength,
    confidence: natalConfidence,
    statement: buildWealthNatalStatement(supportingEvidence, challengingEvidence),
    evidenceIds: natalPromiseEvidenceIds,
    supportingEvidenceIds: natalSupporting.map((item) => item.id),
    challengingEvidenceIds: natalChallenging.map((item) => item.id).sort()
  });

  const dashaActivation = createDashaActivation({
    domain: 'WEALTH',
    active: dashaEvidence.length > 0,
    effect: dashaEffect,
    strength: calculateDomainStrength(dashaSupporting, dashaChallenging),
    confidence: calculateEvidenceConfidence(dashaEvidence),
    statement: buildWealthDashaStatement(dashaEvidence, dashaEffect),
    evidenceIds: dashaEvidence.map((item) => item.id).sort(),
    activatedPromiseEvidenceIds: dashaPromiseEvidenceIds
  });

  const transitTrigger = createTransitTrigger({
    domain: 'WEALTH',
    active: transitEvidence.length > 0,
    effect: transitEffect,
    strength: calculateDomainStrength(transitSupporting, transitChallenging),
    confidence: calculateEvidenceConfidence(transitEvidence),
    statement: buildWealthTransitStatement(transitEvidence, transitEffect),
    evidenceIds: transitEvidence.map((item) => item.id).sort(),
    triggeredPromiseEvidenceIds: transitPromiseEvidenceIds
  });

  const vargaConfirmations: readonly VargaConfirmation[] = d2Evidence.length > 0
    ? [
      createVargaConfirmation({
        domain: 'WEALTH',
        varga: 'D2',
        relationship: d2Relationship,
        strength: calculateVargaStrength(evidence, 'D2'),
        confidence: calculateEvidenceConfidence(d2Evidence),
        statement: buildD2Statement(d2Evidence, d2Relationship),
        evidenceIds: d2Evidence.map((item) => item.id).sort()
      })
    ]
    : [];

  // Multi-period timing (MD / AD / PD)
  const activeDashaReport = options.temporalState.dashaInterpretation;
  const currentDasha = activeDashaReport?.current;

  // Each flag guarantees only that the corresponding period level has a resolved planet.
  const mdTimingAvailable = Boolean(currentDasha?.mahadasha?.planet);
  const adTimingAvailable = Boolean(currentDasha?.antardasha?.planet);
  const pdTimingAvailable = Boolean(currentDasha?.pratyantardasha?.planet);
  // COMPLETE means the natal-producer dataset was fully evaluated. PARTIAL/INSUFFICIENT are not
  // treated as an authoritative zero-promise reference set because an absent promise is ambiguous.
  const referenceDatasetAvailable = wealthProduction.referenceDatasetAvailable;

  const mdPlanet = currentDasha?.mahadasha?.planet;
  const adPlanet = currentDasha?.antardasha?.planet;
  const pdPlanet = currentDasha?.pratyantardasha?.planet;

  const mdPeriodTiming = evaluateWealthPeriodTimingActivation(
    'MD',
    dashaEvidence,
    evidence,
    natalPromiseEvidenceIds,
    referenceDatasetAvailable,
    mdTimingAvailable,
    mdPlanet
  );
  const adPeriodTiming = evaluateWealthPeriodTimingActivation(
    'AD',
    dashaEvidence,
    evidence,
    natalPromiseEvidenceIds,
    referenceDatasetAvailable,
    adTimingAvailable,
    adPlanet
  );
  const pdPeriodTiming = evaluateWealthPeriodTimingActivation(
    'PD',
    dashaEvidence,
    evidence,
    natalPromiseEvidenceIds,
    referenceDatasetAvailable,
    pdTimingAvailable,
    pdPlanet
  );

  const periodTimingActivations: readonly WealthPeriodTimingActivation[] = Object.freeze([
    Object.freeze({
      ...mdPeriodTiming,
      ...(currentDasha?.mahadasha
        ? { interval: Object.freeze({ start: currentDasha.mahadasha.start, end: currentDasha.mahadasha.end }) }
        : {})
    }),
    Object.freeze({
      ...adPeriodTiming,
      ...(currentDasha?.antardasha
        ? { interval: Object.freeze({ start: currentDasha.antardasha.start, end: currentDasha.antardasha.end }) }
        : {})
    }),
    Object.freeze({
      ...pdPeriodTiming,
      ...(currentDasha?.pratyantardasha
        ? { interval: Object.freeze({ start: currentDasha.pratyantardasha.start, end: currentDasha.pratyantardasha.end }) }
        : {})
    })
  ]);

  const perPlanetDashaEvaluation = evaluateWealthPerPlanetDashaFromContext(
    Object.freeze({
      horoscope,
      ...(activeDashaReport ? { dashaInterpretation: activeDashaReport } : {})
    }),
    wealthProduction.evidence.flatMap(item =>
      item.ruleId === 'WEALTH_DASHA_TIMING_001' && item.timingEvidence
        ? [{ ...item.timingEvidence, evidenceId: item.id }]
        : []
    )
  );
  const perPlanetDashaAssessments = perPlanetDashaEvaluation.assessments;
  const relationshipEvaluation = assessWealthDashaLordRelationship(
    horoscope,
    perPlanetDashaAssessments
  );

  // CW-01 reasoning hierarchy is the authoritative production reasoning path.
  // Canonical Wealth Dasha assessments are passed independently; legacy timing
  // activations remain in their separate compatibility output above.
  const cw01Result = evaluateWealthReasoningHierarchy({
    evidence,
    perPlanetDashaAssessments,
    relationshipAssessment: relationshipEvaluation.assessment,
    dashaDiagnostics: [
      ...perPlanetDashaEvaluation.diagnostics,
      ...relationshipEvaluation.diagnostics
    ],
    transitEvidence,
    rawConflicts: conflicts
  });

  const accumulationStatus = mapDomainStrengthToWealthStatus(cw01Result.dimensionResults.ACCUMULATION.natalStrength);
  const gainsStatus = mapDomainStrengthToWealthStatus(cw01Result.dimensionResults.GAINS.natalStrength);
  const fortuneStatus = mapDomainStrengthToWealthStatus(cw01Result.dimensionResults.FORTUNE.natalStrength);
  const speculationStatus = mapDomainStrengthToWealthStatus(cw01Result.dimensionResults.SPECULATION.natalStrength);
  const overallStatus = mapDomainStrengthToWealthStatus(cw01Result.finalStrength);

  // Supporting IDs retain CW-01's engine ordering; unlike evidence-ID sets, their order is intentional.
  const dimInterpretations: readonly WealthDimensionInterpretation[] = Object.freeze([
    {
      dimension: 'ACCUMULATION',
      status: accumulationStatus,
      supportingEvidenceIds: cw01Result.dimensionResults.ACCUMULATION.evidenceIds,
      ...attributeChallengingEvidence(evidence, 'ACCUMULATION'),
      dashaEffect: toDomainTimingActivationEffect(cw01Result.dimensionResults.ACCUMULATION.timingEffect)
    },
    {
      dimension: 'GAINS',
      status: gainsStatus,
      supportingEvidenceIds: cw01Result.dimensionResults.GAINS.evidenceIds,
      ...attributeChallengingEvidence(evidence, 'GAINS'),
      dashaEffect: toDomainTimingActivationEffect(cw01Result.dimensionResults.GAINS.timingEffect)
    },
    {
      dimension: 'FORTUNE',
      status: fortuneStatus,
      supportingEvidenceIds: cw01Result.dimensionResults.FORTUNE.evidenceIds,
      ...attributeChallengingEvidence(evidence, 'FORTUNE'),
      dashaEffect: toDomainTimingActivationEffect(cw01Result.dimensionResults.FORTUNE.timingEffect)
    },
    {
      dimension: 'SPECULATION',
      status: speculationStatus,
      supportingEvidenceIds: cw01Result.dimensionResults.SPECULATION.evidenceIds,
      ...attributeChallengingEvidence(evidence, 'SPECULATION'),
      dashaEffect: toDomainTimingActivationEffect(cw01Result.dimensionResults.SPECULATION.timingEffect)
    }
  ]);

  const conclusionData = buildWealthConclusionData({
    overallStatus,
    dimensions: dimInterpretations,
    d2Relationship,
    manifestations: cw01Result.manifestations,
    conflicts,
    evidence,
    periodTimingActivations,
    supportingSourceIds: cw01Result.supportingSourceIds,
    challengingSourceIds: cw01Result.challengingSourceIds
  });

  const conclusion = createDomainConclusion({
    domain: 'WEALTH',
    strength: cw01Result.finalStrength,
    confidence: calculateEvidenceConfidence(evidence, {
      dataCompleteness: dataCompleteness.primaryFactors === 'AVAILABLE' ? 'COMPLETE' : (dataCompleteness.primaryFactors === 'PARTIAL' ? 'PARTIAL' : 'INSUFFICIENT'),
      hasVargaConflict,
      hasPrimaryChallenge
    }),
    statement: buildWealthConclusion(
      natalPromise,
      dashaActivation,
      transitTrigger,
      undefined,
      {
        vargaConfirmations,
        conclusionData
      }
    ),
    primaryEvidenceIds: [...cw01Result.primaryEvidenceIds].sort(),
    // CW-01 ordering carries domain meaning; do not canonicalize these supporting arrays.
    supportingEvidenceIds: cw01Result.supportingEvidenceIds,
    challengingEvidenceIds: [...cw01Result.challengingEvidenceIds].sort(),
    unresolvedQuestions: [],
    primarySourceIds: [...cw01Result.primarySourceIds].sort(),
    supportingSourceIds: cw01Result.supportingSourceIds,
    challengingSourceIds: [...cw01Result.challengingSourceIds].sort(),
    unresolvedSourceIds: [...cw01Result.unresolvedSourceIds].sort()
  });

  const timingActivations = Object.freeze([
    { dimension: 'ACCUMULATION' as WealthDimension, effect: toDomainTimingActivationEffect(cw01Result.dimensionResults.ACCUMULATION.timingEffect) },
    { dimension: 'GAINS' as WealthDimension, effect: toDomainTimingActivationEffect(cw01Result.dimensionResults.GAINS.timingEffect) },
    { dimension: 'FORTUNE' as WealthDimension, effect: toDomainTimingActivationEffect(cw01Result.dimensionResults.FORTUNE.timingEffect) },
    { dimension: 'SPECULATION' as WealthDimension, effect: toDomainTimingActivationEffect(cw01Result.dimensionResults.SPECULATION.timingEffect) }
  ]);

  const natalPromises: Partial<Record<WealthDimension, DomainStrength>> = {
    ACCUMULATION: cw01Result.dimensionResults.ACCUMULATION.natalStrength,
    GAINS: cw01Result.dimensionResults.GAINS.natalStrength,
    FORTUNE: cw01Result.dimensionResults.FORTUNE.natalStrength,
    SPECULATION: cw01Result.dimensionResults.SPECULATION.natalStrength
  };

  let wealthTimingSynthesis: WealthTimingSynthesis;
  const forecastContext = asOfDate && !isNaN(asOfDate.getTime())
    ? createHoroscopeForecastContext(horoscope, asOfDate)
    : undefined;
  const timingUnavailableReason = forecastContext && !forecastContext.ok
    ? `Timing calculation unavailable: future Dasha context could not be resolved (${forecastContext.error}).`
    : 'Timing calculation unavailable: asOf date not provided.';
  if (forecastContext?.ok) {
    const mapActivationToEffect = (eff: string): 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA' => {
      if (eff === 'ACTIVATES' || eff === 'PARTIALLY_ACTIVATES') return 'SUPPORTS';
      if (eff === 'CHALLENGES') return 'CHALLENGES';
      if (eff === 'MODIFIES') return 'MIXED';
      return 'NEUTRAL';
    };
    const dashaEffects: Partial<Record<WealthDimension, 'SUPPORTS' | 'CHALLENGES' | 'MIXED' | 'NEUTRAL' | 'INSUFFICIENT_DATA'>> = {
      ACCUMULATION: mapActivationToEffect(accumulationDasha),
      GAINS: mapActivationToEffect(gainsDasha),
      FORTUNE: mapActivationToEffect(fortuneDasha),
      SPECULATION: mapActivationToEffect(speculationDasha)
    };
    wealthTimingSynthesis = synthesizeWealthTiming(horoscope, forecastContext.value, natalPromises, dashaEffects);
  } else {
    wealthTimingSynthesis = Object.freeze({
      dimensions: {
        ACCUMULATION: Object.freeze({
          dimension: 'ACCUMULATION',
          natalPromise: natalPromises.ACCUMULATION ?? 'UNDETERMINED',
          dashaEffect: 'INSUFFICIENT_DATA',
          transitEffect: 'INSUFFICIENT_DATA',
          overallEffect: 'INSUFFICIENT_DATA',
          confidence: 0.5,
          factors: Object.freeze([]),
          summary: timingUnavailableReason
        }),
        GAINS: Object.freeze({
          dimension: 'GAINS',
          natalPromise: natalPromises.GAINS ?? 'UNDETERMINED',
          dashaEffect: 'INSUFFICIENT_DATA',
          transitEffect: 'INSUFFICIENT_DATA',
          overallEffect: 'INSUFFICIENT_DATA',
          confidence: 0.5,
          factors: Object.freeze([]),
          summary: timingUnavailableReason
        }),
        FORTUNE: Object.freeze({
          dimension: 'FORTUNE',
          natalPromise: natalPromises.FORTUNE ?? 'UNDETERMINED',
          dashaEffect: 'INSUFFICIENT_DATA',
          transitEffect: 'INSUFFICIENT_DATA',
          overallEffect: 'INSUFFICIENT_DATA',
          confidence: 0.5,
          factors: Object.freeze([]),
          summary: timingUnavailableReason
        }),
        SPECULATION: Object.freeze({
          dimension: 'SPECULATION',
          natalPromise: natalPromises.SPECULATION ?? 'UNDETERMINED',
          dashaEffect: 'INSUFFICIENT_DATA',
          transitEffect: 'INSUFFICIENT_DATA',
          overallEffect: 'INSUFFICIENT_DATA',
          confidence: 0.5,
          factors: Object.freeze([]),
          summary: timingUnavailableReason
        })
      },
      overallSummary: timingUnavailableReason
    });
  }

  const wealthManifestationSynthesis = synthesizeWealthManifestations(
    evidence,
    wealthTimingSynthesis,
    d2Relationship
  );

  const wealthFinalSynthesis = synthesizeWealthFinal({
    natalPromise: natalPromises,
    timingSynthesis: wealthTimingSynthesis,
    manifestationSynthesis: wealthManifestationSynthesis,
    d2Synthesis: d2Evidence,
    d2Relationship,
    natalEvidenceIds: natalPromiseEvidenceIds,
    natalRuleIds: natalEvidence.map((e) => e.ruleId ?? e.id).filter(Boolean),
    evidence,
    producerDiagnostics
  });

  // INVARIANT & ARCHITECTURAL CONTRACT:
  // (a) Traceability vs. Natal Scoring Non-Double-Counting Invariant:
  //     These DASHA-sourced evidence items are injected into `mergedEvidence` for traceability and auditability only.
  //     The manifestation resolver (synthesizeWealthManifestations) explicitly excludes
  //     items with `source === 'DASHA'` from natal scoring and reads dasha contributions directly from the
  //     separate `wealthTimingSynthesis` parameter, guaranteeing zero double-counting of dasha influences.
  const dashaFactorsEvidence: readonly DomainEvidence[] = currentDasha ? (() => {
    const factors: DomainEvidence[] = [];
    const periods: Array<{ level: 'MD' | 'AD' | 'PD'; planet?: Planet; periodTiming?: WealthPeriodTimingActivation }> = [
      { level: 'MD', planet: mdPlanet, periodTiming: mdPeriodTiming },
      { level: 'AD', planet: adPlanet, periodTiming: adPeriodTiming },
      { level: 'PD', planet: pdPlanet, periodTiming: pdPeriodTiming }
    ];

    for (const p of periods) {
      if (!p.planet) continue;
      const effect = p.periodTiming?.effect ?? 'ACTIVATES';
      const polarity = effect === 'CHALLENGES' ? 'CHALLENGING' : effect === 'ACTIVATES' || effect === 'PARTIALLY_ACTIVATES' ? 'SUPPORTING' : 'NEUTRAL';
      const priority = p.level === 'MD' ? 90 : p.level === 'AD' ? 60 : 30;

      factors.push(
        createDomainEvidence({
          id: `WEALTH_DASHA_${p.level}_${p.planet}`,
          sourceType: 'DASHA',
          domain: 'WEALTH',
          role: 'MODIFIER',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: p.periodTiming?.statement || `Active ${p.level} period lord ${p.planet} activates natal wealth potential.`,
          polarity,
          strength: p.level === 'MD' ? 'STRONG' : 'MODERATE',
          priority,
          ruleId: `WEALTH_DASHA_TIMING_001:${p.level}:${p.planet}`,
          relatedEvidenceIds: p.periodTiming?.activatedPromiseEvidenceIds ?? [],
          timing: { period: p.level, planet: p.planet },
          evidenceFamily: 'DASHA'
        })
      );
    }
    return Object.freeze(factors);
  })() : Object.freeze([]);

  const mergedEvidence = Object.freeze([...evidence, ...dashaFactorsEvidence]);

  // C04 is a downstream consumer of existing Wealth evidence/activation and CW-05.
  // Its output is stored separately; it does not alter the canonical CW-05 synthesis.
  const wealthLifecycle = evaluateWealthLifecycle({
    evidence: mergedEvidence,
    periodTimingActivations,
    cw05: wealthFinalSynthesis.domain === 'WEALTH'
      ? { ...wealthFinalSynthesis, domain: 'WEALTH' }
      : undefined,
    // Financial facts are deliberately not sourced from horoscope interpretation.
  });

  const reasoningTraceGraph = buildWealthReasoningTraceGraph({
    evidence: mergedEvidence,
    overallStatus,
    wealthTimingSynthesis,
    d2Relationship,
    wealthManifestationSynthesis,
    wealthFinalSynthesis,
    synthesisRuleId: 'CW-05-WEALTH-SYNTHESIS',
    synthesisEvidenceReferences: wealthFinalSynthesis.evidenceIds.map((id): ReasoningTraceEvidenceReference => ({ id, namespace: 'OCCURRENCE' }))
  });

  return buildDomainInterpretation({
    domain: 'WEALTH',
    evidence: mergedEvidence,
    natalPromise,
    dashaActivation,
    transitTrigger,
    vargaConfirmations,
    manifestations: cw01Result.manifestations,
    conflicts,
    ...(producerDiagnostics.length > 0 ? { diagnostics: producerDiagnostics } : {}),
    conclusion,
    timingActivations,
    periodTimingActivations,
    dataCompleteness,
    conclusionData: {
      ...conclusionData,
      currentActivation: cw01Result.currentActivation,
      currentPressure: cw01Result.currentPressure,
      dashaDiagnostics: cw01Result.dashaDiagnostics,
      wealthTimingSynthesis,
      wealthManifestationSynthesis,
      wealthFinalSynthesis,
      wealthLifecycle,
      reasoningTraceGraph
    },
    reasoningTrace: cw01Result.reasoningTrace,
    reasoningVersion: 'CW-01'
  }, {
    asOf: context.asOf
  });
}

// These four structural families establish the core accumulation and gains reference set.
const REQUIRED_WEALTH_EVIDENCE_FAMILIES: ReadonlySet<WealthEvidenceFamily> = new Set([
  WealthEvidenceFamily.SECOND_HOUSE,
  WealthEvidenceFamily.SECOND_LORD,
  WealthEvidenceFamily.ELEVENTH_HOUSE,
  WealthEvidenceFamily.ELEVENTH_LORD
]);

function applyProducerCompleteness(
  completeness: WealthDataCompleteness,
  production: ReturnType<typeof produceWealthDomainEvidence>
): WealthDataCompleteness {
  if (production.ruleErrors.length === 0) return completeness;

  const requiredFamilyFailed = production.ruleErrors.some((error) =>
    REQUIRED_WEALTH_EVIDENCE_FAMILIES.has(error.evidenceFamily)
  );
  const referenceUnavailableWithErrors =
    !production.referenceDatasetAvailable && production.ruleErrors.length > 0;
  if (!requiredFamilyFailed && !referenceUnavailableWithErrors) return completeness;

  return Object.freeze({
    ...completeness,
    primaryFactors: completeness.primaryFactors === 'AVAILABLE'
      ? 'PARTIAL'
      : completeness.primaryFactors,
    evidenceProduction: referenceUnavailableWithErrors ? 'INSUFFICIENT' : 'PARTIAL'
  });
}

export function buildWealthReasoningTraceGraph(params: {
  readonly evidence: readonly DomainEvidence[];
  readonly overallStatus?: WealthDimensionStatus | string;
  readonly wealthTimingSynthesis?: WealthTimingSynthesis;
  readonly d2Relationship?: VargaRelationship;
  readonly wealthManifestationSynthesis?: WealthManifestationSynthesis;
  readonly synthesisRuleId?: string;
  readonly synthesisEvidenceReferences?: readonly ReasoningTraceEvidenceReference[];
  readonly wealthFinalSynthesis: CareerWealthFinalSynthesis;
}): ReasoningTraceGraph {
  const traceBuilder = new ReasoningTraceBuilder('WEALTH');
  const natalNodeId = traceBuilder.addConclusionNode({
    axis: 'NATAL',
    subjectKey: 'NATAL_PROMISE',
    label: `Natal Wealth Promise: ${params.wealthFinalSynthesis.promiseStatus ?? params.overallStatus ?? 'UNKNOWN'}`
  });
  const dashaNodeId = traceBuilder.addConclusionNode({
    axis: 'DASHA',
    subjectKey: 'DASHA_ACTIVATION',
    label: `Wealth Dasha Activation: ${params.wealthFinalSynthesis.activationStatus ?? 'UNKNOWN'}`
  });
  const timingNodeId = traceBuilder.addConclusionNode({
    axis: 'TIMING',
    subjectKey: 'TIMING_TRIGGER',
    label: `Wealth Timing Trigger: ${params.wealthFinalSynthesis.timingStatus ?? 'UNKNOWN'}`
  });
  const divisionalNodeId = traceBuilder.addConclusionNode({
    axis: 'DIVISIONAL',
    subjectKey: 'D2_CONFIRMATION',
    label: `D2 Relationship: ${params.wealthFinalSynthesis.divisionalStatus ?? params.d2Relationship ?? 'NEUTRAL'}`
  });
  const manifestationNodeId = traceBuilder.addConclusionNode({
    type: 'MANIFESTATION',
    axis: 'MANIFESTATION',
    subjectKey: 'WEALTH_MANIFESTATION',
    label: `Wealth Manifestations: ${params.wealthFinalSynthesis.manifestationStatus ?? (params.wealthManifestationSynthesis ? 'Synthesized' : 'None')}`
  });
  const finalNodeId = traceBuilder.addConclusionNode({
    type: 'SYNTHESIS',
    axis: 'FINAL',
    subjectKey: 'FINAL_SYNTHESIS',
    label: `Wealth Final Status: ${params.wealthFinalSynthesis.finalStatus} (${params.wealthFinalSynthesis.confidence})`
  });

  for (const e of params.evidence) {
    if (e.provenance) {
      const evNodeId = traceBuilder.addEvidenceNode({
        provenance: e.provenance,
        label: e.statement,
        subjectKey: e.provenance.ruleId,
        occurrenceId: e.id,
        identityKey: e.identityKey
      });
      const targetNodeId =
        e.provenance.axis === 'NATAL'
          ? natalNodeId
          : e.provenance.axis === 'DASHA'
            ? dashaNodeId
            : e.provenance.axis === 'TIMING'
              ? timingNodeId
              : e.provenance.axis === 'DIVISIONAL'
                ? divisionalNodeId
                : e.provenance.axis === 'MANIFESTATION'
                  ? manifestationNodeId
                  : natalNodeId;

      let edgeType: ReasoningEdgeType | undefined;
      if (e.provenance.effect === 'CHALLENGE') {
        edgeType = 'CHALLENGES';
      } else if (e.provenance.effect === 'SUPPORT') {
        if (e.provenance.axis === 'DASHA' || e.provenance.axis === 'TIMING') {
          edgeType = 'ACTIVATES';
        } else if (e.provenance.axis === 'DIVISIONAL') {
          edgeType = 'CONFIRMS';
        } else if (e.provenance.axis === 'MANIFESTATION') {
          edgeType = 'MANIFESTS';
        } else {
          edgeType = 'SUPPORTS';
        }
      } else if (e.provenance.effect === 'MIXED') {
        // MIXED evidence doesn't create a single directional edge
        // It represents conflicting influences that are tracked separately
        edgeType = undefined;
      }

      if (edgeType) {
        traceBuilder.addEdge({
          fromNodeId: evNodeId,
          toNodeId: targetNodeId,
          type: edgeType,
          explanation: `${e.provenance.ruleId} ${edgeType.toLowerCase()} ${e.provenance.axis.toLowerCase()} conclusion`
        });
      }
    }
  }

  // Natal -> Final: derived from params.wealthFinalSynthesis.promiseStatus
  const natalEdgeType = mapPromiseStatusToEdgeType(params.wealthFinalSynthesis.promiseStatus);
  if (natalEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: natalNodeId,
      toNodeId: finalNodeId,
      type: natalEdgeType,
      explanation: `Natal promise foundation ${natalEdgeType.toLowerCase()} final wealth synthesis`
    });
  }

  // Dasha -> Final: derived from params.wealthFinalSynthesis.activationStatus
  const dashaEdgeType = mapActivationStatusToEdgeType(params.wealthFinalSynthesis.activationStatus);
  if (dashaEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: dashaNodeId,
      toNodeId: finalNodeId,
      type: dashaEdgeType,
      explanation: `Wealth dasha activation ${dashaEdgeType.toLowerCase()} final wealth synthesis`
    });
  }

  // Timing -> Final: derived from params.wealthFinalSynthesis.timingStatus
  const timingEdgeType = mapTimingStatusToEdgeType(params.wealthFinalSynthesis.timingStatus);
  if (timingEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: timingNodeId,
      toNodeId: finalNodeId,
      type: timingEdgeType,
      explanation: `Wealth timing trigger ${timingEdgeType.toLowerCase()} final wealth synthesis`
    });
  }

  // Divisional -> Final: derived from params.wealthFinalSynthesis.divisionalStatus
  const d2EdgeType = mapDivisionalRelationshipToEdgeType(params.wealthFinalSynthesis.divisionalStatus);
  if (d2EdgeType) {
    traceBuilder.addEdge({
      fromNodeId: divisionalNodeId,
      toNodeId: finalNodeId,
      type: d2EdgeType,
      explanation: `D2 varga confirmation ${d2EdgeType.toLowerCase()} final wealth synthesis`
    });
  }

  // Manifestation -> Final: derived from params.wealthFinalSynthesis.manifestationStatus
  const manifestationEdgeType = mapManifestationStatusToEdgeType(params.wealthFinalSynthesis.manifestationStatus);
  if (manifestationEdgeType) {
    traceBuilder.addEdge({
      fromNodeId: manifestationNodeId,
      toNodeId: finalNodeId,
      type: manifestationEdgeType,
      explanation: 'Synthesized wealth manifestations qualify final wealth outcome'
    });
  }

  const graph = traceBuilder.build();
  validateReasoningTrace(graph);
  validateEvidenceNodes(graph, new Set(params.evidence.map(e => e.id)));
  if (!params.synthesisRuleId || !params.synthesisEvidenceReferences) return graph;
  return Object.freeze({
    ...graph,
    traceCompleteness: buildReasoningTraceCompleteness({
      domain: 'WEALTH',
      conclusionNodeId: finalNodeId,
      synthesisRuleId: params.synthesisRuleId,
      synthesisEvidenceReferences: params.synthesisEvidenceReferences,
      evidence: params.evidence
    })
  });
}

/**
 * D2 relationship resolution is deliberately disabled until independent calculation
 * and interpretation validation gates are approved. Evidence declarations are retained
 * for diagnostics but cannot produce a canonical relationship.
 */
export function evaluateD2Relationship(
  _natalEvidence?: readonly DomainEvidence[],
  _d2Evidence?: readonly DomainEvidence[],
  _relatedNatalEvidenceIds?: readonly string[],
  _rawEvidence?: readonly WealthEvidence[],
  _legacyStatus?: string
): VargaRelationship {
  return 'UNAVAILABLE';
}

export function evaluateWealthTiming(
  timingEvidence: readonly DomainEvidence[],
  relevantFamilies: readonly WealthEvidenceFamily[],
  allEvidence?: readonly DomainEvidence[]
): TimingActivationEffect {
  if (timingEvidence.length === 0) {
    return 'INSUFFICIENT_DATA';
  }

  const relevant = timingEvidence.filter((item) => {
    if (
      item.evidenceFamily &&
      relevantFamilies.includes(item.evidenceFamily as WealthEvidenceFamily)
    ) {
      return true;
    }
    if (allEvidence && item.relatedEvidenceIds.length > 0) {
      const linkedItems = allEvidence.filter((e) =>
        item.relatedEvidenceIds.includes(e.id)
      );
      if (
        linkedItems.some(
          (e) =>
            e.evidenceFamily &&
            relevantFamilies.includes(e.evidenceFamily as WealthEvidenceFamily)
        )
      ) {
        return true;
      }
      if (
        relevantFamilies.includes(WealthEvidenceFamily.SECOND_HOUSE) &&
        linkedItems.some((e) => e.dimension === 'ACCUMULATION')
      ) {
        return true;
      }
      if (
        relevantFamilies.includes(WealthEvidenceFamily.ELEVENTH_HOUSE) &&
        linkedItems.some((e) => e.dimension === 'GAINS')
      ) {
        return true;
      }
      if (
        relevantFamilies.includes(WealthEvidenceFamily.NINTH_HOUSE) &&
        linkedItems.some((e) => e.dimension === 'FORTUNE')
      ) {
        return true;
      }
      if (
        relevantFamilies.includes(WealthEvidenceFamily.FIFTH_HOUSE) &&
        linkedItems.some((e) => e.dimension === 'SPECULATION')
      ) {
        return true;
      }
    }
    return false;
  });

  if (relevant.length === 0) {
    return 'DOES_NOT_ACTIVATE';
  }

  const supporting = relevant.filter((item) => item.polarity === 'SUPPORTING');
  const challenging = relevant.filter((item) => item.polarity === 'CHALLENGING');

  if (supporting.length > 0 && challenging.length > 0) {
    return 'PARTIALLY_ACTIVATES';
  }
  if (supporting.length > 0) {
    return 'ACTIVATES';
  }
  if (challenging.length > 0) {
    return 'CHALLENGES';
  }

  return 'DOES_NOT_ACTIVATE';
}

export function evaluateAccumulationDasha(
  timingEvidence: readonly DomainEvidence[],
  allEvidence?: readonly DomainEvidence[]
): TimingActivationEffect {
  return evaluateWealthTiming(
    timingEvidence,
    [WealthEvidenceFamily.SECOND_HOUSE, WealthEvidenceFamily.SECOND_LORD],
    allEvidence
  );
}

export function evaluateGainsDasha(
  timingEvidence: readonly DomainEvidence[],
  allEvidence?: readonly DomainEvidence[]
): TimingActivationEffect {
  return evaluateWealthTiming(
    timingEvidence,
    [WealthEvidenceFamily.ELEVENTH_HOUSE, WealthEvidenceFamily.ELEVENTH_LORD],
    allEvidence
  );
}

export function evaluateFortuneDasha(
  timingEvidence: readonly DomainEvidence[],
  allEvidence?: readonly DomainEvidence[]
): TimingActivationEffect {
  return evaluateWealthTiming(
    timingEvidence,
    [
      WealthEvidenceFamily.NINTH_HOUSE,
      WealthEvidenceFamily.NINTH_LORD,
      WealthEvidenceFamily.JUPITER
    ],
    allEvidence
  );
}

export function evaluateSpeculationDasha(
  timingEvidence: readonly DomainEvidence[],
  allEvidence?: readonly DomainEvidence[]
): TimingActivationEffect {
  return evaluateWealthTiming(
    timingEvidence,
    [WealthEvidenceFamily.FIFTH_HOUSE, WealthEvidenceFamily.FIFTH_LORD],
    allEvidence
  );
}

export function resolveDimensionStatus(
  supporting: readonly DomainEvidence[],
  challenging: readonly DomainEvidence[]
): WealthDimensionStatus {
  if (supporting.length === 0 && challenging.length === 0) {
    return 'INSUFFICIENT_DATA';
  }

  if (supporting.length > 0 && challenging.length === 0) {
    return supporting.some(
      (item) => item.strength === 'STRONG' || item.strength === 'VERY_STRONG'
    )
      ? 'STRONGLY_SUPPORTED'
      : 'SUPPORTED';
  }

  if (supporting.length === 0 && challenging.length > 0) {
    return 'CHALLENGED';
  }

  return 'MIXED';
}

function isWealthDimension(value: unknown): value is WealthDimension {
  return value === 'ACCUMULATION' ||
    value === 'GAINS' ||
    value === 'FORTUNE' ||
    value === 'SPECULATION';
}

function attributeChallengingEvidence(
  evidence: readonly DomainEvidence[],
  dimension: WealthDimension
): Pick<WealthDimensionInterpretation, 'challengingEvidenceIds' | 'challengingEvidenceAttribution'> {
  const attributedIds = new Set<string>();
  let hasUnattributedChallenge = false;

  for (const item of evidence) {
    if (item.polarity !== 'CHALLENGING') continue;

    const evidenceId = item.id?.trim();
    if (!evidenceId || !isWealthDimension(item.dimension)) {
      hasUnattributedChallenge = true;
      continue;
    }

    if (item.dimension === dimension) {
      attributedIds.add(evidenceId);
    }
  }

  const challengingEvidenceIds = Object.freeze([...attributedIds].sort());
  return {
    challengingEvidenceIds,
    challengingEvidenceAttribution: hasUnattributedChallenge
      ? challengingEvidenceIds.length > 0 ? 'PARTIAL' : 'UNAVAILABLE'
      : 'AVAILABLE'
  };
}

export function evaluateWealthDimension(
  dimension: WealthDimension,
  evidence: readonly DomainEvidence[],
  dashaEffect: TimingActivationEffect
): WealthDimensionInterpretation {
  const supporting = evidence.filter(
    (item) => item.dimension === dimension && item.polarity === 'SUPPORTING'
  );

  const challenging = evidence.filter(
    (item) => item.dimension === dimension && item.polarity === 'CHALLENGING'
  );

  const status = resolveDimensionStatus(supporting, challenging);
  const challengeAttribution = attributeChallengingEvidence(evidence, dimension);

  return Object.freeze({
    dimension,
    status,
    supportingEvidenceIds: Object.freeze(supporting.map((item) => item.id)),
    ...challengeAttribution,
    dashaEffect
  });
}

export function mapDomainStrengthToWealthStatus(
  strength: DomainStrength
): WealthDimensionStatus {
  switch (strength) {
    case 'VERY_STRONG':
      return 'STRONGLY_SUPPORTED';
    case 'STRONG':
      return 'STRONGLY_SUPPORTED';
    case 'MODERATE':
      return 'SUPPORTED';
    case 'MIXED':
      return 'MIXED';
    case 'WEAK':
      return 'CHALLENGED';
    case 'VERY_WEAK':
      return 'CHALLENGED';
    case 'UNDETERMINED':
      return 'INSUFFICIENT_DATA';
    default:
      // Exhaustive switch - this should never happen if DomainStrength is properly typed
      const _exhaustive: never = strength;
      return 'INSUFFICIENT_DATA';
  }
}

/**
 * Aggregates dimensional statuses with ACCUMULATION and GAINS as the core promise dimensions.
 * The CW-01 production path separately resolves the full evidence hierarchy; both paths map an
 * all-insufficient/no-evidence result to INSUFFICIENT_DATA rather than treating it as mixed.
 */
export function resolveOverallWealthStatus(
  dimensions: readonly WealthDimensionInterpretation[]
): WealthDimensionStatus {
  const getDim = (dimName: WealthDimension): WealthDimensionInterpretation | undefined =>
    dimensions.find((d) => d.dimension === dimName);

  const accumulation = getDim('ACCUMULATION');
  const gains = getDim('GAINS');
  const fortune = getDim('FORTUNE');
  const speculation = getDim('SPECULATION');

  const isStrong = (dim?: WealthDimensionInterpretation): boolean =>
    dim?.status === 'STRONGLY_SUPPORTED';

  const isSupported = (dim?: WealthDimensionInterpretation): boolean =>
    dim?.status === 'SUPPORTED' || dim?.status === 'STRONGLY_SUPPORTED';

  const isChallenged = (dim?: WealthDimensionInterpretation): boolean =>
    dim?.status === 'CHALLENGED';

  if (dimensions.length === 0 || dimensions.every((dimension) => dimension.status === 'INSUFFICIENT_DATA')) {
    return 'INSUFFICIENT_DATA';
  }

  if (isStrong(accumulation) && isStrong(gains)) {
    return 'STRONGLY_SUPPORTED';
  }

  if (isSupported(accumulation) || isSupported(gains) || isStrong(fortune)) {
    return 'SUPPORTED';
  }

  if (isChallenged(accumulation) && isChallenged(gains)) {
    return 'CHALLENGED';
  }

  return 'MIXED';
}

export function evaluateDashaEffect(
  dashaEvidence: readonly DomainEvidence[],
  activatedPromiseEvidenceIds?: readonly string[]
): TimingActivationEffect {
  if (dashaEvidence.length === 0) {
    return 'INSUFFICIENT_DATA';
  }
  const linkedPromiseIds = activatedPromiseEvidenceIds
    ? new Set(activatedPromiseEvidenceIds)
    : new Set(dashaEvidence.flatMap((e) => e.relatedEvidenceIds));

  if (linkedPromiseIds.size === 0) {
    return 'UNKNOWN';
  }

  const hasSupport = dashaEvidence.some((e) => e.polarity === 'SUPPORTING');
  const hasChallenge = dashaEvidence.some((e) => e.polarity === 'CHALLENGING');

  if (hasSupport && !hasChallenge) {
    return 'ACTIVATES';
  }
  if (hasSupport && hasChallenge) {
    return 'PARTIALLY_ACTIVATES';
  }
  if (hasChallenge && !hasSupport) {
    return 'CHALLENGES';
  }
  return 'ACTIVATES';
}

export function evaluateTransitEffect(
  transitEvidence: readonly DomainEvidence[],
  triggeredPromiseEvidenceIds?: readonly string[]
): TransitTriggerEffect {
  if (transitEvidence.length === 0) {
    return 'NO_MATERIAL_TRIGGER';
  }
  const linkedPromiseIds = triggeredPromiseEvidenceIds
    ? new Set(triggeredPromiseEvidenceIds)
    : new Set(transitEvidence.flatMap((e) => e.relatedEvidenceIds));

  if (linkedPromiseIds.size === 0) {
    return 'UNKNOWN';
  }

  const hasSupport = transitEvidence.some((e) => e.polarity === 'SUPPORTING');
  const hasChallenge = transitEvidence.some((e) => e.polarity === 'CHALLENGING');

  if (hasSupport && !hasChallenge) {
    return 'TRIGGER';
  }
  if (hasSupport && hasChallenge) {
    return 'MODIFIER';
  }
  if (hasChallenge && !hasSupport) {
    return 'CHALLENGE';
  }
  return 'TRIGGER';
}

export function evaluateWealthTimingActivation(
  period: 'MD' | 'AD' | 'PD',
  timingEvidence: readonly DomainEvidence[],
  natalPromiseEvidenceIds: readonly string[]
): WealthTimingActivation {
  const periodEvidence = timingEvidence.filter((e) => e.timing?.period === period);

  if (periodEvidence.length === 0) {
    return Object.freeze({
      period,
      effect: 'INSUFFICIENT_DATA',
      activatedPromiseEvidenceIds: Object.freeze([]),
      evidenceIds: Object.freeze([]),
      statement: `${period} timing data is insufficient or unavailable.`
    });
  }

  const linkedEvidence = periodEvidence.filter((item) =>
    item.relatedEvidenceIds.some((id) => natalPromiseEvidenceIds.includes(id))
  );

  if (linkedEvidence.length === 0) {
    return Object.freeze({
      period,
      effect: 'INSUFFICIENT_DATA',
      activatedPromiseEvidenceIds: Object.freeze([]),
      evidenceIds: Object.freeze(periodEvidence.map((item) => item.id).sort()),
      statement: `${period} activation has linked timing evidence but no resolvable natal promise.`
    });
  }

  const support = linkedEvidence.some((item) => item.polarity === 'SUPPORTING');
  const challenge = linkedEvidence.some((item) => item.polarity === 'CHALLENGING');

  let effect: TimingActivationEffect;
  if (support && challenge) {
    effect = 'PARTIALLY_ACTIVATES';
  } else if (support) {
    effect = 'ACTIVATES';
  } else if (challenge) {
    effect = 'CHALLENGES';
  } else {
    effect = 'DOES_NOT_ACTIVATE';
  }

  const activatedPromiseEvidenceIds = normalizeSortedIds(
    linkedEvidence.flatMap((item) =>
      item.relatedEvidenceIds.filter((id) => natalPromiseEvidenceIds.includes(id))
    )
  );

  return Object.freeze({
    period,
    effect,
    activatedPromiseEvidenceIds,
    evidenceIds: normalizeSortedIds(periodEvidence.map((item) => item.id)),
    statement: `${period} period lord ${effect === 'ACTIVATES' ? 'actively supports' : effect === 'CHALLENGES' ? 'introduces challenges to' : 'partially activates'} natal wealth potential.`
  });
}

export function normalizeSortedIds(ids: readonly string[]): readonly string[] {
  return Object.freeze([...new Set(ids.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))].sort());
}

/** Compatibility alias for trusted/generated ID normalization. */
export const uniqueSortedIds = normalizeSortedIds;

export function assertStrictIds(ids: readonly string[], fieldName: string): void {
  for (const id of ids) {
    if (typeof id !== 'string' || !id.trim() || id.trim() !== id) {
      throw new Error(`${fieldName} contains a blank or malformed ID`);
    }
  }
  if (new Set(ids).size !== ids.length) {
    throw new Error(`${fieldName} contains duplicate IDs`);
  }
}

export function assertStrictSortedIds(ids: readonly string[], fieldName: string): void {
  for (const id of ids) {
    if (typeof id !== 'string' || !id.trim() || id.trim() !== id) {
      throw new Error(`${fieldName} contains a blank or malformed ID`);
    }
  }
  if (new Set(ids).size !== ids.length || ids.some((id, index, all) => index > 0 && all[index - 1] >= id)) {
    throw new Error(`${fieldName} must contain unique, sorted IDs`);
  }
}

export type WealthPeriodActivationContractErrorCode =
  | 'UNKNOWN_EVIDENCE_ID'
  | 'UNKNOWN_PROMISE_ID'
  | 'WRONG_PHASE_TARGET'
  | 'OWNER_MISMATCH'
  | 'DUPLICATE_IDENTITY'
  | 'MISSING_PROVENANCE'
  | 'CROSS_PERIOD_REFERENCE'
  | 'PROMISE_NOT_REACHABLE';

export class WealthPeriodActivationContractError extends Error {
  constructor(
    readonly code: WealthPeriodActivationContractErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'WealthPeriodActivationContractError';
  }
}

export function assertWealthPeriodActivationContract(
  activation: WealthPeriodTimingActivation,
  occurrenceEvidence: readonly DomainEvidence[] = [],
  natalPromiseEvidenceIds: readonly string[] = [],
  referenceDatasetAvailable = true
): void {
  // Producer invariant: promise reachability is scoped to this period. Each activation
  // occurrence must therefore carry timing.period === activation.period and must be listed
  // in activation.evidenceIds; links found outside that subset are not reachable.
  const occurrencesById = new Map<string, DomainEvidence>();
  for (const occurrence of occurrenceEvidence) {
    if (occurrencesById.has(occurrence.id)) {
      throw new WealthPeriodActivationContractError(
        'DUPLICATE_IDENTITY',
        `Wealth evidence contains a duplicate occurrence identity: ${occurrence.id}`
      );
    }
    occurrencesById.set(occurrence.id, occurrence);
    if (occurrence.domain !== 'WEALTH') {
      throw new WealthPeriodActivationContractError(
        'OWNER_MISMATCH',
        `Wealth evidence owner mismatch for ${occurrence.id}: ${occurrence.domain}`
      );
    }
    if (occurrence.provenance && (
      occurrence.provenance.domain !== 'WEALTH' ||
      occurrence.provenance.evidenceId !== occurrence.id ||
      (occurrence.identityKey !== undefined && occurrence.identityKey === occurrence.id) ||
      (occurrence.ruleId !== undefined && occurrence.provenance.ruleId !== occurrence.ruleId)
    )) {
      throw new WealthPeriodActivationContractError(
        'OWNER_MISMATCH',
        `Wealth evidence provenance does not match its occurrence: ${occurrence.id}`
      );
    }
  }
  const promiseIds = new Set(natalPromiseEvidenceIds);
  // Timing evidence can only activate canonical natal promises, never another occurrence phase.
  const canonicalNatalPromiseIds = new Set(
    occurrenceEvidence
      .filter((item) => item.phase === 'NATAL_PROMISE')
      .map((item) => item.id)
  );

  assertStrictSortedIds(activation.evidenceIds, 'Wealth activation evidenceIds');
  assertStrictSortedIds(activation.activatedPromiseEvidenceIds ?? [], 'Wealth activation activatedPromiseEvidenceIds');

  for (const id of activation.evidenceIds) {
    if (!id?.trim()) throw new Error('Wealth activation evidenceIds must be non-empty');
    const occurrence = occurrencesById.get(id);
    if (!occurrence && referenceDatasetAvailable) {
      throw new WealthPeriodActivationContractError(
        'UNKNOWN_EVIDENCE_ID',
        `Wealth activation evidenceId is not an occurrence ID: ${id}`
      );
    }
    if (occurrence) {
      if (occurrence.phase !== 'DASHA_ACTIVATION') {
        throw new WealthPeriodActivationContractError(
          'WRONG_PHASE_TARGET',
          `Wealth activation evidenceId is not a Dasha activation: ${id}`
        );
      }
      if (occurrence.timing?.period !== activation.period) {
        throw new WealthPeriodActivationContractError(
          'CROSS_PERIOD_REFERENCE',
          `Wealth ${activation.period} activation references ${occurrence.timing?.period ?? 'untimed'} evidence: ${id}`
        );
      }
      if (!occurrence.ruleId && !occurrence.provenance) {
        throw new WealthPeriodActivationContractError(
          'MISSING_PROVENANCE',
          `Wealth timing evidence has no rule provenance: ${id}`
        );
      }
    }
  }
  for (const id of activation.activatedPromiseEvidenceIds ?? []) {
    if (referenceDatasetAvailable && !promiseIds.has(id)) {
      const occurrence = occurrencesById.get(id);
      if (occurrence && occurrence.phase !== 'NATAL_PROMISE') {
        throw new WealthPeriodActivationContractError(
          'WRONG_PHASE_TARGET',
          `Wealth activation promise ID is not a natal promise occurrence: ${id}`
        );
      }
      throw new WealthPeriodActivationContractError(
        occurrence ? 'UNKNOWN_PROMISE_ID' : 'UNKNOWN_EVIDENCE_ID',
        `Wealth activation promise ID is not in the canonical natal promise set: ${id}`
      );
    }
  }

  const activationEvidence = activation.evidenceIds
    .map((id) => occurrencesById.get(id))
    .filter((item): item is DomainEvidence => item !== undefined);
  const reachablePromises = new Set(activationEvidence.flatMap((item) => item.relatedEvidenceIds));
  for (const occurrence of activationEvidence) {
    for (const id of occurrence.relatedEvidenceIds) {
      const sameIdOccurrence = occurrencesById.get(id);
      if (sameIdOccurrence && sameIdOccurrence.domain !== 'WEALTH') {
        throw new WealthPeriodActivationContractError(
          'OWNER_MISMATCH',
          `Wealth ${activation.period} timing link owner mismatch: ${id}`
        );
      }
      if (referenceDatasetAvailable) {
        if (!promiseIds.has(id) || !canonicalNatalPromiseIds.has(id)) {
          if (sameIdOccurrence?.phase && sameIdOccurrence.phase !== 'NATAL_PROMISE') {
            throw new WealthPeriodActivationContractError(
              'WRONG_PHASE_TARGET',
              `Wealth ${activation.period} timing link target is not a natal promise occurrence: ${id}`
            );
          }
          throw new WealthPeriodActivationContractError(
            sameIdOccurrence ? 'UNKNOWN_PROMISE_ID' : 'UNKNOWN_EVIDENCE_ID',
            `Wealth ${activation.period} unresolved timing link target: ${id}`
          );
        }
      } else if (!canonicalNatalPromiseIds.has(id)) {
        if (sameIdOccurrence && sameIdOccurrence.phase !== 'NATAL_PROMISE') {
          throw new WealthPeriodActivationContractError(
            'WRONG_PHASE_TARGET',
            `Wealth ${activation.period} timing link target is not a natal promise occurrence: ${id}`
          );
        }
      }
    }
  }
  for (const id of activation.activatedPromiseEvidenceIds ?? []) {
    if (!reachablePromises.has(id)) {
      throw new WealthPeriodActivationContractError(
        'PROMISE_NOT_REACHABLE',
        `Wealth activation promise reference is not reachable from ${activation.period}: ${id}`
      );
    }
  }
}

export function evaluateWealthPeriodTimingActivation(
  period: 'MD' | 'AD' | 'PD',
  dashaEvidence: readonly DomainEvidence[],
  allEvidence: readonly DomainEvidence[],
  natalPromiseEvidenceIds: readonly string[],
  referenceDatasetAvailable: boolean,
  timingDataAvailable: boolean,
  planet?: Planet
): WealthPeriodTimingActivation {
  const periodEvidence = dashaEvidence.filter((e) => e.timing?.period === period);
  assertStrictIds(natalPromiseEvidenceIds, 'Canonical natal promise evidence IDs');
  if (referenceDatasetAvailable) {
    const canonicalPromiseIds = new Set(natalPromiseEvidenceIds);
    const danglingPromiseId = periodEvidence.flatMap((item) => item.relatedEvidenceIds ?? [])
      .find((id) => !canonicalPromiseIds.has(id));
    if (danglingPromiseId) {
      throw new Error(`Wealth timing evidence references absent canonical natal promise: ${danglingPromiseId}`);
    }
  }
  assertStrictIds(periodEvidence.map((item) => item.id), `${period} raw timing evidence IDs`);
  assertStrictIds(dashaEvidence.map((item) => item.id), 'Raw Dasha evidence IDs');
  const resolvedPlanet =
    planet ||
    periodEvidence.find((e) => e.timing?.planet)?.timing?.planet ||
    undefined;

  if (periodEvidence.length === 0) {
    const emptyActivation = Object.freeze({
      period,
      ...(resolvedPlanet ? { planet: resolvedPlanet } : {}),
      dimensions: Object.freeze({
        accumulation: 'INSUFFICIENT_DATA' as TimingActivationEffect,
        gains: 'INSUFFICIENT_DATA' as TimingActivationEffect,
        fortune: 'INSUFFICIENT_DATA' as TimingActivationEffect,
        speculation: 'INSUFFICIENT_DATA' as TimingActivationEffect
      }),
      evidenceIds: Object.freeze([]),
      effect: 'INSUFFICIENT_DATA',
      activatedPromiseEvidenceIds: Object.freeze([]),
      statement: timingDataAvailable
        ? `${period} timing data is complete but no period evidence is present.`
        : `${period} timing/reference input is unavailable.`
    });
    assertWealthPeriodActivationContract(emptyActivation, allEvidence, natalPromiseEvidenceIds, referenceDatasetAvailable);
    return emptyActivation;
  }

  const accumulation = evaluateAccumulationDasha(periodEvidence, allEvidence);
  const gains = evaluateGainsDasha(periodEvidence, allEvidence);
  const fortune = evaluateFortuneDasha(periodEvidence, allEvidence);
  const speculation = evaluateSpeculationDasha(periodEvidence, allEvidence);

  const baseActivation = evaluateWealthTimingActivation(
    period,
    dashaEvidence,
    natalPromiseEvidenceIds
  );

  const activation = Object.freeze({
    period,
    ...(resolvedPlanet ? { planet: resolvedPlanet } : {}),
    dimensions: Object.freeze({
      accumulation,
      gains,
      fortune,
      speculation
    }),
    evidenceIds: normalizeSortedIds(periodEvidence.map((item) => item.id)),
    effect: baseActivation.effect,
    activatedPromiseEvidenceIds: normalizeSortedIds(baseActivation.activatedPromiseEvidenceIds ?? []),
    statement: baseActivation.statement
  });
  assertWealthPeriodActivationContract(activation, allEvidence, natalPromiseEvidenceIds, referenceDatasetAvailable);
  return activation;
}

// Re-exports for backward compatibility and clean modular imports
export {
  buildWealthEvidence,
  classifyWealthEvidence,
  mapWealthRole,
  mapWealthPhase,
  mapWealthSource,
  mapWealthPolarity,
  mapWealthStrength,
  mapWealthPriority,
  mapWealthDimension,
  mapWealthDashaPeriod,
  isWealthTransitEvidence
} from './wealthEvidenceMapper';

export {
  assertWealthEvidenceLinksResolve,
  linkWealthEvidence,
  resolveRelatedWealthPromiseEvidenceIds
} from './wealthEvidenceLinker';

export {
  deriveWealthManifestations,
  buildWealthManifestations,
  calculateManifestationConfidence,
  WEALTH_ACCUMULATION_FAMILIES,
  WEALTH_GAINS_FAMILIES,
  WEALTH_FORTUNE_FAMILIES,
  WEALTH_SPECULATION_FAMILIES
} from './wealthManifestations';

export {
  buildWealthConclusion,
  buildWealthConclusionData,
  buildWealthHeadline,
  resolveWealthConclusionStrength,
  calculateDomainStrength,
  calculateVargaStrength,
  buildWealthNatalStatement,
  buildWealthDashaStatement,
  buildWealthTransitStatement,
  buildD2Statement
} from './wealthConclusion';

export { calculateWealthDataCompleteness } from './wealthDataCompleteness';
export { calculateWealthConfidence } from './wealthConfidence';
export { detectWealthConflicts } from './wealthConflicts';
export * from './wealthTypes';
