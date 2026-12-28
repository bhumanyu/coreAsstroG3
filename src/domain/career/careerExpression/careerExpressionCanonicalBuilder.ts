import type {
  CareerExpressionAnalysisResult,
  CareerExpressionCandidate,
  CareerExpressionCanonicalCandidate,
  CareerExpressionCanonicalProvenance,
  CareerExpressionCanonicalResult,
  CareerExpressionQualification
} from './careerExpressionTypes';
import type { CareerMechanismCandidate } from '../careerMechanism';
import { CAREER_EXPRESSION_RULES } from './careerExpressionRules';
import { createExpressionEvidenceId, mergeExpressionProvenances } from './careerExpressionUtils';
import {
  freezeExpressionSourceDiagnostics, isEstablishingMechanismEvidence, normalizeCareerExpressionSources, sourceFingerprint
} from './careerExpressionSourceIntegrity';
import { buildCareerExpressionIntelligence } from './careerExpressionIntelligence';
import {
  CAREER_EXPRESSION_QUALIFICATION_RULES,
  type CareerExpressionQualificationRuleContract
} from './careerExpressionQualificationRules';

export type CareerExpressionQualificationDiagnosticCode =
  | 'C8_QUALIFICATION_RULE_UNAVAILABLE'
  | 'C8_QUALIFICATION_RULE_UNKNOWN'
  | 'C8_QUALIFICATION_RULE_CONFLICT'
  | 'C8_SOURCE_MECHANISM_UNRESOLVED'
  | 'C8_SOURCE_EVIDENCE_MISSING'
  | 'C8_SOURCE_EVIDENCE_INVALID'
  | 'C8_QUALIFICATION_MATRIX_INVALID'
  | 'C8_DUPLICATE_EXPRESSION_ID'
  | 'C8_CONFLICTING_EXPRESSION_ID'
  | 'C8_CONFLICTING_EXPRESSION_EVIDENCE_ID'
  | 'C8_SOURCE_MAPPING_INVALID'
  | 'C8_SOURCE_PROVENANCE_INVALID';

export interface CareerExpressionCanonicalBuilderInput {
  readonly expressionAnalysis: CareerExpressionAnalysisResult;
  readonly mechanismCandidates: readonly CareerMechanismCandidate[];
}

export interface CareerExpressionCanonicalValidationResult {
  readonly result: CareerExpressionCanonicalResult;
  readonly valid: boolean;
  /** Rejected source/qualification claims; benign exact duplicates are not rejections. */
  readonly rejectedExpressionIds: readonly string[];
  readonly diagnostics: readonly CareerExpressionQualificationDiagnosticCode[];
}

function sortedUnique(values: readonly string[]): readonly string[] {
  return Object.freeze([...new Set(values.filter(Boolean))].sort());
}

function participantIds(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): readonly string[] {
  const sourceIds = new Set(expression.sourceMechanismIds);
  return sortedUnique(
    mechanisms
      .filter(mechanism => sourceIds.has(mechanism.candidateId))
      .flatMap(mechanism => mechanism.provenance.participantIds)
  );
}

function sourceEvidenceIds(expression: CareerExpressionCandidate): readonly string[] {
  return sortedUnique(expression.evidence.flatMap(item => item.sourceEvidenceIds));
}

function candidateProvenance(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): CareerExpressionCanonicalProvenance | undefined {
  const candidateId = expression.sourceMechanismIds[0];
  if (!candidateId) return undefined;
  return Object.freeze({
    candidateId,
    sourceMechanismIds: Object.freeze([...expression.sourceMechanismIds]),
    ruleIds: Object.freeze([]),
    sourceEvidenceIds: sourceEvidenceIds(expression),
    participantIds: participantIds(expression, mechanisms)
  });
}

