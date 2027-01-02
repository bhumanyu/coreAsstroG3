import { describe, expect, it } from 'vitest';
import { VAISHALI_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import { createProductAnalysisService } from '../productAnalysisService';
import { groupProfessionCandidates } from '../careerProfessionPresentation';

describe('CAREER-FIX-04 B04 production acceptance', () => {
  it('groups family rows without losing distinct source records or mixed D10 states', () => {
    const a = { candidateId: 'a', domain: 'SERVICE', family: 'PUBLIC_SERVICE', d10Status: 'QUALIFIED' };
    const b = { candidateId: 'b', domain: 'SERVICE', family: 'PUBLIC_SERVICE', d10Status: 'CONFLICTED' };
    expect(groupProfessionCandidates([b, a])).toEqual([{
      key: JSON.stringify(['SERVICE', 'PUBLIC_SERVICE']), domain: 'SERVICE', family: 'PUBLIC_SERVICE', members: [a, b]
    }]);
    expect(groupProfessionCandidates([a, { ...b, domain: 'OTHER' }])).toHaveLength(2);
  });

  it('keeps canonical C8 expressions, withholds unsupported sector claims and preserves the mixed gate', async () => {
    const run = await createProductAnalysisService().analyzeRun(VAISHALI_BIRTH_DETAILS, {
      asOf: '2026-01-01T00:00:00.000Z', includeAiExplanation: false, includeSelectedPeriodAiExplanation: false
    });
    const conclusion = run.snapshot.pipelineState?.career?.conclusionData as CareerConclusionData | undefined;
    const c8 = conclusion?.internalArtifacts?.canonicalExpressionAnalysis;
    const b04 = conclusion?.careerProfessionAnalysis;
    if (!c8 || !b04 || !b04.stageCounts) throw new Error('Missing canonical career artifacts');
    expect(c8.expressions.map(row => row.expressionType).sort()).toEqual([
      'FOREIGN_WORK_EXPRESSION',
      'INSTITUTIONAL_WORK_EXPRESSION',
      'ISOLATED_WORK_EXPRESSION',
      'REMOTE_WORK_EXPRESSION'
    ]);
    expect(b04.candidates.map(row => row.family)).toEqual([
      'INTERNATIONAL_BUSINESS',
      'DISTRIBUTED_TEAMWORK'
    ]);
    expect(b04.unresolvedExpressionTypes).toEqual([
      'INSTITUTIONAL_WORK_EXPRESSION',
      'ISOLATED_WORK_EXPRESSION'
    ]);
    expect(b04.stageCounts).toMatchObject({
      inputExpressions: 4, examinedExpressions: 4, generatedCandidates: 2, d10ProcessedCandidates: 2,
      retainedCandidates: 2, d10QualifiedCandidates: 0, rankingEligibleCandidates: 2,
      promotedCandidates: 0, rankedUniqueFamilies: 0
    });
    expect(conclusion?.canonicalCareerFinalSynthesis?.natalDirection).toBe('MIXED');
    expect(b04.ranking?.diagnostics).toContain('D1_NATAL_PROMISE_MIXED_CONTESTED');
    expect(b04.ranking?.rankedCandidates).toEqual([]);
    expect(b04.candidates[0].rankingAssessment).toMatchObject({ eligible: true, promoted: false });
  }, 30000);
});
