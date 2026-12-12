import {
  DashaInterpretationReport,
  DashaMahadashaInterpretation,
  DashaAntardashaInterpretation,
  DashaPratyantardashaInterpretation
} from '../../engine/dashaInterpretation/dashaInterpretationTypes';
import { DashaSystem, Planet } from '../../types';
import {
  collectDashaPeriodIdDiagnostics,
  isCanonicalDashaPeriodId,
  type DashaPeriodIdentityDiagnostic,
  type PeriodIdBearing
} from '../../engine/dasha/dashaPeriodIdentity';
import {
  validateInterval,
  parseInstant
} from './temporalInterval';

/**
 * Version identifier for MD-AD period resolver IDs.
 * IDs are opaque and encode this version to enable future migration.
 */
export const MD_AD_PERIOD_RESOLVER_VERSION = 'v2' as const;

/**
 * Diagnostic codes collected during period listing.
 * These are informational and do not prevent listing.
 */
export type PeriodDiagnostic =
  | 'INVALID_MAHADASHA_INTERVAL'
  | 'INVALID_ANTARDASHA_INTERVAL'
  | 'ANTARDASHA_OUTSIDE_MAHADASHA'
  | 'DUPLICATE_MAHADASHA_ID'
  | 'DUPLICATE_ANTARDASHA_ID'
  | 'NON_CANONICAL_DATE_FORMAT'
  | 'INVALID_DASHA_PERIOD_IDENTITY';

/**
 * Error codes for period resolution failures.
 */
export type ResolutionError =
  | 'REPORT_UNAVAILABLE'
  | 'UNSUPPORTED_DASHA_SYSTEM'
  | 'MAHADASHA_NOT_FOUND'
  | 'ANTARDASHA_NOT_FOUND'
  | 'ANTARDASHA_NOT_CHILD_OF_MAHADASHA'
  | 'INVALID_SELECTED_PERIOD'
  | 'AMBIGUOUS_MAHADASHA_ID'
  | 'AMBIGUOUS_ANTARDASHA_ID'
  | 'INVALID_DASHA_PERIOD_IDENTITY';

/**
 * Which identity system produced a period reference. Canonical DASHA:V1
 * periodIds and legacy `v2|VIMSHOTTARI|...` resolver IDs are deliberately
 * distinguishable; a legacy ID is never silently treated as canonical.
 */
export type PeriodIdentitySystem = 'CANONICAL_PERIOD_ID' | 'LEGACY_RESOLVER_ID';

/**
 * A period reference plus the canonical producer identity passed through
 * from the interpretation nodes (when present).
 */
export interface PeriodIdentityReference {
  /** The identifier accepted from the selection / emitted as the option id. */
  readonly id: string;
  readonly system: PeriodIdentitySystem;
  /** Canonical DASHA:V1 producer periodId, when the node carries one. */
  readonly periodId?: string;
  /** Canonical parent periodId (AD->MD, PD->AD), when known. */
  readonly parentPeriodId?: string;
}

/**
 * Result of a successful period resolution.
 */
export interface ResolvedPeriod {
  readonly interval: { readonly start: string; readonly end: string };
  readonly mahadasha: {
    readonly planet: Planet;
    readonly start: string;
    readonly end: string;
  };
  readonly mahadashaNode: DashaMahadashaInterpretation;
  readonly antardashaNode: DashaAntardashaInterpretation;
  readonly identity: {
    readonly mahadasha: PeriodIdentityReference;
    readonly antardasha: PeriodIdentityReference;
  };
}

/**
 * Discriminated union for resolution results.
 */
export type ResolutionResult =
  | { readonly ok: true; readonly value: ResolvedPeriod }
  | { readonly ok: false; readonly error: ResolutionError };

/**
 * Selectable mahadasha option.
 */
export interface SelectableMahadasha {
  /**
   * Legacy resolver selection ID (`v2|VIMSHOTTARI|md|...`). Retained during
   * migration; `identitySystem` marks it as LEGACY_RESOLVER_ID. The canonical
   * producer identity is exposed separately via `periodId`.
   */
  readonly id: string;
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly valid: boolean;
  readonly diagnostics: readonly PeriodDiagnostic[];
  readonly identitySystem?: PeriodIdentitySystem;
  /** Canonical DASHA:V1 producer periodId, when the node carries one. */
  readonly periodId?: string;
}

