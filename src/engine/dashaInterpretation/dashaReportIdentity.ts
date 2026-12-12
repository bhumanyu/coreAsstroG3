import type {
  ActiveDashaInterpretation,
  DashaAntardashaInterpretation,
  DashaInterpretationReport,
  DashaMahadashaInterpretation,
  DashaPratyantardashaInterpretation,
  DashaReportIdentityState
} from './dashaInterpretationTypes';
import {
  assessDashaPeriodIdentityScopes,
  type DashaPeriodIdentityAssessment,
  type DashaPeriodIdentityScopeInput,
  type PeriodIdBearing
} from '../dasha/dashaPeriodIdentity';

export type { DashaReportIdentityState };

/**
 * Report completeness, assessed independently of canonical period identity.
 * `LEGACY` identity state only means "no node carries canonical IDs" — it
 * does NOT imply the report is a real, structurally complete hierarchy.
 * Consumers resolving a selection or evaluation context must treat
 * `INCOMPLETE` reports as non-resolvable regardless of identity state.
 */
export type DashaReportCompleteness = 'COMPLETE' | 'INCOMPLETE';

/**
 * Result of the centralized full-tree period-identity validation: the
 * explicit report identity state, the independent report-completeness
 * verdict, and every diagnostic collected across all consistency scopes
 * (canonical MD→AD→PD tree and declared active-chain projections).
 */
export interface DashaReportIdentityValidation extends DashaPeriodIdentityAssessment {
  readonly reportCompleteness: DashaReportCompleteness;
}

function pushPeriodEntry(
  entries: PeriodIdBearing[],
  node:
    | DashaMahadashaInterpretation
    | DashaAntardashaInterpretation
    | DashaPratyantardashaInterpretation
    | undefined,
  level: PeriodIdBearing['level']
): void {
  if (!node || typeof node !== 'object') return;
  const parentPeriodId = 'parentPeriodId' in node ? node.parentPeriodId : undefined;
  entries.push({
    periodId: node.periodId,
    level,
    ...(parentPeriodId !== undefined ? { parentPeriodId } : {})
  });
}

function childGap(
  missingLevel: 'ANTARDASHA' | 'PRATYANTARDASHA',
  occurrences: number
): { missingLevel: 'ANTARDASHA' | 'PRATYANTARDASHA'; occurrences: number } | undefined {
  return occurrences > 0 ? { missingLevel, occurrences } : undefined;
}

/**
 * Canonical MD→AD→PD tree scope. `report.periodIdentityScope === 'PARTIAL'`
 * declares the tree an intentional subset; otherwise every MD must carry at
 * least one AD and every AD at least one PD.
 */
function mahadashaTreeScope(
  report: DashaInterpretationReport
): DashaPeriodIdentityScopeInput {
  const entries: PeriodIdBearing[] = [];
  let missingAntardasha = 0;
  let missingPratyantardasha = 0;

  const mahadashas = Array.isArray(report.mahadashas) ? report.mahadashas : [];
  for (const md of mahadashas) {
    pushPeriodEntry(entries, md, 'MAHADASHA');
    const antardashas = Array.isArray(md?.antardashas) ? md.antardashas : [];
    if (antardashas.length === 0) missingAntardasha += 1;
    for (const ad of antardashas) {
      pushPeriodEntry(entries, ad, 'ANTARDASHA');
      const pratyantardashas = Array.isArray(ad?.pratyantardashas)
        ? ad.pratyantardashas
        : [];
      if (pratyantardashas.length === 0) missingPratyantardasha += 1;
      for (const pd of pratyantardashas) {
        pushPeriodEntry(entries, pd, 'PRATYANTARDASHA');
      }
    }
  }

  const incompleteChildren = [
    childGap('ANTARDASHA', missingAntardasha),
    childGap('PRATYANTARDASHA', missingPratyantardasha)
  ].filter((gap): gap is NonNullable<typeof gap> => gap !== undefined);

  return Object.freeze({
    label: 'MAHADASHA_TREE',
    entries: Object.freeze(entries),
    reportedDiagnostics: report.periodIdDiagnostics,
    declaredPartial: report.periodIdentityScope === 'PARTIAL',
    incompleteChildren: Object.freeze(incompleteChildren)
  });
}

