import type {
  CareerExpressionAnalysisResult,
  CareerExpressionCandidate,
  CareerExpressionCanonicalCandidate,
  CareerExpressionCanonicalProvenance,
  CareerExpressionCanonicalResult,
  CareerExpressionQualification
} from './careerExpressionTypes';
import type { CareerMechanismCandidate } from '../careerMechanism';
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
  | 'C8_DUPLICATE_EXPRESSION_ID';

export interface CareerExpressionCanonicalBuilderInput {
  readonly expressionAnalysis: CareerExpressionAnalysisResult;
  readonly mechanismCandidates: readonly CareerMechanismCandidate[];
}

export interface CareerExpressionCanonicalValidationResult {
  readonly result: CareerExpressionCanonicalResult;
  readonly valid: boolean;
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
  if (expression.sourceMechanismIds.length === 0 ||
      expression.sourceMechanismIds.some(id => !byId.has(id))) {
    return { valid: false, diagnostic: 'C8_SOURCE_MECHANISM_UNRESOLVED' };
  }
  if (expression.evidence.length === 0) {
    return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
  }
  const declaredSourceIds = new Set(expression.sourceMechanismIds);
  const evidencedSourceIds = new Set<string>();
  for (const item of expression.evidence) {
    const mechanism = byId.get(item.sourceMechanismId);
    // Existence elsewhere in the mechanism inventory is not continuity for
    // this expression. Each evidence row must link to a declared source.
    if (!mechanism || !declaredSourceIds.has(item.sourceMechanismId)) {
      return { valid: false, diagnostic: 'C8_SOURCE_MECHANISM_UNRESOLVED' };
    }
    const mechanismEvidenceIds = new Set(mechanism.evidence.map(evidence => evidence.evidenceId));
    if (item.sourceEvidenceIds.length === 0) {
      return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
    }
    if (item.sourceEvidenceIds.some(id => !mechanismEvidenceIds.has(id))) {
      return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_INVALID' };
    }
    evidencedSourceIds.add(item.sourceMechanismId);
  }
  // A composite/multi-source candidate cannot borrow the evidence of only
  // one member to imply that all declared source mechanisms are established.
  if ([...declaredSourceIds].some(id => !evidencedSourceIds.has(id))) {
    return { valid: false, diagnostic: 'C8_SOURCE_EVIDENCE_MISSING' };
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
  const provenance = candidateProvenance(expression, mechanisms);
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

function buildCandidate(
  expression: CareerExpressionCandidate,
  mechanisms: readonly CareerMechanismCandidate[]
): CareerExpressionCanonicalCandidate {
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
    continuity.valid ? 'CANDIDATE' : 'UNRESOLVED',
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
      id => CAREER_EXPRESSION_QUALIFICATION_RULES[id] === undefined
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

export function validateCareerExpressionCanonicalResult(
  result: CareerExpressionCanonicalResult,
  mechanismCandidates: readonly CareerMechanismCandidate[]
): CareerExpressionCanonicalValidationResult {
  const seen = new Set<string>();
  const rejected: string[] = [];
  const diagnostics: CareerExpressionQualificationDiagnosticCode[] = [];
  const expressions = result.expressions.map(candidate => {
    if (seen.has(candidate.expressionId)) {
      rejected.push(candidate.expressionId);
      diagnostics.push('C8_DUPLICATE_EXPRESSION_ID');
      return downgradeInvalidCanonicalCandidate(
        candidate,
        mechanismCandidates,
        'C8_DUPLICATE_EXPRESSION_ID'
      );
    }
    seen.add(candidate.expressionId);
    // Validate externally supplied canonical candidates too; a well-formed
    // qualification matrix does not establish source continuity by itself.
    // UNRESOLVED / NOT_APPLICABLE records may intentionally lack evidence.
    const matrixDiagnostic = candidateMatrixDiagnostic(candidate);
    const continuityDiagnostic = candidate.qualificationStatus === 'CANDIDATE' ||
      candidate.qualificationStatus === 'QUALIFIED'
      ? sourceContinuity(candidate, mechanismCandidates).diagnostic
      : undefined;
    const diagnostic = matrixDiagnostic ?? continuityDiagnostic;
    if (!diagnostic) return candidate;
    rejected.push(candidate.expressionId);
    diagnostics.push(diagnostic);
    return downgradeInvalidCanonicalCandidate(candidate, mechanismCandidates, diagnostic);
  });

  const normalized = Object.freeze({
    ...result,
    expressions: Object.freeze(expressions)
  });
  return Object.freeze({
    result: normalized,
    valid: rejected.length === 0,
    rejectedExpressionIds: sortedUnique(rejected),
    diagnostics: Object.freeze([...new Set(diagnostics)].sort())
  });
}

export function buildCareerExpressionCanonicalResult(
  input: CareerExpressionCanonicalBuilderInput
): CareerExpressionCanonicalResult {
  const canonical: CareerExpressionCanonicalResult = Object.freeze({
    expressions: Object.freeze(
      input.expressionAnalysis.expressions.map(expression =>
        buildCandidate(expression, input.mechanismCandidates)
      )
    ),
    status: input.expressionAnalysis.status,
    sourceMechanismIds: Object.freeze([...input.expressionAnalysis.sourceMechanismIds]),
    missingInputs: Object.freeze([...input.expressionAnalysis.missingInputs]),
    unmappedMechanismTypes: Object.freeze([...input.expressionAnalysis.unmappedMechanismTypes]),
    provenance: input.expressionAnalysis.provenance
  });
  return validateCareerExpressionCanonicalResult(canonical, input.mechanismCandidates).result;
}