function sourceContinuity(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): {
  readonly valid: boolean;
  readonly diagnostic?: CareerExpressionQualificationDiagnosticCode;
} {
  const byId = new Map(mechanisms.map(item => [item.candidateId, item] as const));
  // Resolve declared sources once, before reading types or provenance.
  // Missing IDs are an ordinary continuity failure, never a thrown TypeError.
  const sourceRecords: CareerMechanismCandidate[] = [];
  for (const id of expression.sourceMechanismIds) {
    const mechanism = byId.get(id);
    if (!mechanism) return { valid: false, diagnostic: 'C8_SOURCE_MECHANISM_UNRESOLVED' };
    sourceRecords.push(mechanism);
  }
  if (sourceRecords.length === 0) {
    return { valid: false, diagnostic: 'C8_SOURCE_MECHANISM_UNRESOLVED' };
  }
  if (expression.evidence.length === 0) {
    return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
  }
  const declaredSourceIds = new Set(expression.sourceMechanismIds);
  if (declaredSourceIds.size !== expression.sourceMechanismIds.length) {
    return { valid: false, diagnostic: 'C8_SOURCE_MAPPING_INVALID' };
  }
  const sourceTypes = new Set(sourceRecords.map(source => source.mechanismType));
  if (sourceTypes.size !== new Set(expression.mechanismTypes).size ||
      expression.mechanismTypes.some(type => !sourceTypes.has(type))) {
    return { valid: false, diagnostic: 'C8_SOURCE_MAPPING_INVALID' };
  }
  const evidencedSourceIds = new Set<string>();
  const evidenceById = new Map<string, string>();
  const establishedSourceIds = new Set<string>();
  for (const item of expression.evidence) {
    const mechanism = byId.get(item.sourceMechanismId);
    // Existence elsewhere in the mechanism inventory is not continuity for
    // this expression. Each evidence row must link to a declared source.
    if (!mechanism || !declaredSourceIds.has(item.sourceMechanismId)) {
      return { valid: false, diagnostic: 'C8_SOURCE_MECHANISM_UNRESOLVED' };
    }
    const fingerprint = sourceFingerprint(item);
    if (!item.evidenceId.trim() || (evidenceById.has(item.evidenceId) && evidenceById.get(item.evidenceId) !== fingerprint)) {
      return { valid: false, diagnostic: 'C8_CONFLICTING_EXPRESSION_EVIDENCE_ID' };
    }
    evidenceById.set(item.evidenceId, fingerprint);
    const rule = CAREER_EXPRESSION_RULES.find(rule => rule.ruleId === item.ruleId);
    if (!rule || rule.expressionType !== expression.expressionType ||
        !rule.mechanismTypes.includes(mechanism.mechanismType) ||
        !rule.mechanismTypes.every(type => sourceTypes.has(type))) {
      return { valid: false, diagnostic: 'C8_SOURCE_MAPPING_INVALID' };
    }
    const mechanismEvidenceIds = new Set(mechanism.evidence.map(evidence => evidence.evidenceId));
    if (item.sourceEvidenceIds.length === 0) {
      return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
    }
    if (item.sourceEvidenceIds.some(id => !mechanismEvidenceIds.has(id) || !mechanism.provenance.evidenceIds.includes(id))) {
      return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_INVALID' };
    }
    if (item.evidenceId !== createExpressionEvidenceId(item.ruleId, item.sourceMechanismId, item.sourceEvidenceIds)) {
      return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_INVALID' };
    }
    if (item.role === 'ESTABLISHING' && mechanism.evidence.some(evidence =>
      item.sourceEvidenceIds.includes(evidence.evidenceId) && isEstablishingMechanismEvidence(mechanism, evidence))) {
      establishedSourceIds.add(item.sourceMechanismId);
    }
    evidencedSourceIds.add(item.sourceMechanismId);
  }
  // A composite/multi-source candidate cannot borrow the evidence of only
  // one member to imply that all declared source mechanisms are established.
  if ([...declaredSourceIds].some(id => !evidencedSourceIds.has(id) || !establishedSourceIds.has(id))) {
    return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
  }
  const expected = {
    mechanismIds: expression.sourceMechanismIds,
    patternIds: sourceRecords.flatMap(item => item.provenance.patternIds),
    relationshipIds: sourceRecords.flatMap(item => item.provenance.relationshipIds),
    houseIds: sourceRecords.flatMap(item => item.provenance.houseIds ?? []),
    evidenceIds: expression.evidence.map(item => item.evidenceId),
    sourceStages: sourceRecords.flatMap(item => item.provenance.sourceStages)
  };
  if (sourceFingerprint(expected) !== sourceFingerprint(expression.provenance)) {
    return { valid: false, diagnostic: 'C8_SOURCE_PROVENANCE_INVALID' };
  }
  return { valid: true };
}

function matchingQualificationRules(
  expression: CareerExpressionCandidate
): readonly CareerExpressionQualificationRuleContract[] {
  return Object.freeze(
    Object.values(CAREER_EXPRESSION_QUALIFICATION_RULES)
      .filter(rule =>
        rule.expressionType === expression.expressionType &&
        rule.requiredMechanismTypes.every(type => expression.mechanismTypes.includes(type))
      )
      .sort((a, b) => a.ruleId.localeCompare(b.ruleId))
  );
}