/**
 * Selectable antardasha option.
 */
export interface SelectableAntardasha {
  /** Legacy resolver selection ID; see SelectableMahadasha.id. */
  readonly id: string;
  readonly mahadashaId: string;
  readonly planet: Planet;
  readonly start: string;
  readonly end: string;
  readonly valid: boolean;
  readonly diagnostics: readonly PeriodDiagnostic[];
  readonly identitySystem?: PeriodIdentitySystem;
  /** Canonical DASHA:V1 producer periodId, when the node carries one. */
  readonly periodId?: string;
  /** Canonical parent (Mahadasha) periodId, when known. */
  readonly parentPeriodId?: string;
}

/**
 * Result of listing selectable periods.
 */
export interface SelectablePeriodsResult {
  readonly mahadashas: readonly SelectableMahadasha[];
  readonly antardashas: readonly SelectableAntardasha[];
  readonly diagnostics: readonly PeriodDiagnostic[];
}

/**
 * Check if a date string matches the canonical ISO format (Z-terminated).
 * Format: YYYY-MM-DDTHH:mm:ss.sssZ
 */
function isCanonicalIsoFormat(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(dateStr);
}

/**
 * Parse an ISO date string to a Date.
 * Returns null if invalid.
 * Local wrapper for parseInstant that returns Date instead of timestamp.
 */
function parseDate(dateStr: string): Date | null {
  const timestamp = parseInstant(dateStr);
  return timestamp === null ? null : new Date(timestamp);
}

/**
 * Encode a mahadasha ID.
 * Format: {version}|{system}|md|{planet}|{start}|{end}
 */
export function encodeMahadashaId(
  planet: Planet,
  start: string,
  end: string
): string {
  return `${MD_AD_PERIOD_RESOLVER_VERSION}|${DashaSystem.VIMSHOTTARI}|md|${planet}|${start}|${end}`;
}

/**
 * Encode an antardasha ID.
 * Format: {version}|{system}|ad|{planet}|{start}|{end}|{urlEncodedParentMahadashaId}
 * Uses encodeURIComponent for browser-safe encoding (replaces Buffer/base64).
 */
export function encodeAntardashaId(
  planet: Planet,
  start: string,
  end: string,
  parentMahadashaId: string
): string {
  const encodedParent = encodeURIComponent(parentMahadashaId);
  return `${MD_AD_PERIOD_RESOLVER_VERSION}|${DashaSystem.VIMSHOTTARI}|ad|${planet}|${start}|${end}|${encodedParent}`;
}

/**
 * Encode a pratyantardasha ID.
 * Format mirrors AD IDs and includes the encoded parent antardasha ID.
 */
export function encodePratyantardashaId(
  planet: Planet,
  start: string,
  end: string,
  parentAntardashaId: string
): string {
  return `${MD_AD_PERIOD_RESOLVER_VERSION}|${DashaSystem.VIMSHOTTARI}|pd|${planet}|${start}|${end}|${encodeURIComponent(parentAntardashaId)}`;
}

/**
 * Parse an antardasha ID to extract planet, start, end, and parent mahadasha ID.
 * Returns null if the ID format is invalid.
 */
function parseAntardashaId(
  antardashaId: string
): { planet: string; start: string; end: string; parentMahadashaId: string } | null {
  const parts = antardashaId.split('|');
  // Expected format: v2|VIMSHOTTARI|ad|{planet}|{start}|{end}|{urlEncodedParentMahadashaId}
  if (parts.length !== 7) {
    return null;
  }
  const [version, system, level, planet, start, end, encodedParent] = parts;
  if (version !== MD_AD_PERIOD_RESOLVER_VERSION || system !== DashaSystem.VIMSHOTTARI || level !== 'ad') {
    return null;
  }
  try {
    const parentMahadashaId = decodeURIComponent(encodedParent);
    return { planet, start, end, parentMahadashaId };
  } catch {
    return null;
  }
}

