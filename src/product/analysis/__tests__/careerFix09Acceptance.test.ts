import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as CareerDashaIntegration from '../../../domain/career/careerDasha/careerDashaIntegration';
import { createInstance } from 'i18next';
import { resources } from '../../../i18n/resources';
import { createGoldenAcceptanceProductionPipeline, type GoldenAcceptanceProductionResult } from '../../../acceptance/goldenAcceptanceProductionHarness';
import { tryResolveC11SemanticIdentity } from '../../../domain/interpretation/DomainEvidence';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import { validateCareerNarrativeParams } from '../../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
import { renderCareerNarrativeClaim } from '../../../components/career/CareerNarrativeSection';
import { projectCanonicalCareerC11 } from '../../../ai/context/careerIntelligenceProjection';
import { parseChartExport } from '../../../features/chart-export/chartExportService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';

describe.each(['STANDARD', 'MISSING_EVIDENCE'] as const)('FIX-09H production acceptance: %s', fixture => {
  let production: GoldenAcceptanceProductionResult;
  beforeAll(() => {
    production = createGoldenAcceptanceProductionPipeline('CAREER', fixture).run() as GoldenAcceptanceProductionResult;
  });

  it('preserves source identities, coverage, independent conclusion fields and typed narratives', async () => {
    const conclusion = production.career.conclusionData as CareerConclusionData;
    const synthesis = conclusion.canonicalCareerFinalSynthesis!;
    const projection = conclusion.careerNarrativeProjection!;
    const canonicalIds = new Set(production.career.evidence.map(tryResolveC11SemanticIdentity));
    expect(projection.version).toBe('CAREER-NARRATIVE-v1');
    for (const id of [...synthesis.evidenceIds, ...(synthesis.expressionContextEvidenceIds ?? [])]) {
      expect(canonicalIds.has(id), id).toBe(true);
    }
    expect(projection.coverage.map(row => row.scope)).toEqual(['NATAL','EXPRESSION','DASHA','D10','D10_EXPRESSION','TRANSIT']);
    const claims = projection.claims;
    for (const fact of claims.filter(claim => claim.templateKey === 'chartFact')) {
      expect(fact.evidenceIdentityIds).toEqual([]);
      expect(fact.evidenceOccurrenceIds).toEqual([]);
      expect(fact.ruleIds).toEqual([]);
      expect(fact.assessmentRefs.every(ref => ref.startsWith('D10_CHART_FACT:'))).toBe(true);
      expect(fact.assessmentRefs.every(ref => !canonicalIds.has(ref))).toBe(true);
    }
    if (fixture === 'STANDARD') {
      const supportive = claims.filter(claim => claim.templateKey === 'reason' && claim.status === 'READY' &&
        claim.templateParams.family === 'NATAL_RELATIONSHIP' && claim.templateParams.direction === 'SUPPORT');
      expect(supportive.length).toBeGreaterThanOrEqual(1);
      expect(new Set(supportive.map(claim => claim.claimId)).size).toBe(supportive.length);
      for (const claim of supportive) {
        const group = projection.groups.find(group => group.evidenceIdentityIds.includes(claim.evidenceIdentityIds[0]));
        expect(claim.evidenceOccurrenceIds).toEqual(group?.evidenceOccurrenceIds);
      }
      expect(claims.filter(claim => claim.reasonCode === 'CANONICAL_SCOPE_SUMMARY').length).toBeGreaterThan(0);
    }
    expect(new Set(claims.map(claim => claim.claimId)).size).toBe(claims.length);
    expect(claims.map(claim => claim.claimId)).toEqual(claims.map(claim => claim.claimId).sort());
    for (const claim of claims) {
      if (claim.status !== 'READY') continue;
      expect(validateCareerNarrativeParams(claim.templateKey, claim.templateParams)).toBe(true);
      if (claim.claimType === 'QUALIFIED_CONCLUSION' || claim.claimType === 'TRADITIONAL_INTERPRETATION') {
        expect(claim.evidenceIdentityIds.length).toBeGreaterThan(0);
        expect(claim.evidenceIdentityIds.every(id => canonicalIds.has(id))).toBe(true);
        expect(claim.ruleIds.every(id => synthesis.ruleIds.includes(id))).toBe(true);
      }
      if (claim.templateKey === 'natal') expect(claim.templateParams).toEqual({ direction: synthesis.natalDirection, strength: synthesis.natalStrength });
      if (claim.templateKey === 'integrated') expect(claim.templateParams).toEqual({ status: synthesis.finalStatus, direction: synthesis.finalDirection, strength: synthesis.finalStrength, confidence: synthesis.confidence });
      for (const language of ['en','hi']) {
        const i18n = createInstance();
        await i18n.init({ resources, lng: language, fallbackLng: false, defaultNS: 'career', interpolation: { escapeValue: false } });
        const sentence = renderCareerNarrativeClaim(claim, i18n.getFixedT(language, 'career'));
        expect(sentence).not.toContain('narrative.');
        expect(sentence).not.toContain('{{');
        expect(sentence).not.toBe(i18n.t('narrative.unavailable'));
        expect(sentence).toMatch(/[.।]$/);
      }
    }
    if (fixture === 'MISSING_EVIDENCE') expect(claims.find(claim => claim.templateKey === 'integrated')?.status).toBe('UNAVAILABLE');
  });

  it('shares one locale-neutral projection across views and preserves export/snapshot/AI contracts', () => {
    const analysis = production.productAnalysis;
    const saved = JSON.parse(JSON.stringify(analysis)) as typeof analysis;
    const english = selectCareerViewModel(saved, resolveUserFacingCopy('en'));
    const hindi = selectCareerViewModel(saved, resolveUserFacingCopy('hi'));
    expect(english.narrativeProjection).toEqual(analysis.career.narrativeProjection);
    expect(hindi.narrativeProjection).toEqual(english.narrativeProjection);
    for (const [language, view] of [['en', english], ['hi', hindi]] as const) {
      expect(selectCareerInsightsViewModel(saved, view, { language }).narrativeProjection).toEqual(view.narrativeProjection);
    }
    const roundTrip = JSON.parse(JSON.stringify(production.career)) as typeof production.career;
    expect(projectCanonicalCareerC11(roundTrip)).toEqual(projectCanonicalCareerC11(production.career));
    const legacy = { ...roundTrip, conclusionData: { ...roundTrip.conclusionData, careerNarrativeProjection: undefined } };
    expect(projectCanonicalCareerC11(legacy)).toEqual(projectCanonicalCareerC11(roundTrip));
    const exported = production.chartExport.interpretation;
    expect(parseChartExport(JSON.stringify(production.chartExport)).ok).toBe(true);
    if (exported.status !== 'UNAVAILABLE' && exported.value.career.status === 'AVAILABLE') {
      expect(exported.value.career.value.evidence.map(row => ({ id: row.id, source: row.source, ruleId: row.ruleId })))
        .toEqual(analysis.career.evidence.map(row => ({ id: row.id, source: row.source, ruleId: row.ruleId })));
    }
  });
});


