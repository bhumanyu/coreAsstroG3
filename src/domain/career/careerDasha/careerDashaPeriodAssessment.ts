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

const ASSESSMENT_STATUSES = ['FULL', 'PARTIAL', 'UNAVAILABLE'] as const;
const FAMILY_STATUSES = ['ASSESSED', 'INCONSISTENT', 'UNAVAILABLE'] as const;

interface CoverageAssessment {
  readonly status: CareerDashaSourceCoverageStatus;
  readonly diagnostics: readonly string[];
}

function isOneOf<T extends string>(
  value: unknown,
  values: readonly T[]
): value is T {
  return typeof value === 'string' && values.some(candidate => candidate === value);
}

function assessRelevanceCoverage(
  familyCoverage: readonly CareerLinkageFamilyCoverage[]
): CoverageAssessment {
  const diagnostics: string[] = [];
  const statuses = RELEVANCE_FAMILIES.map(family => {
    const entries = familyCoverage.filter(item => item.family === family);
    if (entries.length === 0) return undefined;

    const validStatuses = entries
      .map(item => item.status)
      .filter((status): status is CareerLinkageFamilyCoverage['status'] =>
        isOneOf(status, FAMILY_STATUSES)
      );
    if (validStatuses.length !== entries.length) {
      diagnostics.push('CAREER_ASSESSMENT_FAMILY_COVERAGE_STATUS_INVALID');
      return 'INCONSISTENT';
    }

    const uniqueStatuses = Array.from(new Set(validStatuses));
    if (uniqueStatuses.length > 1) {
      diagnostics.push('CAREER_ASSESSMENT_FAMILY_COVERAGE_CONFLICT');
      return 'INCONSISTENT';
    }
    return uniqueStatuses[0];
  });

  if (statuses.every(status => status === 'ASSESSED')) {
    return { status: 'FULL', diagnostics };
  }
  if (statuses.every(status => status === undefined || status === 'UNAVAILABLE')) {
    return { status: 'UNAVAILABLE', diagnostics };
  }
  return { status: 'PARTIAL', diagnostics };
}

function assessConditionCoverage(
  assessment: CareerPlanetaryConditionAssessment | undefined
): CoverageAssessment {
  if (assessment === undefined) {
    return { status: 'UNAVAILABLE', diagnostics: [] };
  }
  if (!isOneOf(assessment, ASSESSMENT_STATUSES)) {
    return {
      status: 'UNAVAILABLE',
      diagnostics: ['CAREER_ASSESSMENT_CONDITION_STATUS_INVALID']
    };
  }
  return { status: assessment, diagnostics: [] };
}

function assessExpressionCoverage(
  status: CareerDashaActivationDiagnosticTrace['levels'][number]['expressionAnalysisStatus']
): CoverageAssessment {
  switch (status) {
    case 'EXECUTED':
      return { status: 'FULL', diagnostics: [] };
    case 'PARTIAL':
      return { status: 'PARTIAL', diagnostics: [] };
    case 'FAILED':
    case 'UNAVAILABLE':
    case undefined:
      return { status: 'UNAVAILABLE', diagnostics: [] };
    default:
      return {
        status: 'UNAVAILABLE',
        diagnostics: ['CAREER_ASSESSMENT_EXPRESSION_STATUS_INVALID']
      };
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
  const relevance = assessRelevanceCoverage(familyCoverage);
  const condition = assessConditionCoverage(input.conditionAssessment);
  const expression = assessExpressionCoverage(input.diagnosticTraceLevel?.expressionAnalysisStatus);
  const linkageAssessmentState = input.linkageAssessment?.assessmentState;
  const linkage = linkageAssessmentState === undefined
    ? { status: 'UNAVAILABLE' as const, diagnostics: [] }
    : isOneOf(linkageAssessmentState, ASSESSMENT_STATUSES)
      ? { status: linkageAssessmentState, diagnostics: [] }
      : {
          status: 'UNAVAILABLE' as const,
          diagnostics: ['CAREER_ASSESSMENT_LINKAGE_STATUS_INVALID']
        };
  const sourceCoverage: CareerDashaAssessmentSourceCoverage = Object.freeze({
    relevance: relevance.status,
    condition: condition.status,
    expression: expression.status,
    linkage: linkage.status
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
    ...(input.linkageAssessment?.diagnostics ?? []),
    ...relevance.diagnostics,
    ...condition.diagnostics,
    ...expression.diagnostics,
    ...linkage.diagnostics
  ])).sort((left, right) => left.localeCompare(right)));

  return Object.freeze({
    level: input.level,
    completeness,
    sourceCoverage,
    linkageFamilyCoverage,
    diagnostics
  });
}
