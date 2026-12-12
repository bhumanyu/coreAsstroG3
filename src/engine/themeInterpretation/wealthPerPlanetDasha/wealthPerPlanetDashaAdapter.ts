import type { DashaInterpretationReport } from '../../dashaInterpretation/dashaInterpretationTypes';
import { collectDashaPeriodIdDiagnostics, type PeriodIdBearing } from '../../dasha/dashaPeriodIdentity';
import type { ThemeInterpretationContext } from '../themeInterpretationContext';
import type { ThemeTimingEvidence } from '../themeInterpretationTypes';
import type {
  WealthDashaCanonicalPeriod,
  WealthDashaLegacyEvidence,
  WealthPerPlanetDashaAssessment
} from '../../../domain/wealth/wealthDasha';
import { evaluateWealthPerPlanetDasha } from '../../../domain/wealth/wealthDasha';

/**
 * Adapter from the canonical Dasha interpretation already supplied to the
 * Wealth domain. It reads the active nodes only; it never derives periods.
 * Missing nodes are omitted rather than fabricated.
 */
export function toWealthDashaCanonicalPeriods(
  report?: DashaInterpretationReport
): readonly WealthDashaCanonicalPeriod[] {
  const active = report?.current ?? report?.activePeriods;
  if (!active) return Object.freeze([]);

  // Canonical-identity gate: producer diagnostics or missing/invalid period
  // identity make the identity state unavailable — emit no canonical periods
  // rather than correlating unscoped or incomplete identities. Absent nodes
  // are skipped (never fabricated), matching the previous omission policy.
  const identityEntries: PeriodIdBearing[] = [];
  const mdNode = active.mahadasha;
  const adNode = active.antardasha;
  const pdNode = active.pratyantardasha;
  if (mdNode) {
    identityEntries.push({ periodId: mdNode.periodId, level: 'MAHADASHA' });
  }
  if (adNode) {
    identityEntries.push({
      periodId: adNode.periodId,
      level: 'ANTARDASHA',
      ...(adNode.parentPeriodId !== undefined
        ? { parentPeriodId: adNode.parentPeriodId }
        : {})
    });
  }
  if (pdNode) {
    identityEntries.push({
      periodId: pdNode.periodId,
      level: 'PRATYANTARDASHA',
      ...(pdNode.parentPeriodId !== undefined
        ? { parentPeriodId: pdNode.parentPeriodId }
        : {})
    });
  }
  const propagated = report?.periodIdDiagnostics;
  const identityDiagnostics = (propagated && propagated.length > 0)
    ? propagated
    : collectDashaPeriodIdDiagnostics(identityEntries);
  if (identityDiagnostics.length > 0) {
    return Object.freeze([]);
  }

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

  return Object.freeze(candidates.flatMap(({ level, node }) => {
    const planet = node?.planet ?? node?.lord;
    if (!node || !planet || typeof node.periodId !== 'string' || node.periodId.trim().length === 0) {
      return [];
    }
    return [Object.freeze({
      periodId: node.periodId,
      ...(node.parentPeriodId !== undefined ? { parentPeriodId: node.parentPeriodId } : {}),
      level,
      planet,
      start: node.start,
      end: node.end
    })];
  }));
}

/**
 * Context adapter for the Wealth theme pipeline. The caller must pass the
 * canonical temporal-state Dasha interpretation via ThemeInterpretationContext.
 * Legacy WEALTH_DASHA_TIMING_001 evidence is retained as timing-only context.
 */
export function evaluateWealthPerPlanetDashaFromContext(
  context: ThemeInterpretationContext,
  legacyTimingEvidence: readonly ThemeTimingEvidence[] = []
): readonly WealthPerPlanetDashaAssessment[] {
  const periods = toWealthDashaCanonicalPeriods(context.dashaInterpretation);
  const legacyEvidence: readonly WealthDashaLegacyEvidence[] = legacyTimingEvidence.map(timing =>
    Object.freeze({
      sourceRuleId: 'WEALTH_DASHA_TIMING_001' as const,
      timing: Object.freeze({
        ...timing,
        houses: Object.freeze([...timing.houses])
      })
    })
  );
  return evaluateWealthPerPlanetDasha(periods, legacyEvidence);
}
