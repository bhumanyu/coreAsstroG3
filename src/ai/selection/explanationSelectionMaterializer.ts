import type { AiContext } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import {
  EXPLANATION_CONTEXT_VERSION,
  type ExplanationContext,
  type ExplanationCanonicalConclusion,
  type ExplanationFinding,
  type ExplanationAssessmentId,
  type ExplanationEvidenceId,
  type ExplanationRelationship,
  type ExplanationRule,
} from '../types/explanationContextTypes';
import { deepFreeze } from '../context/deepFreeze';
import type { ExplanationSelectionAdapterResult } from './explanationSelectionAdapter';
import type { SelectionCandidate, SelectionResult } from './selectionTypes';

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clone) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)])) as T;
  }
  return value;
}

function canonicalSource(context: AiContext, task: AiTask): ExplanationCanonicalConclusion | null {
  if (task === 'CAREER_ANALYSIS' && context.career?.canonicalC11) {
    return { ...clone(context.career.canonicalC11), sourceModule: 'C11' };
  }
  if (task === 'WEALTH_ANALYSIS' && context.wealth?.finalSynthesis) {
    return { ...clone(context.wealth.finalSynthesis), sourceModule: 'CW-05' };
  }
  if ((task === 'CHART_SYNTHESIS' || task === 'LIFE_ANALYSIS_EXPLANATION') && context.lifeAnalysis) {
    return { ...clone(context.lifeAnalysis), sourceModule: 'LIFE_ANALYSIS' };
  }
  return null;
}

function assessmentStatement(context: AiContext, candidate: SelectionCandidate): string {
  const id = candidate.candidateId;
  if (id === 'finding:assessment:CAREER:domain') {
    return context.career?.canonicalC11?.statement
      ?? context.domainInterpretations?.find(d => d.domain === 'CAREER')?.conclusion.statement
      ?? missing(id);
  }
  if (id === 'finding:assessment:WEALTH:domain') {
    return context.wealth?.finalSynthesis?.summary
      ?? context.domainInterpretations?.find(d => d.domain === 'WEALTH')?.conclusion.statement
      ?? missing(id);
  }
  if (id === 'finding:assessment:DASHA:domain') {
    return context.dasha.interpretation?.status ?? missing(id);
  }
  if (id.startsWith('finding:assessment:LIFE_THEME:')) {
    const theme = decodeURIComponent(id.slice('finding:assessment:LIFE_THEME:'.length));
    if (context.lifeThemes.some(t => t.theme === theme)) return theme;
  }
  return missing(id);
}

function missing(id: string): never {
  throw new Error(`DES-02C2 missing producer source for ${id}`);
}

export interface MaterializeExplanationContextInput {
  readonly task: AiTask;
  readonly context: AiContext;
  readonly adapted: ExplanationSelectionAdapterResult;
  readonly selection: SelectionResult;
  readonly ruleVersion: string;
  readonly interpretationPolicyVersion: string;
}

