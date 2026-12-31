import { WealthD2Section } from '../components/wealth/WealthD2Section';
import i18n from '../i18n/i18n';
import { beforeAll, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CareerConclusionSection } from '../components/career/CareerConclusionSection';
import { SelectedPeriodReport } from '../components/dasha/SelectedPeriodReport';
import { FullNatalReportView } from '../components/fullNatalReport/FullNatalReportView';
import { WealthConclusionSection } from '../components/wealth/WealthConclusionSection';
import {
  createGoldenAcceptanceProductionPipeline,
  GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES
} from './goldenAcceptanceProductionHarness';
import type { GoldenAcceptanceProductionResult } from './goldenAcceptanceProductionHarness';
import {
  projectCareerReportRenderer,
  projectFullNatalReportRenderer,
  projectSelectedPeriodReportRenderer,
  projectWealthReportRenderer
} from './goldenAcceptanceRendererAdapters';

describe('acceptance adapters for rendered report consumers', () => {
  let productionResult: GoldenAcceptanceProductionResult;
  let wealthProductionResult: GoldenAcceptanceProductionResult;

  beforeAll(() => {
    const careerPipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    productionResult = careerPipeline.run() as GoldenAcceptanceProductionResult;
    const wealthPipeline = createGoldenAcceptanceProductionPipeline('WEALTH');
    wealthProductionResult = wealthPipeline.run() as GoldenAcceptanceProductionResult;
  });

  it('projects and renders the real full-natal report summary', () => {
    const report = productionResult.horoscope.fullNatalAnalysis;
    const projection = projectFullNatalReportRenderer(report);

    render(<FullNatalReportView report={report} />);

    expect(screen.getAllByText(projection.conclusion).length).toBeGreaterThan(0);
    expect(projection.status).toBe(report.overallSynthesis.status);
    expect(projection.evidenceReferences).toEqual(
      report.overallSynthesis.keyObservations.flatMap(observation => observation.evidenceReferences)
    );
  });

  it('projects and renders the product selected-period report', () => {
    const selectedPeriod = productionResult.productAnalysis.selectedPeriod;
    if (!selectedPeriod || selectedPeriod.status !== 'OK') {
      throw new Error('Production fixture emitted no selected-period report input.');
    }
    const projection = projectSelectedPeriodReportRenderer(selectedPeriod.synthesis);

    render(<SelectedPeriodReport synthesis={selectedPeriod.synthesis} />);

    expect(projection.temporalRelation).toBe('PAST');
    expect(screen.getByText('Past')).toBeInTheDocument();
    expect(projection.interval).toEqual(selectedPeriod.synthesis.period.interval);
    expect(projection.evidenceIds).toEqual(selectedPeriod.synthesis.evidence.flatMap(reference =>
      reference.referenceKind === 'RULE' || reference.evidenceId === undefined
        ? []
        : [reference.evidenceId]
    ));
    expect(projection.wealthDimensions).toHaveLength(4);
  });

  it('projects the Career conclusion section inputs from its real view model', () => {
    const projection = projectCareerReportRenderer(productionResult.careerView);
    render(<CareerConclusionSection conclusion={productionResult.careerView.conclusion} />);

    expect(projection.status).toBe(GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES.CAREER['career-ui']);
    expect(projection.evidenceIds).toEqual(productionResult.careerView.evidence.map(item => item.id));
    expect(screen.getByText(`${projection.primaryEvidenceCount} Primary Drivers`)).toBeInTheDocument();
  });

  it('projects the Wealth conclusion section inputs from its real view model', () => {
    const projection = projectWealthReportRenderer(wealthProductionResult.wealthView);
    render(<WealthConclusionSection conclusion={wealthProductionResult.wealthView.conclusion} />);

    expect(projection.status).toBe(GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES.WEALTH['wealth-ui']);
    expect(projection.evidenceIds).toEqual(wealthProductionResult.wealthView.evidence.map(item => item.id));
    expect(projection.status).toBe(wealthProductionResult.productAnalysis.wealth.overall.status);
    expect(projection.confidence).toBe(wealthProductionResult.productAnalysis.wealth.overall.confidence);
    expect(projection.headline).toBe(wealthProductionResult.productAnalysis.wealth.synthesis?.headline ?? wealthProductionResult.productAnalysis.wealth.overall.headline);
    const cw05 = wealthProductionResult.wealth.conclusionData?.wealthFinalSynthesis;
    expect(cw05?.reasoningVersion).toBe('CW-05');
    expect(cw05?.domain).toBe('WEALTH');
    expect(cw05?.d2AvailabilityReason).toContain('independent validation');
    expect(cw05?.divisionalStatus).toBe('UNAVAILABLE');
    expect(Object.keys(cw05?.dimensions ?? {}).sort()).toEqual(['ACCUMULATION', 'FORTUNE', 'GAINS', 'SPECULATION']);
    expect(cw05?.speculativePropensity).toBeDefined();
    expect(wealthProductionResult.wealthView.conclusion.assessment).toBeDefined();
    expect(screen.getByText('Primary Drivers')).toBeInTheDocument();
  });

  it('WB-T05 renders the dedicated Wealth pipeline D2 gate without evaluation confirmation', () => {
    const canonical = wealthProductionResult.productAnalysis.wealth.d2;
    expect(canonical.relationship).toBe('UNAVAILABLE');
    expect(wealthProductionResult.wealthView.d2).toEqual(canonical);
    render(<WealthD2Section d2={wealthProductionResult.wealthView.d2} />);
    expect(screen.getByText(i18n.t('wealth:ui.d2.unavailable'))).toBeInTheDocument();
    expect(screen.queryByText(i18n.t('wealth:ui.d2.evaluated'))).toBeNull();
  });
});
