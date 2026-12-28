import React from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import i18n from '../../../i18n/i18n';
import { CareerNatalFoundationSection } from '../../../components/career/CareerNatalFoundationSection';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import { buildExportedInterpretation } from '../../../features/chart-export/chartExportMapper';

describe('CAREER-FIX-02 natal foundation production acceptance', () => {
  let run: ProductAnalysisRun;
  let originalLanguage: string;

  beforeAll(async () => {
    originalLanguage = i18n.language;
    const context = createAnalysisContext({ asOf: '2040-01-01T00:00:00.000Z' });
    run = await createProductAnalysisService().analyzeRun(BOKARO_BIRTH_DETAILS, {
      context,
      includeAiExplanation: false,
      includeSelectedPeriodAiExplanation: false
    });
    expect(run.analysis.status).not.toBe('ERROR');
  }, 120000);

  afterEach(async () => {
    await i18n.changeLanguage(originalLanguage);
  });

  function requireCanonicalFoundation() {
    const career = run.snapshot.pipelineState?.career;
    const foundation = career?.conclusionData?.natalFoundation;
    if (!career || !foundation || !career.conclusionData?.canonicalCareerFinalSynthesis) {
      throw new Error('CAREER-FIX-02 acceptance blocked: real C6/C11 natal foundation producer is missing');
    }
    return { career, foundation };
  }

  it('preserves the canonical C6 natal conditions through product and selector projections', () => {
    const { foundation } = requireCanonicalFoundation();
    expect(foundation.diagnostics).toEqual([]);
    const productFoundation = run.analysis.career.natalFoundation;
    expect(productFoundation).toEqual(foundation);

    const view = selectCareerViewModel(run.analysis, resolveUserFacingCopy('en'));
    const insights = selectCareerInsightsViewModel(run.analysis, view, { language: 'en' });
    expect(view.natalFoundation).toEqual(foundation);
    expect(view.natalFoundationSummary?.coverageStatus).toBe(foundation.coverage.status);
    expect(view.natalFoundationSummary?.assessedDimensionCount)
      .toBe(foundation.coverage.assessedDimensionCount);
    expect(insights.natalFoundationSummary).toEqual(view.natalFoundationSummary);
    expect(view.natalFoundationSummary).toMatchObject({
      modifierApplicationAssessed: false,
      appliedModifierCount: 0
    });
    expect(view.natalFoundationSummary?.knownCombustionPlanets).toContain('JUPITER');
    expect(JSON.stringify(buildExportedInterpretation(run.analysis)))
      .not.toContain('"natalFoundation"');
  });

  it('renders known combustion in Insights and scoped source evidence in Technical', async () => {
    await i18n.changeLanguage('en');
    const { foundation } = requireCanonicalFoundation();
    const view = selectCareerViewModel(run.analysis, resolveUserFacingCopy('en'));

    render(React.createElement(CareerNatalFoundationSection, {
      summary: view.natalFoundationSummary
    }));
    expect(screen.getByText(/Known combustion: Jupiter/i)).toBeTruthy();
    expect(screen.getByText(/Modifier application is not assessed by C11/i)).toBeTruthy();

    render(React.createElement(CareerNatalFoundationSection, {
      foundation,
      summary: view.natalFoundationSummary,
      technical: true
    }));
    expect(screen.getAllByText(/CareerNatalAnalysis\.condition\[\]\.combustion/).length)
      .toBeGreaterThan(0);
  });

  it('keeps older product snapshots without the optional foundation unavailable, not negative', () => {
    const { natalFoundation: _natalFoundation, ...legacyCareer } = run.analysis.career;
    const legacyAnalysis = { ...run.analysis, career: legacyCareer };
    const view = selectCareerViewModel(legacyAnalysis, resolveUserFacingCopy('en'));

    expect(view.natalFoundation).toBeUndefined();
    expect(view.natalFoundationSummary).toBeUndefined();
  });
});
