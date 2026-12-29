import type { ExplanationContext } from '../../../src/ai/types/explanationContextTypes';
import { AI02_MAX_CLAIMS, type Ai02Claim, type Ai02ClaimSubmission } from '../../../src/ai/validation/ai02ClaimTypes';
import type { AiTask } from '../../../src/ai/types/aiRequestTypes';
import type { SelectionDependencyCategory } from '../../../src/ai/selection/selectionTypes';
import { canonicalTargetId, relationshipTargetId, validateAi02Claims } from '../../../src/ai/validation/validateAi02Claims';
import {
  DEFAULT_CLAIM_CATALOG_CAPACITY,
  type ClaimCatalogCapacity, type ClaimCatalogOmission, type ClaimCatalogCompleteness,
  type ClaimCatalogOmissionReason,
} from './claimCatalogTypes';

export const MAX_SELECTED_CLAIMS = DEFAULT_CLAIM_CATALOG_CAPACITY.maxSelectedClaims;
type Choice = { id: string; kind: Ai02Claim['kind']; text: string };
type Target = Pick<Ai02Claim, 'kind' | 'targetId'>;

/** Explicit submission dependencies, not inferred from identity keys or prose. */
export interface CatalogSubmissionDependency {
  readonly sourceTargetId: string;
  readonly targetTargetId: string;
  readonly category: SelectionDependencyCategory;
  /** Active only when named in activeConditions; OPTIONAL never blocks. */
  readonly condition?: string;
}
export interface BuildClaimCatalogOptions {
  readonly capacity?: Partial<ClaimCatalogCapacity>;
  readonly submissionDependencies?: readonly CatalogSubmissionDependency[];
  readonly activeConditions?: readonly string[];
  /** Explicitly disables *additional* category-aware metadata checks when absent.
   * Adapter-defined REQUIRED graph edges remain enforced in every mode. */
  readonly missingMetadataPolicy?: 'DISABLE_ADDITIONAL_CHECKS' | 'REJECT';
}

const canonicalRequired: ReadonlySet<AiTask> = new Set<AiTask>([
  'CAREER_ANALYSIS', 'WEALTH_ANALYSIS', 'CHART_SYNTHESIS', 'LIFE_ANALYSIS_EXPLANATION',
]);
const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

/**
 * Deterministic admission of task-authorized graph nodes.
 * No selection capacity or provider submission budget is consumed here.
 */
