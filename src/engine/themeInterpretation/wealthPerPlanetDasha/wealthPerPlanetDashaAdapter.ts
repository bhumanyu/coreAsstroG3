import type { DashaInterpretationReport } from '../../dashaInterpretation/dashaInterpretationTypes';
import {
  DASHA_HIERARCHY_INCOMPLETE_CODE,
  isCanonicalDashaPeriodId,
  parseDashaPeriodId
} from '../../dasha/dashaPeriodIdentity';
import { validateDashaReportPeriodIdentity } from '../../dashaInterpretation/dashaReportIdentity';
import type { ThemeInterpretationContext } from '../themeInterpretationContext';
import type { ThemeTimingEvidence } from '../themeInterpretationTypes';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaLegacyEvidence,
  WealthPerPlanetDashaAssessment
} from '../../../domain/wealth/wealthDasha';
import { evaluateWealthPerPlanetDasha } from '../../../domain/wealth/wealthDasha';

/**
 * Adapter-level diagnostic codes. These are distinct from the shared
 * DASHA_HIERARCHY_INCOMPLETE producer diagnostic: they describe how the
 * adapter treated the report's identity/hierarchy state.
 */
export const WEALTH_DASHA_INCOMPLETE_HIERARCHY = 'WEALTH_DASHA_INCOMPLETE_HIERARCHY' as const;
export const WEALTH_DASHA_PERIOD_IDENTITY_INVALID = 'WEALTH_DASHA_PERIOD_IDENTITY_INVALID' as const;
export const WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED = 'WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED' as const;
export const WEALTH_DASHA_REPORT_INCOMPLETE = 'WEALTH_DASHA_REPORT_INCOMPLETE' as const;

export interface WealthDashaAdaptationResult {
  readonly periods: readonly WealthDashaCanonicalPeriod[];
  readonly diagnostics: readonly string[];
}

const EMPTY_ADAPTATION: WealthDashaAdaptationResult = Object.freeze({
  periods: Object.freeze([]),
  diagnostics: Object.freeze([])
});

/**
 * Adapter from the canonical Dasha interpretation already supplied to the
 * Wealth domain. It reads the active nodes only; it never derives periods.
 * Missing nodes are omitted rather than fabricated.
 *
 * Identity/completeness contract (centralized validation boundary):
 * - The shared full-tree validator (`validateDashaReportPeriodIdentity`)
 *   decides the report's identity state; this adapter never re-implements
 *   per-node identity checks.
 * - Canonical periods are emitted only when the state is CANONICAL — which
 *   includes reports that explicitly declare `periodIdentityScope: 'PARTIAL'`
 *   and whose emitted nodes still carry a consistent canonical identity.
 * - INCOMPLETE reports (any non-INVALID identity state) emit nothing and
 *   surface WEALTH_DASHA_REPORT_INCOMPLETE — completeness means "structure
 *   present", not "field-valid", and is enforced independently of identity.
 * - LEGACY reports emit nothing (no canonical provenance exists).
 * - INVALID reports emit nothing and surface a diagnostic. An incomplete
 *   hierarchy (e.g. MD/AD present but PD unexpectedly absent) is reported as
 *   WEALTH_DASHA_INCOMPLETE_HIERARCHY rather than silently emitting the
 *   present nodes; other identity failures report
 *   WEALTH_DASHA_PERIOD_IDENTITY_INVALID. An explicitly declared partial
 *   hierarchy that passes identity validation emits its declared subset and
 *   is marked WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED.
 */