function rebuildUnqualified(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[],
  status: 'CANDIDATE' | 'UNRESOLVED',
  trace: readonly string[]
): CareerExpressionCanonicalCandidate {
  const provenance = status === 'CANDIDATE' ? candidateProvenance(expression, mechanisms) : undefined;
  const qualification: CareerExpressionQualification = status === 'CANDIDATE' && provenance
    ? Object.freeze({
        qualificationStatus: 'CANDIDATE',
        ruleIds: Object.freeze([]),
        provenance
      })
    : Object.freeze({
        qualificationStatus: 'UNRESOLVED',
        ruleIds: Object.freeze([]),
        ...(provenance ? { provenance } : {})
      });

  return Object.freeze({
    ...expression,
    qualificationStatus: status,
    direction: 'UNAVAILABLE',
    strength: 'UNAVAILABLE',
    qualification,
    trace: Object.freeze([...trace])
  });
}

function deduplicateEquivalentEvidence<T extends CareerExpressionCandidate>(candidate: T): T {
  const evidence = new Map<string, CareerExpressionCandidate['evidence'][number]>();
  for (const item of candidate.evidence) {
    const existing = evidence.get(item.evidenceId);
    if (existing && sourceFingerprint(existing) !== sourceFingerprint(item)) return candidate;
    if (!existing || JSON.stringify(item) < JSON.stringify(existing)) evidence.set(item.evidenceId, item);
  }
  return evidence.size === candidate.evidence.length ? candidate : Object.freeze({
    ...candidate, evidence: Object.freeze([...evidence.values()].sort((a, b) => a.evidenceId.localeCompare(b.evidenceId)))
  });
}

function buildCandidate(
  inputExpression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): CareerExpressionCanonicalCandidate {
  const expression = deduplicateEquivalentEvidence(inputExpression);
  const continuity = sourceContinuity(expression, mechanisms);
  if (!continuity.valid) {
    return rebuildUnqualified(
      expression,
      mechanisms,
      'UNRESOLVED',
      Object.freeze(['C8_EXPRESSION_CANDIDATE_RESOLVED', continuity.diagnostic!])
    );
  }

  const rules = matchingQualificationRules(expression);
  if (rules.length === 0) {
    return rebuildUnqualified(
      expression,
      mechanisms,
      'CANDIDATE',
      Object.freeze(['C8_EXPRESSION_CANDIDATE_RESOLVED', 'C8_QUALIFICATION_RULE_UNAVAILABLE'])
    );
  }

  // A registered rule is necessary but not sufficient: the frozen canonical
  // contract also requires a producer-supplied resolved mechanismId. The current
  // C7 candidate contract does not expose one, so no qualification is fabricated.
  // Multiple matching authorities are likewise unresolved until a conflict rule exists.
  return rebuildUnqualified(
    expression,
    mechanisms,
    'UNRESOLVED',
    Object.freeze([
      'C8_EXPRESSION_CANDIDATE_RESOLVED',
      rules.length > 1 ? 'C8_QUALIFICATION_RULE_CONFLICT' : 'C8_SOURCE_MECHANISM_UNRESOLVED'
    ])
  );
}

function downgradeInvalidCanonicalCandidate(
  candidate: CareerExpressionCanonicalCandidate,
  mechanisms: readonly CareerMechanismCandidate[],
  diagnostic: CareerExpressionQualificationDiagnosticCode
): CareerExpressionCanonicalCandidate {
  const base: CareerExpressionCandidate = Object.freeze({
    expressionId: candidate.expressionId,
    expressionType: candidate.expressionType,
    sourceMechanismIds: candidate.sourceMechanismIds,
    mechanismTypes: candidate.mechanismTypes,
    status: candidate.status,
    pathway: candidate.pathway,
    evidence: candidate.evidence,
    provenance: candidate.provenance
  });
  const continuity = sourceContinuity(base, mechanisms);
  return rebuildUnqualified(
    base,
    mechanisms,
    continuity.valid && candidate.qualificationStatus !== 'UNRESOLVED' && candidate.qualificationStatus !== 'NOT_APPLICABLE' ? 'CANDIDATE' : 'UNRESOLVED',
    Object.freeze([...candidate.trace, diagnostic])
  );
}

