import type {
  VimshottariMahadashaPeriod,
  VimshottariAntardashaPeriod
} from '../../types';
import type { CareerDashaActivationDiagnosticCode } from '../../domain/career/careerDasha/careerDashaActivationTypes';
import type { DomainInterpretation } from '../../domain/interpretation';
import {
  buildNormalizedCareerTiming,
  buildNormalizedWealthTiming,
  getWealthPeriodTimingActivations
} from '../../domain/interpretation/domainTimingAdapter';
import { mapActiveDasha } from '../life-analysis/dasha/activeDashaMapper';
import { synthesizeWealthDashaHierarchy } from '../life-analysis/dashaWealthHierarchy';
import { indexDashaPeriodActivations } from '../life-analysis/dashaHierarchyUtils';
import type {
  BuildDashaTimingViewModelInput,
  DashaTimingViewModel,
  DashaTimingStatus,
  DashaTimelinePeriodProduct,
  DashaBirthAnchorProduct,
  DashaCurrentPeriodProduct,
  DashaCurrentPeriodsProduct,
  DashaTimingEvidenceProduct,
  CareerTimingProduct,
  WealthTimingProduct,
  CareerDashaProductProjection,
  CareerDashaTimingProjectionState,
  CareerDashaProjectionState,
  DashaWealthHierarchySynthesis
} from './dashaTimingTypes';
import {
  encodeMahadashaId,
  encodeAntardashaId,
  encodePratyantardashaId
} from '../../core/analysis/selectedMdAdPeriod';

export type { BuildDashaTimingViewModelInput } from './dashaTimingTypes';

function classifyProductTemporalRelation(
  start: string,
  end: string,
  asOf: string
): 'PAST' | 'CURRENT' | 'FUTURE' {
  const target = Date.parse(asOf);
  if (target < Date.parse(start)) return 'FUTURE';
  if (target >= Date.parse(end)) return 'PAST';
  return 'CURRENT';
}

/**
 * Builds a dedicated, pure product-layer DashaTimingViewModel from upstream
 * deterministic horoscope and domain timing outputs.
 *
 * Invariants:
 * - Deterministic: Never computes or recalculates Vimshottari or Active Dasha.
 * - Sourced strictly and exclusively from canonical temporalState.
 * - Reuses D03 Active Dasha Mapper (mapActiveDasha) and D05 Domain Timing Adapters.
 * - Does not call Date constructor anywhere; `asOf` is propagated from upstream.
 * - Free of internal engine or raw ASTRO data types.
 */
