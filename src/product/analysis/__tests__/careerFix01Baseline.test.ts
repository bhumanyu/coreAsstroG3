import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BirthDetails } from '../../../types';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import { tryResolveSemanticIdentity } from '../../../domain/interpretation/DomainEvidence';
import { resolveDashaHierarchy, type DashaTimingEvidence } from '../../../domain/reasoning/dashaHierarchy';
import { BOKARO_BIRTH_DETAILS, VARUN_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { parseChartExport } from '../../../features/chart-export/chartExportService';
import {
  CAREER_EVIDENCE_EXPLORER_STAGES,
  deriveEvidenceStage
} from '../../../components/career/careerEvidenceExplorer';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { selectCareerPredictiveReportViewModel } from '../careerPredictiveReportViewModel';

// Existing repository chart fixtures only. These are software characterization inputs,
// not independent astrological validation or new personal data. Do not update golden
// outcomes to make a future fix pass. Report differences with the owning rule/contract.
const FIXTURES = [
  { id: 'existing-chart-a', birth: BOKARO_BIRTH_DETAILS, asOf: '2040-01-01T00:00:00.000Z' },
  { id: 'existing-chart-b', birth: VARUN_BIRTH_DETAILS, asOf: '2026-01-01T00:00:00.000Z' }
] as const;

async function analyze(birth: BirthDetails, asOf: string): Promise<ProductAnalysisRun> {
  return createProductAnalysisService().analyzeRun(birth, {
    asOf,
    includeAiExplanation: false,
    includeSelectedPeriodAiExplanation: false
  });
}

/** Read-only characterization. This is test infrastructure, not a new production authority. */
function characterize(run: ProductAnalysisRun) {
  const { analysis, snapshot } = run;
  const career = snapshot.pipelineState?.career;
  const conclusion = career?.conclusionData as CareerConclusionData | undefined;
  const c11 = conclusion?.canonicalCareerFinalSynthesis;
  const artifacts = conclusion?.internalArtifacts;
  if (!career || !conclusion || !c11 || !artifacts) {
    throw new Error('CAREER-FIX-01 baseline blocked: missing actual production Career/C11 artifacts');
  }

  const view = selectCareerViewModel(analysis, resolveUserFacingCopy('en'));
  const insights = selectCareerInsightsViewModel(analysis, view, { language: 'en' });
  const report = selectCareerPredictiveReportViewModel(analysis, view);
  const profession = conclusion.careerProfessionAnalysis;
  const dasha = artifacts.canonicalDashaAnalysis;
  const technicalStages = Object.fromEntries(CAREER_EVIDENCE_EXPLORER_STAGES.map(stage => [
    stage, view.evidence.filter(row => deriveEvidenceStage(row.technical.source) === stage).length
  ]));

  // Distinct scopes; only actual records are counted. Do not turn these into a
  // second confidence model or classify arbitrary source strings as evidence.
  const counts = {
    canonicalOccurrenceCount: career.evidence.length,
    uniqueCanonicalOccurrenceIds: new Set(career.evidence.map(row => row.id)).size,
    uniqueResolvedCanonicalIdentities: new Set(career.evidence.flatMap(row => {
      const id = tryResolveSemanticIdentity(row);
      return id === null ? [] : [id];
    })).size,
    productOccurrenceRowCount: analysis.career.evidence.length,
    explorerOccurrenceRowCount: view.evidence.length,
    technicalStages,
    dasha: (['MD', 'AD', 'PD'] as const).map(level => {
      const key = level === 'MD' ? 'md' : level === 'AD' ? 'ad' : 'pd';
      const linked = analysis.career.activation.dasha.periods.find(period => period.level === level);
      return {
        level,
        aggregateOccurrences: dasha?.evidence.filter(row => row.level === level).length,
        hierarchyRuleRows: dasha?.hierarchy?.[key].evidence.length,
        productPeriodReferenceCount: linked?.evidenceIds?.length,
        periodReferenceIds: linked?.evidenceIds
      };
    }),
    profession: profession ? {
      emittedStageCounts: profession.stageCounts,
      returnedCandidateCount: profession.candidates.length,
      uniqueCandidateFamilyCount: new Set(profession.candidates.map(c => c.domain + '/' + c.family)).size,
      actuallyQualifiedD10CandidateCount: profession.candidates.filter(c => c.d10Status === 'QUALIFIED').length,
      unavailableD10CandidateCount: profession.candidates.filter(c => c.d10Status === 'UNAVAILABLE').length,
      rankedFamilyCount: profession.ranking?.rankedCandidates.length,
      rankingDiagnostics: profession.ranking?.diagnostics
    } : undefined,
    // Diagnostic only, not an assertion of undesirable current rendering.
    punctuationOnlyEvidenceIds: view.evidence.filter(row => /^[\s.,;:!?-]+$/.test(row.explanation)).map(row => row.id)
  };

  return { career, conclusion, c11, view, insights, report, counts };
}

function assertAuthority(run: ProductAnalysisRun, result: ReturnType<typeof characterize>) {
  const { analysis } = run;
  const { career, c11, view, insights, report, counts } = result;
  expect(['READY', 'PARTIAL']).toContain(analysis.status);
  expect(analysis.ai.status).toBe('UNAVAILABLE');
  expect(career.domain).toBe('CAREER');
  expect(career.asOf).toBe(analysis.asOf);
  expect(career.evidence.length).toBeGreaterThan(0);
  expect(counts.uniqueCanonicalOccurrenceIds).toBe(counts.canonicalOccurrenceCount);
  expect(analysis.career.synthesis).toMatchObject({
    finalStatus: c11.finalStatus,
    finalDirection: c11.finalDirection,
    finalStrength: c11.finalStrength,
    confidence: c11.confidence,
    natalDirection: c11.natalDirection,
    natalStrength: c11.natalStrength
  });
  expect(view.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
  expect(view.conclusion.confidence).toBe(c11.confidence);
  const outlook = {
    finalStatus: c11.finalStatus,
    finalDirection: c11.finalDirection,
    finalStrength: c11.finalStrength,
    confidence: c11.confidence
  };
  expect(insights.outlook).toMatchObject(outlook);
  expect(report.outlook).toMatchObject(outlook);
  expect(Object.values(counts.technicalStages).reduce((sum, count) => sum + count, 0))
    .toBe(counts.explorerOccurrenceRowCount);

  // A source row appearing in a technical bucket is not proof of a distinct
  // astrological fact. Do not freeze the old OTHER bucket or candidate families.
  const explorerIds = new Set(view.evidence.map(row => row.id));
  expect(explorerIds.size).toBe(view.evidence.length);
  for (const period of view.dasha.periods) {
    const product = analysis.career.activation.dasha.periods.find(row => row.level === period.level);
    expect(product).toBeDefined();
    expect(period.evidenceIds).toEqual(product?.evidenceIds ?? []);
  }

  // B-series are sibling projections, not alternate final Career scores.
  expect(result.conclusion.careerAnalyticalAxes).toBeDefined();
  expect(result.conclusion.careerOutcomeAnalysis).toBeDefined();
  expect(result.conclusion.careerEventTimeline).toBeDefined();
  expect(analysis.career.pathwayPotential).toBeDefined();

  const c8 = result.conclusion.internalArtifacts?.canonicalExpressionAnalysis;
  if (c8) {
    expect(analysis.career.expression?.candidates).toEqual(c8.expressions.map(candidate => ({
      expressionId: candidate.expressionId,
      expressionType: candidate.expressionType,
      qualificationStatus: candidate.qualificationStatus
    })));
  }

  const profession = result.conclusion.careerProfessionAnalysis;
  if (profession) {
    expect(analysis.career.profession?.candidates.map(candidate => ({
      candidateId: candidate.candidateId, d10Status: candidate.d10Status
    }))).toEqual(profession.candidates.map(candidate => ({
      candidateId: candidate.candidateId, d10Status: candidate.d10Status
    })));
    expect(profession.ranking).toBeDefined();
    expect(view.profession.ranking.status).toBe(profession.ranking?.status);
    // Current documented B04 gate; not a statement that mixed natal implies
    // weak career potential. Update only with an approved ranking policy change.
    if (c11.natalDirection === 'MIXED') {
      expect(profession.ranking?.status).toBe('UNAVAILABLE');
      expect(profession.ranking?.diagnostics).toContain('D1_NATAL_PROMISE_MIXED_CONTESTED');
      expect(profession.ranking?.rankedCandidates).toEqual([]);
    }
  } else {
    expect(result.conclusion.professionAnalysisFailure).toBeDefined();
  }

  // These runs supply no observed outcome facts. The B02/B06 contracts must
  // never turn chart-derived indications into user-reported events.
  expect(analysis.career.outcomeQualification?.observedOutcomes).toEqual([]);
  const timeline = result.conclusion.careerEventTimeline;
  expect(timeline?.observedOutcomeReportIds).toEqual([]);
  expect(analysis.career.eventTimeline?.status).toBe(timeline?.status);
  expect(analysis.career.eventTimeline?.guaranteedEventsAvailable).toBe(false);
  if (timeline?.taxonomy.every(rule => !rule.releaseEnabled)) {
    expect(timeline.eventCandidates).toEqual([]);
  }
}

describe('CAREER-FIX-01 production Career characterization (AI execution disabled)', () => {
  for (const fixture of FIXTURES) {
    it('preserves canonical authority and evidence scopes: ' + fixture.id, async () => {
      const run = await analyze(fixture.birth, fixture.asOf);
      const result = characterize(run);
      assertAuthority(run, result);
    });
  }

  it('repeats C11, canonical occurrence records and scoped counts at the same as-of', async () => {
    const fixture = FIXTURES[0];
    const a = characterize(await analyze(fixture.birth, fixture.asOf));
    const b = characterize(await analyze(fixture.birth, fixture.asOf));
    // Do not compare generatedAt, service envelopes, chart identity, or wall-clock metadata.
    expect(b.c11).toEqual(a.c11);
    expect(b.career.evidence).toEqual(a.career.evidence);
    expect(b.counts).toEqual(a.counts);
    expect(b.insights.outlook).toEqual(a.insights.outlook);
    expect(b.report.outlook).toEqual(a.report.outlook);
  });

  it('preserves individual levels when the current hierarchy policy has no approved combination', () => {
    const md: DashaTimingEvidence = { level: 'MD', effect: 'ACTIVATES', evidenceIds: ['synthetic-md'] };
    const ad: DashaTimingEvidence = { level: 'AD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['synthetic-ad'] };
    const pd: DashaTimingEvidence = { level: 'PD', effect: 'DOES_NOT_ACTIVATE', evidenceIds: ['synthetic-pd'] };
    const result = resolveDashaHierarchy(md, ad, pd);
    // Current approved policy deliberately leaves this combination unresolved.
    // Change this characterization only alongside an owner-approved hierarchy rule.
    expect(result.resolutionStatus).toBe('NOT_ASSESSED');
    expect(result.finalEffect).toBeNull();
    expect(result.diagnosticCodes).toContain('DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED');
    for (const [actual, input] of [[result.md, md], [result.ad, ad], [result.pd, pd]]) {
      expect(actual.effect).toBe(input.effect);
      expect(actual.evidenceIds).toEqual(input.evidenceIds);
    }
  });
});

// Opt-in local evidence capture only. The normal standard suite never reads a
// private file or writes a private report. Existing source debug logs can contain
// chart-derived material; do not transmit the output or commit it to Git.
const privateExport = process.env.CAREER_FIX01_EXPORT;
it.skipIf(!privateExport)('captures an owner-supplied local Career reference (private)', async () => {
  if (!privateExport || !isAbsolute(privateExport)) {
    throw new Error('CAREER_FIX01_EXPORT must be an absolute path to a local chart export.');
  }
  const asOf = process.env.CAREER_FIX01_AS_OF;
  if (!asOf || !Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf) {
    throw new Error('CAREER_FIX01_AS_OF must be an explicit canonical UTC ISO timestamp.');
  }
  const imported = parseChartExport(readFileSync(privateExport, 'utf8'));
  if (!imported.ok) throw new Error('CAREER-FIX-01: chart export could not be validated.');
  // Recompute from birth input only. Never trust conclusions in an imported export.
  const run = await analyze(imported.birthDetails, asOf);
  const result = characterize(run);
  const folder = mkdtempSync(join(tmpdir(), 'coreastro-career-fix01-'));
  const output = join(folder, 'career-baseline.json');
  writeFileSync(output, JSON.stringify({
    captureSchema: 'CAREER-FIX-01-diagnostic-v1',
    asOf: run.analysis.asOf,
    engineVersion: run.analysis.engineVersion,
    rulesVersion: run.analysis.rulesVersion,
    methodology: run.analysis.methodology,
    versionManifest: run.analysis.versionManifest,
    productStatus: run.analysis.status,
    domain: result.career,
    productCareer: run.analysis.career,
    confidenceMetadata: run.analysis.confidenceMetadata?.career,
    view: result.view,
    insights: result.insights,
    report: result.report,
    counts: result.counts
  }, null, 2), { encoding: 'utf8', flag: 'wx', mode: 0o600 });
  console.info('Private CAREER-FIX-01 report written locally:', output);
  assertAuthority(run, result);
});
