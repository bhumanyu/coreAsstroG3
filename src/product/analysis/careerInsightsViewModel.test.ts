import { describe, it, expect } from 'vitest';
import { selectCareerInsightsViewModel, classifyEvidenceFamily } from './careerInsightsViewModel';
import { selectCareerViewModel } from './careerViewModel';
import { createProductAnalysis } from './__tests__/testHelpers';
import { makePhase5bAnalyticalAxes } from './__tests__/careerPhase5bFixture';
import type { ProductAnalysis, ProductDashaPeriod, ProductEvidence } from './productAnalysisTypes';

function evidence(
  id: string,
  source: string,
  direction: ProductEvidence['direction'] = 'SUPPORT',
  role: ProductEvidence['role'] = 'PRIMARY'
): ProductEvidence {
  return {
    id,
    title: `Title ${id}`,
    statement: `Statement ${id}`,
    direction,
    role,
    source
  };
}

function period(
  level: 'MD' | 'AD' | 'PD',
  evidenceIds: readonly string[],
  conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | string
): ProductDashaPeriod {
  return {
    level,
    planet: 'Jupiter',
    role: 'PRIMARY',
    direction: 'SUPPORT',
    effect: 'ACTIVATES',
    evidenceIds,
    statement: `${level} period.`,
    ...(conditionAssessment !== undefined
      ? { conditionAssessment: conditionAssessment as 'FULL' | 'PARTIAL' | 'UNAVAILABLE' }
      : {})
  };
}

function analysisWith(
  items: readonly ProductEvidence[],
  periods: readonly ProductDashaPeriod[] = []
): ProductAnalysis {
  const base = createProductAnalysis();
  return createProductAnalysis({
    career: {
      ...base.career,
      evidence: [...items],
      activation: {
        ...base.career.activation,
        dasha: {
          ...base.career.activation.dasha,
          periods: [...periods]
        }
      }
    }
  });
}

function insights(analysis: ProductAnalysis) {
  return selectCareerInsightsViewModel(analysis, selectCareerViewModel(analysis));
}

describe('classifyEvidenceFamily', () => {
  it('maps verified ordinary literals', () => {
    expect(classifyEvidenceFamily('C4_STRUCTURAL_REASONING')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C8')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C10_D10')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C11')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B01-AXIS-PROJECTION-v1')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B02-OUTCOME-QUALIFICATION-01')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B05-DUAL-POTENTIAL-v1')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B06-EVENT-SPECIFIC-TIMELINE-v1')).toBe('ORDINARY');
  });

  it('maps C9 period-condition and B04 participant literals', () => {
    expect(classifyEvidenceFamily('C9_DASHA')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('CAREER_C9_DASHA_RESULT')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('c9_dasha')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('B04')).toBe('B04_PARTICIPANT');
    expect(classifyEvidenceFamily('B04-PROFESSION-RANKING-v1')).toBe('B04_PARTICIPANT');
  });

  it('fails closed on unknown, empty and stage-token-only sources', () => {
    expect(classifyEvidenceFamily('CAREER_ENGINE')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('D1')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('D10')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('DASHA')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('USER_REPORTED')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('C9_DASHA_EXTRA')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily(undefined)).toBe('UNKNOWN');
  });
});

describe('selectCareerInsightsViewModel evidence eligibility', () => {
  it('suppresses evidence whose occurrence id has an identity conflict', () => {
    const base = createProductAnalysis();
    const conflicted = evidence('ev_conflict', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        evidence: [
          conflicted,
          { ...conflicted, direction: 'CHALLENGE' as const }
        ]
      }
    });

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
    expect(model.challenges).toHaveLength(0);
  });

  it('does not treat ordinary evidence as condition-dependent even when period-linked', () => {
    const ordinary = evidence('ev_ordinary', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const analysis = analysisWith([ordinary], [
      period('MD', ['ev_ordinary']) // no conditionAssessment at all
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(1);
    expect(model.strengths[0].eligibility).toBe('DISPLAYABLE');
  });

  it('suppresses unknown-family evidence regardless of period linkage', () => {
    const unknown = evidence('ev_unknown', 'CAREER_ENGINE', 'SUPPORT');
    const analysis = analysisWith([unknown], [
      period('MD', ['ev_unknown'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
    expect(model.challenges).toHaveLength(0);
  });

  it('suppresses B04 participant evidence without verified participant linkage', () => {
    const participant = evidence('ev_b04', 'B04-PROFESSION-RANKING-v1', 'CHALLENGE');
    const analysis = analysisWith([participant], [
      period('MD', ['ev_b04'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.challenges).toHaveLength(0);
  });

  it('marks C9 evidence DISPLAYABLE only when every linked period is FULL', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'FULL'),
      period('AD', ['ev_c9'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(1);
    expect(model.strengths[0].eligibility).toBe('DISPLAYABLE');
  });

  it('marks C9 evidence PARTIAL when any linked period is PARTIAL', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'CHALLENGE');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'FULL'),
      period('AD', ['ev_c9'], 'PARTIAL')
    ]);

    const model = insights(analysis);
    expect(model.challenges).toHaveLength(1);
    expect(model.challenges[0].eligibility).toBe('PARTIAL');
  });

  it.each([
    ['UNAVAILABLE', 'UNAVAILABLE'],
    ['missing', undefined],
    ['malformed', 'BOGUS']
  ])('suppresses C9 evidence when the linked assessment is %s', (_label, assessment) => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], assessment)
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
  });

  it('suppresses C9 evidence with no verified period linkage', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_other'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
  });

  it('applies the most restrictive assessment across multiple linked periods', () => {
    const c9 = evidence('ev_c9', 'CAREER_C9_DASHA_RESULT', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'PARTIAL'),
      period('AD', ['ev_c9'], 'UNAVAILABLE'),
      period('PD', ['ev_c9'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
  });

  it('excludes non-SUPPORT/CHALLENGE directions from both sections', () => {
    const mixed = evidence('ev_mixed', 'C4_STRUCTURAL_REASONING', 'MIXED');
    const neutral = evidence('ev_neutral', 'C4_STRUCTURAL_REASONING', 'NEUTRAL');
    const analysis = analysisWith([mixed, neutral]);

    const model = insights(analysis);
    expect(model.strengths).toHaveLength(0);
    expect(model.challenges).toHaveLength(0);
  });

  it('keeps B01 risk as a separate aggregate, not an evidence occurrence', () => {
    const support = evidence('ev_support', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const base = analysisWith([support]);
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        analyticalAxes: makePhase5bAnalyticalAxes()
      }
    });

    const model = insights(analysis);
    expect(model.riskAssessment).toBe('NO_ADVERSE_EVIDENCE_IN_AVAILABLE_SOURCES');
    expect(model.strengths).toHaveLength(1);
    expect(model.challenges).toHaveLength(0);
  });
});
