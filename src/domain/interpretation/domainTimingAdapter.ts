import type { DomainInterpretation } from './DomainInterpretation';
import type { CareerTimingActivation, CareerConclusionData } from '../career/careerTypes';
import type { WealthPeriodTimingActivation, WealthConclusionData } from '../wealth/wealthTypes';
import type { TimingActivationEffect } from './DomainInterpretationTypes';
import type { ReasoningDirection } from '../reasoning/reasoningTypes';
import type {
  CareerTimingProduct,
  CareerPeriodTimingProduct,
  CareerDashaProductProjection,
  CareerDashaProductProjectionScope,
  WealthTimingProduct,
  WealthPeriodTimingProduct,
  TimingAvailabilityStatus,
  TraceabilityStatus
} from '../../product/life-analysis/lifeAnalysisTypes';
import type { DashaEvidenceTally } from '../../product/analysis/productAnalysisTypes';
import type {
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalPeriod
} from '../career/careerDasha/careerDashaCanonicalTypes';
import type { CareerFinalSynthesisResult } from '../career/careerFinalSynthesis/careerFinalSynthesisTypes';
import { checkDashaEvidenceMappable } from '../career/canonicalCareerEvidenceMapper';
import { formatCanonicalDashaPeriodStatement } from '../career/careerDasha/careerDashaPeriodStatement';
import { indexDashaPeriodActivations } from '../../product/life-analysis/dashaHierarchyUtils';
import type { DomainEvidence } from './DomainEvidence';
import { UNRESOLVED_IDENTITY_SENTINEL } from './DomainEvidence';

export interface PeriodCanonicalEvidenceResult {
  readonly evidenceIds: readonly string[];
  readonly traceability: TraceabilityStatus;
}

/**
 * Historical level/planet lookup retained for Wealth and existing compatibility callers.
 * Canonical Career projection does not use this helper: level/planet are not occurrence ownership.
 *
 * Per-period timing evidenceIds reference emitted DomainEvidence occurrence IDs, not semantic
 * identity keys or legacy CW-02 factor IDs. Canonical C9 evidence is available in
 * interpretation.evidence filtered by source 'DASHA'.
 *
 * Returns both the canonical evidence IDs and a traceability status:
 * - RESOLVED: Canonical evidence was found and IDs are valid
 * - DEGRADED: No canonical evidence found (projection failed or legitimately absent)
 *
 * This allows consumers to distinguish between an empty evidenceIds array due to
 * degraded traceability vs. a legitimately unavailable period.
 *
 * @param interpretation - The domain interpretation containing canonical evidence
 * @param period - The period ('MD', 'AD', or 'PD')
 * @param planet - The planet for the period
 * @param legacyFactorIds - The CW-02 factor IDs (unused, kept for API compatibility)
 * @returns Object with evidenceIds and traceability status
 */
export function mapPeriodToCanonicalEvidenceIds(
  interpretation?: DomainInterpretation,
  period?: 'MD' | 'AD' | 'PD',
  planet?: string,
  legacyFactorIds?: readonly string[]
): PeriodCanonicalEvidenceResult {
  if (!interpretation || !period || !planet) {
    return { evidenceIds: [], traceability: 'DEGRADED' };
  }

  // Find canonical DASHA evidence for this period and planet
  const canonicalEvidence = interpretation.evidence.filter((e: DomainEvidence) => {
    // Must be DASHA source and DASHA_ACTIVATION phase
    if (e.source !== 'DASHA' || e.phase !== 'DASHA_ACTIVATION') {
      return false;
    }

    // Check if timing information matches the period and planet
    if (!e.timing) {
      return false;
    }

    // Match period level and planet
    return e.timing.level === period && e.timing.planet === planet;
  });

  // Keep references aligned with DomainEvidence.id; identityKey is a grouping key, not an emitted ID.
  if (canonicalEvidence.length > 0) {
    const evidenceIds = canonicalEvidence
      .map((e: DomainEvidence) => e.id.trim())
      .filter(id => id.length > 0 && id !== UNRESOLVED_IDENTITY_SENTINEL)
      .sort((a, b) => a.localeCompare(b));

    // If every matching record has an invalid occurrence ID, treat as DEGRADED.
    if (evidenceIds.length === 0) {
      return { evidenceIds: [], traceability: 'DEGRADED' };
    }

    return {
      evidenceIds,
      traceability: 'RESOLVED'
    };
  }

  // Return empty array with DEGRADED status if canonical evidence is not available
  // Legacy CW09_* IDs won't exist in context.evidence after Gate 5 cutover
  return { evidenceIds: [], traceability: 'DEGRADED' };
}