export function adaptWealthDashaCanonicalPeriods(
  report?: DashaInterpretationReport
): WealthDashaAdaptationResult {
  const active = report?.current ?? report?.activePeriods;
  if (!report || !active) return EMPTY_ADAPTATION;

  const validation = validateDashaReportPeriodIdentity(report);
  if (validation.state === 'INVALID') {
    const incompleteHierarchy = validation.diagnostics.some(
      diagnostic => diagnostic.code === DASHA_HIERARCHY_INCOMPLETE_CODE
    );
    return Object.freeze({
      periods: Object.freeze([]),
      diagnostics: Object.freeze([
        incompleteHierarchy
          ? WEALTH_DASHA_INCOMPLETE_HIERARCHY
          : WEALTH_DASHA_PERIOD_IDENTITY_INVALID
      ])
    });
  }
  // Completeness gate: an INCOMPLETE report (any non-INVALID identity
  // state) must not produce assessments. Fail closed with a diagnostic
  // distinct from the identity-invalid one.
  if (validation.reportCompleteness === 'INCOMPLETE') {
    return Object.freeze({
      periods: Object.freeze([]),
      diagnostics: Object.freeze([WEALTH_DASHA_REPORT_INCOMPLETE])
    });
  }
  if (validation.state === 'LEGACY') return EMPTY_ADAPTATION;

  const candidates: readonly {
    readonly level: WealthDashaCanonicalPeriod['level'];
    readonly node: {
      readonly planet: WealthDashaCanonicalPeriod['planet'];
      readonly lord?: WealthDashaCanonicalPeriod['planet'];
      readonly start: string;
      readonly end: string;
      readonly periodId?: string;
      readonly parentPeriodId?: string;
    } | undefined;
  }[] = [
    { level: 'MAHADASHA', node: active.mahadasha },
    { level: 'ANTARDASHA', node: active.antardasha },
    { level: 'PRATYANTARDASHA', node: active.pratyantardasha }
  ];

  const periods = candidates.flatMap(({ level, node }) => {
    const planet = node?.planet ?? node?.lord;
    if (
      !node ||
      !planet ||
      !isCanonicalDashaPeriodId(node.periodId)
    ) {
      return [];
    }
    // periodId is minted from the canonical (unclipped) boundaries while
    // node.start/end carry the emitted clipped interval. Emit the ID-encoded
    // canonical dates so downstream identity validation
    // (parsedPeriodId.start === period.start) stays consistent. Report nodes
    // are never mutated.
    const parsed = parseDashaPeriodId(node.periodId);
    if (!parsed || parsed.level !== level || parsed.planet !== String(planet)) {
      return [];
    }
    const parentPeriodId = isCanonicalDashaPeriodId(node.parentPeriodId)
      ? node.parentPeriodId
      : undefined;
    return [Object.freeze({
      periodId: node.periodId,
      ...(parentPeriodId !== undefined ? { parentPeriodId } : {}),
      level,
      planet,
      start: parsed.start,
      end: parsed.end
    })];
  });

  const declaredPartial = report.periodIdentityScope === 'PARTIAL';
  return Object.freeze({
    periods: Object.freeze(periods),
    diagnostics: Object.freeze(
      declaredPartial ? [WEALTH_DASHA_PARTIAL_HIERARCHY_DECLARED] : []
    )
  });
}

/**
 * Periods-only view of the adapter for callers that do not need diagnostics.
 */
export function toWealthDashaCanonicalPeriods(
  report?: DashaInterpretationReport
): readonly WealthDashaCanonicalPeriod[] {
  return adaptWealthDashaCanonicalPeriods(report).periods;
}

export interface WealthPerPlanetDashaContextEvaluation {
  readonly assessments: readonly WealthPerPlanetDashaAssessment[];
  /** Adapter-level identity/completeness diagnostics (empty when clean). */
  readonly diagnostics: readonly string[];
}

export interface WealthDashaLegacyTimingInput extends ThemeTimingEvidence {
  /** Existing evidence-row ID supplied by the producer; the adapter never creates one. */
  readonly evidenceId?: string;
}

/**
 * Context adapter for the Wealth theme pipeline. The caller must pass the
 * canonical temporal-state Dasha interpretation via ThemeInterpretationContext.
 * Legacy WEALTH_DASHA_TIMING_001 evidence is retained as timing-only context.
 */
export function evaluateWealthPerPlanetDashaFromContext(
  context: ThemeInterpretationContext,
  legacyTimingEvidence: readonly WealthDashaLegacyTimingInput[] = []
): WealthPerPlanetDashaContextEvaluation {
  const adaptation = adaptWealthDashaCanonicalPeriods(context.dashaInterpretation);
  const legacyEvidence: readonly WealthDashaLegacyEvidence[] = legacyTimingEvidence.map(
    ({ evidenceId, ...timing }) => Object.freeze({
      sourceRuleId: 'WEALTH_DASHA_TIMING_001' as const,
      ...(evidenceId !== undefined ? { sourceEvidenceId: evidenceId } : {}),
      timing: Object.freeze({
        ...timing,
        houses: Object.freeze([...timing.houses])
      })
    })
  );
  return Object.freeze({
    assessments: evaluateWealthPerPlanetDasha(adaptation.periods, legacyEvidence),
    diagnostics: adaptation.diagnostics
  });
}
