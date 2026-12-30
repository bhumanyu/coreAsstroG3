import { Planet } from '../../../types';
import { asCanonicalDashaPeriodId, parseDashaPeriodId } from '../../../engine/dasha/dashaPeriodIdentity';
import type { DashaReportIdentityValidation } from '../../../engine/dashaInterpretation/dashaReportIdentity';
import type { CareerDashaActivationLevel, CareerDashaTiming } from './careerDashaActivationTypes';
import { isRecord, timestamp, type ResolvedCareerTemporalSource } from './careerDashaTemporalSource';

export type CareerActiveChainDiagnostic =
  | 'C9_TEMPORAL_CHAIN_CONFLICT'
  | 'C9_TEMPORAL_AS_OF_MISMATCH'
  | 'C9_TEMPORAL_REPORT_INVALID'
  | 'C9_TEMPORAL_PERIOD_MISSING'
  | 'C9_TEMPORAL_PERIOD_INVALID'
  | 'C9_TEMPORAL_PERIOD_LEVEL_INVALID'
  | 'C9_TEMPORAL_PERIOD_PLANET_INVALID'
  | 'C9_TEMPORAL_PERIOD_INTERVAL_INVALID'
  | 'C9_TEMPORAL_PERIOD_OUTSIDE_AS_OF'
  | 'C9_TEMPORAL_PERIOD_PARENT_INVALID'
  | 'C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID'
  | 'C9_TEMPORAL_PERIOD_IDENTITY_INVALID'
  | 'C9_TEMPORAL_PERIOD_DUPLICATE'
  | 'C9_TEMPORAL_PERIOD_NOT_IN_CHAIN';

const LEVELS = ['MD', 'AD', 'PD'] as const;
const FIELDS = ['mahadasha', 'antardasha', 'pratyantardasha'] as const;
const ENGINE_LEVELS = ['MAHADASHA', 'ANTARDASHA', 'PRATYANTARDASHA'] as const;
const VALID_PLANETS = new Set<string>(Object.values(Planet));
type Node = Record<string, unknown>;
type LevelDiagnostics = Readonly<Partial<Record<CareerDashaActivationLevel, readonly CareerActiveChainDiagnostic[]>>>;
export interface CareerActiveChainValidation {
  readonly timing: Readonly<{ mdTiming: CareerDashaTiming; adTiming: CareerDashaTiming; pdTiming: CareerDashaTiming }>;
  readonly diagnosticsByLevel: LevelDiagnostics;
  readonly globalDiagnostics: readonly CareerActiveChainDiagnostic[];
}