/**
 * Safely extract CareerConclusionData from a domain interpretation.
 */
export function getCareerConclusionData(
  interpretation?: DomainInterpretation
): CareerConclusionData | undefined {
  if (!interpretation) return undefined;
  if (interpretation.conclusionData && typeof interpretation.conclusionData === 'object') {
    return interpretation.conclusionData as CareerConclusionData;
  }
  return undefined;
}

/**
 * Safely extract WealthConclusionData from a domain interpretation.
 */
export function getWealthConclusionData(
  interpretation?: DomainInterpretation
): WealthConclusionData | undefined {
  if (!interpretation) return undefined;
  if (interpretation.conclusionData && typeof interpretation.conclusionData === 'object') {
    return interpretation.conclusionData as WealthConclusionData;
  }
  return undefined;
}

/**
 * Safely extract CareerTimingActivation array from domain interpretation.
 */
export function getCareerTimingActivations(
  interpretation?: DomainInterpretation
): readonly CareerTimingActivation[] | undefined {
  if (!interpretation) return undefined;
  if (Array.isArray(interpretation.timingActivations) && interpretation.timingActivations.length > 0) {
    return interpretation.timingActivations as readonly CareerTimingActivation[];
  }
  return undefined;
}

/**
 * Safely extract WealthPeriodTimingActivation array from domain interpretation.
 */
export function getWealthPeriodTimingActivations(
  interpretation?: DomainInterpretation
): readonly WealthPeriodTimingActivation[] | undefined {
  if (!interpretation) return undefined;
  if (Array.isArray(interpretation.periodTimingActivations) && interpretation.periodTimingActivations.length > 0) {
    return interpretation.periodTimingActivations;
  }
  const cd = getWealthConclusionData(interpretation);
  if (cd?.periodTimingActivations && cd.periodTimingActivations.length > 0) {
    return cd.periodTimingActivations;
  }
  return undefined;
}

/**
 * The ledger and canonical input must belong to the same analysis assembly.
 * Join via the explicit C9 semantic identity carried by the existing evidence
 * mapper, never by planet/level alone. The mapper preserves both occurrences
 * of a MIXED split; only existing ledger rows may be returned.
 */
