import type { ExplanationContext } from '../../types/explanationContextTypes';
import { deepFreeze } from '../../context/deepFreeze';
import { AI02_PROTOCOL, AI02_MAX_CLAIMS, AI02_MAX_OUTPUT_LENGTH, type Ai02Claim, type Ai02ClaimSubmission } from '../../validation/ai02ClaimTypes';
import { canonicalTargetId, relationshipTargetId, validateAi02Claims } from '../../validation/validateAi02Claims';

export function buildLocalAi02Claims(context: ExplanationContext): Ai02ClaimSubmission {
  const candidates: Ai02Claim[] = [];
  const add = (kind: Ai02Claim['kind'], targetId: string) => candidates.push({ kind, targetId, claimId: `claim:${candidates.length + 1}` });
  if (context.canonicalConclusion) add('CANONICAL', canonicalTargetId(context.canonicalConclusion.sourceModule));
  for (const edge of context.relationships) if (edge.type === 'SUPPORTS' || edge.type === 'CHALLENGES') add('RELATIONSHIP', relationshipTargetId(edge));
  if (!context.relationships.length) for (const finding of context.findings) if (finding.kind === 'EVIDENCE' && (finding.evidence.effect === 'SUPPORT' || finding.evidence.effect === 'CHALLENGE' || context.task === 'SELECTED_PERIOD_ANALYSIS')) add('FINDING', finding.id);
  const claims: Ai02Claim[] = [];
  for (const claim of candidates) {
    if (claims.length >= AI02_MAX_CLAIMS) break;
    if (validateAi02Claims({ schemaVersion: AI02_PROTOCOL, claims: [claim] }, context, context.task).outcome !== 'PASS') continue;
    if (JSON.stringify({ schemaVersion: AI02_PROTOCOL, claims: [...claims, claim] }).length > AI02_MAX_OUTPUT_LENGTH) break;
    claims.push(claim);
  }
  return deepFreeze({ schemaVersion: AI02_PROTOCOL, claims });
}
