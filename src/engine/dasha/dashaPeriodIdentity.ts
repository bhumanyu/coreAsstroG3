import { Planet } from '../../types';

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
export const DASHA_HIERARCHY_INCOMPLETE_CODE = 'DASHA_HIERARCHY_INCOMPLETE' as const;

/**
 * Report-level identity state. `DashaReportIdentityState` in
 * dashaInterpretationTypes is an alias of this union.
 *
 * - CANONICAL: every emitted MD/AD/PD node carries a valid periodId and all
 *   AD/PD parentPeriodId chains resolve within their consistency scope.
 * - LEGACY: no node carries canonical identity; legacy resolver IDs remain
 *   the only selection keys (migration path).
 * - INVALID: some nodes carry identity but the tree is inconsistent
 *   (missing IDs, collisions, parent mismatches) or unexpectedly incomplete.
 */
export type DashaPeriodIdentityState = 'CANONICAL' | 'LEGACY' | 'INVALID';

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
    }
  | {
      readonly code: typeof DASHA_HIERARCHY_INCOMPLETE_CODE;
      /** Caller-supplied scope label (e.g. 'MAHADASHA_TREE', 'ACTIVE_CHAIN'). */
      readonly scope: string;
      /** The hierarchy level that is unexpectedly absent. */
      readonly missingLevel: DashaPeriodLevel;
      readonly occurrences: number;
    };

const canonicalDashaPeriodIdBrand: unique symbol = Symbol('canonicalDashaPeriodId');

/**
 * Branded canonical DASHA:V1 period identity. Only values produced by
 * `buildDashaPeriodId` or validated by `isCanonicalDashaPeriodId` carry this
 * brand, so legacy resolver IDs (`v2|VIMSHOTTARI|...`) and consumer-invented
 * strings are rejected at compile time when a domain API demands canonical
 * provenance.
 */
export type CanonicalDashaPeriodId = string & {
  readonly [canonicalDashaPeriodIdBrand]: 'DASHA:V1';
};

/**
 * ISO-8601 instant shape accepted inside a canonical period ID. The minted
 * format always carries a timezone designator; offsets are accepted so
 * equivalent instants remain valid, but the value is never normalized.
 */
const CANONICAL_ID_INSTANT_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;

let canonicalPlanetIds: ReadonlySet<string> | undefined;

/**
 * Lazily resolved set of valid `Planet` identifiers. Resolved on first use
 * (not at module load) so this module stays safe inside the existing
 * types ↔ engine import cycle.
 */
function planetIdentifierSet(): ReadonlySet<string> {
  if (canonicalPlanetIds === undefined) {
    canonicalPlanetIds = new Set(Object.values(Planet) as string[]);
  }
  return canonicalPlanetIds;
}

function isCanonicalIdInstant(value: string): boolean {
  return CANONICAL_ID_INSTANT_PATTERN.test(value) && Number.isFinite(Date.parse(value));
}

/**
 * Returns true when `value` is a canonical DASHA:V1 period identity string.
 * Legacy resolver IDs (e.g. `v2|VIMSHOTTARI|md|...`) are NOT canonical IDs;
 * consumers must keep the two identity systems distinguishable.
 *
 * Full-format validation only — the complete canonical shape is enforced:
 * `DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}` where LEVEL is a supported
 * `DashaPeriodLevel`, PLANET is a valid `Planet` identifier, both timestamps
 * are parseable ISO instants, and start is strictly before end. This is a
 * validation boundary shared by every consumer (Wealth evaluator, selection
 * resolvers, future producers); it never recalculates or normalizes the ID.
 */
/**
 * Parses a canonical DASHA:V1 period identity into its components, or
 * returns undefined when `value` is not a fully valid canonical ID.
 * Performs the same full-format validation as `isCanonicalDashaPeriodId`
 * (`DASHA:V1:{LEVEL}:{PLANET}:{startISO}:{endISO}`) and exposes the embedded
 * level/planet/start/end segments so consumers never re-split the string.
 */
export function parseDashaPeriodId(value: unknown): CanonicalDashaPeriodIdentity | undefined {
  if (typeof value !== 'string') return undefined;
  const prefix = `${DASHA_PERIOD_ID_PREFIX}:`;
  if (!value.startsWith(prefix)) return undefined;

  const body = value.slice(prefix.length);
  const levelEnd = body.indexOf(':');
  if (levelEnd <= 0) return undefined;
  const level = body.slice(0, levelEnd);
  if (!LEVEL_ORDER.includes(level as DashaPeriodLevel)) return undefined;

  const rest = body.slice(levelEnd + 1);
  const planetEnd = rest.indexOf(':');
  if (planetEnd <= 0) return undefined;
  const planet = rest.slice(0, planetEnd);
  if (!planetIdentifierSet().has(planet)) return undefined;

  // ISO instants contain ':' in their time component, so the two embedded
  // timestamps are separated by the ':' that precedes the second instant's
  // YYYY-MM-DDT date — the only position matching this pattern inside a
  // well-formed ID body.
  const timestamps = rest.slice(planetEnd + 1);
  const separator = timestamps.search(/:\d{4}-\d{2}-\d{2}T/);
  if (separator <= 0 || separator === timestamps.length - 1) return undefined;
  const start = timestamps.slice(0, separator);
  const end = timestamps.slice(separator + 1);
  if (!isCanonicalIdInstant(start) || !isCanonicalIdInstant(end)) return undefined;
  if (!(Date.parse(start) < Date.parse(end))) return undefined;

  return Object.freeze({
    periodId: value,
    level: level as DashaPeriodLevel,
    planet,
    start,
    end
  });
}

