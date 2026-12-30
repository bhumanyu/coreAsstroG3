/** Review-only acceptance gate: C11 is never modified or recalculated by this comparison. */
export interface CareerReviewConclusion {
  readonly confidence: string;
  readonly finalStatus: string;
  readonly finalDirection: string;
  readonly finalStrength: string;
  readonly statement: string;
}

export function classifyCw01e03OwnerAcceptance(before: CareerReviewConclusion, after: CareerReviewConclusion) {
  const differences = (['confidence', 'finalStatus', 'finalDirection', 'finalStrength', 'statement'] as const)
    .filter(field => before[field] !== after[field])
    .map(field => ({ field, before: before[field], after: after[field] }));
  return {
    status: differences.length ? 'OWNER_RULING_REQUIRED' : 'UNCHANGED',
    diagnostics: differences
  } as const;
}