function projectCareerPeriodEvidence(
  canonical: CareerDashaCanonicalAnalysis,
  period: CareerDashaCanonicalPeriod,
  ledger: readonly DomainEvidence[]
): {
  readonly records: readonly CareerDashaCanonicalEvidence[];
  readonly occurrences: PeriodCanonicalEvidenceResult;
} {
  const validId = (id: string | undefined): id is string =>
    typeof id === 'string' && id.trim().length > 0 && id === id.trim() &&
    id !== UNRESOLVED_IDENTITY_SENTINEL;

  // Match the mapper's emitted ID convention without manufacturing an ID.
  // Inspect the existing occurrence string; for MIXED, remove only its exact
  // terminal polarity suffix and compare the remaining base with the C9 ID.
  const claimsOccurrenceId = (record: CareerDashaCanonicalEvidence, id: string): boolean => {
    if (record.direction !== 'MIXED') return id === record.id;
    for (const suffix of [':SUPPORTING', ':CHALLENGING']) {
      if (id.endsWith(suffix) && id.slice(0, -suffix.length) === record.id) return true;
    }
    return false;
  };

  const matchesOccurrence = (record: CareerDashaCanonicalEvidence, row: DomainEvidence): boolean => {
    if (!claimsOccurrenceId(record, row.id)) return false;
    switch (record.direction) {
      case 'MIXED':
        return (row.id.endsWith(':SUPPORTING') && row.polarity === 'SUPPORTING') ||
          (row.id.endsWith(':CHALLENGING') && row.polarity === 'CHALLENGING');
      case 'SUPPORT': return row.polarity === 'SUPPORTING';
      case 'CHALLENGE': return row.polarity === 'CHALLENGING';
      // The evidence mapper emits NEUTRAL polarity for both directions;
      // this does not change the projected canonical direction.
      case 'NEUTRAL':
      case 'UNAVAILABLE': return row.polarity === 'NEUTRAL';
    }
  };

  const records = canonical.evidence.filter(row =>
    period.planet !== undefined && row.level === period.level &&
    row.planet === period.planet &&
    row.periodId === period.periodId && row.parentPeriodId === period.parentPeriodId &&
    (period.periodId !== undefined
      ? row.periodIdentityScope === 'CANONICAL'
      : row.periodIdentityScope === 'UNSCOPED' && period.parentPeriodId === undefined) &&
    !row.diagnostics?.includes('CAREER_EVIDENCE_PERIOD_IDENTITY_INVALID') &&
    validId(row.identityKey) && validId(row.id) &&
    canonical.evidence.filter(candidate => candidate.identityKey === row.identityKey).length === 1 &&
    canonical.evidence.filter(candidate => candidate.id === row.id).length === 1
  );

  const evidenceIds: string[] = [];
  let matchedEveryRecord = records.length > 0;
  for (const record of records) {
    if (checkDashaEvidenceMappable(record).kind !== 'MAPPABLE') {
      matchedEveryRecord = false;
      continue;
    }
    const owners = ledger.filter(row => row.identityKey === record.identityKey);
    // Check all canonical claimants, not only the current level or identity.
    // A mixed child ID may collide with another record's ordinary ID; reject
    // both owners rather than accepting whichever appears first in the ledger.
    const verified = owners.filter(owner =>
      validId(owner.id) && matchesOccurrence(record, owner) &&
      canonical.evidence.filter(candidate => claimsOccurrenceId(candidate, owner.id)).length === 1 &&
      owner.source === 'DASHA' && owner.phase === 'DASHA_ACTIVATION' &&
      owner.domain === 'CAREER' && owner.timing?.level === period.level &&
      owner.timing?.period === period.level && owner.timing?.planet === period.planet &&
      ledger.filter(row => row.id === owner.id).length === 1
    );

    const complete = record.direction === 'MIXED'
      ? verified.length === 2 && owners.length === 2 &&
        verified.some(owner => owner.polarity === 'SUPPORTING') &&
        verified.some(owner => owner.polarity === 'CHALLENGING')
      : verified.length === 1 && owners.length === 1;

    // Acceptance is atomic for each canonical record, especially MIXED.
    // A partial pair must not appear as a one-sided evidence reference.
    if (!complete) {
      matchedEveryRecord = false;
      continue;
    }
    evidenceIds.push(...verified.map(owner => owner.id));
  }

  // Quarantined C9 records belonging to this level also degrade traceability.
  if (canonical.evidence.filter(row => row.level === period.level).length !== records.length) {
    matchedEveryRecord = false;
  }

  return {
    records,
    occurrences: {
      evidenceIds: Object.freeze(evidenceIds.sort((a, b) => a.localeCompare(b))),
      traceability: matchedEveryRecord ? 'RESOLVED' : 'DEGRADED'
    }
  };
}

/** Display-only count of owned canonical records, never a vote or score. */
function tallyCareerLevelEvidence(items: readonly CareerDashaCanonicalEvidence[]): DashaEvidenceTally | undefined {
  const tally = { supportingCount: 0, challengingCount: 0, neutralCount: 0 };
  for (const item of items) {
    if (item.direction === 'SUPPORT') tally.supportingCount += 1;
    else if (item.direction === 'CHALLENGE') tally.challengingCount += 1;
    else if (item.direction === 'NEUTRAL') tally.neutralCount += 1;
  }
  return tally.supportingCount + tally.challengingCount + tally.neutralCount > 0
    ? Object.freeze(tally)
    : undefined;
}

export interface ProjectCareerDashaProductInput {
  readonly scope: CareerDashaProductProjectionScope;
  readonly canonical: CareerDashaCanonicalAnalysis;
  readonly finalSynthesis?: CareerFinalSynthesisResult;
  /** Already-emitted evidence ledger for this exact canonical analysis. */
  readonly evidence: readonly DomainEvidence[];
  readonly asOf?: string;
}

/**
 * Project already-computed canonical C9 periods and carry C11 independently.
 * Scope is metadata only. No horoscope, effect resolver, or legacy timing is
 * accepted, and no missing period/source identity is manufactured.
 */