export function buildClaimCatalog(context: ExplanationContext, options: BuildClaimCatalogOptions = {}) {
  const capacity: ClaimCatalogCapacity = {
    ...DEFAULT_CLAIM_CATALOG_CAPACITY, ...options.capacity,
  };
  for (const key of ['maxBytes', 'maxChoices', 'maxSelectedClaims', 'maxStatementBytes'] as const) {
    const value = capacity[key];
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new Error('Invalid claim catalog capacity: ' + key + ' must be a positive safe integer');
    }
  }
  // AI-02 limits the number of claims independently of catalog choice capacity.
  if (capacity.maxSelectedClaims > AI02_MAX_CLAIMS) {
    throw new Error('Invalid claim catalog capacity: maxSelectedClaims exceeds AI-02 maximum');
  }
  const choices: Choice[] = [];
  const targets = new Map<string, Target>();
  const aliasByTarget = new Map<string, string>();
  const findingAliases = new Map<string, string>();
  const omissions: ClaimCatalogOmission[] = [];
  const omit = (kind: Target['kind'], sourceId: string, reason: ClaimCatalogOmissionReason,
    endpoint?: ClaimCatalogOmission['endpoint']): void => {
    omissions.push({ kind, sourceId, reason, ...(endpoint ? { endpoint } : {}) });
  };
  const add = (kind: Target['kind'], targetId: string, statement: string): string | undefined => {
    if (aliasByTarget.has(kind + ':' + targetId)) {
      omit(kind, targetId, 'DUPLICATE_TARGET'); return;
    }
    if (!statement.trim()) { omit(kind, targetId, 'EMPTY_STATEMENT'); return; }
    if (Buffer.byteLength(statement, 'utf8') > capacity.maxStatementBytes) {
      omit(kind, targetId, 'STATEMENT_BYTE_LIMIT'); return;
    }
    if (choices.length >= capacity.maxChoices) {
      omit(kind, targetId, 'CATALOG_CHOICE_LIMIT'); return;
    }
    const id = 'c' + (choices.length + 1);
    const validation = validateAi02Claims(
      { schemaVersion: 'AI-02-v1', claims: [{ kind, targetId, claimId: id }] },
      context, context.task,
    );
    if (validation.outcome !== 'PASS') {
      omit(kind, targetId, 'AI02_VALIDATION_FAILED'); return;
    }
    const choice: Choice = { id, kind, text: statement };
    const nextBytes = Buffer.byteLength(JSON.stringify({
      task: context.task, choices: [...choices, choice],
    }), 'utf8');
    if (nextBytes > capacity.maxBytes) {
      omit(kind, targetId, 'CATALOG_BYTE_LIMIT'); return;
    }
    choices.push(choice);
    targets.set(id, { kind, targetId });
    aliasByTarget.set(kind + ':' + targetId, id);
    return id;
  };

  const canonical = context.canonicalConclusion;
  const requiredCanonical = canonicalRequired.has(context.task);
  const canonicalId = canonical ? canonicalTargetId(canonical.sourceModule) : 'conclusion:UNAVAILABLE';
  const canonicalAlias = canonical ? add('CANONICAL', canonicalId,
    canonical.sourceModule === 'C11' ? canonical.statement :
      canonical.sourceModule === 'CW-05' ? canonical.summary : canonical.overallStatement) : undefined;
  if (!canonical && requiredCanonical) {
    omit('CANONICAL', canonicalId, 'CANONICAL_UNAVAILABLE_FOR_TASK');
  }
  const canonicalOmitted = canonical !== null && canonicalAlias === undefined;

  const findings = [...context.findings].sort((a, b) => {
    const kindOrder = (v: typeof a) => v.kind === 'ASSESSMENT' ? 0 : 1;
    return kindOrder(a) - kindOrder(b) || compare(a.id, b.id);
  });
  for (const f of findings) {
    const alias = add('FINDING', f.id, f.kind === 'ASSESSMENT'
      ? f.owner + ' / ' + f.assessmentStatus + ': ' + f.statement
      : f.owner + ' / ' + f.evidence.effect + ': ' + f.evidence.statement);
    if (alias) findingAliases.set(f.id, alias);
  }
  // An endpoint that failed AI-02 task validation can never be claimed, so a
  // dependent relationship or rule shares that unclaimable status rather than
  // recording a dependency loss. Capacity, duplicate and absent endpoints
  // still record DEPENDENCY_NOT_ADMITTED.
  const findingOmissionReasons = new Map<string, ClaimCatalogOmissionReason>();
  for (const o of omissions) {
    if (o.kind === 'FINDING') findingOmissionReasons.set(o.sourceId, o.reason);
  }
  const dependencyReason = (findingId: string): ClaimCatalogOmissionReason =>
    findingOmissionReasons.get(findingId) === 'AI02_VALIDATION_FAILED'
      ? 'AI02_VALIDATION_FAILED' : 'DEPENDENCY_NOT_ADMITTED';

  const relationships = [...context.relationships].sort((a, b) =>
    compare(relationshipTargetId(a), relationshipTargetId(b)));
  for (const r of relationships) {
    const id = relationshipTargetId(r);
    const source = findingAliases.get(r.sourceFindingId);
    const target = findingAliases.get(r.targetFindingId);
    if (!source) { omit('RELATIONSHIP', id, dependencyReason(r.sourceFindingId), 'SOURCE'); continue; }
    if (!target) { omit('RELATIONSHIP', id, dependencyReason(r.targetFindingId), 'TARGET'); continue; }
    add('RELATIONSHIP', id, source + ' ' + r.type + ' ' + target);
  }

  for (const r of [...context.rules].sort((a, b) => compare(a.ruleId, b.ruleId))) {
    const associated = r.findingIds.map(id => findingAliases.get(id));
    if (!associated.length || associated.some(id => !id)) {
      const reason = r.findingIds.some(id => findingOmissionReasons.get(id) === 'AI02_VALIDATION_FAILED')
        ? 'AI02_VALIDATION_FAILED' : 'DEPENDENCY_NOT_ADMITTED';
      omit('RULE', r.ruleId, reason, 'ASSOCIATED_FINDING'); continue;
    }
    add('RULE', r.ruleId, 'Engine rule linked to ' + associated.join(', '));
  }

  const completeness: ClaimCatalogCompleteness =
    (requiredCanonical && !canonicalAlias) || canonicalOmitted ||
      omissions.some(o => o.reason === 'DEPENDENCY_NOT_ADMITTED')
      ? 'INSUFFICIENT'
      : omissions.length ? 'PARTIAL' : 'COMPLETE';
  const input = JSON.stringify({ task: context.task, choices });
  const bytes = Buffer.byteLength(input, 'utf8');

  // These two REQUIRED edge kinds are the explicit adapter contracts:
  // RELATIONSHIP_ENDPOINT and RULE_ASSOCIATED_FINDING. No other graph
  // association is promoted to a mandatory submission dependency.
  const graphDependencies: CatalogSubmissionDependency[] = [
    ...context.relationships.flatMap(r => [
      { sourceTargetId: 'RELATIONSHIP:' + relationshipTargetId(r),
        targetTargetId: 'FINDING:' + r.sourceFindingId, category: 'REQUIRED' as const },
      { sourceTargetId: 'RELATIONSHIP:' + relationshipTargetId(r),
        targetTargetId: 'FINDING:' + r.targetFindingId, category: 'REQUIRED' as const },
    ]),
    ...context.rules.flatMap(r => r.findingIds.map(id => ({
      sourceTargetId: 'RULE:' + r.ruleId,
      targetTargetId: 'FINDING:' + id, category: 'REQUIRED' as const,
    }))),
  ];
  // Extra conditional/optional dependencies must be explicit; the graph
  // carries no condition metadata. Never infer a transitive closure.
  const missingMetadata = options.submissionDependencies === undefined;
  const missingMetadataPolicy = options.missingMetadataPolicy ?? 'DISABLE_ADDITIONAL_CHECKS';
  const dependencies = [...graphDependencies, ...(options.submissionDependencies ?? [])];
  const activeConditions = new Set(options.activeConditions ?? []);
  return {
    input, size: choices.length, bytes,
    omitted: omissions.length, omissions, canonicalOmitted, completeness,
    translate(submission: Ai02ClaimSubmission): Ai02ClaimSubmission {
      if (missingMetadata && missingMetadataPolicy === 'REJECT')
        throw new Error('Missing submission dependency metadata');
      if (!submission.claims.length || submission.claims.length > capacity.maxSelectedClaims)
        throw new Error('Invalid selection');
      if (requiredCanonical && !canonicalAlias || canonicalOmitted ||
          (canonicalAlias && !submission.claims.some(c =>
            c.kind === 'CANONICAL' && c.targetId === canonicalAlias)))
        throw new Error('Missing canonical conclusion');
      const used = new Set<string>();
      const translated: Ai02Claim[] = submission.claims.map((claim, i) => {
        const target = targets.get(claim.targetId);
        if (!target || target.kind !== claim.kind || used.has(claim.targetId))
          throw new Error('Invalid selection');
        used.add(claim.targetId);
        return { ...target, claimId: 'claim-' + (i + 1) } as Ai02Claim;
      });
      const selectedTargets = new Set(translated.map(c => c.kind + ':' + c.targetId));
      for (const dependency of dependencies) {
        if (!selectedTargets.has(dependency.sourceTargetId)) continue;
        if (dependency.category === 'OPTIONAL') continue;
        if (dependency.category === 'CONDITIONAL' &&
            (!dependency.condition || !activeConditions.has(dependency.condition))) continue;
        if (dependency.category === 'UNKNOWN') throw new Error('Unknown submission dependency');
        if (!selectedTargets.has(dependency.targetTargetId))
          throw new Error('Required submission dependency not selected');
      }
      return { schemaVersion: 'AI-02-v1', claims: translated };
    },
  };
}
