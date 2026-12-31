/**
 * Career View Model & Selectors (P-UI-04)
 *
 * Pure presentation projection over the canonical ProductAnalysis aggregate.
 * Does NOT perform any domain, astrology, varga, timing, or strength calculations.
 * Reconciles strictly over the canonical types from productAnalysisTypes.ts.
 */

import type {
  ProductAnalysis,
  ProductStatus,
  ProductConfidence,
  ProductDirection,
  ProductEvidenceRole,
  ProductAvailability,
  ProductWarning,
  ProductCareerAnalyticalAxes,
  ProductCareerExpressionCoverageSummary,
  ProductCareerOutcomeAnalysis,
  ProductCareerPathwayAnalysis,
  ProductCareerNatalPathwayAssessment,
  ProductCareerEventTimeline,
  ProductCareerProfessionRanking,
  ProductCareerPatternQualification,
  ProductEvidence,
  PromiseStrength,
  ActivationEffect,
  TransitEffect,
  DashaEvidenceTally
} from './productAnalysisTypes';
import type { CareerProfessionAnalysis } from '../../domain/career/careerProfession/careerProfessionTypes';
import {
  getCareerProfessionStatusCopy,
  type CareerProfessionStatus,
  type CareerProfessionStatusCopy
} from './careerQualificationPresentation';
import { selectUnifiedConfidenceProjection } from './confidenceCompletenessProjection';
import {
  buildUserFacingAssessment,
  formatFoundationDirection,
  ENGLISH_USER_FACING_COPY,
  type UserFacingCopyProvider
} from '../life-analysis/userFacingInterpretation';
import {
  buildUserFacingEvidence,
  type UserFacingEvidence
} from '../life-analysis/evidencePresentation';

export interface CareerHeroViewModel {
  readonly ascendantSign?: string;
  readonly moonSign?: string;
  readonly sunSign?: string;
  readonly moonNakshatra?: string;
  readonly status: ProductStatus;
  readonly confidence: ProductConfidence;
  readonly warnings?: readonly ProductWarning[];
}

export interface CareerPromiseViewModel {
  readonly strength: PromiseStrength | string;
  readonly confidence: ProductConfidence;
  readonly headline?: string;
  readonly statement?: string;
  readonly manifestations: readonly string[];
}

export interface CareerExpressionViewModel {
  readonly available: boolean;
  readonly status: 'AVAILABLE' | 'ABSENT' | 'EXECUTED_NO_CANDIDATES';
  readonly coverageSummary?: ProductCareerExpressionCoverageSummary;
  readonly primaryStyle?: string;
  readonly leadershipPotential?: string;
  readonly secondaryTraits?: readonly string[];
  readonly candidates: readonly {
    readonly expressionId: string;
    readonly expressionType: string;
    readonly qualificationStatus: 'QUALIFIED' | 'CANDIDATE' | 'UNRESOLVED' | 'NOT_APPLICABLE';
  }[];
}

export interface CareerD10ViewModel {
  readonly analyticalQualification?: import('./productAnalysisTypes').CareerProductAnalysis['d10']['analyticalQualification'];
  readonly relationship: 'CONFIRMS' | 'PARTIALLY_CONFIRMS' | 'MODIFIES' | 'CONFLICTS' | 'UNAVAILABLE' | string;
  readonly statement?: string;
}

export interface CareerDashaPeriodViewModel {
  readonly level: 'MD' | 'AD' | 'PD';
  readonly planet?: string;
  readonly role: import('./productAnalysisTypes').ProductDashaPeriod['role'];
  readonly direction: ProductDirection;
  readonly effect: ActivationEffect | string;
  readonly evidenceIds: readonly string[];
  readonly evidence: readonly Pick<UserFacingEvidence, 'id' | 'title' | 'explanation'>[];
  readonly statement?: string;
  readonly start?: string;
  readonly end?: string;
  readonly conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE';
  readonly afflictionAssessed?: boolean;
  readonly expressionAnalysisStatus?: import('../../domain/career/careerDasha/careerDashaActivationTypes').CareerDashaExpressionAnalysisStatus;
  readonly diagnostics?: readonly import('../../domain/career/careerDasha/careerDashaActivationTypes').CareerDashaActivationDiagnosticCode[];
  readonly evidenceTally?: DashaEvidenceTally;
  readonly reason?: import('../../domain/career/careerDasha/careerDashaPeriodStatement').CareerDashaPeriodReason;
  readonly reasonText?: string;
}

