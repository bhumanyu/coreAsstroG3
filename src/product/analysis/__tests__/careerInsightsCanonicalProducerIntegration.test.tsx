import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import i18n from '../../../i18n/i18n';
import { CareerInsights } from '../../../components/career/CareerInsights';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { G02_CHALLENGING_DASHA, GOLDEN_TEST_METHODOLOGY } from '../../../domain/career/__tests__/golden/goldenCareerFixtures';
import { BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';
import { projectCareerHierarchyEvidence, reconcileCareerHierarchyEvidence } from '../productAnalysisMapper';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import type { CareerDashaCanonicalAnalysis } from '../../../domain/career/careerDasha/careerDashaCanonicalTypes';

describe('PR-145 BOKARO G02 canonical producer integration', () => {
  let run: ProductAnalysisRun;
  let originalLanguage: string;
  beforeAll(async () => {
    originalLanguage = i18n.language;
    const context = createAnalysisContext({
      asOf: G02_CHALLENGING_DASHA.asOf,
      methodology: GOLDEN_TEST_METHODOLOGY
    });
    // Default service dependencies: actual horoscope, temporal state, both
    // interpreters, life-analysis projection and ProductAnalysis mapper.
    // No test DTO or period/evidence relationship is constructed here.
    run = await createProductAnalysisService().analyzeRun(BOKARO_BIRTH_DETAILS, {
      context, includeAiExplanation: false
    });
    expect(run.analysis.status).not.toBe('ERROR');
    expect(run.snapshot.pipelineState?.temporalState).toBeDefined();
  }, 120000);
  afterEach(async () => { await i18n.changeLanguage(originalLanguage); });

  function canonical() {
    const career = run.snapshot.pipelineState?.career;
    const dasha = career?.conclusionData?.internalArtifacts?.canonicalDashaAnalysis as
      CareerDashaCanonicalAnalysis | undefined;
    if (!career || !dasha?.hierarchy) throw new Error('G02 missing real C9 producer hierarchy');
    return { career, dasha, hierarchy: dasha.hierarchy };
  }

  function project(language = 'en', analysis = run.analysis) {
    const vm = selectCareerViewModel(analysis, resolveUserFacingCopy(language));
    return { vm, model: selectCareerInsightsViewModel(analysis, vm, { language }) };
  }

  it('preserves emitted canonical period-row occurrence IDs across the timing adapter and product mapper', () => {
    const { career, dasha, hierarchy } = canonical();
    const timing = run.snapshot.pipelineState?.analysis?.careerDetail?.timing;
    const product = run.analysis.career;
    const { vm } = project();
    for (const level of ['MD', 'AD', 'PD'] as const) {
      const emitted = career.evidence.filter(e => e.source === 'DASHA' && e.phase === 'DASHA_ACTIVATION' && e.timing?.level === level);
      expect(emitted.length, level).toBeGreaterThan(0);
      const expected = emitted.map(e => e.id).sort((a, b) => a.localeCompare(b));
      const canonicalRows = dasha.evidence.filter(e => e.level === level);
      // Separate aggregate convention: mapCanonicalCareerEvidence splits
      // MIXED aggregate rows into two directional occurrences. This is not
      // a fallback identity match for hierarchy findings.
      const aggregateIds = canonicalRows.flatMap(row => row.direction === 'MIXED'
        ? [row.id + ':SUPPORTING', row.id + ':CHALLENGING'] : [row.id]);
      expect(expected).toEqual(aggregateIds.sort((a, b) => a.localeCompare(b)));
      const activation = level === 'MD' ? hierarchy.md : level === 'AD' ? hierarchy.ad : hierarchy.pd;
      const hierarchyIds = activation.evidence.map(row => row.id);
      const expectedCombined = [...new Set([...expected, ...hierarchyIds])];
      const lifePeriod = level === 'MD' ? timing?.mahadasha : level === 'AD' ? timing?.antardasha : timing?.pratyantardasha;
      expect(lifePeriod?.evidenceIds).toEqual(expected);
      expect(product.activation.dasha.periods.find(p => p.level === level)?.evidenceIds).toEqual(expectedCombined);
      expect(vm.dasha.periods.find(p => p.level === level)?.evidenceIds).toEqual(expectedCombined);
      const mapped = product.activation.dasha.periods.find(p => p.level === level);
      expect(mapped?.periodId).toBe(activation.periodId);
      expect(mapped?.parentPeriodId).toBe(activation.parentPeriodId);
      expect(mapped?.periodId).toBeTruthy();
      for (const id of expectedCombined) {
        expect(product.evidence.some(e => e.id === id)).toBe(true);
        expect(vm.evidence.some(e => e.id === id)).toBe(true);
      }
    }
  });

  it('requires the actual hierarchy occurrences to survive the production path verbatim', () => {
    const { hierarchy } = canonical();
    const product = run.analysis.career;
    for (const level of ['MD', 'AD', 'PD'] as const) {
      const activation = level === 'MD' ? hierarchy.md : level === 'AD' ? hierarchy.ad : hierarchy.pd;
      const ids = activation.evidence.map(e => e.id);
      expect(ids.length, level).toBeGreaterThan(0);
      const period = product.activation.dasha.periods.find(p => p.level === level);
      expect(period, level).toBeDefined();
      for (const id of ids) {
        expect.soft(product.evidence.some(e => e.id === id), level + ' missing occurrence ' + id).toBe(true);
        expect.soft(period?.evidenceIds.includes(id), level + ' missing link ' + id).toBe(true);
        for (const other of product.activation.dasha.periods.filter(p => p.level !== level)) {
          const otherActivation = other.level === 'MD' ? hierarchy.md : other.level === 'AD' ? hierarchy.ad : hierarchy.pd;
          if (!otherActivation.evidence.some(e => e.id === id)) {
            expect.soft(other.evidenceIds).not.toContain(id);
          }
        }
      }
    }
  });

  // Isolated mapper-boundary variations of captured production data.
  // These deliberately inconsistent inputs are not new producer runs.
  function mapperInputs() {
    const { dasha, hierarchy } = canonical();
    const hierarchyIds = new Set([hierarchy.md, hierarchy.ad, hierarchy.pd].flatMap(a => a.evidence.map(e => e.id)));
    const periods = run.analysis.career.activation.dasha.periods.map(p => ({
      ...p, evidenceIds: p.evidenceIds.filter(id => !hierarchyIds.has(id))
    }));
    return { dasha, hierarchy, periods };
  }

  it('fails closed when either period identity is missing or mismatched', () => {
    const { dasha, hierarchy, periods } = mapperInputs();
    const md = periods.find(p => p.level === 'MD')!;
    for (const periodId of [undefined, 'mismatched-period']) {
      const changed = periods.map(p => p.level === 'MD' ? { ...p, periodId } : p);
      const projected = projectCareerHierarchyEvidence(dasha, changed);
      expect(projected.periods.find(p => p.level === 'MD')).toEqual({ ...md, periodId });
      expect(projected.evidence.some(e => hierarchy.md.evidence.some(row => row.id === e.id))).toBe(false);
    }
    const missing = { ...dasha, hierarchy: { ...hierarchy, md: { ...hierarchy.md, periodId: undefined } } };
    expect(projectCareerHierarchyEvidence(missing, periods).periods.find(p => p.level === 'MD')).toEqual(md);
  });

  it('rejects AD parent mismatch and absent parent identity', () => {
    const { dasha, hierarchy, periods } = mapperInputs();
    const ad = periods.find(p => p.level === 'AD')!;
    for (const parentPeriodId of [undefined, 'mismatched-parent']) {
      const changed = periods.map(p => p.level === 'AD' ? { ...p, parentPeriodId } : p);
      const projected = projectCareerHierarchyEvidence(dasha, changed);
      expect(projected.periods.find(p => p.level === 'AD')).toEqual({ ...ad, parentPeriodId });
      expect(projected.evidence.some(e => hierarchy.ad.evidence.some(row => row.id === e.id))).toBe(false);
    }
  });

  it('rejects an occurrence claimed by multiple activations and cross-level rows', () => {
    const { dasha, hierarchy, periods } = mapperInputs();
    const row = hierarchy.md.evidence[0];
    const wrongLevel = hierarchy.pd.evidence[0];
    const changed = {
      ...dasha, hierarchy: {
        ...hierarchy,
        md: { ...hierarchy.md, evidence: [...hierarchy.md.evidence, wrongLevel] },
        ad: { ...hierarchy.ad, evidence: [...hierarchy.ad.evidence, { ...row, level: 'AD' as const }] }
      }
    };
    const projected = projectCareerHierarchyEvidence(changed, periods);
    expect(projected.evidence.map(e => e.id)).not.toContain(row.id);
    expect(projected.evidence.map(e => e.id)).not.toContain(wrongLevel.id);
    for (const period of projected.periods) {
      expect(period.evidenceIds).not.toContain(row.id);
      expect(period.evidenceIds).not.toContain(wrongLevel.id);
    }
  });

  it('does not duplicate an already linked occurrence or repeat identical rows', () => {
    const { dasha, hierarchy, periods } = mapperInputs();
    const row = hierarchy.md.evidence[0];
    const changed = { ...dasha, hierarchy: {
      ...hierarchy, md: { ...hierarchy.md, evidence: [...hierarchy.md.evidence, row] }
    } };
    const input = periods.map(p => p.level === 'MD' ? { ...p, evidenceIds: [...p.evidenceIds, row.id] } : p);
    const projected = projectCareerHierarchyEvidence(changed, input);
    expect(projected.periods.find(p => p.level === 'MD')?.evidenceIds.filter(id => id === row.id)).toEqual([row.id]);
    expect(projected.evidence.filter(e => e.id === row.id)).toHaveLength(1);
  });

  function adverseId() {
    const { dasha, hierarchy } = canonical();
    const adverse = hierarchy.md.evidence.find(e => e.role === 'PLANETARY_CONDITION' && /weak condition/i.test(e.statement));
    if (!adverse) throw new Error('G02 missing adverse MD occurrence');
    expect(dasha.md.conditionAssessment).toBe('FULL');
    expect(['WEAK', 'AFFLICTED']).toContain(dasha.md.reason?.condition);
    expect(adverse.direction).toBe('CHALLENGE');
    return adverse.id;
  }

  it('preserves valid G02 membership and transports a boundary-only hierarchy collision by exact occurrence ID', () => {
    const id = adverseId();
    const { dasha, periods } = mapperInputs();
    const projection = projectCareerHierarchyEvidence(dasha, periods);
    const original = run.analysis.career;
    const target = projection.evidence.find(e => e.id === id)!;
    expect(target).toBeDefined();
    // No conflict is manufactured in the producer. Reconcile captured rows
    // against explicit boundary-only aggregate/competing projections.
    const otherRows = original.evidence.filter(e => !projection.evidence.some(row => row.id === e.id));
    const linked = periods.map(p => p.level === 'MD' ? { ...p, evidenceIds: [...p.evidenceIds, id] } : p);
    const replacement = reconcileCareerHierarchyEvidence(
      [...otherRows, { ...target, source: 'DASHA', role: 'PRIMARY', dimension: undefined }],
      linked, projectCareerHierarchyEvidence(dasha, linked)
    );
    expect(replacement.warnings).toEqual([]);
    expect(replacement.evidence.filter(e => e.id === id)).toEqual([target]);
    expect(replacement.periods.map(p => ({ ...p, evidenceIds: [...p.evidenceIds].sort() })))
      .toEqual(original.activation.dasha.periods.map(p => ({ ...p, evidenceIds: [...p.evidenceIds].sort() })));

    const competing = { ...target, source: 'C4_STRUCTURAL_REASONING' };
    const rejected = reconcileCareerHierarchyEvidence([...otherRows, competing], periods, projection);
    expect(rejected.warnings).toEqual([{
      code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', domain: 'CAREER', severity: 'INFO',
      message: 'Career evidence occurrence identity conflict.', evidenceId: id
    }]);
    expect(rejected.warnings[0].message).not.toContain(id);
    expect(rejected.evidence.filter(e => e.id === id)).toEqual([competing]);
    expect(rejected.periods.map(p => p.evidenceIds)).toEqual(original.activation.dasha.periods.map(p => p.evidenceIds.filter(value => value !== id)));
    const analysis = {
      ...run.analysis, warnings: [...run.analysis.warnings, ...rejected.warnings],
      career: { ...original, evidence: rejected.evidence,
        activation: { ...original.activation, dasha: { ...original.activation.dasha, periods: rejected.periods } } }
    };
    const baseline = project().model;
    const { vm, model } = project('en', analysis);
    expect(vm.evidenceDiagnostics).toContainEqual({
      code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', evidenceId: id, conflictingFields: []
    });
    expect(model.suppressionDiagnostics).toContainEqual({ evidenceId: id, reason: 'IDENTITY_CONFLICT' });
    for (const section of ['strengths', 'challenges'] as const) {
      expect(model[section].factors.map(f => f.evidence.id))
        .toEqual(baseline[section].factors.map(f => f.evidence.id).filter(value => value !== id));
    }
  });

  it('requires the actual adverse MD occurrence to reach the selector without manual linkage', () => {
    const id = adverseId();
    const { model } = project();
    const factor = model.challenges.factors.find(f => f.evidence.id === id);
    expect(factor).toBeDefined();
    expect(factor).toMatchObject({ eligibility: 'DISPLAYABLE', neutralCopy: false });
    expect(factor?.evidence.explanation.text).toContain('weak condition');
  });

  it.each(['en', 'hi'])('renders the real authorized adverse factor in %s with locale-safe copy', async language => {
    await i18n.changeLanguage(language);
    const id = adverseId();
    const { model } = project(language);
    const factor = model.challenges.factors.find(f => f.evidence.id === id);
    expect(factor).toBeDefined();
    expect(factor?.neutralCopy).toBe(false);
    if (!factor) throw new Error('G02 adverse hierarchy occurrence did not reach Insights: ' + id);
    const { container } = render(<CareerInsights model={model} onOpenDetailedAnalysis={() => undefined} onOpenTechnicalEvidence={() => undefined} />);
    const titles = screen.getAllByText(factor.evidence.title.text, { exact: true });
    const card = titles.map(t => t.closest('li')).find(li => li?.textContent?.includes(language === 'hi' ? 'अनुपलब्ध' : factor.evidence.explanation.text));
    expect(card).toBeDefined();
    if (language === 'hi') {
      expect(factor.evidence.title.text).toMatch(/[\u0900-\u097f]/);
      expect(factor.evidence.explanation.localeAvailable).toBe(false);
      expect(card).not.toHaveTextContent(factor.evidence.explanation.text);
      expect(card).toHaveTextContent('अनुपलब्ध');
    } else {
      expect(factor.evidence.explanation.localeAvailable).toBe(true);
      expect(card).toHaveTextContent(factor.evidence.explanation.text);
    }
    expect(container.textContent).not.toContain(id);
    for (const diagnostic of model.suppressionDiagnostics) {
      expect(container.textContent).not.toContain(diagnostic.reason);
      expect(container.textContent).not.toContain(diagnostic.evidenceId);
    }
  });

  // Full producer-to-UI neutral challenge coverage gap: the established
  // BOKARO G02 run emits FULL/WEAK MD challenge evidence and MODERATE AD/PD
  // condition rows whose documented direction is SUPPORT (STRONG/MODERATE
  // conditions are supportive per isCareerDashaConditionSupportive). A
  // SUPPORT-direction row must not be rerouted to Challenges. No other
  // existing golden scenario has been verified to emit an eligible C9
  // CHALLENGE with a degraded naming assessment. Until such a fixture is
  // demonstrated, neutral Hindi rendering is covered at the selector
  // boundary only, using explicitly altered copies of the real mapped MD
  // record, not a purported second producer run.
  it('preserves real G02 MODERATE AD/PD condition direction without fabricating a challenge', () => {
    const { hierarchy } = canonical();
    const { vm, model } = project('hi');
    for (const activation of [hierarchy.ad, hierarchy.pd]) {
      const condition = activation.evidence.find(row => row.role === 'PLANETARY_CONDITION');
      expect(condition).toBeDefined();
      expect(condition?.direction).toBe('SUPPORT');
      expect(vm.evidence.find(row => row.id === condition?.id)).toMatchObject({
        direction: 'SUPPORT', technical: { dimension: 'PLANETARY_CONDITION' }
      });
      expect(model.challenges.factors.some(factor => factor.evidence.id === condition?.id)).toBe(false);
    }
  });

  it.each(['MODERATE', 'PARTIAL'] as const)('renders neutral Hindi for a mapped adverse occurrence with %s at selector boundary', async mode => {
    await i18n.changeLanguage('hi');
    const id = adverseId();
    const { vm } = project('hi');
    const source = {
      ...vm,
      dasha: { ...vm.dasha, periods: vm.dasha.periods.map(p => p.level !== 'MD' ? p :
        mode === 'PARTIAL' ? { ...p, conditionAssessment: 'PARTIAL' as const } :
          { ...p, reason: { ...p.reason!, condition: 'MODERATE' as const } }) }
    };
    const model = selectCareerInsightsViewModel(run.analysis, source, { language: 'hi' });
    const factor = model.challenges.factors.find(f => f.evidence.id === id);
    expect(factor).toMatchObject({ neutralCopy: true, eligibility: mode === 'PARTIAL' ? 'PARTIAL' : 'DISPLAYABLE' });
    const { container } = render(<CareerInsights model={model} onOpenDetailedAnalysis={() => undefined} onOpenTechnicalEvidence={() => undefined} />);
    const neutralTitle = i18n.t('career:insights.neutralChallengeFinding');
    const neutralExplanation = i18n.t('career:insights.neutralFindingExplanation');
    const cards = screen.getAllByText(neutralTitle, { exact: true }).map(e => e.closest('li'));
    const card = cards.find(e => e && within(e).queryByText(neutralExplanation, { exact: true }));
    expect(card).toBeDefined();
    expect(card).not.toHaveTextContent(i18n.t('career:insights.valueUnavailable'));
    expect(card).not.toHaveTextContent(/Mercury|बुध|weak condition/i);
    expect(container.textContent).not.toContain(id);
  });

  it('keeps first-wins occurrence identity, existing source suppression and C11/P4 authority', () => {
    const { vm, model } = project();
    const ids = vm.evidence.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const visible = [...model.strengths.factors, ...model.challenges.factors].map(f => f.evidence.id);
    expect(new Set(visible).size).toBe(visible.length);
    expect(visible.every(id => ids.includes(id))).toBe(true);
    expect(model.outlook.finalStatus).toBe(run.analysis.career.synthesis?.finalStatus);
    expect(model.outlook.confidence).toBe(run.analysis.career.synthesis?.confidence);
    expect(model.outlook.p4Explainable).toBe(vm.interpretationStates.p4Explainable);
    expect(model.outlook.p4SourcesSufficient).toBe(vm.interpretationStates.p4SourcesSufficient);
    expect(model.outlook).not.toHaveProperty('headline');
    const timeline = vm.eventTimeline;
    if (!timeline) expect(model.eventTimelineState).toBe('ABSENT');
    else if (timeline.status === 'UNAVAILABLE') expect(model.eventTimelineState).toBe('UNAVAILABLE');
  });
});