export function buildDashaTimingViewModel(
  input: BuildDashaTimingViewModelInput
): DashaTimingViewModel {
  const {
    temporalState,
    horoscope,
    canonicalCareerDasha,
    careerTiming,
    wealthTiming,
    requestedHorizon,
    subPeriodComputer
  } = input;
  if (!temporalState) {
    throw new Error('buildDashaTimingViewModel: canonical temporalState is required');
  }
  const asOf = temporalState.asOf;

  // 1. Resolve Timeline from deterministic temporalState
  const rawMahadashas: readonly VimshottariMahadashaPeriod[] | undefined =
    temporalState.dashaInterpretation?.mahadashas;

  const rawAnchor =
    temporalState.dashaInterpretation?.birthAnchor;

  let birthAnchor: DashaBirthAnchorProduct | undefined;
  if (rawAnchor && rawAnchor.nakshatra && rawAnchor.nakshatraLord) {
    const extendedAnchor = rawAnchor as Partial<{
      balanceYears: number;
      balanceMonths: number;
      balanceDays: number;
    }>;
    birthAnchor = {
      nakshatra: String(rawAnchor.nakshatra),
      nakshatraLord: rawAnchor.nakshatraLord,
      nakshatraProgress: rawAnchor.nakshatraProgress,
      remainingFraction: rawAnchor.remainingFraction,
      balanceYears: extendedAnchor.balanceYears,
      balanceMonths: extendedAnchor.balanceMonths,
      balanceDays: extendedAnchor.balanceDays
    };
  }

  const requestedTimelineValid = requestedHorizon === undefined || isCompleteDashaTimeline(rawMahadashas);
  const hasTimeline = Array.isArray(rawMahadashas) && rawMahadashas.length > 0 && requestedTimelineValid;
  const periods: readonly DashaTimelinePeriodProduct[] = hasTimeline && rawMahadashas && requestedTimelineValid
    ? rawMahadashas.map((m: VimshottariMahadashaPeriod, idx: number) => {
        const mdId = encodeMahadashaId(m.planet, m.start, m.end);
        return {
          id: mdId,
          planet: m.planet,
          start: m.start,
          end: m.end,
          durationYears: m.durationYears,
          index: idx + 1,
          antardashas: Array.isArray(m.antardashas)
            ? m.antardashas.map((a: VimshottariAntardashaPeriod) => {
                const adId = encodeAntardashaId(a.planet, a.start, a.end, mdId);
                const adTemporalRelation = classifyProductTemporalRelation(a.start, a.end, asOf);
                const pratyantardashas = Array.isArray((a as VimshottariAntardashaPeriod & {
                  pratyantardashas?: readonly { planet: typeof a.planet; start: string; end: string }[];
                }).pratyantardashas)
                  ? (a as VimshottariAntardashaPeriod & {
                      pratyantardashas: readonly { planet: typeof a.planet; start: string; end: string }[];
                    }).pratyantardashas.map((pd) => ({
                      id: encodePratyantardashaId(pd.planet, pd.start, pd.end, adId),
                      planet: pd.planet,
                      start: pd.start,
                      end: pd.end,
                      temporalRelation: classifyProductTemporalRelation(pd.start, pd.end, asOf)
                    }))
                  : undefined;
                return {
                  id: adId,
                  planet: a.planet,
                  start: a.start,
                  end: a.end,
                  durationYears: a.durationYears,
                  temporalRelation: adTemporalRelation,
                  pratyantardashas
                };
              })
            : undefined
        };
      })
    : [];

  const timelineCompleteness = requestedHorizon === undefined
    ? { status: 'UNREQUESTED' as const }
    : getTimelineCompleteness(rawMahadashas, asOf, requestedHorizon);

  const timelineAvailability = hasTimeline ? 'AVAILABLE' : 'UNAVAILABLE';

  // 2. Resolve Active Dasha Interpretation via D03 mapActiveDasha
  const rawCurrent = temporalState.dashaInterpretation?.current;
  const interpretation = mapActiveDasha(rawCurrent);

  let current: DashaCurrentPeriodsProduct | undefined;

  if (interpretation && interpretation.status === 'AVAILABLE') {
    const mapCurrentPeriod = (
      period?: (typeof interpretation)['mahadasha'],
      level?: 'MD' | 'AD' | 'PD'
    ): DashaCurrentPeriodProduct | undefined => {
      if (!period || !level) return undefined;
      return {
        level,
        planet: period.planet,
        start: period.start,
        end: period.end,
        placement: period.placement,
        ownedHouses: period.ownedHouses,
        functionalRoles: period.functionalRoles,
        functionalNature: period.functionalNature,
        dignity: period.dignity,
        state: period.state,
        confidence: period.confidence
      };
    };

    const mahadasha = mapCurrentPeriod(interpretation.mahadasha, 'MD');
    const antardasha = mapCurrentPeriod(interpretation.antardasha, 'AD');
    const pratyantardasha = mapCurrentPeriod(interpretation.pratyantardasha, 'PD');

    if (mahadasha || antardasha || pratyantardasha) {
      current = {
        mahadasha,
        antardasha,
        pratyantardasha,
        pair: interpretation.pair
      };
    }

  }

  // 3. Resolve Career & Wealth Timing (Reuse pre-computed or adapt DomainInterpretation)
  let resolvedCareerTiming: CareerTimingProduct | undefined = canonicalCareerDasha?.timing;
  if (!canonicalCareerDasha && careerTiming) {
    if ('status' in careerTiming) {
      resolvedCareerTiming = careerTiming as CareerTimingProduct;
    } else {
      resolvedCareerTiming = buildNormalizedCareerTiming(
        careerTiming as DomainInterpretation,
        asOf
      );
    }
  }

  let resolvedWealthTiming: WealthTimingProduct | undefined;
  if (wealthTiming) {
    if ('status' in wealthTiming) {
      resolvedWealthTiming = wealthTiming as WealthTimingProduct;
    } else {
      resolvedWealthTiming = buildNormalizedWealthTiming(
        wealthTiming as DomainInterpretation,
        asOf
      );
    }
  }

  // 4. Determine overall aggregation availability status
  let availability: DashaTimingStatus = 'UNAVAILABLE';
  if (timelineAvailability === 'AVAILABLE' && current) {
    availability = 'AVAILABLE';
  } else if (timelineAvailability === 'AVAILABLE') {
    availability = 'PARTIAL';
  }

  // 5. Assemble canonical evidence collection
  const evidenceMap = new Map<string, DashaTimingEvidenceProduct>();

  // (a) Dasha interpretation evidence (top-level, per-level, pair)
  if (interpretation) {
    const interpretationEvidenceList = [
      ...(interpretation.evidence ?? []),
      ...(interpretation.mahadasha?.evidence ?? []),
      ...(interpretation.antardasha?.evidence ?? []),
      ...(interpretation.pratyantardasha?.evidence ?? []),
      ...(interpretation.pair?.relationshipEvidence ?? [])
    ];

    for (const item of interpretationEvidenceList) {
      const id = item.ruleId;
      if (id && !evidenceMap.has(id)) {
        evidenceMap.set(id, {
          id,
          ruleId: item.ruleId,
          statement: item.statement,
          effect: item.effect,
          level: item.level,
          source: item.source
        });
      }
    }
  }

  // (b) Career and Wealth timing evidence from passed domain interpretations or horoscope
  if (careerTiming && typeof careerTiming === 'object' && 'evidence' in careerTiming && Array.isArray((careerTiming as DomainInterpretation).evidence)) {
    for (const item of (careerTiming as DomainInterpretation).evidence) {
      const id = item.id;
      if (id && !evidenceMap.has(id)) {
        const effect =
          item.polarity === 'SUPPORTING'
            ? 'SUPPORT'
            : item.polarity === 'CHALLENGING'
            ? 'CHALLENGE'
            : item.polarity === 'NEUTRAL'
            ? 'NEUTRAL'
            : String(item.polarity ?? (canonicalCareerDasha ? 'UNAVAILABLE' : 'NEUTRAL'));

        evidenceMap.set(id, {
          id,
          ruleId: canonicalCareerDasha ? item.ruleId : item.ruleId ?? item.id,
          statement: item.statement,
          effect,
          level: item.timing?.period ?? item.timing?.level,
          source: canonicalCareerDasha ? item.source : item.source ?? 'D1',
          strength: item.strength,
          domain: item.domain ?? 'CAREER'
        });
      }
    }
  }

  if (!canonicalCareerDasha && horoscope && horoscope.themeInterpretationV2?.career?.evidence && Array.isArray(horoscope.themeInterpretationV2.career.evidence)) {
    for (const item of horoscope.themeInterpretationV2.career.evidence) {
      const id = item.id;
      if (id && !evidenceMap.has(id)) {
        evidenceMap.set(id, {
          id,
          ruleId: item.ruleId,
          statement: item.statement,
          effect: item.effect,
          level: item.timingEvidence?.dashaLevel,
          source: item.vargaEvidence ? 'VARGA' : (item.timingEvidence ? 'DASHA' : 'D1'),
          strength: item.strength,
          domain: 'CAREER'
        });
      }
    }
  }

  if (wealthTiming && typeof wealthTiming === 'object' && 'evidence' in wealthTiming && Array.isArray((wealthTiming as DomainInterpretation).evidence)) {
    for (const item of (wealthTiming as DomainInterpretation).evidence) {
      const id = item.id;
      if (id && !evidenceMap.has(id)) {
        const effect =
          item.polarity === 'SUPPORTING'
            ? 'SUPPORT'
            : item.polarity === 'CHALLENGING'
            ? 'CHALLENGE'
            : item.polarity === 'NEUTRAL'
            ? 'NEUTRAL'
            : String(item.polarity ?? 'NEUTRAL');

        evidenceMap.set(id, {
          id,
          ruleId: item.ruleId ?? item.id,
          statement: item.statement,
          effect,
          level: item.timing?.period ?? item.timing?.level,
          source: item.source ?? 'D1',
          strength: item.strength,
          domain: item.domain ?? 'WEALTH'
        });
      }
    }
  }

  if (horoscope && horoscope.themeInterpretationV2?.wealth?.evidence && Array.isArray(horoscope.themeInterpretationV2.wealth.evidence)) {
    for (const item of horoscope.themeInterpretationV2.wealth.evidence) {
      const id = item.id;
      if (id && !evidenceMap.has(id)) {
        evidenceMap.set(id, {
          id,
          ruleId: item.ruleId,
          statement: item.statement,
          effect: item.effect,
          level: item.timingEvidence?.dashaLevel,
          source: item.vargaEvidence ? 'VARGA' : (item.timingEvidence ? 'DASHA' : 'D1'),
          strength: item.strength,
          domain: 'WEALTH'
        });
      }
    }
  }

  // Ensure every evidenceIds referenced on Career / Wealth timing activations exists in evidence collection
  const allReferencedEvidenceIds: string[] = [];
  if (resolvedCareerTiming?.mahadasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedCareerTiming.mahadasha.evidenceIds);
  }
  if (resolvedCareerTiming?.antardasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedCareerTiming.antardasha.evidenceIds);
  }
  if (resolvedCareerTiming?.pratyantardasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedCareerTiming.pratyantardasha.evidenceIds);
  }
  if (resolvedWealthTiming?.mahadasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedWealthTiming.mahadasha.evidenceIds);
  }
  if (resolvedWealthTiming?.antardasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedWealthTiming.antardasha.evidenceIds);
  }
  if (resolvedWealthTiming?.pratyantardasha?.evidenceIds) {
    allReferencedEvidenceIds.push(...resolvedWealthTiming.pratyantardasha.evidenceIds);
  }

  const unresolvedEvidenceIds: string[] = [];
  for (const id of allReferencedEvidenceIds) {
    if (id && !evidenceMap.has(id)) {
      if (!unresolvedEvidenceIds.includes(id)) {
        unresolvedEvidenceIds.push(id);
      }
    }
  }

  if (unresolvedEvidenceIds.length > 0 && availability === 'AVAILABLE') {
    availability = 'PARTIAL';
  }

  const evidence: readonly DashaTimingEvidenceProduct[] = Object.freeze(
    Array.from(evidenceMap.values())
  );

  let wealthHierarchy: DashaWealthHierarchySynthesis | undefined;
  if (
    wealthTiming &&
    typeof wealthTiming === 'object' &&
    'periodTimingActivations' in (wealthTiming as any)
  ) {
    const activations = getWealthPeriodTimingActivations(wealthTiming as DomainInterpretation);
    const { md, ad, pd } = indexDashaPeriodActivations(activations);
    if (md && ad && pd) {
      wealthHierarchy = synthesizeWealthDashaHierarchy(md, ad, pd);
    }
  }

  return {
    availability,
    asOf,
    timeline: {
      availability: timelineAvailability,
      birthAnchor,
      periods,
      completeness: timelineCompleteness,
      ...(subPeriodComputer ? { subPeriodComputer } : {})
    },
    ...(current ? { current } : {}),
    ...(interpretation ? { interpretation } : {}),
    ...(resolvedCareerTiming ? { career: resolvedCareerTiming } : {}),
    ...(resolvedWealthTiming ? { wealth: resolvedWealthTiming } : {}),
    ...(canonicalCareerDasha ? {
      canonicalCareerDasha,
      careerEvidenceProvenance: projectCareerEvidenceProvenance(canonicalCareerDasha,
        careerTiming && 'evidence' in careerTiming ? careerTiming.evidence : [])
    } : {}),
    careerDashaState: mapCareerDashaProjectionState(canonicalCareerDasha),
    ...(wealthHierarchy ? { wealthHierarchy } : {}),
    evidence,
    ...(unresolvedEvidenceIds.length > 0
      ? { unresolvedEvidenceIds: Object.freeze(unresolvedEvidenceIds) }
      : {})
  };
}