/**
 * Check if an antardasha is contained within its mahadasha.
 * Containment: md.start <= ad.start < ad.end <= md.end
 */
function isAntardashaContained(
  mdStart: string,
  mdEnd: string,
  adStart: string,
  adEnd: string
): boolean {
  const mdStartDate = parseDate(mdStart);
  const mdEndDate = parseDate(mdEnd);
  const adStartDate = parseDate(adStart);
  const adEndDate = parseDate(adEnd);

  if (!mdStartDate || !mdEndDate || !adStartDate || !adEndDate) {
    return false;
  }

  return (
    mdStartDate.getTime() <= adStartDate.getTime() &&
    adStartDate.getTime() < adEndDate.getTime() &&
    adEndDate.getTime() <= mdEndDate.getTime()
  );
}

/**
 * Flatten the canonical period identities carried by a report's nested
 * interpretation nodes. Returns undefined entries' fields verbatim so the
 * collector can report missing IDs and parent mismatches.
 */
function reportPeriodIdentityEntries(
  report: DashaInterpretationReport
): readonly PeriodIdBearing[] {
  const entries: PeriodIdBearing[] = [];
  const pushPeriod = (
    node: DashaMahadashaInterpretation | DashaAntardashaInterpretation | DashaPratyantardashaInterpretation,
    level: PeriodIdBearing['level']
  ): void => {
    const parentPeriodId = 'parentPeriodId' in node ? node.parentPeriodId : undefined;
    entries.push({
      periodId: node.periodId,
      level,
      ...(parentPeriodId !== undefined ? { parentPeriodId } : {})
    });
  };
  for (const md of report.mahadashas) {
    pushPeriod(md, 'MAHADASHA');
    for (const ad of md.antardashas) {
      pushPeriod(ad, 'ANTARDASHA');
      for (const pd of ad.pratyantardashas ?? []) {
        pushPeriod(pd, 'PRATYANTARDASHA');
      }
    }
  }
  return entries;
}

/**
 * Canonical-identity gate for consumers. Legacy reports (no node carries a
 * canonical periodId) remain resolvable through legacy IDs during migration.
 * Once any node carries canonical identity, the full canonical contract is
 * enforced: producer-reported diagnostics are honored and the nested nodes
 * are re-collected so foreign reports cannot bypass the check.
 */
function reportPeriodIdentityDiagnostics(
  report: DashaInterpretationReport
): readonly DashaPeriodIdentityDiagnostic[] {
  const propagated = report.periodIdDiagnostics;
  if (propagated && propagated.length > 0) {
    return propagated;
  }
  const entries = reportPeriodIdentityEntries(report);
  const hasCanonicalIdentity = entries.some(
    entry => typeof entry.periodId === 'string' && entry.periodId.trim().length > 0
  );
  if (!hasCanonicalIdentity) {
    return [];
  }
  return collectDashaPeriodIdDiagnostics(entries);
}

/**
 * List all selectable mahadasha and antardasha periods from a report.
 * Enumerates all periods without filtering by current date.
 * Collects diagnostics for any structural issues found.
 *
 * Producer Contract:
 * ID stability relies on the canonical producer (Vimshottari) emitting Date.toISOString()
 * UTC format. See src/engine/dasha/vimshottari.ts ~L230: start: currentAdStart.toISOString().
 *
 * Entry Validity:
 * Entries with valid: false are listed for observability and will be rejected by
 * resolveSelectedMdAdPeriod (which revalidates at L348-356). Per-entry diagnostics
 * contain only the diagnostics pertaining to that specific entry.
 */
