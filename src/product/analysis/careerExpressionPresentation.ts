import type { CareerExpressionQualificationStatus } from '../../domain/career/careerExpression/careerExpressionTypes';

interface ExpressionRow {
  readonly expressionId: string;
  readonly expressionType: string;
  readonly qualificationStatus: CareerExpressionQualificationStatus;
}

/** Display one semantic expression per type, retaining all occurrence IDs and
 * all observed statuses. This is not ranking, dominance or evidence counting.
 * The product contract and technical occurrence rows remain untouched.
 */
export function groupCareerExpressionPresentation(rows: readonly ExpressionRow[]) {
  const groups = new Map<string, { expressionIds: Set<string>; byStatus: Map<CareerExpressionQualificationStatus, Set<string>> }>();
  for (const row of rows) {
    const group = groups.get(row.expressionType) ?? {
      expressionIds: new Set<string>(), byStatus: new Map<CareerExpressionQualificationStatus, Set<string>>()
    };
    group.expressionIds.add(row.expressionId);
    const ids = group.byStatus.get(row.qualificationStatus) ?? new Set<string>();
    ids.add(row.expressionId);
    group.byStatus.set(row.qualificationStatus, ids);
    groups.set(row.expressionType, group);
  }
  return Object.freeze([...groups].sort(([a], [b]) => a.localeCompare(b)).map(([expressionType, group]) =>
    Object.freeze({
      expressionType,
      expressionIds: Object.freeze([...group.expressionIds].sort()),
      qualificationStatuses: Object.freeze([...group.byStatus.keys()].sort()),
      // These are distinct occurrence IDs per status, not independent support.
      qualificationCounts: Object.freeze([...group.byStatus].sort(([a], [b]) => a.localeCompare(b))
        .map(([status, ids]) => Object.freeze({ status, occurrenceCount: ids.size })))
    })));
}
