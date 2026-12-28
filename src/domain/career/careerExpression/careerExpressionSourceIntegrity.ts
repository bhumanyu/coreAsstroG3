import type { CareerMechanismCandidate, CareerMechanismEvidence } from '../careerMechanism';
import { createCareerMechanismEvidenceId } from '../careerMechanism/careerMechanismUtils';
import type { CareerExpressionCandidate, CareerExpressionSourceDiagnostic } from './careerExpressionTypes';

/** Compare JSON-shaped source records without property-order or set-order dependence.
 * All arrays in the mechanism/expression source contracts are unordered provenance sets.
 * Compare full payloads, including explanation, role, source and optional fields.
 */
export function sourceFingerprint(value: unknown): string {
  if (Array.isArray(value)) {
    return JSON.stringify([...new Set(value.map(sourceFingerprint))].sort());
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return JSON.stringify(Object.keys(record).filter(key => record[key] !== undefined)
      .sort().map(key => [key, sourceFingerprint(record[key])]));
  }
  return JSON.stringify(value) ?? 'undefined';
}

function stableRepresentative<T>(records: readonly T[]): T {
  // Full JSON tie-break preserves existing ordering for a single record and
  // chooses deterministically between equivalent but differently ordered inputs.
  return [...records].sort((a, b) => {
    const left = JSON.stringify(a) ?? '';
    const right = JSON.stringify(b) ?? '';
    return left < right ? -1 : left > right ? 1 : 0;
  })[0];
}

export interface CareerExpressionSourceInventory {
  readonly candidates: readonly CareerMechanismCandidate[];
  readonly diagnostics: readonly CareerExpressionSourceDiagnostic[];
}

function groupById<T>(records: readonly T[], idOf: (record: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const record of records) {
    const id = idOf(record);
    const group = groups.get(id) ?? [];
    group.push(record);
    groups.set(id, group);
  }
  return groups;
}

function normalizeEvidence(
  candidate: CareerMechanismCandidate,
  diagnostics: CareerExpressionSourceDiagnostic[]
): CareerMechanismCandidate | undefined {
  const evidence: CareerMechanismEvidence[] = [];
  let invalid = false;
  for (const [id, records] of groupById(candidate.evidence, item => item.evidenceId)) {
    const conflict = !id.trim() || new Set(records.map(sourceFingerprint)).size > 1;
    if (conflict || records.length > 1) {
      diagnostics.push({
        code: conflict ? 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID' : 'C8_DUPLICATE_MECHANISM_EVIDENCE_ID',
        severity: conflict ? 'ERROR' : 'WARNING',
        candidateId: candidate.candidateId,
        evidenceId: id
      });
    }
    if (conflict) invalid = true;
    else evidence.push(stableRepresentative(records));
  }
  if (invalid) return undefined;
  if (evidence.length === candidate.evidence.length) return candidate;
  return Object.freeze({ ...candidate, evidence: Object.freeze(evidence.sort((a, b) => a.evidenceId.localeCompare(b.evidenceId))) });
}

function normalizeRecords(
  records: readonly CareerMechanismCandidate[],
  diagnostics: CareerExpressionSourceDiagnostic[],
  refinement: boolean
): Map<string, CareerMechanismCandidate> {
  const result = new Map<string, CareerMechanismCandidate>();
  for (const [candidateId, group] of groupById(records, item => item.candidateId)) {
    const conflict = !candidateId.trim() || new Set(group.map(sourceFingerprint)).size > 1;
    if (conflict || group.length > 1) {
      diagnostics.push({
        code: conflict
          ? (refinement ? 'C8_REFINEMENT_CONFLICT' : 'C8_CONFLICTING_MECHANISM_ID')
          : 'C8_DUPLICATE_MECHANISM_ID',
        severity: conflict ? 'ERROR' : 'WARNING', candidateId
      });
    }
    if (conflict) continue;
    const candidate = normalizeEvidence(stableRepresentative(group), diagnostics);
    if (candidate) result.set(candidateId, candidate);
  }
  return result;
}

/** Refine only an established source with the same candidate/pattern/type.
 * Bad optional refinements never replace or invalidate a valid base source.
 * Evidence IDs are scoped to their mechanism; shared root references are not
 * independent evidence. A refinement cannot introduce an establishing row.
 */
