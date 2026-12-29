import type { AiContext } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { ExplanationFinding, ExplanationOwner, ExplanationAssessmentStatus } from '../types/explanationContextTypes';
import { classifyEvidenceOwnership } from './evidenceOwnership';

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function assessmentStatus(status: string): ExplanationAssessmentStatus {
  if (status === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (status === 'INSUFFICIENT_DATA' || status === 'UNDETERMINED') return 'INSUFFICIENT_DATA';
  if (status === 'PARTIAL' || status === 'LIMITED' || status === 'LIMITED_EVIDENCE') return 'PARTIAL';
  if (status === 'CONDITIONAL') return 'CONDITIONAL';
  if (['AVAILABLE', 'EVALUATED', 'STRONGLY_SUPPORTED', 'SUPPORTED', 'NEUTRAL', 'MIXED', 'CHALLENGED', 'COMPLETE', 'CONFLICTED', 'STRONG', 'WEAK'].includes(status)) return 'EVALUATED';
  return 'UNAVAILABLE';
}

export type ProjectedAssessment = Extract<ExplanationFinding, { kind: 'ASSESSMENT' }>;

/** Shared, first-source-wins producer projection. Never synthesizes statement text. */
export function projectExplanationAssessments(context: AiContext, task: AiTask): readonly ProjectedAssessment[] {
  const projected: ProjectedAssessment[] = [];
  const ids = new Set<string>();
  const permitted = (owner: ExplanationOwner) =>
    !!classifyEvidenceOwnership(new Set([owner]), task).allowedOwners;
  const add = (id: ProjectedAssessment['id'], owner: ExplanationOwner, status: ExplanationAssessmentStatus, statement: string) => {
    if (!permitted(owner) || ids.has(id)) return;
    ids.add(id);
    projected.push({ id, kind: 'ASSESSMENT', owner, assessmentStatus: status, statement });
  };
  if (context.career?.canonicalC11) {
    add('finding:assessment:CAREER:domain', 'CAREER',
      assessmentStatus(context.career.canonicalC11.finalStatus), context.career.canonicalC11.statement);
  }
  if (context.wealth?.finalSynthesis) {
    const synthesis = context.wealth.finalSynthesis;
    add('finding:assessment:WEALTH:domain', 'WEALTH',
      assessmentStatus(synthesis.finalStatus ?? synthesis.status), synthesis.summary);
  }
  for (const domain of context.domainInterpretations ?? []) {
    if (domain.domain === 'CAREER' || domain.domain === 'WEALTH') {
      add(`finding:assessment:${domain.domain}:domain`, domain.domain, assessmentStatus('UNKNOWN'), domain.conclusion.statement);
    }
  }
  for (const theme of [...context.lifeThemes].sort((a, b) => compare(a.theme, b.theme))) {
    add(`finding:assessment:LIFE_THEME:${encodeURIComponent(theme.theme)}`,
      'LIFE_THEME', theme.effect === 'UNKNOWN' ? 'UNAVAILABLE' : 'EVALUATED', theme.theme);
  }
  if (context.dasha.interpretation) {
    add('finding:assessment:DASHA:domain', 'DASHA',
      assessmentStatus(context.dasha.interpretation.status), context.dasha.interpretation.status);
  }
  return projected;
}