/**
 * Active-chain projection scope (`current` / `activePeriods`). The field
 * itself declares a partial projection, but the chain contract still
 * requires all three levels (MD→AD→PD); a missing level is malformed unless
 * the report explicitly declares `periodIdentityScope: 'PARTIAL'`.
 * Nodes are deduplicated by object identity because the producer aliases
 * `antardasha`/`pratyantardasha` into the nested `antardashas`/`pratyantardashas`
 * arrays.
 */
function activeChainScope(
  active: ActiveDashaInterpretation,
  label: string,
  declaredPartial: boolean
): DashaPeriodIdentityScopeInput {
  const entries: PeriodIdBearing[] = [];
  const seen = new Set<object>();
  const push = (
    node:
      | DashaMahadashaInterpretation
      | DashaAntardashaInterpretation
      | DashaPratyantardashaInterpretation
      | undefined,
    level: PeriodIdBearing['level']
  ): void => {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    pushPeriodEntry(entries, node, level);
  };

  const mahadasha = active.mahadasha;
  const antardasha = active.antardasha;
  push(mahadasha, 'MAHADASHA');
  for (const nestedAd of Array.isArray(mahadasha?.antardashas) ? mahadasha.antardashas : []) {
    push(nestedAd, 'ANTARDASHA');
    for (const pd of Array.isArray(nestedAd?.pratyantardashas) ? nestedAd.pratyantardashas : []) {
      push(pd, 'PRATYANTARDASHA');
    }
  }
  push(antardasha, 'ANTARDASHA');
  for (const pd of Array.isArray(antardasha?.pratyantardashas) ? antardasha.pratyantardashas : []) {
    push(pd, 'PRATYANTARDASHA');
  }
  push(active.pratyantardasha, 'PRATYANTARDASHA');

  const hasLevel = (level: PeriodIdBearing['level']): boolean =>
    entries.some(entry => entry.level === level);
  const incompleteChildren: { missingLevel: PeriodIdBearing['level']; occurrences: number }[] = [];
  if (!hasLevel('MAHADASHA')) {
    incompleteChildren.push({ missingLevel: 'MAHADASHA', occurrences: 1 });
  }
  if (!hasLevel('ANTARDASHA')) {
    incompleteChildren.push({ missingLevel: 'ANTARDASHA', occurrences: 1 });
  }
  if (!hasLevel('PRATYANTARDASHA')) {
    incompleteChildren.push({ missingLevel: 'PRATYANTARDASHA', occurrences: 1 });
  }

  return Object.freeze({
    label,
    entries: Object.freeze(entries),
    declaredPartial,
    incompleteChildren: Object.freeze(incompleteChildren)
  });
}

/**
 * Report completeness is a separate axis from identity state. A report is
 * COMPLETE only when it carries a real MD→AD→PD hierarchy: a non-empty
 * `mahadashas` array of nodes where every MD has at least one AD and every
 * AD at least one PD (mirroring the scope-level `incompleteChildren` gaps).
 * A producer-declared `periodIdentityScope: 'PARTIAL'` hierarchy is
 * complete as declared — only the emitted node set must be structurally
 * present. Absent/empty `mahadashas`, non-object nodes, or missing required
 * levels are INCOMPLETE even when identity state resolves LEGACY.
 */
