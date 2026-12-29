import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import { adaptExplanationSelectionInput, relationshipCandidateId } from '../explanationSelectionAdapter';
import { select } from '../deterministicSelector';
import { buildSelectedExplanationContext } from '../buildSelectedExplanationContext';
import { buildClaimCatalog } from '../../../../server/src/ai/claimCatalog';
import type { ExplanationSelectionAdapterResult } from '../explanationSelectionAdapter';
import type { SelectionResult } from '../selectionTypes';

/**
 * DES-02C1/R3 — SELECTED-PERIOD SIMULATION SCAFFOLD (test-only).
 *
 * Exercises the path AiContext -> adaptExplanationSelectionInput ->
 * deterministicSelector.select -> SIMULATED graph retention. The retention
 * boundary is simulated explicitly below because real graph/catalog
 * integration is not wired yet (DES-02C2/C3). This file MUST be replaced or
 * superseded by real integration coverage once C2/C3 land; the simulation
 * only checks the invariants the adapter and selector already guarantee:
 *
 * - An invalid selected-period reference (evidenceId mismatch, multiple
 *   references, or RULE-kind reference) surfaces as a typed adapter
 *   diagnostic and NEVER as candidate.periodReference, task relevance, or
 *   a RELATIONSHIP candidate — so it cannot produce an accepted
 *   relationship or a valid selected-period claim downstream.
 * - Every retained RELATIONSHIP candidate has both REQUIRED
 *   RELATIONSHIP_ENDPOINT targets inside the selected set (the selector
 *   admits dependency units atomically).
 *
 * No provider, governance, persistence, validator, or catalog code is
 * touched; fixtures are synthetic and carry no personal data.
 */

function evidence(id: string, overrides: Partial<AiEvidence> = {}): AiEvidence {
  return {
    id, source: 'CAREER', effect: 'UNKNOWN', strength: 'MODERATE',
    statement: `Synthetic evidence ${id}`, priority: 'PRIMARY',
    ...overrides,
  };
}

function periodContext(
  items: readonly AiEvidence[],
  references: readonly {
    evidenceId?: string;
    identityKey?: string;
    stage: 'CAREER' | 'WEALTH';
    referenceKind?: 'EVIDENCE' | 'RULE';
    classification?: 'SUPPORTING' | 'CHALLENGING' | 'NEUTRAL';
  }[],
): AiContext {
  return {
    evidence: [],
    career: { canonicalC11: { finalStatus: 'SUPPORTED', statement: 'Synthetic canonical' } },
    lifeThemes: [],
    dasha: {},
    selectedPeriod: {
      availableEvidence: items,
      evidence: references,
    },
  } as unknown as AiContext;
}

interface SimulatedRetention {
  readonly retainedFindingIds: readonly string[];
  readonly retainedRelationshipIds: readonly string[];
  readonly periodReferences: readonly { evidenceId: string; effect: string }[];
}

/**
 * Simulated retention boundary: only selector-admitted candidates survive.
 * Mirrors the producer rule that relationships and period references are
 * materialized exclusively from retained findings.
 */
function simulateGraphRetention(
  adapted: ExplanationSelectionAdapterResult,
  selection: SelectionResult,
): SimulatedRetention {
  const selected = new Set(selection.selectedIds);
  const retainedFindings = adapted.candidates.filter(
    c => c.kind === 'FINDING' && adapted.sourceReferences.has(c.candidateId) && selected.has(c.candidateId),
  );
  const retainedRelationships = adapted.candidates.filter(
    c => c.kind === 'RELATIONSHIP' && selected.has(c.candidateId),
  );
  for (const rel of retainedRelationships) {
    for (const dep of rel.dependencies ?? []) {
      expect(selected.has(dep.targetCandidateId)).toBe(true);
    }
  }
  const periodReferences = retainedFindings.flatMap(c => {
    const ref = c.periodReference;
    if (!ref) return [];
    const polarity = ref.classification ?? ref.polarity;
    const effect = polarity === 'SUPPORTING' ? 'SUPPORT'
      : polarity === 'CHALLENGING' ? 'CHALLENGE' : 'NEUTRAL';
    return [{ evidenceId: ref.evidenceId, effect }];
  });
  return {
    retainedFindingIds: retainedFindings.map(c => c.candidateId),
    retainedRelationshipIds: retainedRelationships.map(c => c.candidateId),
    periodReferences,
  };
}