export function projectCareerDashaProduct(input: ProjectCareerDashaProductInput): CareerDashaProductProjection {
  const { canonical, finalSynthesis, evidence, asOf } = input;
  const mapPeriod = (period: CareerDashaCanonicalPeriod): CareerPeriodTimingProduct => {
    const { records, occurrences } = projectCareerPeriodEvidence(canonical, period, evidence);
    const evidenceTally = tallyCareerLevelEvidence(records);
    return Object.freeze({
      period: period.level,
      ...(period.periodId !== undefined ? { periodId: period.periodId } : {}),
      ...(period.parentPeriodId !== undefined ? { parentPeriodId: period.parentPeriodId } : {}),
      planet: period.planet,
      effect: period.effect,
      direction: period.direction,
      strength: period.strength,
      role: period.role,
      semanticStatus: period.semanticStatus,
      assessment: period.assessment,
      canonicalEvidenceIds: Object.freeze(records.map(row => row.id).sort((a, b) => a.localeCompare(b))),
      evidenceIds: occurrences.evidenceIds,
      traceability: occurrences.traceability,
      conditionAssessment: period.conditionAssessment,
      afflictionAssessed: period.afflictionAssessed,
      expressionEvidenceCount: period.expressionEvidenceCount,
      evidenceBasis: period.evidenceBasis,
      expressionAnalysisStatus: period.expressionAnalysisStatus,
      diagnostics: period.diagnostics,
      statement: formatCanonicalDashaPeriodStatement(period, records.length),
      ...(evidenceTally ? { evidenceTally } : {}),
      ...(period.start !== undefined ? { start: period.start } : {}),
      ...(period.end !== undefined ? { end: period.end } : {}),
      ...(period.reason !== undefined ? { reason: period.reason } : {})
    });
  };

  const mahadasha = mapPeriod(canonical.md);
  const antardasha = mapPeriod(canonical.ad);
  const pd = canonical.pd;
  // C9 uses an unavailable slot when optional PD is absent. Only omit a slot
  // positively identified as absent: valid broader period participants, no
  // PD node attributes, the producer's unavailable reason and no recorded
  // temporal failure. Invalid/unavailable supplied periods keep their slot.
  // This is independent of CURRENT/SELECTED metadata.
  const missingPd = canonical.md.planet !== undefined && canonical.ad.planet !== undefined &&
    pd.planet === undefined && pd.periodId === undefined && pd.parentPeriodId === undefined &&
    pd.start === undefined && pd.end === undefined && pd.reason?.code === 'PERIOD_UNAVAILABLE' &&
    pd.effect === 'INSUFFICIENT_DATA' && pd.direction === 'UNAVAILABLE' &&
    canonical.periodIdentityState !== 'INVALID' &&
    !pd.diagnostics?.some(code => code.startsWith('C9_TEMPORAL_') && code !== 'C9_TEMPORAL_LEGACY_FALLBACK');
  const pratyantardasha = missingPd ? undefined : mapPeriod(pd);
  // Coarse historical DTO availability, not a substitute for per-level
  // semanticStatus/assessment or the canonical hierarchy resolution.
  const hasAvailablePeriod = [mahadasha, antardasha, pratyantardasha].some(period =>
    period !== undefined && period.planet !== undefined && period.effect !== 'UNKNOWN' &&
    period.effect !== 'INSUFFICIENT_DATA' &&
    period.semanticStatus !== 'UNAVAILABLE' && period.semanticStatus !== 'INSUFFICIENT'
  );

  const timing: CareerTimingProduct = Object.freeze({
    status: hasAvailablePeriod ? 'AVAILABLE' : 'UNAVAILABLE',
    asOf,
    canonicalOverallDirection: canonical.overallDirection,
    canonicalOverallEffect: canonical.overallEffect,
    canonicalSemanticStatus: canonical.semanticStatus,
    canonicalResolutionStatus: canonical.resolutionStatus,
    mahadasha,
    antardasha,
    ...(pratyantardasha !== undefined ? { pratyantardasha } : {
      missingPratyantardasha: Object.freeze({
        semanticStatus: pd.semanticStatus,
        assessment: pd.assessment,
        diagnostics: pd.diagnostics,
        reason: pd.reason
      })
    })
  });

  return Object.freeze({
    scope: input.scope,
    canonical,
    ...(finalSynthesis !== undefined ? { finalSynthesis } : {}),
    timing
  });
}

/**
 * Builds the current user-facing Career timing projection from canonical C9.
 * Legacy CW-09 timing is not used as a fallback when C9 is unavailable.
 */
export function buildNormalizedCareerTiming(
  career?: DomainInterpretation,
  asOf?: string
): CareerTimingProduct | undefined {
  if (!career) return undefined;
  const conclusion = getCareerConclusionData(career);
  const canonical = conclusion?.internalArtifacts?.canonicalDashaAnalysis;
  const instant = asOf ?? career.asOf ?? career.generatedAt;
  if (!canonical) return { status: 'UNAVAILABLE', asOf: instant };

  return projectCareerDashaProduct({
    scope: 'CURRENT',
    canonical,
    finalSynthesis: conclusion?.canonicalCareerFinalSynthesis,
    evidence: career.evidence,
    asOf: instant
  }).timing;
}