export interface CareerDashaViewModel {
  readonly status: ProductAvailability;
  readonly currentActivation?: string;
  readonly currentPressure?: string;
  readonly hierarchyAssessment?: ProductAnalysis['career']['activation']['dasha']['hierarchyAssessment'];
  readonly periods: readonly CareerDashaPeriodViewModel[];
  readonly md?: CareerDashaPeriodViewModel;
  readonly ad?: CareerDashaPeriodViewModel;
  readonly pd?: CareerDashaPeriodViewModel;
}

export interface CareerTransitViewModel {
  readonly status: ProductAvailability;
  readonly effect: TransitEffect | string;
  readonly statement?: string;
}

export interface CareerQualificationViewModel {
  readonly type: string;
  readonly severity: 'LOW' | 'MEDIUM' | 'HIGH';
  readonly description: string;
}

export interface CareerNatalFoundationSummaryViewModel {
  readonly coverageStatus: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | 'INVALID';
  readonly assessedDimensionCount: number;
  readonly requiredAssessmentCount: number;
  readonly applicablePlanetCount: number;
  readonly unknownRelevancePlanetCount: number;
  readonly incompleteSourceAssessmentCount: number;
  readonly relevantPlanetCount: number;
  readonly knownCombustionPlanets: readonly string[];
  readonly detectedConditionCount: number;
  readonly modifierApplicationAssessed: boolean;
  readonly appliedModifierCount: number;
}

export type CareerEvidenceViewModel = UserFacingEvidence;

/**
 * Diagnostic code emitted when records sharing one `ProductEvidence.id`
 * disagree on a producer-identity field (`ruleId`, `direction`, or `role`).
 * Also forwarded for mapper-rejected hierarchy provenance/membership collisions.
 * Emitted once per conflicting id group; see `CareerViewModel.evidenceDiagnostics`.
 */
export const CAREER_EVIDENCE_IDENTITY_CONFLICT = 'CAREER_EVIDENCE_IDENTITY_CONFLICT';

/**
 * Structured producer-identity diagnostic for one conflicting evidence `id`
 * group. `conflictingFields` is the union of identity fields on which any
 * non-surviving record differs from the first record (the dedup survivor).
 * Empty for mapper-rejected provenance/membership conflicts without a legacy field comparison.
 */
export interface CareerEvidenceDiagnostic {
  readonly code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT';
  readonly evidenceId: string;
  readonly conflictingFields: readonly ('ruleId' | 'direction' | 'role')[];
}

/**
 * F-02A pre-dedup validation pass over raw `career.evidence`.
 *
 * Groups records by `id` (the source-record/occurrence identity). Within a
 * group, `ruleId`, `direction`, and `role` are the producer-identity fields:
 * any disagreement means the same source record was projected with conflicting
 * producer semantics — a contract violation reported as
 * `CAREER_EVIDENCE_IDENTITY_CONFLICT`. `derivedFromIds` is upstream provenance,
 * not identity, so it does not participate. Groups whose records agree on all
 * identity fields are valid duplicate projections and produce no diagnostic.
 *
 * This pass is diagnostic-only: it never alters the first-wins dedup.
 */
export function collectCareerEvidenceIdentityDiagnostics(
  evidence: readonly ProductEvidence[]
): readonly CareerEvidenceDiagnostic[] {
  const groups = new Map<string, ProductEvidence[]>();
  for (const item of evidence) {
    const group = groups.get(item.id);
    if (group) {
      group.push(item);
    } else {
      groups.set(item.id, [item]);
    }
  }

  const diagnostics: CareerEvidenceDiagnostic[] = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const first = group[0];
    const conflictingFields = new Set<'ruleId' | 'direction' | 'role'>();
    for (const item of group.slice(1)) {
      if (item.ruleId !== first.ruleId) conflictingFields.add('ruleId');
      if (item.direction !== first.direction) conflictingFields.add('direction');
      if (item.role !== first.role) conflictingFields.add('role');
    }
    if (conflictingFields.size > 0) {
      diagnostics.push({
        code: CAREER_EVIDENCE_IDENTITY_CONFLICT,
        evidenceId: first.id,
        conflictingFields: [...conflictingFields]
      });
    }
  }
  return diagnostics;
}

