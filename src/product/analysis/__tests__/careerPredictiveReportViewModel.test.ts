import { describe, expect, it } from 'vitest';
import { createProductAnalysis } from './testHelpers';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerPredictiveReportViewModel } from '../careerPredictiveReportViewModel';

describe('career predictive report projection (PR-9)', () => {
  it('projects conclusions with source-layer provenance and preserves B04/B05 separation', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        synthesis: { ...base.career.synthesis, confidence: 'LOW' as const },
        profession: {
          available: true,
          status: 'COMPLETE' as const,
          candidates: [{
            candidateId: 'profession-1',
            domain: 'TECHNOLOGY',
            family: 'Software Engineering',
            basis: 'EXPRESSION_PATTERN',
            expressionTypes: [],
            mechanismTypes: [],
            patternIds: [],
            d10Status: 'QUALIFIED',
            evidenceOccurrenceIds: [],
            semanticIdentityKeys: [],
            rootIdentityKeys: [],
            evidence: [],
            domainEvidenceIds: [],
            relatedEvidenceIds: [],
            ruleId: 'B04-TEST'
          }],
          unresolvedExpressionTypes: [],
          mappedTypes: [],
          missingInputs: [],
          diagnostics: [],
          d10Status: 'QUALIFIED',
          ranking: { policyVersion: 'B04-PROFESSION-RANKING-v1' as const, status: 'AVAILABLE' as const, rankedCandidates: [], diagnostics: [] }
        },
        pathwayPotential: {
          status: 'AVAILABLE' as const,
          statement: 'Explicit employment and independent candidates are compared.',
          employmentCandidates: [],
          independentCandidates: [],
          diagnostics: []
        } as never
      }
    };
    const vm = selectCareerViewModel(analysis);
    const report = selectCareerPredictiveReportViewModel(analysis, vm);

    expect(report.outlook.provenance).toMatchObject({ sourceLayer: 'C11', productAnalysisPath: 'career.synthesis' });
    expect(report.outlook.confidence).toBe('LOW');
    expect(report.outlook.confidenceProvenance.sourceLayer).toBe('C11');
    expect(report.promise.provenance.sourceLayer).toBe('C4-C8 + C11');
    expect(report.development.professionFamilies).toMatchObject([{ family: 'Software Engineering', basis: 'EXPRESSION_PATTERN', d10Status: 'QUALIFIED', ruleId: 'B04-TEST' }]);
    expect(report.development.provenance.sourceLayer).toBe('B04');
    expect(report.development.pathwayProvenance?.sourceLayer).toBe('B05');
    expect(report.periods.provenance.sourceLayer).toBe('C9');
    expect(report.events.provenance.sourceLayer).toBe('B06');
    expect(report.factors.provenance.productAnalysisPath).toBe('career.evidence');
    expect(report.limitations.provenance.productAnalysisPath).toBe('career + warnings');
  });

  it('renders an explicit no-career-activation state only for the canonical DOES_NOT_ACTIVATE effect', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'NEUTRAL' as const,
              effect: 'DOES_NOT_ACTIVATE' as const,
              evidenceIds: [],
              start: '2026-01-01',
              end: '2027-01-01'
            }]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('NO_CAREER_ACTIVATION');
    expect(report.periods.items[0].isCurrent).toBe(true);
  });

  it('does not turn empty evidence or insufficient data into no activation', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'SUPPORT' as const,
              effect: 'UNKNOWN' as const,
              evidenceIds: []
            }]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('UNKNOWN');
  });

  it('marks CHALLENGING only on an explicit C9 challenge effect, not on direction alone', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'SUPPORT' as const,
              effect: 'CONTRADICTS' as const,
              evidenceIds: []
            }]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('CHALLENGING');
  });

  it('preserves UNKNOWN when direction is CHALLENGE but the C9 effect is UNKNOWN', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'CHALLENGE' as const,
              effect: 'UNKNOWN' as const,
              evidenceIds: []
            }]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('UNKNOWN');
  });

  it('preserves UNAVAILABLE when direction is CHALLENGE but the C9 effect is UNAVAILABLE', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'CHALLENGE' as const,
              effect: 'UNAVAILABLE' as const,
              evidenceIds: []
            }]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('UNAVAILABLE');
  });

  it('preserves UNKNOWN when direction is CHALLENGE and no C9 effect is supplied', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: {
            ...base.career.activation.dasha,
            periods: [{
              level: 'AD' as const,
              planet: 'Saturn',
              role: 'MODIFIER' as const,
              direction: 'CHALLENGE' as const,
              evidenceIds: []
            } as never]
          }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items[0].activation).toBe('UNKNOWN');
  });

  it('reports promise provenance as C4-C8 only when C11 synthesis is absent', () => {
    const base = createProductAnalysis();
    const analysis = {
      ...base,
      career: {
        ...base.career,
        synthesis: undefined
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.promise.statement).toBeTruthy();
    expect(report.promise.provenance).toEqual({
      sourceLayer: 'C4-C8',
      productAnalysisPath: 'career.promise'
    });
  });

  it('retains every canonical MD/AD/PD period and does not invent period dates', () => {
    const analysis = createProductAnalysis();
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items.map(period => period.level)).toEqual(['MD', 'AD', 'PD']);
    expect(report.periods.items.every(period => period.start === undefined && period.end === undefined)).toBe(true);
  });


  it('copies canonical MD/AD/PD timestamps verbatim without recalculating boundaries', () => {
    const base = createProductAnalysis();
    const canonicalPeriods = [
      { level: 'MD' as const, planet: 'Jupiter', role: 'PRIMARY' as const, direction: 'NEUTRAL' as const, effect: 'DOES_NOT_ACTIVATE' as const, evidenceIds: [], start: '2021-07-23T23:45:01.237Z', end: '2037-07-23T23:45:01.237Z' },
      { level: 'AD' as const, planet: 'Mercury', role: 'MODIFIER' as const, direction: 'NEUTRAL' as const, effect: 'DOES_NOT_ACTIVATE' as const, evidenceIds: [], start: '2026-03-24T11:45:01.237Z', end: '2028-06-29T09:21:01.237Z' },
      { level: 'PD' as const, planet: 'Venus', role: 'REFINEMENT' as const, direction: 'NEUTRAL' as const, effect: 'DOES_NOT_ACTIVATE' as const, evidenceIds: [], start: '2026-09-06T01:40:13.237Z', end: '2027-01-22T01:16:13.237Z' }
    ];
    const analysis = {
      ...base,
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          dasha: { ...base.career.activation.dasha, periods: canonicalPeriods }
        }
      }
    };
    const report = selectCareerPredictiveReportViewModel(analysis, selectCareerViewModel(analysis));
    expect(report.periods.items.map(({ start, end }) => ({ start, end }))).toEqual(
      canonicalPeriods.map(({ start, end }) => ({ start, end }))
    );
  });


  it('uses half-open canonical Dasha intervals for current-period highlighting', () => {
    const base = createProductAnalysis();
    const period = {
      level: 'AD' as const,
      planet: 'Mercury',
      role: 'MODIFIER' as const,
      direction: 'NEUTRAL' as const,
      effect: 'DOES_NOT_ACTIVATE' as const,
      evidenceIds: [],
      start: '2026-01-01T00:00:00.000Z',
      end: '2026-02-01T00:00:00.000Z'
    };
    const atStart = {
      ...base,
      asOf: period.start,
      career: { ...base.career, activation: { ...base.career.activation, dasha: { ...base.career.activation.dasha, periods: [period] } } }
    };
    const atEnd = {
      ...base,
      asOf: period.end,
      career: { ...base.career, activation: { ...base.career.activation, dasha: { ...base.career.activation.dasha, periods: [period] } } }
    };
    expect(selectCareerPredictiveReportViewModel(atStart, selectCareerViewModel(atStart)).periods.items[0].isCurrent).toBe(true);
    expect(selectCareerPredictiveReportViewModel(atEnd, selectCareerViewModel(atEnd)).periods.items[0].isCurrent).toBe(false);
  });

  it('preserves the C11 conclusion headline and statement for the technical-details section', () => {
    const analysis = createProductAnalysis();
    const vm = selectCareerViewModel(analysis);
    const report = selectCareerPredictiveReportViewModel(analysis, vm);

    expect(report.outlook.conclusionHeadline).toBe(vm.conclusion.headline);
    expect(report.outlook.conclusionStatement).toBe(vm.conclusion.statement);
    // The status-generic outlook copy remains the customer-facing headline;
    // C11 wording is carried separately, not substituted into it.
    expect(report.outlook.headline).toBe('Supportive career outlook');
    expect(report.outlook.conclusionHeadline).not.toBe(report.outlook.headline);
  });

  it('keeps the report deterministic when AI state is unavailable', () => {
    const analysis = createProductAnalysis({ ai: { status: 'UNAVAILABLE' } as never });
    const vm = selectCareerViewModel(analysis);
    const report = selectCareerPredictiveReportViewModel(analysis, vm);
    expect(report.outlook.statement).toBe('The canonical Career synthesis is supportive overall. This describes the chart assessment; it is not a guarantee of a particular career event or outcome.');
    expect(report.outlook.statement).not.toContain('Unified vocational trajectory');
    expect(report.outlook.headline).toBe('Supportive career outlook');
    expect(report.outlook.provenance.sourceLayer).toBe('C11');
    expect(report.periods.hierarchyStatus).toBe(analysis.career.activation.dasha.currentActivation ?? 'UNKNOWN');
  });
});