function runPipeline(context: AiContext) {
  const adapted = adaptExplanationSelectionInput({ task: 'SELECTED_PERIOD_ANALYSIS', context });
  const selection = select({ task: 'SELECTED_PERIOD_ANALYSIS', candidates: adapted.candidates });
  return { adapted, selection, retention: simulateGraphRetention(adapted, selection) };
}

describe('DES-02C1/R3 scaffold — selected-period reference outcomes cannot promote downstream', () => {
  it('SELECTED_PERIOD_REFERENCE_MISMATCH: identityKey bridge yields diagnostic, no reference, no relationship, no period claim', () => {
    const item = evidence('PER-MISMATCH', { identityKey: 'SHARED-KEY' });
    const { adapted, retention } = runPipeline(periodContext([item], [
      { evidenceId: 'OTHER-OCCURRENCE', identityKey: 'SHARED-KEY', stage: 'CAREER', classification: 'SUPPORTING' },
    ]));

    expect(adapted.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTED_PERIOD_REFERENCE_MISMATCH', candidateId: 'PER-MISMATCH',
    }));
    const candidate = adapted.candidates.find(c => c.candidateId === 'PER-MISMATCH');
    expect(candidate?.periodReference).toBeUndefined();
    expect(candidate?.taskRelevance).toBe('UNKNOWN');
    expect(adapted.candidates.some(
      c => c.kind === 'RELATIONSHIP' && c.provenance?.evidenceId === 'PER-MISMATCH',
    )).toBe(false);
    expect(retention.periodReferences).toEqual([]);
    expect(retention.retainedRelationshipIds).toEqual([]);
  });

  it('SELECTED_PERIOD_REFERENCE_MULTIPLE: ambiguous references yield diagnostic and no downstream claim', () => {
    const item = evidence('PER-MULTI');
    const { adapted, retention } = runPipeline(periodContext([item], [
      { evidenceId: 'PER-MULTI', stage: 'CAREER', classification: 'SUPPORTING' },
      { evidenceId: 'PER-MULTI', stage: 'CAREER', classification: 'CHALLENGING' },
    ]));

    expect(adapted.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTED_PERIOD_REFERENCE_MULTIPLE', candidateId: 'PER-MULTI',
    }));
    const candidate = adapted.candidates.find(c => c.candidateId === 'PER-MULTI');
    expect(candidate?.periodReference).toBeUndefined();
    expect(candidate?.taskRelevance).toBe('UNKNOWN');
    expect(retention.periodReferences).toEqual([]);
    expect(retention.retainedRelationshipIds).toEqual([]);
  });

  it('SELECTED_PERIOD_REFERENCE_RULE_KIND: RULE references never authorize evidence claims', () => {
    const item = evidence('PER-RULE-REF');
    const { adapted, retention } = runPipeline(periodContext([item], [
      { evidenceId: 'PER-RULE-REF', stage: 'CAREER', referenceKind: 'RULE', classification: 'SUPPORTING' },
    ]));

    expect(adapted.diagnostics).toContainEqual(expect.objectContaining({
      code: 'SELECTED_PERIOD_REFERENCE_RULE_KIND', candidateId: 'PER-RULE-REF',
    }));
    const candidate = adapted.candidates.find(c => c.candidateId === 'PER-RULE-REF');
    expect(candidate?.periodReference).toBeUndefined();
    expect(candidate?.taskRelevance).toBe('UNKNOWN');
    expect(retention.periodReferences).toEqual([]);
    expect(retention.retainedRelationshipIds).toEqual([]);
  });

  it('valid SUPPORTING reference: relationship candidate survives retention only with both endpoints selected', () => {
    const item = evidence('PER-VALID');
    const { adapted, selection, retention } = runPipeline(periodContext([item], [
      { evidenceId: 'PER-VALID', stage: 'CAREER', classification: 'SUPPORTING' },
    ]));

    expect(adapted.diagnostics).toEqual([]);
    const relationship = adapted.candidates.find(c => c.kind === 'RELATIONSHIP');
    expect(relationship?.candidateId).toBe(relationshipCandidateId('PER-VALID', 'finding:assessment:CAREER:domain'));
    expect(relationship?.provenance?.relationshipType).toBe('SUPPORTS');
    expect(retention.retainedRelationshipIds).toEqual([relationship?.candidateId]);
    expect(retention.periodReferences).toEqual([{ evidenceId: 'PER-VALID', effect: 'SUPPORT' }]);
    // The simulated retention boundary held: endpoints are inside selectedIds.
    expect(selection.selectedIds).toEqual(expect.arrayContaining([
      'PER-VALID', 'finding:assessment:CAREER:domain', relationship?.candidateId,
    ]));
  });

  it('retention is closed under dependency edges even under capacity pressure', () => {
    // A mixed-owner ruleId plus SUPPORT/CHALLENGE evidence produces RULE and
    // RELATIONSHIP candidates whose REQUIRED deps must keep the retained
    // set closed: no retained relationship may lack a selected endpoint and
    // no retained rule may reference an unselected finding.
    const items = [
      evidence('D-SUP', { effect: 'SUPPORT', ruleId: 'R-SHARED', priority: 'PRIMARY' }),
      evidence('D-CHAL', { effect: 'CHALLENGE', ruleId: 'R-SHARED' }),
      evidence('D-WEALTH', { effect: 'SUPPORT', ruleId: 'R-SHARED' }),
    ];
    const context = {
      evidence: items,
      career: { canonicalC11: { finalStatus: 'SUPPORTED', statement: 'Synthetic canonical' } },
      lifeAnalysis: { status: 'SUPPORTED' },
      domainInterpretations: [
        { domain: 'CAREER', evidenceOccurrenceIds: ['D-SUP', 'D-CHAL'], evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'x' } },
        { domain: 'WEALTH', evidenceOccurrenceIds: ['D-WEALTH'], evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'x' } },
      ],
      lifeThemes: [],
      dasha: {},
    } as unknown as AiContext;

    for (const capacity of [undefined, { maxSelected: 5 }]) {
      const adapted = adaptExplanationSelectionInput({ task: 'CHART_SYNTHESIS', context });
      const selection = select({
        task: 'CHART_SYNTHESIS',
        candidates: adapted.candidates,
        ...(capacity ? { capacity } : {}),
      });
      const retention = simulateGraphRetention(adapted, selection);
      const selected = new Set(selection.selectedIds);
      for (const candidate of adapted.candidates) {
        if (!selected.has(candidate.candidateId)) continue;
        if (candidate.kind !== 'RELATIONSHIP' && candidate.kind !== 'RULE') continue;
        for (const dep of candidate.dependencies ?? []) {
          expect(selected.has(dep.targetCandidateId)).toBe(true);
        }
      }
      // Every retained RULE dependency target is a retained evidence finding.
      const retainedRules = adapted.candidates.filter(
        c => c.kind === 'RULE' && selected.has(c.candidateId),
      );
      for (const rule of retainedRules) {
        for (const dep of rule.dependencies ?? []) {
          expect(retention.retainedFindingIds).toContain(dep.targetCandidateId);
        }
      }
    }

    // Sanity: the unbounded run retains both per-owner rule candidates and
    // all three relationships (WEALTH assessment is UNAVAILABLE via the
    // domain fallback, so D-WEALTH produces no relationship).
    const adapted = adaptExplanationSelectionInput({ task: 'CHART_SYNTHESIS', context });
    const selection = select({ task: 'CHART_SYNTHESIS', candidates: adapted.candidates });
    expect(selection.selectedIds).toContain('rule:R-SHARED:CAREER');
    expect(selection.selectedIds).toContain('rule:R-SHARED:WEALTH');
    expect(selection.selectedIds).toContain(relationshipCandidateId('D-SUP', 'finding:assessment:CAREER:domain'));
    expect(selection.selectedIds).toContain(relationshipCandidateId('D-CHAL', 'finding:assessment:CAREER:domain'));
  });
});