export function normalizeCareerExpressionSources(
  base: readonly CareerMechanismCandidate[],
  refinements: readonly CareerMechanismCandidate[] = []
): CareerExpressionSourceInventory {
  const diagnostics: CareerExpressionSourceDiagnostic[] = [];
  const candidates = normalizeRecords(base, diagnostics, false);
  const refined = normalizeRecords(refinements, diagnostics, true);
  for (const [candidateId, refinement] of refined) {
    const source = candidates.get(candidateId);
    if (!source) {
      diagnostics.push({ code: 'C8_REFINEMENT_SOURCE_MISSING', severity: 'ERROR', candidateId });
      continue;
    }
    const originals = new Map(source.evidence.map(item => [item.evidenceId, item]));
    const revised = new Map(refinement.evidence.map(item => [item.evidenceId, item]));
    const retainsBase = source.evidence.every(item =>
      revised.has(item.evidenceId) && sourceFingerprint(revised.get(item.evidenceId)) === sourceFingerprint(item));
    const refineOnly = refinement.evidence.every(item => originals.has(item.evidenceId) ||
      (item.role === 'REFINING' && item.mechanismType === source.mechanismType));
    if (refinement.patternId !== source.patternId || refinement.mechanismType !== source.mechanismType ||
        !retainsBase || !refineOnly) {
      diagnostics.push({ code: 'C8_REFINEMENT_CONFLICT', severity: 'ERROR', candidateId });
      continue;
    }
    candidates.set(candidateId, refinement);
  }
  return Object.freeze({
    candidates: Object.freeze([...candidates.values()].sort((a, b) => a.candidateId.localeCompare(b.candidateId))),
    diagnostics: freezeExpressionSourceDiagnostics(diagnostics)
  });
}

export function freezeExpressionSourceDiagnostics(
  diagnostics: readonly CareerExpressionSourceDiagnostic[]
): readonly CareerExpressionSourceDiagnostic[] {
  return Object.freeze([...new Map(diagnostics.map(item => [sourceFingerprint(item), item])).values()]
    .sort((a, b) => a.candidateId.localeCompare(b.candidateId) ||
      a.code.localeCompare(b.code) || (a.evidenceId ?? '').localeCompare(b.evidenceId ?? ''))
    .map(item => Object.freeze({ ...item })));
}

/** Diagnostic/unavailable canonical rows never establish expression-derived
 * candidates or enter the active compatibility evidence channel. Legacy
 * callers keep their existing candidate-only contract.
 */
export function isConsumableCareerExpression(expression: CareerExpressionCandidate): boolean {
  if ('qualificationStatus' in expression) {
    return expression.qualificationStatus === 'CANDIDATE' || expression.qualificationStatus === 'QUALIFIED';
  }
  return expression.status === 'CANDIDATE';
}

/** C7's existing structural firewall. Accepted IDs cover supplied evidence;
 * the resolver also emits its own deterministic candidate-scoped structural
 * records. Neither refining evidence nor rejected external evidence establishes
 * a mechanism here. This is continuity, not astrological qualification.
 */
export function isEstablishingMechanismEvidence(
  mechanism: CareerMechanismCandidate, item: CareerMechanismEvidence
): boolean {
  const generatedId = createCareerMechanismEvidenceId(
    mechanism.candidateId, item.source, item.participantIds, item.relationshipIds);
  return item.role === 'ESTABLISHING' &&
    (item.source === 'PATTERN' || item.source === 'PARTICIPANT_ROLE' || item.source === 'RELATIONSHIP') &&
    item.mechanismType === mechanism.mechanismType &&
    item.patternId === mechanism.patternId &&
    mechanism.provenance.evidenceIds.includes(item.evidenceId) &&
    mechanism.provenance.patternIds.includes(mechanism.patternId) &&
    item.relationshipIds.every(id => mechanism.provenance.relationshipIds.includes(id)) &&
    item.participantIds.every(id => mechanism.provenance.participantIds.includes(id)) &&
    !(mechanism.rejectedEstablishingEvidenceIds ?? []).includes(item.evidenceId) &&
    !(mechanism.firewallExcludedEstablishingEvidenceIds ?? []).includes(item.evidenceId) &&
    (mechanism.acceptedEstablishingEvidenceIds === undefined ||
      mechanism.acceptedEstablishingEvidenceIds.includes(item.evidenceId) || item.evidenceId === generatedId);
}
