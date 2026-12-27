import type { ExplanationContext, ExplanationFinding, ExplanationRelationship } from '../types/explanationContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import { classifyEvidenceOwnership } from '../context/evidenceOwnership';
import { deepFreeze } from '../context/deepFreeze';
import { AI02_PROTOCOL, AI02_MAX_CLAIMS, AI02_MAX_OUTPUT_LENGTH, type Ai02Claim, type Ai02ClaimRejectionReason, type Ai02ValidationResult } from './ai02ClaimTypes';

// AI-01 has no native canonical or relationship ID. These exact, injective
// reference encodings are derived exclusively from the authoritative graph.
export const canonicalTargetId = (source: string): string => `conclusion:${source}`;
export const relationshipTargetId = (edge: ExplanationRelationship): string =>
  `relationship:${JSON.stringify([edge.sourceFindingId, edge.type, edge.targetFindingId, edge.evidenceId])}`;
const expectedSource: Partial<Record<AiTask, string>> = {
  CAREER_ANALYSIS: 'C11', WEALTH_ANALYSIS: 'CW-05',
  CHART_SYNTHESIS: 'LIFE_ANALYSIS', LIFE_ANALYSIS_EXPLANATION: 'LIFE_ANALYSIS'
};
const plain = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const exactKeys = (value: Record<string, unknown>, keys: string[]): boolean =>
  Reflect.ownKeys(value).length === keys.length && keys.every(k => Object.prototype.hasOwnProperty.call(value,k));

export function rejectAi02Submission(reason: Ai02ClaimRejectionReason): Ai02ValidationResult {
  return deepFreeze({ outcome: 'REJECT', acceptedClaims: [], rejectedClaims: [], diagnostics: [{ reason }] });
}

