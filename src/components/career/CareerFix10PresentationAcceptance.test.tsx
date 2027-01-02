import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import i18n from '../../i18n/i18n';
import { VAISHALI_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { createProductAnalysisService } from '../../product/analysis/productAnalysisService';
import { selectCareerViewModel } from '../../product/analysis/careerViewModel';
import { selectCareerInsightsViewModel } from '../../product/analysis/careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import { CareerInsights } from './CareerInsights';
import { CareerD10Section } from './CareerD10Section';
import { CareerNarrativeSection } from './CareerNarrativeSection';
import { CareerTraceReferences } from './CareerTraceReferences';

describe('CAREER-FIX-10 reference chart — existing-chart-c', () => {
  it('preserves mixed/mixed D1, combust Jupiter 10th lord in 11th, challenging very weak D10 and medium confidence across views', async () => {
    // Reuse the existing FIX-01 fixture and evaluation instant; do not add birth data.
    const run = await createProductAnalysisService().analyzeRun(VAISHALI_BIRTH_DETAILS, {
      asOf: '2026-01-01T00:00:00.000Z', includeAiExplanation: false, includeSelectedPeriodAiExplanation: false
    });
    const { analysis } = run;
    const vm = selectCareerViewModel(analysis, resolveUserFacingCopy('en'));
    const projection = vm.narrativeProjection!;
    const model = selectCareerInsightsViewModel(analysis, vm, { language: 'en' });
    // C11 preserves C7 5/5 natal strength independently of graph/C8.
    expect(model.outlook).toMatchObject({ natalStrength: 'MIXED', confidence: 'MEDIUM' });
    expect(vm.d10.analyticalQualification).toMatchObject({ d10Direction: 'CHALLENGE', d10Strength: 'VERY_WEAK' });
    expect(vm.natalFoundationSummary?.knownCombustionPlanets).toContain('JUPITER');
    expect(projection.claims.some(claim => claim.templateKey === 'reason' && claim.status === 'READY' &&
      claim.templateParams.family === 'NATAL_RELATIONSHIP' &&
      claim.templateParams.participants.some(p => p.planet === 'JUPITER' && p.house === 10 && p.placementHouse === 11))).toBe(true);
    await i18n.changeLanguage('en');
    const { container, rerender } = render(<CareerInsights model={model} onOpenDetailedAnalysis={() => {}} onOpenTechnicalEvidence={() => {}} />);
    expect(container.textContent).toContain('Mixed');
    expect(container.textContent).toContain('Strong');
    expect(container.textContent).toContain('Medium');
    expect(container.textContent).not.toContain('ANALYTICAL_RESEARCH');
    expect(container.textContent).not.toContain('VERY_WEAK');
    expect(container.textContent).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
    rerender(<><CareerNarrativeSection projection={projection} mode="FINDINGS" /><CareerD10Section d10={vm.d10} /></>);
    expect(container.textContent).toContain('very weak');
    expect(container.textContent).not.toContain('VERY_WEAK');
    const natal = container.querySelector('[data-career-claim-id="C11:NATAL"] p')?.textContent;
    rerender(<CareerNarrativeSection projection={projection} mode="TECHNICAL" />);
    expect(container.querySelector('[data-career-claim-id="C11:NATAL"] p')?.textContent).toBe(natal);
    for (const claim of projection.claims) for (const id of claim.evidenceOccurrenceIds) {
      expect(container.textContent).toContain(id);
    }
  });
  it('copies the full untruncated reference inside a disclosure', async () => {
    const id = 'C11:' + 'SYNTHETIC-REFERENCE:'.repeat(20);
    const writeText = vi.fn().mockResolvedValue(undefined);
    const prior = Object.getOwnPropertyDescriptor(navigator,'clipboard');
    Object.defineProperty(navigator,'clipboard',{ configurable: true, value: { writeText } });
    try {
      const { container } = render(<details><summary>Trace</summary><CareerTraceReferences label="Evidence" ids={[id]} /></details>);
      fireEvent.click(screen.getByText('Trace'));
      fireEvent.click(within(container).getByRole('button', { name: 'Copy full reference: ' + id }));
      expect(writeText).toHaveBeenCalledWith(id);
      expect(await screen.findByRole('status')).toHaveTextContent('Copied');
      expect(container.querySelector('code')?.textContent).toBe(id);
      expect(container.querySelector('code')).toHaveClass('break-all');
    } finally {
      if (prior) Object.defineProperty(navigator,'clipboard',prior);
      else Reflect.deleteProperty(navigator,'clipboard');
    }
  });
});
