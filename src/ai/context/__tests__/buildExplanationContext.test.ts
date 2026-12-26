import { describe, it, expect } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { VAISHALI_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { mapMethodology } from '../../../product/analysis/productAnalysisMapper';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../../domain/wealth/WealthDomainInterpreterV2';
import { buildLifeAnalysis } from '../../../domain/synthesis';
import { buildProductAiContext } from '../aiContextFactory';
import { buildExplanationContext } from '../buildExplanationContext';
import { createAiRequest } from '../../api/createAiRequest';

function fixture() {
  const horoscope = calculateHoroscope(VAISHALI_BIRTH_DETAILS);
  const analysisContext = createAnalysisContext({ asOf: '2026-12-26T11:47:00+05:30', methodology: mapMethodology(VAISHALI_BIRTH_DETAILS) });
  const temporalState = resolveAnalysisTemporalState(horoscope, analysisContext);
  const career = interpretCareerV2(horoscope, { context: analysisContext, temporalState });
  const wealth = interpretWealthV2(horoscope, { context: analysisContext, temporalState });
  const lifeAnalysis = buildLifeAnalysis([career, wealth]);
  return {
    context: buildProductAiContext(horoscope, { domainInterpretations: [career, wealth], lifeAnalysis, temporalState }),
    // Test-only policy identifier; production callers must supply recorded policy metadata.
    options: { ruleVersion: analysisContext.rulesVersion, interpretationPolicyVersion: 'TEST_FIXTURE_POLICY' }
  };
}
let cached: ReturnType<typeof fixture> | undefined;
const golden = () => cached ?? (cached = fixture());

describe('AI-01 Vaishali explanation context', () => {
  it('preserves canonical C11, CW-05 and life analysis projections', () => {
    const { context, options } = golden();
    expect(context.career?.canonicalC11).toBeDefined();
    expect(context.wealth?.finalSynthesis).toBeDefined();
    expect(context.lifeAnalysis).toBeDefined();
    expect(buildExplanationContext(context, 'CAREER_ANALYSIS', options).canonicalConclusion).toEqual({ ...context.career?.canonicalC11, sourceModule: 'C11' });
    expect(buildExplanationContext(context, 'WEALTH_ANALYSIS', options).canonicalConclusion).toEqual({ ...context.wealth?.finalSynthesis, sourceModule: 'CW-05' });
    for (const task of ['CHART_SYNTHESIS', 'LIFE_ANALYSIS_EXPLANATION'] as const) {
      expect(buildExplanationContext(context, task, options).canonicalConclusion).toEqual({ ...context.lifeAnalysis, sourceModule: 'LIFE_ANALYSIS' });
    }
  });
  it('scopes findings, deduplicates occurrences, bounds supplemental evidence and preserves explicit relationship polarity', () => {
    const { context, options } = golden();
    for (const task of ['CAREER_ANALYSIS', 'WEALTH_ANALYSIS', 'CHART_SYNTHESIS'] as const) {
      const result = buildExplanationContext(context, task, { ...options, maxSupplementalEvidence: 5 });
      const ids = new Set(result.findings.map(f => f.id));
      expect(ids.size).toBe(result.findings.length);
      expect(result.findings.filter(f => f.kind === 'EVIDENCE' && f.evidence.priority !== 'PRIMARY').length).toBeLessThanOrEqual(5);
      if (task !== 'CHART_SYNTHESIS') expect(result.findings.every(f => f.owner === (task === 'CAREER_ANALYSIS' ? 'CAREER' : 'WEALTH'))).toBe(true);
      for (const edge of result.relationships) {
        const from = result.findings.find(f => f.id === edge.sourceFindingId);
        const to = result.findings.find(f => f.id === edge.targetFindingId);
        if (from?.kind !== 'EVIDENCE' || to?.kind !== 'ASSESSMENT') throw new Error('Dangling relationship');
        expect(from.owner).toBe(to.owner);
        expect(edge.evidenceId).toBe(from.evidence.id);
        expect(edge.type).toBe(from.evidence.effect === 'SUPPORT' ? 'SUPPORTS' : 'CHALLENGES');
        expect(['SUPPORT', 'CHALLENGE']).toContain(from.evidence.effect);
      }
      expect(buildExplanationContext(context, task, { ...options, maxSupplementalEvidence: 5 })).toEqual(result);
    }
    const original = buildExplanationContext(context, 'CHART_SYNTHESIS', options);
    expect(buildExplanationContext({ ...context, evidence: [...context.evidence, ...context.evidence] }, 'CHART_SYNTHESIS', options)).toEqual(original);
  });
  it('links life-theme occurrences only to their exact theme and diagnoses missing targets', () => {
    const { context, options } = golden();
    const evidence = [
      { id: 'LIFE_THEME:ALPHA:R1:statement::', source: 'LIFE_THEME' as const, effect: 'SUPPORT' as const, strength: 'STRONG' as const, statement: 'support', ruleId: 'R1' },
      { id: 'LIFE_THEME:BETA:R2:statement::', source: 'LIFE_THEME' as const, effect: 'CHALLENGE' as const, strength: 'STRONG' as const, statement: 'challenge', ruleId: 'R2' },
      { id: 'LIFE_THEME:MISSING:R3:statement::', source: 'LIFE_THEME' as const, effect: 'SUPPORT' as const, strength: 'STRONG' as const, statement: 'missing', ruleId: 'R3' }
    ];
    const result = buildExplanationContext({ ...context, evidence, lifeThemes: [{ theme: 'ALPHA', effect: 'SUPPORT', evidenceCount: 1 }, { theme: 'BETA', effect: 'CHALLENGE', evidenceCount: 1 }] }, 'CHART_SYNTHESIS', options);
    expect(result.relationships).toEqual(expect.arrayContaining([
      expect.objectContaining({ evidenceId: evidence[0].id, targetFindingId: 'finding:assessment:LIFE_THEME:ALPHA', type: 'SUPPORTS' }),
      expect.objectContaining({ evidenceId: evidence[1].id, targetFindingId: 'finding:assessment:LIFE_THEME:BETA', type: 'CHALLENGES' })
    ]));
    expect(result.relationships).toHaveLength(2);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'ASSESSMENT_LINK_UNRESOLVED', evidenceId: evidence[2].id }));
    expect(result.rules).toEqual(evidence.map(e => ({ ruleId: e.ruleId, findingIds: [`finding:evidence:${encodeURIComponent(e.id)}`] })));
    expect(result.constraints).toEqual({ authoritative: true, allowProviderAddedFindings: false, allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false });
  });
  it('uses explicit retained rule provenance and conservative missing-canonical assessments', () => {
    const { context, options } = golden();
    const result = buildExplanationContext(context, 'CAREER_ANALYSIS', options);
    for (const rule of result.rules) {
      expect(rule.findingIds.length).toBeGreaterThan(0);
      for (const id of rule.findingIds) {
        const finding = result.findings.find(f => f.id === id);
        expect(finding?.kind).toBe('EVIDENCE');
        if (finding?.kind === 'EVIDENCE') expect(finding.evidence.ruleId).toBe(rule.ruleId);
      }
    }
    for (const ruleId of context.career?.canonicalC11?.canonicalRuleIds ?? []) {
      expect(result.rules.some(r => r.ruleId === ruleId) || result.diagnostics.some(d => d.code === 'RULE_LINK_UNRESOLVED' && d.ruleId === ruleId)).toBe(true);
    }
    const missing = buildExplanationContext({ ...context, career: undefined }, 'CAREER_ANALYSIS', options);
    expect(missing.findings).toContainEqual(expect.objectContaining({ kind: 'ASSESSMENT', owner: 'CAREER', assessmentStatus: 'UNAVAILABLE' }));
    expect(missing.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_CANONICAL_CONCLUSION', detail: expect.stringContaining('context.career.canonicalC11') }));
  });
  it('deep-freezes result and adds it only to opted-in requests', () => {
    const { context, options } = golden();
    const result = buildExplanationContext(context, 'CAREER_ANALYSIS', options);
    function assertFrozen(value: unknown): void {
      if (value !== null && typeof value === 'object') {
        expect(Object.isFrozen(value)).toBe(true);
        Object.values(value).forEach(assertFrozen);
      }
    }
    assertFrozen(result);
    expect(createAiRequest('CAREER_ANALYSIS', context)).not.toHaveProperty('explanationContext');
    expect(createAiRequest('CAREER_ANALYSIS', context, 'STRUCTURED', 'test', undefined, undefined, result).explanationContext).toBe(result);
  });
  it('diagnoses unavailable conclusions and rejects missing version provenance', () => {
    const { context, options } = golden();
    for (const task of ['DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS', 'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY'] as const) {
      const result = buildExplanationContext(context, task, options);
      expect(result.canonicalConclusion).toBeNull();
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_CANONICAL_CONCLUSION', detail: expect.stringContaining(task) }));
    }
    expect(buildExplanationContext({ ...context, career: undefined }, 'CAREER_ANALYSIS', options).canonicalConclusion).toBeNull();
    expect(() => buildExplanationContext(context, 'CAREER_ANALYSIS', { ...options, ruleVersion: '' })).toThrow(/ruleVersion/);
    expect(() => buildExplanationContext(context, 'CAREER_ANALYSIS', { ...options, interpretationPolicyVersion: '' })).toThrow(/interpretationPolicyVersion/);
  });
});
