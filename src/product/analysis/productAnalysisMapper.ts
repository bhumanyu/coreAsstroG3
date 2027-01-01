/**
 * Canonical ProductAnalysis Aggregate Mapper (P-UI-02)
 *
 * Translates domain engine results and LifeAnalysisViewModel into
 * the canonical ProductAnalysis aggregate.
 *
 * INVARIANTS:
 * - Pure projection: NO engine objects placed directly on ProductAnalysis.
 * - Evidence provenance preserved: id, title, statement, direction, role, source, ruleId, derivedFromIds.
 * - D10 relationship preserved as semantics (CONFIRMS/MODIFIES/etc.), NEVER as a percentage.
 * - Career Dasha role comes from C9; generic historical/Wealth roles remain level-based.
 */

import type { BirthDetails, Horoscope } from '../../types';
import type { AnalysisContext } from '../../core/analysis/AnalysisContext';
import type { DomainInterpretation } from '../../domain/interpretation/DomainInterpretation';
import { projectCareerDashaProduct } from '../../domain/interpretation/domainTimingAdapter';
import type { ProductSelectedPeriodSynthesisValue } from './selectedPeriodProductService';
import { getCareerConclusionData } from '../../domain/interpretation';
import { Planet } from '../../types';
import type {
  LifeAnalysisViewModel,
  CareerTimingProduct,
  WealthTimingProduct,
  LifeAnalysisQualification
} from '../life-analysis/lifeAnalysisTypes';
import type { AiExplanationResult } from '../../ai/browser';
import { validateWealthFinancialDataSet } from '../../domain/wealth/wealthFinancialData';
import { analyzeCareerPathways, type CareerPathwayAnalysis } from '../../domain/career/careerPathway';
import type { WealthFinancialDataSet } from '../../domain/wealth/wealthFinancialData';
import type {
  ProductAnalysis,
  ProductAnalysisStatus,
  ProductBirth,
  ProductMethodology,
  ProductChartSummary,
  ProductEvidence,
  ProductEvidenceRole,
  ProductDirection,
  CareerProductAnalysis,
  WealthProductAnalysis,
  ProductDashaState,
  ProductDashaPeriod,
  ReasoningProductAnalysis,
  AiProductState,
  ProductWarning,
  D10ProductResult,
  D2ProductResult,
  ProductQualification,
  ProductCareerAnalyticalAxes,
  ProductCareerOutcomeAnalysis,
  ProductCareerPathwayAnalysis,
  ProductCareerNatalPathwayAssessment,
  ProductCareerEventTimeline,
  ProductCareerProfessionRanking,
  ProductCareerPatternQualification,
  ProductConfidence,
  ActivationEffect,
  ConclusionStatus,
  ProductSelectedPeriodSynthesis,
  ProductQualificationStatus,
  ProductSynthesisEvidenceReference,
  ProductSynthesisMissingInput,
  ProductSynthesisProvenance,
  ProductSynthesisDiagnostic,
  ProductSynthesisCareerSection,
  ProductSynthesisCareerExpressionRow,
  ProductSynthesisWealthSection,
  ProductSynthesisWealthDimensionRow,
  ProductDashaPeriodOptions,
  ProductSelectableMahadasha,
  ProductSelectableAntardasha,
  ProductTemporalRelation,
  ProductDomainConfidenceMetadata,
  ProductConfidenceLayerState,
  ProductAnalysisVersionManifest,
  ProductVersionComponent,
  ProductDeterministicVersionManifest,
  ProductAiExplanationVersionManifest
} from './productAnalysisTypes';
import type { CareerAnalyticalAxes } from '../../domain/career/careerFinalSynthesis/careerAnalyticalAxes';
import type { CareerOutcomeAnalysis } from '../../domain/career/careerOutcomeQualification/careerOutcomeTypes';
import type { CareerEventTimelineAnalysis } from '../../domain/career/careerEventTimeline/careerEventTimelineTypes';
import type { CareerProfessionAnalysis, CareerProfessionRanking } from '../../domain/career/careerProfession/careerProfessionTypes';
import type { CanonicalCareerFoundation } from '../../domain/career/orchestration/canonicalCareerContracts';
import {
  listSelectableMdAdPeriods,
  type SelectablePeriodsResult
} from '../../core/analysis/selectedMdAdPeriod';
import {
  classifyTemporalRelation,
  type TemporalRelation
} from '../../core/analysis/temporalInterval';

export interface ProductAnalysisMapperInput {
  readonly birthDetails: BirthDetails;
  readonly horoscope: Horoscope;
  readonly lifeAnalysisViewModel: LifeAnalysisViewModel;
  readonly context: AnalysisContext;
  readonly aiExplanation?: AiExplanationResult;
  readonly warnings?: readonly ProductWarning[];
  readonly domainInterpretations?: readonly DomainInterpretation[];
  readonly careerEvidence?: readonly ProductEvidence[];
  readonly wealthEvidence?: readonly ProductEvidence[];
  readonly temporalState?: import('../../core/analysis/AnalysisTemporalState').AnalysisTemporalState;
  /** Explicit user-reported or connected-source financial facts; never derived from horoscope. */
  readonly wealthFinancialData?: WealthFinancialDataSet;
  /** Existing C04 result supplied by the domain pipeline; mapper does not calculate lifecycle. */
  readonly wealthLifecycle?: import('../../domain/wealth/wealthLifecycleTypes').WealthLifecycleAnalysis;
  /** Already-derived C11/CW-05 presentation metadata; the mapper never computes confidence. */
  readonly confidenceMetadata?: Readonly<{ career?: ProductDomainConfidenceMetadata; wealth?: ProductDomainConfidenceMetadata }>;
}

/**
 * Deterministically constructs an analysis ID from birth details and timestamp.
 * Guaranteed to produce distinct IDs for different births.
 */
export function createAnalysisId(birth: BirthDetails, asOf: string): string {
  const cleanDate = (birth?.dateTimeStr || '').replace(/[^0-9]/g, '');
  const lat = Math.round(Number(birth?.latitude || 0) * 1000);
  const lon = Math.round(Number(birth?.longitude || 0) * 1000);
  const ayanamsa = String(birth?.ayanamsa || 'LAHIRI').toLowerCase();
  const asOfClean = asOf.replace(/[^0-9]/g, '');
  return `pa_${cleanDate}_${lat}_${lon}_${ayanamsa}_${asOfClean}`;
}

/**
 * Extracts a readable error message from an unknown error value.
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'An unexpected error occurred during product analysis.';
}

/**
 * Derives overall status based on domain availability and warning severities.
 */
export function deriveProductAnalysisStatus(
  career: CareerProductAnalysis,
  wealth: WealthProductAnalysis,
  warnings: readonly ProductWarning[] = []
): ProductAnalysisStatus {
  if (warnings.some((w) => w.severity === 'ERROR')) {
    return 'ERROR';
  }

  const careerUnavailable = career.promise.strength === 'UNAVAILABLE';
  const wealthUnavailable = wealth.overall.status === 'UNAVAILABLE';

  if (careerUnavailable && wealthUnavailable) {
    return 'ERROR';
  }

  const hasWarning = warnings.some((w) => w.severity === 'WARNING');
  const isPartial =
    hasWarning ||
    careerUnavailable ||
    wealthUnavailable ||
    career.activation.dasha.status === 'UNAVAILABLE' ||
    wealth.activation.dasha.status === 'UNAVAILABLE' ||
    career.activation.dasha.status === 'CONDITIONAL' ||
    wealth.activation.dasha.status === 'CONDITIONAL';

  return isPartial ? 'PARTIAL' : 'READY';
}

/**
 * Direction inputs are limited to ActivationEffect, ConclusionStatus,
 * and ProductDirection. Strength values are not directions. TransitEffect-only literals
 * (TRIGGER, MODIFIER, and NO_MATERIAL_TRIGGER) are intentionally excluded and
 * fail closed to UNAVAILABLE.
 *
 * DOES_NOT_ACTIVATE maps to NEUTRAL because it explicitly reports
 * non-activation, not a neutral outcome.
 */
type ProductDirectionSource = ActivationEffect | ConclusionStatus | ProductDirection;

const PRODUCT_DIRECTION_BY_SOURCE: Readonly<Record<ProductDirectionSource, ProductDirection>> = {
  ACTIVATES: 'SUPPORT',
  PARTIALLY_ACTIVATES: 'MIXED',
  CHALLENGES: 'CHALLENGE',
  DOES_NOT_ACTIVATE: 'NEUTRAL',
  STRONGLY_SUPPORTS: 'SUPPORT',
  SUPPORTS: 'SUPPORT',
  CONTRADICTS: 'CHALLENGE',
  UNKNOWN: 'UNAVAILABLE',
  INSUFFICIENT_DATA: 'UNAVAILABLE',
  UNAVAILABLE: 'UNAVAILABLE',
  STRONGLY_SUPPORTED: 'SUPPORT',
  SUPPORTED: 'SUPPORT',
  MIXED: 'MIXED',
  CHALLENGED: 'CHALLENGE',
  LIMITED: 'UNAVAILABLE',
  SUPPORT: 'SUPPORT',
  CHALLENGE: 'CHALLENGE',
  NEUTRAL: 'NEUTRAL'
};

function isProductDirectionSource(value: string): value is ProductDirectionSource {
  return Object.prototype.hasOwnProperty.call(PRODUCT_DIRECTION_BY_SOURCE, value);
}

/** Maps known domain enums exactly; missing or unknown values fail closed. */
export function mapDirection(val?: string): ProductDirection {
  const normalized = val?.trim().toUpperCase();
  return normalized && isProductDirectionSource(normalized)
    ? PRODUCT_DIRECTION_BY_SOURCE[normalized]
    : 'UNAVAILABLE';
}

/**
 * Derives aggregate D10 status from candidate D10 statuses.
 * D10 status is per-candidate; this derives a sensible aggregate.
 *
 * Derivation rules:
 * - QUALIFIED if any candidate is QUALIFIED (presence of D10 support)
 * - NOT_PROVIDED if all candidates are NOT_PROVIDED (D10 data missing entirely)
 * - UNAVAILABLE otherwise (mixed or unavailable states)
 */
function deriveAggregateD10Status(candidates: readonly { d10Status: string }[]): string {
  if (!candidates || candidates.length === 0) {
    return 'NOT_PROVIDED';
  }

  const hasPartial = candidates.some(c => c.d10Status === 'PARTIAL' || c.d10Status === 'CONFLICTED');
  if (hasPartial) {
    return 'PARTIAL';
  }

  const hasQualified = candidates.some(c => c.d10Status === 'QUALIFIED');
  if (hasQualified) {
    return 'QUALIFIED';
  }

  const allNotProvided = candidates.every(c => c.d10Status === 'NOT_PROVIDED');
  if (allNotProvided) {
    return 'NOT_PROVIDED';
  }

  return 'UNAVAILABLE';
}

/**
 * Compute temporal relation of a period relative to analysis.asOf.
 * Uses the shared classifyTemporalRelation utility for consistency.
 *
 * Maps TemporalRelation to ProductTemporalRelation:
 * - PAST/CURRENT/FUTURE → same
 * - INVALID → UNKNOWN (mapper treats inverted intervals as unknown)
 * - UNKNOWN → UNKNOWN
 */
function computeTemporalRelation(
  start: string,
  end: string,
  analysisAsOf: string
): ProductTemporalRelation {
  const relation = classifyTemporalRelation(start, end, analysisAsOf);

  // Map INVALID to UNKNOWN for product layer (mapper doesn't reject, just labels)
  if (relation === 'INVALID') {
    return 'UNKNOWN';
  }

  // PAST, CURRENT, FUTURE, UNKNOWN map directly
  return relation as ProductTemporalRelation;
}

/**
 * Project listSelectableMdAdPeriods(report) into ProductDashaPeriodOptions.
 *
 * Verbatim IDs/dates are preserved.
 * valid + diagnostics are preserved per entry.
 * temporalRelation is computed at the mapper boundary against analysis.asOf
 * using the same interval semantics as createSelectedPeriodActivationContext.
 */
export function mapDashaPeriodOptions(
  selectablePeriods: SelectablePeriodsResult,
  analysisAsOf: string
): ProductDashaPeriodOptions {
  const mahadashas: ProductSelectableMahadasha[] = selectablePeriods.mahadashas.map(md => {
    const temporalRelation = computeTemporalRelation(md.start, md.end, analysisAsOf);

    // Map antardashas for this mahadasha
    const antardashas: ProductSelectableAntardasha[] = selectablePeriods.antardashas
      .filter(ad => ad.mahadashaId === md.id)
      .map(ad => ({
        id: ad.id,
        planet: ad.planet,
        start: ad.start,
        end: ad.end,
        ...(ad.identitySystem !== undefined ? { identitySystem: ad.identitySystem } : {}),
        ...(ad.periodId !== undefined ? { periodId: ad.periodId } : {}),
        ...(ad.parentPeriodId !== undefined ? { parentPeriodId: ad.parentPeriodId } : {}),
        valid: ad.valid,
        diagnostics: ad.diagnostics,
        temporalRelation: computeTemporalRelation(ad.start, ad.end, analysisAsOf)
      }));

    return {
      id: md.id,
      planet: md.planet,
      start: md.start,
      end: md.end,
      ...(md.identitySystem !== undefined ? { identitySystem: md.identitySystem } : {}),
      ...(md.periodId !== undefined ? { periodId: md.periodId } : {}),
      valid: md.valid,
      diagnostics: md.diagnostics,
      temporalRelation,
      antardashas: Object.freeze(antardashas)
    };
  });

  return Object.freeze({
    mahadashas: Object.freeze(mahadashas),
    diagnostics: selectablePeriods.diagnostics
  });
}

