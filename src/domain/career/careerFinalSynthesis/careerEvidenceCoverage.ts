import type { CareerFinalSynthesisIntegrationInput } from './careerFinalSynthesisCanonicalTypes';
import type { CareerConfidenceLayerAvailability, CareerFinalConflict } from './careerFinalSynthesisTypes';
import type { D10QualificationValidation } from '../careerD10/validateD10Qualification';
import { expressionEvidenceIdentities, shouldExpressionEmitEvidence } from './careerExpressionEvidenceEligibility';

export type CareerEvidenceCoverageState =
  | 'NOT_PROVIDED' | 'NO_CANDIDATES' | 'CANDIDATES_ONLY' | 'PARTIALLY_QUALIFIED'
  | 'QUALIFIED' | 'CONFLICTED' | 'INVALID_SOURCE';

export interface CareerEvidenceScopeCoverage {
  readonly scope: 'NATAL' | 'EXPRESSION' | 'DASHA' | 'D10' | 'D10_EXPRESSION' | 'TRANSIT';
  readonly state: CareerEvidenceCoverageState;
  readonly candidateCount: number;
  readonly qualifiedCount: number;
  readonly evidenceIdentityIds: readonly string[];
  /** References that have no matching projection; never promoted into findings. */
  readonly excludedIdentityIds: readonly string[];
  readonly reasonCode: 'INPUT_ABSENT' | 'NO_SOURCE_ROWS' | 'UNQUALIFIED_ROWS' | 'INCOMPLETE_ASSESSMENT' |
    'ASSESSED' | 'SOURCE_CONFLICT' | 'INVALID_RECORDS';
  /** Existing policy's layer verdict; omitted for separately scoped D10 expression assessments. */
  readonly confidenceAvailability?: CareerConfidenceLayerAvailability;
}

const ordered = (ids: readonly string[]) => Object.freeze([...new Set(ids)].sort());

