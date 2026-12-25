import { beforeAll, describe, expect, it } from 'vitest';
import {
  createGoldenAcceptanceProductionPipeline,
  type GoldenAcceptanceFixtureKind,
  type GoldenAcceptanceProductionResult
} from '../../../acceptance/goldenAcceptanceProductionHarness';
import { selectCareerViewModel, type CareerViewModel } from '../careerViewModel';
import {
  classifyEvidenceFamily,
  selectCareerInsightsViewModel,
  type CareerEvidenceFamily
} from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';

// Independent expectation inventory, deliberately not imported from the
// selector's classifier. Unverified generic source literals remain closed
// until the source applicability contract explicitly admits them.
const ordinary = new Set([
  'C4', 'C4_STRUCTURAL_REASONING', 'C5', 'C6', 'C7', 'C8',
  'C10_D10', 'C10_D10_NATAL_PROMISE_CHECK', 'C11',
  'B01-AXIS-PROJECTION-V1', 'B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION',
  'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION', 'B02-OUTCOME-QUALIFICATION-01',
  'B05-DUAL-POTENTIAL-V1', 'B06', 'B06-EVENT-SPECIFIC-TIMELINE-V1'
]);
const periodSources = new Set(['C9_DASHA', 'CAREER_C9_DASHA_RESULT']);

function expectedOccurrence(vm: CareerViewModel, evidence: CareerViewModel['evidence'][number]) {
  if (vm.evidenceDiagnostics.some(d => d.code === 'CAREER_EVIDENCE_IDENTITY_CONFLICT' && d.evidenceId === evidence.id)) {
    return { reason: 'IDENTITY_CONFLICT' };
  }
  const literal = evidence.technical.source.trim().toUpperCase();
  if (ordinary.has(literal)) return { eligibility: 'DISPLAYABLE' };
  if (!periodSources.has(literal)) return { reason: 'LINKAGE_UNRESOLVED' };
  const assessments = vm.dasha.periods.filter(p => p.evidenceIds.includes(evidence.id)).map(p => p.conditionAssessment);
  if (!assessments.length) return { reason: 'LINKAGE_UNRESOLVED' };
  if (assessments.includes('UNAVAILABLE')) return { reason: 'ASSESSMENT_UNAVAILABLE' };
  if (assessments.some(a => a !== 'FULL' && a !== 'PARTIAL')) return { reason: 'ASSESSMENT_MISSING' };
  return { eligibility: assessments.includes('PARTIAL') ? 'PARTIAL' : 'DISPLAYABLE' };
}

const fixtureKinds: readonly GoldenAcceptanceFixtureKind[] = ['STANDARD', 'MISSING_EVIDENCE'];

