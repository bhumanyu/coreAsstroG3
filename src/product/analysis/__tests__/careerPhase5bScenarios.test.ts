import { describe, it, expect } from 'vitest';
import { selectCareerViewModel } from '../careerViewModel';
import { createProductAnalysis } from './testHelpers';
import {
  PHASE5B_SCENARIO_IDS,
  buildPhase5bScenario,
  buildPhase5bScenarios,
  applyPhase5bPatch,
  set,
  absent,
  empty
} from './careerPhase5bFixture';

/**
 * Phase 5B fixture expansion — twelve review scenarios built through the
 * typed patch DSL. These are projection variants over the synthetic helper
 * chart, never astronomical recalculations.
 */
describe('Phase 5B typed scenario builders', () => {
  const base = createProductAnalysis();

  it('exposes exactly the twelve review scenario ids', () => {
    expect([...PHASE5B_SCENARIO_IDS]).toEqual([
      'C11_VERDICT_ABSENT',
      'C11_PARTIAL_COVERAGE',
      'CONFIDENCE_MISMATCH',
      'C8_CANDIDATE_VS_QUALIFIED',
      'B04_DUPLICATE_FAMILIES',
      'B05_EMPTY',
      'C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE',
      'C10_CHALLENGING',
      'B01_AVAILABLE_B06_UNAVAILABLE',
      'DUPLICATE_EVIDENCE_IDENTITIES',
      'P4_UNRESOLVED_REFS',
      'MISSING_TECHNICAL_STAGES'
    ]);
  });

  it('buildPhase5bScenarios returns a ProductAnalysis for every scenario id', () => {
    const scenarios = buildPhase5bScenarios(base);
    for (const id of PHASE5B_SCENARIO_IDS) {
      const analysis = scenarios[id];
      expect(analysis.analysisId).toBe(base.analysisId);
      expect(analysis.career).toBeDefined();
      expect(analysis.wealth).toBeDefined();
    }
  });

  it('does not mutate the base analysis', () => {
    const before = JSON.stringify(base);
    buildPhase5bScenarios(base);
    expect(JSON.stringify(base)).toBe(before);
  });

  it('C11_VERDICT_ABSENT removes the synthesis rather than emptying it', () => {
    const analysis = buildPhase5bScenario(base, 'C11_VERDICT_ABSENT');
    expect(analysis.career.synthesis).toBeUndefined();
    expect('synthesis' in analysis.career).toBe(false);
    const vm = selectCareerViewModel(analysis);
    expect(vm.interpretationStates.verdictExists).toBe(false);
    expect(vm.interpretationStates.coverageComplete).toBe(false);
  });

  it('C11_PARTIAL_COVERAGE keeps the verdict but reports incomplete coverage', () => {
    const analysis = buildPhase5bScenario(base, 'C11_PARTIAL_COVERAGE');
    const vm = selectCareerViewModel(analysis);
    expect(vm.interpretationStates.verdictExists).toBe(true);
    expect(vm.interpretationStates.coverageComplete).toBe(false);
    expect(analysis.confidenceMetadata?.career?.coverage).toBe('PARTIAL');
  });

  it('CONFIDENCE_MISMATCH separates promise and synthesis confidence', () => {
    const analysis = buildPhase5bScenario(base, 'CONFIDENCE_MISMATCH');
    const vm = selectCareerViewModel(analysis);
    expect(analysis.career.promise.confidence).toBe('LOW');
    expect(analysis.career.synthesis?.confidence).toBe('HIGH');
    expect(vm.promise.confidence).toBe('LOW');
    expect(vm.conclusion.confidence).toBe('HIGH');
    expect(vm.conclusion.confidenceSource).toBe('C11_SYNTHESIS');
  });

  it('C8_CANDIDATE_VS_QUALIFIED preserves per-candidate qualification status', () => {
    const analysis = buildPhase5bScenario(base, 'C8_CANDIDATE_VS_QUALIFIED');
    const vm = selectCareerViewModel(analysis);
    expect(vm.expression.status).toBe('AVAILABLE');
    expect(vm.expression.candidates.map(c => c.qualificationStatus)).toEqual(['QUALIFIED', 'CANDIDATE']);
  });

  it('B04_DUPLICATE_FAMILIES retains repeated family rows without collapsing them', () => {
    const analysis = buildPhase5bScenario(base, 'B04_DUPLICATE_FAMILIES');
    const vm = selectCareerViewModel(analysis);
    expect(vm.profession.candidates).toHaveLength(2);
    expect(vm.profession.candidates[0].family).toBe('EXECUTIVE_LEADERSHIP');
    expect(vm.profession.candidates[1].family).toBe('EXECUTIVE_LEADERSHIP');
    expect(vm.profession.candidates[0].candidateId).not.toBe(vm.profession.candidates[1].candidateId);
  });

  it('B05_EMPTY distinguishes an executed-empty pathway from an absent one', () => {
    const analysis = buildPhase5bScenario(base, 'B05_EMPTY');
    expect(analysis.career.pathwayPotential).toBeDefined();
    expect(analysis.career.pathwayPotential?.verdict).toBe('NO_MODE_CANDIDATE');
    expect(analysis.career.pathwayPotential?.employment.candidateCount).toBe(0);
    expect(analysis.career.pathwayPotential?.independent.candidateCount).toBe(0);
    const absentAnalysis = applyPhase5bPatch(base, { career: { pathwayPotential: absent() } });
    expect(absentAnalysis.career.pathwayPotential).toBeUndefined();
  });

  it('C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE keeps per-period dates while the aggregate stays UNKNOWN', () => {
    const analysis = buildPhase5bScenario(base, 'C9_KNOWN_PERIODS_UNKNOWN_AGGREGATE');
    const dasha = analysis.career.activation.dasha;
    expect(dasha.status).toBe('AVAILABLE');
    expect(dasha.currentActivation).toBe('UNKNOWN');
    expect(dasha.periods.every(p => typeof p.start === 'string' && typeof p.end === 'string')).toBe(true);
    const vm = selectCareerViewModel(analysis);
    expect(vm.dasha.periods.map(p => p.planet)).toEqual(['Jupiter', 'Mercury', 'Venus']);
  });

  it('C10_CHALLENGING surfaces a conflicting D10 relationship verbatim', () => {
    const analysis = buildPhase5bScenario(base, 'C10_CHALLENGING');
    const vm = selectCareerViewModel(analysis);
    expect(vm.d10.relationship).toBe('CONFLICTS');
    expect(vm.d10.statement).toContain('conflicts');
  });

  it('B01_AVAILABLE_B06_UNAVAILABLE keeps axes and timeline states independent', () => {
    const analysis = buildPhase5bScenario(base, 'B01_AVAILABLE_B06_UNAVAILABLE');
    expect(analysis.career.analyticalAxes?.promise.status).toBe('AVAILABLE');
    expect(analysis.career.eventTimeline?.status).toBe('UNAVAILABLE');
    const vm = selectCareerViewModel(analysis);
    expect(vm.analyticalAxes?.timing.result?.guarantee).toBe('NONE');
    expect(vm.eventTimelineDiagnostics.length).toBeGreaterThan(0);
  });

  it('DUPLICATE_EVIDENCE_IDENTITIES exercises the first-wins id dedup contract', () => {
    const analysis = buildPhase5bScenario(base, 'DUPLICATE_EVIDENCE_IDENTITIES');
    const vm = selectCareerViewModel(analysis);
    expect(analysis.career.evidence).toHaveLength(2);
    expect(vm.evidence).toHaveLength(1);
    expect(vm.evidence[0].direction).toBe('SUPPORT');
    expect(vm.conclusion.challengingEvidenceCount).toBe(0);
  });

  it('P4_UNRESOLVED_REFS keeps unresolved references and partial source presence visible', () => {
    const analysis = buildPhase5bScenario(base, 'P4_UNRESOLVED_REFS');
    const p4 = analysis.career.integratedInterpretation;
    expect(p4).toBeDefined();
    expect(p4?.availability).toBe('PARTIAL');
    expect(p4?.sourcePresent.c10).toBe(false);
    expect(p4?.sourceStatus.c10).toBeNull();
    expect(p4?.claims[0].occurrenceIds).toEqual(['OCC_UNRESOLVED_1']);
    const vm = selectCareerViewModel(analysis);
    expect(vm.interpretationStates.p4Explainable).toBe(false);
    expect(vm.interpretationStates.p4SourcesSufficient).toBe(false);
  });

  it('EMPTY applies to array fields; on non-array fields it behaves as ABSENT', () => {
    const patched = applyPhase5bPatch(base, {
      asOf: empty(),
      career: {
        promise: { headline: empty() },
        evidence: empty(),
        qualifications: empty()
      }
    });

    // Non-array fields: EMPTY removes the field entirely (ABSENT semantics).
    expect('asOf' in patched).toBe(false);
    expect(patched.career.promise.headline).toBeUndefined();
    expect('headline' in patched.career.promise).toBe(false);

    // Array fields: EMPTY produces an executed-empty collection, which stays
    // distinguishable from ABSENT.
    expect(patched.career.evidence).toEqual([]);
    expect('evidence' in patched.career).toBe(true);
    expect(patched.career.qualifications).toEqual([]);
  });

  it('MISSING_TECHNICAL_STAGES removes optional stage fields instead of emptying them', () => {
    const analysis = buildPhase5bScenario(base, 'MISSING_TECHNICAL_STAGES');
    const profession = analysis.career.profession;
    expect(profession).toBeDefined();
    expect(profession?.stageCounts).toBeUndefined();
    expect(profession?.diagnostics).toBeUndefined();
    expect(profession?.patternQualifications).toBeUndefined();
    expect(profession?.candidates).toHaveLength(1);
    const withProfession = buildPhase5bScenario(base, 'B04_DUPLICATE_FAMILIES');
    const executedEmpty = applyPhase5bPatch(withProfession, {
      career: {
        profession: {
          candidates: empty(),
          diagnostics: empty(),
          stageCounts: {
            inputExpressions: set(0),
            matchedRules: set(0),
            generatedCandidates: set(0),
            d10QualifiedCandidates: set(0),
            d10RemovedCandidates: set(0),
            rankingEligibleCandidates: set(0),
            rankedCandidates: set(0)
          }
        }
      }
    });
    expect(executedEmpty.career.profession?.diagnostics).toEqual([]);
    expect(executedEmpty.career.profession?.candidates).toEqual([]);
    expect(executedEmpty.career.profession?.stageCounts?.inputExpressions).toBe(0);
  });
});
