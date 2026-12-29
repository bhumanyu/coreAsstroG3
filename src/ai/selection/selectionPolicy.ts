import type { AiTask } from '../types/aiRequestTypes';
import type {
  SelectionOwner,
  SelectionPolicy,
  SelectionRelevanceRule,
} from './selectionTypes';

/**
 * Per-task selection policies for all eight AiTask values.
 *
 * Sources:
 * - Canonical requirement / source description: buildExplanationContext.ts:24-29,39-48
 *   (`expectedConclusionSource`). Tasks with a null source define NO canonical
 *   conclusion; a CANONICAL candidate supplied for them is INELIGIBLE.
 * - Permitted owner scope: evidenceOwnership.ts:9-20 (CAREER / WEALTH /
 *   MULTI_DOMAIN / EXPLICIT_OWNER). The selector does not re-derive
 *   ownership; it only enforces the already-resolved per-candidate owner
 *   against this scope.
 * - Dependency policy: DES-02A §7 rows 4-5, 13 — four categories, no
 *   automatic transitive closure, no active conditions by default.
 * - Tie-break: DES-02A §5.3 requires a documented stable order. The default
 *   is canonical kind first, then the relevance admission tier, then
 *   PRIMARY, then strength rank, then candidateId. RELEVANCE is a tier
 *   within KIND, not a composite score: RELEVANT candidates always order
 *   before UNKNOWN candidates of the same kind, so a STRONG+UNKNOWN
 *   candidate can never outrank a WEAK+RELEVANT one. Task relevance remains
 *   independent from strength (DES-02A §5.4/§7 row 14): relevanceRules
 *   below encode only the deterministic owner-scope basis; they never
 *   convert strength into relevance and never override an explicit
 *   candidate declaration.
 *
 * Documented choices not fully determined by existing source (DES-02B
 * deferrals):
 * - Relevance rules are conservative. Only CHART_SYNTHESIS and
 *   LIFE_ANALYSIS_EXPLANATION — whose deterministic basis is explicitly
 *   "multiple evidence owners" (DES-02A §5.4) — mark in-scope owner
 *   candidates RELEVANT by default. CAREER_ANALYSIS / WEALTH_ANALYSIS scope
 *   to their single owner. DASHA_ANALYSIS, LIFE_THEME_ANALYSIS,
 *   SELECTED_PERIOD_ANALYSIS and GENERAL_QUERY have no unified deterministic
 *   relevance basis in existing projections, so their default rule set is
 *   empty and undeclared relevance remains UNKNOWN/unranked rather than
 *   inventing astrology semantics (DES-02A §5.4, §7 row 2).
 * - No CONDITIONAL dependency condition tokens are active by default; a
 *   CONDITIONAL dependency with a declared token therefore behaves as
 *   OPTIONAL unless a caller supplies a policy with matching
 *   activeConditions. A CONDITIONAL dependency WITHOUT a condition token
 *   has unresolved condition semantics and is treated as UNKNOWN (blocked
 *   with UNKNOWN_DEPENDENCY unless its target is already selected) — it is
 *   never silently OPTIONAL.
 */

const ALL_OWNERS: readonly SelectionOwner[] = ['CAREER', 'WEALTH', 'LIFE_THEME', 'DASHA'];
const CLAIM_KINDS = ['FINDING', 'RELATIONSHIP', 'RULE'] as const;

function ownerRule(owner: SelectionOwner): SelectionRelevanceRule {
  return { owner, kinds: CLAIM_KINDS, relevance: 'RELEVANT' };
}

function allOwnerRules(): readonly SelectionRelevanceRule[] {
  return ALL_OWNERS.map(ownerRule);
}

const POLICY_VERSION = 'SELECTION_POLICY_V1';
const DEFAULT_TIE_BREAK = ['KIND', 'RELEVANCE', 'PRIORITY', 'STRENGTH', 'CANDIDATE_ID'] as const;
const NO_ACTIVE_CONDITIONS: readonly string[] = [];

function policy(
  task: AiTask,
  canonicalRequired: boolean,
  sourceDescription: string | null,
  permittedOwners: readonly SelectionOwner[],
  relevanceRules: readonly SelectionRelevanceRule[],
): SelectionPolicy {
  return {
    policyVersion: POLICY_VERSION,
    task,
    canonical: { required: canonicalRequired, sourceDescription },
    permittedOwners,
    relevanceRules,
    dependencies: { closure: 'NONE', activeConditions: NO_ACTIVE_CONDITIONS },
    tieBreak: [...DEFAULT_TIE_BREAK],
  };
}

const POLICIES: Readonly<Record<AiTask, SelectionPolicy>> = {
  CAREER_ANALYSIS: policy(
    'CAREER_ANALYSIS',
    true,
    'context.career.canonicalC11 (C11)',
    ['CAREER'],
    [ownerRule('CAREER')],
  ),
  WEALTH_ANALYSIS: policy(
    'WEALTH_ANALYSIS',
    true,
    'context.wealth.finalSynthesis (CW-05)',
    ['WEALTH'],
    [ownerRule('WEALTH')],
  ),
  CHART_SYNTHESIS: policy(
    'CHART_SYNTHESIS',
    true,
    'context.lifeAnalysis (LIFE_ANALYSIS)',
    ALL_OWNERS,
    allOwnerRules(),
  ),
  LIFE_ANALYSIS_EXPLANATION: policy(
    'LIFE_ANALYSIS_EXPLANATION',
    true,
    'context.lifeAnalysis (LIFE_ANALYSIS)',
    ALL_OWNERS,
    allOwnerRules(),
  ),
  DASHA_ANALYSIS: policy(
    'DASHA_ANALYSIS',
    false,
    null,
    ALL_OWNERS,
    [],
  ),
  LIFE_THEME_ANALYSIS: policy(
    'LIFE_THEME_ANALYSIS',
    false,
    null,
    ALL_OWNERS,
    [],
  ),
  SELECTED_PERIOD_ANALYSIS: policy(
    'SELECTED_PERIOD_ANALYSIS',
    false,
    null,
    ALL_OWNERS,
    [],
  ),
  GENERAL_QUERY: policy(
    'GENERAL_QUERY',
    false,
    null,
    ALL_OWNERS,
    [],
  ),
};

export function getSelectionPolicy(task: AiTask): SelectionPolicy {
  return POLICIES[task];
}

export const SELECTION_POLICIES: Readonly<Record<AiTask, SelectionPolicy>> = POLICIES;