function candidateMatrixDiagnostic(
  candidate: CareerExpressionCanonicalCandidate
): CareerExpressionQualificationDiagnosticCode | undefined {
  if (candidate.qualificationStatus === 'QUALIFIED') {
    if (candidate.qualification.qualificationStatus !== 'QUALIFIED' ||
        candidate.qualification.ruleIds.length === 0 ||
        candidate.direction === 'UNAVAILABLE' ||
        candidate.strength === 'UNAVAILABLE') {
      return 'C8_QUALIFICATION_MATRIX_INVALID';
    }
    if (candidate.qualification.ruleIds.some(
      id => !Object.prototype.hasOwnProperty.call(CAREER_EXPRESSION_QUALIFICATION_RULES, id) ||
        CAREER_EXPRESSION_QUALIFICATION_RULES[id] === undefined
    )) {
      return 'C8_QUALIFICATION_RULE_UNKNOWN';
    }
    return undefined;
  }
  if (candidate.direction !== 'UNAVAILABLE' || candidate.strength !== 'UNAVAILABLE' ||
      candidate.qualification.ruleIds.length !== 0 ||
      candidate.qualification.qualificationStatus !== candidate.qualificationStatus) {
    return 'C8_QUALIFICATION_MATRIX_INVALID';
  }
  return undefined;
}

/** Verify the shared source fields without equating a resolved mechanism ID or
 * authorized rule IDs with candidate-only provenance. C7's candidate inventory
 * cannot certify a resolved mechanismId itself; FIX-03C owns that authority.
 */
function qualificationProvenanceDiagnostic(
  candidate: CareerExpressionCanonicalCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): CareerExpressionQualificationDiagnosticCode | undefined {
  if (candidate.qualificationStatus !== 'CANDIDATE' && candidate.qualificationStatus !== 'QUALIFIED') {
    return undefined;
  }
  const expected = candidateProvenance(candidate, mechanisms);
  const actual = candidate.qualification.provenance;
  if (!actual || !expected) return 'C8_SOURCE_PROVENANCE_INVALID';
  if (candidate.qualificationStatus === 'CANDIDATE') {
    return sourceFingerprint(actual) === sourceFingerprint(expected)
      ? undefined : 'C8_SOURCE_PROVENANCE_INVALID';
  }
  // QUALIFIED records legitimately carry a resolved mechanismId and authorizing
  // rules. Compare the source-backed fields against the candidate inventory,
  // and ensure the rule IDs in the two qualification representations agree.
  const { mechanismId, identityKey: _identityKey, ...actualSource } = actual;
  if (typeof mechanismId !== 'string' || !mechanismId.trim() ||
      sourceFingerprint(actualSource) !== sourceFingerprint({
        ...expected, ruleIds: candidate.qualification.ruleIds
      })) {
    return 'C8_SOURCE_PROVENANCE_INVALID';
  }
  return undefined;
}