export interface CareerConclusionViewModel {
  readonly headline?: string;
  readonly statement?: string;
  readonly confidence: ProductConfidence;
  /**
   * Provenance of `confidence`. The conclusion presents the integrated C11
   * outlook, so `confidence` is `career.synthesis.confidence` (C11) whenever a
   * C11 confidence exists. `promise.confidence` (natal promise, C4–C8) is used
   * only when no C11 confidence is present, and is always labelled
   * 'NATAL_PROMISE' — the two confidence sources are never silently
   * substituted. `CareerPromiseProduct.confidence` is a required DTO field,
   * so a conclusion confidence is always derivable; there is no 'NONE' state.
   */
  readonly confidenceSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE';
  /**
   * Provenance of `headline`, derived the same way as `confidenceSource`:
   * 'C11_SYNTHESIS' when `career.synthesis.headline` supplies the conclusion
   * headline, 'NATAL_PROMISE' when the natal promise headline is the fallback.
   *
   * Contract note (F-03B): a 'NATAL_PROMISE'-sourced headline is a natal
   * indication, NOT the integrated C11 verdict. The five-section Insights UI
   * must not render it as the integrated verdict; surfaces that present the
   * integrated conclusion must check `integratedSynthesisAvailable` /
   * `headlineSource` before treating `headline` as the C11 outcome.
   */
  readonly headlineSource: 'C11_SYNTHESIS' | 'NATAL_PROMISE';
  readonly integratedSynthesisAvailable: boolean;
  /**
   * Count of evidence items on the role dimension where role is PRIMARY.
   * Note: Role and direction are orthogonal dimensions. A PRIMARY item that
   * also has direction CHALLENGE will be counted in both primaryEvidenceCount
   * and challengingEvidenceCount.
   */
  readonly primaryEvidenceCount: number;
  /**
   * Count of evidence items on the direction dimension where direction is SUPPORT.
   * Note: Orthogonal to primaryEvidenceCount.
   */
  readonly supportingEvidenceCount: number;
  /**
   * Count of evidence items on the direction dimension where direction is CHALLENGE.
   * Note: Orthogonal to primaryEvidenceCount.
   */
  readonly challengingEvidenceCount: number;
}

export interface CareerProfessionCandidateViewModel {
  readonly rankingAssessment?: CareerProfessionAnalysis['candidates'][number]['rankingAssessment'];
  readonly candidateId: string;
  readonly domain: string;
  readonly family: string;
  readonly basis: string;
  readonly expressionTypes: readonly string[];
  readonly mechanismTypes: readonly string[];
  readonly patternIds: readonly string[];
  readonly d10Status: string;
  readonly evidenceOccurrenceIds: readonly string[];
  readonly semanticIdentityKeys: readonly string[];
  readonly rootIdentityKeys: readonly string[];
  readonly d10Qualification?: {
        readonly assessmentExpressionIds?: readonly string[];
        readonly assessmentFactorIds?: readonly string[];
    readonly status: string;
    readonly direction: string;
    readonly effects: readonly string[];
    readonly evidenceOccurrenceIds: readonly string[];
    readonly counterEvidenceOccurrenceIds: readonly string[];
    readonly rootIdentityKeys: readonly string[];
  };
  readonly evidence: readonly CareerProfessionEvidenceViewModel[];
  readonly domainEvidenceIds: readonly string[];
  readonly relatedEvidenceIds: readonly string[];
  readonly ruleId: string;
}

export interface CareerProfessionEvidenceViewModel {
  readonly evidenceId: string;
  readonly basis: string;
  readonly sourceIds: readonly string[];
  readonly ruleId: string;
  readonly statement: string;
  readonly linkage?: string;
  readonly resolvedMechanismIds?: readonly string[];
  readonly unresolvedMechanismIds?: readonly string[];
}

export interface CareerProfessionViewModel {
  readonly available: boolean;
  readonly status: CareerProfessionStatus;
  readonly statusCopy: CareerProfessionStatusCopy;
  readonly candidates: readonly CareerProfessionCandidateViewModel[];
  readonly unresolvedExpressionTypes: readonly string[];
  readonly mappedTypes: readonly string[];
  readonly missingInputs: readonly string[];
  readonly diagnostics: readonly string[];
  readonly d10Status: string;
  readonly coverageSummary?: ProductCareerExpressionCoverageSummary;
  readonly stageCounts?: CareerProfessionAnalysis['stageCounts'];
  readonly patternQualifications?: readonly ProductCareerPatternQualification[];
  readonly ranking: ProductCareerProfessionRanking;
}

