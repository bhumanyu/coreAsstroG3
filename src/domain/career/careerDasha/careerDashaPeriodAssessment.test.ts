import { Planet } from '../../../types';
import type {
  CareerDashaActivationDiagnosticTrace,
  CareerDashaActivationLevel
} from './careerDashaActivationTypes';
import type { CareerPlanetaryConditionAssessment } from '../careerPlanetaryCondition';
import type {
  CareerDashaLinkageAssessment,
  CareerLinkageEvidenceFamily,
  CareerLinkageFamilyCoverage
} from './careerDashaLinkageTypes';
import {
  assessCareerDashaPeriod,
  type CareerDashaAssessmentCompleteness
} from './careerDashaPeriodAssessment';

const relevanceFamilies: readonly CareerLinkageEvidenceFamily[] = Object.freeze([
  'C5_LORDSHIP',
  'C5_OCCUPANCY',
  'C5_QUALIFIED_ASPECT',
  'C5_YOGA',
  'C5_NATURAL_KARAKA'
]);

function makeCoverage(
  status: CareerLinkageFamilyCoverage['status']
): readonly CareerLinkageFamilyCoverage[] {
  return Object.freeze(relevanceFamilies.map(family => Object.freeze({ family, status })));
}

function makeLinkageAssessment(
  assessmentState: 'FULL' | 'PARTIAL' | 'UNAVAILABLE',
  familyCoverage: readonly CareerLinkageFamilyCoverage[] = makeCoverage('ASSESSED'),
  level: CareerDashaActivationLevel = 'MD'
): CareerDashaLinkageAssessment {
  const base = {
    level,
    planet: Planet.SATURN,
    evidence: Object.freeze([]),
    supportingEvidence: Object.freeze([]),
    challengingEvidence: Object.freeze([]),
    contextEvidence: Object.freeze([]),
    familyCoverage,
    diagnostics: Object.freeze([])
  };
  return assessmentState === 'UNAVAILABLE'
    ? Object.freeze({ ...base, status: 'NOT_ASSESSED', assessmentState })
    : Object.freeze({ ...base, status: 'LINKED', assessmentState });
}

function makeTraceLevel(
  level: CareerDashaActivationLevel,
  expressionAnalysisStatus: CareerDashaActivationDiagnosticTrace['levels'][number]['expressionAnalysisStatus']
): CareerDashaActivationDiagnosticTrace['levels'][number] {
  return Object.freeze({
    level,
    contextResolved: true,
    expressionAnalysisStatus,
    direction: 'SUPPORT',
    effect: 'ACTIVATES'
  });
}

