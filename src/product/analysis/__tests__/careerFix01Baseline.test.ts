import { execSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { BirthDetails } from '../../../types';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import {
  tryResolveC11SemanticIdentity,
  tryResolveSemanticIdentity,
  validateDomainEvidenceRootLinks
} from '../../../domain/interpretation/DomainEvidence';
import { validateC11References } from '../../../domain/career/canonicalCareerEvidenceMapper';
import { resolveDashaHierarchy, type DashaTimingEvidence } from '../../../domain/reasoning/dashaHierarchy';
import { BOKARO_BIRTH_DETAILS, VAISHALI_BIRTH_DETAILS, VARUN_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { parseChartExport } from '../../../features/chart-export/chartExportService';
import {
  CAREER_EVIDENCE_EXPLORER_STAGES,
  deriveCareerOccurrenceStage
} from '../../../components/career/careerEvidenceExplorer';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { selectCareerPredictiveReportViewModel } from '../careerPredictiveReportViewModel';
import {
  CAREER_BASELINE_REGISTRY_VERSION,
  getCareerBaselineExpectation,
  type CareerBaselineExpectation
} from './careerBaselineExpectations';

// Existing repository chart fixtures only. These are software characterization inputs,
// not independent astrological validation or new personal data. Do not update golden
// outcomes to make a future fix pass. Intentional semantic changes belong to a new
// registry version in careerBaselineExpectations.ts with an audit-doc note.
const FIXTURES = [
  { id: 'existing-chart-a', birth: BOKARO_BIRTH_DETAILS, asOf: '2040-01-01T00:00:00.000Z' },
  { id: 'existing-chart-b', birth: VARUN_BIRTH_DETAILS, asOf: '2026-01-01T00:00:00.000Z' },
  { id: 'existing-chart-c', birth: VAISHALI_BIRTH_DETAILS, asOf: '2026-01-01T00:00:00.000Z' }
] as const;

async function analyze(birth: BirthDetails, asOf: string): Promise<ProductAnalysisRun> {
  return createProductAnalysisService().analyzeRun(birth, {
    asOf,
    includeAiExplanation: false,
    includeSelectedPeriodAiExplanation: false
  });
}

/** Read-only characterization. This is test infrastructure, not a new production authority. */
export function characterize(run: ProductAnalysisRun) {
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
  const technicalStages = Object.fromEntries(CAREER_EVIDENCE_EXPLORER_STAGES.map(stage => [
    stage, view.evidence.filter(row => deriveCareerOccurrenceStage(row.technical.source, row.id, view.narrativeProjection?.groups) === stage).length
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
    // Diagnostic only, not an assertion of undesirable current rendering (CF-12).
    punctuationOnlyEvidenceIds: view.evidence.filter(row => /^[\s.,;:!?-]+$/.test(row.explanation)).map(row => row.id)
  };

  return { career, conclusion, c11, artifacts, view, insights, report, counts };
}

type Characterized = ReturnType<typeof characterize>;

function requireValue<T>(value: T | undefined | null, label: string): T {
  if (value === undefined || value === null) {
    throw new Error(`CAREER-FIX-01 baseline blocked: missing ${label}`);
  }
  return value;
}

const LEVEL_KEYS = ['md', 'ad', 'pd'] as const;
const PRODUCT_LEVELS = ['MD', 'AD', 'PD'] as const;

/**
 * P1-02: fixture-declared producer availability. Every expectation in the
 * registry names exactly which canonical artifacts must exist; nothing here
 * is conditional on the run happening to produce them.
 */
function assertProducerAvailability(run: ProductAnalysisRun, result: Characterized, expectation?: CareerBaselineExpectation) {
  const { analysis } = run;
  const { conclusion, artifacts } = result;

  // B04 has exactly two channels: a typed non-fatal failure diagnostic or a
  // result object. They are mutually exclusive by contract — asserted for
  // every run, registry entry or not.
  const hasProfession = conclusion.careerProfessionAnalysis !== undefined;
  const hasFailure = conclusion.professionAnalysisFailure !== undefined;
  expect(hasProfession !== hasFailure).toBe(true);
  if (hasFailure) {
    // Typed failure must not fabricate product-level profession candidates;
    // the product mapper emits no profession object when the B04 analysis
    // is absent (verified by the induced-failure test below).
    expect(analysis.career.profession?.candidates ?? []).toEqual([]);
  }
  if (!expectation) return;

  const producers = expectation.producers;
  expect(artifacts.canonicalExpressionAnalysis !== undefined).toBe(producers.c8ExpressionAnalysis === 'PRESENT');
  expect(artifacts.canonicalDashaAnalysis !== undefined).toBe(producers.c9DashaAnalysis === 'PRESENT');
  expect(artifacts.canonicalD10Analysis !== undefined).toBe(producers.c10D10Analysis === 'PRESENT');
  expect(conclusion.careerAnalyticalAxes !== undefined).toBe(producers.b01AnalyticalAxes === 'PRESENT');
  expect(conclusion.careerOutcomeAnalysis !== undefined).toBe(producers.b02OutcomeAnalysis === 'PRESENT');
  expect(analysis.career.pathwayPotential !== undefined).toBe(producers.b05PathwayPotential === 'PRESENT');
  expect(conclusion.careerEventTimeline !== undefined).toBe(producers.b06EventTimeline === 'PRESENT');
  expect(hasProfession).toBe(producers.b04ProfessionAnalysis === 'PRESENT');
  expect(hasFailure).toBe(producers.b04ProfessionFailure === 'PRESENT');
}

/** P2-01: semantic identity namespace and C11/root reference integrity. */
function assertEvidenceIdentityIntegrity(run: ProductAnalysisRun, result: Characterized) {
  const { career, c11 } = result;

  // Every canonical occurrence resolves a non-null semantic identity; the
  // unresolved sentinel must never leak into the canonical graph.
  for (const row of career.evidence) {
    expect(tryResolveSemanticIdentity(row)).not.toBeNull();
  }

  // Root links resolve only against semantic identityKey values, never
  // occurrence IDs or producer source IDs.
  expect(validateDomainEvidenceRootLinks(career.evidence).isValid).toBe(true);

  // C11 references are semantic identities (identityKey namespace), not
  // occurrence IDs. validateC11References enforces the same boundary; the
  // explicit set check below makes the namespace visible in this test.
  const producedSemanticIds = new Set(
    career.evidence
      .map(row => tryResolveC11SemanticIdentity(row))
      .filter((id): id is string => id !== null)
  );
  const c11ReferenceIds = c11.evidenceIds ?? [];
  expect(c11ReferenceIds.length).toBeGreaterThan(0);
  for (const reference of c11ReferenceIds) {
    expect(producedSemanticIds.has(reference)).toBe(true);
  }
  expect(validateC11References(career.evidence, c11).valid).toBe(true);
  expect(validateC11References(career.evidence, c11).requiredMissing).toEqual([]);

  // Acceptance-boundary validators stored on the conclusion must agree.
  expect(result.conclusion.c11ValidationStatus?.valid).toBe(true);
  expect(result.conclusion.c11ValidationStatus?.requiredMissing).toEqual([]);
  expect(result.conclusion.evidenceContinuityReport?.valid).toBe(true);
}

/**
 * P2-03: Dasha availability and bidirectional period parity BEFORE any
 * evidence-reference check. C9 level results, the product period rows, the
 * C11-embedded hierarchy and the explorer view must all describe the same
 * three periods.
 */
function assertDashaParity(run: ProductAnalysisRun, result: Characterized, expectation?: CareerBaselineExpectation) {
  const { analysis } = run;
  const { c11, artifacts, view } = result;
  const dasha = requireValue(artifacts.canonicalDashaAnalysis, 'C9 canonicalDashaAnalysis');
  const hierarchy = requireValue(dasha.hierarchy, 'C9 hierarchy');
  const productPeriods = analysis.career.activation.dasha.periods;

  // Availability preconditions: exactly one result per level, unique levels.
  const c9Levels = LEVEL_KEYS.map(key => requireValue(dasha[key], `C9 ${key.toUpperCase()} level`));
  expect(new Set(c9Levels.map(level => level.level)).size).toBe(3);
  expect(productPeriods.length).toBe(3);
  expect(new Set(productPeriods.map(period => period.level)).size).toBe(3);
  expect([...productPeriods.map(period => period.level)].sort()).toEqual([...PRODUCT_LEVELS].sort());

  // Bidirectional parity: every C9 level has exactly one product period and
  // every product period maps back to a C9 level with the same planet,
  // effect, direction and period identity.
  for (const key of LEVEL_KEYS) {
    const productLevel = key.toUpperCase();
    const c9Level = requireValue(dasha[key], `C9 ${productLevel}`);
    const product = productPeriods.find(period => period.level === productLevel);
    const viewPeriod = view.dasha.periods.find(period => period.level === productLevel);
    expect(product).toBeDefined();
    expect(viewPeriod).toBeDefined();
    expect(product?.planet).toBe(c9Level.planet);
    expect(product?.effect).toBe(c9Level.effect);
    expect(product?.direction).toBe(c9Level.direction);
    expect(product?.periodId).toBe(c9Level.periodId);
    // Product role vocabulary maps PRIMARY_DRIVER -> PRIMARY; other roles pass through.
    expect(product?.role).toBe(c9Level.role === 'PRIMARY_DRIVER' ? 'PRIMARY' : c9Level.role);

    // The C11-embedded hierarchy carries the same per-level result.
    const c11Level = c11.dashaHierarchy?.[key];
    expect(c11Level?.effect).toBe(c9Level.effect);
    expect(c11Level?.direction).toBe(c9Level.direction);
    expect(c11Level?.periodId).toBe(c9Level.periodId);

    // Period evidence parity, both directions: the product row references
    // exactly the C9 aggregate occurrence for the level plus that level's
    // hierarchy rule rows — no more, no fewer.
    const aggregate = dasha.evidence.find(row => row.level === productLevel);
    const hierarchyIds = new Set(
      (hierarchy[key].evidence ?? []).map(row => row.id)
    );
    const expectedIds = new Set([requireValue(aggregate, `C9 aggregate evidence ${productLevel}`).id, ...hierarchyIds]);
    expect(new Set(product?.evidenceIds ?? [])).toEqual(expectedIds);
    expect(product?.evidenceIds?.length).toBe(expectedIds.size);
    expect(viewPeriod?.evidenceIds).toEqual(product?.evidenceIds ?? []);
  }

  // Aggregate C9 availability fields are pinned by the registry baseline when
  // present; the structural preconditions above hold for every run.
  if (expectation) {
    expect(hierarchy.resolutionStatus).toBe(expectation.baseline.c9.resolutionStatus);
  }
}

/** P2-02: selector-level authority parity across Insights, Detailed and Technical. */
function assertSelectorParity(run: ProductAnalysisRun, result: Characterized) {
  const { analysis } = run;
  const { career, c11, view, insights, report } = result;
  const synthesis = analysis.career.synthesis;
  const productCareer = analysis.career;
  const viewEvidenceIds = new Set(view.evidence.map(row => row.id));

  // --- Insights selector -------------------------------------------------
  const outlook = insights.outlook;
  expect(outlook.verdictExists).toBe(Boolean(synthesis?.finalStatus));
  expect(outlook.finalStatus).toBe(synthesis?.finalStatus);
  expect(outlook.finalDirection).toBe(synthesis?.finalDirection);
  expect(outlook.finalStrength).toBe(synthesis?.finalStrength);
  expect(outlook.confidence).toBe(synthesis?.confidence);
  expect(outlook.confidence).toBe(c11.confidence);
  expect(outlook.confidenceSource).toBe(synthesis?.confidence ? 'C11_SYNTHESIS' : 'UNAVAILABLE');
  // Natal context is explicitly the natal promise projection, never C11.
  expect(outlook.natalStrength).toBe(productCareer.promise.strength);
  expect(outlook.natalConfidence).toBe(productCareer.promise.confidence);
  expect(outlook.coverageComplete).toBe(view.interpretationStates.coverageComplete);
  expect(outlook.p4Explainable).toBe(view.interpretationStates.p4Explainable);
  expect(outlook.p4SourcesSufficient).toBe(view.interpretationStates.p4SourcesSufficient);
  expect(outlook.p4Limitations).toEqual(
    (view.integratedInterpretation?.limitations ?? []).map(limitation => limitation.code)
  );

  // Support/challenge factors are a gated subset of explorer evidence rows;
  // every rendered factor must trace to a real view evidence occurrence and
  // keep its direction bucket.
  for (const factor of insights.strengths.factors) {
    expect(viewEvidenceIds.has(factor.evidence.id)).toBe(true);
    expect(factor.evidence.direction).toBe('SUPPORT');
    expect(['DISPLAYABLE', 'PARTIAL']).toContain(factor.eligibility);
    if (factor.neutralCopy) expect(factor.evidence.explanation.text).toBe('');
  }
  for (const factor of insights.challenges.factors) {
    expect(viewEvidenceIds.has(factor.evidence.id)).toBe(true);
    expect(factor.evidence.direction).toBe('CHALLENGE');
    expect(['DISPLAYABLE', 'PARTIAL']).toContain(factor.eligibility);
    if (factor.neutralCopy) expect(factor.evidence.explanation.text).toBe('');
  }
  for (const diagnostic of insights.suppressionDiagnostics) {
    expect(viewEvidenceIds.has(diagnostic.evidenceId)).toBe(true);
    expect([
      'IDENTITY_CONFLICT', 'SOURCE_ABSENT', 'ASSESSMENT_UNAVAILABLE',
      'ASSESSMENT_MISSING', 'LINKAGE_UNRESOLVED'
    ]).toContain(diagnostic.reason);
  }

  // Narrowed projections must carry the view-model fields verbatim.
  expect(insights.expression.status).toBe(view.expression.status);
  expect(insights.expression.candidates).toEqual(view.expression.candidates);
  expect(insights.d10.relationship).toBe(view.d10.relationship);
  expect(insights.profession.status).toBe(view.profession.status);
  expect(insights.profession.d10Status).toBe(view.profession.d10Status);
  expect(insights.profession.rankingStatus).toBe(view.profession.ranking.status);
  expect(insights.profession.candidates.length).toBe(view.profession.candidates.length);
  const rankedIds = new Set(
    (view.profession.ranking.status === 'AVAILABLE' || view.profession.ranking.status === 'PARTIAL'
      ? view.profession.ranking.rankedCandidates
      : []
    ).flatMap(entry => [entry.candidateId, ...entry.supportingCandidateIds])
  );
  insights.profession.candidates.forEach((candidate, index) => {
    const source = view.profession.candidates[index];
    expect(candidate.candidateId).toBe(source.candidateId);
    expect(candidate.family).toBe(source.family);
    expect(candidate.d10Status).toBe(source.d10Status);
    const independentlyEligible = source.rankingAssessment?.eligible ?? rankedIds.has(candidate.candidateId);
    expect(candidate.rankingEligibility).toBe(independentlyEligible ? 'ELIGIBLE' : 'NOT_ESTABLISHED');
    expect(candidate.rankingResult !== undefined).toBe(rankedIds.has(candidate.candidateId));
  });
  if (view.pathwayPotential) {
    expect(insights.pathways?.verdict).toBe(view.pathwayPotential.verdict);
    expect(insights.pathways?.status).toBe(view.pathwayPotential.status);
    expect(insights.pathways?.employment.status).toBe(view.pathwayPotential.employment.status);
    expect(insights.pathways?.independent.status).toBe(view.pathwayPotential.independent.status);
  } else {
    expect(insights.pathways).toBeUndefined();
  }
  expect(insights.dasha.status).toBe(view.dasha.status);
  expect(insights.dasha.currentActivation).toBe(view.dasha.currentActivation);
  expect(insights.dasha.currentPressure).toBe(view.dasha.currentPressure);
  expect(insights.dasha.periods.length).toBe(view.dasha.periods.length);
  insights.dasha.periods.forEach((period, index) => {
    const source = view.dasha.periods[index];
    expect(period.level).toBe(source.level);
    expect(period.planet).toBe(source.planet);
    expect(period.direction).toBe(source.direction);
    expect(period.effect).toBe(source.effect);
    expect(period.start).toBe(source.start);
    expect(period.end).toBe(source.end);
    expect(period.conditionAssessment).toBe(source.conditionAssessment);
  });
  expect(insights.transit.present).toBe(productCareer.activation.transit !== undefined);
  if (insights.transit.present) {
    expect(insights.transit.status).toBe(view.transit.status);
    expect(insights.transit.effect).toBe(String(view.transit.effect));
  }
  expect(insights.axes?.timing.status).toBe(view.analyticalAxes?.timing.status);
  expect(insights.axes?.timing.result?.candidateWindows).toEqual(
    view.analyticalAxes?.timing.result?.candidateWindows.map(window => ({
      level: window.level, planet: window.planet, dated: window.dated,
      start: window.start, end: window.end, direction: window.direction, effect: window.effect
    }))
  );
  expect(insights.eventTimeline?.status).toBe(view.eventTimeline?.status);
  // Event-timeline state is a documented first-match derivation, not a score.
  const suppressedDiagnostics = new Set([
    'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED',
    'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE'
  ]);
  const hasSuppressed = view.eventTimelineDiagnostics.some(code => suppressedDiagnostics.has(code));
  if (!view.eventTimeline) expect(insights.eventTimelineState).toBe('ABSENT');
  else if (view.eventTimeline.status === 'UNAVAILABLE') expect(insights.eventTimelineState).toBe('UNAVAILABLE');
  else if (hasSuppressed) expect(insights.eventTimelineState).toBe('SUPPRESSED');
  else expect(insights.eventTimelineState).toBe(
    view.eventTimeline.genericWindows.length === 0 ? 'EXECUTED_EMPTY' : 'WINDOWS_AVAILABLE'
  );
  if (insights.eventTimelineState !== 'WINDOWS_AVAILABLE') {
    expect(insights.eventTimeline?.genericWindows ?? []).toEqual([]);
  }

  // --- Detailed (deterministic report) selector --------------------------
  expect(report.asOf).toBe(analysis.asOf);
  expect(report.outlook.finalStatus).toBe(synthesis?.finalStatus);
  expect(report.outlook.finalDirection).toBe(synthesis?.finalDirection);
  expect(report.outlook.finalStrength).toBe(synthesis?.finalStrength);
  expect(report.outlook.confidence).toBe(synthesis?.confidence ?? view.conclusion.confidence);
  expect(report.outlook.confidenceProvenance.sourceLayer).toBe('C11');
  expect(report.promise.strength).toBe(String(view.promise.strength));
  expect(report.promise.manifestations).toEqual(view.promise.manifestations);
  expect(report.development.professionStatus).toBe(view.profession.ranking.status);
  expect(report.development.professionFamilies.length).toBe(view.profession.candidates.length);
  report.development.professionFamilies.forEach((family, index) => {
    const source = view.profession.candidates[index];
    expect(family.candidateId).toBe(source.candidateId);
    expect(family.family).toBe(source.family);
    expect(family.basis).toBe(source.basis);
    expect(family.d10Status).toBe(source.d10Status);
    expect(family.ruleId).toBe(source.ruleId);
  });
  if (view.pathwayPotential) {
    expect(report.development.pathwayStatus).toBe(view.pathwayPotential.status);
    expect(report.development.pathwayVerdict).toBe(view.pathwayPotential.verdict);
  }
  expect(report.periods.status).toBe(view.dasha.status);
  expect(report.periods.hierarchyStatus).toBe(view.dasha.currentActivation ?? 'UNKNOWN');
  expect(report.periods.items.length).toBe(view.dasha.periods.length);
  report.periods.items.forEach((period, index) => {
    const source = view.dasha.periods[index];
    expect(period.level).toBe(source.level);
    expect(period.planet).toBe(source.planet);
    expect(period.direction).toBe(source.direction);
    expect(period.effect).toBe(String(source.effect));
    expect(period.start).toBe(source.start);
    expect(period.end).toBe(source.end);
    expect(period.evidenceIds).toEqual(source.evidenceIds);
  });
  // Report factor buckets are the explorer rows split by direction.
  expect(report.factors.supporting.length).toBe(view.evidence.filter(row => row.direction === 'SUPPORT').length);
  expect(report.factors.challenging.length).toBe(view.evidence.filter(row => row.direction === 'CHALLENGE').length);
  for (const factor of report.factors.supporting) {
    expect(viewEvidenceIds.has(factor.id)).toBe(true);
    expect(factor.direction).toBe('SUPPORT');
  }
  for (const factor of report.factors.challenging) {
    expect(viewEvidenceIds.has(factor.id)).toBe(true);
    expect(factor.direction).toBe('CHALLENGE');
  }
  expect(report.events.status).toBe(view.eventTimeline?.status ?? 'UNAVAILABLE');
  expect(report.events.windows.length).toBe(view.eventTimeline?.genericWindows.length ?? 0);
  expect(report.limitations.items.every(item => typeof item.messageKey === 'string')).toBe(true);

  // --- Technical (view model) selector ------------------------------------
  // Conclusion counts are recomputed over the same explorer rows the report
  // projects; role and direction stay orthogonal dimensions.
  expect(view.conclusion.primaryEvidenceCount).toBe(view.evidence.filter(row => row.role === 'PRIMARY').length);
  expect(view.conclusion.supportingEvidenceCount).toBe(view.evidence.filter(row => row.direction === 'SUPPORT').length);
  expect(view.conclusion.challengingEvidenceCount).toBe(view.evidence.filter(row => row.direction === 'CHALLENGE').length);
  expect(view.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
  expect(view.conclusion.integratedSynthesisAvailable).toBe(true);
  // Qualifications projection is a pure passthrough of product qualifications;
  // the current DTO carries no verified modifier linkage (CF-01, documented
  // in the audit) — parity is asserted, emptiness is not treated as correct.
  expect(view.qualifications.length).toBe(productCareer.qualifications?.length ?? 0);
  productCareer.qualifications?.forEach((qualification, index) => {
    expect(view.qualifications[index].type).toBe(qualification.type);
    expect(view.qualifications[index].severity).toBe(qualification.severity);
    expect(view.qualifications[index].description).toBe(qualification.description);
  });
  expect(view.hero.status).toBe(analysis.status);
  expect(view.hero.confidence).toBe(productCareer.promise.confidence);
}

/** Architectural invariants that must hold for every fixture at any registry version. */
function assertAuthority(run: ProductAnalysisRun, result: Characterized, expectation?: CareerBaselineExpectation) {
  const { analysis } = run;
  const { career, c11, view, counts } = result;
  expect(['READY', 'PARTIAL']).toContain(analysis.status);
  expect(analysis.ai.status).toBe('UNAVAILABLE');
  expect(career.domain).toBe('CAREER');
  expect(career.asOf).toBe(analysis.asOf);
  expect(career.evidence.length).toBeGreaterThan(0);
  expect(counts.uniqueCanonicalOccurrenceIds).toBe(counts.canonicalOccurrenceCount);
  expect(counts.uniqueResolvedCanonicalIdentities).toBeLessThanOrEqual(counts.canonicalOccurrenceCount);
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
  expect(result.insights.outlook).toMatchObject(outlook);
  expect(result.report.outlook).toMatchObject(outlook);
  expect(Object.values(counts.technicalStages).reduce((sum, count) => sum + count, 0))
    .toBe(counts.explorerOccurrenceRowCount);

  const explorerIds = new Set(view.evidence.map(row => row.id));
  expect(explorerIds.size).toBe(view.evidence.length);

  // B-series are sibling projections, not alternate final Career scores.
  expect(result.conclusion.careerAnalyticalAxes).toBeDefined();
  expect(result.conclusion.careerOutcomeAnalysis).toBeDefined();
  expect(result.conclusion.careerEventTimeline).toBeDefined();
  expect(analysis.career.pathwayPotential).toBeDefined();

  // C8 -> product expression projection. When the canonical artifact exists
  // the product candidates must mirror it exactly; when it does not, the
  // product layer must not invent candidates.
  const c8 = result.artifacts.canonicalExpressionAnalysis;
  if (c8) {
    const expectedExpressionCandidates = c8.expressions.map(candidate => ({
      expressionId: candidate.expressionId,
      expressionType: candidate.expressionType,
      qualificationStatus: candidate.qualificationStatus
    }));
    expect(analysis.career.expression?.candidates).toEqual(expectedExpressionCandidates);
    expect(view.expression.candidates).toEqual(expectedExpressionCandidates);
  } else {
    expect(analysis.career.expression?.candidates ?? []).toEqual([]);
    expect(view.expression.candidates).toEqual([]);
  }

  // B04 candidate and ranking projections stay aligned across domain,
  // product and view boundaries. The failure channel was already asserted
  // mutually exclusive in assertProducerAvailability.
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
    expect(analysis.career.profession?.candidates ?? []).toEqual([]);
    expect(view.profession.candidates).toEqual([]);
  }

  // These runs supply no observed outcome facts. The B02/B06 contracts must
  // never turn chart-derived indications into user-reported events.
  expect(analysis.career.outcomeQualification?.observedOutcomes).toEqual([]);
  const timeline = result.conclusion.careerEventTimeline;
  expect(timeline?.observedOutcomeReportIds).toEqual([]);
  expect(analysis.career.eventTimeline?.status).toBe(timeline?.status);
  expect(analysis.career.eventTimeline?.guaranteedEventsAvailable).toBe(false);

  assertProducerAvailability(run, result, expectation);
  assertEvidenceIdentityIntegrity(run, result);
  assertDashaParity(run, result, expectation);
  assertSelectorParity(run, result);
}

/** P1-01: compare verified baseline projections recorded at the registry version. */
function assertBaselineExpectations(run: ProductAnalysisRun, result: Characterized, expectation: CareerBaselineExpectation) {
  const { analysis } = run;
  const { c11, conclusion, artifacts, view, insights, report, counts } = result;
  const baseline = expectation.baseline;
  const c9 = requireValue(artifacts.canonicalDashaAnalysis, 'C9 canonicalDashaAnalysis');
  const c10 = requireValue(artifacts.canonicalD10Analysis, 'C10 canonicalD10Analysis');
  const c8 = requireValue(artifacts.canonicalExpressionAnalysis, 'C8 canonicalExpressionAnalysis');
  const profession = requireValue(conclusion.careerProfessionAnalysis, 'B04 careerProfessionAnalysis');
  const axes = requireValue(conclusion.careerAnalyticalAxes, 'B01 careerAnalyticalAxes');
  const outcome = requireValue(conclusion.careerOutcomeAnalysis, 'B02 careerOutcomeAnalysis');
  const timeline = requireValue(conclusion.careerEventTimeline, 'B06 careerEventTimeline');
  const pathway = requireValue(analysis.career.pathwayPotential, 'B05 pathwayPotential');

  expect.soft(analysis.status).toBe(baseline.productStatus);

  expect.soft({
    finalStatus: c11.finalStatus,
    finalDirection: c11.finalDirection,
    finalStrength: c11.finalStrength,
    confidence: c11.confidence,
    confidenceCoverage: c11.confidenceCoverage?.status,
    natalDirection: c11.natalDirection,
    natalStrength: c11.natalStrength,
    expressionStatus: c11.expressionStatus,
    d10Direction: c11.d10Direction,
    d10Effect: c11.d10Effect,
    dashaEffect: c11.dashaEffect,
    dashaResolutionStatus: c11.dashaResolutionStatus,
    dashaDirection: c11.dashaDirection,
    timingStatus: c11.timingStatus,
    transitDirection: c11.transitDirection,
    currentPressure: c11.currentPressure,
    evidenceIdCount: c11.evidenceIds?.length,
    expressionCount: c11.expressions?.length,
    strongestExpressionCount: c11.strongestExpressions?.length,
    challengedExpressionCount: c11.challengedExpressions?.length,
    confidenceReasonCodes: c11.confidenceReasons?.map(reason => reason.code)
  }).toEqual({
    ...baseline.c11,
    // E-03 removes generated source/rule identities. The existing quality
    // policy reports the resulting missing provenance; confidence stays fixed.
    confidenceReasonCodes: ['EVIDENCE_QUALITY_MODERATE', ...baseline.c11.confidenceReasonCodes]
  });

  expect.soft({
    resolutionStatus: c9.resolutionStatus,
    overallEffect: c9.overallEffect,
    overallDirection: c9.overallDirection,
    overallStrength: c9.overallStrength,
    dominantLevel: c9.dominantLevel,
    governingLevel: c9.governingLevel,
    semanticStatus: c9.semanticStatus,
    diagnosticCodes: c9.diagnosticCodes,
    levels: Object.fromEntries(LEVEL_KEYS.map(key => {
      const level = requireValue(c9[key], `C9 ${key}`);
      return [key, {
        planet: level.planet,
        role: level.role,
        effect: level.effect,
        direction: level.direction,
        strength: level.strength,
        conditionAssessment: level.conditionAssessment,
        afflictionAssessed: level.afflictionAssessed,
        evidenceBasis: level.evidenceBasis,
        expressionAnalysisStatus: level.expressionAnalysisStatus,
        periodId: level.periodId
      }];
    }))
  }).toEqual(baseline.c9);

  expect.soft({
    availability: c10.availability,
    relationship: c10.relationship,
    natalDirection: c10.natalDirection,
    natalStrength: c10.natalStrength,
    d10Effect: c10.d10Effect,
    d10Direction: c10.d10Direction,
    d10Strength: c10.d10Strength,
    qualifiedDirection: c10.qualifiedDirection,
    qualifiedStrength: c10.qualifiedStrength,
    natalPromisePreserved: c10.natalPromisePreserved,
    expressionQualificationCount: c10.expressionQualifications?.length,
    diagnostics: c10.diagnostics
  }).toEqual(baseline.c10);

  expect.soft(c8.status).toBe(baseline.c8.status);
  expect.soft(c8.expressions.map(expression => ({
    expressionType: expression.expressionType,
    qualificationStatus: expression.qualificationStatus
  }))).toEqual(baseline.c8.expressions);

  expect.soft({
    version: axes.version,
    promise: axes.promise.status,
    activation: axes.activation.status,
    sustainability: axes.sustainability.status,
    risk: axes.risk.status,
    timing: axes.timing.status
  }).toEqual(baseline.b01);

  expect.soft({
    status: outcome.status,
    candidateOutcomeCount: outcome.candidateOutcomes.length,
    observedOutcomeCount: outcome.observedOutcomes.length,
    diagnostics: outcome.diagnostics,
    guaranteedOutcomeAvailable: outcome.guaranteedOutcomeAvailable,
    numericProbabilityAvailable: outcome.numericProbabilityAvailable
  }).toEqual(baseline.b02);

  expect.soft({
    status: profession.status,
    diagnostics: profession.diagnostics,
    stageCounts: profession.stageCounts,
    candidates: profession.candidates.map(candidate => ({
      domain: candidate.domain,
      family: candidate.family,
      d10Status: candidate.d10Status,
      basis: candidate.basis,
      ruleId: candidate.ruleId
    })),
    mappedTypes: profession.mappedTypes,
    unresolvedExpressionTypes: profession.unresolvedExpressionTypes,
    missingInputs: profession.missingInputs,
    ranking: {
      policyVersion: profession.ranking?.policyVersion,
      status: profession.ranking?.status,
      rankedCandidateCount: profession.ranking?.rankedCandidates.length,
      diagnostics: profession.ranking?.diagnostics
    }
  }).toEqual(baseline.b04);

  expect.soft({
    status: pathway.status,
    verdict: pathway.verdict,
    employmentStatus: pathway.employment.status,
    independentStatus: pathway.independent.status
  }).toEqual(baseline.b05);

  expect.soft({
    status: timeline.status,
    eventCandidateCount: timeline.eventCandidates.length,
    genericWindowCount: timeline.genericWindows.length,
    observedOutcomeReportIdCount: timeline.observedOutcomeReportIds.length,
    allTaxonomyReleaseDisabled: timeline.taxonomy.every(rule => !rule.releaseEnabled),
    guaranteedEventsAvailable: timeline.guaranteedEventsAvailable,
    diagnostics: timeline.diagnostics
  }).toEqual(baseline.b06);

  expect.soft({
    canonicalOccurrenceCount: counts.canonicalOccurrenceCount,
    uniqueCanonicalOccurrenceIds: counts.uniqueCanonicalOccurrenceIds,
    uniqueResolvedCanonicalIdentities: counts.uniqueResolvedCanonicalIdentities,
    productOccurrenceRowCount: counts.productOccurrenceRowCount,
    explorerOccurrenceRowCount: counts.explorerOccurrenceRowCount,
    technicalStages: counts.technicalStages
  }).toEqual(baseline.counts);

  const selectorBaseline = baseline.selectors;
  expect.soft({
    confidence: view.conclusion.confidence,
    confidenceSource: view.conclusion.confidenceSource,
    headlineSource: view.conclusion.headlineSource,
    integratedSynthesisAvailable: view.conclusion.integratedSynthesisAvailable,
    primaryEvidenceCount: view.conclusion.primaryEvidenceCount,
    supportingEvidenceCount: view.conclusion.supportingEvidenceCount,
    challengingEvidenceCount: view.conclusion.challengingEvidenceCount
  }).toEqual(selectorBaseline.viewConclusion);

  expect.soft({
    strengthFactorCount: insights.strengths.factors.length,
    challengeFactorCount: insights.challenges.factors.length,
    strengthsHasSuppressed: insights.strengths.hasSuppressedFactors,
    challengesHasSuppressed: insights.challenges.hasSuppressedFactors,
    riskAssessment: insights.riskAssessment,
    manifestationCount: insights.manifestations.length,
    expressionStatus: insights.expression.status,
    expressionCandidateCount: insights.expression.candidates.length,
    d10Relationship: insights.d10.relationship,
    professionStatus: insights.profession.status,
    professionD10Status: insights.profession.d10Status,
    professionRankingStatus: insights.profession.rankingStatus,
    professionCandidateCount: insights.profession.candidates.length,
    pathwayVerdict: insights.pathways?.verdict,
    pathwayStatus: insights.pathways?.status,
    employmentStatus: insights.pathways?.employment.status,
    independentStatus: insights.pathways?.independent.status,
    dashaStatus: insights.dasha.status,
    dashaCurrentActivation: insights.dasha.currentActivation,
    dashaCurrentPressure: insights.dasha.currentPressure,
    dashaPeriods: insights.dasha.periods.map(period => ({
      level: period.level, planet: period.planet, direction: period.direction,
      effect: period.effect, conditionAssessment: period.conditionAssessment
    })),
    transitPresent: insights.transit.present,
    transitStatus: insights.transit.status,
    transitEffect: insights.transit.effect,
    timingAxisStatus: insights.axes?.timing.status,
    timingCandidateWindowCount: insights.axes?.timing.result?.candidateWindows.length,
    eventTimelineStatus: insights.eventTimeline?.status,
    eventTimelineWindowCount: insights.eventTimeline?.genericWindows.length,
    eventTimelineState: insights.eventTimelineState,
    suppressionDiagnosticCount: insights.suppressionDiagnostics.length,
    p4Limitations: insights.outlook.p4Limitations
  }).toEqual(selectorBaseline.insights);

  expect.soft({
    finalStatus: report.outlook.finalStatus,
    finalDirection: report.outlook.finalDirection,
    finalStrength: report.outlook.finalStrength,
    confidence: report.outlook.confidence,
    promiseStrength: report.promise.strength,
    professionStatus: report.development.professionStatus,
    professionFamilyCount: report.development.professionFamilies.length,
    pathwayVerdict: report.development.pathwayVerdict,
    pathwayStatus: report.development.pathwayStatus,
    periodStatus: report.periods.status,
    periodHierarchyStatus: report.periods.hierarchyStatus,
    periodItemCount: report.periods.items.length,
    supportingFactorCount: report.factors.supporting.length,
    challengingFactorCount: report.factors.challenging.length,
    eventStatus: report.events.status,
    eventWindowCount: report.events.windows.length,
    limitationKeys: report.limitations.items.map(item => item.messageKey)
  }).toEqual(selectorBaseline.report);
}

/**
 * P2-04: the stable semantic projections must be identical across repeat
 * runs at the same as-of. Only documented volatile metadata is excluded:
 * service envelopes, wall-clock/request IDs and AI payloads (disabled here).
 * Everything compared is derived deterministically from birth input + asOf.
 */
function stableProjection(run: ProductAnalysisRun, result: Characterized) {
  const { analysis } = run;
  const { career, conclusion, c11, artifacts, view, insights, report, counts } = result;
  return {
    analysis: {
      status: analysis.status,
      asOf: analysis.asOf,
      analysisId: analysis.analysisId,
      engineVersion: analysis.engineVersion,
      rulesVersion: analysis.rulesVersion,
      methodology: analysis.methodology,
      versionManifest: analysis.versionManifest,
      birth: analysis.birth,
      chart: analysis.chart,
      career: analysis.career,
      warnings: analysis.warnings,
      confidenceMetadata: analysis.confidenceMetadata
    },
    canonicalEvidence: career.evidence,
    conclusionData: {
      c11ValidationStatus: conclusion.c11ValidationStatus,
      evidenceContinuityReport: conclusion.evidenceContinuityReport,
      careerAnalyticalAxes: conclusion.careerAnalyticalAxes,
      careerOutcomeAnalysis: conclusion.careerOutcomeAnalysis,
      careerEventTimeline: conclusion.careerEventTimeline,
      careerProfessionAnalysis: conclusion.careerProfessionAnalysis,
      professionAnalysisFailure: conclusion.professionAnalysisFailure,
      careerTrajectory: conclusion.careerTrajectory,
      careerEvents: conclusion.careerEvents,
      careerIntegratedInterpretation: conclusion.careerIntegratedInterpretation
    },
    c11,
    artifacts: {
      c8: artifacts.canonicalExpressionAnalysis,
      c9: artifacts.canonicalDashaAnalysis,
      c10: artifacts.canonicalD10Analysis
    },
    view,
    insights,
    report,
    counts
  };
}

describe('CAREER-FIX-01 production Career characterization (AI execution disabled)', () => {
  for (const fixture of FIXTURES) {
    const expectation = getCareerBaselineExpectation(fixture.id);
    it(`anchors verified baseline and invariants: ${fixture.id}`, async () => {
      expect(expectation.registryVersion).toBe(CAREER_BASELINE_REGISTRY_VERSION);
      expect(expectation.asOf).toBe(fixture.asOf);
      const run = await analyze(fixture.birth, fixture.asOf);
      const result = characterize(run);
      assertAuthority(run, result, expectation);
      assertBaselineExpectations(run, result, expectation);
    });

    it(`repeats stable semantic projections deterministically: ${fixture.id}`, async () => {
      const runA = await analyze(fixture.birth, fixture.asOf);
      const runB = await analyze(fixture.birth, fixture.asOf);
      expect(stableProjection(runB, characterize(runB))).toEqual(stableProjection(runA, characterize(runA)));
    });
  }

  it('enforces the B04 typed-failure XOR contract on every fixture', async () => {
    for (const fixture of FIXTURES) {
      const run = await analyze(fixture.birth, fixture.asOf);
      const result = characterize(run);
      const hasProfession = result.conclusion.careerProfessionAnalysis !== undefined;
      const hasFailure = result.conclusion.professionAnalysisFailure !== undefined;
      expect(hasProfession !== hasFailure).toBe(true);
      if (hasFailure) {
        expect(result.conclusion.professionAnalysisFailure?.error).toBeTruthy();
        expect(result.conclusion.professionAnalysisFailure?.message).toBeTruthy();
      }
    }
  });

  // P1-02: exercise the B04 typed-failure boundary through the existing
  // module seam (the same vi.spyOn boundary used by
  // CareerDomainInterpreterV2.test.ts). No production seam is added; the
  // induced failure must propagate through the real product path so that
  // conclusion, product mapping and all three selectors preserve their
  // documented unavailable states.
  it('surfaces an induced B04 typed failure without fabricating profession output', async () => {
    const professionEngine = await import('../../../domain/career/careerProfession/careerProfessionEngine');
    const spy = vi.spyOn(professionEngine, 'buildCareerProfessionAnalysis')
      .mockImplementation(() => {
        throw new Error('CAREER-FIX-01 induced profession engine failure');
      });
    try {
      const fixture = FIXTURES[0];
      const run = await analyze(fixture.birth, fixture.asOf);
      const result = characterize(run);

      // XOR contract: exactly one channel carries the B04 outcome.
      const hasProfession = result.conclusion.careerProfessionAnalysis !== undefined;
      const hasFailure = result.conclusion.professionAnalysisFailure !== undefined;
      expect(hasProfession).toBe(false);
      expect(hasFailure).toBe(true);
      expect(hasProfession !== hasFailure).toBe(true);

      // The typed failure retains the thrown error identity and message.
      const failure = result.conclusion.professionAnalysisFailure;
      expect(failure?.error).toBe('Error');
      expect(failure?.message).toContain('CAREER-FIX-01 induced profession engine failure');

      // No profession candidates are fabricated at any layer.
      expect(run.analysis.career.profession).toBeUndefined();
      expect(result.view.profession.candidates).toEqual([]);
      expect(result.insights.profession.candidates).toEqual([]);
      expect(result.report.development.professionFamilies).toEqual([]);

      // Downstream selectors preserve unavailable states end-to-end.
      expect(result.view.profession.available).toBe(false);
      expect(result.view.profession.status).toBe('INSUFFICIENT_DATA');
      expect(result.view.profession.d10Status).toBe('NOT_PROVIDED');
      expect(result.view.profession.ranking.status).toBe('UNAVAILABLE');
      expect(result.view.profession.diagnostics).toContain('PROFESSION_ANALYSIS_NOT_PROVIDED');
      expect(result.insights.profession.status).toBe(result.view.profession.status);
      expect(result.insights.profession.d10Status).toBe(result.view.profession.d10Status);
      expect(result.insights.profession.rankingStatus).toBe(result.view.profession.ranking.status);
      expect(result.report.development.professionStatus).toBe(result.view.profession.ranking.status);

      // The failure is non-fatal: every other authority/invariant still holds.
      assertAuthority(run, result);
    } finally {
      spy.mockRestore();
    }
  });

  it('fails closed when canonical C11 artifacts are absent (producer-unavailable guard)', () => {
    const blocked = {
      analysis: { career: {} },
      snapshot: { pipelineState: { career: { conclusionData: {} } } }
    } as unknown as ProductAnalysisRun;
    expect(() => characterize(blocked)).toThrow('CAREER-FIX-01 baseline blocked');
  });

  it('rejects fixture IDs without a registry entry', () => {
    expect(() => getCareerBaselineExpectation('unregistered-fixture')).toThrow(
      'no registry entry'
    );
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
  const provenance = resolveCaptureProvenance();
  const folder = mkdtempSync(join(tmpdir(), 'coreastro-career-fix01-'));
  const output = join(folder, 'career-baseline.json');
  writeFileSync(output, JSON.stringify({
    captureSchema: 'CAREER-FIX-01-diagnostic-v2',
    registryVersion: CAREER_BASELINE_REGISTRY_VERSION,
    sourceCommitSha: provenance.sourceCommitSha,
    workingTreeClean: provenance.workingTreeClean,
    workingTreeDirtyEntries: provenance.workingTreeDirtyEntries,
    captureAuthority: provenance.captureAuthority,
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
  // Private references have no registry entry; invariants and selector parity
  // still apply, registry-pinned availability/baseline checks are skipped.
  assertAuthority(run, result);
});

/**
 * Actual source provenance for capture metadata; never fabricated.
 * Records both the HEAD commit and working-tree cleanliness. A dirty tree
 * does not block the opt-in diagnostic capture, but the capture is marked
 * NON_AUTHORITATIVE so it cannot be mistaken for a verified baseline.
 */
function resolveCaptureProvenance(): {
  readonly sourceCommitSha: string;
  readonly workingTreeClean: boolean;
  readonly workingTreeDirtyEntries: number;
  readonly captureAuthority: 'AUTHORITATIVE' | 'NON_AUTHORITATIVE_DIRTY_WORKING_TREE' | 'NON_AUTHORITATIVE_UNKNOWN';
} {
  try {
    const sourceCommitSha = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
    const porcelain = execSync('git status --porcelain', { encoding: 'utf8' }).trim();
    const workingTreeClean = porcelain === '';
    const workingTreeDirtyEntries = workingTreeClean ? 0 : porcelain.split('\n').length;
    return {
      sourceCommitSha: sourceCommitSha === '' ? 'UNAVAILABLE' : sourceCommitSha,
      workingTreeClean,
      workingTreeDirtyEntries,
      captureAuthority: workingTreeClean ? 'AUTHORITATIVE' : 'NON_AUTHORITATIVE_DIRTY_WORKING_TREE'
    };
  } catch {
    return {
      sourceCommitSha: 'UNAVAILABLE',
      workingTreeClean: false,
      workingTreeDirtyEntries: -1,
      captureAuthority: 'NON_AUTHORITATIVE_UNKNOWN'
    };
  }
}