it('CW-01D review: a real compatibility-source warning cannot change C11, narrative or user-facing Dasha conclusions', () => {
  const run = () => createGoldenAcceptanceProductionPipeline('CAREER', 'STANDARD').run() as GoldenAcceptanceProductionResult;
  const canonical = run();
  const original = CareerDashaIntegration.buildCareerDashaAnalysis;
  const spy = vi.spyOn(CareerDashaIntegration, 'buildCareerDashaAnalysis').mockImplementation(input => {
    const { temporalSource, ...rest } = input;
    if (temporalSource?.kind !== 'CANONICAL') throw new Error('Expected canonical production input');
    // Same source report and evidence, only the compatibility handoff differs.
    return original({ ...rest, dashaInterpretation: temporalSource.state.dashaInterpretation });
  });
  try {
    const compatibility = run();
    const before = canonical.career.conclusionData as CareerConclusionData;
    const after = compatibility.career.conclusionData as CareerConclusionData;
    const warning = 'C9_TEMPORAL_LEGACY_FALLBACK';
    expect(after.internalArtifacts?.canonicalDashaAnalysis?.diagnosticCodes).toContain(warning);
    expect(before.internalArtifacts?.canonicalDashaAnalysis?.diagnosticCodes).not.toContain(warning);
    expect(after.canonicalCareerFinalSynthesis).toEqual(before.canonicalCareerFinalSynthesis);
    expect(after.careerNarrativeProjection).toEqual(before.careerNarrativeProjection);
    expect(after.careerDashaSynthesis?.combined?.combinedEffect).toEqual(before.careerDashaSynthesis?.combined?.combinedEffect);
    expect(compatibility.career.conclusion).toEqual(canonical.career.conclusion);
    for (const language of ['en', 'hi'] as const) {
      const copy = resolveUserFacingCopy(language);
      const expected = selectCareerViewModel(canonical.productAnalysis, copy);
      const actual = selectCareerViewModel(compatibility.productAnalysis, copy);
      const stripWarning = (period: typeof actual.dasha.md) => period && ({
        ...period, diagnostics: period.diagnostics?.filter(code => code !== warning)
      });
      const stripDashaWarning = (dasha: typeof actual.dasha) => ({
        ...dasha, md: stripWarning(dasha.md), ad: stripWarning(dasha.ad), pd: stripWarning(dasha.pd),
        periods: dasha.periods.map(period => stripWarning(period))
      });
      expect(actual.dasha.periods).toHaveLength(3);
      expect(actual.dasha.periods.every(period => period.diagnostics?.includes(warning))).toBe(true);
      expect(expected.dasha.periods.every(period => !period.diagnostics?.includes(warning))).toBe(true);
      expect(stripDashaWarning(actual.dasha)).toEqual(stripDashaWarning(expected.dasha));
      expect(actual.narrativeProjection).toEqual(expected.narrativeProjection);
      expect(selectCareerInsightsViewModel(compatibility.productAnalysis, actual, { language }).narrativeProjection)
        .toEqual(selectCareerInsightsViewModel(canonical.productAnalysis, expected, { language }).narrativeProjection);
    }
  } finally {
    spy.mockRestore();
  }
});
