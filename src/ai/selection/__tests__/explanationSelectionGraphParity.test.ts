import { describe, expect, it } from 'vitest';
import type { AiContext, AiEvidence } from '../../types/aiContextTypes';
import type { AiTask } from '../../types/aiRequestTypes';
import { buildSelectedExplanationContext } from '../buildSelectedExplanationContext';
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
