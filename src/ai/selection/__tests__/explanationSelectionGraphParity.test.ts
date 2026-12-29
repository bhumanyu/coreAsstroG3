import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { buildSelectedExplanationContext } from '../buildSelectedExplanationContext';
import { adaptExplanationSelectionInput } from '../explanationSelectionAdapter';
import { buildLegacyUncappedExplanationContext } from './legacyExplanationContextReference';

const TASKS: readonly AiTask[] = [
  'CAREER_ANALYSIS', 'WEALTH_ANALYSIS', 'CHART_SYNTHESIS',
  'LIFE_ANALYSIS_EXPLANATION', 'DASHA_ANALYSIS', 'LIFE_THEME_ANALYSIS',
  'SELECTED_PERIOD_ANALYSIS', 'GENERAL_QUERY',
];
const versions = { ruleVersion: 'parity-rules', interpretationPolicyVersion: 'parity-policy' };
const evidence = (id: string, source: string, ruleId: string): AiEvidence => ({
  id, source, ruleId, effect: 'SUPPORT', strength: 'STRONG',
  priority: 'PRIMARY', statement: 'Synthetic evidence for ' + id,
} as AiEvidence);

function fixture(): AiContext {
  const items = [
    evidence('CAREER:ONE', 'CAREER', 'R:CAREER'),
    evidence('WEALTH:ONE', 'WEALTH', 'R:WEALTH'),
    evidence('LIFE_THEME:ALPHA:R1:x::', 'LIFE_THEME', 'R:LIFE'),
    evidence('DASHA:PERIOD:ONE', 'DASHA', 'R:DASHA'),
  ];
  return {
    evidence: items,
    career: { canonicalC11: {
      finalStatus: 'SUPPORTED', statement: 'Synthetic career canonical', canonicalRuleIds: [],
    } },
    wealth: { finalSynthesis: {
      status: 'SUPPORTED', summary: 'Synthetic wealth canonical', ruleIds: [],
    } },
    lifeAnalysis: { status: 'SUPPORTED', overallStatement: 'Synthetic life canonical' },
    domainInterpretations: [
      { domain: 'CAREER', evidenceOccurrenceIds: ['CAREER:ONE'],
        evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic career fallback' } },
      { domain: 'WEALTH', evidenceOccurrenceIds: ['WEALTH:ONE'],
        evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic wealth fallback' } },
    ],
    lifeThemes: [{ theme: 'ALPHA', effect: 'SUPPORT', evidenceCount: 1 }],
    dasha: { interpretation: { status: 'SUPPORTED' } },
    selectedPeriod: {
      availableEvidence: [],
      evidence: [
        { evidenceId: 'CAREER:ONE', stage: 'CAREER', classification: 'SUPPORTING' },
        { evidenceId: 'WEALTH:ONE', stage: 'WEALTH', classification: 'CHALLENGING' },
      ],
    },
  } as unknown as AiContext;
}

const ordered = <T>(values: readonly T[]) =>
  [...values].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
const diagnosticIdentity = (d: {
  code: string; evidenceId?: string; ruleId?: string;
  relatedEvidenceIds?: readonly string[]; exclusionReasons?: readonly string[];
}) => ({
  code: d.code, evidenceId: d.evidenceId, ruleId: d.ruleId,
  relatedEvidenceIds: d.relatedEvidenceIds, exclusionReasons: d.exclusionReasons,
});

describe('DES-02C2 — uncapped legacy builder graph parity (all eight tasks)', () => {
  it.each(TASKS)('%s: canonical, assessments, evidence, edges, rules, period refs and diagnostic identities', task => {
    const context = fixture();
    const baseline = buildLegacyUncappedExplanationContext(context, task, {
      ...versions, maxSupplementalEvidence: 1000,
    });
    const result = buildSelectedExplanationContext(context, task, {
      ...versions, capacity: { maxSelected: 1000, maxCandidates: 1000 },
    });
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    const graph = result.explanationContext;
    expect(graph.canonicalConclusion).toEqual(baseline.canonicalConclusion);
    expect(ordered(graph.findings.filter(f => f.kind === 'ASSESSMENT')))
      .toEqual(ordered(baseline.findings.filter(f => f.kind === 'ASSESSMENT')));
    expect(ordered(graph.findings.filter(f => f.kind === 'EVIDENCE')))
      .toEqual(ordered(baseline.findings.filter(f => f.kind === 'EVIDENCE')));
    expect(ordered(graph.relationships)).toEqual(ordered(baseline.relationships));
    expect(ordered(graph.rules)).toEqual(ordered(baseline.rules));
    expect(ordered(graph.selectedPeriodReferences ?? []))
      .toEqual(ordered(baseline.selectedPeriodReferences ?? []));
    // Legacy and selector-era diagnostics have different human-readable
    // detail text; compare their typed identities and occurrence provenance.
    expect(ordered(graph.diagnostics.map(diagnosticIdentity)))
      .toEqual(ordered(baseline.diagnostics.map(diagnosticIdentity)));
  });
});

/** Each adversarial case compares only the semantically applicable legacy
 * graph fields. Selection-specific omission diagnostics have no legacy peer. */
describe('DES-02C2 — adversarial parity and selector-owned capacity', () => {
  const legacy = (context: AiContext, task: AiTask, limit = 1000) =>
    buildLegacyUncappedExplanationContext(context, task, {
      ...versions, maxSupplementalEvidence: limit,
    });
  const selected = (context: AiContext, task: AiTask, capacity?: { maxSelected?: number; maxCandidates?: number }) =>
    buildSelectedExplanationContext(context, task, {
      ...versions, ...(capacity ? { capacity } : {}),
    });
  const ids = (graph: { findings: readonly { id: string }[] }) =>
    graph.findings.map(f => f.id).sort();

  it('removes the old 60-supplemental truncation without changing uncapped graph semantics', () => {
    const context = {
      ...fixture(),
      evidence: Array.from({ length: 72 }, (_, i) => ({
        ...evidence('SUP-' + String(i).padStart(3, '0'), 'CAREER', ''),
        priority: 'SECONDARY' as const,
      })),
      domainInterpretations: [{
        domain: 'CAREER',
        evidenceOccurrenceIds: Array.from({ length: 72 }, (_, i) => 'SUP-' + String(i).padStart(3, '0')),
        evidenceIdentityKeys: [], evidence: [],
        conclusion: { statement: 'Synthetic fallback' },
      }],
    } as unknown as AiContext;
    const oldCap = legacy(context, 'CAREER_ANALYSIS', 60);
    const uncapped = legacy(context, 'CAREER_ANALYSIS');
    const result = selected(context, 'CAREER_ANALYSIS', { maxSelected: 500, maxCandidates: 500 });
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(oldCap.findings.filter(f => f.kind === 'EVIDENCE')).toHaveLength(60);
    expect(uncapped.findings.filter(f => f.kind === 'EVIDENCE')).toHaveLength(72);
    expect(ids(result.explanationContext)).toEqual(ids(uncapped));
    expect(result.explanationContext.diagnostics.some(d => d.code === 'SUPPLEMENTAL_EVIDENCE_TRUNCATED')).toBe(false);
  });

  it('excludes conflicting duplicate occurrence fingerprints as the legacy builder does', () => {
    const context = {
      ...fixture(),
      evidence: [
        evidence('DUPLICATE', 'CAREER', 'R1'),
        { ...evidence('DUPLICATE', 'CAREER', 'R1'), statement: 'Conflicting statement' },
      ],
      domainInterpretations: [{
        domain: 'CAREER', evidenceOccurrenceIds: ['DUPLICATE'],
        evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic' },
      }],
    } as unknown as AiContext;
    const old = legacy(context, 'CAREER_ANALYSIS');
    const result = selected(context, 'CAREER_ANALYSIS');
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(ids(result.explanationContext)).toEqual(ids(old));
    expect(result.explanationContext.diagnostics.map(d => d.code)).toContain('DUPLICATE_EVIDENCE_CONFLICT');
    expect(old.diagnostics.map(d => d.code)).toContain('DUPLICATE_EVIDENCE_CONFLICT');
  });

  it.each(['missing', 'unavailable', 'ambiguous'] as const)(
    '%s assessment target preserves evidence and suppresses unsupported edges', variant => {
      const context = {
        ...fixture(),
        evidence: [evidence('CAREER:TARGET', 'CAREER', '')],
        career: variant === 'unavailable'
          ? { canonicalC11: { finalStatus: 'UNAVAILABLE', statement: 'Synthetic' } }
          : undefined,
        domainInterpretations: variant === 'missing' ? [] : [{
          domain: 'CAREER', evidenceOccurrenceIds: ['CAREER:TARGET'],
          evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic' },
        }],
        ...(variant === 'ambiguous' ? {
          lifeThemes: [
            { theme: 'ALPHA', effect: 'SUPPORT', evidenceCount: 1 },
            { theme: 'ALPHA:X', effect: 'SUPPORT', evidenceCount: 1 },
          ],
          evidence: [evidence('LIFE_THEME:ALPHA:X:R1:x::', 'LIFE_THEME', '')],
        } : {}),
      } as unknown as AiContext;
      const task: AiTask = variant === 'missing' ? 'GENERAL_QUERY' : 'CHART_SYNTHESIS';
      const old = legacy(context, task);
      const result = selected(context, task);
      expect(result.outcome).toBe('READY');
      if (result.outcome !== 'READY') return;
      expect(ids(result.explanationContext)).toEqual(ids(old));
      expect(ordered(result.explanationContext.relationships)).toEqual(ordered(old.relationships));
    },
  );

  it('keeps overlapping LIFE_THEME prefixes ambiguous rather than inventing a relationship', () => {
    const context = {
      ...fixture(),
      evidence: [evidence('LIFE_THEME:A:B:R1:x::', 'LIFE_THEME', '')],
      lifeThemes: [
        { theme: 'A', effect: 'SUPPORT', evidenceCount: 1 },
        { theme: 'A:B', effect: 'SUPPORT', evidenceCount: 1 },
      ],
    } as unknown as AiContext;
    const old = legacy(context, 'LIFE_THEME_ANALYSIS');
    const result = selected(context, 'LIFE_THEME_ANALYSIS');
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(ids(result.explanationContext)).toEqual(ids(old));
    expect(ordered(result.explanationContext.relationships)).toEqual(ordered(old.relationships));
    expect(result.explanationContext.relationships).toEqual([]);
  });

  it('does not bridge selected-period occurrences through repeated identity keys', () => {
    const context = {
      ...fixture(),
      evidence: [
        { ...evidence('PER:A', 'CAREER', ''), identityKey: 'DUP-KEY' },
        { ...evidence('PER:B', 'CAREER', ''), identityKey: 'DUP-KEY' },
      ],
      domainInterpretations: [{
        domain: 'CAREER', evidenceOccurrenceIds: ['PER:A', 'PER:B'],
        evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic' },
      }],
      selectedPeriod: {
        availableEvidence: [],
        evidence: [
          { evidenceId: 'OTHER', identityKey: 'DUP-KEY', stage: 'CAREER', classification: 'SUPPORTING' },
        ],
      },
    } as unknown as AiContext;
    const old = legacy(context, 'SELECTED_PERIOD_ANALYSIS');
    const result = selected(context, 'SELECTED_PERIOD_ANALYSIS');
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(ordered(result.explanationContext.selectedPeriodReferences ?? []))
      .toEqual(ordered(old.selectedPeriodReferences ?? []));
    expect(result.explanationContext.selectedPeriodReferences).toEqual([]);
    expect(result.adapterDiagnostics.filter(d => d.code === 'SELECTED_PERIOD_REFERENCE_MISMATCH').map(d => d.candidateId).sort())
      .toEqual(['PER:A', 'PER:B']);
  });

  it('merges per-owner RULE candidates into the original public rule group', () => {
    const context = fixture();
    const shared = context.evidence.slice(0, 2).map(e => ({ ...e, ruleId: 'R:SHARED' }));
    const caseContext = { ...context, evidence: shared } as AiContext;
    const old = legacy(caseContext, 'CHART_SYNTHESIS');
    const adapted = adaptExplanationSelectionInput({ context: caseContext, task: 'CHART_SYNTHESIS' });
    const producerRules = adapted.candidates.filter(c => c.kind === 'RULE' && c.provenance?.ruleId === 'R:SHARED');
    expect(producerRules.map(c => c.owner).sort()).toEqual(['CAREER', 'WEALTH']);
    const result = selected(caseContext, 'CHART_SYNTHESIS');
    expect(result.outcome).toBe('READY');
    if (result.outcome !== 'READY') return;
    expect(ordered(result.explanationContext.rules)).toEqual(ordered(old.rules));
    expect(producerRules.every(c => result.selection.selectedIds.includes(c.candidateId))).toBe(true);
    expect(result.explanationContext.rules).toHaveLength(1);
    expect(result.explanationContext.rules[0].findingIds).toHaveLength(2);
  });

  it.each([
    { maxSelected: 2, maxCandidates: 500 },
    { maxSelected: 500, maxCandidates: 2 },
  ])('uses deterministic selector bounds rather than legacy 60-cap: %j', capacity => {
    const context = {
      ...fixture(),
      evidence: Array.from({ length: 70 }, (_, i) =>
        evidence('BOUND-' + String(i).padStart(3, '0'), 'CAREER', '')),
      domainInterpretations: [{
        domain: 'CAREER',
        evidenceOccurrenceIds: Array.from({ length: 70 }, (_, i) => 'BOUND-' + String(i).padStart(3, '0')),
        evidenceIdentityKeys: [], evidence: [], conclusion: { statement: 'Synthetic' },
      }],
    } as unknown as AiContext;
    const baseline = legacy(context, 'CAREER_ANALYSIS', 60);
    const a = selected(context, 'CAREER_ANALYSIS', capacity);
    const b = selected({ ...context, evidence: [...context.evidence].reverse() } as AiContext,
      'CAREER_ANALYSIS', capacity);
    expect(a.outcome).toBe(b.outcome);
    expect(a.selection).toEqual(b.selection);
    expect(a.selection.selectedIds.length).toBeLessThanOrEqual(capacity.maxSelected);
    expect(a.selection.omissions.length).toBeGreaterThan(0);
    if (a.outcome === 'INSUFFICIENT' || b.outcome === 'INSUFFICIENT') {
      expect(a).not.toHaveProperty('explanationContext');
      expect(b).not.toHaveProperty('explanationContext');
    } else {
      expect(ids(a.explanationContext)).toEqual(ids(b.explanationContext));
      expect(a.explanationContext.findings.length).toBeLessThan(baseline.findings.length);
      expect(a.explanationContext.diagnostics.some(d => d.code === 'SUPPLEMENTAL_EVIDENCE_TRUNCATED')).toBe(false);
    }
  });
});
