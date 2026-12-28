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
  const groups = new Map<string, { expressionIds: Set<string>; qualificationStatuses: Set<CareerExpressionQualificationStatus> }>();
  for (const row of rows) {
    const group = groups.get(row.expressionType) ?? {
      expressionIds: new Set<string>(), qualificationStatuses: new Set<CareerExpressionQualificationStatus>()
    };
    group.expressionIds.add(row.expressionId);
    group.qualificationStatuses.add(row.qualificationStatus);
    groups.set(row.expressionType, group);
  }
  return Object.freeze([...groups].sort(([a], [b]) => a.localeCompare(b)).map(([expressionType, group]) =>
    Object.freeze({
      expressionType,
      expressionIds: Object.freeze([...group.expressionIds].sort()),
      qualificationStatuses: Object.freeze([...group.qualificationStatuses].sort())
    })));
}