/** Canonical trace rows stay separate from generic timing/legacy evidence IDs. */
export function projectCareerEvidenceProvenance(
  projection: CareerDashaProductProjection,
  ledger: DomainInterpretation['evidence']
): NonNullable<DashaTimingViewModel['careerEvidenceProvenance']> {
  const { canonical, timing } = projection;
  const periods = [timing.mahadasha, timing.antardasha, timing.pratyantardasha];
  return Object.freeze(canonical.evidence.map(record => {
    const period = periods.find(candidate => candidate?.period === record.level);
    const matched = ledger.filter(row =>
      period?.canonicalEvidenceIds?.includes(record.id) &&
      period.planet === record.planet && period.periodId === record.periodId &&
      period.parentPeriodId === record.parentPeriodId &&
      canonical.evidence.filter(candidate => candidate.id === record.id || candidate.identityKey === record.identityKey).length === 1 &&
      period.evidenceIds.includes(row.id) && row.identityKey === record.identityKey &&
      row.domain === 'CAREER' && row.source === 'DASHA' &&
      row.phase === 'DASHA_ACTIVATION' && row.timing?.level === record.level &&
      row.timing?.period === record.level &&
      row.timing?.planet === record.planet &&
      ledger.filter(candidate => candidate.id === row.id).length === 1
    );
    // The adapter already establishes the allowed occurrence IDs. If the
    // supplied ledger is degraded, never display half of a MIXED pair.
    const complete = record.direction === 'MIXED'
      ? matched.length === 2 && matched.some(row => row.polarity === 'SUPPORTING') &&
        matched.some(row => row.polarity === 'CHALLENGING')
      : matched.length === 1;
    const occurrences = complete ? matched : [];
    return Object.freeze({
      record,
      occurrences: Object.freeze(occurrences.map(row => ({
        id: row.id, ruleId: row.ruleId, statement: row.statement, effect: row.polarity
      }))),
      unresolvedOccurrence: !complete,
      unresolvedRule: !record.provenance.ruleIds?.length || occurrences.some(row => !row.ruleId)
    });
  }));
}