/**
 * Builds a standardized WealthTimingProduct from a domain interpretation.
 */
export function buildNormalizedWealthTiming(
  wealth?: DomainInterpretation,
  asOf?: string
): WealthTimingProduct | undefined {
  if (!wealth) return undefined;
  const periodActivations = getWealthPeriodTimingActivations(wealth);
  if (!periodActivations || periodActivations.length === 0) {
    return { status: 'UNAVAILABLE', asOf };
  }

  const { md, ad, pd } = indexDashaPeriodActivations(periodActivations);

  const hasAnyData = [md, ad, pd].some(
    (p) => p && p.effect !== 'INSUFFICIENT_DATA' && p.effect !== 'UNKNOWN'
  );
  const status: TimingAvailabilityStatus = hasAnyData ? 'AVAILABLE' : 'UNAVAILABLE';

  const mapPeriod = (p?: WealthPeriodTimingActivation): WealthPeriodTimingProduct | undefined => {
    if (!p) return undefined;

    // Map legacy factor IDs to canonical evidence IDs for this period
    const result = mapPeriodToCanonicalEvidenceIds(wealth, p.period, p.planet, p.evidenceIds);

    return {
      period: p.period,
      planet: p.planet,
      effect: p.effect,
      dimensions: {
        accumulation: p.dimensions?.accumulation ?? 'INSUFFICIENT_DATA',
        gains: p.dimensions?.gains ?? 'INSUFFICIENT_DATA',
        fortune: p.dimensions?.fortune ?? 'INSUFFICIENT_DATA',
        speculation: p.dimensions?.speculation ?? 'INSUFFICIENT_DATA'
      },
      evidenceIds: result.evidenceIds,
      traceability: result.traceability,
      statement: p.statement
    };
  };

  const mahadasha = mapPeriod(md);
  const antardasha = mapPeriod(ad);
  const pratyantardasha = mapPeriod(pd);

  return {
    status,
    asOf,
    ...(mahadasha ? { mahadasha } : {}),
    ...(antardasha ? { antardasha } : {}),
    ...(pratyantardasha ? { pratyantardasha } : {})
  };
}

/**
 * Compatibility display field: copy C9's direction verbatim.
 * Historical DTOs without a canonical direction remain unavailable.
 * Never aggregate MD/AD effects or infer a neutral verdict.
 */
export function deriveCareerTimingEffect(timing?: CareerTimingProduct): ReasoningDirection {
  return timing?.canonicalOverallDirection ?? 'UNAVAILABLE';
}

/**
 * Derives the active MD per-dimension timing effects for Wealth.
 */
export function deriveWealthDimensionTiming(
  timing?: WealthTimingProduct
): {
  readonly accumulation: TimingActivationEffect | string;
  readonly gains: TimingActivationEffect | string;
  readonly fortune: TimingActivationEffect | string;
  readonly speculation: TimingActivationEffect | string;
} | undefined {
  if (!timing || timing.status !== 'AVAILABLE') return undefined;
  const md = timing.mahadasha;
  if (!md || !md.dimensions) return undefined;
  return {
    accumulation: md.dimensions.accumulation,
    gains: md.dimensions.gains,
    fortune: md.dimensions.fortune,
    speculation: md.dimensions.speculation
  };
}

/**
 * Summarizes the active MD/AD wealth timing effect into a high-level outcome.
 */
export function deriveWealthTimingEffect(
  timing?: WealthTimingProduct
): 'SUPPORT' | 'CHALLENGE' | 'MIXED' | 'NEUTRAL' {
  if (!timing || timing.status !== 'AVAILABLE') return 'NEUTRAL';
  const md = timing.mahadasha;
  const ad = timing.antardasha;

  const dimensionEffects = md?.dimensions
    ? [md.dimensions.accumulation, md.dimensions.gains, md.dimensions.fortune, md.dimensions.speculation]
    : [];
  const periodEffects = [md?.effect, ad?.effect].filter(Boolean);
  const allEffects = [...dimensionEffects, ...periodEffects] as string[];

  const hasSupport = allEffects.some((e) => e === 'ACTIVATES' || e === 'PARTIALLY_ACTIVATES' || e === 'SUPPORT');
  const hasChallenge = allEffects.some((e) => e === 'CHALLENGES' || e === 'CHALLENGE');

  if (hasSupport && hasChallenge) return 'MIXED';
  if (hasSupport) return 'SUPPORT';
  if (hasChallenge) return 'CHALLENGE';
  return 'NEUTRAL';
}