/**
 * Maps D10 relationship semantics (never percentage).
 */
export function mapD10Relationship(val?: string): D10ProductResult['relationship'] {
  if (!val) return 'UNAVAILABLE';
  const u = val.toUpperCase();
  if (u.includes('PARTIAL')) return 'PARTIALLY_CONFIRMS';
  if (u.includes('CONFIRM')) return 'CONFIRMS';
  if (u.includes('MODIFY') || u.includes('MODIFIES')) return 'MODIFIES';
  if (u.includes('CONFLICT')) return 'CONFLICTS';
  return 'UNAVAILABLE';
}

/**
 * Maps D2 relationship semantics.
 */
export function mapD2Relationship(_val?: string): D2ProductResult['relationship'] {
  // Downstream product adapters cannot promote D2 before the domain validation gate is approved.
  return 'UNAVAILABLE';
}

/** Maps legacy dimension status to descriptive chart-propensity vocabulary. */
export function mapSpeculativePropensity(val?: string): import('./productAnalysisTypes').AstrologicalSpeculativePropensity {
  const u = (val ?? '').trim().toUpperCase();
  switch (u) {
    case 'VERY_STRONG':
    case 'STRONGLY_SUPPORTED': return 'VERY_STRONG';
    case 'STRONG':
    case 'SUPPORTED': return 'STRONG';
    case 'MODERATE': return 'MODERATE';
    case 'MIXED': return 'MIXED';
    case 'CHALLENGED':
    case 'CHALLENGE':
    case 'WEAK':
    case 'VERY_WEAK':
    case 'LIMITED': return 'CHALLENGED';
    default: return 'INSUFFICIENT_DATA';
  }
}

const PROHIBITED_SPECULATION_OUTPUT = /\b(?:buy|sell|hold|options?|leverage|margin|short(?:ing)?|long(?:ing)?|position\s*size|instrument|expected\s+returns?|higher\s+returns?|returns?|investment\s+advice|stocks?|equity\s+recommendation|profit|loss|stop\s*loss|target\s*price|portfolio\s+allocation|recommend(?:ation|ed)?|trade\s+signal)\b/i;

/** Only retain non-prescriptive chart description text. Untrusted engine prose fails closed. */
export function sanitizeSpeculativePropensityDescription(value?: string): string | undefined {
  if (!value?.trim()) return undefined;
  if (PROHIBITED_SPECULATION_OUTPUT.test(value)) return undefined;
  return value.trim();
}

/**
 * Maps confidence string to ProductConfidence.
 */
