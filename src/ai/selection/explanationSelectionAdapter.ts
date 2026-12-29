import type { AiContext, AiEvidence } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import type { ExplanationAssessmentStatus } from '../types/explanationContextTypes';
import { buildDomainEvidenceOwners, classifyEvidenceOwnership } from '../context/evidenceOwnership';
import { stableEvidenceFingerprint } from '../context/evidenceFingerprint';
import { assessmentStatus } from '../context/assessmentProjection';
import type { SelectionCandidate, SelectionDependency, SelectionDiagnostic, SelectionOwner } from './selectionTypes';

/**
 * DES-02C1A+C1B: producer-to-selector candidate mapping, pre-retention.
 *
 * C1A maps canonical sources and evidence occurrences; C1B maps the
 * remaining producer structures — assessment findings, SUPPORTS/CHALLENGES
 * relationship records, and rule records — into RELATIONSHIP, RULE, and
 * FINDING candidates derived from the same AiContext producer inputs
 * (context.career/wealth/domainInterpretations/lifeThemes/dasha,
 * AiEvidence.ruleId/effect, selectedPeriod references). Together they
 * complete the adapter: every graph node type produced by
 * buildExplanationContext has a corresponding candidate path.
 *
 * Documented gaps (owned downstream, not candidate-mapped here):
 * - The builder's post-retention diagnostics RULE_LINK_UNRESOLVED and
 *   RULE_EVIDENCE_NOT_SELECTED depend on which findings survive retention;
 *   they remain builder-owned. Canonical aggregate rule lists
 *   (canonicalRuleIds / finalSynthesis.ruleIds) are provenance only and
 *   never mint RULE candidates — only explicit AiEvidence.ruleId does.
 * - ASSESSMENT_LINK_UNRESOLVED is not re-emitted at candidate level: an
 *   evidence item with no unique non-UNAVAILABLE assessment target simply
 *   produces no RELATIONSHIP candidate, mirroring the builder's `continue`.
 * - SUPPLEMENTAL_EVIDENCE_TRUNCATED is the selector capacity stage's job
 *   (DES-02C), not an adapter concern.
 * - selectedPeriodReferences is a derived ExplanationContext output; the
 *   adapter carries the same inputs as candidate.periodReference instead.
 *
 * Candidate IDs: CANONICAL candidates use the canonical source path;
 * evidence FINDING candidates use the occurrence id (item.id); assessment
 * FINDING candidates reuse the builder's minted finding id
 * (`finding:assessment:<owner>:domain` / `finding:assessment:LIFE_THEME:<theme>`);
 * RELATIONSHIP candidates use `relationship:<encodeURIComponent(occurrenceId)>:<encodeURIComponent(assessmentId)>` via shared `relationshipCandidateId`;
 * RULE candidates use `rule:<encoded ruleId>:<owner>` for every owner,
 * because the selector contract requires a single resolved owner).
 * Dependencies use occurrence/node candidate IDs only — never identityKey
 * or ruleId as endpoint substitutes. Where the producer establishes no
 * dependency, no edge is emitted (absence is the signal); nothing is
 * invented.
 *
 * Canonical projections have no occurrence ID in AiContext. Their candidate ID
 * is therefore the existing canonical source path (a source locator, NOT an
 * AiEvidence occurrence ID). Evidence candidate IDs are exactly item.id.
 * Canonical source objects are deliberately not put in sourceReferences,
 * which maps only evidence occurrences. CANONICAL IDs are source locators:
 * never use them as evidence lookup IDs.
 *
 * Duplicate identity uses the shared canonical structural fingerprint
 * (../context/evidenceFingerprint), identical to the graph builder's
 * duplicate-conflict check, so the two cannot disagree about whether
 * same-ID occurrences conflict.
 */
export interface ExplanationSelectionAdapterInput {
  readonly task: AiTask;
  readonly context: AiContext;
}

export type ExplanationSelectionAdapterDiagnosticCode =
  | SelectionDiagnostic['code']
  | 'DUPLICATE_EVIDENCE_CONFLICT'
  | 'OWNER_MISSING'
  | 'OWNER_AMBIGUOUS'
  | 'TASK_SCOPE_MISMATCH'
  | 'SELECTED_PERIOD_REFERENCE_ABSENT'
  | 'SELECTED_PERIOD_REFERENCE_MULTIPLE'
  | 'SELECTED_PERIOD_REFERENCE_RULE_KIND'
  | 'SELECTED_PERIOD_REFERENCE_CLASSIFICATION_UNRESOLVED';

