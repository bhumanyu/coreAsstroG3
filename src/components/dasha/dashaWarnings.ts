import type { ProductWarning } from '../../product/analysis/productAnalysisTypes';

// ProductAnalysisMapper forwards domain diagnostics as well as caller warnings.
// Only codes reviewed against their producers receive specific ordinary-user copy.
const approvedCodes = [
  'ANALYSIS_FAILED',
  'CAREER_EVIDENCE_IDENTITY_CONFLICT',
  'C11_DUPLICATE_EXPRESSION_MODE',
  'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
  'WEALTH_EVIDENCE_RULE_FAILED',
  'CW05_DASHA_EFFECT_INCONSISTENT',
  'CW05_DASHA_HIERARCHY_ROLES_INCONSISTENT'
] as const;

type ApprovedCode = typeof approvedCodes[number];
export type DashaWarningKey = `warnings.${ApprovedCode | 'generic'}`;

export function dashaWarningKey(warning: Pick<ProductWarning, 'code'>): DashaWarningKey {
  const approved = approvedCodes.find(code => code === warning.code);
  return approved ? `warnings.${approved}` : 'warnings.generic';
}