export function assessCareerEvidenceScopes(
  input: CareerFinalSynthesisIntegrationInput,
  validation: D10QualificationValidation,
  conflicts: readonly CareerFinalConflict[],
  availability: Readonly<Partial<Record<CareerEvidenceScopeCoverage['scope'], CareerConfidenceLayerAvailability>>>
): readonly CareerEvidenceScopeCoverage[] {
  const { natal, expression, dasha, d10, timing } = input;
  const result: CareerEvidenceScopeCoverage[] = [];
  const add = (scope: CareerEvidenceScopeCoverage['scope'], state: CareerEvidenceCoverageState,
    candidateCount: number, qualifiedCount: number, ids: readonly string[] = [], excluded: readonly string[] = []) => {
    const reasonCode: CareerEvidenceScopeCoverage['reasonCode'] = ({
      NOT_PROVIDED: 'INPUT_ABSENT', NO_CANDIDATES: 'NO_SOURCE_ROWS', CANDIDATES_ONLY: 'UNQUALIFIED_ROWS',
      PARTIALLY_QUALIFIED: 'INCOMPLETE_ASSESSMENT', QUALIFIED: 'ASSESSED', CONFLICTED: 'SOURCE_CONFLICT', INVALID_SOURCE: 'INVALID_RECORDS'
    } as const)[state];
    const projected = input.availableEvidenceIdentities ? new Set(input.availableEvidenceIdentities) : undefined;
    const unavailable = projected ? ids.filter(id => !projected.has(id)) : [];
    result.push(Object.freeze({ scope, state, candidateCount, qualifiedCount, evidenceIdentityIds: ordered(ids),
      excludedIdentityIds: ordered([...excluded, ...unavailable]), reasonCode,
      ...(availability[scope] ? { confidenceAvailability: availability[scope] } : {}) }));
  };
  const natalIds = natal.evidence.map(x => x.identityKey).filter((x): x is string => Boolean(x));
  const natalAssessed = natalIds.length > 0 && natal.structural.direction !== 'UNAVAILABLE' && natal.structural.strength !== 'UNDETERMINED';
  add('NATAL', conflicts.some(c => c.source === 'NATAL') ? 'CONFLICTED' :
    !natalAssessed
      ? (natalIds.length ? 'CANDIDATES_ONLY' : 'NO_CANDIDATES') : 'QUALIFIED',
    natal.evidence.length, natalAssessed ? natalIds.length : 0, natalIds);
  const expressions = expression.expressions;
  // C8's canonical-to-legacy adapter declares every retained evidence row;
  // sourceContinuity validates all declared mechanisms and evidence. Coverage
  // requires the entire retained/declaration set, not merely one surviving ID.
  const projected = input.availableEvidenceIdentities === undefined ? undefined : new Set(input.availableEvidenceIdentities);
  const rows = expressions.map(row => {
    const kind = shouldExpressionEmitEvidence(row).kind;
    const emitted = expressionEvidenceIdentities(row);
    const emittedSet = new Set(emitted);
    const missing = [...row.supportingEvidenceIds, ...row.evidence.map(e => e.id)]
      .filter(id => !emittedSet.has(id) || (projected !== undefined && !projected.has(id)));
    const complete = emitted.length > 0 && missing.length === 0 &&
      emitted.every(id => projected === undefined || projected.has(id));
    return { row, kind, emitted, missing, complete };
  });
  const valid = rows.filter(({ row, kind, complete }) => kind === 'ASSESSMENT' && complete &&
    (row.direction === 'SUPPORTED' || row.direction === 'CONDITIONAL'));
  const emitted = rows.flatMap(row => row.emitted);
  const excluded = rows.flatMap(row => row.missing);
  const invalidExpression = expression.analysisStatus === 'FAILED' ||
    (expression.analysisStatus === 'UNAVAILABLE' && expressions.length > 0) ||
    rows.some(({ kind, complete, missing }) =>
      (kind === 'ASSESSMENT' && !complete) || (kind === 'CONTEXTUAL' && missing.length > 0));
  add('EXPRESSION', invalidExpression ? 'INVALID_SOURCE' :
    expression.analysisStatus === 'UNAVAILABLE' ? 'NOT_PROVIDED' : expressions.length === 0 ? 'NO_CANDIDATES' :
    valid.length === 0 ? 'CANDIDATES_ONLY' :
    valid.length !== expressions.length || expression.analysisStatus === 'PARTIAL' ? 'PARTIALLY_QUALIFIED' : 'QUALIFIED',
    expressions.length, valid.length, emitted, excluded);
  const periods = [dasha.md, dasha.ad, dasha.pd];
  const assessed = periods.filter(p => p.effect !== 'UNKNOWN' && p.effect !== 'INSUFFICIENT_DATA' && p.direction !== 'UNAVAILABLE');
  const fullyAssessed = assessed.filter(p => p.assessment?.completeness === 'FULL');
  add('DASHA', conflicts.some(c => c.source === 'DASHA') ? 'CONFLICTED' :
    assessed.length === 0 ? (dasha.evidence.length ? 'CANDIDATES_ONLY' : 'NO_CANDIDATES') :
    fullyAssessed.length !== periods.length || dasha.resolutionStatus !== 'RESOLVED' ? 'PARTIALLY_QUALIFIED' : 'QUALIFIED',
    periods.length, fullyAssessed.length, dasha.evidence.map(e => e.identityKey));
  add('D10', validation.status === 'MISSING' ? 'NOT_PROVIDED' : validation.status === 'MALFORMED' ? 'INVALID_SOURCE' :
    validation.status === 'UNAVAILABLE' || !d10?.evidence.length ? 'NO_CANDIDATES' :
    conflicts.some(c => c.source === 'D10') || (d10?.conflicts?.length ?? 0) > 0 ? 'CONFLICTED' :
    d10?.d10Effect === 'INSUFFICIENT_DATA' ? 'CANDIDATES_ONLY' : 'QUALIFIED',
    validation.status === 'VALID' ? d10!.evidence.length : 0, validation.status === 'VALID' && d10?.d10Effect !== 'INSUFFICIENT_DATA' ? d10!.evidence.length : 0,
    validation.status === 'VALID' ? d10!.evidence.map(e => e.identityKey) : []);
  const linked = validation.status === 'VALID' ? d10?.assessmentCoverage : undefined;
  add('D10_EXPRESSION', !linked ? 'NOT_PROVIDED' : linked.total === 0 ? 'NO_CANDIDATES' :
    linked.unresolved > 0 ? 'INVALID_SOURCE' : linked.mixed > 0 ? 'CONFLICTED' : linked.qualified === 0 ? 'CANDIDATES_ONLY' :
    linked.qualified < linked.total ? 'PARTIALLY_QUALIFIED' : 'QUALIFIED',
    linked?.total ?? 0, linked?.qualified ?? 0);
  add('TRANSIT', !timing ? 'NOT_PROVIDED' : !timing.transitEffect || timing.transitEffect === 'INSUFFICIENT_DATA' ? 'NO_CANDIDATES' :
    timing.transitEffect === 'MIXED' ? 'CONFLICTED' : 'QUALIFIED', timing ? 1 : 0,
    timing?.transitEffect && timing.transitEffect !== 'INSUFFICIENT_DATA' ? 1 : 0);
  return Object.freeze(result);
}
