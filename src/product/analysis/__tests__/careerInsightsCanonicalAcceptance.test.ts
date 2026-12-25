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
  type CareerEvidenceFamily,
  type CareerInsightsViewModel
} from '../careerInsightsViewModel';
import { resolveUserFacingCopy } from '../../life-analysis/userFacingInterpretation';
import type { CareerEventTimelineAnalysis } from '../../../domain/career/careerEventTimeline/careerEventTimelineTypes';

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

// No separately approved reproducible D10-present availability variant,
// B06-active variant or alternate-current-dasha input has been established.
// The selected-period golden is not an alternate current-period run.
// Per-source degraded states also require separate reproducible canonical
// inputs: C9 UNAVAILABLE condition assessment, C9 PARTIAL condition
// assessment, absent D10 and absent B01. MISSING_EVIDENCE degrades multiple
// career inputs together; it does not establish independent coverage of
// those states. Do not manufacture them by modifying ProductAnalysis.
const fixtureKinds: readonly GoldenAcceptanceFixtureKind[] = ['STANDARD', 'MISSING_EVIDENCE'];

// Source-derived fixture expectations, not a second implementation of B06
// precedence. STANDARD's pinned C11 baseline has only unqualified expressions;
// its MD activates and AD/PD do not activate, so P2-09B emits no candidates.
// MISSING_EVIDENCE removes the career natal inputs, leaving no qualified
// opportunity or supported challenge event. buildCareerEventTimeline returns
// UNAVAILABLE (not an executed-empty status) when P2-09B sourceCount is zero.
// These remain source-derived expectations, not observed fixture results:
// the test below checks the actual interpreter B06 output before checking
// the Insights projection. SUPPRESSED, EXECUTED_EMPTY and WINDOWS_AVAILABLE
// are not established by these fixtures and need separate canonical inputs.
const B06_EXPECTATIONS: Readonly<Record<GoldenAcceptanceFixtureKind, {
  state: CareerInsightsViewModel['eventTimelineState'];
  timeline: CareerInsightsViewModel['eventTimeline'];
}>> = {
  STANDARD: { state: 'UNAVAILABLE', timeline: { status: 'UNAVAILABLE', genericWindows: [] } },
  MISSING_EVIDENCE: { state: 'UNAVAILABLE', timeline: { status: 'UNAVAILABLE', genericWindows: [] } }
};

// Explicit narrative exclusions, audited against CareerInsightNarrative
// (text + localeAvailable only) and each enclosing Insights interface:
// - natalHeadline: display copy; retain natalStrength/natalConfidence and
//   every C11 verdict/provenance field. P4 summary/explanation are prose;
//   retain availability, explainability, source sufficiency and limitation codes.
// - primaryStyle, leadershipPotential, secondaryTraits: display strings;
//   retain expression.status and all candidate IDs/types/qualifications.
//   No separate style, leadership or trait enum exists in this DTO.
// - statement (D10, transit, pathways, periods): narrative only; retain
//   relationship, present/status/effect, verdict and per-pathway status,
//   and period level/planet/dates/direction/effect/conditionAssessment.
// - title/explanation: display strings; retain exact evidence ID/direction,
//   eligibility, neutralCopy and suppression flags. No structured fields
//   live inside either narrative object.
// - manifestations: narrative list only, without per-item IDs or status
//   codes; retain natal context in outlook. Do not derive enums from prose.
// Rest projections preserve every structured sibling and future fields;
// any newly localized field requires an explicit exclusion review.
function structuredInsights(model: CareerInsightsViewModel) {
  const { natalHeadline: _natal, p4Summary: _summary, p4Explanation: _explanation, ...outlook } = model.outlook;
  const { primaryStyle: _style, leadershipPotential: _leadership, secondaryTraits: _traits, ...expression } = model.expression;
  const { statement: _d10Statement, ...d10 } = model.d10;
  const { statement: _transitStatement, ...transit } = model.transit;
  const { manifestations: _manifestations, ...rest } = model;
  const section = (value: CareerInsightsViewModel['strengths']) => ({
    ...value,
    factors: value.factors.map(factor => {
      const { title: _title, explanation: _text, ...evidence } = factor.evidence;
      return { ...factor, evidence };
    })
  });
  const pathways = model.pathways && (() => {
    const { statement: _statement, ...structured } = model.pathways;
    return structured;
  })();
  return {
    ...rest, outlook, expression, d10, transit, pathways,
    strengths: section(model.strengths),
    challenges: section(model.challenges),
    dasha: {
      ...model.dasha,
      periods: model.dasha.periods.map(({ statement: _statement, ...period }) => period)
    }
  };
}

