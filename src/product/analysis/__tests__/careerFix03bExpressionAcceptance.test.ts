import { describe, expect, it } from 'vitest';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import { VAISHALI_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createProductAnalysisService } from '../productAnalysisService';
import { buildCareerProfessionAnalysis } from '../../../domain/career/careerProfession/careerProfessionEngine';
import { groupCareerExpressionPresentation } from '../careerExpressionPresentation';

describe('CAREER-FIX-03B production acceptance (remote AI disabled)', () => {
  it('groups semantic rows while retaining distinct source identities and mixed statuses', () => {
    const rows = [
      { expressionId: 'ID_B', expressionType: 'RESEARCH_WORK', qualificationStatus: 'UNRESOLVED' as const },
      { expressionId: 'ID_A', expressionType: 'RESEARCH_WORK', qualificationStatus: 'CANDIDATE' as const }
    ];
    const expected = [{ expressionType: 'RESEARCH_WORK', expressionIds: ['ID_A', 'ID_B'],
      qualificationStatuses: ['CANDIDATE', 'UNRESOLVED'],
      qualificationCounts: [{ status: 'CANDIDATE', occurrenceCount: 1 }, { status: 'UNRESOLVED', occurrenceCount: 1 }] }];
    expect(groupCareerExpressionPresentation(rows)).toEqual(expected);
    expect(groupCareerExpressionPresentation([...rows].reverse())).toEqual(expected);
    expect(groupCareerExpressionPresentation([...rows, rows[0]])).toEqual(expected);
  });

  it('reuses actual production C8 source inventory and keeps B04/P4 candidate qualification separate', async () => {
    const run = await createProductAnalysisService().analyzeRun(VAISHALI_BIRTH_DETAILS, {
      asOf: '2026-01-01T00:00:00.000Z', includeAiExplanation: false, includeSelectedPeriodAiExplanation: false
    });
    const career = run.snapshot.pipelineState?.career;
    const conclusion = career?.conclusionData as CareerConclusionData | undefined;
    const artifacts = conclusion?.internalArtifacts;
    const c8 = artifacts?.canonicalExpressionAnalysis;
    if (!career || !conclusion || !artifacts || !artifacts.mechanismCandidates || !c8 || !c8.intelligence) throw new Error('Missing production C8 intelligence');
    expect(c8.expressions.length).toBeGreaterThan(0);
    expect(c8.intelligence.qualificationAvailability).toBe('UNAVAILABLE');
    const sources = new Map(artifacts.mechanismCandidates.map(item => [item.candidateId, item]));
    for (const expression of c8.expressions) {
      expect(expression.qualificationStatus).toBe('CANDIDATE');
      for (const row of expression.evidence) {
        const source = sources.get(row.sourceMechanismId);
        expect(source).toBeDefined();
        expect(row.sourceEvidenceIds.every(id => source!.evidence.some(item => item.evidenceId === id))).toBe(true);
      }
    }
    expect(conclusion.careerIntegratedInterpretation?.expression).toBe(c8);
    expect(conclusion.careerIntegratedInterpretation?.claims.filter(claim =>
      claim.kind === 'EXPRESSION' && claim.status === 'ESTABLISHED')).toEqual([]);
    // Canonical unresolved records are diagnostic-only even if raw evidence IDs are present.
    const unresolved = c8.expressions.map(item => ({ ...item,
      qualificationStatus: 'UNRESOLVED' as const, direction: 'UNAVAILABLE' as const,
      strength: 'UNAVAILABLE' as const, qualification: { qualificationStatus: 'UNRESOLVED' as const, ruleIds: [] }
    }));
    const b04 = buildCareerProfessionAnalysis({
      expressions: { ...c8, expressions: unresolved },
      mechanisms: artifacts.mechanismCandidates,
      careerD10CanonicalAnalysis: artifacts.canonicalD10Analysis,
      domainEvidence: career.evidence,
      natalPromiseDirection: conclusion.canonicalCareerFinalSynthesis?.natalDirection
    });
    expect(b04.candidates.filter(item => item.basis === 'EXPRESSION')).toEqual([]);
    expect(b04.stageCounts?.inputExpressions).toBe(c8.expressions.length);
  }, 30000);
});
