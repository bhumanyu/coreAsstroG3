import { describe, it, expect } from 'vitest';
import { calculateHoroscope } from '../../engine/astroEngine';
import { VAISHALI_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { mapMethodology } from '../../product/analysis/productAnalysisMapper';
import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../domain/wealth/WealthDomainInterpreterV2';
import { buildLifeAnalysis } from '../../domain/synthesis';
import { runAiExplanation } from './aiExplanationService';
import { buildProductAiContext } from '../context/aiContextFactory';

/**
 * AI-00 audit-only replay. Do not alter the local provider or the
 * canonical analysis. PDF captured 2026-12-26 11:47 Asia/Kolkata.
 */
describe('AI-00 Vaishali chart evidence resolution audit', () => {
  it('emits a machine-readable classification of CHART_SYNTHESIS failures', async () => {
    const asOf = '2026-12-26T11:47:00+05:30';
    const horoscope = calculateHoroscope(VAISHALI_BIRTH_DETAILS);
    const analysisContext = createAnalysisContext({
      asOf,
      methodology: mapMethodology(VAISHALI_BIRTH_DETAILS),
      versionConfiguration: { interpretationPolicyVersion: 'AI-02-ADOPTION-v1' }
    });
    const temporalState = resolveAnalysisTemporalState(horoscope, analysisContext);
    const career = interpretCareerV2(horoscope, { context: analysisContext, temporalState });
    const wealth = interpretWealthV2(horoscope, { context: analysisContext, temporalState });
    const lifeAnalysis = buildLifeAnalysis([career, wealth]);

    const result = await runAiExplanation({
      analysisProvenance: {
        ruleVersion: analysisContext.rulesVersion,
        interpretationPolicyVersion: analysisContext.versionConfiguration?.interpretationPolicyVersion
      },
      horoscope,
      task: 'CHART_SYNTHESIS',
      requestedMode: 'AUTO',
      domainInterpretations: [career, wealth],
      lifeAnalysis,
      temporalState
    });
    expect(result.kind).toBe('SUCCESS');
    if (result.kind !== 'SUCCESS') throw new Error('Local provider did not produce a SUCCESS view model');
    const diagnostics = result.evidenceDiagnostics ?? [];
    const histogram: Record<string, number> = {};
    const groups: Record<string, typeof diagnostics[number][]> = {};
    for (const item of diagnostics) {
      histogram[item.failureReason] = (histogram[item.failureReason] ?? 0) + 1;
      (groups[item.failureReason] ??= []).push(item);
    }
    const projected = buildProductAiContext(horoscope, {domainInterpretations:[career,wealth],lifeAnalysis,temporalState});
    const collisionDetails = diagnostics.filter(d => d.failureReason === 'NAMESPACE_COLLISION').map(d => ({
      requestedId: d.requestedId,
      occurrence: projected.evidence.filter(e=>e.id===d.requestedId).map(e=>({id:e.id,identityKey:e.identityKey,source:e.source})),
      identity: projected.evidence.filter(e=>e.identityKey===d.requestedId).map(e=>({id:e.id,identityKey:e.identityKey,source:e.source}))
    }));
    const audit = {
      fixture: 'VAISHALI_BIRTH_DETAILS',
      birthDetails: VAISHALI_BIRTH_DETAILS,
      asOf,
      task: result.task,
      provider: result.providerName,
      status: result.status,
      reportedUnresolvedEvidenceCount: result.unresolvedEvidenceCount,
      diagnosticRecordCount: diagnostics.length,
      uniqueRequestedIdCount: new Set(diagnostics.map((x) => x.requestedId)).size,
      histogram,
      collisionDetails,
      groups,
      unresolvedQuestions: result.unresolvedQuestions
    };
    console.log('AI00_AUDIT_JSON_BEGIN');
    console.log(JSON.stringify(audit));
    console.log('AI00_AUDIT_JSON_END');
    expect(diagnostics.length).toBeGreaterThanOrEqual(result.unresolvedEvidenceCount);
    expect(result.providerKind).toBe('LOCAL_RULES');
  }, 120_000);
});