/**
 * Report/selected-node identity verdicts cannot detect every active-chain
 * failure (e.g. asOf or containment). Classify the full producer diagnostic
 * union explicitly; adding a new temporal code requires a classification.
 * Missing required period is unavailable, not malformed; fallback is trace-only.
 */
type TemporalDiagnostic = Extract<CareerDashaActivationDiagnosticCode, `C9_TEMPORAL_${string}`>;
export const temporalDiagnosticClassification = {
  C9_TEMPORAL_LEGACY_FALLBACK: 'TRACE_ONLY',
  C9_TEMPORAL_UNAVAILABLE: 'UNAVAILABLE',
  C9_TEMPORAL_PERIOD_MISSING: 'MISSING_PERIOD',
  C9_TEMPORAL_INVALID: 'INVALID',
  C9_TEMPORAL_CHAIN_CONFLICT: 'INVALID',
  C9_TEMPORAL_AS_OF_MISMATCH: 'INVALID',
  C9_TEMPORAL_REPORT_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_LEVEL_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_PLANET_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_INTERVAL_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_OUTSIDE_AS_OF: 'INVALID',
  C9_TEMPORAL_PERIOD_PARENT_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_IDENTITY_INVALID: 'INVALID',
  C9_TEMPORAL_PERIOD_DUPLICATE: 'INVALID',
  C9_TEMPORAL_PERIOD_NOT_IN_CHAIN: 'INVALID'
} as const satisfies Record<TemporalDiagnostic, 'INVALID' | 'UNAVAILABLE' | 'MISSING_PERIOD' | 'TRACE_ONLY'>;

