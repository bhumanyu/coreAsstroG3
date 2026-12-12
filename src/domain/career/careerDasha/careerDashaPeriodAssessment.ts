import type { CareerPlanetaryConditionAssessment } from '../careerPlanetaryCondition';
import type {
  CareerDashaActivationDiagnosticCode,
  CareerDashaActivationDiagnosticTrace,
  CareerDashaActivationLevel
} from './careerDashaActivationTypes';
import type { CareerDashaLinkageAssessment } from './careerDashaLinkageTypes';
import type { CareerLinkageFamilyCoverage } from './careerDashaLinkageTypes';

export type CareerDashaAssessmentCompleteness =
  | 'FULL'
  | 'PARTIAL'
  | 'UNAVAILABLE';

export type CareerDashaSourceCoverageStatus = CareerDashaAssessmentCompleteness;

export interface CareerDashaAssessmentSourceCoverage {
  readonly relevance: CareerDashaSourceCoverageStatus;
  readonly condition: CareerDashaSourceCoverageStatus;
  readonly expression: CareerDashaSourceCoverageStatus;
  readonly linkage: CareerDashaSourceCoverageStatus;
}

export interface CareerDashaPeriodAssessment {
  readonly level: CareerDashaActivationLevel;
  readonly completeness: CareerDashaAssessmentCompleteness;
  readonly sourceCoverage: CareerDashaAssessmentSourceCoverage;
  readonly linkageFamilyCoverage: readonly CareerLinkageFamilyCoverage[];
  readonly diagnostics: readonly string[];
}

export interface AssessCareerDashaPeriodInput {
  readonly level: CareerDashaActivationLevel;
  readonly conditionAssessment?: CareerPlanetaryConditionAssessment;
  readonly activationDiagnostics?: readonly CareerDashaActivationDiagnosticCode[];
  readonly diagnosticTraceLevel?: CareerDashaActivationDiagnosticTrace['levels'][number];
  readonly linkageAssessment?: CareerDashaLinkageAssessment;
}

const RELEVANCE_FAMILIES = [
  'C5_LORDSHIP',
  'C5_OCCUPANCY',
  'C5_QUALIFIED_ASPECT',
  'C5_YOGA',
  'C5_NATURAL_KARAKA'
] as const;

function assessRelevanceCoverage(
  familyCoverage: readonly CareerLinkageFamilyCoverage[]
): CareerDashaSourceCoverageStatus {
  const c5Coverage = new Map(
    familyCoverage
      .filter(item => RELEVANCE_FAMILIES.some(family => family === item.family))
      .map(item => [item.family, item.status])
  );
  const statuses = RELEVANCE_FAMILIES.map(family => c5Coverage.get(family));

  if (statuses.every(status => status === 'ASSESSED')) {
    return 'FULL';
  }
  if (statuses.every(status => status === undefined || status === 'UNAVAILABLE')) {
    return 'UNAVAILABLE';
  }
  return 'PARTIAL';
}

function assessConditionCoverage(
  assessment: CareerPlanetaryConditionAssessment | undefined
): CareerDashaSourceCoverageStatus {
  return assessment ?? 'UNAVAILABLE';
}

function assessExpressionCoverage(
  status: CareerDashaActivationDiagnosticTrace['levels'][number]['expressionAnalysisStatus']
): CareerDashaSourceCoverageStatus {
  switch (status) {
    case 'EXECUTED':
      return 'FULL';
    case 'PARTIAL':
      return 'PARTIAL';
    case 'FAILED':
    case 'UNAVAILABLE':
    case undefined:
      return 'UNAVAILABLE';
  }
}

export function assessCareerDashaPeriod(
  input: AssessCareerDashaPeriodInput
): CareerDashaPeriodAssessment {
  const linkageFamilyCoverage = Object.freeze(
    [...(input.linkageAssessment?.familyCoverage ?? [])]
      .map(item => Object.freeze({ ...item }))
  );
  const familyCoverage = input.linkageAssessment?.familyCoverage ?? [];
  const sourceCoverage: CareerDashaAssessmentSourceCoverage = Object.freeze({
    relevance: assessRelevanceCoverage(familyCoverage),
    condition: assessConditionCoverage(input.conditionAssessment),
    expression: assessExpressionCoverage(input.diagnosticTraceLevel?.expressionAnalysisStatus),
    linkage: input.linkageAssessment?.assessmentState ?? 'UNAVAILABLE'
  });
  const values = Object.values(sourceCoverage);
  const completeness = values.every(value => value === 'FULL')
    ? 'FULL'
    : values.every(value => value === 'UNAVAILABLE')
      ? 'UNAVAILABLE'
      : 'PARTIAL';
  const diagnostics = Object.freeze(Array.from(new Set([
    ...(input.activationDiagnostics ?? []),
    ...(input.diagnosticTraceLevel?.diagnostics ?? []),
    ...(input.linkageAssessment?.diagnostics ?? [])
  ])).sort((left, right) => left.localeCompare(right)));

  return Object.freeze({
    level: input.level,
    completeness,
    sourceCoverage,
    linkageFamilyCoverage,
    diagnostics
  });
}