/**
 * Four independent C11/P4 states for the Insights layer. Each flag is derived
 * from a distinct canonical signal and may legitimately diverge:
 *
 * - `verdictExists`: a C11 final verdict exists (`career.synthesis.finalStatus`).
 * - `coverageComplete`: C11 confidence coverage is COMPLETE. Read from the
 *   DOMAIN_CANONICAL confidence metadata when present, otherwise from the P4
 *   projection's `sourceStatus.c11` (which is C11 confidence coverage, not a
 *   verdict).
 * - `p4Explainable`: the P4 integrated interpretation reports availability
 *   'AVAILABLE' (its narrative can explain the conclusion).
 * - `p4SourcesSufficient`: every canonical P4 source (C11, C8, C9, C10,
 *   transit) is present on the P4 result.
 *
 * A missing P4 projection yields `p4Explainable=false` and
 * `p4SourcesSufficient=false`; it never fabricates states.
 */
export interface CareerInterpretationStates {
  readonly verdictExists: boolean;
  readonly coverageComplete: boolean;
  readonly p4Explainable: boolean;
  readonly p4SourcesSufficient: boolean;
}

export interface CareerViewModel {
  readonly narrativeProjection?: ProductAnalysis['career']['narrativeProjection'];
  readonly integratedInterpretation?: import('./careerIntegratedInterpretationViewModel').ProductCareerIntegratedInterpretation;
  readonly natalFoundation?: import('./productAnalysisTypes').CareerProductAnalysis['natalFoundation'];
  readonly natalFoundationSummary?: CareerNatalFoundationSummaryViewModel;
  readonly interpretationStates: CareerInterpretationStates;
  readonly confidenceCompleteness: import('./productAnalysisTypes').ProductUnifiedConfidenceProjection;
  /** B01: Five orthogonal, evidence-traceable Career axes from the canonical product projection. */
  readonly analyticalAxes?: ProductCareerAnalyticalAxes;
  /** B02: Candidate-only outcome qualification plus explicitly user-reported observed facts. */
  readonly outcomeQualification?: ProductCareerOutcomeAnalysis;
  /** B05: Evidence-bounded comparison of explicit employment/service and independent/business candidates. */
  readonly pathwayPotential?: ProductCareerPathwayAnalysis;
  readonly natalPathways?: ProductCareerNatalPathwayAssessment;
  /** B06: source-backed generic windows and explicit unvalidated event taxonomy. */
  readonly eventTimeline?: ProductCareerEventTimeline;
  readonly eventTimelineDiagnostics: readonly string[];
  readonly hero: CareerHeroViewModel;
  readonly promise: CareerPromiseViewModel;
  readonly expression: CareerExpressionViewModel;
  readonly d10: CareerD10ViewModel;
  readonly dasha: CareerDashaViewModel;
  readonly transit: CareerTransitViewModel;
  readonly qualifications: readonly CareerQualificationViewModel[];
  readonly evidence: readonly CareerEvidenceViewModel[];
  /**
   * Pre-dedup producer-identity diagnostics over the raw `career.evidence`
   * input (F-02A). `CAREER_EVIDENCE_IDENTITY_CONFLICT` is emitted once per
   * evidence `id` group whose records disagree on the identity fields
   * `ruleId`/`direction`/`role` — a producer contract violation. First-wins
   * suppression still applies; the diagnostic never changes the projection.
   * Each diagnostic carries the conflicting evidence `id` and the exact
   * identity fields on which the non-surviving records disagree with the
   * surviving first record.
   * Same-id records that agree on all identity fields (including differing
   * `derivedFromIds`, which is provenance rather than identity) are valid
   * duplicate projections and are suppressed silently.
   */
  readonly evidenceDiagnostics: readonly CareerEvidenceDiagnostic[];
  readonly conclusion: CareerConclusionViewModel;
  readonly profession: CareerProfessionViewModel;
  readonly warnings: readonly ProductWarning[];
}