function sameNode(a: unknown, b: unknown): boolean {
  if (a === undefined || b === undefined) return a === b;
  if (!isRecord(a) || !isRecord(b)) return false;
  return ['planet', 'start', 'end', 'periodId', 'parentPeriodId'].every(key => a[key] === b[key]) &&
    ['lord', 'level'].every(key => a[key] === undefined || b[key] === undefined || a[key] === b[key]) &&
    (!isRecord(a.natal) || !isRecord(b.natal) || a.natal.planet === b.natal.planet);
}
function sameIdentity(a: Node, b: Node): boolean {
  // IDs and legacy compound identity are deliberately separate namespaces.
  if (a.periodId !== undefined || b.periodId !== undefined) return a.periodId !== undefined && a.periodId === b.periodId;
  return a.planet === b.planet && a.start === b.start && a.end === b.end;
}
function interval(node: Node | undefined): { start: number; end: number } | undefined {
  const start = timestamp(node?.start);
  const end = timestamp(node?.end);
  return start !== undefined && end !== undefined && start < end ? { start, end } : undefined;
}
function records(value: unknown): Node[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

/**
 * Validates original active occurrences before any level enters the evaluator.
 * The report-level identity verdict remains separate; compatibility inputs may
 * lack a tree or at timestamp but may not contradict any supplied facts.
 * No period selection, repair, ID synthesis or interpretation occurs here.
 */
export function validateCareerActiveDashaChain(
  source: ResolvedCareerTemporalSource,
  reportVerdict: DashaReportIdentityValidation
): CareerActiveChainValidation {
  const empty = Object.freeze({});
  const globalFailure = (code: CareerActiveChainDiagnostic): CareerActiveChainValidation => Object.freeze({
    timing: Object.freeze({ mdTiming: empty, adTiming: empty, pdTiming: empty }),
    diagnosticsByLevel: Object.freeze({}),
    globalDiagnostics: Object.freeze([code])
  });
  const report = source.report;
  const current = source.current;
  if (!report || !current) return globalFailure('C9_TEMPORAL_REPORT_INVALID');
  const active = current as unknown as Node;
  const alternate = report.current && report.activePeriods ? report.activePeriods : undefined;
  if (alternate && alternate !== current) {
    if (timestamp(current.at) !== timestamp(alternate.at) ||
        current.at !== undefined && timestamp(current.at) === undefined ||
        alternate.at !== undefined && timestamp(alternate.at) === undefined ||
        !FIELDS.every(field => sameNode(current[field], alternate[field])) ||
        !FIELDS.every(field => {
          const a = current[field]; const b = alternate[field];
          if (!isRecord(a) || !isRecord(b)) return true;
          return ['antardashas', 'pratyantardashas'].every(key => {
            if (a[key] === undefined && b[key] === undefined) return true;
            if (!Array.isArray(a[key]) || !Array.isArray(b[key])) return false;
            const left = records(a[key]); const right = records(b[key]);
            if (left.length !== a[key].length || right.length !== b[key].length || left.length !== right.length) return false;
            // Compare the producer arrays as multisets: no positional selection.
            const remaining = [...right];
            return left.every(node => {
              const i = remaining.findIndex(candidate => sameNode(node, candidate));
              if (i === -1) return false;
              remaining.splice(i, 1);
              return true;
            });
          });
        })) {
      return globalFailure('C9_TEMPORAL_CHAIN_CONFLICT');
    }
  }
  const expected = timestamp(source.asOf);
  const actual = timestamp(current.at);
  if ((source.canonical && (expected === undefined || actual !== expected)) ||
      (current.at !== undefined && actual === undefined)) {
    return globalFailure('C9_TEMPORAL_AS_OF_MISMATCH');
  }
  if (report.periodIdDiagnostics !== undefined &&
      (!Array.isArray(report.periodIdDiagnostics) || report.periodIdDiagnostics.length > 0)) {
    return globalFailure('C9_TEMPORAL_REPORT_INVALID');
  }
  if (report.mahadashas !== undefined && (!Array.isArray(report.mahadashas) || !report.mahadashas.every(isRecord)) ||
      source.canonical && (!Array.isArray(report.mahadashas) || report.mahadashas.length === 0)) {
    return globalFailure('C9_TEMPORAL_REPORT_INVALID');
  }
  const asOf = expected ?? actual;
  const nodes = FIELDS.map(field => isRecord(active[field]) ? active[field] as Node : undefined);
  const identityPresent = nodes.some(node => node?.periodId !== undefined || node?.parentPeriodId !== undefined);
  const treeMd = records(report.mahadashas);
  // Do not dedupe array entries: repeated occurrence IDs in one producer tree
  // are ambiguous, even if their payloads or object references are identical.
  const treeAd = treeMd.flatMap(md => records(md.antardashas));
  const treePd = treeAd.flatMap(ad => records(ad.pratyantardashas));
  const trees = [treeMd, treeAd, treePd];
  const projected = [[], records(nodes[0]?.antardashas), records(nodes[1]?.pratyantardashas)];
  const issues: Partial<Record<CareerDashaActivationLevel, readonly CareerActiveChainDiagnostic[]>> = {};
  const timings = LEVELS.map((level, index): CareerDashaTiming => {
    const input = active[FIELDS[index]];
    const node = nodes[index];
    const diagnostics: CareerActiveChainDiagnostic[] = [];
    if (!node) {
      if (input !== undefined) diagnostics.push('C9_TEMPORAL_PERIOD_INVALID');
      else if (index !== 2) diagnostics.push('C9_TEMPORAL_PERIOD_MISSING');
      // An absent PD is not a source finding and receives no invented ID.
    } else {
      if (node.level !== undefined && node.level !== ENGINE_LEVELS[index]) diagnostics.push('C9_TEMPORAL_PERIOD_LEVEL_INVALID');
      if (typeof node.planet !== 'string' || !VALID_PLANETS.has(node.planet) ||
          (node.lord !== undefined && node.lord !== node.planet) ||
          (node.natal !== undefined && (!isRecord(node.natal) || node.natal.planet !== node.planet))) {
        diagnostics.push('C9_TEMPORAL_PERIOD_PLANET_INVALID');
      }
      const ownInterval = interval(node);
      if (!ownInterval) diagnostics.push('C9_TEMPORAL_PERIOD_INTERVAL_INVALID');
      else if (asOf !== undefined && (asOf < ownInterval.start || asOf >= ownInterval.end)) {
        diagnostics.push('C9_TEMPORAL_PERIOD_OUTSIDE_AS_OF');
      }
      const parent = nodes[index - 1];
      if (index > 0) {
        const parentInterval = interval(parent);
        if (!parent || !parentInterval) diagnostics.push('C9_TEMPORAL_PERIOD_PARENT_INVALID');
        else if (ownInterval && (ownInterval.start < parentInterval.start || ownInterval.end > parentInterval.end)) {
          diagnostics.push('C9_TEMPORAL_PERIOD_CONTAINMENT_INVALID');
        }
      }
      const identity = asCanonicalDashaPeriodId(node.periodId);
      const parsed = parseDashaPeriodId(identity);
      // periodId embeds the canonical (unclipped) period boundaries while
      // node.start/end carry the emitted interval, which may be clipped to
      // the timeline horizon. The emitted interval must be contained in the
      // canonical interval; strict equality only holds for unclipped periods.
      const canonicalStart = parsed === undefined ? undefined : timestamp(parsed.start);
      const canonicalEnd = parsed === undefined ? undefined : timestamp(parsed.end);
      const emittedWithinCanonical = ownInterval !== undefined &&
        canonicalStart !== undefined && canonicalEnd !== undefined &&
        ownInterval.start >= canonicalStart && ownInterval.end <= canonicalEnd;
      if (identityPresent && (!parsed || parsed.level !== ENGINE_LEVELS[index] ||
          parsed.planet !== node.planet || !emittedWithinCanonical)) {
        diagnostics.push('C9_TEMPORAL_PERIOD_IDENTITY_INVALID');
      }
      if (index === 0 ? node.parentPeriodId !== undefined :
          identityPresent && (!asCanonicalDashaPeriodId(parent?.periodId) || node.parentPeriodId !== parent?.periodId)) {
        diagnostics.push('C9_TEMPORAL_PERIOD_PARENT_INVALID');
      }

      // Scope duplicates to the canonical timeline and the original nested
      // active projection individually, not their legitimate repeated views.
      const treeMatches = trees[index].filter(candidate => sameIdentity(candidate, node));
      const projectedMatches = projected[index].filter(candidate => sameIdentity(candidate, node));
      if (treeMatches.length > 1 || projectedMatches.length > 1 ||
          (identity !== undefined && nodes.some((other, i) => i !== index && other?.periodId === identity))) {
        diagnostics.push('C9_TEMPORAL_PERIOD_DUPLICATE');
      }
      const treeRequired = source.canonical || trees[index].length > 0;
      if (index > 0 && parent) {
        const childKey = index === 1 ? 'antardashas' : 'pratyantardashas';
        const children = parent[childKey];
        if (children !== undefined && (!Array.isArray(children) || !children.every(isRecord))) {
          diagnostics.push('C9_TEMPORAL_PERIOD_INVALID');
        }
      }
      if (treeRequired && (treeMatches.length === 0 || !treeMatches.every(candidate => sameNode(candidate, node))) ||
          projected[index].length > 0 &&
            (projectedMatches.length === 0 || !projectedMatches.every(candidate => sameNode(candidate, node)))) {
        diagnostics.push('C9_TEMPORAL_PERIOD_NOT_IN_CHAIN');
      }
      if (index > 0 && treeRequired && parent) {
        const parents = trees[index - 1].filter(candidate => sameIdentity(candidate, parent));
        const childKey = index === 1 ? 'antardashas' : 'pratyantardashas';
        if (parents.length !== 1 || !records(parents[0][childKey]).some(candidate => sameNode(candidate, node))) {
          diagnostics.push('C9_TEMPORAL_PERIOD_PARENT_INVALID');
        }
      }
      if (!diagnostics.length) {
        // Keep legacy report-wide ID withholding for the deprecated report-only
        // API. Canonical state uses validated individual identities; evidence
        // mapper still requires a valid parent scope for canonical occurrence IDs.
        const keepIds = identity !== undefined &&
          (source.canonical || reportVerdict.state === 'CANONICAL' && reportVerdict.reportCompleteness === 'COMPLETE');
        return Object.freeze({
          planet: node.planet as Planet, start: node.start as string, end: node.end as string,
          ...(keepIds ? { periodId: identity } : {}),
          ...(keepIds && index !== 0 ? { parentPeriodId: asCanonicalDashaPeriodId(node.parentPeriodId) } : {})
        });
      }
    }
    if (diagnostics.length) issues[level] = Object.freeze([...new Set(diagnostics)]);
    return empty;
  });
  // Historical report-only callers had all-or-none canonical identity
  // publication. Preserve that compatibility without activating invalid levels.
  const publishedTimings = !source.canonical && Object.keys(issues).length > 0
    ? timings.map(({ periodId: _id, parentPeriodId: _parent, ...timing }) => Object.freeze(timing))
    : timings;
  return Object.freeze({
    timing: Object.freeze({ mdTiming: publishedTimings[0], adTiming: publishedTimings[1], pdTiming: publishedTimings[2] }),
    diagnosticsByLevel: Object.freeze(issues),
    globalDiagnostics: Object.freeze([])
  });
}