describe.each(fixtureKinds)('PR-148 canonical production Career Insights acceptance: %s', fixtureKind => {
  let production: GoldenAcceptanceProductionResult;
  beforeAll(() => {
    production = createGoldenAcceptanceProductionPipeline('CAREER', fixtureKind).run() as GoldenAcceptanceProductionResult;
  });

  it.each(['en', 'hi'])('preserves every expected occurrence and its provenance under %s', language => {
    const analysis = production.productAnalysis;
    const vm = selectCareerViewModel(analysis, resolveUserFacingCopy(language));
    const model = selectCareerInsightsViewModel(analysis, vm, { language });
    const raw = analysis.career.evidence;
    const first = raw.filter((item, index) => raw.findIndex(other => other.id === item.id) === index);
    expect(vm.evidence.map(e => e.id)).toEqual(first.map(e => e.id));
    for (const item of vm.evidence) {
      const original = first.find(e => e.id === item.id)!;
      expect(item.direction).toBe(original.direction);
      expect(item.role).toBe(original.role);
      expect(item.technical.source).toBe(original.source);
      expect(item.technical.ruleId).toBe(original.ruleId);
    }

    const directional = vm.evidence.filter(e => e.direction === 'SUPPORT' || e.direction === 'CHALLENGE');
    const expected = directional.map(e => ({ id: e.id, direction: e.direction, ...expectedOccurrence(vm, e) }));
    const eligibleOrdinary = directional.filter(e => ordinary.has(e.technical.source.trim().toUpperCase()) &&
      !vm.evidenceDiagnostics.some(d => d.code === 'CAREER_EVIDENCE_IDENTITY_CONFLICT' && d.evidenceId === e.id));
    if (fixtureKind === 'STANDARD') expect(eligibleOrdinary.length).toBeGreaterThan(0);
    else expect(vm.evidence.map(e => e.id)).toEqual(first.map(e => e.id));
    for (const [direction, section] of [['SUPPORT', model.strengths], ['CHALLENGE', model.challenges]] as const) {
      expect(section.factors.map(f => ({ id: f.evidence.id, direction: f.evidence.direction, eligibility: f.eligibility })))
        .toEqual(expected.filter(e => e.direction === direction && e.eligibility)
          .map(e => ({ id: e.id, direction: e.direction, eligibility: e.eligibility })));
      expect(section.hasSuppressedFactors).toBe(expected.some(e => e.direction === direction && Boolean(e.reason)));
      for (const factor of section.factors) {
        const original = vm.evidence.find(e => e.id === factor.evidence.id)!;
        expect(factor.evidence).not.toHaveProperty('technical');
        expect(factor.evidence).not.toHaveProperty('ruleId');
        if (factor.neutralCopy) {
          expect(factor.evidence.title.text).toBe('');
          expect(factor.evidence.explanation.text).toBe('');
        } else {
          for (const key of ['title', 'explanation'] as const) {
            const narrative = factor.evidence[key];
            if (narrative.text) expect(narrative.text).toBe(original[key]);
            if (language === 'hi' && narrative.localeAvailable) expect(narrative.text).toMatch(/[\u0900-\u097f]/);
          }
        }
      }
    }
    expect(model.suppressionDiagnostics).toEqual(expected.filter(e => e.reason)
      .map(e => ({ evidenceId: e.id, reason: e.reason })));
    expect(selectCareerInsightsViewModel(analysis, vm, { language })).toEqual(model);
  });

  it('preserves C11 authority, P4 flags, and natal confidence provenance from the real pipeline', () => {
    const analysis = production.productAnalysis;
    const vm = selectCareerViewModel(analysis);
    const model = selectCareerInsightsViewModel(analysis, vm);
    const synthesis = analysis.career.synthesis;
    const canonical = production.career.conclusionData?.canonicalCareerFinalSynthesis;
    if (fixtureKind === 'STANDARD') expect(canonical).toBeDefined();
    expect(synthesis?.finalStatus).toBe(canonical?.finalStatus);
    expect(model.outlook.finalStatus).toBe(synthesis?.finalStatus);
    expect(model.outlook.finalDirection).toBe(synthesis?.finalDirection);
    expect(model.outlook.finalStrength).toBe(synthesis?.finalStrength);
    expect(model.outlook.confidence).toBe(synthesis?.confidence);
    expect(model.outlook.confidenceSource).toBe(synthesis?.confidence ? 'C11_SYNTHESIS' : 'UNAVAILABLE');
    expect(model.outlook.natalConfidence).toBe(analysis.career.promise.confidence);
    expect(model.outlook.natalStrength).toBe(analysis.career.promise.strength);
    expect(model.outlook.verdictExists).toBe(vm.interpretationStates.verdictExists);
    expect(model.outlook.coverageComplete).toBe(vm.interpretationStates.coverageComplete);
    expect(model.outlook.p4Explainable).toBe(vm.interpretationStates.p4Explainable);
    expect(model.outlook.p4SourcesSufficient).toBe(vm.interpretationStates.p4SourcesSufficient);
    expect(model.outlook).not.toHaveProperty('headline');
  });

  it('preserves source states and exact period rows without importing technical payloads', () => {
    const analysis = production.productAnalysis;
    const vm = selectCareerViewModel(analysis);
    const model = selectCareerInsightsViewModel(analysis, vm);
    expect(model.expression.candidates).toEqual(vm.expression.candidates.map(c => ({
      expressionId: c.expressionId, expressionType: c.expressionType, qualificationStatus: c.qualificationStatus
    })));
    expect(model.d10.relationship).toBe(vm.d10.relationship);
    expect(model.profession.rankingStatus).toBe(vm.profession.ranking.status);
    expect(model.profession.candidates.map(c => c.candidateId)).toEqual(vm.profession.candidates.map(c => c.candidateId));
    expect(model.pathways?.status).toBe(vm.pathwayPotential?.status);
    expect(model.pathways?.employment.status).toBe(vm.pathwayPotential?.employment.status);
    expect(model.pathways?.independent.status).toBe(vm.pathwayPotential?.independent.status);
    const periodFields = (p: CareerViewModel['dasha']['periods'][number] | typeof model.dasha.periods[number]) => ({
      level: p.level, planet: p.planet, start: p.start, end: p.end,
      direction: p.direction, effect: p.effect, conditionAssessment: p.conditionAssessment
    });
    expect(model.dasha.periods.map(periodFields)).toEqual(vm.dasha.periods.map(periodFields));
    expect(model.dasha.currentActivation).toBe(vm.dasha.currentActivation);
    expect(model.dasha.currentPressure).toBe(vm.dasha.currentPressure);
    expect(model.axes?.timing.status).toBe(vm.analyticalAxes?.timing.status);
    expect(model.eventTimeline?.status).toBe(vm.eventTimeline?.status);
    expect(model.transit.status).toBe(analysis.career.activation.transit?.status);
    expect(model.eventTimeline).not.toHaveProperty('diagnostics');
    expect(model.axes?.timing).not.toHaveProperty('supportingEvidenceOccurrenceIds');
    for (const period of model.dasha.periods) {
      expect(period).not.toHaveProperty('evidenceIds');
      expect(period).not.toHaveProperty('reasonText');
    }
  });

  it('preserves B06 presentation precedence and exact available window membership', () => {
    const analysis = production.productAnalysis;
    const vm = selectCareerViewModel(analysis);
    const model = selectCareerInsightsViewModel(analysis, vm);
    const timeline = vm.eventTimeline;
    const suppressed = vm.eventTimelineDiagnostics.some(code =>
      code === 'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED' ||
      code === 'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE');
    const expected = !timeline ? 'ABSENT' : timeline.status === 'UNAVAILABLE' ? 'UNAVAILABLE' :
      suppressed ? 'SUPPRESSED' : timeline.genericWindows.length === 0 ? 'EXECUTED_EMPTY' : 'WINDOWS_AVAILABLE';
    expect(model.eventTimelineState).toBe(expected);
    expect(model.eventTimeline?.genericWindows ?? []).toEqual(expected === 'WINDOWS_AVAILABLE'
      ? timeline!.genericWindows.map(w => ({ genericType: w.genericType, timing: {
        type: w.timing.type, start: w.timing.start, end: w.timing.end
      } })) : []);
  });

  it('keeps EN/HI occurrence membership, suppression and verdict authority identical', () => {
    const analysis = production.productAnalysis;
    const en = selectCareerInsightsViewModel(analysis, selectCareerViewModel(analysis, resolveUserFacingCopy('en')), { language: 'en' });
    const hi = selectCareerInsightsViewModel(analysis, selectCareerViewModel(analysis, resolveUserFacingCopy('hi')), { language: 'hi' });
    for (const section of ['strengths', 'challenges'] as const) {
      const membership = (model: typeof en) => model[section].factors.map(f => [f.evidence.id, f.eligibility, f.neutralCopy]);
      expect(membership(hi)).toEqual(membership(en));
    }
    expect(hi.suppressionDiagnostics).toEqual(en.suppressionDiagnostics);
    expect(hi.outlook.finalStatus).toBe(en.outlook.finalStatus);
    expect(hi.outlook.confidence).toBe(en.outlook.confidence);
    expect(hi.outlook.confidenceSource).toBe(en.outlook.confidenceSource);
    expect(hi.eventTimelineState).toBe(en.eventTimelineState);
  });
});