function assessDashaReportCompleteness(
  report: DashaInterpretationReport | null | undefined
): DashaReportCompleteness {
  if (!report || typeof report !== 'object') return 'INCOMPLETE';
  const mahadashas: unknown = report.mahadashas;
  if (!Array.isArray(mahadashas) || mahadashas.length === 0) return 'INCOMPLETE';

  const isNode = (node: unknown): node is Record<string, unknown> =>
    node !== null && typeof node === 'object';
  if (report.periodIdentityScope === 'PARTIAL') {
    // A declared-partial report is COMPLETE only when every emitted node at
    // every depth is structurally present: each node must be an object and
    // every child array that is present (`antardashas`/`pratyantardashas`)
    // must be an array whose entries are themselves well-formed nodes.
    // Absent child arrays simply mean no descendants were emitted; a
    // non-array or non-object entry is malformed. Missing descendants stay
    // unselectable — PARTIAL never fabricates nodes.
    const childArraysWellFormed = (
      node: Record<string, unknown>,
      seen: Set<object>
    ): boolean => {
      if (seen.has(node)) return true;
      seen.add(node);
      for (const key of ['antardashas', 'pratyantardashas'] as const) {
        const children: unknown = node[key];
        if (children === undefined) continue;
        if (!Array.isArray(children) || !children.every(isNode)) return false;
        for (const child of children) {
          if (!childArraysWellFormed(child, seen)) return false;
        }
      }
      return true;
    };
    const emittedNodesWellFormed = (root: unknown): boolean => {
      if (root === undefined || root === null) return true;
      if (!isNode(root)) return false;
      return childArraysWellFormed(root, new Set<object>());
    };
    const mahadashasWellFormed = mahadashas.every(
      md => isNode(md) && childArraysWellFormed(md, new Set<object>())
    );
    if (!mahadashasWellFormed) return 'INCOMPLETE';
    const activeChains = [report.current, report.activePeriods];
    for (const active of activeChains) {
      if (active === undefined || active === null) continue;
      if (!isNode(active)) return 'INCOMPLETE';
      for (const key of ['mahadasha', 'antardasha', 'pratyantardasha'] as const) {
        if (!emittedNodesWellFormed(active[key])) return 'INCOMPLETE';
      }
    }
    return 'COMPLETE';
  }

  for (const md of mahadashas) {
    if (!isNode(md)) return 'INCOMPLETE';
    const antardashas = Array.isArray(md.antardashas) ? md.antardashas : [];
    if (antardashas.length === 0) return 'INCOMPLETE';
    for (const ad of antardashas) {
      if (!isNode(ad)) return 'INCOMPLETE';
      const pratyantardashas = Array.isArray(ad.pratyantardashas) ? ad.pratyantardashas : [];
      if (pratyantardashas.length === 0 || !pratyantardashas.every(isNode)) {
        return 'INCOMPLETE';
      }
    }
  }
  return 'COMPLETE';
}

/**
 * Centralized full-tree validation boundary for DashaInterpretationReport.
 * Walks every MD/AD/PD node in `mahadashas` plus the `current`/
 * `activePeriods` projections and returns the explicit identity state, the
 * independent report-completeness verdict, and all diagnostics. Replaces
 * per-consumer partial identity checks; consumers must gate on `state` and
 * `reportCompleteness`, never on the absence of `periodIdDiagnostics`.
 */
export function validateDashaReportPeriodIdentity(
  report: DashaInterpretationReport | null | undefined
): DashaReportIdentityValidation {
  const reportCompleteness = assessDashaReportCompleteness(report);
  let assessment: DashaPeriodIdentityAssessment;
  if (!report || typeof report !== 'object') {
    assessment = assessDashaPeriodIdentityScopes([]);
  } else {
    const declaredPartial = report.periodIdentityScope === 'PARTIAL';
    const scopes: DashaPeriodIdentityScopeInput[] = [mahadashaTreeScope(report)];

    const current = report.current;
    const activePeriods = report.activePeriods;
    if (current && typeof current === 'object') {
      scopes.push(activeChainScope(current, 'ACTIVE_CURRENT', declaredPartial));
    }
    if (activePeriods && typeof activePeriods === 'object' && activePeriods !== current) {
      scopes.push(activeChainScope(activePeriods, 'ACTIVE_PERIODS', declaredPartial));
    }

    assessment = assessDashaPeriodIdentityScopes(scopes);
  }

  return Object.freeze({
    state: assessment.state,
    diagnostics: assessment.diagnostics,
    reportCompleteness
  });
}

/** Convenience accessor for consumers that only need the identity state. */
export function resolveDashaReportIdentityState(
  report: DashaInterpretationReport | null | undefined
): DashaReportIdentityState {
  return validateDashaReportPeriodIdentity(report).state;
}