export function validateCareerExpressionCanonicalResult(
  result: CareerExpressionCanonicalResult,
  mechanismCandidates: readonly CareerMechanismCandidate[]
): CareerExpressionCanonicalValidationResult {
  const inventory = normalizeCareerExpressionSources(mechanismCandidates);
  const sourceDiagnostics = freezeExpressionSourceDiagnostics([...(result.sourceDiagnostics ?? []), ...inventory.diagnostics]);
  const mechanisms = inventory.candidates;
  const rejected: string[] = [];
  const diagnostics: CareerExpressionQualificationDiagnosticCode[] = [];
  const groups = new Map<string, CareerExpressionCanonicalCandidate[]>();
  for (const candidate of result.expressions) {
    const group = groups.get(candidate.expressionId) ?? [];
    group.push(candidate);
    groups.set(candidate.expressionId, group);
  }
  // Strict collision policy: an evidence identity has one payload across the
  // supplied batch, including diagnostic-only rows. A conflict cannot become
  // trustworthy merely because one occurrence was already UNRESOLVED.
  const evidenceFingerprints = new Map<string, Set<string>>();
  for (const candidate of result.expressions) {
    for (const item of candidate.evidence) {
      const fingerprints = evidenceFingerprints.get(item.evidenceId) ?? new Set<string>();
      fingerprints.add(sourceFingerprint(item));
      evidenceFingerprints.set(item.evidenceId, fingerprints);
    }
  }
  const expressions: CareerExpressionCanonicalCandidate[] = [];
  for (const [id, group] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    if (!id.trim() || new Set(group.map(sourceFingerprint)).size > 1) {
      rejected.push(id);
      diagnostics.push('C8_CONFLICTING_EXPRESSION_ID');
      continue; // no arbitrary winner, including diagnostic-only variants
    }
    if (group.length > 1) {
      // Warning-only: the equivalent representative is still validated.
      diagnostics.push('C8_DUPLICATE_EXPRESSION_ID');
    }
    const representative = [...group].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))[0];
    const candidate = deduplicateEquivalentEvidence(representative);
    const matrixDiagnostic = candidateMatrixDiagnostic(candidate);
    const continuityDiagnostic = candidate.qualificationStatus === 'CANDIDATE' ||
      candidate.qualificationStatus === 'QUALIFIED'
      ? sourceContinuity(candidate, mechanisms).diagnostic : undefined;
    const provenanceDiagnostic = !matrixDiagnostic && !continuityDiagnostic
      ? qualificationProvenanceDiagnostic(candidate, mechanisms) : undefined;
    const conflictingEvidence = candidate.evidence.some(item =>
      (evidenceFingerprints.get(item.evidenceId)?.size ?? 0) > 1);
    const diagnostic = conflictingEvidence ? 'C8_CONFLICTING_EXPRESSION_EVIDENCE_ID'
      : matrixDiagnostic ?? continuityDiagnostic ?? provenanceDiagnostic;
    if (!diagnostic) {
      expressions.push(candidate);
      continue;
    }
    rejected.push(id);
    diagnostics.push(diagnostic);
    expressions.push(diagnostic === 'C8_CONFLICTING_EXPRESSION_EVIDENCE_ID'
      ? rebuildUnqualified(candidate, mechanisms, 'UNRESOLVED', [...candidate.trace, diagnostic])
      : downgradeInvalidCanonicalCandidate(candidate, mechanisms, diagnostic));
  }
  const ordered = Object.freeze(expressions.sort((a, b) =>
    a.expressionType.localeCompare(b.expressionType) || a.expressionId.localeCompare(b.expressionId)));
  const retained = ordered.filter(item => item.qualificationStatus === 'CANDIDATE' || item.qualificationStatus === 'QUALIFIED');
  const hadConflict = diagnostics.includes('C8_CONFLICTING_EXPRESSION_ID');
  const previouslyRejected = result.intelligence?.rejectedExpressionIds ?? [];
  const allRejected = sortedUnique([...previouslyRejected, ...rejected]);
  const allDiagnostics = sortedUnique([...(result.intelligence?.diagnostics ?? []), ...diagnostics]);
  const normalizedBase: CareerExpressionCanonicalResult = Object.freeze({
    ...result,
    expressions: ordered,
    ...((hadConflict || sourceDiagnostics.some(item => item.severity === 'ERROR')) &&
      result.status === 'COMPLETE' ? { status: 'PARTIAL' as const } : {}),
    sourceMechanismIds: Object.freeze(mechanisms.map(item => item.candidateId)),
    provenance: mergeExpressionProvenances(...retained.map(item => item.provenance)),
    ...(sourceDiagnostics.length ? { sourceDiagnostics } : {})
  });
  const normalized = Object.freeze({
    ...normalizedBase,
    intelligence: buildCareerExpressionIntelligence(normalizedBase, mechanisms, allRejected, allDiagnostics)
  });
  return Object.freeze({
    result: normalized,
    valid: allRejected.length === 0 && !sourceDiagnostics.some(item => item.severity === 'ERROR'),
    rejectedExpressionIds: allRejected,
    diagnostics: Object.freeze([...new Set(diagnostics)].sort())
  });
}

export function buildCareerExpressionCanonicalResult(
  input: CareerExpressionCanonicalBuilderInput
): CareerExpressionCanonicalResult {
  const inventory = normalizeCareerExpressionSources(input.mechanismCandidates);
  const sourceDiagnostics = freezeExpressionSourceDiagnostics([
    ...(input.expressionAnalysis.sourceDiagnostics ?? []), ...inventory.diagnostics
  ]);
  const canonical: CareerExpressionCanonicalResult = Object.freeze({
    expressions: Object.freeze(
      input.expressionAnalysis.expressions.map(expression =>
        buildCandidate(expression, inventory.candidates)
      )
    ),
    status: input.expressionAnalysis.status,
    sourceMechanismIds: Object.freeze([...input.expressionAnalysis.sourceMechanismIds]),
    missingInputs: Object.freeze([...input.expressionAnalysis.missingInputs]),
    unmappedMechanismTypes: Object.freeze([...input.expressionAnalysis.unmappedMechanismTypes]),
    provenance: input.expressionAnalysis.provenance,
    ...(sourceDiagnostics.length ? { sourceDiagnostics } : {})
  });
  return validateCareerExpressionCanonicalResult(canonical, inventory.candidates).result;
}