/**
 * Presentation-only completeness classification. Use producer facts, not the
 * favorability of a verdict or the number of emitted occurrence references.
 * An optional absent PD is not a failed assessment.
 */
export function mapCareerDashaProjectionState(
  projection?: CareerDashaProductProjection
): CareerDashaTimingProjectionState {
  if (!projection) return {
    state: classifyCareerDashaProjectionState({
      invalid: false, missing: true, unavailable: false, unassessed: false,
      partial: false, hasCanonicalEvidence: false
    }),
    diagnostics: []
  };
  const { canonical, timing } = projection;
  const levels = [canonical.md, canonical.ad, ...(timing.missingPratyantardasha ? [] : [canonical.pd])];
  const diagnostics = Object.freeze([...new Set([
    ...(canonical.diagnosticCodes ?? []),
    ...(canonical.hierarchy?.diagnosticCodes ?? []),
    ...(canonical.hierarchy?.diagnostics ?? []),
    ...(canonical.reportIdentityValidation?.diagnostics.map(item => item.code) ?? []),
    ...[canonical.md, canonical.ad, canonical.pd].flatMap(period => [
      ...(period.diagnostics ?? []), ...(period.assessment?.diagnostics ?? [])
    ])
  ])]);
  return {
    state: classifyCareerDashaProjectionState({
      invalid: canonical.periodIdentityState === 'INVALID' ||
        canonical.reportIdentityValidation?.state === 'INVALID' ||
        diagnostics.some(code => temporalDiagnosticClassification[code as TemporalDiagnostic] === 'INVALID'),
      missing: false,
      unavailable: canonical.resolutionStatus === 'UNAVAILABLE' || canonical.resolutionStatus === 'BLOCKED' ||
        diagnostics.some(code => temporalDiagnosticClassification[code as TemporalDiagnostic] === 'UNAVAILABLE') ||
        levels.every(period => period.assessment?.completeness === 'UNAVAILABLE'),
      // NOT_ASSESSED is the hierarchy verdict, not the per-period verdict.
      unassessed: levels.every(period => period.assessment === undefined) ||
        (canonical.resolutionStatus === 'NOT_ASSESSED' &&
          !levels.some(period => period.assessment?.completeness === 'FULL' || period.assessment?.completeness === 'PARTIAL')),
      partial: !canonical.hierarchy || canonical.resolutionStatus !== 'RESOLVED' ||
        diagnostics.some(code => temporalDiagnosticClassification[code as TemporalDiagnostic] === 'MISSING_PERIOD') ||
        canonical.semanticStatus === 'PARTIAL' || canonical.semanticStatus === 'INSUFFICIENT' ||
        canonical.semanticStatus === 'UNAVAILABLE' ||
        levels.some(period => period.assessment?.completeness !== 'FULL'),
      // Only the resolved, fully assessed branch can reach either assessed state.
      hasCanonicalEvidence: canonical.evidence.length > 0
    }),
    diagnostics
  };
}

