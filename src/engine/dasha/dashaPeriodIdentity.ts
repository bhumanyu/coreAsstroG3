/**
 * Canonical Dasha Period Identity (DASHA:V1).
 *
 * Identity scope: `periodId` is a PERIOD-LOCAL key. It is minted from the
 * canonical (unclipped) period boundaries produced by a single Vimshottari
 * calculation and is only meaningful inside that calculation's timeline
 * (equivalently, inside the chart/analysis run that produced it). It is NOT
 * a globally unique identity across charts: two charts may legitimately emit
 * the same `periodId`. Any evidence, evaluation, or selection reference that
 * carries `periodId` must therefore be scoped by a stable chart/analysis
 * identity supplied by the caller (for example the product-layer analysis ID)
 * before it is persisted or correlated across runs.
 *
 * PENDING DECISION: whether `DASHA:V1` should embed a canonical chart
 * identifier is intentionally undecided. Do NOT add one until a canonical
 * chart-identity contract is agreed; scoping stays external to the ID format.
 *
 * Clipped-vs-canonical semantics: `periodId` identifies the underlying
 * CANONICAL period, not the emitted (possibly horizon/birth-clipped)
 * interval. The emitted `start`/`end` fields carry the clipped interval;
 * the ID is minted from the full canonical boundaries so the same underlying
 * period keeps the same `periodId` in full and horizon-clipped timelines.
 * Consumers must not correlate `periodId`s across different calculation
 * horizons expecting emitted-interval semantics.
 *
 * Sookshma/Prana boundary: Sookshma and Prana periods carry NO canonical
 * identity. They are lazy on-demand helpers computed outside the timeline
 * boundary pass and must not be treated as canonical period nodes. When
 * deeper-level provenance is needed, IDs must come from the canonical
 * producer contract (this module), never from consumer-invented schemes.
 */

export const DASHA_PERIOD_ID_VERSION = 'V1' as const;
export const DASHA_PERIOD_ID_PREFIX = `DASHA:${DASHA_PERIOD_ID_VERSION}` as const;

export type DashaPeriodLevel = 'MAHADASHA' | 'ANTARDASHA' | 'PRATYANTARDASHA';

const LEVEL_ORDER: readonly DashaPeriodLevel[] = Object.freeze([
  'MAHADASHA',
  'ANTARDASHA',
  'PRATYANTARDASHA'
]);

const EXPECTED_PARENT_LEVEL: Readonly<Record<DashaPeriodLevel, DashaPeriodLevel | undefined>> =
  Object.freeze({
    MAHADASHA: undefined,
    ANTARDASHA: 'MAHADASHA',
    PRATYANTARDASHA: 'ANTARDASHA'
  });

export interface CanonicalDashaPeriodIdentity {
  readonly periodId: string;
  readonly level: DashaPeriodLevel;
  readonly planet: string;
  readonly start: string;
  readonly end: string;
  readonly parentPeriodId?: string;
}

/**
 * Minimal structural input for identity diagnostics. `parentPeriodId` is
 * optional here so diagnostics can also report it missing; producers are
 * required to emit it on ANTARDASHA/PRATYANTARDASHA periods.
 */
export interface PeriodIdBearing {
  readonly periodId?: string;
  readonly level: DashaPeriodLevel;
  readonly parentPeriodId?: string;
}

export const DASHA_ID_COLLISION_CODE = 'DASHA_ID_COLLISION' as const;
export const DASHA_ID_MISSING_CODE = 'DASHA_ID_MISSING' as const;
export const DASHA_ID_LEVEL_COLLISION_CODE = 'DASHA_ID_LEVEL_COLLISION' as const;
export const DASHA_PARENT_ID_MISMATCH_CODE = 'DASHA_PARENT_ID_MISMATCH' as const;

export type DashaPeriodIdentityDiagnostic =
  | {
      readonly code: typeof DASHA_ID_MISSING_CODE;
      readonly level: DashaPeriodLevel;
      readonly occurrences: number;
    }
  | {
      readonly code: typeof DASHA_ID_COLLISION_CODE;
      readonly periodId: string;
      readonly level: DashaPeriodLevel;
      readonly occurrences: number;
    }
  | {
      readonly code: typeof DASHA_ID_LEVEL_COLLISION_CODE;
      readonly periodId: string;
      readonly levels: readonly DashaPeriodLevel[];
      readonly occurrences: number;
    }
  | {
      readonly code: typeof DASHA_PARENT_ID_MISMATCH_CODE;
      readonly level: DashaPeriodLevel;
      readonly expectedParentLevel: DashaPeriodLevel;
      readonly reason: 'MISSING_PARENT' | 'UNMATCHED_PARENT';
      readonly periodId?: string;
      readonly parentPeriodId?: string;
    };

