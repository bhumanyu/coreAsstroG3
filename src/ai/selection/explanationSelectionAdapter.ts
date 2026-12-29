import type { AiContext, AiEvidence } from '../types/aiContextTypes';
import type { AiTask } from '../types/aiRequestTypes';
import { buildDomainEvidenceOwners, classifyEvidenceOwnership } from '../context/evidenceOwnership';
import type { SelectionCandidate, SelectionDiagnostic, SelectionOwner } from './selectionTypes';

/**
 * DES-02C1A: canonical-source and evidence-occurrence candidate mapping only.
 *
 * The graph builder still owns assessments, evidence finding IDs, relationship
 * polarity/edges, rule links and the supplemental cap. This adapter deliberately
 * creates no RELATIONSHIP or RULE candidates and no dependency edges.
 * DES-02C1B is REQUIRED to map these graph-level kinds and typed relationship
 * endpoint / rule-associated-finding dependencies. C1A is not the full adapter.
 *
 * Canonical projections have no occurrence ID in AiContext. Their candidate ID
 * is therefore the existing canonical source path (a source locator, NOT an
 * AiEvidence occurrence ID). Evidence candidate IDs are exactly item.id.
 * Canonical source objects are deliberately not put in sourceReferences,
 * which maps only evidence occurrences. CANONICAL IDs are source locators:
 * never use them as evidence lookup IDs.
 *
 * OPEN QUESTION (separate approval): buildExplanationContext.ts:111 uses
 * insertion-order-sensitive JSON.stringify. This adapter uses canonical
 * structural comparison, so builder parity requires a separately approved fix.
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

const compare = (a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0;

/** Stable structural fingerprint for JSON-like evidence DTOs. */
function stableFingerprint(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stableFingerprint).join(',') + ']';
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return '{' + Object.keys(record).filter(key => record[key] !== undefined).sort(compare)
      .map(key => JSON.stringify(key) + ':' + stableFingerprint(record[key])).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}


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
  for (const [id, group] of [...groups].sort(([a], [b]) => compare(a, b))) {
    const item = group[0];
    const fingerprint = stableFingerprint(item);
    if (group.some(other => stableFingerprint(other) !== fingerprint)) {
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
  }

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