/** State-only input for deterministic precedence testing; not a second C9 model. */
export interface CareerDashaProjectionFacts {
  readonly invalid: boolean;
  readonly missing: boolean;
  readonly unavailable: boolean;
  readonly unassessed: boolean;
  readonly partial: boolean;
  readonly hasCanonicalEvidence: boolean;
}

export function classifyCareerDashaProjectionState(facts: CareerDashaProjectionFacts): CareerDashaProjectionState {
  if (facts.invalid) return 'INVALID';
  if (facts.missing) return 'MISSING';
  if (facts.unavailable) return 'UNAVAILABLE';
  if (facts.unassessed) return 'UNASSESSED';
  if (facts.partial) return 'PARTIALLY_RESOLVED';
  return facts.hasCanonicalEvidence ? 'ASSESSED_AVAILABLE' : 'ASSESSED_EMPTY';
}

function getTimelineCompleteness(
  periods: readonly VimshottariMahadashaPeriod[] | undefined,
  requestedStart: string,
  requestedHorizon: string
): NonNullable<DashaTimingViewModel['timeline']['completeness']> {
  const requestedEndMs = parseIsoInstant(requestedHorizon);
  const requestedStartMs = parseIsoInstant(requestedStart);
  if (requestedEndMs === undefined || requestedStartMs === undefined || requestedEndMs <= requestedStartMs) {
    return { status: 'INVALID_HORIZON', requestedHorizon };
  }
  if (!isCompleteDashaTimeline(periods)) {
    return { status: 'INVALID_TIMELINE', requestedHorizon };
  }
  const firstStart = parseIsoInstant(periods[0].start);
  const lastEnd = parseIsoInstant(periods[periods.length - 1].end);
  if (firstStart === undefined || lastEnd === undefined) {
    return { status: 'INVALID_TIMELINE', requestedHorizon };
  }
  return {
    status: firstStart <= requestedStartMs && requestedEndMs <= lastEnd ? 'COMPLETE' : 'TRUNCATED',
    requestedHorizon
  };
}

