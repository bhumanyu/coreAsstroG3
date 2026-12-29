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
  type ExplanationDiagnostic,
  type ExplanationEvidenceExclusionReason,
} from '../types/explanationContextTypes';
import { deepFreeze } from '../context/deepFreeze';
import { projectExplanationAssessments } from '../context/assessmentProjection';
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
  const assessments = new Map(projectExplanationAssessments(context, task).map(a => [a.id, a]));
  const materialized = new Set<string>();
  const selected = [...selectedById.values()].sort((a, b) => compare(a.candidateId, b.candidateId));
  for (const candidate of selected) {
    if (candidate.kind !== 'FINDING') continue;
    if (candidate.candidateId.startsWith('finding:assessment:')) {
      const assessment = assessments.get(candidate.candidateId as ExplanationAssessmentId);
      if (!assessment || assessment.owner !== candidate.owner ||
        assessment.assessmentStatus !== candidate.provenance?.assessmentStatus) missing(candidate.candidateId);
      findings.push(assessment);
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
        candidate.candidateId !== 'relationship:' + evidenceId + ':' + target ||
        candidate.owner !== selectedById.get(evidenceId)?.owner ||
        candidate.owner !== selectedById.get(target)?.owner ||
        selectedById.get(evidenceId)?.kind !== 'FINDING' ||
        selectedById.get(target)?.kind !== 'FINDING' ||
        !target.startsWith('finding:assessment:') ||
        (type !== 'SUPPORTS' && type !== 'CHALLENGES') ||
        source !== `finding:evidence:${encodeURIComponent(evidenceId)}` ||
        !findingIds.has(source as ExplanationEvidenceId) || !findingIds.has(target as ExplanationAssessmentId)) {
        missing(candidate.candidateId);
      }
      for (const dep of candidate.dependencies ?? []) {
        if (dep.dependencyKind !== 'RELATIONSHIP_ENDPOINT' || dep.category !== 'REQUIRED' ||
          !selectedById.has(dep.targetCandidateId) || !materialized.has(dep.targetCandidateId)) missing(candidate.candidateId);
      }
      const targets = candidate.dependencies?.map(d => d.targetCandidateId) ?? [];
      if (targets.length !== 2 || new Set(targets).size !== 2 ||
        !targets.includes(evidenceId) || !targets.includes(target)) missing(candidate.candidateId);
      relationships.push({ sourceFindingId: source as ExplanationEvidenceId, targetFindingId: target as ExplanationAssessmentId, evidenceId, type });
    }
    if (candidate.kind === 'RULE') {
      const ruleId = candidate.provenance?.ruleId;
      if (typeof ruleId !== 'string' || !ruleId.trim() || !candidate.dependencies?.length) missing(candidate.candidateId);
      const members = rules.get(ruleId) ?? new Set<ExplanationEvidenceId>();
      for (const dep of candidate.dependencies) {
        if (dep.dependencyKind !== 'RULE_ASSOCIATED_FINDING' || dep.category !== 'REQUIRED' ||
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

  const diagnostics: ExplanationDiagnostic[] = [];
  const exclusions = new Map<string, Set<ExplanationEvidenceExclusionReason>>();
  for (const diagnostic of adapted.diagnostics) {
    const id = diagnostic.candidateId;
    if (!id) continue;
    if (diagnostic.code === 'OWNER_MISSING' || diagnostic.code === 'OWNER_AMBIGUOUS' ||
      diagnostic.code === 'TASK_SCOPE_MISMATCH' || diagnostic.code === 'DUPLICATE_EVIDENCE_CONFLICT') {
      diagnostics.push({ code: diagnostic.code, evidenceId: id });
      const reasons = exclusions.get(id) ?? new Set<ExplanationEvidenceExclusionReason>();
      reasons.add(diagnostic.code);
      exclusions.set(id, reasons);
    } else if (diagnostic.code === 'SELECTED_PERIOD_REFERENCE_MISMATCH') {
      diagnostics.push({ code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', evidenceId: id,
        detail: 'Selected-period reference evidenceId does not match occurrence ID.' });
    }
  }
  for (const finding of findings) {
    if (finding.kind !== 'EVIDENCE') continue;
    const targets = finding.owner === 'LIFE_THEME'
      ? [...assessments.values()].filter(a =>
          context.lifeThemes.some(t => a.id === 'finding:assessment:LIFE_THEME:' +
            encodeURIComponent(t.theme) && finding.evidence.id.startsWith('LIFE_THEME:' + t.theme + ':')))
      : [...assessments.values()].filter(a => a.owner === finding.owner);
    if (targets.length !== 1 || targets[0].assessmentStatus === 'UNAVAILABLE') {
      diagnostics.push({ code: 'ASSESSMENT_LINK_UNRESOLVED', evidenceId: finding.evidence.id,
        detail: 'No unique available assessment target exists in the producer context.' });
    } else if (!findingIds.has(targets[0].id)) {
      diagnostics.push({ code: 'SELECTION_ENDPOINT_OMITTED', evidenceId: finding.evidence.id,
        detail: 'Producer assessment endpoint exists but was omitted by deterministic selection.' });
    }
  }
  // Adapter RULE candidates are minted only from accepted producer evidence.
  // Include non-canonical tasks; canonical aggregate rule IDs add diagnostics
  // even when no accepted evidence produced a RULE candidate.
  const acceptedRuleGroups = new Map<string, Set<string>>();
  for (const [id, evidence] of adapted.sourceReferences) {
    const ruleId = evidence.ruleId?.trim();
    if (!ruleId) continue;
    const ids = acceptedRuleGroups.get(ruleId) ?? new Set<string>();
    ids.add(id);
    acceptedRuleGroups.set(ruleId, ids);
  }
  const canonicalRuleIds = canonicalConclusion?.sourceModule === 'C11'
    ? canonicalConclusion.canonicalRuleIds
    : canonicalConclusion?.sourceModule === 'CW-05' ? canonicalConclusion.ruleIds : [];
  const allRuleIds = new Set([...acceptedRuleGroups.keys(), ...canonicalRuleIds]);
  for (const ruleId of [...allRuleIds].sort(compare)) {
    const relatedEvidenceIds = [...(acceptedRuleGroups.get(ruleId) ?? [])].sort(compare);
    const producerRuleCandidates = adapted.candidates.filter(
      c => c.kind === 'RULE' && c.provenance?.ruleId === ruleId,
    );
    const selectedRuleCandidates = producerRuleCandidates.filter(
      c => selectedById.has(c.candidateId),
    );
    const selectedRuleEvidenceIds = new Set<string>();
    for (const candidate of selectedRuleCandidates) {
      for (const dependency of candidate.dependencies ?? []) {
        if (dependency.dependencyKind === 'RULE_ASSOCIATED_FINDING') {
          selectedRuleEvidenceIds.add(dependency.targetCandidateId);
        }
      }
    }
    if (producerRuleCandidates.length && selectedRuleCandidates.length === 0) {
      diagnostics.push({ code: 'SELECTION_RULE_OMITTED', ruleId, relatedEvidenceIds,
        detail: 'Accepted producer rule exists but all of its candidates were omitted by selection.' });
      continue;
    }
    const missingIds = relatedEvidenceIds.filter(id => !selectedRuleEvidenceIds.has(id));
    if (missingIds.length) {
      diagnostics.push({ code: 'RULE_EVIDENCE_NOT_SELECTED', ruleId,
        relatedEvidenceIds: missingIds,
        detail: 'Accepted producer rule evidence was not retained in the selected rule graph.' });
      continue;
    }
    if (rules.has(ruleId)) continue;
    const rawEvidenceIds = [...new Set(context.evidence.filter(e => e.ruleId?.trim() === ruleId).map(e => e.id))].sort(compare);
    if (!rawEvidenceIds.length) {
      diagnostics.push({ code: 'RULE_LINK_UNRESOLVED', ruleId,
        detail: 'Canonical rule has no explicit rule-bearing evidence in the producer context.' });
      continue;
    }
    const reasons = new Set<ExplanationEvidenceExclusionReason>();
    for (const id of rawEvidenceIds) {
      for (const reason of exclusions.get(id) ?? []) reasons.add(reason);
    }
    diagnostics.push({ code: 'RULE_EVIDENCE_NOT_SELECTED', ruleId,
      relatedEvidenceIds: rawEvidenceIds,
      ...(reasons.size ? { exclusionReasons: [...reasons].sort(compare) } : {}),
      detail: 'Canonical aggregate rule references evidence not retained in the graph.' });
  }
  if (!canonicalConclusion) {
    const expected: Partial<Record<AiTask, string>> = {
      CAREER_ANALYSIS: 'context.career.canonicalC11 (C11)',
      WEALTH_ANALYSIS: 'context.wealth.finalSynthesis (CW-05)',
      CHART_SYNTHESIS: 'context.lifeAnalysis (LIFE_ANALYSIS)',
      LIFE_ANALYSIS_EXPLANATION: 'context.lifeAnalysis (LIFE_ANALYSIS)',
    };
    diagnostics.unshift(expected[task]
      ? { code: 'MISSING_CANONICAL_CONCLUSION', detail: 'Missing ' + expected[task] + ' for ' + task + '.' }
      : { code: 'CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK',
        detail: 'No canonical conclusion source defined for ' + task + '.' });
  }
  return deepFreeze({
    schemaVersion: EXPLANATION_CONTEXT_VERSION, task, ruleVersion, interpretationPolicyVersion,
    canonicalConclusion,
    ...(selectedPeriodReferences ? { selectedPeriodReferences } : {}),
    constraints: {
      authoritative: true, allowProviderAddedFindings: false,
      allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false,
    },
    findings, relationships, rules: graphRules,
    diagnostics,
  });
}