export function isCanonicalDashaPeriodId(value: unknown): value is CanonicalDashaPeriodId {
  return parseDashaPeriodId(value) !== undefined;
}

/**
 * Narrows an unknown value to a branded CanonicalDashaPeriodId, or returns
 * undefined for legacy resolver IDs and any non-DASHA:V1 string. Use at
 * domain boundaries that must never accept legacy provenance.
 */
export function asCanonicalDashaPeriodId(value: unknown): CanonicalDashaPeriodId | undefined {
  return isCanonicalDashaPeriodId(value) ? value : undefined;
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
): CanonicalDashaPeriodId {
  return `${DASHA_PERIOD_ID_PREFIX}:${level}:${planet}:${start}:${end}` as CanonicalDashaPeriodId;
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

/**
 * One consistency scope for full-tree identity validation. Parent chains are
 * resolved WITHIN a scope: the canonical MD→AD→PD tree and each declared
 * active-chain projection are validated independently so that legitimately
 * repeated periodIds across scopes are not reported as collisions.
 */
export interface DashaPeriodIdentityScopeInput {
  /** Caller-supplied label echoed into DASHA_HIERARCHY_INCOMPLETE diagnostics. */
  readonly label: string;
  /** Flat period identities emitted inside this scope. */
  readonly entries: readonly PeriodIdBearing[];
  /** Producer-reported diagnostics propagated verbatim for this scope. */
  readonly reportedDiagnostics?: readonly DashaPeriodIdentityDiagnostic[];
  /**
   * True when the producer explicitly declares this scope a partial
   * hierarchy. Missing descendant levels are then expected rather than
   * malformed; periodId/parentPeriodId validation is NOT relaxed.
   */
  readonly declaredPartial?: boolean;
  /**
   * Counts of nodes missing a required child level (e.g. an MD without ADs
   * contributes { missingLevel: 'ANTARDASHA' }).
   */
  readonly incompleteChildren?: readonly {
    readonly missingLevel: DashaPeriodLevel;
    readonly occurrences: number;
  }[];
}

export interface DashaPeriodIdentityAssessment {
  readonly state: DashaPeriodIdentityState;
  readonly diagnostics: readonly DashaPeriodIdentityDiagnostic[];
}

const EMPTY_IDENTITY_ASSESSMENT: DashaPeriodIdentityAssessment = Object.freeze({
  state: 'LEGACY',
  diagnostics: Object.freeze([])
});

function hasIdentityValue(periodId: unknown): boolean {
  return typeof periodId === 'string' && periodId.trim().length > 0;
}

/**
 * Single validation entry point for canonical period identity. Walks every
 * supplied consistency scope (full tree plus any declared active-chain
 * projections), re-collects identity diagnostics from the emitted nodes, and
 * unions producer-reported diagnostics verbatim.
 *
 * State resolution:
 * - LEGACY when no node carries canonical identity and no diagnostics were
 *   reported. Legacy reports stay resolvable through legacy IDs.
 * - INVALID when identity is present but inconsistent: missing/empty IDs,
 *   collisions, cross-level ID reuse, unresolved parent chains, reported
 *   producer diagnostics, or an unexpectedly incomplete hierarchy
 *   (DASHA_HIERARCHY_INCOMPLETE) in a scope not declared partial.
 * - CANONICAL otherwise: every node carries a valid periodId and all
 *   AD/PD parentPeriodId chains resolve within their scope.
 *
 * Never throws; malformed input degrades to INVALID/LEGACY rather than
 * propagating exceptions.
 */
export function assessDashaPeriodIdentityScopes(
  scopes: readonly DashaPeriodIdentityScopeInput[] | null | undefined
): DashaPeriodIdentityAssessment {
  if (scopes === null || scopes === undefined || !Array.isArray(scopes)) {
    return EMPTY_IDENTITY_ASSESSMENT;
  }
  const list = scopes as readonly DashaPeriodIdentityScopeInput[];

  const entries = list.flatMap(scope => scope?.entries ?? []);
  const reported = list.flatMap(scope => scope?.reportedDiagnostics ?? []);
  const hasCanonicalIdentity = entries.some(entry => hasIdentityValue(entry?.periodId));
  const isBearing = (entry: PeriodIdBearing | null | undefined): entry is PeriodIdBearing =>
    entry !== null && entry !== undefined && typeof entry === 'object';

  if (!hasCanonicalIdentity && reported.length === 0) {
    return EMPTY_IDENTITY_ASSESSMENT;
  }

  const diagnostics: DashaPeriodIdentityDiagnostic[] = [...reported];
  for (const scope of list) {
    if (!scope) continue;
    const scopeEntries = (scope.entries ?? []).filter(isBearing);
    diagnostics.push(...collectDashaPeriodIdDiagnostics(scopeEntries));

    const scopeHasIdentity = scopeEntries.some(entry => hasIdentityValue(entry?.periodId));
    if (scopeHasIdentity && scope.declaredPartial !== true) {
      for (const gap of scope.incompleteChildren ?? []) {
        if (gap.occurrences > 0) {
          diagnostics.push(Object.freeze({
            code: DASHA_HIERARCHY_INCOMPLETE_CODE,
            scope: scope.label,
            missingLevel: gap.missingLevel,
            occurrences: gap.occurrences
          }));
        }
      }
    }
  }

  return Object.freeze({
    state: diagnostics.length > 0 ? 'INVALID' : 'CANONICAL',
    diagnostics: Object.freeze(diagnostics)
  });
}