export function listSelectableMdAdPeriods(
  report: DashaInterpretationReport | null | undefined
): SelectablePeriodsResult {
  const diagnostics: PeriodDiagnostic[] = [];
  const mdIdCount = new Map<string, number>();
  const adIdCount = new Map<string, number>();

  if (!report) {
    return { mahadashas: [], antardashas: [], diagnostics };
  }

  // Canonical period-identity gate: when the report carries canonical
  // identities, invalid identity state marks every option unselectable.
  const identityDiagnosticsInvalid = reportPeriodIdentityDiagnostics(report).length > 0;
  if (identityDiagnosticsInvalid) {
    diagnostics.push('INVALID_DASHA_PERIOD_IDENTITY');
  }

  // First pass: count ID occurrences
  for (const md of report.mahadashas) {
    const mdId = encodeMahadashaId(md.planet, md.start, md.end);
    mdIdCount.set(mdId, (mdIdCount.get(mdId) || 0) + 1);

    for (const ad of md.antardashas) {
      const adId = encodeAntardashaId(ad.planet, ad.start, ad.end, mdId);
      adIdCount.set(adId, (adIdCount.get(adId) || 0) + 1);
    }
  }

  // Second pass: build entries with diagnostics
  const mahadashas: SelectableMahadasha[] = [];
  const antardashas: SelectableAntardasha[] = [];

  for (const md of report.mahadashas) {
    const mdDiagnostics: PeriodDiagnostic[] = identityDiagnosticsInvalid
      ? ['INVALID_DASHA_PERIOD_IDENTITY']
      : [];

    // Validate mahadasha interval
    if (!validateInterval(md.start, md.end)) {
      mdDiagnostics.push('INVALID_MAHADASHA_INTERVAL');
      diagnostics.push('INVALID_MAHADASHA_INTERVAL');
    }

    // Check for canonical ISO format
    if (parseDate(md.start) && !isCanonicalIsoFormat(md.start)) {
      mdDiagnostics.push('NON_CANONICAL_DATE_FORMAT');
      diagnostics.push('NON_CANONICAL_DATE_FORMAT');
    }
    if (parseDate(md.end) && !isCanonicalIsoFormat(md.end)) {
      mdDiagnostics.push('NON_CANONICAL_DATE_FORMAT');
      diagnostics.push('NON_CANONICAL_DATE_FORMAT');
    }

    const mdId = encodeMahadashaId(md.planet, md.start, md.end);

    // Check for duplicate mahadasha ID
    if (mdIdCount.get(mdId)! > 1) {
      mdDiagnostics.push('DUPLICATE_MAHADASHA_ID');
      diagnostics.push('DUPLICATE_MAHADASHA_ID');
    }

    mahadashas.push({
      id: mdId,
      planet: md.planet,
      start: md.start,
      end: md.end,
      valid: mdDiagnostics.length === 0,
      diagnostics: Object.freeze(mdDiagnostics),
      identitySystem: 'LEGACY_RESOLVER_ID',
      ...(md.periodId !== undefined ? { periodId: md.periodId } : {})
    });

    // Process antardashas for this mahadasha
    for (const ad of md.antardashas) {
      const adDiagnostics: PeriodDiagnostic[] = identityDiagnosticsInvalid
        ? ['INVALID_DASHA_PERIOD_IDENTITY']
        : [];

      // Validate antardasha interval
      if (!validateInterval(ad.start, ad.end)) {
        adDiagnostics.push('INVALID_ANTARDASHA_INTERVAL');
        diagnostics.push('INVALID_ANTARDASHA_INTERVAL');
      }

      // Check for canonical ISO format
      if (parseDate(ad.start) && !isCanonicalIsoFormat(ad.start)) {
        adDiagnostics.push('NON_CANONICAL_DATE_FORMAT');
        diagnostics.push('NON_CANONICAL_DATE_FORMAT');
      }
      if (parseDate(ad.end) && !isCanonicalIsoFormat(ad.end)) {
        adDiagnostics.push('NON_CANONICAL_DATE_FORMAT');
        diagnostics.push('NON_CANONICAL_DATE_FORMAT');
      }

      // Check containment
      if (!isAntardashaContained(md.start, md.end, ad.start, ad.end)) {
        adDiagnostics.push('ANTARDASHA_OUTSIDE_MAHADASHA');
        diagnostics.push('ANTARDASHA_OUTSIDE_MAHADASHA');
      }

      const adId = encodeAntardashaId(ad.planet, ad.start, ad.end, mdId);

      // Check for duplicate antardasha ID
      if (adIdCount.get(adId)! > 1) {
        adDiagnostics.push('DUPLICATE_ANTARDASHA_ID');
        diagnostics.push('DUPLICATE_ANTARDASHA_ID');
      }

      antardashas.push({
        id: adId,
        mahadashaId: mdId,
        planet: ad.planet,
        start: ad.start,
        end: ad.end,
        valid: adDiagnostics.length === 0,
        diagnostics: Object.freeze(adDiagnostics),
        identitySystem: 'LEGACY_RESOLVER_ID',
        ...(ad.periodId !== undefined ? { periodId: ad.periodId } : {}),
        ...((ad.parentPeriodId ?? md.periodId) !== undefined
          ? { parentPeriodId: ad.parentPeriodId ?? md.periodId }
          : {})
      });
    }
  }

  return { mahadashas, antardashas, diagnostics };
}