export function validateAi02Claims(submission: unknown, context: ExplanationContext, task: AiTask): Ai02ValidationResult {
  if (context.task !== task) return rejectAi02Submission('TASK_MISMATCH');
  if (!plain(submission) || submission.schemaVersion !== AI02_PROTOCOL || !Array.isArray(submission.claims)) return rejectAi02Submission('PROVIDER_PROTOCOL_UNSUPPORTED');
  if (!exactKeys(submission, ['schemaVersion','claims'])) return rejectAi02Submission('ADDITIONAL_PROPERTIES');
  if (submission.claims.length > AI02_MAX_CLAIMS) return rejectAi02Submission('LIMIT_EXCEEDED');
  try {
    if (JSON.stringify(submission).length > AI02_MAX_OUTPUT_LENGTH) return rejectAi02Submission('LIMIT_EXCEEDED');
  } catch { return rejectAi02Submission('PROVIDER_PROTOCOL_UNSUPPORTED'); }
  const findings = new Map(context.findings.map(f => [f.id as string, f]));
  const edges = new Map(context.relationships.map(e => [relationshipTargetId(e), e]));
  const rules = new Map(context.rules.map(r => [r.ruleId, r]));
  const period = new Map((context.selectedPeriodReferences ?? []).map(r => [r.evidenceId, r]));
  const findingFailure = (f: ExplanationFinding): Ai02ClaimRejectionReason | undefined => {
    if (!classifyEvidenceOwnership(new Set([f.owner]),task).allowedOwners) return 'OWNER_VIOLATION';
    if (f.kind === 'ASSESSMENT' && f.assessmentStatus === 'UNAVAILABLE') return 'UNAVAILABLE_TARGET';
    if (task === 'SELECTED_PERIOD_ANALYSIS') {
      if (f.kind !== 'EVIDENCE' || !period.has(f.evidence.id)) return 'SELECTED_PERIOD_REFERENCE_REQUIRED';
      const effect = period.get(f.evidence.id)?.effect;
      if (effect !== 'SUPPORT' && effect !== 'CHALLENGE') return 'POLARITY_MISMATCH';
    }
    return undefined;
  };
  const edgeFailure = (e: ExplanationRelationship): Ai02ClaimRejectionReason | undefined => {
    const from = findings.get(e.sourceFindingId), to = findings.get(e.targetFindingId);
    if (from?.kind !== 'EVIDENCE' || to?.kind !== 'ASSESSMENT' || from.evidence.id !== e.evidenceId) return 'RELATIONSHIP_DIRECTION_MISMATCH';
    if (from.owner !== to.owner || !classifyEvidenceOwnership(new Set([to.owner]),task).allowedOwners) return 'OWNER_VIOLATION';
    if (to.assessmentStatus === 'UNAVAILABLE') return 'UNAVAILABLE_TARGET';
    const failure = findingFailure(from);
    if (failure) return failure;
    const effect = task === 'SELECTED_PERIOD_ANALYSIS' ? period.get(e.evidenceId)?.effect : from.evidence.effect;
    if ((e.type !== 'SUPPORTS' && e.type !== 'CHALLENGES') || effect !== (e.type === 'SUPPORTS' ? 'SUPPORT' : 'CHALLENGE')) return 'POLARITY_MISMATCH';
    return undefined;
  };
  const counts = new Map<string, number>();
  for (const raw of submission.claims) if (plain(raw) && typeof raw.claimId === 'string') counts.set(raw.claimId,(counts.get(raw.claimId) ?? 0)+1);
  const acceptedClaims: Ai02Claim[] = [];
  const rejectedClaims: { claimIndex: number; reason: Ai02ClaimRejectionReason }[] = [];
  for (const [claimIndex, raw] of submission.claims.entries()) {
    let reason: Ai02ClaimRejectionReason | undefined;
    if (!plain(raw)) reason = 'UNSUPPORTED_PROSE';
    else if (!exactKeys(raw,['kind','claimId','targetId'])) reason = 'ADDITIONAL_PROPERTIES';
    else if (typeof raw.claimId !== 'string' || !raw.claimId.trim() || typeof raw.targetId !== 'string' || !raw.targetId.trim()) reason = 'UNSUPPORTED_PROSE';
    else if ((counts.get(raw.claimId) ?? 0)>1) reason = 'DUPLICATE_CLAIM_ID';
    else switch(raw.kind) {
      case 'CANONICAL':
        if (!context.canonicalConclusion || expectedSource[task] !== context.canonicalConclusion.sourceModule || raw.targetId !== canonicalTargetId(context.canonicalConclusion.sourceModule)) reason = 'CANONICAL_SOURCE_MISMATCH';
        break;
      case 'FINDING': {
        const f = findings.get(raw.targetId);
        reason = f ? findingFailure(f) : 'INVENTED_ID'; break;
      }
      case 'RELATIONSHIP': {
        const edge = edges.get(raw.targetId);
        reason = edge ? edgeFailure(edge) : 'INVENTED_ID'; break;
      }
      case 'RULE': {
        const rule = rules.get(raw.targetId);
        if (!rule) { reason = 'INVENTED_ID'; break; }
        if (!rule.findingIds.length) { reason = 'RULE_ASSOCIATION_INVALID'; break; }
        for (const id of rule.findingIds) {
          const f = findings.get(id);
          if (!f || f.kind !== 'EVIDENCE' || f.evidence.ruleId !== rule.ruleId) { reason = 'RULE_ASSOCIATION_INVALID'; break; }
          reason = findingFailure(f);
          if (reason) break;
        }
        break;
      }
      default: reason = 'UNSUPPORTED_PROSE';
    }
    if (reason) rejectedClaims.push({ claimIndex, reason });
    else {
      const claim = raw as Ai02Claim;
      acceptedClaims.push({ kind: claim.kind, claimId: claim.claimId, targetId: claim.targetId });
    }
  }
  if (!acceptedClaims.length && !rejectedClaims.length) return rejectAi02Submission('INSUFFICIENT_CLAIMS');
  return deepFreeze({ outcome: !acceptedClaims.length ? 'REJECT' : rejectedClaims.length ? 'PARTIAL' : 'PASS', acceptedClaims, rejectedClaims, diagnostics: rejectedClaims.map(r => ({ ...r })) });
}