describe('DES-02C2 — real graph materializer and catalog integration', () => {
  const versions = { ruleVersion: 'synthetic-rule', interpretationPolicyVersion: 'synthetic-policy' };

  it.each([
    ['absent', []],
    ['RULE-kind', [{ evidenceId: 'PER-1', stage: 'CAREER' as const, referenceKind: 'RULE' as const, classification: 'SUPPORTING' as const }]],
    ['identity-only mismatch', [{ evidenceId: 'OTHER', identityKey: 'PER-KEY', stage: 'CAREER' as const, classification: 'SUPPORTING' as const }]],
    ['multiple', [
      { evidenceId: 'PER-1', stage: 'CAREER' as const, classification: 'SUPPORTING' as const },
      { evidenceId: 'PER-1', stage: 'CAREER' as const, classification: 'CHALLENGING' as const },
    ]],
  ])('rejects %s period reference from real materialization and catalog', (_label, refs) => {
    const ctx = periodContext([evidence('PER-1', { identityKey: 'PER-KEY' })], refs);
    const result = buildSelectedExplanationContext(ctx, 'SELECTED_PERIOD_ANALYSIS', versions);
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(result.explanationContext.selectedPeriodReferences ?? []).toEqual([]);
    expect(result.explanationContext.relationships).toEqual([]);
    const catalog = buildClaimCatalog(result.explanationContext);
    expect(catalog.input).not.toContain('PER-KEY');
  });

  it('preserves valid occurrence-level reference through the real materializer and catalog', () => {
    const ctx = periodContext([evidence('PER-VALID')], [
      { evidenceId: 'PER-VALID', stage: 'CAREER', classification: 'SUPPORTING' },
    ]);
    const result = buildSelectedExplanationContext(ctx, 'SELECTED_PERIOD_ANALYSIS', versions);
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(result.explanationContext.selectedPeriodReferences).toContainEqual({
      evidenceId: 'PER-VALID', effect: 'SUPPORT',
    });
    expect(() => buildClaimCatalog(result.explanationContext)).not.toThrow();
  });

  it('enforces relationship and rule closure against selected graph finding IDs', () => {
    const ctx = {
      ...periodContext([], []),
      evidence: [evidence('CLOSURE-1', { ruleId: 'RULE-CLOSURE', effect: 'SUPPORT' })],
      domainInterpretations: [{
        domain: 'CAREER', evidenceOccurrenceIds: ['CLOSURE-1'], evidenceIdentityKeys: [],
        evidence: [], conclusion: { statement: 'Synthetic assessment' },
      }],
    } as unknown as AiContext;
    const result = buildSelectedExplanationContext(ctx, 'GENERAL_QUERY', versions);
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    const graph = result.explanationContext;
    const findingIds = new Set(graph.findings.map(f => f.id));
    for (const edge of graph.relationships) {
      expect(findingIds.has(edge.sourceFindingId)).toBe(true);
      expect(findingIds.has(edge.targetFindingId)).toBe(true);
    }
    for (const rule of graph.rules) {
      expect(rule.findingIds.length).toBeGreaterThan(0);
      for (const id of rule.findingIds) expect(findingIds.has(id)).toBe(true);
    }
    expect(() => buildClaimCatalog(graph)).not.toThrow();
  });
});