/**
 * Resolve a selected mahadasha-antardasha pair.
 * Returns a discriminated union with success or error.
 * Never throws for input-resolution failures.
 */
export function resolveSelectedMdAdPeriod(
  report: DashaInterpretationReport | null | undefined,
  selection: { readonly mahadashaId: string; readonly antardashaId: string }
): ResolutionResult {
  // Check report availability
  if (!report) {
    return { ok: false, error: 'REPORT_UNAVAILABLE' };
  }

  // Check dasha system support
  if (report.system !== DashaSystem.VIMSHOTTARI) {
    return { ok: false, error: 'UNSUPPORTED_DASHA_SYSTEM' };
  }

  // Canonical-identity gate: non-empty producer diagnostics or invalid
  // canonical identity state reject resolution. Legacy-only reports (no
  // canonical periodIds) remain resolvable during migration.
  if (reportPeriodIdentityDiagnostics(report).length > 0) {
    return { ok: false, error: 'INVALID_DASHA_PERIOD_IDENTITY' };
  }

  const mahadashaIdIsCanonical = isCanonicalDashaPeriodId(selection.mahadashaId);
  const antardashaIdIsCanonical = isCanonicalDashaPeriodId(selection.antardashaId);

  // Find mahadasha by ID (collect all matches to detect duplicates). Accepts
  // both canonical DASHA:V1 periodIds and legacy resolver IDs.
  const matchingMahadashas = report.mahadashas.filter((md) => {
    if (mahadashaIdIsCanonical) {
      return md.periodId === selection.mahadashaId;
    }
    const expectedId = encodeMahadashaId(md.planet, md.start, md.end);
    return expectedId === selection.mahadashaId;
  });

  if (matchingMahadashas.length === 0) {
    return { ok: false, error: 'MAHADASHA_NOT_FOUND' };
  }

  if (matchingMahadashas.length > 1) {
    return { ok: false, error: 'AMBIGUOUS_MAHADASHA_ID' };
  }

  const mahadasha = matchingMahadashas[0];
  const mahadashaLegacyId = encodeMahadashaId(mahadasha.planet, mahadasha.start, mahadasha.end);
  // Identity keys that legitimately reference this MD: the selection ID, the
  // legacy resolver ID, and the canonical periodId.
  const mahadashaIdentityKeys = new Set(
    [selection.mahadashaId, mahadashaLegacyId, mahadasha.periodId]
      .filter((key): key is string => typeof key === 'string' && key.length > 0)
  );

  // Find antardasha by ID within the found mahadasha (collect all matches to detect duplicates)
  const matchingAntardashas = mahadasha.antardashas.filter((ad) => {
    if (antardashaIdIsCanonical) {
      return ad.periodId === selection.antardashaId;
    }
    const expectedId = encodeAntardashaId(
      ad.planet,
      ad.start,
      ad.end,
      mahadashaLegacyId
    );
    return expectedId === selection.antardashaId;
  });

  if (matchingAntardashas.length > 1) {
    return { ok: false, error: 'AMBIGUOUS_ANTARDASHA_ID' };
  }

  const antardasha = matchingAntardashas[0];

  if (!antardasha) {
    if (antardashaIdIsCanonical) {
      // Canonical AD IDs are period-local; verify the match is not a child of
      // a different mahadasha before reporting not-found.
      const foundInOther = report.mahadashas.some((otherMd) =>
        otherMd !== mahadasha &&
        otherMd.antardashas.some((ad) => ad.periodId === selection.antardashaId)
      );
      return { ok: false, error: foundInOther ? 'ANTARDASHA_NOT_CHILD_OF_MAHADASHA' : 'ANTARDASHA_NOT_FOUND' };
    }

    // Parse the antardasha ID to extract planet/start/end and parent mahadasha ID
    const parsedAdId = parseAntardashaId(selection.antardashaId);
    if (parsedAdId) {
      // Parent-ID verification: the decoded parent may reference the MD by
      // selection ID, legacy resolver ID, or canonical periodId.
      if (!mahadashaIdentityKeys.has(parsedAdId.parentMahadashaId)) {
        // The decoded parent is a well-formed MD reference - check if it exists in the report
        const parentExists = report.mahadashas.some((md) => {
          const expectedId = encodeMahadashaId(md.planet, md.start, md.end);
          return expectedId === parsedAdId.parentMahadashaId || md.periodId === parsedAdId.parentMahadashaId;
        });
        if (parentExists) {
          return { ok: false, error: 'ANTARDASHA_NOT_CHILD_OF_MAHADASHA' };
        }
        // Parent doesn't exist in report - return NOT_FOUND
        return { ok: false, error: 'ANTARDASHA_NOT_FOUND' };
      }

      // Parent matches - check if this antardasha (by planet/start/end) exists in a different mahadasha
      for (const otherMd of report.mahadashas) {
        if (otherMd === mahadasha) continue;
        const foundInOther = otherMd.antardashas.find(
          (ad) =>
            ad.planet === parsedAdId.planet &&
            ad.start === parsedAdId.start &&
            ad.end === parsedAdId.end
        );
        if (foundInOther) {
          return { ok: false, error: 'ANTARDASHA_NOT_CHILD_OF_MAHADASHA' };
        }
      }
    }
    return { ok: false, error: 'ANTARDASHA_NOT_FOUND' };
  }

  // Resolver revalidation: validate intervals and containment before accepting the selection
  // This is an input-resolution failure, not an astrological conclusion
  if (!validateInterval(mahadasha.start, mahadasha.end)) {
    return { ok: false, error: 'INVALID_SELECTED_PERIOD' };
  }
  if (!validateInterval(antardasha.start, antardasha.end)) {
    return { ok: false, error: 'INVALID_SELECTED_PERIOD' };
  }
  if (!isAntardashaContained(mahadasha.start, mahadasha.end, antardasha.start, antardasha.end)) {
    return { ok: false, error: 'INVALID_SELECTED_PERIOD' };
  }

  // Return resolved period with read-only references
  return {
    ok: true,
    value: {
      interval: {
        start: antardasha.start,
        end: antardasha.end
      },
      mahadasha: {
        planet: mahadasha.planet,
        start: mahadasha.start,
        end: mahadasha.end
      },
      mahadashaNode: mahadasha,
      antardashaNode: antardasha,
      identity: {
        mahadasha: {
          id: selection.mahadashaId,
          system: mahadashaIdIsCanonical ? 'CANONICAL_PERIOD_ID' : 'LEGACY_RESOLVER_ID',
          ...(mahadasha.periodId !== undefined ? { periodId: mahadasha.periodId } : {})
        },
        antardasha: {
          id: selection.antardashaId,
          system: antardashaIdIsCanonical ? 'CANONICAL_PERIOD_ID' : 'LEGACY_RESOLVER_ID',
          ...(antardasha.periodId !== undefined ? { periodId: antardasha.periodId } : {}),
          ...((antardasha.parentPeriodId ?? mahadasha.periodId) !== undefined
            ? { parentPeriodId: antardasha.parentPeriodId ?? mahadasha.periodId }
            : {})
        }
      }
    }
  };
}