const DASHA_LEVEL_ORDER: Record<string, number> = {
  MD: 0,
  AD: 1,
  PD: 2
};

/**
 * Pure projection selector: ProductAnalysis -> CareerViewModel
 *
 * Invariant: Performs no domain calculations, no strength derivation from D10/transit,
 * and maintains role vs direction independence.
 */
export function selectCareerViewModel(
  analysis: ProductAnalysis,
  copy: UserFacingCopyProvider = ENGLISH_USER_FACING_COPY
): CareerViewModel {
  const career = analysis.career;

  const hero: CareerHeroViewModel = {
    ascendantSign: analysis.chart.ascendantSign,
    moonSign: analysis.chart.moonSign,
    sunSign: analysis.chart.sunSign,
    moonNakshatra: analysis.chart.moonNakshatra,
    status: analysis.status,
    confidence: career.promise.confidence,
    warnings: analysis.warnings
  };

  const promiseAssessment = buildUserFacingAssessment({
    outcome: career.synthesis?.finalStatus ?? career.promise.status,
    natalDirection: career.synthesis?.natalDirection,
    natalStrength: career.synthesis?.natalStrength ?? career.promise.strength,
    natalPromiseStatus: career.promise.status,
    dashaDirection: career.synthesis?.dashaDirection,
    confidence: career.promise.confidence,
    copy
  });
  const promiseHeadline = career.synthesis?.finalStatus
    ? promiseAssessment.outcomeLabel
    : career.promise.headline &&
        /\b(MIXED|STRONG|WEAK|CHALLENGE|SUPPORT|UNAVAILABLE|INSUFFICIENT_DATA|NOT_ACTIVE|CHALLENGED)\b/
          .test(career.promise.headline)
      ? copy.notAssessed
      : career.promise.headline;
  const promise: CareerPromiseViewModel = {
    strength: career.promise.strength,
    confidence: career.promise.confidence,
    headline: promiseHeadline,
    statement: [
      `${copy.titles['CAREER OUTCOME']}: ${promiseAssessment.outcomeLabel}`,
      `${copy.titles.FOUNDATION}: ${promiseAssessment.foundation.label}`,
      `${copy.titles['DASHA SUPPORT']}: ${formatFoundationDirection(career.synthesis?.dashaDirection, copy)}`,
      `${copy.titles['EVIDENCE CONFIDENCE']}: ${promiseAssessment.confidence.label}`
    ].join('. ') + '.',
    manifestations: career.promise.dominantManifestations ?? []
  };

  const expressionCandidates = career.expression?.candidates ?? [];
  const hasExpressionData = Boolean(
    career.expression &&
    (career.expression.primaryStyle ||
      career.expression.leadershipPotential ||
      (career.expression.secondaryTraits && career.expression.secondaryTraits.length > 0) ||
      expressionCandidates.length > 0)
  );
  const expressionStatus = career.expression?.analysisStatus === 'EXECUTED' && expressionCandidates.length === 0
    ? 'EXECUTED_NO_CANDIDATES' as const
    : hasExpressionData ? 'AVAILABLE' as const : 'ABSENT' as const;

  const expression: CareerExpressionViewModel = {
    available: expressionStatus === 'AVAILABLE',
    status: expressionStatus,
    ...(career.expression?.coverageSummary ? { coverageSummary: career.expression.coverageSummary } : {}),
    primaryStyle: career.expression?.primaryStyle,
    leadershipPotential: career.expression?.leadershipPotential,
    secondaryTraits: career.expression?.secondaryTraits ?? [],
    candidates: expressionCandidates.map(candidate => ({
      expressionId: candidate.expressionId,
      expressionType: candidate.expressionType,
      qualificationStatus: candidate.qualificationStatus
    }))
  };

  const d10: CareerD10ViewModel = {
    relationship: career.d10.relationship,
    statement: career.d10.statement,
    ...(career.d10.analyticalQualification ? { analyticalQualification: career.d10.analyticalQualification } : {})
  };

  const careerEvidence = career.evidence ?? [];

  const evidenceDiagnosticsById = new Map<string, CareerEvidenceDiagnostic>();

  // Preserve diagnostics discovered directly from duplicate ProductEvidence rows.
  for (const diagnostic of collectCareerEvidenceIdentityDiagnostics(careerEvidence)) {
    evidenceDiagnosticsById.set(diagnostic.evidenceId, diagnostic);
  }

  // Merge mapper-originated diagnostics using their explicit occurrence identity.
  // Severity is deliberately not consulted: INFO diagnostics can still represent
  // a mandatory evidence quarantine condition.
  for (const warning of analysis.warnings ?? []) {
    if (
      warning.code !== CAREER_EVIDENCE_IDENTITY_CONFLICT ||
      warning.domain !== 'CAREER'
    ) {
      continue;
    }

    const evidenceId = warning.evidenceId;

    // Fail closed: a conflict diagnostic without a valid occurrence reference
    // cannot be associated with an evidence occurrence. The reference must be
    // an exact occurrence identity — whitespace-padded values are not
    // normalized into valid references.
    if (
      typeof evidenceId !== 'string' ||
      evidenceId.length === 0 ||
      evidenceId !== evidenceId.trim()
    ) {
      continue;
    }

    const existing = evidenceDiagnosticsById.get(evidenceId);

    if (existing) {
      // Preserve the actual conflicting fields already established by the
      // pre-dedup validation. Do not replace them with an empty field list.
      continue;
    }

    evidenceDiagnosticsById.set(evidenceId, {
      code: CAREER_EVIDENCE_IDENTITY_CONFLICT,
      evidenceId,
      conflictingFields: []
    });
  }

  const evidenceDiagnostics = [...evidenceDiagnosticsById.values()];
  const uniqueEvidence = new Map<string, ProductAnalysis['career']['evidence'][number]>();
  for (const item of careerEvidence) {
    if (!uniqueEvidence.has(item.id)) uniqueEvidence.set(item.id, item);
  }
  const evidence: CareerEvidenceViewModel[] = [...uniqueEvidence.values()].map((item) =>
    buildUserFacingEvidence(item, copy, { requireSubstantiveStatement: true })
  );
  const evidenceById = new Map(evidence.map((item) => [item.id, item]));

  const rawPeriods = career.activation.dasha.periods ?? [];
  const sortedPeriods = [...rawPeriods].sort(
    (a, b) => (DASHA_LEVEL_ORDER[a.level] ?? 99) - (DASHA_LEVEL_ORDER[b.level] ?? 99)
  );

  const periods: CareerDashaPeriodViewModel[] = sortedPeriods.map((p) => ({
    level: p.level,
    planet: p.planet,
    role: p.role,
    direction: p.direction,
    effect: p.effect,
    evidenceIds: p.evidenceIds ?? [],
    evidence: [...new Set(p.evidenceIds ?? [])]
      .flatMap(id => {
        const item = evidenceById.get(id);
        return item ? [{ id: item.id, title: item.title, explanation: item.explanation }] : [];
      }),
    statement: p.statement,
    start: p.start,
    end: p.end,
    ...(p.conditionAssessment ? { conditionAssessment: p.conditionAssessment } : {}),
    ...(p.afflictionAssessed !== undefined ? { afflictionAssessed: p.afflictionAssessed } : {}),
    ...(p.expressionAnalysisStatus
      ? { expressionAnalysisStatus: p.expressionAnalysisStatus }
      : {}),
    ...(p.diagnostics ? { diagnostics: [...p.diagnostics] } : {}),
    ...(p.evidenceTally ? { evidenceTally: p.evidenceTally } : {}),
    ...(p.reason !== undefined
      ? { reason: p.reason, reasonText: copy.careerDashaPeriodReason(p.reason) }
      : {})
  }));

  const dasha: CareerDashaViewModel = {
    status: career.activation.dasha.status,
    currentActivation: career.activation.dasha.currentActivation,
    currentPressure: career.activation.dasha.currentPressure,
    ...(career.activation.dasha.hierarchyAssessment
      ? { hierarchyAssessment: career.activation.dasha.hierarchyAssessment }
      : {}),
    periods,
    md: periods.find((p) => p.level === 'MD'),
    ad: periods.find((p) => p.level === 'AD'),
    pd: periods.find((p) => p.level === 'PD')
  };

  const transit: CareerTransitViewModel = {
    status: career.activation.transit.status,
    effect: career.activation.transit.effect,
    statement: career.activation.transit.statement
  };

  const qualifications: CareerQualificationViewModel[] = (career.qualifications ?? []).map(
    (q) => ({
      type: q.type,
      severity: q.severity,
      description: q.description
    })
  );
  const natalFoundation = career.natalFoundation;
  const relevantFoundationPlanets = natalFoundation?.planets.filter(
    planet => planet.relevance === 'RELEVANT'
  ) ?? [];
  const conditionRelevantFoundationPlanets = natalFoundation?.planets.filter(
    planet => planet.modifiers.some(modifier =>
      modifier.conditionRelevance === 'RELEVANT_CONDITION'
    )
  ) ?? [];
  const natalFoundationSummary: CareerNatalFoundationSummaryViewModel | undefined = natalFoundation
    ? {
        coverageStatus: natalFoundation.coverage.status,
        assessedDimensionCount: natalFoundation.coverage.assessedDimensionCount,
        requiredAssessmentCount: natalFoundation.coverage.requiredAssessmentCount,
        applicablePlanetCount: natalFoundation.coverage.applicablePlanetCount,
        unknownRelevancePlanetCount: natalFoundation.coverage.unknownRelevancePlanetCount,
        incompleteSourceAssessmentCount: natalFoundation.coverage.incompleteSourceAssessmentCount,
        relevantPlanetCount: relevantFoundationPlanets.length,
        knownCombustionPlanets: conditionRelevantFoundationPlanets
          .filter(planet => planet.assessments.some(
            assessment => assessment.dimension === 'combustion' && assessment.detected === 'DETECTED'
          ))
          .map(planet => String(planet.planet)),
        detectedConditionCount: conditionRelevantFoundationPlanets.reduce(
          (count, planet) => count + planet.modifiers.filter(item =>
            item.conditionRelevance === 'RELEVANT_CONDITION' && item.detected === 'DETECTED'
          ).length,
          0
        ),
        modifierApplicationAssessed: false,
        appliedModifierCount: 0
      }
    : undefined;

  const assessment = buildUserFacingAssessment({
    outcome: career.synthesis?.finalStatus,
    natalDirection: career.synthesis?.natalDirection,
    natalStrength: career.synthesis?.natalStrength,
    dashaDirection: career.synthesis?.dashaDirection,
    timingStatus: career.synthesis?.timingStatus,
    confidence: career.synthesis?.confidence,
    details: [
      { label: 'Final outcome', status: career.synthesis?.finalStatus },
      { label: 'Integrated direction', status: career.synthesis?.finalDirection },
      { label: 'Integrated strength', status: career.synthesis?.finalStrength }
    ],
    copy
  });
  const conclusion: CareerConclusionViewModel = {
    headline: career.synthesis?.headline ?? career.promise.headline,
    statement: assessment.summary,
    confidence: career.synthesis?.confidence ?? career.promise.confidence,
    confidenceSource: career.synthesis?.confidence ? 'C11_SYNTHESIS' : 'NATAL_PROMISE',
    headlineSource: career.synthesis?.headline ? 'C11_SYNTHESIS' : 'NATAL_PROMISE',
    integratedSynthesisAvailable: Boolean(
      career.synthesis?.finalStatus ||
      career.synthesis?.finalDirection ||
      career.synthesis?.natalDirection ||
      career.synthesis?.natalStrength ||
      career.synthesis?.dashaDirection ||
      career.synthesis?.timingStatus ||
      career.synthesis?.confidence
    ),
    primaryEvidenceCount: evidence.filter((e) => e.role === 'PRIMARY').length,
    supportingEvidenceCount: evidence.filter((e) => e.direction === 'SUPPORT').length,
    challengingEvidenceCount: evidence.filter((e) => e.direction === 'CHALLENGE').length
  };

  // Map profession analysis from ProductAnalysis
  const profession: CareerProfessionViewModel = (() => {
    const professionData = analysis.career?.profession;
    if (!professionData) {
      return {
        available: false,
        status: 'INSUFFICIENT_DATA',
        statusCopy: getCareerProfessionStatusCopy('INSUFFICIENT_DATA'),
        candidates: [],
        unresolvedExpressionTypes: [],
        mappedTypes: [],
        missingInputs: [],
        diagnostics: ['PROFESSION_ANALYSIS_NOT_PROVIDED'],
        d10Status: 'NOT_PROVIDED',
        ...(career.expression?.coverageSummary
          ? { coverageSummary: career.expression.coverageSummary }
          : {}),
        ranking: {
          policyVersion: 'B04-PROFESSION-RANKING-v1',
          status: 'UNAVAILABLE',
          rankedCandidates: [],
          diagnostics: ['PROFESSION_ANALYSIS_NOT_PROVIDED']
        }
      };
    }

    const candidates: CareerProfessionCandidateViewModel[] = professionData.candidates.map(c => ({
      candidateId: c.candidateId,
      domain: c.domain,
      family: c.family,
      basis: c.basis,
      ...(c.rankingAssessment ? { rankingAssessment: c.rankingAssessment } : {}),
      expressionTypes: c.expressionTypes,
      mechanismTypes: c.mechanismTypes,
      patternIds: c.patternIds,
      d10Status: c.d10Status,
      evidenceOccurrenceIds: c.evidenceOccurrenceIds,
      semanticIdentityKeys: c.semanticIdentityKeys,
      rootIdentityKeys: c.rootIdentityKeys,
      d10Qualification: c.d10Qualification,
      evidence: c.evidence.map(e => ({
        evidenceId: e.evidenceId,
        basis: e.basis,
        sourceIds: e.sourceIds,
        ruleId: e.ruleId,
        statement: e.statement,
        ...(e.linkage ? { linkage: e.linkage } : {}),
        ...(e.resolvedMechanismIds ? { resolvedMechanismIds: e.resolvedMechanismIds } : {}),
        ...(e.unresolvedMechanismIds ? { unresolvedMechanismIds: e.unresolvedMechanismIds } : {})
      })),
      domainEvidenceIds: c.domainEvidenceIds,
      relatedEvidenceIds: c.relatedEvidenceIds,
      ruleId: c.ruleId
    }));

    return {
      available: professionData.available,
      status: professionData.status,
      statusCopy: getCareerProfessionStatusCopy(professionData.status),
      candidates,
      unresolvedExpressionTypes: professionData.unresolvedExpressionTypes,
      mappedTypes: professionData.mappedTypes,
      missingInputs: professionData.missingInputs,
      diagnostics: professionData.diagnostics ?? [],
      d10Status: professionData.d10Status,
      ...(career.expression?.coverageSummary
        ? { coverageSummary: career.expression.coverageSummary }
        : {}),
      stageCounts: professionData.stageCounts,
      ...(career.profession?.patternQualifications !== undefined
        ? { patternQualifications: career.profession.patternQualifications }
        : {}),
      ranking: professionData.ranking
    };
  })();

  const p4 = career.integratedInterpretation;
  const canonicalC11Coverage = analysis.confidenceMetadata?.career?.metadataSource === 'DOMAIN_CANONICAL'
    ? analysis.confidenceMetadata.career.coverage
    : undefined;
  const c11Coverage = canonicalC11Coverage ?? p4?.sourceStatus.c11 ?? null;
  const interpretationStates: CareerInterpretationStates = {
    verdictExists: Boolean(career.synthesis?.finalStatus),
    coverageComplete: c11Coverage === 'COMPLETE',
    p4Explainable: p4?.availability === 'AVAILABLE',
    p4SourcesSufficient: p4
      ? p4.sourcePresent.c11 && p4.sourcePresent.c8 && p4.sourcePresent.c9 &&
        p4.sourcePresent.c10 && p4.sourcePresent.transit
      : false
  };

  return {
    ...(career.narrativeProjection ? { narrativeProjection: career.narrativeProjection } : {}),
    integratedInterpretation: career.integratedInterpretation,
    ...(natalFoundation ? { natalFoundation } : {}),
    ...(natalFoundationSummary ? { natalFoundationSummary } : {}),
    interpretationStates,
    confidenceCompleteness: selectUnifiedConfidenceProjection(analysis),
    analyticalAxes: career.analyticalAxes,
    outcomeQualification: career.outcomeQualification,
    pathwayPotential: career.pathwayPotential,
    ...(career.natalPathways ? { natalPathways: career.natalPathways } : {}),
    eventTimeline: career.eventTimeline,
    eventTimelineDiagnostics: career.eventTimeline?.diagnostics ?? [],
    hero,
    promise,
    expression,
    d10,
    dasha,
    transit,
    qualifications,
    evidence,
    evidenceDiagnostics,
    conclusion,
    profession,
    warnings: analysis.warnings ?? []
  };
}
