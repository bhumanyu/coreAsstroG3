/** Test-only frozen baseline from buildExplanationContext.ts at 936cf73.
 * Used for independent uncapped semantic parity. NEVER import in production.
 */
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { EXPLANATION_CONTEXT_VERSION, type ExplanationContext, type ExplanationCanonicalConclusion, type ExplanationFinding, type ExplanationDiagnostic, type ExplanationRelationship, type ExplanationOwner, type ExplanationAssessmentId, type ExplanationAssessmentStatus, type ExplanationEvidenceExclusionReason } from '../../types/explanationContextTypes';
import { buildDomainEvidenceOwners, classifyEvidenceOwnership } from '../../context/evidenceOwnership';
import { stableEvidenceFingerprint } from '../../context/evidenceFingerprint';
import { deepFreeze } from '../../context/deepFreeze';

export interface BuildExplanationContextOptions {
  /** Pass the producing AnalysisContext.rulesVersion, not a guessed default. */
  readonly ruleVersion: string;
  /** Caller-recorded policy version; no implicit default. */
  readonly interpretationPolicyVersion: string;
  readonly maxSupplementalEvidence?: number;
}
const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;
const rank: Record<AiEvidence['strength'], number> = { STRONG: 3, MODERATE: 2, WEAK: 1, UNKNOWN: 0 };
// Clone plain DTOs before freezing, so projection never freezes caller-owned objects.
function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(item => clone(item)) as T;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, clone(item)])) as T;
  }
  return value;
}
function canonical(context: AiContext, task: AiTask): ExplanationCanonicalConclusion | null {
  if (task === 'CAREER_ANALYSIS' && context.career?.canonicalC11) return { ...clone(context.career.canonicalC11), sourceModule: 'C11' };
  if (task === 'WEALTH_ANALYSIS' && context.wealth?.finalSynthesis) return { ...clone(context.wealth.finalSynthesis), sourceModule: 'CW-05' };
  if ((task === 'CHART_SYNTHESIS' || task === 'LIFE_ANALYSIS_EXPLANATION') && context.lifeAnalysis) return { ...clone(context.lifeAnalysis), sourceModule: 'LIFE_ANALYSIS' };
  return null;
}
export function assessmentStatus(status: string): ExplanationAssessmentStatus {
  if (status === 'UNAVAILABLE') return 'UNAVAILABLE';
  if (status === 'INSUFFICIENT_DATA' || status === 'UNDETERMINED') return 'INSUFFICIENT_DATA';
  if (status === 'PARTIAL' || status === 'LIMITED' || status === 'LIMITED_EVIDENCE') return 'PARTIAL';
  if (status === 'CONDITIONAL') return 'CONDITIONAL';
  if (['AVAILABLE', 'EVALUATED', 'STRONGLY_SUPPORTED', 'SUPPORTED', 'NEUTRAL', 'MIXED', 'CHALLENGED', 'COMPLETE', 'CONFLICTED', 'STRONG', 'WEAK'].includes(status)) return 'EVALUATED';
  return 'UNAVAILABLE';
}

const expectedConclusionSource: Record<AiTask, string | null> = {
  CAREER_ANALYSIS: 'context.career.canonicalC11 (C11)',
  WEALTH_ANALYSIS: 'context.wealth.finalSynthesis (CW-05)',
  CHART_SYNTHESIS: 'context.lifeAnalysis (LIFE_ANALYSIS)',
  LIFE_ANALYSIS_EXPLANATION: 'context.lifeAnalysis (LIFE_ANALYSIS)',
  DASHA_ANALYSIS: null,
  LIFE_THEME_ANALYSIS: null,
  SELECTED_PERIOD_ANALYSIS: null,
  GENERAL_QUERY: null
};