describe('PR-148 independent emitted source inventory', () => {
  // Pinned inventory of every technical.source literal the canonical
  // fixtures emit through selectCareerViewModel, mapped to the family
  // classifyEvidenceFamily must return. D1/D10/DASHA are the documented
  // unverified literals from CAREER-INSIGHTS-REDESIGN.md §2.1: the canonical
  // mapper emits them but the applicability contract has not admitted them,
  // so they fail closed as LINKAGE_UNRESOLVED. A newly emitted literal fails
  // this test explicitly instead of silently suppressing as UNKNOWN.
  const EXPECTED_SOURCE_FAMILIES: Readonly<Record<string, CareerEvidenceFamily>> = {
    C4_STRUCTURAL_REASONING: 'ORDINARY',
    D1: 'UNKNOWN',
    D10: 'UNKNOWN',
    DASHA: 'UNKNOWN'
  };

  it('pins every emitted technical.source literal to its classified family', () => {
    // goldenAcceptanceProductionHarness exposes exactly the
    // GoldenAcceptanceFixtureKind variants below — there are no
    // D10-present, B06-active, or alternate-dasha fixture kinds. If the
    // harness grows a variant, add it here: any new technical.source literal
    // it emits fails the pinned EXPECTED_SOURCE_FAMILIES inventory explicitly
    // instead of silently classifying as UNKNOWN.
    const emitted = new Set<string>();
    for (const fixtureKind of fixtureKinds) {
      const run = createGoldenAcceptanceProductionPipeline('CAREER', fixtureKind).run() as GoldenAcceptanceProductionResult;
      const vm = selectCareerViewModel(run.productAnalysis);
      for (const item of vm.evidence) {
        emitted.add(item.technical.source.trim().toUpperCase());
      }
    }

    expect(emitted.size).toBeGreaterThan(0);
    expect([...emitted].sort()).toEqual(Object.keys(EXPECTED_SOURCE_FAMILIES).sort());
    for (const literal of emitted) {
      expect(classifyEvidenceFamily(literal)).toBe(EXPECTED_SOURCE_FAMILIES[literal]);
    }
  });
});