/** Strict materialization: selected candidate IDs, not evidence map entries, own graph admission. */
export function materializeExplanationContext(input: MaterializeExplanationContextInput): ExplanationContext {
  const { task, context, adapted, selection, ruleVersion, interpretationPolicyVersion } = input;
  if (selection.outcome === 'INSUFFICIENT') throw new Error('DES-02C2 cannot materialize INSUFFICIENT selection');
  const candidates = new Map(adapted.candidates.map(c => [c.candidateId, c]));
  const selectedById = new Map<string, SelectionCandidate>();
  for (const id of selection.selectedIds) {
    const candidate = candidates.get(id);
    if (!candidate || selectedById.has(id)) throw new Error(`DES-02C2 invalid selected candidate: ${id}`);
    selectedById.set(id, candidate);
  }
  const canonicalCandidate = adapted.candidates.find(c => c.kind === 'CANONICAL');
  const requiresCanonical = task === 'CAREER_ANALYSIS' || task === 'WEALTH_ANALYSIS' ||
    task === 'CHART_SYNTHESIS' || task === 'LIFE_ANALYSIS_EXPLANATION';
  if (requiresCanonical && (!canonicalCandidate || !selectedById.has(canonicalCandidate.candidateId))) {
    throw new Error('DES-02C2 required canonical missing from selected package');
  }
  const canonicalConclusion = canonicalCandidate && selectedById.has(canonicalCandidate.candidateId)
    ? canonicalSource(context, task) : null;
  if (requiresCanonical && !canonicalConclusion) throw new Error('DES-02C2 canonical producer source missing');
  const findings: ExplanationFinding[] = [];
  const materialized = new Set<string>();
  const selected = [...selectedById.values()].sort((a, b) => compare(a.candidateId, b.candidateId));
  for (const candidate of selected) {
    if (candidate.kind !== 'FINDING') continue;
    if (candidate.candidateId.startsWith('finding:assessment:')) {
      if (!candidate.owner || !candidate.provenance?.assessmentStatus) missing(candidate.candidateId);
      const status = candidate.provenance.assessmentStatus;
      if (typeof status !== 'string' || !['EVALUATED','CONDITIONAL','UNAVAILABLE','INSUFFICIENT_DATA','PARTIAL'].includes(status)) missing(candidate.candidateId);
      const id = candidate.candidateId as ExplanationAssessmentId;
      findings.push({ id, kind: 'ASSESSMENT', owner: candidate.owner, assessmentStatus: status as 'EVALUATED' | 'CONDITIONAL' | 'UNAVAILABLE' | 'INSUFFICIENT_DATA' | 'PARTIAL', statement: assessmentStatement(context, candidate) });
      materialized.add(candidate.candidateId);
    } else {
      const evidence = adapted.sourceReferences.get(candidate.candidateId);
      if (!evidence || evidence.id !== candidate.candidateId || !candidate.owner) missing(candidate.candidateId);
      const id = `finding:evidence:${encodeURIComponent(evidence.id)}` as ExplanationEvidenceId;
      findings.push({ id, kind: 'EVIDENCE', owner: candidate.owner, evidence: clone(evidence) });
      materialized.add(candidate.candidateId);
    }
  }
  const findingIds = new Set(findings.map(f => f.id));
  const relationships: ExplanationRelationship[] = [];
  const rules = new Map<string, Set<ExplanationEvidenceId>>();
  for (const candidate of selected) {
    if (candidate.kind === 'RELATIONSHIP') {
      const p = candidate.provenance;
      const source = p?.sourceFindingId;
      const target = p?.targetFindingId;
      const evidenceId = p?.evidenceId;
      const type = p?.relationshipType;
      if (typeof source !== 'string' || typeof target !== 'string' || typeof evidenceId !== 'string' ||
        (type !== 'SUPPORTS' && type !== 'CHALLENGES') ||
        source !== `finding:evidence:${encodeURIComponent(evidenceId)}` ||
        !findingIds.has(source as ExplanationEvidenceId) || !findingIds.has(target as ExplanationAssessmentId)) {
        missing(candidate.candidateId);
      }
      for (const dep of candidate.dependencies ?? []) {
        if (dep.dependencyKind !== 'RELATIONSHIP_ENDPOINT' ||
          !selectedById.has(dep.targetCandidateId) || !materialized.has(dep.targetCandidateId)) missing(candidate.candidateId);
      }
      if ((candidate.dependencies ?? []).length !== 2 ||
        !candidate.dependencies?.some(d => d.targetCandidateId === evidenceId) ||
        !candidate.dependencies?.some(d => d.targetCandidateId === target)) missing(candidate.candidateId);
      relationships.push({ sourceFindingId: source as ExplanationEvidenceId, targetFindingId: target as ExplanationAssessmentId, evidenceId, type });
    }
    if (candidate.kind === 'RULE') {
      const ruleId = candidate.provenance?.ruleId;
      if (typeof ruleId !== 'string' || !ruleId.trim() || !candidate.dependencies?.length) missing(candidate.candidateId);
      const members = rules.get(ruleId) ?? new Set<ExplanationEvidenceId>();
      for (const dep of candidate.dependencies) {
        if (dep.dependencyKind !== 'RULE_ASSOCIATED_FINDING' ||
          !selectedById.has(dep.targetCandidateId) || !materialized.has(dep.targetCandidateId)) missing(candidate.candidateId);
        const evidence = adapted.sourceReferences.get(dep.targetCandidateId);
        if (!evidence || evidence.ruleId?.trim() !== ruleId) missing(candidate.candidateId);
        const id = `finding:evidence:${encodeURIComponent(evidence.id)}` as ExplanationEvidenceId;
        if (!findingIds.has(id)) missing(candidate.candidateId);
        members.add(id);
      }
      rules.set(ruleId, members);
    }
  }
  const graphRules: ExplanationRule[] = [...rules].sort(([a], [b]) => compare(a, b)).map(([ruleId, ids]) => ({
    ruleId, findingIds: [...ids].sort(compare),
  }));
  const selectedPeriodReferences = task === 'SELECTED_PERIOD_ANALYSIS'
    ? selected.flatMap(candidate => {
      if (candidate.kind !== 'FINDING' || !adapted.sourceReferences.has(candidate.candidateId)) return [];
      const ref = candidate.periodReference;
      if (!ref || ref.evidenceId !== candidate.candidateId || ref.referenceKind === 'RULE') return [];
      const polarity = ref.classification ?? ref.polarity;
      if (polarity !== 'SUPPORTING' && polarity !== 'CHALLENGING' && polarity !== 'NEUTRAL') return [];
      return [{ evidenceId: candidate.candidateId, effect: polarity === 'SUPPORTING' ? 'SUPPORT' as const : polarity === 'CHALLENGING' ? 'CHALLENGE' as const : 'NEUTRAL' as const }];
    })
    : undefined;
  return deepFreeze({
    schemaVersion: EXPLANATION_CONTEXT_VERSION, task, ruleVersion, interpretationPolicyVersion,
    canonicalConclusion,
    ...(selectedPeriodReferences ? { selectedPeriodReferences } : {}),
    constraints: {
      authoritative: true, allowProviderAddedFindings: false,
      allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false,
    },
    findings, relationships, rules: graphRules,
    diagnostics: [],
  });
}