/**
 * Returns true when `value` is a canonical DASHA:V1 period identity string.
 * Legacy resolver IDs (e.g. `v2|VIMSHOTTARI|md|...`) are NOT canonical IDs;
 * consumers must keep the two identity systems distinguishable.
 */
export function isCanonicalDashaPeriodId(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith(`${DASHA_PERIOD_ID_PREFIX}:`);
}

/**
 * Builds a canonical period identity string.
 * Format: DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}
 */
export function buildDashaPeriodId(
  level: DashaPeriodLevel,
  planet: string,
  start: string,
  end: string
): string {
  return `${DASHA_PERIOD_ID_PREFIX}:${level}:${planet}:${start}:${end}`;
}

/**
 * Collects deterministic diagnostics over a flat list of emitted period
 * identities. Never throws; producers remain non-throwing.
 *
 * Reports:
 * - DASHA_ID_MISSING: missing/empty periodId, grouped per level.
 * - DASHA_ID_COLLISION: the same periodId emitted more than once at one level.
 * - DASHA_ID_LEVEL_COLLISION: the same periodId emitted at more than one level.
 * - DASHA_PARENT_ID_MISMATCH: AD/PD parentPeriodId missing or not matching any
 *   emitted periodId at the expected parent level.
 */
export function collectDashaPeriodIdDiagnostics(
  periods: readonly PeriodIdBearing[]
): readonly DashaPeriodIdentityDiagnostic[] {
  const diagnostics: DashaPeriodIdentityDiagnostic[] = [];
  if (!Array.isArray(periods) || periods.length === 0) {
    return Object.freeze(diagnostics);
  }

  const missingCounts = new Map<DashaPeriodLevel, number>();
  const occurrencesById = new Map<string, { levels: Set<DashaPeriodLevel>; count: number }>();
  const idsByLevel = new Map<DashaPeriodLevel, Set<string>>();

  for (const period of periods) {
    const levelCounts = idsByLevel.get(period.level) ?? new Set<string>();
    idsByLevel.set(period.level, levelCounts);

    const periodId = period.periodId;
    if (typeof periodId !== 'string' || periodId.trim().length === 0) {
      missingCounts.set(period.level, (missingCounts.get(period.level) ?? 0) + 1);
      continue;
    }

    levelCounts.add(periodId);
    const entry = occurrencesById.get(periodId) ?? { levels: new Set<DashaPeriodLevel>(), count: 0 };
    entry.levels.add(period.level);
    entry.count += 1;
    occurrencesById.set(periodId, entry);
  }

  for (const level of LEVEL_ORDER) {
    const occurrences = missingCounts.get(level);
    if (occurrences !== undefined) {
      diagnostics.push(Object.freeze({
        code: DASHA_ID_MISSING_CODE,
        level,
        occurrences
      }));
    }
  }

  for (const [periodId, entry] of occurrencesById) {
    if (entry.count <= 1) continue;
    const levels = LEVEL_ORDER.filter(level => entry.levels.has(level));
    if (levels.length > 1) {
      diagnostics.push(Object.freeze({
        code: DASHA_ID_LEVEL_COLLISION_CODE,
        periodId,
        levels: Object.freeze(levels),
        occurrences: entry.count
      }));
    } else {
      diagnostics.push(Object.freeze({
        code: DASHA_ID_COLLISION_CODE,
        periodId,
        level: levels[0],
        occurrences: entry.count
      }));
    }
  }

  for (const period of periods) {
    const periodLevel: DashaPeriodLevel = period.level;
    const expectedParentLevel = EXPECTED_PARENT_LEVEL[periodLevel];
    if (expectedParentLevel === undefined) continue;

    const parentPeriodId = period.parentPeriodId;
    const parentLevelIds = idsByLevel.get(expectedParentLevel);
    const parentMatches = typeof parentPeriodId === 'string' &&
      parentPeriodId.trim().length > 0 &&
      parentLevelIds !== undefined &&
      parentLevelIds.has(parentPeriodId);

    if (!parentMatches) {
      diagnostics.push(Object.freeze({
        code: DASHA_PARENT_ID_MISMATCH_CODE,
        level: period.level,
        expectedParentLevel,
        reason: typeof parentPeriodId === 'string' && parentPeriodId.trim().length > 0
          ? 'UNMATCHED_PARENT'
          : 'MISSING_PARENT',
        ...(typeof period.periodId === 'string' && period.periodId.trim().length > 0
          ? { periodId: period.periodId }
          : {}),
        ...(typeof parentPeriodId === 'string' && parentPeriodId.trim().length > 0
          ? { parentPeriodId }
          : {})
      }));
    }
  }

  return Object.freeze(diagnostics);
}