export interface ExplanationSelectionAdapterDiagnostic
  extends Omit<SelectionDiagnostic, 'code'> {
  readonly code: ExplanationSelectionAdapterDiagnosticCode;
}

export interface ExplanationSelectionAdapterResult {
  readonly candidates: readonly SelectionCandidate[];
  /** Accepted FINDING candidate ID -> original producer evidence object. */
  readonly sourceReferences: ReadonlyMap<string, AiEvidence>;
  readonly diagnostics: readonly ExplanationSelectionAdapterDiagnostic[];
}

/** Injective tuple encoding: neither endpoint may consume the other's separator. */
export function relationshipCandidateId(evidenceId: string, targetId: string): string {
  return `relationship:${encodeURIComponent(evidenceId)}:${encodeURIComponent(targetId)}`;
}

const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

function canonicalSource(task: AiTask, context: AiContext): string | undefined {
  if (task === 'CAREER_ANALYSIS' && context.career?.canonicalC11) return 'context.career.canonicalC11';
  if (task === 'WEALTH_ANALYSIS' && context.wealth?.finalSynthesis) return 'context.wealth.finalSynthesis';
  if ((task === 'CHART_SYNTHESIS' || task === 'LIFE_ANALYSIS_EXPLANATION') && context.lifeAnalysis) {
    return 'context.lifeAnalysis';
  }
  return undefined;
}

type PeriodReferenceResolution = {
  readonly reference?: SelectionCandidate['periodReference'];
  readonly diagnostic?: ExplanationSelectionAdapterDiagnostic;
};

/** Match graph-builder reference predicates without inferring relevance. */
function periodReference(context: AiContext, item: AiEvidence): PeriodReferenceResolution {
  const refs = context.selectedPeriod?.evidence.filter(
    ref => ref.evidenceId === item.id ||
      (item.identityKey !== undefined && ref.identityKey === item.identityKey),
  ) ?? [];
  const fail = (code: ExplanationSelectionAdapterDiagnosticCode): PeriodReferenceResolution => ({
    diagnostic: { code, candidateId: item.id, candidateStatus: 'NOT_EVALUATED' },
  });
  if (refs.length === 0) return fail('SELECTED_PERIOD_REFERENCE_ABSENT');
  if (refs.length > 1) return fail('SELECTED_PERIOD_REFERENCE_MULTIPLE');
  const ref = refs[0];
  if (ref.referenceKind === 'RULE') return fail('SELECTED_PERIOD_REFERENCE_RULE_KIND');
  if (ref.evidenceId !== item.id) return fail('SELECTED_PERIOD_REFERENCE_MISMATCH');
  const polarity = ref.classification ?? ref.polarity;
  if (polarity !== 'SUPPORTING' && polarity !== 'CHALLENGING' && polarity !== 'NEUTRAL') {
    return fail('SELECTED_PERIOD_REFERENCE_CLASSIFICATION_UNRESOLVED');
  }
  return { reference: {
    evidenceId: item.id,
    ...(item.identityKey !== undefined ? { identityKey: item.identityKey } : {}),
    ...(ref.referenceKind !== undefined ? { referenceKind: ref.referenceKind } : {}),
    ...(ref.classification !== undefined ? { classification: ref.classification } : {}),
    ...(ref.polarity !== undefined ? { polarity: ref.polarity } : {}),
  } };
}

/**
 * Mirrors the graph builder's grouping and ownership acceptance BEFORE its
 * default 60-supplemental cap. No selector is invoked. Input DTOs are never
 * mutated or frozen; sourceReferences intentionally retains original objects.
 */
