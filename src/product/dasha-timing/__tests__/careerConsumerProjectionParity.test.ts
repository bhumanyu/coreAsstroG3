import { describe, it, expect, vi } from 'vitest';
import * as compatibility from '../../life-analysis/dashaCareerHierarchy';
import * as utils from '../../life-analysis/dashaHierarchyUtils';
import { mapCanonicalCareerPeriods } from '../../analysis/productAnalysisMapper';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { makeCareerDashaProjectionFixture } from './careerDashaProjectionFixture';

describe('E-04E Career consumer parity', () => {
  it('preserves every E-04B field and matches ProductAnalysis without another resolver', async () => {
    const { input, canonical, run } = await makeCareerDashaProjectionFixture();
    const legacy = vi.spyOn(compatibility, 'synthesizeCareerDashaHierarchy');
    const combine = vi.spyOn(utils, 'combineTimingHierarchy');
    try {
      const timing = buildDashaTimingViewModel({ ...input, wealthTiming: undefined,
        careerTiming: { ...input.careerTiming, timingActivations: input.careerTiming.timingActivations?.map(row => ({ ...row, effect: row.effect === 'CHALLENGES' ? 'ACTIVATES' as const : 'CHALLENGES' as const })) } });
      expect(timing.canonicalCareerDasha).toBe(canonical);
      expect(timing.career).toBe(canonical.timing);
      expect(timing.careerHierarchy).toBeUndefined();
      expect(legacy).not.toHaveBeenCalled();
      expect(combine).not.toHaveBeenCalled();
      const actual = run.analysis.career.activation.dasha.periods;
      const projected = mapCanonicalCareerPeriods(canonical.timing);
      expect(actual).toHaveLength(projected.length);
      for (const row of projected) {
        const owner = actual.find(x => x.level === row.level);
        expect(owner).toMatchObject({
          periodId: row.periodId,
          planet: row.planet, role: row.role, canonicalRole: row.canonicalRole, effect: row.effect, direction: row.direction,
          strength: row.strength, assessment: row.assessment, semanticStatus: row.semanticStatus,
          canonicalEvidenceIds: row.canonicalEvidenceIds, evidenceOccurrenceIds: row.evidenceOccurrenceIds,
          diagnostics: row.diagnostics
        });
        expect(owner?.parentPeriodId).toBe(row.parentPeriodId);
        expect(owner?.start).toBe(row.start);
        expect(owner?.end).toBe(row.end);
      }
      expect(timing.canonicalCareerDasha?.canonical.hierarchy).toBe(canonical.canonical.hierarchy);
      const product = run.analysis.career.activation.dasha;
      expect(product.canonicalOverallEffect).toBe(canonical.canonical.overallEffect);
      expect(product.canonicalOverallDirection).toBe(canonical.canonical.overallDirection);
      expect(product.canonicalOverallStrength).toBe(canonical.canonical.overallStrength);
      expect(product.canonicalSemanticStatus).toBe(canonical.canonical.semanticStatus);
      expect(product.canonicalResolutionStatus).toBe(canonical.canonical.resolutionStatus);
      const hierarchy = canonical.canonical.hierarchy;
      if (hierarchy) {
        expect(product.hierarchyAssessment).toEqual({
          overallEffect: hierarchy.overallEffect,
          overallDirection: hierarchy.overallDirection,
          overallStrength: hierarchy.overallStrength,
          dominantLevel: hierarchy.dominantLevel,
          governingLevel: hierarchy.governingLevel,
          relationshipAssessment: hierarchy.relationshipAssessment,
          subordinateRefinements: hierarchy.subordinateRefinements,
          concurrentChallenge: hierarchy.concurrentChallenge,
          diagnostics: hierarchy.diagnostics,
          resolutionStatus: hierarchy.resolutionStatus,
          statement: hierarchy.statement,
          diagnosticCodes: [...(hierarchy.diagnosticCodes ?? [])],
          ...(hierarchy.rationale ? { rationale: hierarchy.rationale } : {})
        });
      } else {
        expect(product.hierarchyAssessment).toBeUndefined();
      }
      const emitted = new Set(timing.evidence.map(row => row.id));
      for (const period of [canonical.timing.mahadasha, canonical.timing.antardasha, canonical.timing.pratyantardasha]) {
        for (const id of period?.evidenceIds ?? []) expect(emitted.has(id)).toBe(true);
      }
    } finally { legacy.mockRestore(); combine.mockRestore(); }
  });
});

describe('E-04E review canonical evidence inspector', () => {
  it('shows real mapper occurrences and keeps missing rule references visible even when navigation exists', async () => {
    const { createElement } = await import('react');
    const { render, screen, fireEvent, within, cleanup } = await import('@testing-library/react');
    const { DashaTimingPage } = await import('../../../components/dashaTiming/DashaTimingPage');
    const { default: i18n } = await import('../../../i18n/i18n');
    const { careerDashaTraceLabels } = await import('../careerDashaTimingPresentation');
    const { input, canonical } = await makeCareerDashaProjectionFixture();
    const vm = buildDashaTimingViewModel(input);
    const traces = vm.careerEvidenceProvenance!;
    expect(traces.length).toBeGreaterThan(0);
    expect(traces.map(row => row.record)).toEqual(canonical.canonical.evidence);
    const rows = traces.flatMap(row => row.occurrences);
    expect(rows.length).toBeGreaterThan(0);
    const expectedIds = [canonical.timing.mahadasha, canonical.timing.antardasha, canonical.timing.pratyantardasha]
      .flatMap(period => period?.evidenceIds ?? []);
    expect(rows.map(row => row.id).sort()).toEqual([...expectedIds].sort());
    for (const row of rows) {
      const source = input.careerTiming.evidence.find(item => item.id === row.id);
      expect(source).toBeDefined();
      expect(row.ruleId).toBe(source?.ruleId);
    }
    // A real producer record may lack rule provenance; do not replace it with its ID.
    expect(traces.some(row => row.unresolvedRule)).toBe(true);
    const navigate = vi.fn();
    const previousLanguage = i18n.language;
    try {
      await i18n.changeLanguage('en');
      const labels = careerDashaTraceLabels('en');
      render(createElement(DashaTimingPage, { viewModel: vm, onNavigateEvidence: navigate }));
      fireEvent.click(screen.getByRole('button', { name: labels.view }));
      const dialog = screen.getByRole('dialog');
      expect(navigate).not.toHaveBeenCalled();
      expect(within(dialog).getAllByText(labels.missingRule).length).toBe(traces.filter(row => row.unresolvedRule).length);
      for (const row of rows) expect(within(dialog).getAllByText(row.id, { exact: true }).length).toBeGreaterThan(0);
      for (const trace of traces) {
        expect(within(dialog).getAllByText(trace.record.id, { exact: true }).length).toBeGreaterThan(0);
        for (const id of trace.record.provenance.ruleIds ?? []) {
          expect(within(dialog).getAllByText(id, { exact: true }).length).toBeGreaterThan(0);
        }
      }
    } finally { cleanup(); await i18n.changeLanguage(previousLanguage); }
  });
});