describe('assessCareerDashaPeriod', () => {
  it('returns FULL only when every source is fully covered', () => {
    const result = assessCareerDashaPeriod({
      level: 'MD',
      conditionAssessment: 'FULL',
      diagnosticTraceLevel: makeTraceLevel('MD', 'EXECUTED'),
      linkageAssessment: makeLinkageAssessment('FULL')
    });

    expect(result).toMatchObject({
      level: 'MD',
      completeness: 'FULL',
      sourceCoverage: {
        relevance: 'FULL',
        condition: 'FULL',
        expression: 'FULL',
        linkage: 'FULL'
      }
    });
  });

  it('returns PARTIAL for mixed source coverage', () => {
    const familyCoverage = makeCoverage('ASSESSED').map((item, index) =>
      Object.freeze(index === 0 ? { ...item, status: 'UNAVAILABLE' as const } : item)
    );
    const result = assessCareerDashaPeriod({
      level: 'AD',
      conditionAssessment: 'FULL',
      diagnosticTraceLevel: makeTraceLevel('AD', 'PARTIAL'),
      linkageAssessment: makeLinkageAssessment('PARTIAL', familyCoverage)
    });

    expect(result.completeness).toBe('PARTIAL');
    expect(result.sourceCoverage).toEqual({
      relevance: 'PARTIAL',
      condition: 'FULL',
      expression: 'PARTIAL',
      linkage: 'PARTIAL'
    });
  });

  it('treats a single inconsistent C5 family as PARTIAL relevance coverage', () => {
    const familyCoverage = makeCoverage('ASSESSED').map((item, index) =>
      Object.freeze(index === 0 ? { ...item, status: 'INCONSISTENT' as const } : item)
    );
    const result = assessCareerDashaPeriod({
      level: 'AD',
      conditionAssessment: 'FULL',
      diagnosticTraceLevel: makeTraceLevel('AD', 'EXECUTED'),
      linkageAssessment: makeLinkageAssessment('FULL', familyCoverage)
    });

    expect(result.sourceCoverage.relevance).toBe('PARTIAL');
    expect(result.completeness).toBe('PARTIAL');
  });

  it('returns UNAVAILABLE when every source is unavailable', () => {
    const result = assessCareerDashaPeriod({
      level: 'PD',
      conditionAssessment: 'UNAVAILABLE',
      diagnosticTraceLevel: makeTraceLevel('PD', 'UNAVAILABLE'),
      linkageAssessment: makeLinkageAssessment('UNAVAILABLE', makeCoverage('UNAVAILABLE'))
    });

    expect(result.completeness).toBe('UNAVAILABLE');
    expect(Object.values(result.sourceCoverage)).toEqual([
      'UNAVAILABLE',
      'UNAVAILABLE',
      'UNAVAILABLE',
      'UNAVAILABLE'
    ]);
  });

  it('fails closed when source inputs or required C5 families are missing', () => {
    const noSources = assessCareerDashaPeriod({ level: 'MD' });
    const partialC5 = assessCareerDashaPeriod({
      level: 'MD',
      conditionAssessment: 'FULL',
      diagnosticTraceLevel: makeTraceLevel('MD', 'EXECUTED'),
      linkageAssessment: makeLinkageAssessment('FULL', [
        Object.freeze({ family: 'C5_LORDSHIP', status: 'ASSESSED' })
      ])
    });

    expect(noSources.completeness).toBe('UNAVAILABLE');
    expect(noSources.sourceCoverage.relevance).toBe('UNAVAILABLE');
    expect(partialC5.sourceCoverage.relevance).toBe('PARTIAL');
    expect(partialC5.completeness).toBe('PARTIAL');
  });

  it('treats conflicting duplicate C5 family entries as inconsistent and partial', () => {
    const familyCoverage = [
      ...makeCoverage('ASSESSED'),
      Object.freeze({ family: 'C5_LORDSHIP' as const, status: 'UNAVAILABLE' as const })
    ];
    const result = assessCareerDashaPeriod({
      level: 'MD',
      conditionAssessment: 'FULL',
      diagnosticTraceLevel: makeTraceLevel('MD', 'EXECUTED'),
      linkageAssessment: makeLinkageAssessment('FULL', familyCoverage)
    });

    expect(result.sourceCoverage.relevance).toBe('PARTIAL');
    expect(result.completeness).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_ASSESSMENT_FAMILY_COVERAGE_CONFLICT');
  });

  it('maps malformed condition and linkage statuses to UNAVAILABLE with diagnostics', () => {
    const linkageAssessment = Object.freeze({
      ...makeLinkageAssessment('FULL'),
      assessmentState: 'BROKEN'
    }) as unknown as CareerDashaLinkageAssessment;
    const result = assessCareerDashaPeriod({
      level: 'MD',
      conditionAssessment: 'BROKEN' as CareerPlanetaryConditionAssessment,
      diagnosticTraceLevel: makeTraceLevel('MD', 'EXECUTED'),
      linkageAssessment
    });

    expect(result.sourceCoverage.condition).toBe('UNAVAILABLE');
    expect(result.sourceCoverage.linkage).toBe('UNAVAILABLE');
    expect(result.diagnostics).toEqual(expect.arrayContaining([
      'CAREER_ASSESSMENT_CONDITION_STATUS_INVALID',
      'CAREER_ASSESSMENT_LINKAGE_STATUS_INVALID'
    ]));
  });

  it.each(
    (['MD', 'AD', 'PD'] as const).flatMap(level =>
      (['FULL', 'PARTIAL', 'UNAVAILABLE'] as const).map(completeness => [level, completeness] as const)
    )
  )('assesses %s independently as %s', (level, expected) => {
    const status = expected as CareerDashaAssessmentCompleteness;
    const familyStatus: CareerLinkageFamilyCoverage['status'] =
      status === 'FULL' ? 'ASSESSED' : status === 'PARTIAL' ? 'INCONSISTENT' : 'UNAVAILABLE';
    const result = assessCareerDashaPeriod({
      level,
      conditionAssessment: status,
      diagnosticTraceLevel: makeTraceLevel(
        level,
        status === 'FULL' ? 'EXECUTED' : status === 'PARTIAL' ? 'PARTIAL' : 'FAILED'
      ),
      linkageAssessment: makeLinkageAssessment(
        status,
        makeCoverage(familyStatus),
        level
      )
    });

    expect(result.level).toBe(level);
    expect(result.completeness).toBe(expected);
  });

  it('deduplicates diagnostics deterministically and deeply freezes the result', () => {
    const diagnosticTraceLevel = Object.freeze({
      ...makeTraceLevel('MD', 'PARTIAL'),
      diagnostics: Object.freeze([
        'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE',
        'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE'
      ] as const)
    });
    const linkageAssessment = Object.freeze({
      ...makeLinkageAssessment('PARTIAL'),
      diagnostics: Object.freeze([
        'CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE',
        'CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE'
      ] as const)
    });
    const result = assessCareerDashaPeriod({
      level: 'MD',
      conditionAssessment: 'PARTIAL',
      diagnosticTraceLevel,
      linkageAssessment
    });

    expect(result.diagnostics).toEqual([
      'C9_PROVENANCE_INCOMPLETE_UPSTREAM_IDS_UNAVAILABLE',
      'CAREER_LINKAGE_C5_SOURCE_UNAVAILABLE'
    ].sort());
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.sourceCoverage)).toBe(true);
    expect(Object.isFrozen(result.linkageFamilyCoverage)).toBe(true);
    expect(result.linkageFamilyCoverage.every(Object.isFrozen)).toBe(true);
    expect(Object.isFrozen(result.diagnostics)).toBe(true);
  });
});