export function buildLegacyUncappedExplanationContext(context: AiContext, task: AiTask, options: BuildExplanationContextOptions): ExplanationContext {
  if (!options?.ruleVersion?.trim() || !options?.interpretationPolicyVersion?.trim()) throw new Error('Explanation context requires ruleVersion and interpretationPolicyVersion');
  const limit = options.maxSupplementalEvidence ?? 60;
  if (!Number.isSafeInteger(limit) || limit < 0) throw new Error('Invalid maxSupplementalEvidence');
  const diagnostics: ExplanationDiagnostic[] = [];
  const findings: ExplanationFinding[] = [];
  const relationships: ExplanationRelationship[] = [];
  const conclusion = canonical(context, task);
  if (!conclusion) {
    const source = expectedConclusionSource[task];
    diagnostics.push(source === null
      ? { code: 'CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK', detail: `No canonical conclusion source defined for ${task}.` }
      : { code: 'MISSING_CANONICAL_CONCLUSION', detail: `Missing ${source} for ${task}.` });
  }
  const owners = buildDomainEvidenceOwners(context.domainInterpretations, context.selectedPeriod, context.evidence);
  const permitted = (owner: ExplanationOwner) => !!classifyEvidenceOwnership(new Set([owner]), task).allowedOwners;
  const assessments = new Map<ExplanationOwner, ExplanationAssessmentId>();
  const themeAssessments = new Map<string, ExplanationAssessmentId>();
  const addAssessment = (owner: ExplanationOwner, status: string, statement: string) => {
    if (!permitted(owner) || assessments.has(owner)) return;
    const id: ExplanationAssessmentId = `finding:assessment:${owner}:domain`;
    assessments.set(owner, id);
    findings.push({ id, kind: 'ASSESSMENT', owner, assessmentStatus: assessmentStatus(status), statement });
  };
  if (context.career?.canonicalC11) addAssessment('CAREER', context.career.canonicalC11.finalStatus, context.career.canonicalC11.statement);
  if (context.wealth?.finalSynthesis) addAssessment('WEALTH', context.wealth.finalSynthesis.finalStatus ?? context.wealth.finalSynthesis.status, context.wealth.finalSynthesis.summary);
  for (const domain of context.domainInterpretations ?? []) {
    if (domain.domain === 'CAREER' || domain.domain === 'WEALTH') addAssessment(domain.domain, 'UNKNOWN', domain.conclusion.statement);
  }
  for (const theme of [...context.lifeThemes].sort((a,b) => compare(a.theme,b.theme))) {
    if (permitted('LIFE_THEME')) {
      const id: ExplanationAssessmentId = `finding:assessment:LIFE_THEME:${encodeURIComponent(theme.theme)}`;
      if (!themeAssessments.has(theme.theme)) {
        themeAssessments.set(theme.theme, id);
        findings.push({ id, kind: 'ASSESSMENT', owner: 'LIFE_THEME', assessmentStatus: theme.effect === 'UNKNOWN' ? 'UNAVAILABLE' : 'EVALUATED', statement: theme.theme });
      }
    }
  }
  if (context.dasha.interpretation && permitted('DASHA')) {
    addAssessment('DASHA', context.dasha.interpretation.status, context.dasha.interpretation.status);
  }
  const selected = task === 'SELECTED_PERIOD_ANALYSIS' ? context.selectedPeriod : undefined;
  const candidates = selected ? [...selected.availableEvidence, ...context.evidence] : [...context.evidence];
  const groups = new Map<string, AiEvidence[]>();
  for (const item of candidates) {
    const group = groups.get(item.id) ?? [];
    group.push(item); groups.set(item.id, group);
  }
  const accepted: { item: AiEvidence; owner: ExplanationOwner; primary: boolean }[] = [];
  const evidenceExclusions = new Map<string, Set<ExplanationEvidenceExclusionReason>>();
  const recordEvidenceExclusion = (evidenceId: string, code: ExplanationEvidenceExclusionReason) => {
    const codes = evidenceExclusions.get(evidenceId) ?? new Set<ExplanationEvidenceExclusionReason>();
    codes.add(code);
    evidenceExclusions.set(evidenceId, codes);
  };
  const recordSelectedPeriodReferenceMismatch = (evidenceId: string, referenceEvidenceId: string | undefined) => {
    if (diagnostics.some(d => d.code === 'SELECTED_PERIOD_REFERENCE_MISMATCH' && d.evidenceId === evidenceId)) return;
    diagnostics.push({ code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', evidenceId, detail: `Selected-period reference evidenceId '${referenceEvidenceId ?? '<missing>'}' does not match the retained occurrence id; an identityKey bridge alone does not authorize period classification.` });
  };
  for (const [id, group] of [...groups].sort(([a],[b]) => compare(a,b))) {
    const item = group[0];
    const fingerprint = stableEvidenceFingerprint(item);
    if (group.some(other => stableEvidenceFingerprint(other) !== fingerprint)) {
      diagnostics.push({ code: 'DUPLICATE_EVIDENCE_CONFLICT', evidenceId: id });
      recordEvidenceExclusion(id, 'DUPLICATE_EVIDENCE_CONFLICT');
      continue;
    }
    const itemOwners = new Set<string>();
    for (const key of [item.id, item.identityKey]) if (key) for (const owner of owners.get(key) ?? []) itemOwners.add(owner);
    const classification = classifyEvidenceOwnership(itemOwners, task);
    if (!classification.allowedOwners) {
      diagnostics.push({ code: classification.failureReason, evidenceId: id });
      recordEvidenceExclusion(id, classification.failureReason);
      continue;
    }
    const owner = classification.allowedOwners[0];
    accepted.push({ item, owner, primary: item.priority === 'PRIMARY' });
  }
  accepted.sort((a,b) => Number(b.primary)-Number(a.primary) || rank[b.item.strength]-rank[a.item.strength] || compare(a.item.id,b.item.id));
  const assessmentFindings = new Map(findings.flatMap(finding =>
    finding.kind === 'ASSESSMENT' ? [[finding.id, finding] as const] : []
  ));
  let supplemental = 0;
  for (const { item, owner, primary } of accepted) {
    if (!primary && supplemental++ >= limit) {
      diagnostics.push({ code: 'SUPPLEMENTAL_EVIDENCE_TRUNCATED', evidenceId: item.id });
      recordEvidenceExclusion(item.id, 'SUPPLEMENTAL_EVIDENCE_TRUNCATED');
      continue;
    }
    const id = `finding:evidence:${encodeURIComponent(item.id)}` as const;
    findings.push({ id, kind: 'EVIDENCE', owner, evidence: clone(item) });
    // Match the exact producer namespace LIFE_THEME:<theme>:<rule>:...;
    // ambiguous prefixes or missing assessments are not grounds to invent links.
    const themeTargets = owner === 'LIFE_THEME'
      ? [...themeAssessments].filter(([theme]) => item.id.startsWith(`LIFE_THEME:${theme}:`)).map(([, target]) => target)
      : [];
    const target = owner === 'LIFE_THEME' ? (themeTargets.length === 1 ? themeTargets[0] : undefined) : assessments.get(owner);
    if (!target) {
      diagnostics.push({ code: 'ASSESSMENT_LINK_UNRESOLVED', evidenceId: item.id, detail: `No unique ${owner} assessment target for evidence occurrence.` });
      continue;
    }
    const targetAssessment = assessmentFindings.get(target);
    if (!targetAssessment || targetAssessment.assessmentStatus === 'UNAVAILABLE') {
      diagnostics.push({ code: 'ASSESSMENT_LINK_UNRESOLVED', evidenceId: item.id, detail: `Assessment ${target} is ${targetAssessment ? 'UNAVAILABLE (provisional or unavailable)' : 'missing'}; no conclusion relationship emitted.` });
      continue;
    }
    // A selected-period polarity must be explicitly established in that namespace.
    let effect = item.effect;
    if (task === 'SELECTED_PERIOD_ANALYSIS') {
      const refs = selected?.evidence.filter(r => r.evidenceId === item.id || (!!item.identityKey && r.identityKey === item.identityKey)) ?? [];
      if (refs.length !== 1 || refs[0].referenceKind === 'RULE') continue;
      const ref = refs[0];
      if (ref.evidenceId !== item.id) {
        recordSelectedPeriodReferenceMismatch(item.id, ref.evidenceId);
        continue;
      }
      const polarity = ref.classification ?? ref.polarity;
      effect = polarity === 'SUPPORTING' ? 'SUPPORT' : polarity === 'CHALLENGING' ? 'CHALLENGE' : 'UNKNOWN';
    }
    if (effect === 'SUPPORT' || effect === 'CHALLENGE') relationships.push({ sourceFindingId: id, targetFindingId: target, type: effect === 'SUPPORT' ? 'SUPPORTS' : 'CHALLENGES', evidenceId: item.id });
  }
  // Only emitted evidence with an explicit producer ruleId establishes a rule link.
  // Canonical aggregate rule lists are retained as provenance, not guessed links.
  const ruleLinks = new Map<string, Set<ExplanationFinding['id']>>();
  for (const finding of findings) {
    if (finding.kind !== 'EVIDENCE' || !finding.evidence.ruleId?.trim()) continue;
    const ids = ruleLinks.get(finding.evidence.ruleId) ?? new Set<ExplanationFinding['id']>();
    ids.add(finding.id);
    ruleLinks.set(finding.evidence.ruleId, ids);
  }
  const rules = [...ruleLinks].sort(([a], [b]) => compare(a, b)).map(([ruleId, ids]) => ({ ruleId, findingIds: [...ids].sort(compare) }));
  const canonicalRuleIds = conclusion?.sourceModule === 'C11' ? conclusion.canonicalRuleIds
    : conclusion?.sourceModule === 'CW-05' ? conclusion.ruleIds : [];
  const inputRuleIds = new Set(context.evidence.map(item => item.ruleId));
  for (const ruleId of [...new Set(canonicalRuleIds)].sort(compare)) {
    if (ruleLinks.has(ruleId)) continue;
    if (!inputRuleIds.has(ruleId)) {
      diagnostics.push({ code: 'RULE_LINK_UNRESOLVED', ruleId, detail: 'Canonical rule has no explicit rule-bearing evidence in the input context.' });
      continue;
    }
    const ruleEvidence = context.evidence.filter(item => item.ruleId === ruleId);
    const relatedEvidenceIds = [...new Set(ruleEvidence.map(item => item.id))].sort(compare);
    const exclusionReasons = new Set<ExplanationEvidenceExclusionReason>();
    const undiagnosedEvidenceIds = new Set<string>();
    for (const item of ruleEvidence) {
      const codes = evidenceExclusions.get(item.id);
      if (!codes?.size) {
        undiagnosedEvidenceIds.add(item.id);
        continue;
      }
      for (const code of codes) exclusionReasons.add(code);
    }
    const exclusionReasonList = [...exclusionReasons].sort(compare);
    const missingDiagnosticIds = [...undiagnosedEvidenceIds].sort(compare);
    diagnostics.push({
      code: 'RULE_EVIDENCE_NOT_SELECTED',
      ruleId,
      ...(exclusionReasonList.length ? { exclusionReasons: exclusionReasonList } : {}),
      relatedEvidenceIds,
      detail: `Canonical rule has evidence in the input context, but no matching evidence finding was retained.${missingDiagnosticIds.length ? ` Missing exclusion diagnostic for evidence: ${missingDiagnosticIds.join(', ')}.` : ''}`
    });
  }
  const selectedPeriodReferences = selected ? findings.flatMap(f => {
    if (f.kind !== 'EVIDENCE') return [];
    const refs = selected.evidence.filter(r => r.evidenceId === f.evidence.id || (!!f.evidence.identityKey && r.identityKey === f.evidence.identityKey));
    if (refs.length !== 1 || refs[0].referenceKind === 'RULE') return [];
    const ref = refs[0];
    if (ref.evidenceId !== f.evidence.id) {
      recordSelectedPeriodReferenceMismatch(f.evidence.id, ref.evidenceId);
      return [];
    }
    const polarity = ref.classification ?? ref.polarity;
    if (polarity !== 'SUPPORTING' && polarity !== 'CHALLENGING' && polarity !== 'NEUTRAL') return [];
    return [{ evidenceId: f.evidence.id, effect: polarity === 'SUPPORTING' ? 'SUPPORT' as const : polarity === 'CHALLENGING' ? 'CHALLENGE' as const : 'NEUTRAL' as const }];
  }) : undefined;
  return deepFreeze({ ...(selectedPeriodReferences ? { selectedPeriodReferences } : {}), schemaVersion: EXPLANATION_CONTEXT_VERSION, task, ruleVersion: options.ruleVersion, interpretationPolicyVersion: options.interpretationPolicyVersion, canonicalConclusion: conclusion, constraints: { authoritative: true, allowProviderAddedFindings: false, allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false }, rules, findings, relationships, diagnostics });
}