export function adaptExplanationSelectionInput({
  task,
  context,
}: ExplanationSelectionAdapterInput): ExplanationSelectionAdapterResult {
  const candidates: SelectionCandidate[] = [];
  const diagnostics: ExplanationSelectionAdapterDiagnostic[] = [];
  const sourceReferences = new Map<string, AiEvidence>();

  const canonicalId = canonicalSource(task, context);
  if (canonicalId !== undefined) {
    candidates.push({
      candidateId: canonicalId,
      kind: 'CANONICAL',
      taskRelevance: 'UNKNOWN',
      provenance: { canonicalSourcePath: canonicalId },
    });
  }

  const selected = task === 'SELECTED_PERIOD_ANALYSIS' ? context.selectedPeriod : undefined;
  const evidence = selected
    ? [...selected.availableEvidence, ...context.evidence]
    : [...context.evidence];
  const groups = new Map<string, AiEvidence[]>();
  for (const item of evidence) {
    const group = groups.get(item.id) ?? [];
    group.push(item);
    groups.set(item.id, group);
  }

  // Ownership indexing must use context.evidence, exactly as the graph
  // builder does, even when selected-period evidence adds extra candidates.
  const owners = buildDomainEvidenceOwners(
    context.domainInterpretations,
    context.selectedPeriod,
    context.evidence,
  );
  const accepted: { item: AiEvidence; owner: SelectionOwner; period?: PeriodReferenceResolution }[] = [];
  for (const [id, group] of [...groups].sort(([a], [b]) => compare(a, b))) {
    const item = group[0];
    const fingerprint = stableEvidenceFingerprint(item);
    if (group.some(other => stableEvidenceFingerprint(other) !== fingerprint)) {
      diagnostics.push({ code: 'DUPLICATE_EVIDENCE_CONFLICT', candidateId: id, candidateStatus: 'NOT_EVALUATED' });
      continue;
    }
    const itemOwners = new Set<string>();
    for (const key of [item.id, item.identityKey]) {
      if (!key) continue;
      for (const owner of owners.get(key) ?? []) itemOwners.add(owner);
    }
    const classification = classifyEvidenceOwnership(itemOwners, task);
    if (!classification.allowedOwners) {
      diagnostics.push({
        code: classification.failureReason,
        candidateId: id,
        candidateStatus: 'NOT_EVALUATED',
      });
      continue;
    }
    const owner: SelectionOwner = classification.allowedOwners[0];
    const period = selected ? periodReference(context, item) : undefined;
    if (period?.diagnostic) diagnostics.push(period.diagnostic);
    const provenance: Record<string, string | readonly string[]> = {};
    if (item.identityKey !== undefined) provenance.identityKey = item.identityKey;
    if (item.ruleId !== undefined) provenance.ruleId = item.ruleId;
    // AiEvidence does not expose sourceRecordId; do not infer one from id,
    // identityKey, derivedFromIds, or ruleId.
    if (item.derivedFromIds !== undefined) provenance.derivedFromIds = [...item.derivedFromIds];
    candidates.push({
      candidateId: item.id,
      kind: 'FINDING',
      owner,
      strength: item.strength,
      ...(item.priority !== undefined ? { priority: item.priority } : {}),
      taskRelevance: 'UNKNOWN',
      ...(Object.keys(provenance).length ? { provenance } : {}),
      ...(period?.reference !== undefined ? { periodReference: period.reference } : {}),
    });
    sourceReferences.set(item.id, item);
    accepted.push({ item, owner, period });
  }

  candidates.push(...graphCandidates(task, context, accepted));

  // Stable candidate order independent of input order. Identical duplicate
  // evidence objects are interchangeable for mapping; the first original
  // reference is retained, without cloning or changing its occurrence ID.
  candidates.sort((a, b) => compare(a.candidateId, b.candidateId));
  diagnostics.sort((a, b) =>
    compare(a.candidateId ?? '', b.candidateId ?? '') ||
    compare(a.code, b.code),
  );
  const orderedReferences = new Map([...sourceReferences].sort(([a], [b]) => compare(a, b)));
  return { candidates, sourceReferences: orderedReferences, diagnostics };
}

interface PlannedAssessment {
  readonly candidateId: string;
  readonly owner: SelectionOwner;
  readonly status: ExplanationAssessmentStatus;
}

interface AcceptedEvidence {
  readonly item: AiEvidence;
  readonly owner: SelectionOwner;
  readonly period?: PeriodReferenceResolution;
}