// Detailed-layer provenance stays at its owning CareerViewModel boundary.
// Explicit display-copy exclusions in this projection:
// - conclusion.headline/statement: presentation prose; confidenceSource,
//   headlineSource, integratedSynthesisAvailable and counts remain.
// - promise.headline/statement/manifestations: narrative strings; retain
//   natal strength/confidence (manifestations have no structured item IDs).
// - expression.primaryStyle/leadershipPotential/secondaryTraits: prose;
//   retain availability/status/coverage and candidate IDs/types/qualifications.
// - d10.statement and transit.statement: prose; retain relationship/status/effect.
// - period.statement and reasonText: producer/display prose; retain the
//   structured reason, diagnostics, assessments, identity and membership.
// - period.evidence[].title/explanation: localized labels/prose; retain each ID.
// - profession.statusCopy: display-only status copy; retain profession.status
//   and every structured candidate/ranking/coverage field.
// - evidence.title/explanation/roleLabel/directionLabel/sourceLabel: display
//   copy; retain occurrence identity, role, direction, rule and provenance,
//   including the original technical payload (not localized).
// Canonical B01/B02/B05/B06 structures are forwarded unchanged; their
// producer prose is locale-independent and is compared along with metadata.
// Any future localized CareerViewModel field must be deliberately added to
// this exclusion list and projection, never silently absorbed or stripped.
function structuredCareer(vm: CareerViewModel) {
  const { headline: _headline, statement: _statement, ...conclusion } = vm.conclusion;
  const { headline: _natalHeadline, statement: _natalStatement, manifestations: _manifestations, ...promise } = vm.promise;
  const { primaryStyle: _style, leadershipPotential: _leadership, secondaryTraits: _traits, ...expression } = vm.expression;
  const { statement: _d10, ...d10 } = vm.d10;
  const { statement: _transit, ...transit } = vm.transit;
  const period = (value: CareerViewModel['dasha']['md']) => {
    if (!value) return undefined;
    const { statement: _statement, reasonText: _reasonText, evidence, ...structured } = value;
    return { ...structured, evidence: evidence.map(e => e.id) };
  };
  const { statusCopy: _statusCopy, ...profession } = vm.profession;
  return {
    conclusion, promise, expression, d10, transit, profession,
    evidence: vm.evidence.map(({
      title: _title, explanation: _explanation, roleLabel: _roleLabel,
      directionLabel: _directionLabel, sourceLabel: _sourceLabel, ...structured
    }) => structured),
    professionFamilies: profession.candidates.map(c => ({ candidateId: c.candidateId, family: c.family })),
    pathwayComparison: vm.pathwayPotential,
    outcomeQualification: vm.outcomeQualification,
    analyticalAxes: vm.analyticalAxes,
    interpretationStates: vm.interpretationStates,
    confidenceCompleteness: vm.confidenceCompleteness,
    evidenceDiagnostics: vm.evidenceDiagnostics,
    eventTimeline: vm.eventTimeline,
    eventTimelineDiagnostics: vm.eventTimelineDiagnostics,
    dasha: {
      ...vm.dasha,
      periods: vm.dasha.periods.map(period),
      md: period(vm.dasha.md), ad: period(vm.dasha.ad), pd: period(vm.dasha.pd)
    }
  };
}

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
    else {
      // The harness strips career interpreter planetFacts, house/planet
      // analysis and interpretation, functional roles, planetary strength,
      // yogas, divisional interpretation and natal graha drishti. The real
      // chart, temporal state and wealth interpreter remain intact. Missing
      // natal evidence is not a challenge; remaining mapped rows still obey
      // the occurrence-level eligibility/suppression contract below.
      const c11 = production.career.conclusionData?.canonicalCareerFinalSynthesis;
      expect(c11?.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(c11?.evidenceIds).toEqual([]);
      expect(production.career.natalPromise.evidenceIds).toEqual([]);
      expect(raw.filter(e => e.source === 'C4_STRUCTURAL_REASONING').map(e => e.id)).toEqual([]);
      expect(eligibleOrdinary.map(e => e.id)).toEqual([]);
      expect(production.wealth.evidence.length).toBeGreaterThan(0);
      expect(production.temporalState.dashaInterpretation?.current).toBeDefined();
      // Canonical C11 citations are absent; surviving non-natal records are
      // not automatically absent, nor do they authorize a verdict upgrade.
      for (const row of directional) {
        if (!ordinary.has(row.technical.source.trim().toUpperCase()) &&
            !periodSources.has(row.technical.source.trim().toUpperCase()) &&
            !vm.evidenceDiagnostics.some(d => d.code === 'CAREER_EVIDENCE_IDENTITY_CONFLICT' && d.evidenceId === row.id)) {
          expect(model.suppressionDiagnostics).toContainEqual({
            evidenceId: row.id, reason: 'LINKAGE_UNRESOLVED'
          });
        }
      }
    }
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
    expect(canonical).toBeDefined();
    if (fixtureKind === 'MISSING_EVIDENCE') {
      expect(canonical?.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(canonical?.evidenceIds).toEqual([]);
      expect(vm.conclusion.integratedSynthesisAvailable).toBe(true);
      expect(model.outlook.verdictExists).toBe(true);
      expect(model.outlook.finalStatus).toBe('INSUFFICIENT_DATA');
      expect(model.outlook.confidence).toBe(canonical?.confidence);
      expect(model.outlook.confidenceSource).toBe('C11_SYNTHESIS');
      expect(vm.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
      expect(model.outlook.natalConfidence).toBe(analysis.career.promise.confidence);
    }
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
    const expected = B06_EXPECTATIONS[fixtureKind];
    // The actual chart-to-interpreter run invokes buildCareerEventTimeline.
    // Assert its result directly, not the downstream VM or a recomputed state.
    const timeline: CareerEventTimelineAnalysis | undefined =
      production.career.conclusionData?.careerEventTimeline;
    expect(timeline, fixtureKind + ': canonical B06 output').toBeDefined();
    expect(timeline?.status, fixtureKind + ': producer B06 status').toBe(expected.timeline?.status);
    expect(timeline?.genericWindows.map(({ genericType, timing }) => ({ genericType, timing })),
      fixtureKind + ': producer B06 window membership').toEqual(expected.timeline?.genericWindows);
    // UNAVAILABLE must be verified by cause, not status alone. B06 derives
    // status from the P2-09B source event count, but CareerEventTimelineAnalysis
    // does not expose sourceCount; the closest producer diagnostic is
    // NO_P2_09B_SOURCE_WINDOWS_AVAILABLE, emitted iff sourceCount === 0. The
    // upstream CareerEventsAnalysis.events array is the exact source input.
    expect(production.career.conclusionData?.careerEvents).toBeDefined();
    const sourceEvents = production.career.conclusionData?.careerEvents?.events;
    expect(sourceEvents?.length, fixtureKind + ': P2-09B source event count').toBe(0);
    expect(timeline?.diagnostics, fixtureKind + ': producer B06 zero-source diagnostic')
      .toContain('NO_P2_09B_SOURCE_WINDOWS_AVAILABLE');
    expect(model.eventTimelineState).toBe(expected.state);
    expect(model.eventTimeline).toEqual(expected.timeline);
  });

  it('keeps EN/HI occurrence membership, suppression and verdict authority identical', () => {
    const analysis = production.productAnalysis;
    const enVm = selectCareerViewModel(analysis, resolveUserFacingCopy('en'));
    const hiVm = selectCareerViewModel(analysis, resolveUserFacingCopy('hi'));
    const en = selectCareerInsightsViewModel(analysis, enVm, { language: 'en' });
    const hi = selectCareerInsightsViewModel(analysis, hiVm, { language: 'hi' });
    expect(structuredInsights(hi)).toEqual(structuredInsights(en));
    expect(structuredCareer(hiVm)).toEqual(structuredCareer(enVm));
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