function isCompleteDashaTimeline(
  periods: readonly VimshottariMahadashaPeriod[] | undefined
): periods is readonly VimshottariMahadashaPeriod[] {
  if (!Array.isArray(periods) || periods.length === 0) return false;
  const validateSiblings = (
    siblings: readonly { readonly start: string; readonly end: string }[],
    parent?: { readonly start: number; readonly end: number }
  ): boolean => {
    if (!Array.isArray(siblings) || siblings.length === 0) return false;
    let previousEnd: number | undefined;
    for (const [index, period] of siblings.entries()) {
      if (!period || typeof period.start !== 'string' || typeof period.end !== 'string') return false;
      const start = parseIsoInstant(period.start);
      const end = parseIsoInstant(period.end);
      if (start === undefined || end === undefined || start >= end
        || (previousEnd !== undefined && start !== previousEnd)
        || (parent && (start < parent.start || end > parent.end))
        || (parent && index === 0 && start !== parent.start)
        || (parent && index === siblings.length - 1 && end !== parent.end)) {
        return false;
      }
      previousEnd = end;
    }
    return true;
  };

  if (!validateSiblings(periods)) return false;
  for (const md of periods) {
    const mdStart = parseIsoInstant(md.start);
    const mdEnd = parseIsoInstant(md.end);
    if (mdStart === undefined || mdEnd === undefined || !validateSiblings(md.antardashas, { start: mdStart, end: mdEnd })) {
      return false;
    }
    for (const ad of md.antardashas) {
      const adStart = parseIsoInstant(ad.start);
      const adEnd = parseIsoInstant(ad.end);
      if (adStart === undefined || adEnd === undefined
        || !validateSiblings(ad.pratyantardashas ?? [], { start: adStart, end: adEnd })) {
        return false;
      }
    }
  }
  return true;
}

function parseIsoInstant(value: string): number | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return undefined;
  const [, yearValue, monthValue, dayValue, hourValue, minuteValue, secondValue, , , offsetHourValue, offsetMinuteValue] = match;
  const year = Number(yearValue);
  const month = Number(monthValue);
  const day = Number(dayValue);
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const second = Number(secondValue);
  const offsetHour = offsetHourValue === undefined ? 0 : Number(offsetHourValue);
  const offsetMinute = offsetMinuteValue === undefined ? 0 : Number(offsetMinuteValue);
  if (month < 1 || month > 12 || hour > 23 || minute > 59 || second > 59
    || offsetHour > 23 || offsetMinute > 59) {
    return undefined;
  }
  const calendarDate = new Date(0);
  calendarDate.setUTCFullYear(year, month - 1, day);
  calendarDate.setUTCHours(hour, minute, second, 0);
  if (calendarDate.getUTCFullYear() !== year || calendarDate.getUTCMonth() !== month - 1
    || calendarDate.getUTCDate() !== day) {
    return undefined;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : undefined;
}