/**
 * DES-02C1B: map the remaining producer structures into selector candidates.
 *
 * Mirrors the producer semantics of buildExplanationContext.ts at candidate
 * level, BEFORE the supplemental cap and finding materialization, from the
 * same AiContext inputs — it does not call the builder and does not
 * duplicate its retention pipeline:
 *
 * - Assessments (builder lines 66-90): CAREER canonicalC11, WEALTH
 *   finalSynthesis, CAREER/WEALTH domain-interpretation fallbacks,
 *   per-theme LIFE_THEME assessments, and the DASHA interpretation, each
 *   gated by the same permitted(owner) check and first-owner-wins dedup.
 *   Minted ids match the builder's `finding:assessment:...` node ids.
 * - Relationships (builder lines 142-168): an evidence item produces a
 *   RELATIONSHIP candidate only when the producer would resolve a unique
 *   non-UNAVAILABLE assessment target AND the effect is SUPPORT/CHALLENGE.
 *   For SELECTED_PERIOD_ANALYSIS the effect comes from the strict
 *   occurrence-level period reference (SUPPORTING->SUPPORT,
 *   CHALLENGING->CHALLENGE, NEUTRAL->UNKNOWN); any period diagnostic means
 *   no relationship, exactly like the builder's `continue` paths. LIFE_THEME
 *   items target only the single assessment whose theme prefixes the
 *   occurrence id (`LIFE_THEME:<theme>:`); ambiguous or missing targets
 *   produce nothing.
 * - Rules (builder lines 170-179): only accepted evidence with an explicit
 *   non-blank AiEvidence.ruleId groups into RULE candidates. Deps are
 *   occurrence ids only.
 *
 * Dependency categories: RELATIONSHIP_ENDPOINT edges are REQUIRED because
 * the producer materializes a relationship only when both endpoints
 * survive retention — a relationship without a selected endpoint is not a
 * valid claim. RULE_ASSOCIATED_FINDING edges are REQUIRED because the
 * downstream catalog admits a RULE choice only when every associated
 * findingId resolves; selecting a RULE without its findings would produce
 * an unadmittable claim. Both choices are fail-closed; DES-02B may refine
 * per-task categories later.
 */