export function mapConfidence(val?: string): ProductConfidence {
  if (!val) return 'MEDIUM';
  const u = val.toUpperCase();
  if (u === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (u.includes('HIGH')) return 'HIGH';
  if (u.includes('LOW')) return 'LOW';
  return 'MEDIUM';
}

/**
 * Maps Career C11 confidence metadata to ProductDomainConfidenceMetadata.
 * Returns undefined if canonical C11 metadata is not available (fail-closed).
 */
export function mapCareerConfidenceMetadata(
  conclusionData?: import('../../domain/career/careerTypes').CareerConclusionData
): ProductDomainConfidenceMetadata | undefined {
  const canonicalC11 = conclusionData?.canonicalCareerFinalSynthesis;
  if (!canonicalC11) return undefined;

  const coverage = canonicalC11.confidenceCoverage;
  const reasons = canonicalC11.confidenceReasons;

  return Object.freeze({
    confidence: mapConfidence(canonicalC11.confidence),
    coverage: (() => {
      switch (coverage.status) {
        case 'COMPLETE': return 'COMPLETE' as const;
        case 'PARTIAL': return 'PARTIAL' as const;
        case 'INSUFFICIENT': return 'INSUFFICIENT' as const;
        default: return 'UNAVAILABLE' as const;
      }
    })(),
    layers: Object.freeze(coverage.layers.map(layer => Object.freeze({
      id: layer.layer,
      state: ((): ProductConfidenceLayerState => {
        switch (layer.availability) {
          case 'AVAILABLE': return 'AVAILABLE';
          case 'UNAVAILABLE': return 'UNAVAILABLE';
          default: return 'UNAVAILABLE';
        }
      })(),
      required: layer.requirement === 'REQUIRED',
      reason: undefined,
      evidenceIds: undefined
    } as const))),
    reasons: Object.freeze(reasons.map(r => r.message)),
    diagnostics: Object.freeze([]),
    evidenceIds: Object.freeze(canonicalC11.evidenceIds),
    ruleIds: Object.freeze(canonicalC11.ruleIds),
    owner: 'C11' as const,
    metadataSource: 'DOMAIN_CANONICAL' as const
  });
}

/**
 * Maps Wealth CW-05 confidence metadata to ProductDomainConfidenceMetadata.
 * Returns undefined if CW-05 confidenceBreakdown is not available (fail-closed).
 */
export function mapWealthConfidenceMetadata(
  conclusionData?: import('../../domain/wealth/wealthTypes').WealthConclusionData
): ProductDomainConfidenceMetadata | undefined {
  const wealthFinalSynthesis = conclusionData?.wealthFinalSynthesis;
  if (!wealthFinalSynthesis || !wealthFinalSynthesis.confidenceBreakdown) return undefined;

  const breakdown = wealthFinalSynthesis.confidenceBreakdown;

  return Object.freeze({
    confidence: (() => {
      switch (breakdown.final) {
        case 'HIGH': return 'HIGH' as const;
        case 'MEDIUM': return 'MEDIUM' as const;
        case 'LOW': return 'LOW' as const;
        default: return 'MEDIUM' as const;
      }
    })(),
    coverage: (() => {
      switch (breakdown.evidenceCoverage) {
        case 'HIGH': return 'COMPLETE' as const;
        case 'MEDIUM': return 'PARTIAL' as const;
        case 'LOW': return 'INSUFFICIENT' as const;
        default: return 'UNAVAILABLE' as const;
      }
    })(),
    layers: Object.freeze([
      { id: 'NATAL_PROMISE', state: 'AVAILABLE' as const, required: true, reason: undefined, evidenceIds: wealthFinalSynthesis.natalEvidenceIds },
      { id: 'DASHA', state: 'AVAILABLE' as const, required: true, reason: undefined, evidenceIds: [] },
      { id: 'D2', state: 'UNAVAILABLE' as const, required: false, reason: 'D2 calculation and interpretation have not passed independent validation.', evidenceIds: [] },
      { id: 'TRANSIT', state: 'UNAVAILABLE' as const, required: false, reason: 'Transit layer not included in CW-05 confidence breakdown.', evidenceIds: [] }
    ]),
    reasons: Object.freeze(breakdown.reasons),
    diagnostics: Object.freeze([]),
    evidenceIds: Object.freeze(wealthFinalSynthesis.evidenceIds),
    ruleIds: Object.freeze(wealthFinalSynthesis.ruleIds),
    owner: 'CW-05' as const,
    metadataSource: 'DOMAIN_CANONICAL' as const
  });
}

function mapBirth(birth: BirthDetails): ProductBirth {
  return {
    name: birth.name,
    placeOfBirth: birth.placeOfBirth,
    dateTime: birth.dateTimeStr,
    timezone: birth.timeZone,
    latitude: birth.latitude,
    longitude: birth.longitude,
    ayanamsa: String(birth.ayanamsa)
  };
}

export function mapMethodology(birth: BirthDetails): ProductMethodology {
  return {
    zodiacSystem: 'SIDEREAL',
    houseSystem: 'WHOLE_SIGN',
    ayanamsa: String(birth.ayanamsa),
    calculationEngine: 'ASTRO_CORE_V1',
    rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
    vargaRules: 'PARASHARA_D10_D2',
    dashaSystem: 'VIMSHOTTARI'
  };
}

function mapChartSummary(horoscope: Horoscope): ProductChartSummary {
  const ascSign =
    horoscope.rasiChart?.ascendantSign ??
    horoscope.ascendant?.sign;

  const rawAscLong =
    horoscope.rasiChart?.ascendantLongitude ??
    horoscope.ascendant?.longitude;
  const ascendantDegree = typeof rawAscLong === 'number' ? rawAscLong % 30 : undefined;

  const sunSign =
    horoscope.planetFacts?.[Planet.SUN]?.sign ??
    horoscope.planetFacts?.[Planet.SUN]?.position?.sign;

  const moonSign =
    horoscope.planetFacts?.[Planet.MOON]?.sign ??
    horoscope.planetFacts?.[Planet.MOON]?.position?.sign;

  const moonNakshatra =
    horoscope.planetFacts?.[Planet.MOON]?.nakshatraResult?.nakshatra ??
    horoscope.planetFacts?.[Planet.MOON]?.nakshatraMetadata?.name;

  const isAvailable = Boolean(ascSign && sunSign && moonSign);

  return {
    ascendantSign: ascSign ? String(ascSign) : 'UNAVAILABLE',
    ascendantDegree,
    moonSign: moonSign ? String(moonSign) : 'UNAVAILABLE',
    sunSign: sunSign ? String(sunSign) : 'UNAVAILABLE',
    moonNakshatra: moonNakshatra ? String(moonNakshatra) : 'UNAVAILABLE',
    isAvailable
  };
}

/** E-04B already validated occurrence ownership. Do not derive C9 semantics from effects. */
export function mapCanonicalCareerPeriods(timing: CareerTimingProduct): readonly ProductDashaPeriod[] {
  return [timing.mahadasha, timing.antardasha, timing.pratyantardasha].flatMap(period => {
    if (!period?.period) return [];
    const { period: level, role, canonicalEvidenceIds, evidenceIds, ...rest } = period;
    const unavailableAssessment = Object.freeze({
      level,
      completeness: 'UNAVAILABLE' as const,
      sourceCoverage: Object.freeze({
        relevance: 'UNAVAILABLE' as const,
        condition: 'UNAVAILABLE' as const,
        expression: 'UNAVAILABLE' as const,
        linkage: 'UNAVAILABLE' as const
      }),
      linkageFamilyCoverage: Object.freeze([]),
      diagnostics: Object.freeze([...((period.diagnostics ?? []) as readonly string[])])
    });
    return [{
      ...rest,
      level,
      role: role === undefined
        ? 'UNAVAILABLE'
        : role === 'PRIMARY_DRIVER'
          ? 'PRIMARY'
          : role === 'TRIGGER'
            ? 'REFINEMENT'
            : role,
      ...(role !== undefined ? { canonicalRole: role } : {}),
      direction: period.direction ?? 'UNAVAILABLE',
      effect: period.effect ?? 'UNAVAILABLE',
      assessment: period.assessment ?? unavailableAssessment,
      canonicalEvidenceIds: canonicalEvidenceIds ? Object.freeze([...canonicalEvidenceIds]) : Object.freeze([]),
      evidenceIds: [...evidenceIds],
      evidenceOccurrenceIds: [...evidenceIds],
      ...(period.diagnostics !== undefined ? { diagnostics: [...period.diagnostics] } : {})
    }];
  });
}

function mapDashaPeriods(
  timing?: CareerTimingProduct | WealthTimingProduct
): readonly ProductDashaPeriod[] {
  const periods: ProductDashaPeriod[] = [];

  if (timing?.mahadasha) {
    const md = timing.mahadasha;
    periods.push({
      level: 'MD',
      planet: md.planet ? String(md.planet) : undefined,
      role: 'PRIMARY',
      direction: mapDirection(md.effect),
      effect: md.effect || 'UNAVAILABLE',
      evidenceIds: Array.isArray(md.evidenceIds) ? [...md.evidenceIds] : [],
      ...('periodId' in md && md.periodId !== undefined ? { periodId: md.periodId } : {}),
      ...('parentPeriodId' in md && md.parentPeriodId !== undefined ? { parentPeriodId: md.parentPeriodId } : {}),
      statement: md.statement,
      start: 'start' in md ? md.start : undefined,
      end: 'end' in md ? md.end : undefined,
      ...('conditionAssessment' in md && md.conditionAssessment !== undefined
        ? { conditionAssessment: md.conditionAssessment }
        : {}),
      ...('afflictionAssessed' in md && md.afflictionAssessed !== undefined
        ? { afflictionAssessed: md.afflictionAssessed }
        : {}),
      ...('expressionAnalysisStatus' in md && md.expressionAnalysisStatus !== undefined
        ? { expressionAnalysisStatus: md.expressionAnalysisStatus }
        : {}),
      ...('diagnostics' in md && md.diagnostics !== undefined
        ? { diagnostics: [...md.diagnostics] }
        : {}),
      ...('evidenceTally' in md && md.evidenceTally !== undefined
        ? { evidenceTally: md.evidenceTally }
        : {}),
      ...('reason' in md && md.reason !== undefined
        ? { reason: md.reason }
        : {})
    });
  }

  if (timing?.antardasha) {
    const ad = timing.antardasha;
    periods.push({
      level: 'AD',
      planet: ad.planet ? String(ad.planet) : undefined,
      role: 'MODIFIER',
      direction: mapDirection(ad.effect),
      effect: ad.effect || 'UNAVAILABLE',
      evidenceIds: Array.isArray(ad.evidenceIds) ? [...ad.evidenceIds] : [],
      ...('periodId' in ad && ad.periodId !== undefined ? { periodId: ad.periodId } : {}),
      ...('parentPeriodId' in ad && ad.parentPeriodId !== undefined ? { parentPeriodId: ad.parentPeriodId } : {}),
      statement: ad.statement,
      start: 'start' in ad ? ad.start : undefined,
      end: 'end' in ad ? ad.end : undefined,
      ...('conditionAssessment' in ad && ad.conditionAssessment !== undefined
        ? { conditionAssessment: ad.conditionAssessment }
        : {}),
      ...('afflictionAssessed' in ad && ad.afflictionAssessed !== undefined
        ? { afflictionAssessed: ad.afflictionAssessed }
        : {}),
      ...('expressionAnalysisStatus' in ad && ad.expressionAnalysisStatus !== undefined
        ? { expressionAnalysisStatus: ad.expressionAnalysisStatus }
        : {}),
      ...('diagnostics' in ad && ad.diagnostics !== undefined
        ? { diagnostics: [...ad.diagnostics] }
        : {}),
      ...('evidenceTally' in ad && ad.evidenceTally !== undefined
        ? { evidenceTally: ad.evidenceTally }
        : {}),
      ...('reason' in ad && ad.reason !== undefined
        ? { reason: ad.reason }
        : {})
    });
  }

  if (timing?.pratyantardasha) {
    const pd = timing.pratyantardasha;
    periods.push({
      level: 'PD',
      planet: pd.planet ? String(pd.planet) : undefined,
      role: 'REFINEMENT',
      direction: mapDirection(pd.effect),
      effect: pd.effect || 'UNAVAILABLE',
      evidenceIds: Array.isArray(pd.evidenceIds) ? [...pd.evidenceIds] : [],
      ...('periodId' in pd && pd.periodId !== undefined ? { periodId: pd.periodId } : {}),
      ...('parentPeriodId' in pd && pd.parentPeriodId !== undefined ? { parentPeriodId: pd.parentPeriodId } : {}),
      statement: pd.statement,
      start: 'start' in pd ? pd.start : undefined,
      end: 'end' in pd ? pd.end : undefined,
      ...('conditionAssessment' in pd && pd.conditionAssessment !== undefined
        ? { conditionAssessment: pd.conditionAssessment }
        : {}),
      ...('afflictionAssessed' in pd && pd.afflictionAssessed !== undefined
        ? { afflictionAssessed: pd.afflictionAssessed }
        : {}),
      ...('expressionAnalysisStatus' in pd && pd.expressionAnalysisStatus !== undefined
        ? { expressionAnalysisStatus: pd.expressionAnalysisStatus }
        : {}),
      ...('diagnostics' in pd && pd.diagnostics !== undefined
        ? { diagnostics: [...pd.diagnostics] }
        : {}),
      ...('evidenceTally' in pd && pd.evidenceTally !== undefined
        ? { evidenceTally: pd.evidenceTally }
        : {}),
      ...('reason' in pd && pd.reason !== undefined
        ? { reason: pd.reason }
        : {})
    });
  }

  return periods;
}

function mapQualifications(raw?: readonly LifeAnalysisQualification[]): readonly ProductQualification[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw.map((q) => ({
    type: String(q.type || 'GENERAL'),
    severity: (q.severity?.toUpperCase() === 'HIGH' || q.severity?.toUpperCase() === 'LOW') ? q.severity.toUpperCase() : 'MEDIUM',
    description: String(q.description || q.statement || '')
  }));
}

export function mapEvidenceItems(
  rawList?: readonly any[],
  fallbackDomain: string = 'GENERAL'
): readonly ProductEvidence[] {
  if (!rawList || !Array.isArray(rawList)) return [];

  return rawList.map((item, idx) => {
    // If already a ProductEvidence object with id, title, statement, etc., preserve it fully!
    if (item && typeof item === 'object' && 'id' in item && 'direction' in item && 'role' in item) {
      return {
        id: String(item.id),
        title: String(item.title || item.id),
        statement: String(item.statement || ''),
        direction: item.direction,
        role: item.role,
        source: String(item.source || fallbackDomain),
        sourceType: typeof item.sourceType === 'string' ? item.sourceType : undefined,
        phase: typeof item.phase === 'string' ? item.phase : undefined,
        dimension: typeof item.dimension === 'string' ? item.dimension : undefined,
        house: Number.isInteger(item.house) ? item.house : undefined,
        houses: Array.isArray(item.houses)
          ? item.houses.filter((house: unknown): house is number => Number.isInteger(house))
          : undefined,
        planet: typeof item.planet === 'string' ? item.planet : undefined,
        ruleId: item.ruleId ? String(item.ruleId) : undefined,
        derivedFromIds: Array.isArray(item.derivedFromIds)
          ? [...item.derivedFromIds]
          : Array.isArray(item.provenance?.derivedFromIds)
            ? [...item.provenance.derivedFromIds]
            : Array.isArray(item.relatedEvidenceIds)
              ? [...item.relatedEvidenceIds]
              : undefined
      };
    }

    const id = item.id || `ev_${fallbackDomain.toLowerCase()}_${idx + 1}`;
    const role: ProductEvidenceRole =
      item.role === 'PRIMARY' ||
        item.role === 'SUPPORTING' ||
        item.role === 'CHALLENGING' ||
        item.role === 'MODIFIER' ||
        item.role === 'REFINEMENT' ||
        item.role === 'CONFLICTING'
        ? item.role
        : 'SUPPORTING';

    const direction: ProductDirection =
      item.direction ||
      (item.provenance?.effect === 'CHALLENGE' || item.polarity === 'CHALLENGING'
        ? 'CHALLENGE'
        : item.provenance?.effect === 'MIXED' || item.polarity === 'CONFLICTING'
          ? 'MIXED'
          : item.provenance?.effect === 'NEUTRAL' || item.polarity === 'NEUTRAL'
            ? 'NEUTRAL'
            : item.provenance?.effect === 'SUPPORT' || item.polarity === 'SUPPORTING'
              ? 'SUPPORT'
              : role === 'CHALLENGING'
                ? 'CHALLENGE'
                : role === 'CONFLICTING'
                  ? 'MIXED'
                  : 'SUPPORT');

    return {
      id: String(id),
      title: typeof item.title === 'string' ? item.title : '',
      statement: String(item.statement || item.description || ''),
      direction,
      role,
      source: String(item.source || fallbackDomain),
      sourceType: typeof item.sourceType === 'string' ? item.sourceType : undefined,
      phase: typeof item.phase === 'string' ? item.phase : undefined,
      dimension: typeof item.dimension === 'string' ? item.dimension : undefined,
      house: Number.isInteger(item.house) ? item.house : undefined,
      houses: Array.isArray(item.houses)
        ? item.houses.filter((house: unknown): house is number => Number.isInteger(house))
        : undefined,
      planet: typeof item.planet === 'string' ? item.planet : undefined,
      ruleId: item.ruleId ? String(item.ruleId) : undefined,
      derivedFromIds: Array.isArray(item.derivedFromIds)
        ? [...item.derivedFromIds]
        : Array.isArray(item.provenance?.derivedFromIds)
          ? [...item.provenance.derivedFromIds]
          : Array.isArray(item.relatedEvidenceIds)
            ? [...item.relatedEvidenceIds]
            : undefined
    };
  });
}

/**
 * Normalizes a domain status signal into canonical ConclusionStatus.
 * Exhaustive mapping boundary with no unsafe casting.
 */
export function mapConclusionStatus(val?: string): ConclusionStatus {
  if (!val) return 'UNAVAILABLE';
  const u = val.trim().toUpperCase();
  switch (u) {
    case 'STRONGLY_SUPPORTED':
    case 'VERY_STRONG':
    case 'FAVORABLE':
      return 'STRONGLY_SUPPORTED';
    case 'SUPPORTED':
    case 'STRONG':
      return 'SUPPORTED';
    case 'MIXED':
    case 'MODERATE':
      return 'MIXED';
    case 'CHALLENGED':
    case 'UNFAVORABLE':
      return 'CHALLENGED';
    case 'LIMITED':
    case 'WEAK':
    case 'VERY_WEAK':
      return 'LIMITED';
    case 'UNAVAILABLE':
      return 'UNAVAILABLE';
    default:
      return 'UNAVAILABLE';
  }
}

function mapCareerAnalyticalAxes(
  axes: CareerAnalyticalAxes
): ProductCareerAnalyticalAxes {
  const mapAxis = <T, TAxis extends ProductCareerAnalyticalAxes['promise']['axis']>(axis: {
    readonly status: ProductCareerAnalyticalAxes['promise']['status'];
    readonly result: T | null;
    readonly supportingEvidenceOccurrenceIds: readonly string[];
    readonly conflictingEvidenceOccurrenceIds: readonly string[];
    readonly ruleIds: readonly string[];
    readonly coverage: ProductCareerAnalyticalAxes['promise']['coverage'];
    readonly confidence: ProductCareerAnalyticalAxes['promise']['confidence'];
    readonly methodVersion: string;
    readonly unavailableReason?: string;
    readonly diagnostic?: string;
    readonly diagnostics?: readonly string[];
    readonly axis: TAxis;
  }) => ({
    ...axis,
    supportingEvidenceOccurrenceIds: [...axis.supportingEvidenceOccurrenceIds],
    conflictingEvidenceOccurrenceIds: [...axis.conflictingEvidenceOccurrenceIds],
    ruleIds: [...axis.ruleIds],
    coverage: {
      ...axis.coverage,
      availableSources: [...axis.coverage.availableSources],
      missingSources: [...axis.coverage.missingSources]
    },
    confidence: { ...axis.confidence },
    diagnostics: axis.diagnostics ? [...axis.diagnostics] : undefined
  });

  return {
    version: axes.version,
    promise: {
      ...mapAxis(axes.promise),
      result: axes.promise.result ? { ...axes.promise.result } : null
    },
    activation: {
      ...mapAxis(axes.activation),
      result: axes.activation.result ? { ...axes.activation.result } : null
    },
    sustainability: {
      ...mapAxis(axes.sustainability),
      result: axes.sustainability.result ? { ...axes.sustainability.result } : null
    },
    risk: {
      ...mapAxis(axes.risk),
      result: axes.risk.result ? { ...axes.risk.result } : null
    },
    timing: {
      ...mapAxis(axes.timing),
      result: axes.timing.result
        ? {
            ...axes.timing.result,
            candidateWindows: axes.timing.result.candidateWindows.map(window => ({
              ...window,
              activatedPromiseEvidenceIds: [...window.activatedPromiseEvidenceIds],
              supportingEvidenceOccurrenceIds: [...window.supportingEvidenceOccurrenceIds],
              ruleIds: [...window.ruleIds]
            })),
            untimedLevels: [...axes.timing.result.untimedLevels]
          }
        : null
    }
  };
}

function mapCareerOutcomeAnalysis(value: CareerOutcomeAnalysis): ProductCareerOutcomeAnalysis {
  return {
    reasoningVersion: value.reasoningVersion,
    methodVersion: value.methodVersion,
    status: value.status,
    candidateOutcomes: value.candidateOutcomes.map(candidate => ({
      ...candidate,
      timing: { ...candidate.timing },
      supportingEvidence: {
        natalPromiseOccurrenceIds: [...candidate.supportingEvidence.natalPromiseOccurrenceIds],
        activationOccurrenceIds: [...candidate.supportingEvidence.activationOccurrenceIds],
        candidateEventEvidenceIds: [...candidate.supportingEvidence.candidateEventEvidenceIds],
        ruleIds: [...candidate.supportingEvidence.ruleIds]
      },
      executionConditions: {
        ...candidate.executionConditions,
        requiredChecks: [...candidate.executionConditions.requiredChecks]
      },
      counterIndications: {
        ...candidate.counterIndications,
        evidenceOccurrenceIds: [...candidate.counterIndications.evidenceOccurrenceIds],
        conflicts: candidate.counterIndications.conflicts.map(conflict => ({
          ...conflict,
          evidenceIdentityIds: [...conflict.evidenceIdentityIds]
        }))
      }
    })),
    observedOutcomes: value.observedOutcomes.map(outcome => ({ ...outcome })),
    diagnostics: [...value.diagnostics],
    guaranteedOutcomeAvailable: false,
    numericProbabilityAvailable: false,
    statement: value.statement
  };
}


function mapCareerProfessionRanking(value?: CareerProfessionRanking): ProductCareerProfessionRanking {
  if (!value) {
    return {
      policyVersion: 'B04-PROFESSION-RANKING-v1',
      status: 'UNAVAILABLE',
      rankedCandidates: [],
      diagnostics: ['PROFESSION_RANKING_NOT_AVAILABLE_FROM_LEGACY_INPUT']
    };
  }
  return {
    policyVersion: value.policyVersion,
    status: value.status,
    rankedCandidates: value.rankedCandidates.map(candidate => ({
      candidateId: candidate.candidateId,
      domain: candidate.domain,
      family: candidate.family,
      rank: candidate.rank,
      score: candidate.score,
      scoreContributions: candidate.scoreContributions.map(contribution => ({ ...contribution })),
      confidence: candidate.confidence,
      confidenceReasons: [...candidate.confidenceReasons],
      evidenceCoverage: { ...candidate.evidenceCoverage },
      supportingCandidateIds: [...candidate.supportingCandidateIds],
      ruleIds: [...candidate.ruleIds],
      supportingEvidenceOccurrenceIds: [...candidate.supportingEvidenceOccurrenceIds],
      d10EvidenceOccurrenceIds: [...candidate.d10EvidenceOccurrenceIds],
      d10Direction: candidate.d10Direction,
      counterEvidenceOccurrenceIds: [...candidate.counterEvidenceOccurrenceIds],
      semanticIdentityKeys: [...candidate.semanticIdentityKeys],
      rootIdentityKeys: [...candidate.rootIdentityKeys],
      d10Status: candidate.d10Status,
      reasons: [...candidate.reasons],
      counterEvidenceReasons: [...candidate.counterEvidenceReasons],
      alternativeExplanation: candidate.alternativeExplanation
    })),
    diagnostics: [...value.diagnostics]
  };
}

function mapCareerEventTimeline(value: CareerEventTimelineAnalysis): ProductCareerEventTimeline {
  return {
    reasoningVersion: value.reasoningVersion,
    methodVersion: value.methodVersion,
    status: value.status,
    taxonomy: value.taxonomy.map(item => ({
      eventType: item.eventType,
      validationStatus: item.validationStatus,
      requiredEvidence: [...item.requiredEvidence],
      validationGap: item.validationGap,
      releaseEnabled: false
    })),
    eventCandidates: value.eventCandidates.map(candidate => ({
      candidateId: candidate.candidateId,
      eventType: candidate.eventType,
      status: candidate.status,
      sourceWindowId: candidate.sourceWindowId,
      timing: { ...candidate.timing },
      evidenceOccurrenceIds: [...candidate.evidenceOccurrenceIds],
      semanticIdentityIds: [...candidate.semanticIdentityIds],
      rootIdentityKeys: [...candidate.rootIdentityKeys],
      ruleIds: [...candidate.ruleIds],
      counterEvidenceOccurrenceIds: [...candidate.counterEvidenceOccurrenceIds],
      limitations: [...candidate.limitations],
      guarantee: 'NONE',
      numericProbabilityAvailable: false
    })),
    genericWindows: value.genericWindows.map(window => ({
      windowId: window.windowId,
      sourceEventId: window.sourceEventId,
      genericType: window.genericType,
      status: window.status,
      specificEventInference: window.specificEventInference,
      timing: { ...window.timing },
      opportunityId: window.opportunityId,
      activationId: window.activationId,
      qualificationBasis: window.qualificationBasis,
      conditions: [...window.conditions],
      counterEvidenceOccurrenceIds: [...window.counterEvidenceOccurrenceIds],
      evidence: {
        semanticIdentityIds: [...window.evidence.semanticIdentityIds],
        occurrenceIds: [...window.evidence.occurrenceIds],
        rootIdentityKeys: [...window.evidence.rootIdentityKeys],
        ruleIds: [...window.evidence.ruleIds]
      },
      limitations: [...window.limitations]
    })),
    observedOutcomeReportIds: [...value.observedOutcomeReportIds],
    diagnostics: [...value.diagnostics],
    guaranteedEventsAvailable: false,
    numericProbabilityAvailable: false,
    statement: value.statement
  };
}

/** Snapshot only: the domain has already resolved scope, evidence and status. */
export function mapCareerNatalPathwayAssessment(source: ProductCareerNatalPathwayAssessment): ProductCareerNatalPathwayAssessment {
  return Object.freeze({
    ...source,
    confidence: Object.freeze({ ...source.confidence }),
    practicalAssessment: Object.freeze({ ...source.practicalAssessment }),
    timingOutcomeCorroboration: Object.freeze({ ...source.timingOutcomeCorroboration }),
    diagnostics: Object.freeze(source.diagnostics.map(item => Object.freeze({ ...item }))),
    modes: Object.freeze(source.modes.map(mode => Object.freeze({
      ...mode,
      evidence: Object.freeze(mode.evidence.map(item => Object.freeze({
        ...item,
        scopedHouseIds: Object.freeze([...item.scopedHouseIds]),
        patternHouseIds: Object.freeze([...item.patternHouseIds]),
        establishingEvidenceIds: Object.freeze([...item.establishingEvidenceIds]),
        // Preserve the distinction between a split trace and a legacy unsplit snapshot.
        ...(item.structuralEvidenceIds !== undefined
          ? { structuralEvidenceIds: Object.freeze([...item.structuralEvidenceIds]) } : {}),
        establishingRelationshipIds: Object.freeze([...item.establishingRelationshipIds]),
        patternClassificationEvidenceIds: Object.freeze([...item.patternClassificationEvidenceIds]),
        patternClassificationRuleIds: Object.freeze([...item.patternClassificationRuleIds]),
        participantIds: Object.freeze([...item.participantIds])
      })))
    })))
  });
}

function mapCareerPathwayAnalysis(source: CareerPathwayAnalysis): ProductCareerPathwayAnalysis {
  const mapMode = (mode: CareerPathwayAnalysis['employment']): ProductCareerPathwayAnalysis['employment'] => ({
    mode: mode.mode,
    status: mode.status,
    candidates: mode.candidates.map(candidate => ({
      candidateId: candidate.candidateId,
      qualification: candidate.qualification,
      sourceEventId: candidate.sourceEventId,
      opportunityId: candidate.opportunityId,
      activationId: candidate.activationId,
      timing: { ...candidate.timing },
      supportingEvidenceOccurrenceIds: [...candidate.supportingEvidenceOccurrenceIds],
      ruleIds: [...candidate.ruleIds],
      counterEvidenceOccurrenceIds: [...candidate.counterEvidenceOccurrenceIds],
      counterIndicationSeverity: candidate.counterIndicationSeverity
    })),
    candidateCount: mode.candidateCount,
    supportedCandidateCount: mode.supportedCandidateCount,
    conditionalCandidateCount: mode.conditionalCandidateCount,
    supportingEvidenceOccurrenceIds: [...mode.supportingEvidenceOccurrenceIds],
    ruleIds: [...mode.ruleIds],
    counterEvidenceOccurrenceIds: [...mode.counterEvidenceOccurrenceIds],
    practicalExecution: mode.practicalExecution,
    financialReadiness: mode.financialReadiness,
    personalPreference: mode.personalPreference
  });

  return {
    reasoningVersion: source.reasoningVersion,
    methodVersion: source.methodVersion,
    sourceReasoningVersion: source.sourceReasoningVersion,
    sourceMethodVersion: source.sourceMethodVersion,
    status: source.status,
    verdict: source.verdict,
    employment: mapMode(source.employment),
    independent: mapMode(source.independent),
    otherCareerCandidateCount: source.otherCareerCandidateCount,
    confidence: { ...source.confidence },
    guaranteedOutcomeAvailable: source.guaranteedOutcomeAvailable,
    numericProbabilityAvailable: source.numericProbabilityAvailable,
    suitabilityAvailable: source.suitabilityAvailable,
    diagnostics: [...source.diagnostics],
    statement: source.statement,
    limitations: [...source.limitations]
  };
}

/**
 * Preserve the original C9 hierarchy findings at the product boundary.
 * Aggregate DomainEvidence rows remain intact for existing consumers. The
 * hierarchy already owns each finding's ID and level membership; neither
 * planet matching nor the aggregate row's identity establishes this link.
 * The product role vocabulary cannot represent C9 evidence categories;
 * map the hierarchy's direction to the existing presentation role, while
 * keeping its original category in dimension.
 */
export function projectCareerHierarchyEvidence(
  canonical: import('../../domain/career/careerDasha/careerDashaCanonicalTypes').CareerDashaCanonicalAnalysis | undefined,
  periods: readonly ProductDashaPeriod[]
): { evidence: readonly ProductEvidence[]; periods: readonly ProductDashaPeriod[] } {
  const hierarchy = canonical?.hierarchy;
  if (!hierarchy) return { evidence: [], periods };
  const evidence: ProductEvidence[] = [];
  const owners = new Map<string, Set<string>>();
  for (const activation of [hierarchy.md, hierarchy.ad, hierarchy.pd]) {
    if (!activation) continue;
    for (const row of activation.evidence) {
      const levels = owners.get(row.id) ?? new Set<string>();
      levels.add(activation.level);
      owners.set(row.id, levels);
    }
  }
  const mappedPeriods = periods.map(period => {
    const activation = period.level === 'MD' ? hierarchy.md :
      period.level === 'AD' ? hierarchy.ad : hierarchy.pd;
    if (!activation || activation.level !== period.level ||
      !activation.periodId || !period.periodId ||
      activation.periodId !== period.periodId ||
      activation.parentPeriodId !== period.parentPeriodId) return period;
    if (period.level === 'MD') {
      if (period.parentPeriodId !== undefined) return period;
    } else {
      const parentLevel = period.level === 'AD' ? 'MD' : 'AD';
      const parent = periods.find(candidate => candidate.level === parentLevel);
      const parentActivation = parentLevel === 'MD' ? hierarchy.md : hierarchy.ad;
      if (!period.parentPeriodId || period.parentPeriodId !== parent?.periodId ||
        period.parentPeriodId !== parentActivation?.periodId) return period;
    }
    const seen = new Set<string>();
    const rows = activation.evidence.filter(row => {
      if (row.level !== period.level || !row.id || owners.get(row.id)?.size !== 1 ||
        periods.some(other => other.level !== period.level && other.evidenceIds.includes(row.id)) ||
        seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
    for (const row of rows) {
      const direction = row.direction ?? 'UNAVAILABLE';
      const role: ProductEvidenceRole = direction === 'CHALLENGE' ? 'CHALLENGING' :
        direction === 'SUPPORT' ? 'SUPPORTING' :
          direction === 'MIXED' ? 'CONFLICTING' : 'NEUTRAL';
      evidence.push({
        id: row.id,
        title: '',
        statement: row.statement,
        source: 'C9_DASHA',
        sourceType: row.planet ? 'PLANET' : undefined,
        phase: 'DASHA_ACTIVATION',
        dimension: row.role,
        direction,
        role,
        planet: row.planet,
        // Do not select an arbitrary rule when several contributed.
        ruleId: row.activationRuleIds.length === 1 ? row.activationRuleIds[0] : undefined,
        derivedFromIds: [...row.sourceIds]
      });
    }
    return { ...period, evidenceIds: [...new Set([...period.evidenceIds, ...rows.map(row => row.id)])] };
  });
  return { evidence, periods: mappedPeriods };
}

/**
 * Reconcile collisions at the owning product boundary, before CareerViewModel
 * first-wins deduplication. A same-ID aggregate is replaceable only when it
 * already belongs to the same verified period and agrees with the hierarchy
 * finding's direction, statement and any supplied participant/rule/category.
 * A matching ID alone, planet alone, or rule alone is not identity proof.
 * Unverified collisions retain the existing record for technical inspection,
 * reject the new row/link and emit one occurrence-scoped diagnostic.
 *
 * ProductWarning.evidenceId carries the exact occurrence reference;
 * message is descriptive copy only.
 */
export function reconcileCareerHierarchyEvidence(
  existing: readonly ProductEvidence[],
  originalPeriods: readonly ProductDashaPeriod[],
  projection: { evidence: readonly ProductEvidence[]; periods: readonly ProductDashaPeriod[] }
): { evidence: readonly ProductEvidence[]; periods: readonly ProductDashaPeriod[]; warnings: readonly ProductWarning[] } {
  const replacements = new Map<string, ProductEvidence>();
  const additions: ProductEvidence[] = [];
  const conflicts = new Set<string>();
  for (const row of projection.evidence) {
    const matches = existing.filter(item => item.id === row.id);
    if (matches.length === 0) {
      additions.push(row);
      continue;
    }
    const originalOwners = originalPeriods.filter(period => period.evidenceIds.includes(row.id));
    const projectedOwners = projection.periods.filter(period => period.evidenceIds.includes(row.id));
    const sameMembership = originalOwners.length === 1 && projectedOwners.length === 1 &&
      originalOwners[0].level === projectedOwners[0].level &&
      Boolean(originalOwners[0].periodId) &&
      originalOwners[0].periodId === projectedOwners[0].periodId;
    const sameOccurrence = sameMembership && matches.every(item =>
      (item.source === 'DASHA' || item.source === 'C9_DASHA') &&
      item.phase === 'DASHA_ACTIVATION' &&
      item.direction === row.direction && item.statement === row.statement &&
      (item.planet === undefined || item.planet === row.planet) &&
      (item.ruleId === undefined || item.ruleId === row.ruleId) &&
      (item.dimension === undefined || item.dimension === row.dimension) &&
      (item.source !== 'C9_DASHA' || item.role === row.role)
    );
    if (sameOccurrence) replacements.set(row.id, row);
    else conflicts.add(row.id);
  }
  const replaced = new Set<string>();
  const evidence = existing.flatMap(item => {
    const replacement = replacements.get(item.id);
    if (!replacement || conflicts.has(item.id)) return [item];
    if (replaced.has(item.id)) return [];
    replaced.add(item.id);
    return [replacement];
  });
  const periods = projection.periods.map(period => ({
    ...period,
    // Never authorize a conflicting occurrence through a newly projected link.
    evidenceIds: period.evidenceIds.filter(id => !conflicts.has(id) ||
      originalPeriods.some(original => original.level === period.level && original.evidenceIds.includes(id)))
  }));
  return {
    evidence: [...evidence, ...additions.filter(row => !conflicts.has(row.id))],
    periods,
    warnings: [...conflicts].map(evidenceId => ({
      code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT',
      domain: 'CAREER',
      severity: 'INFO',
      message: 'Career evidence occurrence identity conflict.',
      evidenceId
    }))
  };
}

function mapCareer(
  viewModel: LifeAnalysisViewModel,
  explicitEvidence?: readonly ProductEvidence[],
  canonicalCareerFoundation?: CanonicalCareerFoundation,
  canonicalDasha?: import('../../domain/career/careerDasha/careerDashaCanonicalTypes').CareerDashaCanonicalAnalysis,
  projectionWarnings: ProductWarning[] = [],
  canonicalD10?: import('../../domain/career/careerD10/careerD10CanonicalTypes').CareerD10CanonicalAnalysis,
  canonicalNatalPathways?: ProductCareerNatalPathwayAssessment,
  canonicalTiming?: CareerTimingProduct
): CareerProductAnalysis {
  const detail = viewModel.careerDetail;
  const natalPathways = canonicalNatalPathways ?? detail?.careerNatalPathwayAssessment;

  const evidence =
    explicitEvidence && explicitEvidence.length > 0
      ? explicitEvidence
      : viewModel.careerWhy?.factors
        ? mapEvidenceItems(viewModel.careerWhy.factors, 'CAREER')
        : viewModel.careerWhy?.evidence
          ? mapEvidenceItems(viewModel.careerWhy.evidence, 'CAREER')
          : mapEvidenceItems(viewModel.evidence.filter((e) => e.domain === 'CAREER'), 'CAREER');

  const originalPeriods = canonicalDasha && canonicalTiming
    ? mapCanonicalCareerPeriods(canonicalTiming)
    : mapDashaPeriods(detail?.timing);
  const hierarchyProjection = projectCareerHierarchyEvidence(canonicalDasha, originalPeriods);
  const reconciled = reconcileCareerHierarchyEvidence(evidence, originalPeriods, hierarchyProjection);
  projectionWarnings.push(...reconciled.warnings);
  const dashaPeriods = reconciled.periods;
  const quarantinedPatternIds = new Set(
    canonicalCareerFoundation?.quarantineRecords.map(record => record.patternId) ?? []
  );
  const patternQualifications: readonly ProductCareerPatternQualification[] | undefined =
    canonicalCareerFoundation
      ? canonicalCareerFoundation.patternQualifications
          .filter(({ qualifiedPattern }) => !quarantinedPatternIds.has(qualifiedPattern.patternId))
          .map(({ qualifiedPattern }) => ({
            patternId: qualifiedPattern.patternId,
            classification: qualifiedPattern.classification,
            name: qualifiedPattern.name,
            status: qualifiedPattern.status,
            explanation: qualifiedPattern.explanation,
            dimensions: { careerRelevance: qualifiedPattern.dimensions.careerRelevance },
            policyEvidence: qualifiedPattern.policyEvidence.map(evidence => ({
              sourceType: evidence.sourceType,
              dimension: evidence.dimension,
              relationshipIds: [...evidence.relationshipIds],
              explanation: evidence.explanation,
              ...(evidence.disposition ? { disposition: evidence.disposition } : {})
            })),
            ...(qualifiedPattern.decisionReasonCodes !== undefined
              ? {
                  decisionReasonCodes: qualifiedPattern.decisionReasonCodes.map(reason => ({ ...reason }))
                }
              : {}),
            decisionBlockingReasons: qualifiedPattern.decisionBlockingReasons,
            deferredDimensions: qualifiedPattern.deferredDimensions,
            participants: qualifiedPattern.participants.map(participant => {
              const conditionSource = participant.conditionSource;
              return {
                planet: participant.planet,
                relevance: participant.relevance,
                condition: participant.condition,
                sourceCondition: conditionSource?.condition,
                conditionAssessment: conditionSource?.assessment,
                combustion: conditionSource?.combustion,
                affliction: conditionSource?.affliction,
                dignity: conditionSource?.dignity,
                positiveFactorLabels: conditionSource?.positiveFactors.map(factor => factor.type) ?? [],
                negativeFactorLabels: conditionSource?.negativeFactors.map(factor => factor.type) ?? []
              };
            })
          }))
      : undefined;

  // DomainSummary.status normalizes natal strength, not the C11 verdict.
  const c11 = detail?.canonicalFinalSynthesis;
  const careerStatus = mapConclusionStatus(c11?.finalStatus);
  // Headline/statement come exclusively from the C11-owned presentation
  // object. Diagnostic fields (c11.statement, detail.headline/statement,
  // promiseHeadline/promiseStatement) are never presentation sources, so no
  // enum-bearing text can reach the product surface.
  const headline = c11?.presentation?.headline;
  const statement = c11?.presentation?.statement;

  return {
    ...(detail?.careerNarrativeProjection ? { narrativeProjection: detail.careerNarrativeProjection } : {}),
    ...(detail?.integratedInterpretation ? { integratedInterpretation: detail.integratedInterpretation } : {}),
    status: careerStatus,
    analyticalAxes: detail?.analyticalAxes
      ? mapCareerAnalyticalAxes(detail.analyticalAxes)
      : undefined,
    outcomeQualification: detail?.careerOutcomeAnalysis
      ? mapCareerOutcomeAnalysis(detail.careerOutcomeAnalysis)
      : undefined,
    ...(natalPathways ? { natalPathways: mapCareerNatalPathwayAssessment(natalPathways) } : {}),
    pathwayPotential: detail?.careerOutcomeAnalysis
      ? mapCareerPathwayAnalysis(analyzeCareerPathways({ outcomeAnalysis: detail.careerOutcomeAnalysis }))
      : undefined,
    eventTimeline: detail?.careerEventTimeline
      ? mapCareerEventTimeline(detail.careerEventTimeline)
      : undefined,
    ...(detail?.careerOrchestrationQuarantineRecords
      ? {
          quarantineRecords: detail.careerOrchestrationQuarantineRecords.map(record => ({
            patternId: record.patternId,
            stage: record.stage,
            reason: record.reason,
            rejectedRecordCount: record.rejectedRecordCount,
            differingFields: [...record.differingFields],
            relatedIds: [...record.relatedIds]
          }))
        }
      : {}),
    promise: {
      status: careerStatus,
      strength: c11?.natalStrength ?? 'UNAVAILABLE',
      confidence: c11?.confidence ? mapConfidence(c11.confidence) : 'UNAVAILABLE',
      headline,
      statement,
      dominantManifestations: detail?.dominantManifestations
        ? [...detail.dominantManifestations]
        : detail?.manifestations
          ? [...detail.manifestations]
          : []
    },
    expression: detail
      ? {
        analysisStatus: detail.canonicalExpressionAnalysis ? 'EXECUTED' as const : 'ABSENT' as const,
        primaryStyle: detail.capacityLevel ? String(detail.capacityLevel) : undefined,
        leadershipPotential: detail.actionableTakeaways?.[0],
        secondaryTraits: detail.actionableTakeaways?.slice(1),
        ...(detail.c8ExpressionCoverage ? { coverageSummary: detail.c8ExpressionCoverage } : {}),
        candidates: detail.canonicalExpressionAnalysis?.expressions.map(candidate => ({
          expressionId: candidate.expressionId,
          expressionType: candidate.expressionType,
          qualificationStatus: candidate.qualificationStatus
        }))
      }
      : undefined,
    profession: detail?.profession ? {
      available: detail.profession.status !== 'INSUFFICIENT_DATA',
      status: detail.profession.status,
      candidates: detail.profession.candidates.map(c => ({
        candidateId: c.candidateId,
        domain: c.domain,
        family: c.family,
        basis: c.basis,
        ...(c.rankingAssessment ? { rankingAssessment: c.rankingAssessment } : {}),
        expressionTypes: c.expressionTypes,
        mechanismTypes: c.mechanismTypes,
        patternIds: c.patternIds,
        d10Status: c.d10Status,
        evidenceOccurrenceIds: [...(c.evidenceOccurrenceIds ?? [])],
        semanticIdentityKeys: [...(c.semanticIdentityKeys ?? [])],
        rootIdentityKeys: [...(c.rootIdentityKeys ?? [])],
        d10Qualification: c.d10Qualification ? {
          status: c.d10Qualification.status,
          assessmentExpressionIds: c.d10Qualification.assessmentExpressionIds,
          assessmentFactorIds: c.d10Qualification.assessmentFactorIds,
          direction: c.d10Qualification.direction,
          effects: [...c.d10Qualification.effects],
          evidenceOccurrenceIds: [...c.d10Qualification.evidenceOccurrenceIds],
          counterEvidenceOccurrenceIds: [...c.d10Qualification.counterEvidenceOccurrenceIds],
          rootIdentityKeys: [...c.d10Qualification.rootIdentityKeys]
        } : undefined,
        evidence: c.evidence.map(e => ({
          evidenceId: e.evidenceId,
          basis: e.basis,
          sourceIds: e.sourceIds,
          ruleId: e.ruleId,
          statement: e.statement,
          linkage: e.linkage,
          resolvedMechanismIds: e.resolvedMechanismIds,
          unresolvedMechanismIds: e.unresolvedMechanismIds
        })),
        domainEvidenceIds: c.domainEvidenceIds,
        relatedEvidenceIds: c.relatedEvidenceIds ?? [],
        ruleId: c.ruleId
      })),
      unresolvedExpressionTypes: detail.profession.unresolvedExpressionTypes,
      mappedTypes: detail.profession.mappedTypes,
      missingInputs: detail.profession.missingInputs,
      diagnostics: detail.profession.diagnostics ?? [],
      d10Status: deriveAggregateD10Status(detail.profession.candidates),
      stageCounts: detail.profession.stageCounts,
      ...(patternQualifications !== undefined ? { patternQualifications } : {}),
      ranking: mapCareerProfessionRanking(detail.profession.ranking)
    } : undefined,
    d10: {
      relationship: mapD10Relationship(detail?.d10Relationship ? String(detail.d10Relationship) : undefined),
      statement: detail?.d10Statement,
      ...(canonicalD10 ? { analyticalQualification: {
        availability: canonicalD10.availability, d10Direction: canonicalD10.d10Direction,
        d10Effect: canonicalD10.d10Effect, d10Strength: canonicalD10.d10Strength,
        qualifiedDirection: canonicalD10.qualifiedDirection,
        natalPromisePreserved: canonicalD10.natalPromisePreserved,
        assessmentCoverage: canonicalD10.assessmentCoverage, expressionAssessments: canonicalD10.expressionAssessments,
        chartFacts: canonicalD10.chartFacts, chartAssessment: canonicalD10.chartAssessment
      } } : {})
    },
    activation: {
      dasha: {
        status: canonicalDasha ? (canonicalTiming?.status === 'AVAILABLE' ? 'AVAILABLE' : 'UNAVAILABLE') :
          (dashaPeriods.length > 0 || detail?.timing?.status === 'AVAILABLE' ? 'AVAILABLE' : 'UNAVAILABLE'),
        periods: dashaPeriods,
        ...(canonicalDasha ? {
          canonicalOverallEffect: canonicalDasha.overallEffect,
          canonicalOverallDirection: canonicalDasha.overallDirection,
          canonicalOverallStrength: canonicalDasha.overallStrength,
          canonicalSemanticStatus: canonicalDasha.semanticStatus,
          canonicalResolutionStatus: canonicalDasha.resolutionStatus,
          ...(canonicalTiming?.missingPratyantardasha ? { missingPratyantardasha: canonicalTiming.missingPratyantardasha } : {})
        } : {}),
        ...(canonicalDasha?.hierarchy
          ? {
              hierarchyAssessment: {
                overallEffect: canonicalDasha.hierarchy.overallEffect,
                overallDirection: canonicalDasha.hierarchy.overallDirection,
                overallStrength: canonicalDasha.hierarchy.overallStrength,
                dominantLevel: canonicalDasha.hierarchy.dominantLevel,
                governingLevel: canonicalDasha.hierarchy.governingLevel,
                relationshipAssessment: canonicalDasha.hierarchy.relationshipAssessment,
                subordinateRefinements: canonicalDasha.hierarchy.subordinateRefinements,
                concurrentChallenge: canonicalDasha.hierarchy.concurrentChallenge,
                diagnostics: canonicalDasha.hierarchy.diagnostics,
                resolutionStatus: canonicalDasha.hierarchy.resolutionStatus,
                statement: canonicalDasha.hierarchy.statement,
                diagnosticCodes: [...(canonicalDasha.hierarchy.diagnosticCodes ?? [])],
                ...(canonicalDasha.hierarchy.rationale
                  ? { rationale: canonicalDasha.hierarchy.rationale }
                  : {})
              }
            }
          : {}),
        // These fields are C11-owned presentation facts, not C9 hierarchy verdicts.
        currentActivation: canonicalDasha ? (c11 && c11.finalStatus !== 'INSUFFICIENT_DATA' ? detail?.currentActivation : undefined)
          : detail?.timing?.status === 'AVAILABLE' ? detail.timing.currentActivation || detail.currentActivation : undefined,
        currentPressure: canonicalDasha ? (c11 && c11.finalStatus !== 'INSUFFICIENT_DATA' ? detail?.currentPressure : undefined)
          : detail?.timing?.status === 'AVAILABLE' ? detail.timing.currentPressure || detail.currentPressure : undefined
      },
      transit: {
        status: (detail?.timing?.transitEffect || detail?.currentTransitEffect) ? 'AVAILABLE' : 'UNAVAILABLE',
        effect: detail?.timing?.transitEffect ? String(detail.timing.transitEffect) : (detail?.currentTransitEffect ? String(detail.currentTransitEffect) : 'UNAVAILABLE'),
        statement: detail?.timing?.transitStatement
      }
    },
    qualifications: mapQualifications(detail?.qualifications),
    ...(detail?.planetaryQualifications ? { planetaryQualifications: detail.planetaryQualifications } : {}),
    ...(detail?.natalFoundation ? { natalFoundation: detail.natalFoundation } : {}),
    // C9 per-level hierarchy rows stay in the separate
    // careerDashaHierarchyEvidence ledger and reach consumers only through the
    // hierarchy projection (period evidenceIds + hierarchyAssessment), never
    // through the canonical career.evidence array. Reconcile still guards
    // period links and emits identity-conflict warnings.
    evidence,
    synthesis: {
      headline,
      statement,
      ...(detail?.canonicalFinalSynthesis?.statement
        ? { canonicalTraceStatement: detail.canonicalFinalSynthesis.statement }
        : {}),
      ...(detail?.canonicalFinalSynthesis ? {
        finalStatus: detail.canonicalFinalSynthesis.finalStatus,
        finalDirection: detail.canonicalFinalSynthesis.finalDirection,
        finalStrength: detail.canonicalFinalSynthesis.finalStrength,
        confidence: detail.canonicalFinalSynthesis.confidence,
        natalDirection: detail.canonicalFinalSynthesis.natalDirection,
        natalStrength: detail.canonicalFinalSynthesis.natalStrength,
        dashaDirection: detail.canonicalFinalSynthesis.dashaDirection,
        dashaEffect: detail.canonicalFinalSynthesis.dashaEffect,
        timingStatus: detail.canonicalFinalSynthesis.timingStatus
      } : {})
    }
  };
}

function mapWealth(
  viewModel: LifeAnalysisViewModel,
  explicitEvidence?: readonly ProductEvidence[],
  financialData?: WealthFinancialDataSet,
  lifecycle?: import('../../domain/wealth/wealthLifecycleTypes').WealthLifecycleAnalysis
): WealthProductAnalysis {
  const detail = viewModel.wealthDetail;
  const summary = viewModel.domains.find((d) => d.domain === 'WEALTH');
  const validatedFinancialData = financialData && validateWealthFinancialDataSet(financialData)
    ? financialData
    : undefined;
  const hasExplicitFinancialSource = (concept: 'TRADING_EXPOSURE' | 'TRADING_HISTORY'): boolean =>
    Boolean(validatedFinancialData?.data.some((datum) =>
      datum.concept === concept &&
      datum.availability === 'AVAILABLE' &&
      (datum.sourceClassification === 'USER_REPORTED_FINANCIAL_FACT' ||
        datum.sourceClassification === 'CONNECTED_FINANCIAL_SOURCE')
    ));


  const evidence =
    explicitEvidence && explicitEvidence.length > 0
      ? explicitEvidence
      : viewModel.wealthWhy?.factors
        ? mapEvidenceItems(viewModel.wealthWhy.factors, 'WEALTH')
        : viewModel.wealthWhy?.evidence
          ? mapEvidenceItems(viewModel.wealthWhy.evidence, 'WEALTH')
          : mapEvidenceItems(viewModel.evidence.filter((e) => e.domain === 'WEALTH'), 'WEALTH');

  const dashaPeriods = mapDashaPeriods(detail?.timing);

  const accumulationStatus = detail?.accumulation?.status ?? detail?.accumulationStatus;
  const accumulationStatement = detail?.accumulation?.statement;

  const gainsStatus = detail?.gains?.status ?? detail?.gainsStatus;
  const gainsStatement = detail?.gains?.statement;

  const fortuneStatus = detail?.fortune?.status ?? detail?.fortuneStatus;
  const fortuneStatement = detail?.fortune?.statement;

  const speculationStatus = detail?.speculation?.status ?? detail?.speculationStatus;
  const speculationStatement = detail?.speculation?.statement;

  return {
    ...(financialData ? { financialData } : {}),
    ...(lifecycle ? { lifecycle } : {}),
    overall: {
      status: detail?.status
        ? String(detail.status)
        : detail?.overallStatus
          ? String(detail.overallStatus)
          : detail?.natalPromise
            ? String(detail.natalPromise)
            : 'UNAVAILABLE',
      promise: detail?.promiseStatement || detail?.statement || summary?.statement || summary?.conclusion || '',
      confidence: mapConfidence(summary?.confidence),
      headline: detail?.promiseHeadline || detail?.headline || summary?.headline,
      statement: detail?.promiseStatement || detail?.statement || summary?.statement || summary?.conclusion
    },
    dimensions: {
      accumulation: {
        status: accumulationStatus ? String(accumulationStatus) : 'UNAVAILABLE',
        statement: accumulationStatement
      },
      gains: {
        status: gainsStatus ? String(gainsStatus) : 'UNAVAILABLE',
        statement: gainsStatement
      },
      fortune: {
        status: fortuneStatus ? String(fortuneStatus) : 'UNAVAILABLE',
        statement: fortuneStatement
      },
      speculation: {
        status: speculationStatus ? String(speculationStatus) : 'UNAVAILABLE',
        statement: speculationStatement
      }
    },
    d2: {
      relationship: 'UNAVAILABLE',
      statement: 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.'
    },
    activation: {
      dasha: {
        status:
          (dashaPeriods.length > 0 ||
            detail?.timing?.status === 'AVAILABLE' ||
            Boolean(detail?.timing?.currentActivation) ||
            Boolean(detail?.currentDashaEffect) ||
            Boolean(detail?.timing) ||
            Boolean(viewModel.careerDetail?.timing?.currentActivation))
            ? 'AVAILABLE'
            : 'UNAVAILABLE',
        periods: dashaPeriods,
        statement: detail?.timing?.currentActivation || (detail?.currentDashaEffect ? String(detail.currentDashaEffect) : undefined)
      },
      transit: {
        status: (detail?.timing?.transitEffect || detail?.currentTransitEffect) ? 'AVAILABLE' : 'UNAVAILABLE',
        effect: detail?.timing?.transitEffect ? String(detail.timing.transitEffect) : (detail?.currentTransitEffect ? String(detail.currentTransitEffect) : 'UNAVAILABLE'),
        statement: detail?.timing?.transitStatement
      }
    },
    speculativePropensity: {
      source: 'ASTROLOGICAL_INDICATION',
      status: speculationStatus ? mapSpeculativePropensity(String(speculationStatus)) : 'INSUFFICIENT_DATA',
      description: sanitizeSpeculativePropensityDescription(speculationStatement),
      evidenceIds: evidence
        .filter((item) =>
          item.source.toUpperCase().includes('SPECULATION') ||
          (item.ruleId ?? '').toUpperCase().includes('SPECULATION')
        )
        .map((item) => item.id),
      adviceAvailable: false
    },
    riskAndSuitability: {
      actualExposure: hasExplicitFinancialSource('TRADING_EXPOSURE') ? 'AVAILABLE' : 'UNAVAILABLE',
      tradingHistory: hasExplicitFinancialSource('TRADING_HISTORY') ? 'AVAILABLE' : 'UNAVAILABLE',
      suitability: 'UNAVAILABLE',
      suitabilityReason: 'Suitability requires a separately governed assessment and cannot be inferred from astrology or exposure facts.'
    },
    qualifications: mapQualifications(detail?.qualifications),
    evidence,
    synthesis: {
      headline: detail?.promiseHeadline || detail?.headline || summary?.headline,
      statement: detail?.promiseStatement || detail?.statement || summary?.statement || summary?.conclusion,
      ...(detail?.finalSynthesis ? {
        overallStatus: detail.finalSynthesis.finalStatus,
        dimensionStatuses: detail.finalSynthesis.dimensions ? {
          ACCUMULATION: detail.finalSynthesis.dimensions.ACCUMULATION.finalStatus,
          GAINS: detail.finalSynthesis.dimensions.GAINS.finalStatus,
          FORTUNE: detail.finalSynthesis.dimensions.FORTUNE.finalStatus,
          SPECULATION: detail.finalSynthesis.dimensions.SPECULATION.finalStatus
        } : undefined,
        promiseStatus: detail.finalSynthesis.promiseStatus,
        confidence: detail.finalSynthesis.confidence,
        natalStrength: detail.finalSynthesis.primaryStrength,
        dashaDirection: detail.finalSynthesis.activationStatus,
        timingStatus: detail.finalSynthesis.timingStatus
      } : {})
    }
  };
}

function mapDashaState(
  horoscope: Horoscope,
  career: CareerProductAnalysis,
  wealth: WealthProductAnalysis,
  asOf: string,
  temporalState?: import('../../core/analysis/AnalysisTemporalState').AnalysisTemporalState
): ProductDashaState {
  /*
   * User-facing Dasha verdict owner: C9 career.activation.dasha.periods.
   * Legacy LifeAnalysis/CW-09 Dasha synthesis is secondary evidence only and
   * must never replace, merge, or add an independent polarity to this state.
   */
  // PBA-07: Source dasha.current from temporalState.dashaInterpretation.current (canonical MD/AD/PD identity)
  // Note: The DashaInterpretation types don't have effect/evidenceIds/statement on the period nodes
  // We preserve what's available and derive the rest from activation periods
  if (temporalState?.dashaInterpretation?.current) {
    const current = temporalState.dashaInterpretation.current;
    const summary = [
      current.mahadasha ? `Mahadasha: ${current.mahadasha.planet}` : undefined,
      current.antardasha ? `Antardasha: ${current.antardasha.planet}` : undefined,
      current.pratyantardasha ? `Pratyantardasha: ${current.pratyantardasha.planet}` : undefined
    ].filter(Boolean).join(' • ');

    // Effect/evidence annotation contract: the global Dasha view is annotated
    // ONLY from career.activation.dasha.periods (the canonical C9 career
    // activation for the same MD/AD/PD lords). Wealth activation is a separate
    // domain-scoped view and must never populate the global Dasha state; when
    // career periods are absent for a level, that level's effect stays
    // UNAVAILABLE rather than borrowing a wealth-sourced effect.
    const periods = career.activation.dasha.periods;

    const project = (
      level: ProductDashaPeriod['level'],
      node: { planet: string; start: string; end: string; periodId?: string; parentPeriodId?: string } | undefined,
      role: ProductEvidenceRole
    ): ProductDashaPeriod | undefined => {
      if (!node) return undefined;
      const matches = periods.filter(p => p.canonicalRole !== undefined && p.level === level &&
        node.periodId !== undefined && p.periodId === node.periodId && p.parentPeriodId === node.parentPeriodId &&
        p.planet === node.planet && p.start === node.start && p.end === node.end);
      if (matches.length === 1) return matches[0];
      return {
        level, planet: node.planet, role, direction: 'UNAVAILABLE', effect: 'UNAVAILABLE',
        evidenceIds: [], start: node.start, end: node.end,
        ...(node.periodId !== undefined ? { periodId: node.periodId } : {}),
        ...(node.parentPeriodId !== undefined ? { parentPeriodId: node.parentPeriodId } : {})
      };
    };
    return {
      current: {
        mahadasha: project('MD', current.mahadasha, 'PRIMARY'),
        antardasha: project('AD', current.antardasha, 'MODIFIER'),
        pratyantardasha: project('PD', current.pratyantardasha, 'REFINEMENT')
      },
      asOf,
      summary: summary || undefined
    };
  }

  // Single canonical Dasha authority: when temporalState.dashaInterpretation
  // has no current MD/AD/PD interpretation, the global Dasha view is
  // explicitly unavailable. Career/wealth activation periods remain available
  // under analysis.career.activation.dasha / analysis.wealth.activation.dasha
  // but are never promoted into the global view. An empty `current` is the
  // canonical unavailable marker: selectDashaViewModel derives hero
  // availability UNAVAILABLE and an empty hierarchy from it.
  return {
    current: {},
    asOf
  };
}

function mapReasoning(
  viewModel: LifeAnalysisViewModel,
  career: CareerProductAnalysis,
  wealth: WealthProductAnalysis,
  aiExplanation?: AiExplanationResult
): ReasoningProductAnalysis {
  const nodes = [
    {
      id: 'node_career_promise',
      label: 'Career Natal Promise',
      domain: 'CAREER',
      type: 'PROMISE' as const,
      direction: mapDirection(career.promise.status),
      statement: career.promise.statement || 'Career promise evaluated from 10th house, Lagna, and lord strength.'
    },
    {
      id: 'node_career_d10',
      label: 'Dasamsa (D10) Varga',
      domain: 'CAREER',
      type: 'VARGA' as const,
      direction: career.d10.relationship === 'CONFIRMS'
        ? 'SUPPORT' as const
        : career.d10.relationship === 'UNAVAILABLE' ? 'UNAVAILABLE' as const : 'NEUTRAL' as const,
      statement: career.d10.statement || 'Dasamsa relationship evaluated against D1 vocational indicators.'
    },
    {
      id: 'node_wealth_overall',
      label: 'Wealth Overall Potential',
      domain: 'WEALTH',
      type: 'PROMISE' as const,
      direction: mapDirection(wealth.overall.status),
      statement: wealth.overall.statement || 'Wealth potential evaluated across 2nd and 11th houses.'
    },
    {
      id: 'node_overall_synthesis',
      label: 'Overall Life Domain Synthesis',
      domain: 'SYNTHESIS',
      type: 'SYNTHESIS' as const,
      direction: 'SUPPORT' as const,
      statement: viewModel.overall.statement || 'Deterministic multi-domain synthesis across all active life vectors.'
    }
  ];

  const primaryConclusions = [
    { domain: 'CAREER', conclusion: career.promise.statement || '' },
    { domain: 'WEALTH', conclusion: wealth.overall.statement || '' },
    { domain: 'SYNTHESIS', conclusion: viewModel.overall.statement || '' }
  ];

  return {
    nodes,
    primaryConclusions,
    unresolvedQuestions:
      aiExplanation && aiExplanation.kind === 'SUCCESS' && aiExplanation.unresolvedQuestions
        ? [...aiExplanation.unresolvedQuestions]
        : []
  };
}

function mapAiState(aiExplanation?: AiExplanationResult): AiProductState {
  if (!aiExplanation) {
    return {
      status: 'UNAVAILABLE'
    };
  }

  if (aiExplanation.kind === 'ERROR') {
    return {
      status: 'FAILED',
      explanationResult: aiExplanation,
      error: aiExplanation.message
    };
  }

  const status: AiProductState['status'] =
    aiExplanation.status === 'SUCCESS' || aiExplanation.status === 'PARTIAL'
      ? 'AVAILABLE'
      : 'UNAVAILABLE';

  return {
    status,
    explanation: aiExplanation.conclusion,
    conclusion: aiExplanation.conclusion,
    explanationResult: aiExplanation,
    providerInfo: {
      name: aiExplanation.providerName,
      mode: aiExplanation.routingMode
    },
    error: undefined
  };
}


export function buildAiVersionManifest(aiExplanation?: AiExplanationResult): readonly ProductAiExplanationVersionManifest[] {
  if (!aiExplanation || aiExplanation.kind !== 'SUCCESS') return Object.freeze([]);
  const component = (value: string | undefined, reason: string): ProductVersionComponent =>
    value && value.trim()
      ? Object.freeze({ status: 'RECORDED', version: value.trim(), source: 'AI_EXPLANATION_RESULT' })
      : Object.freeze({ status: 'NOT_RECORDED', reason, source: 'AI_EXPLANATION_RESULT' });
  return Object.freeze([Object.freeze({
    manifestVersion: 'D02-AI-v1' as const,
    providerId: component(aiExplanation.providerId, 'PROVIDER_ID_NOT_RETURNED'),
    providerVersion: component(aiExplanation.providerVersion, 'PROVIDER_VERSION_NOT_RETURNED'),
    model: component(aiExplanation.model, 'MODEL_NOT_RETURNED'),
    promptTemplate: component(aiExplanation.promptVersion, 'PROMPT_VERSION_NOT_RETURNED'),
    outputSchema: component(undefined, 'AI_OUTPUT_SCHEMA_VERSION_NOT_EXPOSED'),
    routingMode: component(aiExplanation.routingMode, 'ROUTING_MODE_NOT_RETURNED'),
    generatedAt: aiExplanation.generatedAt,
    task: aiExplanation.task
  })]);
}

function buildDeterministicVersionManifest(context: AnalysisContext): ProductDeterministicVersionManifest {
  const config = context.versionConfiguration;
  const make = (value: string | undefined, source: string, reason: string): ProductVersionComponent =>
    value && value.trim()
      ? Object.freeze({ status: 'RECORDED', version: value.trim(), source })
      : Object.freeze({ status: 'NOT_RECORDED', reason, source });
  const referenceDatasets = Object.freeze(Object.fromEntries(
    Object.entries(config?.referenceDatasets ?? {}).map(([key, version]) => [
      key,
      make(version, 'ANALYSIS_CONTEXT', 'REFERENCE_DATASET_VERSION_NOT_SUPPLIED')
    ])
  ));
  const replayReasons: string[] = [];
  const inputRetention = config?.inputRetention ?? 'UNKNOWN';
  const requiredCodeAvailable = config?.requiredCodeAvailable ?? null;
  const requiredDatasetsAvailable = config?.requiredDatasetsAvailable ?? null;
  const retainedInputSnapshotRef = config?.retainedInputSnapshotRef?.trim();
  const requiredInputsRetained = inputRetention === 'NOT_RETAINED' ? false
    : inputRetention === 'RETAINED_BY_CALLER' && retainedInputSnapshotRef ? true : null;
  if (requiredInputsRetained !== true) replayReasons.push(retainedInputSnapshotRef
    ? 'REQUIRED_INPUT_SNAPSHOT_NOT_CONFIRMED_RETAINED' : 'RETAINED_INPUT_SNAPSHOT_REFERENCE_MISSING');
  if (requiredCodeAvailable !== true) replayReasons.push('REQUIRED_CODE_NOT_CONFIRMED_AVAILABLE');
  if (requiredDatasetsAvailable !== true) replayReasons.push('REQUIRED_DATASETS_NOT_CONFIRMED_AVAILABLE');
  const completeRequiredVersions = [
    context.engineVersion, context.rulesVersion,
    ...Object.values(referenceDatasets).map(component => component.status === 'RECORDED' ? component.version : undefined),
    config?.careerLogic, config?.wealthLogic,
    config?.careerSynthesis, config?.wealthSynthesis,
    config?.outputSchema
  ].every(value => typeof value === 'string' && value.trim().length > 0);
  if (!completeRequiredVersions) replayReasons.push('VERSION_MANIFEST_INCOMPLETE');
  const replayable = replayReasons.length === 0;
  return Object.freeze({
    manifestVersion: 'D02-v1',
    calculationEngine: make(context.engineVersion, 'ANALYSIS_CONTEXT', 'ENGINE_VERSION_NOT_SUPPLIED'),
    referenceDatasets: Object.freeze(Object.keys(referenceDatasets).length > 0 ? referenceDatasets : {
      DEFAULT: make(undefined, 'ANALYSIS_CONTEXT', 'REFERENCE_DATASET_VERSIONS_NOT_SUPPLIED')
    }),
    ruleCatalogue: make(context.rulesVersion, 'ANALYSIS_CONTEXT', 'RULE_CATALOGUE_VERSION_NOT_SUPPLIED'),
    careerLogic: make(config?.careerLogic, 'ANALYSIS_CONTEXT', 'CAREER_LOGIC_VERSION_NOT_SUPPLIED'),
    wealthLogic: make(config?.wealthLogic, 'ANALYSIS_CONTEXT', 'WEALTH_LOGIC_VERSION_NOT_SUPPLIED'),
    careerSynthesis: make(config?.careerSynthesis, 'ANALYSIS_CONTEXT', 'C11_VERSION_NOT_SUPPLIED'),
    wealthSynthesis: make(config?.wealthSynthesis, 'ANALYSIS_CONTEXT', 'CW05_VERSION_NOT_SUPPLIED'),
    interpretationPolicy: make(config?.interpretationPolicyVersion, 'ANALYSIS_CONTEXT', 'INTERPRETATION_POLICY_VERSION_NOT_SUPPLIED'),
    outputSchema: make(config?.outputSchema, 'ANALYSIS_CONTEXT', 'OUTPUT_SCHEMA_VERSION_NOT_SUPPLIED'),
    methodology: Object.freeze({
      zodiacSystem: context.methodology.zodiacSystem,
      houseSystem: context.methodology.houseSystem,
      ayanamsa: context.methodology.ayanamsa,
      vargaRules: context.methodology.vargaRules,
      dashaSystem: context.methodology.dashaSystem
    }),
    configuration: Object.freeze({ ...(config?.configuration ?? {}) }),
    inputRetention,
    ...(retainedInputSnapshotRef ? { retainedInputSnapshotRef } : {}),
    replay: Object.freeze({
      status: replayable ? 'REPLAYABLE_WITH_RETAINED_INPUTS' : 'NOT_REPLAYABLE',
      requiredInputsRetained,
      requiredCodeAvailable,
      requiredDatasetsAvailable,
      reasonCodes: Object.freeze(replayReasons)
    })
  });
}

function buildAnalysisVersionManifest(context: AnalysisContext, aiExplanation?: AiExplanationResult): ProductAnalysisVersionManifest {
  return Object.freeze({
    deterministic: buildDeterministicVersionManifest(context),
    aiExplanations: buildAiVersionManifest(aiExplanation)
  });
}

export function appendAiExplanationVersion(
  manifest: ProductAnalysisVersionManifest,
  aiExplanation?: AiExplanationResult
): ProductAnalysisVersionManifest {
  if (!aiExplanation || aiExplanation.kind !== 'SUCCESS') return manifest;
  return Object.freeze({
    ...manifest,
    aiExplanations: Object.freeze([
      ...manifest.aiExplanations,
      ...buildAiVersionManifest(aiExplanation)
    ])
  });
}

/**
 * Builds a fallback ProductAnalysis for pipeline or engine errors.
 */
export function buildFailedProductAnalysis(
  birthDetails: BirthDetails,
  error: unknown,
  context: AnalysisContext
): ProductAnalysis {
  const resolvedAsOf = context.asOf;
  const methodology = context.methodology;
  const engineVersion = context.engineVersion;
  const rulesVersion = context.rulesVersion;
  const message = getErrorMessage(error);
  const warning: ProductWarning = {
    code: 'ANALYSIS_FAILED',
    message,
    severity: 'ERROR',
    domain: 'SYSTEM'
  };

  const birth = mapBirth(birthDetails);

  return {
    analysisId: createAnalysisId(birthDetails, resolvedAsOf),
    asOf: resolvedAsOf,
    engineVersion,
    rulesVersion,
    status: 'ERROR',
    birth,
    methodology,
    versionManifest: buildAnalysisVersionManifest(context),
    chart: {
      ascendantSign: 'UNAVAILABLE',
      ascendantDegree: undefined,
      moonSign: 'UNAVAILABLE',
      sunSign: 'UNAVAILABLE',
      moonNakshatra: 'UNAVAILABLE',
      isAvailable: false
    },
    career: {
      status: 'UNAVAILABLE',
      promise: {
        status: 'UNAVAILABLE',
        strength: 'UNAVAILABLE',
        confidence: 'LOW',
        statement: message
      },
      d10: {
        relationship: 'UNAVAILABLE',
        statement: 'D10 analysis unavailable due to computation failure.'
      },
      activation: {
        dasha: {
          status: 'UNAVAILABLE',
          periods: []
        },
        transit: {
          status: 'UNAVAILABLE',
          effect: 'UNAVAILABLE'
        }
      },
      evidence: []
    },
    wealth: {
      overall: {
        status: 'UNAVAILABLE',
        promise: message,
        confidence: 'LOW',
        statement: message
      },
      dimensions: {
        accumulation: { status: 'UNAVAILABLE' },
        gains: { status: 'UNAVAILABLE' },
        fortune: { status: 'UNAVAILABLE' },
        speculation: { status: 'UNAVAILABLE' }
      },
      d2: {
        relationship: 'UNAVAILABLE',
        statement: 'D2 analysis unavailable due to computation failure.'
      },
      activation: {
        dasha: {
          status: 'UNAVAILABLE',
          periods: []
        },
        transit: {
          status: 'UNAVAILABLE',
          effect: 'UNAVAILABLE'
        }
      },
      evidence: []
    },
    dasha: {
      current: {}
    },
    reasoning: {
      nodes: [],
      primaryConclusions: []
    },
    ai: {
      status: 'FAILED',
      error: message
    },
    warnings: [warning]
  };
}

/**
 * Maps selected-period synthesis from domain layer to product DTO.
 *
 * Pure field-by-field projection:
 * - Preserves all ID/provenance fields verbatim
 * - Preserves all diagnostics
 * - Preserves missing inputs
 * - Deterministic array order
 * - No ID regeneration
 * - No dropping UNRESOLVED refs
 * - No flattening RULE refs into evidence
 */
export function mapSelectedPeriodSynthesis(
  value: ProductSelectedPeriodSynthesisValue
): ProductSelectedPeriodSynthesis {
  // Map evidence references verbatim
  const evidence: readonly ProductSynthesisEvidenceReference[] = Object.freeze(
    value.evidence.map(ref => Object.freeze({
      classification: ref.classification,
      evidenceId: ref.evidenceId,
      identityKey: ref.identityKey,
      dimension: ref.dimension,
      polarity: ref.polarity,
      source: ref.source,
      ruleId: ref.ruleId,
      level: ref.level,
      stage: ref.stage,
      provenanceStage: ref.provenanceStage,
      referenceKind: ref.referenceKind
    }))
  );

  // Map missing inputs verbatim
  const missingInputs: readonly ProductSynthesisMissingInput[] = Object.freeze(
    value.missingInputs.map(input => Object.freeze({
      domain: input.domain,
      code: input.code,
      description: input.description
    }))
  );

  // Map provenance verbatim
  const provenance: ProductSynthesisProvenance = Object.freeze({
    career: Object.freeze({
      status: value.provenance.career.status,
      version: value.provenance.career.version,
      qualificationBasis: value.provenance.career.qualificationBasis
    }),
    wealth: Object.freeze({
      status: value.provenance.wealth.status,
      version: value.provenance.wealth.version
    })
  });

  // Map career section verbatim
  const compatibilityStatus = value.compatibilityStatus ?? (
    value.canonicalDashaProjection ? 'CANONICAL' :
    value.provenance.career.status === 'MISSING' ? 'UNAVAILABLE' : 'UNAVAILABLE'
  );
  const career: ProductSynthesisCareerSection = Object.freeze({
    qualificationBasis: compatibilityStatus === 'LEGACY_CLIPPED'
      ? 'UNAVAILABLE'
      : value.career.qualificationBasis,
    ...(value.canonicalDashaProjection ? { canonicalDashaProjection: value.canonicalDashaProjection } : {}),
    ...(value.canonicalDashaDiagnostic ? { canonicalDashaDiagnostic: value.canonicalDashaDiagnostic } : {}),
    compatibilityStatus,
    expressions: Object.freeze(
      value.career.expressions.map(expr => Object.freeze({
        expressionRefKey: expr.expressionRefKey,
        status: expr.status,
        linkedLevels: Object.freeze([...expr.linkedLevels]),
        qualificationBasis: expr.qualificationBasis,
        matchBasis: expr.matchBasis,
        diagnostics: Object.freeze(
          expr.diagnostics.map(d => Object.freeze({
            code: d.code,
            message: d.message
          }))
        ),
        expressionEvidenceIds: Object.freeze([...expr.expressionEvidenceIds]),
        qualifiedEvidenceIds: Object.freeze([...expr.qualifiedEvidenceIds]),
        unqualifiedEvidenceIds: Object.freeze([...expr.unqualifiedEvidenceIds]),
        mdDashaEvidenceIds: Object.freeze([...expr.mdDashaEvidenceIds]),
        adDashaEvidenceIds: Object.freeze([...expr.adDashaEvidenceIds]),
        expressionSource: expr.expressionSource
      }))
    ),
    diagnostics: Object.freeze(
      value.career.diagnostics.map(d => Object.freeze({
        code: d.code,
        message: d.message
      }))
    )
  });

  const mapWealthDimension = (dimension: 'ACCUMULATION' | 'GAINS' | 'FORTUNE' | 'SPECULATION') => {
    const row = value.wealth.dimensions[dimension];
    return Object.freeze({
      dimension: row.dimension,
      effect: row.effect,
      ...(row.linkageStatus !== undefined ? { linkageStatus: row.linkageStatus } : {}),
      ...(row.resolutionStatus !== undefined
        ? {
            finalEffect: row.finalEffect,
            resolutionStatus: row.resolutionStatus,
            governingLevel: row.governingLevel,
            dominantLevel: row.dominantLevel,
            ...(row.relationshipAssessment
              ? { relationshipAssessment: Object.freeze({
                  ...row.relationshipAssessment,
                  appliedRuleIds: Object.freeze([...row.relationshipAssessment.appliedRuleIds]),
                  sourceEvidenceIds: Object.freeze([...row.relationshipAssessment.sourceEvidenceIds]),
                  diagnosticCodes: Object.freeze([...row.relationshipAssessment.diagnosticCodes])
                }) }
              : {}),
            ...(row.concurrentChallenge
              ? { concurrentChallenge: Object.freeze({
                  ...row.concurrentChallenge,
                  evidenceIds: Object.freeze([...row.concurrentChallenge.evidenceIds])
                }) }
              : {}),
            ...(row.subordinateRefinements
              ? { subordinateRefinements: Object.freeze(row.subordinateRefinements.map(refinement => Object.freeze({
                  ...refinement,
                  evidenceIds: Object.freeze([...refinement.evidenceIds])
                }))) }
              : {})
          }
        : {}),
      ...(row.diagnosticCodes ? { diagnosticCodes: Object.freeze([...row.diagnosticCodes]) } : {}),
      dataStatus: row.dataStatus,
      linkedLevels: Object.freeze([...row.linkedLevels]),
      diagnostics: Object.freeze(row.diagnostics.map(d => Object.freeze({
        code: d.code,
        message: d.message
      }))),
      promiseEvidenceIds: Object.freeze([...row.promiseEvidenceIds]),
      dashaRuleReferences: Object.freeze(row.dashaRuleReferences.map(ref => Object.freeze({
        ruleId: ref.ruleId,
        source: ref.source,
        level: ref.level
      }))),
      linkageTrace: Object.freeze(row.linkageTrace.map(trace => Object.freeze({
        promiseEvidenceId: trace.promiseEvidenceId,
        dashaRuleReference: Object.freeze({
          ruleId: trace.dashaRuleReference.ruleId,
          source: trace.dashaRuleReference.source,
          level: trace.dashaRuleReference.level
        }),
        level: trace.level,
        matchedHouse: trace.matchedHouse
      }))),
      insufficientReason: row.insufficientReason
    });
  };

  // Map wealth section verbatim
  const wealth: ProductSynthesisWealthSection = Object.freeze({
    dimensions: Object.freeze({
      ACCUMULATION: mapWealthDimension('ACCUMULATION'),
      GAINS: mapWealthDimension('GAINS'),
      FORTUNE: mapWealthDimension('FORTUNE'),
      SPECULATION: mapWealthDimension('SPECULATION')
    }),
    diagnostics: Object.freeze(
      value.wealth.diagnostics.map(d => Object.freeze({
        code: d.code,
        message: d.message
      }))
    )
  });

  // Compute qualification status from career.qualificationBasis and provenance.career.status
  // Product contract (compatibility contract per Finding 5):
  // - CANONICAL: career used canonical qualification mechanisms
  // - PROVISIONAL: career used proxy direction
  // - UNAVAILABLE: canonical qualification could not be determined OR career activation missing
  const qualificationStatus: import('./productAnalysisTypes').ProductQualificationStatus =
    compatibilityStatus === 'LEGACY_CLIPPED'
      ? 'UNAVAILABLE'
      : value.provenance.career.status === 'MISSING'
      ? 'UNAVAILABLE'
      : value.career.qualificationBasis === 'CANONICAL_STATUS'
        ? 'CANONICAL'
        : value.career.qualificationBasis === 'UNAVAILABLE'
          ? 'UNAVAILABLE'
          : 'PROVISIONAL';

  return Object.freeze({
    synthesisVersion: value.synthesisVersion,
    period: Object.freeze({
      selectedPeriodId: value.period.selectedPeriodId,
      ...(value.rejectedPratyantardashaId !== undefined ? { rejectedPratyantardashaId: value.rejectedPratyantardashaId } : {}),
      ...(value.periodIdentity ? { periodIdentity: value.periodIdentity } : {}),
      mahadashaId: value.period.mahadashaId,
      mahadashaPlanet: value.period.mahadashaPlanet,
      antardashaId: value.period.antardashaId,
      antardashaPlanet: value.period.antardashaPlanet,
      interval: Object.freeze({ ...value.period.interval }),
      analysisAsOf: value.period.analysisAsOf,
      temporalRelation: value.period.temporalRelation // Preserved verbatim from domain synthesis
    }),
    natalBaseline: value.natalBaseline,
    career,
    wealth,
    evidence,
    missingInputs,
    provenance,
    qualificationStatus,
    aiExplanationStatus: 'NOT_REQUESTED'
  });
}

/**
 * Main Projection Entry Point:
 * Maps computational engine results and view models into canonical ProductAnalysis.
 */
export function mapProductAnalysis(input: ProductAnalysisMapperInput): ProductAnalysis {
  const asOf = input.context.asOf;
  const analysisId = createAnalysisId(input.birthDetails, asOf);
  const domainWarnings = (input.domainInterpretations ?? []).flatMap(interpretation =>
    (interpretation.diagnostics ?? []).map(diagnostic => ({
      code: diagnostic.code,
      message: diagnostic.message,
      severity: diagnostic.severity,
      domain: interpretation.domain
    }))
  );
  const warnings = [...(input.warnings ?? []), ...domainWarnings];

  const birth = mapBirth(input.birthDetails);
  const methodology = input.context.methodology;
  const engineVersion = input.context.engineVersion;
  const rulesVersion = input.context.rulesVersion;
  const chart = mapChartSummary(input.horoscope);

  const careerInterpretation = input.domainInterpretations?.find(
    interpretation => interpretation.domain === 'CAREER'
  );
  const careerConclusion = getCareerConclusionData(careerInterpretation);
  const canonical = careerInterpretation
    ? careerConclusion?.internalArtifacts?.canonicalDashaAnalysis
    : input.lifeAnalysisViewModel.careerDetail?.canonicalDashaProjection?.canonical;
  const canonicalTiming = canonical
    ? (!careerInterpretation && input.lifeAnalysisViewModel.careerDetail?.canonicalDashaProjection?.canonical === canonical
      ? input.lifeAnalysisViewModel.careerDetail.canonicalDashaProjection.timing
      : projectCareerDashaProduct({
        scope: 'CURRENT', canonical, evidence: careerInterpretation?.evidence ?? [], asOf
      }).timing)
    : undefined;
  const career = mapCareer(input.lifeAnalysisViewModel, input.careerEvidence, careerConclusion?.canonicalCareerFoundation,
    canonical, warnings, careerConclusion?.internalArtifacts?.canonicalD10Analysis,
    careerConclusion?.careerNatalPathwayAssessment, canonicalTiming);
  const wealth = mapWealth(input.lifeAnalysisViewModel, input.wealthEvidence, input.wealthFinancialData, input.wealthLifecycle);

  const dasha = mapDashaState(input.horoscope, career, wealth, asOf, input.temporalState);
  const reasoning = mapReasoning(input.lifeAnalysisViewModel, career, wealth, input.aiExplanation);
  const ai = mapAiState(input.aiExplanation);

  // Project dasha period options from temporalState.dashaInterpretation
  let dashPeriodOptions: ProductDashaPeriodOptions | undefined;
  try {
    if (input.temporalState?.dashaInterpretation) {
      dashPeriodOptions = mapDashaPeriodOptions(
        listSelectableMdAdPeriods(input.temporalState.dashaInterpretation),
        asOf
      );
    }
  } catch {
    // If projection fails, leave dashPeriodOptions undefined rather than failing the entire analysis
    dashPeriodOptions = undefined;
  }

  const status = deriveProductAnalysisStatus(career, wealth, warnings);

  return {
    analysisId,
    asOf,
    engineVersion,
    rulesVersion,
    status,
    birth,
    methodology,
    versionManifest: buildAnalysisVersionManifest(input.context, input.aiExplanation),
    chart,
    career,
    wealth,
    dasha,
    reasoning,
    ai,
    warnings,
    dashPeriodOptions,
    confidenceMetadata: input.confidenceMetadata
  };
}
