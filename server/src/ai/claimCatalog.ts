import type { ExplanationContext } from '../../../src/ai/types/explanationContextTypes';
import type { Ai02Claim, Ai02ClaimSubmission } from '../../../src/ai/validation/ai02ClaimTypes';
import { canonicalTargetId, relationshipTargetId, validateAi02Claims } from '../../../src/ai/validation/validateAi02Claims';

const MAX_BYTES = 12 * 1024;
const MAX_CHOICES = 80;
export const MAX_SELECTED_CLAIMS = 24;
type Choice = { id: string; kind: Ai02Claim['kind']; text: string };
type Target = Pick<Ai02Claim, 'kind' | 'targetId'>;

/** Project only task-authorized engine evidence, using request-local aliases. */
export function buildClaimCatalog(context: ExplanationContext) {
  const choices: Choice[] = [];
  const targets = new Map<string, Target>();
  const findingAliases = new Map<string, string>();
  let omitted = 0;
  const add = (kind: Target['kind'], targetId: string, statement: string): string | undefined => {
    const id = 'c' + (choices.length + 1);
    if (choices.length >= MAX_CHOICES) { omitted++; return; }
    const validation = validateAi02Claims({schemaVersion:'AI-02-v1',claims:[{kind,targetId,claimId:id}]},context,context.task);
    if (validation.outcome !== 'PASS') { omitted++; return; }
    const choice = {id,kind,text:statement};
    if (!statement.trim() || Buffer.byteLength(statement) > 2048 ||
        Buffer.byteLength(JSON.stringify({task:context.task,choices:[...choices,choice]})) > MAX_BYTES) {
      omitted++; return;
    }
    choices.push(choice); targets.set(id,{kind,targetId}); return id;
  };
  const c = context.canonicalConclusion;
  const canonicalAlias = c ? add('CANONICAL',canonicalTargetId(c.sourceModule),
    c.sourceModule === 'C11' ? c.statement : c.sourceModule === 'CW-05' ? c.summary : c.overallStatement) : undefined;
  // A graph-provided canonical conclusion is required even if the projection
  // rejected it. Never silently downgrade that requirement to an optional one.
  const canonicalOmitted = c !== null && canonicalAlias === undefined;
  for (const f of [...context.findings.filter(f=>f.kind==='ASSESSMENT'),...context.findings.filter(f=>f.kind==='EVIDENCE')]) {
    const alias = add('FINDING',f.id,f.kind==='ASSESSMENT' ?
      f.owner + ' / ' + f.assessmentStatus + ': ' + f.statement :
      f.owner + ' / ' + f.evidence.effect + ': ' + f.evidence.statement);
    if (alias) findingAliases.set(f.id,alias);
  }
  for (const r of context.relationships) {
    const source = findingAliases.get(r.sourceFindingId), target = findingAliases.get(r.targetFindingId);
    if (source && target) add('RELATIONSHIP',relationshipTargetId(r),source+' '+r.type+' '+target);
    else omitted++;
  }
  for (const r of context.rules) {
    if (r.findingIds.length && r.findingIds.every(id=>findingAliases.has(id)))
      add('RULE',r.ruleId,'Engine rule linked to '+r.findingIds.map(id=>findingAliases.get(id)).join(', '));
    else omitted++;
  }
  return {
    input: JSON.stringify({task:context.task,choices}), size:choices.length, omitted, canonicalOmitted,
    translate(submission: Ai02ClaimSubmission): Ai02ClaimSubmission {
      if (!submission.claims.length || submission.claims.length > MAX_SELECTED_CLAIMS) throw new Error('Invalid selection');
      if (canonicalOmitted || (canonicalAlias && !submission.claims.some(c=>c.kind==='CANONICAL' && c.targetId===canonicalAlias)))
        throw new Error('Missing canonical conclusion');
      const used = new Set<string>();
      return {schemaVersion:'AI-02-v1',claims:submission.claims.map((claim,i)=>{
        const target = targets.get(claim.targetId);
        if (!target || target.kind !== claim.kind || used.has(claim.targetId)) throw new Error('Invalid selection');
        used.add(claim.targetId);
        // Provider claim IDs are untrusted and must not escape into application data.
        return { ...target, claimId:'claim-'+(i+1) } as Ai02Claim;
      })};
    },
  };
}
