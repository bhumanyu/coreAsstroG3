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
import { buildExplanationContext, InsufficientExplanationSelectionError } from '../buildExplanationContext';
import { buildSelectedExplanationContext } from '../../selection/buildSelectedExplanationContext';
import { createAiRequest } from '../../api/createAiRequest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';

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
  it('scopes findings, deduplicates occurrences and preserves explicit relationship polarity', () => {
    const { context, options } = golden();
    for (const task of ['CAREER_ANALYSIS', 'WEALTH_ANALYSIS', 'CHART_SYNTHESIS'] as const) {
      // maxSupplementalEvidence is intentionally ignored: the selector owns
      // retention. Selection-stage capacity, when supplied, bounds the graph.
      const result = buildExplanationContext(context, task, options);
      const ids = new Set(result.findings.map(f => f.id));
      expect(ids.size).toBe(result.findings.length);
      const bounded = buildSelectedExplanationContext(context, task, { ...options, capacity: { maxSelected: 10 } });
      expect(bounded.outcome).not.toBe('INSUFFICIENT');
      if (bounded.outcome === 'READY') {
        expect(bounded.selection.selectedIds.length).toBeLessThanOrEqual(10);
        expect(bounded.explanationContext.findings.length).toBeLessThanOrEqual(bounded.selection.selectedIds.length);
      }
      if (task !== 'CHART_SYNTHESIS') expect(result.findings.every(f => f.owner === (task === 'CAREER_ANALYSIS' ? 'CAREER' : 'WEALTH'))).toBe(true);
      for (const edge of result.relationships) {
        const from = result.findings.find(f => f.id === edge.sourceFindingId);
        const to = result.findings.find(f => f.id === edge.targetFindingId);
        if (from?.kind !== 'EVIDENCE' || to?.kind !== 'ASSESSMENT') throw new Error('Dangling relationship');
        expect(from.owner).toBe(to.owner);
        expect(to.assessmentStatus).not.toBe('UNAVAILABLE');
        expect(edge.evidenceId).toBe(from.evidence.id);
        expect(edge.type).toBe(from.evidence.effect === 'SUPPORT' ? 'SUPPORTS' : 'CHALLENGES');
        expect(['SUPPORT', 'CHALLENGE']).toContain(from.evidence.effect);
      }
      expect(buildExplanationContext(context, task, options)).toEqual(result);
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
      expect(result.rules.some(r => r.ruleId === ruleId) || result.diagnostics.some(d => (d.code === 'RULE_LINK_UNRESOLVED' || d.code === 'RULE_EVIDENCE_NOT_SELECTED' || d.code === 'SELECTION_RULE_OMITTED') && d.ruleId === ruleId)).toBe(true);
    }
    // CAREER_ANALYSIS without its canonical source now fails closed at
    // selection: INSUFFICIENT, no graph, facade throws.
    const insufficient = buildSelectedExplanationContext({ ...context, career: undefined }, 'CAREER_ANALYSIS', options);
    expect(insufficient.outcome).toBe('INSUFFICIENT');
    expect(insufficient.selection.diagnostics).toContainEqual(expect.objectContaining({ code: 'MISSING_REQUIRED_CANONICAL' }));
    expect(() => buildExplanationContext({ ...context, career: undefined }, 'CAREER_ANALYSIS', options))
      .toThrow(InsufficientExplanationSelectionError);
    // The conservative missing-canonical assessment semantics remain
    // observable on a canonical-free task: the CAREER domain fallback is
    // UNAVAILABLE, so polarized CAREER evidence yields no CAREER relationships.
    // Selection capacity is lifted so the assessment candidate is retained.
    const missingResult = buildSelectedExplanationContext({ ...context, career: undefined }, 'GENERAL_QUERY',
      { ...options, capacity: { maxSelected: 10000, maxCandidates: 10000 } });
    expect(missingResult.outcome).toBe('READY');
    if (missingResult.outcome !== 'READY') return;
    const missing = missingResult.explanationContext;
    expect(missing.findings).toContainEqual(expect.objectContaining({ kind: 'ASSESSMENT', owner: 'CAREER', assessmentStatus: 'UNAVAILABLE' }));
    const polarizedEvidence = missing.findings.filter(f => f.kind === 'EVIDENCE' && f.owner === 'CAREER' && (f.evidence.effect === 'SUPPORT' || f.evidence.effect === 'CHALLENGE'));
    expect(polarizedEvidence.length).toBeGreaterThan(0);
    expect(missing.relationships.filter(e => e.targetFindingId === 'finding:assessment:CAREER:domain')).toHaveLength(0);
    for (const finding of polarizedEvidence) {
      if (finding.kind !== 'EVIDENCE') throw new Error('Expected evidence finding');
      expect(missing.diagnostics).toContainEqual(expect.objectContaining({ code: 'ASSESSMENT_LINK_UNRESOLVED', evidenceId: finding.evidence.id }));
    }
  });
  it('distinguishes truncated rule evidence from absent rule provenance', () => {
    const { context, options } = golden();
    const career = context.career;
    if (!career?.canonicalC11) throw new Error('Expected golden C11');
    const domain = context.domainInterpretations?.find(d => d.domain === 'CAREER');
    if (!domain) throw new Error('Expected golden career interpretation');
    const selectedRule = 'TEST_RULE_WITH_EVIDENCE';
    const absentRule = 'TEST_RULE_WITHOUT_EVIDENCE';
    const unownedRule = 'TEST_RULE_OWNER_MISSING';
    const evidenceId = 'TEST_CAREER_RULE_OCCURRENCE';
    const unownedEvidenceId = 'TEST_CAREER_UNOWNED_OCCURRENCE';
    // Controlled derivative of the golden context: one owned supplemental occurrence and one unowned primary occurrence.
    const input = {
      ...context,
      career: { ...career, canonicalC11: { ...career.canonicalC11, canonicalRuleIds: [selectedRule, absentRule, unownedRule] } },
      domainInterpretations: [{ ...domain, evidenceOccurrenceIds: [evidenceId] }],
      evidence: [
        { id: evidenceId, source: 'CAREER' as const, effect: 'SUPPORT' as const, strength: 'STRONG' as const, statement: 'Test evidence', ruleId: selectedRule, priority: 'SECONDARY' as const },
        { id: unownedEvidenceId, source: 'CAREER' as const, effect: 'SUPPORT' as const, strength: 'STRONG' as const, statement: 'Unowned test evidence', ruleId: unownedRule, priority: 'PRIMARY' as const }
      ]
    };
    const retained = buildExplanationContext(input, 'CAREER_ANALYSIS', options);
    expect(retained.rules).toContainEqual({ ruleId: selectedRule, findingIds: [`finding:evidence:${encodeURIComponent(evidenceId)}`] });
    expect(retained.diagnostics.some(d => d.ruleId === selectedRule)).toBe(false);
    // Selector-owned retention: capacity, not maxSupplementalEvidence, decides
    // whether the rule's evidence finding survives. maxSelected=3 admits the
    // mandatory canonical plus the two FINDING candidates and omits the RULE.
    const truncated = buildSelectedExplanationContext(input, 'CAREER_ANALYSIS', { ...options, capacity: { maxSelected: 3 } });
    expect(truncated.outcome).toBe('READY');
    if (truncated.outcome !== 'READY') return;
    const truncatedGraph = truncated.explanationContext;
    expect(truncatedGraph.rules).toHaveLength(0);
    expect(truncatedGraph.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTION_RULE_OMITTED',
      ruleId: selectedRule,
      relatedEvidenceIds: [evidenceId]
    }));
    expect(truncatedGraph.diagnostics).toContainEqual(expect.objectContaining({ code: 'OWNER_MISSING', evidenceId: unownedEvidenceId }));
    expect(truncatedGraph.diagnostics).toContainEqual(expect.objectContaining({
      code: 'RULE_EVIDENCE_NOT_SELECTED',
      ruleId: unownedRule,
      exclusionReasons: ['OWNER_MISSING'],
      relatedEvidenceIds: [unownedEvidenceId]
    }));
    expect(truncatedGraph.diagnostics).toContainEqual(expect.objectContaining({ code: 'RULE_LINK_UNRESOLVED', ruleId: absentRule }));
    expect(truncatedGraph.diagnostics.some(d => d.code === 'RULE_LINK_UNRESOLVED' && d.ruleId === selectedRule)).toBe(false);
    expect(truncatedGraph.diagnostics.some(d => d.code === 'RULE_LINK_UNRESOLVED' && d.ruleId === unownedRule)).toBe(false);
    expect(truncatedGraph.diagnostics.some(d => d.code === 'RULE_EVIDENCE_NOT_SELECTED' && d.ruleId === absentRule)).toBe(false);
  });
  it('never authorizes selected-period RULE references as evidence', () => {
    const { context, options } = golden();
    const evidenceId = 'TEST_PERIOD_RULE_REFERENCE';
    const evidence = { id: evidenceId, source: 'CAREER' as const, effect: 'SUPPORT' as const, strength: 'STRONG' as const, statement: 'Test occurrence', priority: 'PRIMARY' as const };
    // Isolate the projection boundary with only the selected-period fields it consumes.
    const selectedPeriod = { evidence: [{ stage: 'CAREER', evidenceId, referenceKind: 'RULE', classification: 'SUPPORTING' }], availableEvidence: [evidence] } as unknown as NonNullable<typeof context.selectedPeriod>;
    const input = { ...context, evidence: [evidence], selectedPeriod };
    const result = buildExplanationContext(input, 'SELECTED_PERIOD_ANALYSIS', options);
    expect(result.findings).toContainEqual(expect.objectContaining({ kind: 'EVIDENCE', evidence: expect.objectContaining({ id: evidenceId }) }));
    expect(result.selectedPeriodReferences).toEqual([]);
    expect(result.relationships.some(e => e.evidenceId === evidenceId)).toBe(false);
    const valid = buildExplanationContext({ ...input, selectedPeriod: { ...selectedPeriod, evidence: [{ stage: 'CAREER', evidenceId, referenceKind: 'EVIDENCE', classification: 'SUPPORTING' }] } }, 'SELECTED_PERIOD_ANALYSIS', options);
    expect(valid.selectedPeriodReferences).toEqual([{ evidenceId, effect: 'SUPPORT' }]);
  });
  it('rejects selected-period references that bridge only via identityKey', () => {
    const { context, options } = golden();
    const evidenceId = 'TEST_PERIOD_IDENTITY_BRIDGE_OCCURRENCE';
    const identityKey = 'TEST_PERIOD_IDENTITY_BRIDGE_KEY';
    const evidence = { id: evidenceId, source: 'CAREER' as const, effect: 'UNKNOWN' as const, strength: 'STRONG' as const, statement: 'Test occurrence', priority: 'PRIMARY' as const, identityKey };
    // The reference matches the retained occurrence only through identityKey; its evidenceId names a different occurrence.
    const selectedPeriod = { evidence: [{ stage: 'CAREER', evidenceId: 'TEST_PERIOD_OTHER_OCCURRENCE', identityKey, referenceKind: 'EVIDENCE', classification: 'SUPPORTING' }], availableEvidence: [evidence] } as unknown as NonNullable<typeof context.selectedPeriod>;
    const result = buildExplanationContext({ ...context, evidence: [evidence], selectedPeriod }, 'SELECTED_PERIOD_ANALYSIS', options);
    expect(result.findings).toContainEqual(expect.objectContaining({ kind: 'EVIDENCE', evidence: expect.objectContaining({ id: evidenceId }) }));
    expect(result.selectedPeriodReferences).toEqual([]);
    expect(result.relationships.some(e => e.evidenceId === evidenceId)).toBe(false);
    expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', evidenceId }));
    const valid = buildExplanationContext({ ...context, evidence: [evidence], selectedPeriod: { ...selectedPeriod, evidence: [{ stage: 'CAREER', evidenceId, identityKey, referenceKind: 'EVIDENCE', classification: 'SUPPORTING' }] } }, 'SELECTED_PERIOD_ANALYSIS', options);
    expect(valid.selectedPeriodReferences).toEqual([{ evidenceId, effect: 'SUPPORT' }]);
    expect(valid.diagnostics.some(d => d.code === 'SELECTED_PERIOD_REFERENCE_MISMATCH')).toBe(false);
  });
  it('does not report DUPLICATE_EVIDENCE_CONFLICT for identical evidence with different key order, but still excludes genuine conflicts', () => {
    // Regression: the duplicate check must use canonical structural
    // comparison (stableEvidenceFingerprint), not insertion-order-sensitive
    // JSON.stringify. Same fields in a different key order are the SAME
    // occurrence duplicated; different values are a real conflict and must
    // still be excluded — never merged.
    const options = { ruleVersion: 'TEST_RULES', interpretationPolicyVersion: 'TEST_POLICY' };
    const first: AiEvidence = {
      id: 'ORDER-OCCURRENCE', source: 'CAREER', effect: 'SUPPORT',
      strength: 'STRONG', statement: 'same statement', ruleId: 'R1',
      identityKey: 'ORDER-KEY', priority: 'PRIMARY',
    };
    const reordered = {
      priority: 'PRIMARY', identityKey: 'ORDER-KEY', ruleId: 'R1',
      statement: 'same statement', strength: 'STRONG', effect: 'SUPPORT',
      source: 'CAREER', id: 'ORDER-OCCURRENCE',
    } as AiEvidence;
    const conflicting: AiEvidence = { ...first, strength: 'WEAK' };
    const makeContext = (items: readonly AiEvidence[]) => ({
      evidence: items,
      domainInterpretations: [{
        domain: 'CAREER',
        evidenceOccurrenceIds: ['ORDER-OCCURRENCE'],
        evidenceIdentityKeys: [],
        evidence: [],
        conclusion: { statement: 'Synthetic assessment' },
      }],
      lifeThemes: [],
      dasha: {},
    }) as unknown as AiContext;

    // GENERAL_QUERY requires no canonical conclusion, so the dedup/conflict
    // semantics stay observable without a canonical producer source.
    const reorderedResult = buildExplanationContext(makeContext([first, reordered]), 'GENERAL_QUERY', options);
    expect(reorderedResult.diagnostics.some(d => d.code === 'DUPLICATE_EVIDENCE_CONFLICT')).toBe(false);
    expect(reorderedResult.findings.filter(f => f.id === 'finding:evidence:ORDER-OCCURRENCE')).toHaveLength(1);

    const conflictResult = buildExplanationContext(makeContext([first, conflicting]), 'GENERAL_QUERY', options);
    expect(conflictResult.diagnostics).toContainEqual(expect.objectContaining({
      code: 'DUPLICATE_EVIDENCE_CONFLICT', evidenceId: 'ORDER-OCCURRENCE',
    }));
    expect(conflictResult.findings.some(f => f.id === 'finding:evidence:ORDER-OCCURRENCE')).toBe(false);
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
      expect(result.diagnostics).toContainEqual(expect.objectContaining({ code: 'CANONICAL_CONCLUSION_NOT_DEFINED_FOR_TASK', detail: expect.stringContaining(task) }));
      expect(result.diagnostics.some(d => d.code === 'MISSING_CANONICAL_CONCLUSION')).toBe(false);
    }
    // Missing canonical sources now fail closed at the selection stage: the
    // facade throws InsufficientExplanationSelectionError and no graph is
    // materialized. buildSelectedExplanationContext exposes the INSUFFICIENT
    // outcome and its diagnostics explicitly.
    for (const [task, input] of [
      ['CAREER_ANALYSIS', { ...context, career: undefined }],
      ['WEALTH_ANALYSIS', { ...context, wealth: undefined }],
      ['CHART_SYNTHESIS', { ...context, lifeAnalysis: undefined }],
      ['LIFE_ANALYSIS_EXPLANATION', { ...context, lifeAnalysis: undefined }]
    ] as const) {
      const result = buildSelectedExplanationContext(input, task, options);
      expect(result.outcome).toBe('INSUFFICIENT');
      expect(result.selection.diagnostics).toContainEqual(expect.objectContaining({
        code: 'MISSING_REQUIRED_CANONICAL',
        detail: expect.stringContaining(task)
      }));
      expect(() => buildExplanationContext(input, task, options))
        .toThrow(InsufficientExplanationSelectionError);
    }
    expect(() => buildExplanationContext(context, 'CAREER_ANALYSIS', { ...options, ruleVersion: '' })).toThrow(/ruleVersion/);
    expect(() => buildExplanationContext(context, 'CAREER_ANALYSIS', { ...options, interpretationPolicyVersion: '' })).toThrow(/interpretationPolicyVersion/);
  });
});