function graphCandidates(
  task: AiTask,
  context: AiContext,
  accepted: readonly AcceptedEvidence[],
): SelectionCandidate[] {
  const candidates: SelectionCandidate[] = [];
  const permitted = (owner: SelectionOwner) =>
    !!classifyEvidenceOwnership(new Set([owner]), task).allowedOwners;

  const assessments = new Map<SelectionOwner, PlannedAssessment>();
  const themeAssessments = new Map<string, PlannedAssessment>();
  const addAssessmentCandidate = (planned: PlannedAssessment) => {
    candidates.push({
      candidateId: planned.candidateId,
      kind: 'FINDING',
      owner: planned.owner,
      taskRelevance: 'UNKNOWN',
      provenance: { assessmentStatus: planned.status },
    });
  };
  const addAssessment = (owner: SelectionOwner, status: string) => {
    if (!permitted(owner) || assessments.has(owner)) return;
    const planned: PlannedAssessment = {
      candidateId: `finding:assessment:${owner}:domain`,
      owner,
      status: assessmentStatus(status),
    };
    assessments.set(owner, planned);
    addAssessmentCandidate(planned);
  };

  if (context.career?.canonicalC11) addAssessment('CAREER', context.career.canonicalC11.finalStatus);
  if (context.wealth?.finalSynthesis) {
    addAssessment('WEALTH', context.wealth.finalSynthesis.finalStatus ?? context.wealth.finalSynthesis.status);
  }
  for (const domain of context.domainInterpretations ?? []) {
    if (domain.domain === 'CAREER' || domain.domain === 'WEALTH') {
      addAssessment(domain.domain, 'UNKNOWN');
    }
  }
  if (permitted('LIFE_THEME')) {
    const seenThemes = new Set<string>();
    for (const theme of [...(context.lifeThemes ?? [])].sort((a, b) => compare(a.theme, b.theme))) {
      if (seenThemes.has(theme.theme)) continue;
      seenThemes.add(theme.theme);
      const planned: PlannedAssessment = {
        candidateId: `finding:assessment:LIFE_THEME:${encodeURIComponent(theme.theme)}`,
        owner: 'LIFE_THEME',
        status: theme.effect === 'UNKNOWN' ? 'UNAVAILABLE' : 'EVALUATED',
      };
      themeAssessments.set(theme.theme, planned);
      addAssessmentCandidate(planned);
    }
  }
  if (context.dasha?.interpretation && permitted('DASHA')) {
    addAssessment('DASHA', context.dasha.interpretation.status);
  }

  for (const { item, owner, period } of accepted) {
    // Assessment target resolution, mirroring buildExplanationContext.ts:142-145:
    // LIFE_THEME occurrences match the single theme assessment whose
    // `LIFE_THEME:<theme>:` prefix their occurrence id carries; every other
    // owner resolves to its domain assessment. Missing or ambiguous targets
    // produce no RELATIONSHIP candidate (the builder's ASSESSMENT_LINK_UNRESOLVED
    // path), and an UNAVAILABLE target assessment likewise yields none.
    const themeTargets = owner === 'LIFE_THEME'
      ? [...themeAssessments.entries()]
          .filter(([theme]) => item.id.startsWith(`LIFE_THEME:${theme}:`))
          .map(([, target]) => target)
      : [];
    const target = owner === 'LIFE_THEME'
      ? (themeTargets.length === 1 ? themeTargets[0] : undefined)
      : assessments.get(owner);
    if (!target || target.status === 'UNAVAILABLE') continue;

    // Effect resolution, mirroring buildExplanationContext.ts:155-167. For
    // SELECTED_PERIOD_ANALYSIS only a fully valid occurrence-level period
    // reference authorizes SUPPORT/CHALLENGE; every diagnostic outcome
    // (absent, multiple, RULE-kind, mismatched, unresolved) yields no
    // relationship — the builder's `continue` paths.
    let effect: string = item.effect;
    if (task === 'SELECTED_PERIOD_ANALYSIS') {
      const reference = period?.reference;
      if (reference === undefined) continue;
      const polarity = reference.classification ?? reference.polarity;
      effect = polarity === 'SUPPORTING' ? 'SUPPORT'
        : polarity === 'CHALLENGING' ? 'CHALLENGE'
        : 'UNKNOWN';
    }
    if (effect !== 'SUPPORT' && effect !== 'CHALLENGE') continue;

    const sourceFindingId = `finding:evidence:${encodeURIComponent(item.id)}`;
    const type = effect === 'SUPPORT' ? 'SUPPORTS' : 'CHALLENGES';
    const endpointDependency = (targetCandidateId: string): SelectionDependency => ({
      targetCandidateId,
      category: 'REQUIRED',
      dependencyKind: 'RELATIONSHIP_ENDPOINT',
    });
    candidates.push({
      candidateId: relationshipCandidateId(item.id, target.candidateId),
      kind: 'RELATIONSHIP',
      owner,
      taskRelevance: 'UNKNOWN',
      dependencies: [
        endpointDependency(item.id),
        endpointDependency(target.candidateId),
      ],
      provenance: {
        evidenceId: item.id,
        sourceFindingId,
        targetFindingId: target.candidateId,
        relationshipType: type,
      },
    });
  }

  // Rule records, mirroring buildExplanationContext.ts:170-179: only
  // accepted evidence occurrences with an explicit non-blank ruleId group
  // into RULE candidates. Canonical aggregate rule lists never mint RULE
  // candidates. When one ruleId spans multiple owners the selector's
  // single-owner contract forces a per-owner split
  // with encoded components; public ruleId remains unmodified.
  const ruleGroups = new Map<string, { owner: SelectionOwner; item: AiEvidence }[]>();
  for (const { item, owner } of accepted) {
    const ruleId = item.ruleId?.trim();
    if (!ruleId) continue;
    const members = ruleGroups.get(ruleId) ?? [];
    members.push({ owner, item });
    ruleGroups.set(ruleId, members);
  }
  for (const [ruleId, members] of [...ruleGroups].sort(([a], [b]) => compare(a, b))) {
    const byOwner = new Map<SelectionOwner, AiEvidence[]>();
    for (const { owner, item } of members) {
      const items = byOwner.get(owner) ?? [];
      items.push(item);
      byOwner.set(owner, items);
    }
    for (const [owner, items] of [...byOwner].sort(([a], [b]) => compare(a, b))) {
      candidates.push({
        candidateId: `rule:${encodeURIComponent(ruleId)}:${encodeURIComponent(owner)}`,
        kind: 'RULE',
        owner,
        taskRelevance: 'UNKNOWN',
        dependencies: items
          .map(item => ({
            targetCandidateId: item.id,
            category: 'REQUIRED' as const,
            dependencyKind: 'RULE_ASSOCIATED_FINDING' as const,
          })),
        provenance: { ruleId },
      });
    }
  }

  return candidates;
}
