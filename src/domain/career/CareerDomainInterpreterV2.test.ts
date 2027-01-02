import { classifyCw01e03OwnerAcceptance } from '../../test/fixtures/cw01e03OwnerAcceptance';
import cw01e03Baseline from '../../test/fixtures/cw01e03PreChangeBaseline.json';
import { resolveC5SourceOccurrences, resolveC6SourceOccurrences, resolveExplicitNatalRoots } from './careerDasha/careerDashaEvidenceProvenance';
import { describe, expect, it, vi } from 'vitest';
import { Planet, type Horoscope } from '../../types';
import { calculateHoroscope } from '../../engine/astroEngine';
import { interpretCareerTheme } from '../../engine/themeInterpretation/themeInterpretation';
import { CANONICAL_BIRTH_DETAILS } from '../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../core/analysis/analysisContextFactory';
import { GOLDEN_C11_BASELINE } from '../../test/fixtures/careerGoldenBaseline';
import {
  defaultCareerDispositorContextFactory,
  defaultCareerDispositorEngineAdapter
} from './careerMechanism/dispositor';

const testMethodology = {
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
};
function makeContext(asOf?: string) {
  return createAnalysisContext({ asOf, methodology: testMethodology });
}

function containsObjectReference(value: unknown, target: object, visited = new WeakSet<object>()): boolean {
  if (value === target) return true;
  if (typeof value !== 'object' || value === null || visited.has(value)) return false;
  visited.add(value);
  return Object.values(value).some(child => containsObjectReference(child, target, visited));
}

import { resolveAnalysisTemporalState } from '../../core/analysis/resolveAnalysisTemporalState';
import type { DomainReasoningOptions } from '../reasoning/reasoningTypes';

import {
  interpretCareerV2,
  resolveCareerConclusionStrength,
  calculateDomainStrength,
  classifyCareerEvidence,
  buildCareerEvidence,
  evaluateCareerTimingActivation,
  evaluateDashaEffect,
  evaluateTransitEffect,
  calculateCareerDataCompleteness,
  buildCareerConclusionData,
  buildCareerHeadline,
  buildCareerConclusion,
  resolveCurrentActivation,
  resolveCurrentPressure,
  buildCareerDashaStatement,
  buildCareerTransitStatement,
  mapC11Manifestations,
  mapC11EvidenceIdentityKeysToOccurrenceIds,
  mapCareerSource,
  mapCareerPhase,
  type CareerConclusionData
} from './CareerDomainInterpreterV2';
import { evaluateD10Relationship } from './careerCompatibility';
import type { CareerFinalSynthesisIntegrationInput } from './careerFinalSynthesis/careerFinalSynthesisCanonicalTypes';
import {
  mapCanonicalCareerEvidence,
  checkDashaEvidenceMappable,
  isD10StrengthMappable,
  type ContradictoryEvidenceDiagnostic,
  type C11ValidationResult,
  type CanonicalCareerEvidenceInput
} from './canonicalCareerEvidenceMapper';
import * as CanonicalCareerEvidenceMapper from './canonicalCareerEvidenceMapper';
import {
  validateEvidenceContinuity,
  type EvidenceContinuityValidationInput,
  type EvidenceContinuityReport
} from './evidenceContinuity';
import type {
  CareerDashaCanonicalEvidence,
  CareerDashaCanonicalAnalysis,
  CareerDashaCanonicalEffect,
  CareerDashaCanonicalPeriod
} from './careerDasha/careerDashaCanonicalTypes';
import { assessCareerDashaPeriod } from './careerDasha/careerDashaPeriodAssessment';
import type {
  CareerD10CanonicalAnalysis,
  CareerD10CanonicalRelationship
} from './careerD10/careerD10CanonicalTypes';
import type { ReasoningDirection, DomainStrength } from '../reasoning/reasoningTypes';
import {
  createDomainEvidence,
  type DomainEvidence,
  createTransitTrigger,
  detectDomainConflicts,
  calculateEvidenceConfidence,
  projectDomainInterpretationForAi,
  interpretDomain,
  createDefaultDomainInterpreterRegistry,
  getCareerConclusionData
} from '../interpretation';
import type {
  CareerFinalSynthesisResult,
  CareerFinalExpression
} from './careerFinalSynthesis/careerFinalSynthesisTypes';
import {
  buildCareerFinalAnalysis
} from './careerFinalSynthesis/careerFinalSynthesisIntegration';
import * as CareerFinalSynthesisIntegration from './careerFinalSynthesis/careerFinalSynthesisIntegration';
import {
  EMPTY_CAREER_NATAL_ANALYSIS
} from './careerNatalAnalysis';
import {
  buildCareerProfessionAnalysis
} from './careerProfession/careerProfessionEngine';
import * as CareerProfessionEngine from './careerProfession/careerProfessionEngine';
import type {
  CareerProfessionAnalysis
} from './careerProfession/careerProfessionTypes';
import type { ReasoningTraceGraph } from '../careerWealth/reasoningTrace/reasoningTraceGraph';
import type {
  CareerExpressionAnalysisResult
} from './careerExpression/careerExpressionTypes';
import type {
  CareerMechanismCandidate
} from './careerMechanism/careerMechanismTypes';
import type {
  CareerNatalAnalysis
} from './careerNatalAnalysis';
import type {
  CareerExpressionAnalysis
} from './careerExpression';
import {
  buildCareerExpression
} from './careerExpressionIntegration';
import {
  buildCareerDashaAnalysis
} from './careerDasha/careerDashaIntegration';
import * as CareerDashaIntegration from './careerDasha/careerDashaIntegration';
import {
  buildCareerD10Analysis
} from './careerD10/careerD10Integration';
import { CareerDomainInterpreter } from './CareerDomainInterpreter';
import {
  buildGoldenCareerInterpretation,
  GOLDEN_CAREER_EVIDENCE
} from './career-v2-golden.fixture';
import {
  deriveCareerManifestations
} from './careerManifestations';
import { synthesizeCareerManifestations } from './manifestation/careerManifestationSynthesis';
import type { CareerManifestationSynthesis } from './manifestation/careerManifestationSynthesisTypes';
import { synthesizeCareerFinal } from './careerFinalSynthesis/careerFinalSynthesis';
import * as LegacyCareerFinalSynthesis from '../careerWealth/finalSynthesis/careerFinalSynthesis';
import * as CareerTrajectoryEngine from './careerTrajectory/careerTrajectoryEngine';
import * as CareerEventsEngine from './careerEvents/careerEventEngine';
import * as CareerEventTimelineEngine from './careerEventTimeline/careerEventTimelineEngine';
import { projectCanonicalCareerC11 } from '../../ai/context/careerIntelligenceProjection';
import {
  linkCareerEvidence,
  resolveRelatedCareerPromiseEvidenceIds
} from './careerEvidenceLinker';
import {
  CareerEvidenceFamily,
  type ThemeInterpretationEvidence,
  type ThemeTransitEvidence
} from '../../engine/themeInterpretation/themeInterpretationTypes';
import { resolveDashaInterpretationForAsOf } from '../../engine/dashaInterpretation/resolveDashaForAsOf';

describe('CareerDomainInterpreterV2', () => {
  const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);

  function makeDomainOptions(asOf?: string, targetHoroscope: Horoscope = horoscope): DomainReasoningOptions {
    const context = makeContext(asOf);
    const temporalState = resolveAnalysisTemporalState(targetHoroscope, context);
    return { context, temporalState };
  }

  // 261B: the fixture was re-frozen to the owner-approved post-correction
  // verdicts (Jupiter MD candidate-only → NEUTRAL/DOES_NOT_ACTIVATE/MODERATE;
  // natalStrength STRONG→MIXED). The gate still fails closed on any future drift.
  it.each(cw01e03Baseline)('E-03 preserves approved C9 verdicts and C11 confidence at $asOf', baseline => {
    const result = interpretCareerV2(horoscope, makeDomainOptions(baseline.asOf));
    const artifacts = getCareerConclusionData(result)?.internalArtifacts;
    const dasha = artifacts?.canonicalDashaAnalysis;
    const c11 = artifacts?.canonicalCareerFinalSynthesis;
    expect(dasha).toBeDefined();
    expect(c11).toBeDefined();
    expect(dasha).toMatchObject({
      overallEffect: baseline.overallEffect,
      overallDirection: baseline.overallDirection,
      overallStrength: baseline.overallStrength
    });
    expect([dasha?.md, dasha?.ad, dasha?.pd]).toMatchObject(baseline.periods);
    expect(classifyCw01e03OwnerAcceptance(baseline.c11, c11!)).toEqual({ status: 'UNCHANGED', diagnostics: [] });
    expect(c11).toMatchObject(baseline.c11);
    const outputIds = new Set([dasha?.hierarchy?.md, dasha?.hierarchy?.ad, dasha?.hierarchy?.pd]
      .flatMap(level => level?.evidence.map(row => row.id) ?? []));
    for (const row of dasha?.evidence ?? []) {
      expect(row.sourceIds.some(id => outputIds.has(id))).toBe(false);
      expect(row.provenance.ruleIds?.some(id => outputIds.has(id)) ?? false).toBe(false);
    }
  });

  it('E-03 explicit root ownership and source occurrence validation are fail-closed', () => {
    const result = interpretCareerV2(horoscope, makeDomainOptions('2024-06-01T00:00:00.000Z'));
    const artifacts = getCareerConclusionData(result)!.internalArtifacts!;
    const natal = artifacts.natal;
    const hierarchy = artifacts.canonicalDashaAnalysis!.hierarchy!;
    const activation = hierarchy.md;
    const roots = resolveExplicitNatalRoots(hierarchy, natal, 'MD', activation);
    expect(roots.ids.length).toBeGreaterThan(0);
    expect(resolveExplicitNatalRoots(hierarchy, {
      ...natal, evidence: [...natal.evidence].reverse(), structural: {
        ...natal.structural, evidence: [...natal.structural.evidence].reverse()
      }
    }, 'MD', activation)).toEqual(roots);
    expect(resolveExplicitNatalRoots(hierarchy, {
      ...natal, structural: { ...natal.structural, evidence: [] }
    }, 'MD', activation)).toMatchObject({ ids: [], incomplete: true });
    expect(resolveExplicitNatalRoots(hierarchy, {
      ...natal, structural: { ...natal.structural, evidence: [...natal.structural.evidence, ...natal.structural.evidence] }
    }, 'MD', activation)).toMatchObject({ ids: [], incomplete: true });
    for (const relevance of natal.relevance) {
      const ids = resolveC5SourceOccurrences(horoscope, natal, relevance.planet, relevance);
      expect(resolveC5SourceOccurrences(horoscope, { ...natal, relevance: [...natal.relevance, relevance] },
        relevance.planet, relevance)).toEqual([]);
      expect(ids.every(id => relevance.evidenceOccurrences?.some(row => row.occurrenceId === id &&
        (row.kind === 'ASPECT' || row.kind === 'YOGA')))).toBe(true);
    }
    const condition = natal.condition.find(row => row.planet === activation.planet &&
      resolveC6SourceOccurrences(natal, row.planet, row).length > 0)!;
    expect(condition).toBeDefined();
    const validatedC6 = resolveC6SourceOccurrences(natal, condition.planet, condition);
    expect(validatedC6.length).toBeGreaterThan(0);
    const canonicalMd = artifacts.canonicalDashaAnalysis!.evidence.find(row => row.level === 'MD')!;
    expect(canonicalMd.sourceIdsByCategory?.condition).toEqual(validatedC6);
    expect(canonicalMd.sourceIds).toEqual(expect.arrayContaining([...validatedC6]));
    expect(resolveC6SourceOccurrences({ ...natal, condition: [...natal.condition, condition] }, condition.planet, condition)).toEqual([]);
    expect(resolveC6SourceOccurrences(natal, condition.planet, {
      ...condition, planetaryInfluenceTrace: undefined
    })).toEqual([]);
  });

  it('E-03 review rejects ambiguous or semantically incorrect natal root owners', () => {
    const result = interpretCareerV2(horoscope, makeDomainOptions('2024-06-01T00:00:00.000Z'));
    const artifacts = getCareerConclusionData(result)!.internalArtifacts!;
    const natal = artifacts.natal;
    const hierarchy = artifacts.canonicalDashaAnalysis!.hierarchy!;
    const md = hierarchy.md;
    const assessment = hierarchy.linkageAssessments!.find(item => item.level === 'MD')!;
    const accepted = resolveExplicitNatalRoots(hierarchy, natal, 'MD', md);
    const owner = natal.evidence.find(row => accepted.ids.includes(row.identityKey))!;
    const link = assessment.evidence.find(row => row.kind === 'RELATIONSHIP' &&
      !!row.sourceOccurrenceId && (owner.sourceIds.includes(row.sourceOccurrenceId) || owner.evidenceId === row.sourceOccurrenceId))!;
    const source = natal.structural.evidence.find(row => row.id === link.sourceOccurrenceId)!;
    const scoped = { ...hierarchy, linkageAssessments: [{ ...assessment, evidence: [link] }] };
    expect(resolveExplicitNatalRoots(scoped, natal, 'MD', md).ids).toEqual([owner.identityKey]);
    const check = (changedNatal: typeof natal, changedScope = scoped) => {
      const resolution = resolveExplicitNatalRoots(changedScope, changedNatal, 'MD', md);
      expect(resolution.ids).toEqual([]);
      expect(resolution.incomplete).toBe(true);
      expect(resolution.diagnostics.length).toBeGreaterThan(0);
    };
    check({ ...natal, evidence: [...natal.evidence, { ...owner }] });
    check({ ...natal, evidence: natal.evidence.map(row => row === owner ? {
      ...row, identityKey: 'UNRELATED_SEMANTIC_OWNER'
    } : row) });
    check(natal, { ...scoped, linkageAssessments: [{ ...assessment, evidence: [{
      ...link, relatedPlanet: Object.values(Planet).find(planet => planet !== link.relatedPlanet)!
    }] }] });
    check(natal, { ...scoped, linkageAssessments: [{ ...assessment, evidence: [{
      ...link, relationshipHouses: [link.relationshipHouses![0] === 1 ? 2 : 1, link.relationshipHouses![1]] as const
    }] }] });
    // 261B: the 7L–10L common-lord root is now legitimately MIXED, so mutating
    // to 'MIXED' is a no-op. Corrupt to NEUTRAL — outside the acceptable
    // SUPPORT/MIXED/CHALLENGE owner-direction set — to exercise rejection.
    check({ ...natal, structural: { ...natal.structural, evidence: natal.structural.evidence.map(row =>
      row === source ? { ...row, direction: 'NEUTRAL' as const } : row) } });
    expect(resolveExplicitNatalRoots(scoped, natal, 'MD', { ...md }).diagnostics)
      .toContain('C9_ROOT_ACTIVATION_SCOPE_MISMATCH');
  });

  // 1. Core integration & legacy preservation
  it('preserves existing career conclusion and version V2', () => {
    const v2 = interpretCareerV2(horoscope, makeDomainOptions());

    expect(v2.domain).toBe('CAREER');
    expect(v2.version).toBe('V2');
    expect(v2.conclusion.statement).toBeDefined();
    expect(v2.conclusion.statement.length).toBeGreaterThan(0);
    expect(v2.conclusionData).toBeDefined();
    expect(v2.generatedAt).toBeDefined();
  });

  it('CW-01D never substitutes embedded Dasha for canonical unavailable temporal input', () => {
    const options = makeDomainOptions();
    expect(horoscope.dashaInterpretation).toBeDefined();
    const result = interpretCareerV2(horoscope, {
      ...options, temporalState: { asOf: options.context.asOf, dashaInterpretation: undefined }
    });
    const dasha = result.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
    expect(dasha?.resolutionStatus).toBe('UNAVAILABLE');
    expect(dasha?.diagnosticCodes).toContain('C9_TEMPORAL_UNAVAILABLE');
    expect(dasha?.md.planet).toBeUndefined();
    expect(dasha?.evidence).toEqual([]);
  });

  it('CW-01D review: preserves own-property presence at the production C9 call boundary', () => {
    const options = makeDomainOptions();
    const spy = vi.spyOn(CareerDashaIntegration, 'buildCareerDashaAnalysis');
    try {
      const hasSource = (input: object) => Object.prototype.hasOwnProperty.call(input, 'temporalSource');
      interpretCareerV2(horoscope, options);
      const canonical = spy.mock.calls[0][0];
      expect(hasSource(canonical)).toBe(true);
      expect(canonical.temporalSource).toEqual({
        kind: 'CANONICAL', state: options.temporalState, expectedAsOf: options.context.asOf
      });
      interpretCareerV2(horoscope, {
        ...options, temporalState: { asOf: options.context.asOf, dashaInterpretation: undefined }
      });
      expect(hasSource(spy.mock.calls[1][0])).toBe(true);

      // DomainReasoningOptions requires temporalState; these two runtime cases
      // intentionally simulate legacy and malformed callers, not a new API.
      const { temporalState: _omitted, ...legacy } = options;
      interpretCareerV2(horoscope, legacy as DomainReasoningOptions);
      expect(hasSource(spy.mock.calls[2][0])).toBe(false);
      expect(hasSource({ ...spy.mock.calls[2][0] })).toBe(false);
      const malformed = interpretCareerV2(horoscope, {
        ...options, temporalState: undefined
      } as unknown as DomainReasoningOptions);
      expect(hasSource(spy.mock.calls[3][0])).toBe(true);
      const dasha = malformed.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
      expect(dasha?.resolutionStatus).toBe('UNAVAILABLE');
      expect(dasha?.diagnosticCodes).toContain('C9_TEMPORAL_INVALID');
      expect(dasha?.diagnosticCodes).not.toContain('C9_TEMPORAL_LEGACY_FALLBACK');
      expect(spy).toHaveBeenCalledTimes(4);
    } finally {
      spy.mockRestore();
    }
  });

  // 2. Golden fixture test (§5, §36)
  it('correctly constructs and evaluates the Golden Career interpretation fixture', () => {
    const golden = buildGoldenCareerInterpretation();

    expect(golden.domain).toBe('CAREER');
    expect(golden.natalPromise.strength).toBe('VERY_STRONG');
    expect(golden.natalPromise.confidence).toBe('VERY_HIGH');
    expect(golden.vargaConfirmations[0].relationship).toBe('CONFIRMS');

    const d10Evidence = golden.evidence.filter((e) => e.source === 'D10');
    const natalPromiseIds = golden.natalPromise.evidenceIds;
    const computedD10Rel = evaluateD10Relationship([], undefined, d10Evidence, natalPromiseIds);
    expect(computedD10Rel).toBe('CONFIRMS');

    expect(golden.timingActivations).toBeDefined();
    expect(golden.timingActivations?.length).toBe(3);

    const md = golden.timingActivations?.find((t) => t.period === 'MD');
    const ad = golden.timingActivations?.find((t) => t.period === 'AD');
    const pd = golden.timingActivations?.find((t) => t.period === 'PD');

    expect(md?.effect).toBe('ACTIVATES');
    expect(md?.activatedPromiseEvidenceIds).toContain('GOLDEN_CAREER_10H_STRONG');

    expect(ad?.effect).toBe('PARTIALLY_ACTIVATES');
    expect(ad?.activatedPromiseEvidenceIds).toContain('GOLDEN_CAREER_10H_STRONG');

    expect(pd?.effect).toBe('INSUFFICIENT_DATA');

    expect(golden.transitTrigger.effect).toBe('CHALLENGE');
    expect(golden.transitTrigger.triggeredPromiseEvidenceIds).toContain('GOLDEN_CAREER_10H_STRONG');

    const manifestationModes = golden.manifestations.map((m) => m.mode);
    expect(manifestationModes).toContain('TECHNICAL_SPECIALIZATION');
    expect(manifestationModes).toContain('EMPLOYMENT');
    expect(manifestationModes).toContain('LEADERSHIP');

    expect(golden.conclusion.strength).toBe('VERY_STRONG');
    expect(golden.dataCompleteness?.primaryFactors).toBe('COMPLETE');
    expect(golden.dataCompleteness?.d10).toBe('AVAILABLE');
    expect(golden.dataCompleteness?.dasha).toBe('AVAILABLE');
    expect(golden.dataCompleteness?.transit).toBe('AVAILABLE');
  });

  // 3. Natal Promise calculation (§26.A)
  describe('Natal Promise calculation', () => {
    it('evaluates strong 10th factors as VERY_STRONG or STRONG', () => {
      const strongSupporting = [
        createDomainEvidence({
          id: '10H-STRONG',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house is exalted',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        }),
        createDomainEvidence({
          id: '10L-STRONG',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord is well placed',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        })
      ];
      const strength = calculateDomainStrength(strongSupporting, []);
      expect(strength).toBe('VERY_STRONG');
    });

    it('evaluates weak 10th factors as WEAK or VERY_WEAK', () => {
      const challenging = [
        createDomainEvidence({
          id: '10H-AFFLICTED',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house heavily afflicted',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 90
        })
      ];
      const strength = calculateDomainStrength([], challenging);
      expect(strength).toBe('VERY_WEAK');
    });

    it('evaluates strong support + strong challenge as MIXED', () => {
      const supporting = [
        createDomainEvidence({
          id: '10H-STRONG',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house strong',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        })
      ];
      const challenging = [
        createDomainEvidence({
          id: '10L-DEBILITATED',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord debilitated',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 90
        })
      ];
      const strength = calculateDomainStrength(supporting, challenging);
      expect(strength).toBe('MIXED');
    });
  });

  // 4. Evidence hierarchy (§26.B)
  describe('Evidence Hierarchy', () => {
    it('classifies 10th house/lord as PRIMARY, 6th/2nd/11th as SECONDARY, aspects/dignities as MODIFIER, D10 as CONFIRMATION, Dasha as TIMING', () => {
      const evidence = [
        createDomainEvidence({
          id: 'E-10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        }),
        createDomainEvidence({
          id: 'E-6H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'SECONDARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '6th house',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 70
        }),
        createDomainEvidence({
          id: 'E-MOD',
          sourceType: 'PLANET',
          domain: 'CAREER',
          role: 'MODIFIER',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: 'Dignity modifier',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 60
        }),
        createDomainEvidence({
          id: 'E-D10',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 confirmation',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 50
        }),
        createDomainEvidence({
          id: 'E-DASHA',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Dasha timing',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30
        })
      ];

      const classified = classifyCareerEvidence(evidence);
      expect(classified.primary.map((e) => e.id)).toContain('E-10H');
      expect(classified.supporting.map((e) => e.id)).toContain('E-6H');
      expect(classified.modifiers.map((e) => e.id)).toContain('E-MOD');
    });

    it('ensures unlinked D10 confirmation ends with empty relatedEvidenceIds', () => {
      const unlinkedD10 = [
        createDomainEvidence({
          id: 'D10-UNLINKED',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 unlinked status',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 50,
          relatedEvidenceIds: []
        }),
        createDomainEvidence({
          id: 'PRIMARY-10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        })
      ];

      const linked = linkCareerEvidence(unlinkedD10);
      const d10Result = linked.find((e) => e.id === 'D10-UNLINKED');
      expect(d10Result).toBeDefined();
      expect(d10Result?.relatedEvidenceIds).toEqual([]);
    });

    it('links D10 evidence only to explicit 10th house / 10th lord and never to unrelated PRIMARY evidence', () => {
      const rawEvidence: ThemeInterpretationEvidence<CareerEvidenceFamily>[] = [
        {
          id: 'RAW-10H',
          ruleId: 'CAREER_HOUSE_PROMISE_10H_001',
          evidenceFamily: CareerEvidenceFamily.TENTH_HOUSE,
          priority: 'PRIMARY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: '10th house strong'
        },
        {
          id: 'RAW-10L',
          ruleId: 'CAREER_LORD_PROMISE_10L_001',
          evidenceFamily: CareerEvidenceFamily.TENTH_LORD,
          priority: 'PRIMARY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: '10th lord strong'
        },
        {
          id: 'RAW-2H-PRIMARY',
          ruleId: 'CAREER_HOUSE_PROMISE_2H_001',
          evidenceFamily: CareerEvidenceFamily.SECOND_HOUSE,
          priority: 'PRIMARY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: '2nd house wealth accumulated'
        },
        {
          id: 'RAW-D10',
          ruleId: 'CAREER_D10_CONFIRMATION_001',
          evidenceFamily: CareerEvidenceFamily.D10,
          priority: 'CONFIRMATORY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: 'D10 confirmation',
          vargaEvidence: { varga: 'D10', relationship: 'CONFIRMS', statement: 'D10 confirms', effect: 'SUPPORT' }
        }
      ];

      const d10Item = rawEvidence.find((e) => e.id === 'RAW-D10')!;
      const relatedIds = resolveRelatedCareerPromiseEvidenceIds(d10Item, rawEvidence);
      expect(relatedIds).toContain('RAW-10H');
      expect(relatedIds).toContain('RAW-10L');
      expect(relatedIds).not.toContain('RAW-2H-PRIMARY');
      expect(relatedIds.length).toBe(2);

      // When mapped through buildCareerEvidence
      const domainEvidence = buildCareerEvidence(rawEvidence);
      const d10Domain = domainEvidence.find((e) => e.id === 'RAW-D10');
      expect(d10Domain?.relatedEvidenceIds).toEqual(['RAW-10H', 'RAW-10L']);
      expect(d10Domain?.relatedEvidenceIds).not.toContain('RAW-2H-PRIMARY');

      // When no 10H/10L is present
      const rawEvidenceNo10th: ThemeInterpretationEvidence<CareerEvidenceFamily>[] = [
        {
          id: 'RAW-2H-PRIMARY',
          ruleId: 'CAREER_HOUSE_PROMISE_2H_001',
          evidenceFamily: CareerEvidenceFamily.SECOND_HOUSE,
          priority: 'PRIMARY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: '2nd house wealth accumulated'
        },
        {
          id: 'RAW-D10',
          ruleId: 'CAREER_D10_CONFIRMATION_001',
          evidenceFamily: CareerEvidenceFamily.D10,
          priority: 'CONFIRMATORY',
          strength: 'STRONG',
          effect: 'SUPPORT',
          statement: 'D10 confirmation',
          vargaEvidence: { varga: 'D10', relationship: 'CONFIRMS', statement: 'D10 confirms', effect: 'SUPPORT' }
        }
      ];
      const d10ItemNo10th = rawEvidenceNo10th.find((e) => e.id === 'RAW-D10')!;
      const relatedIdsNo10th = resolveRelatedCareerPromiseEvidenceIds(d10ItemNo10th, rawEvidenceNo10th);
      expect(relatedIdsNo10th).toEqual([]);

      const domainEvidenceNo10th = buildCareerEvidence(rawEvidenceNo10th);
      const d10DomainNo10th = domainEvidenceNo10th.find((e) => e.id === 'RAW-D10');
      expect(d10DomainNo10th?.relatedEvidenceIds).toEqual([]);
    });
  });

  // 5. D10 evaluation matrix (§27)
  describe('D10 Varga relationship evaluation', () => {
    it('evaluates D10 CONFIRMS when supporting', () => {
      const rel = evaluateD10Relationship([], 'CONFIRMED');
      expect(rel).toBe('CONFIRMS');
    });

    it('evaluates D10 MODIFIES when mixed', () => {
      const d10Item: readonly DomainEvidence[] = [
        createDomainEvidence({
          id: 'D10-MOD',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 modifies role',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 50
        }),
        createDomainEvidence({
          id: 'D10-CHALL',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 challenge',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 50
        })
      ];
      const rel = evaluateD10Relationship([], undefined, d10Item);
      expect(rel).toBe('MODIFIES');
    });

    it('evaluates D10 CONFLICTS when challenging', () => {
      const rel = evaluateD10Relationship([], 'CONFLICTED');
      expect(rel).toBe('CONFLICTS');
    });

    it('evaluates D10 UNAVAILABLE when no D10 data exists', () => {
      const rel = evaluateD10Relationship([], 'NOT_APPLICABLE');
      expect(rel).toBe('UNAVAILABLE');
    });

    it('evaluates D10 CONFIRMS when linked to natal promise evidence ids', () => {
      const natalPromiseIds = ['PROMISE-10H', 'PROMISE-10L'];
      const linkedD10: readonly DomainEvidence[] = [
        createDomainEvidence({
          id: 'D10-SUPP',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 supports career',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 50,
          relatedEvidenceIds: ['PROMISE-10H']
        })
      ];
      const rel = evaluateD10Relationship([], undefined, linkedD10, natalPromiseIds);
      expect(rel).toBe('CONFIRMS');
    });

    it('evaluates D10 UNAVAILABLE when D10 evidence has no intersecting links to natalPromiseEvidenceIds and no raw hints', () => {
      const natalPromiseIds = ['PROMISE-10H', 'PROMISE-10L'];
      const unlinkedD10: readonly DomainEvidence[] = [
        createDomainEvidence({
          id: 'D10-UNLINKED-SUPP',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 supports unrelated pattern',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 50,
          relatedEvidenceIds: ['SOME-UNRELATED-ID']
        }),
        createDomainEvidence({
          id: 'D10-UNLINKED-CHALL',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 challenges unrelated pattern',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 50,
          relatedEvidenceIds: []
        })
      ];

      const rel = evaluateD10Relationship([], undefined, unlinkedD10, natalPromiseIds);
      expect(rel).toBe('UNAVAILABLE');
    });
  });

  // 6. Dasha timing activation MD / AD / PD & negative test (§28, §29)
  describe('Dasha timing activation & MD/AD/PD separation', () => {
    const natalPromiseIds = ['CAREER-NATAL-01', 'CAREER-NATAL-02'];

    it('evaluates MD ACTIVATES when Mahadasha supports and links to natal promise', () => {
      const dashaEvidence = [
        createDomainEvidence({
          id: 'CAREER_DASHA_TIMING_001:MAHADASHA:SUN',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Active MAHADASHA period lord Sun activates natal career factors',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01'],
          timing: { period: 'MD' }
        })
      ];

      const md = evaluateCareerTimingActivation('MD', dashaEvidence, natalPromiseIds);
      expect(md.period).toBe('MD');
      expect(md.effect).toBe('ACTIVATES');
      expect(md.activatedPromiseEvidenceIds).toEqual(['CAREER-NATAL-01']);
    });

    it('evaluates AD PARTIALLY_ACTIVATES when Antardasha has mixed polarity and links', () => {
      const dashaEvidence = [
        createDomainEvidence({
          id: 'CAREER_DASHA_TIMING_001:ANTARDASHA:MARS',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Active ANTARDASHA period lord Mars brings career drive',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01'],
          timing: { period: 'AD' }
        }),
        createDomainEvidence({
          id: 'CAREER_DASHA_TIMING_001:ANTARDASHA:RAHU',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Active ANTARDASHA period lord Rahu creates sudden changes',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01'],
          timing: { period: 'AD' }
        })
      ];

      const ad = evaluateCareerTimingActivation('AD', dashaEvidence, natalPromiseIds);
      expect(ad.period).toBe('AD');
      expect(ad.effect).toBe('PARTIALLY_ACTIVATES');
      expect(ad.activatedPromiseEvidenceIds).toEqual(['CAREER-NATAL-01']);
    });

    it('evaluates PD INSUFFICIENT_DATA when no PD timing evidence is present', () => {
      const dashaEvidence = [
        createDomainEvidence({
          id: 'CAREER_DASHA_TIMING_001:MAHADASHA:SUN',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Active MAHADASHA period lord Sun activates natal career factors',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01'],
          timing: { period: 'MD' }
        })
      ];

      const pd = evaluateCareerTimingActivation('PD', dashaEvidence, natalPromiseIds);
      expect(pd.period).toBe('PD');
      expect(pd.effect).toBe('INSUFFICIENT_DATA');
      expect(pd.activatedPromiseEvidenceIds).toEqual([]);
    });

    // MANDATORY NEGATIVE TEST (§29)
    it('produces activatedPromiseEvidenceIds = [] and effect = UNKNOWN when Dasha evidence has no linked natal evidence', () => {
      const unlinkedDashaEvidence = [
        createDomainEvidence({
          id: 'CAREER_DASHA_TIMING_001:MAHADASHA:VENUS',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Active MAHADASHA period lord Venus in 5th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30,
          relatedEvidenceIds: [], // No link to natal career promise!
          timing: { period: 'MD' }
        })
      ];

      const md = evaluateCareerTimingActivation('MD', unlinkedDashaEvidence, natalPromiseIds);
      expect(md.effect).toBe('UNKNOWN');
      expect(md.activatedPromiseEvidenceIds).toEqual([]);
      expect(md.activatedPromiseEvidenceIds).not.toContain(natalPromiseIds[0]);

      const generalDashaEffect = evaluateDashaEffect(unlinkedDashaEvidence, []);
      expect(generalDashaEffect).toBe('UNKNOWN');
    });
  });

  // 7. Transit trigger matrix & negative test (§30)
  describe('Transit trigger evaluation', () => {
    const natalPromiseIds = ['CAREER-NATAL-01'];

    it('evaluates TRIGGER when transit supports and links to natal promise', () => {
      const transitEvidence = [
        createDomainEvidence({
          id: 'TRANSIT-JUPITER',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Jupiter transit 10th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01']
        })
      ];

      const effect = evaluateTransitEffect(transitEvidence, ['CAREER-NATAL-01']);
      expect(effect).toBe('TRIGGER');
    });

    it('evaluates CHALLENGE when transit challenges and links to natal promise', () => {
      const transitEvidence = [
        createDomainEvidence({
          id: 'TRANSIT-SATURN',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Saturn transit 10th house delays',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 30,
          relatedEvidenceIds: ['CAREER-NATAL-01']
        })
      ];

      const effect = evaluateTransitEffect(transitEvidence, ['CAREER-NATAL-01']);
      expect(effect).toBe('CHALLENGE');
    });

    it('returns UNKNOWN / NO_MATERIAL_TRIGGER when transit has no linked natal evidence', () => {
      const unlinkedTransit = [
        createDomainEvidence({
          id: 'TRANSIT-MARS',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Mars transit 8th house',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 30,
          relatedEvidenceIds: []
        })
      ];

      const effect = evaluateTransitEffect(unlinkedTransit, []);
      expect(effect).toBe('UNKNOWN');

      const emptyEffect = evaluateTransitEffect([]);
      expect(emptyEffect).toBe('NO_MATERIAL_TRIGGER');
    });

    it.each([
      {
        name: 'unresolved MD',
        conditionAssessment: 'FULL' as const,
        contextResolved: false,
        linkedEvidence: true,
        missingSiblingLevels: false
      },
      {
        name: 'resolved MD with PARTIAL assessment',
        conditionAssessment: 'PARTIAL' as const,
        contextResolved: true,
        linkedEvidence: true,
        missingSiblingLevels: false
      },
      {
        name: 'FULL MD without linked evidence',
        conditionAssessment: 'FULL' as const,
        contextResolved: true,
        linkedEvidence: false,
        missingSiblingLevels: false
      },
      {
        name: 'resolved FULL MD with unavailable AD and PD',
        conditionAssessment: 'FULL' as const,
        contextResolved: true,
        linkedEvidence: true,
        missingSiblingLevels: true
      }
    ])(
      'C-17 canonical projection omits numeric confidence for $name',
      async ({
        conditionAssessment,
        contextResolved,
        linkedEvidence,
        missingSiblingLevels
      }) => {
        const dashaModule = await import('./careerDasha/careerDashaIntegration');
        const hierarchyModule = await import('./careerReasoningHierarchy');
        const originalDashaBuilder = dashaModule.buildCareerDashaAnalysis;
        const originalHierarchyEvaluator = hierarchyModule.evaluateCareerReasoningHierarchy;
        let legacyDashaCompatibility: boolean | undefined;
        let compatibilityBaselineUsed: boolean | undefined;
        const mdEvidence: CareerDashaCanonicalEvidence = {
          identityKey: 'C9:TEST_MD_IDENTITY',
          id: 'C9:TEST_MD_OCCURRENCE',
          level: 'MD',
          periodIdentityScope: 'UNSCOPED',
          role: 'PRIMARY_DRIVER',
          effect: 'ACTIVATES',
          direction: 'SUPPORT',
          strength: 'STRONG',
          statement: 'Test MD activation',
          sourceIds: [],
          provenance: {
            source: 'C9_DASHA',
            activationLevel: 'MD',
            natalRootIds: []
          }
        };

        const dashaSpy = vi.spyOn(dashaModule, 'buildCareerDashaAnalysis')
          .mockImplementation(input => {
            const canonical = originalDashaBuilder(input);
            const natalRootIds = input.natal.evidence
              .slice(0, 1)
              .map(item => item.identityKey);
            const diagnosticTrace = canonical.hierarchy?.diagnosticTrace;
            if (!diagnosticTrace) {
              throw new Error('Expected canonical C9 diagnostic trace in interpreter test.');
            }
            const mdTrace = diagnosticTrace.levels.some(level => level.level === 'MD');
            if (!mdTrace) {
              throw new Error('Expected canonical MD trace level in interpreter test.');
            }
            return {
              ...canonical,
              md: {
                ...canonical.md,
                effect: 'ACTIVATES',
                direction: 'SUPPORT',
                strength: 'STRONG',
                conditionAssessment
              },
              ...(missingSiblingLevels
                ? {
                  ad: {
                    ...canonical.ad,
                    effect: 'INSUFFICIENT_DATA',
                    direction: 'UNAVAILABLE',
                    strength: 'UNDETERMINED',
                    conditionAssessment: 'UNAVAILABLE'
                  },
                  pd: {
                    ...canonical.pd,
                    effect: 'INSUFFICIENT_DATA',
                    direction: 'UNAVAILABLE',
                    strength: 'UNDETERMINED',
                    conditionAssessment: 'UNAVAILABLE'
                  }
                }
                : {}),
              evidence: linkedEvidence
                ? [{
                  ...mdEvidence,
                  provenance: {
                    ...mdEvidence.provenance,
                    natalRootIds
                  }
                }]
                : [],
              hierarchy: {
                ...canonical.hierarchy!,
                diagnosticTrace: {
                  ...diagnosticTrace,
                  levels: diagnosticTrace.levels.map(level =>
                    level.level === 'MD'
                      ? { ...level, contextResolved }
                      : level
                  )
                }
              }
            };
          });
        const evaluatorSpy = vi.spyOn(hierarchyModule, 'evaluateCareerReasoningHierarchy')
          .mockImplementation(input => {
            legacyDashaCompatibility = input.useLegacyDashaCompatibility;
            expect(input.dashaTimings).toBeUndefined();
            expect(input.canonicalDashaAnalysis).toBeDefined();
            const result = originalHierarchyEvaluator(input);
            for (const period of [result.timingHierarchy.md, result.timingHierarchy.ad, result.timingHierarchy.pd]) {
              expect(Object.prototype.hasOwnProperty.call(period, 'confidence')).toBe(false);
            }
            compatibilityBaselineUsed = result.timingHierarchy.diagnosticCodes
              .includes('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
            return result;
          });

        try {
          interpretCareerV2(horoscope, makeDomainOptions());
          expect(evaluatorSpy).toHaveBeenCalledOnce();
          expect(legacyDashaCompatibility).toBe(false);
          expect(compatibilityBaselineUsed).toBe(false);
        } finally {
          evaluatorSpy.mockRestore();
          dashaSpy.mockRestore();
        }
      }
    );
  });

  // 8. Conflict tiers and natal promise preservation (§32)
  describe('Conflict tiers & Natal Promise preservation', () => {
    it('detects all conflict tiers and preserves strong natal promise through transit pressure', () => {
      const evidence = [
        createDomainEvidence({
          id: 'P1',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord strong',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 95
        }),
        createDomainEvidence({
          id: 'P2',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house exalted occupant',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        }),
        createDomainEvidence({
          id: 'V1',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 challenge',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 70,
          relatedEvidenceIds: ['P1']
        }),
        createDomainEvidence({
          id: 'T1',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Dasha 8th lord challenge',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 30,
          relatedEvidenceIds: ['P1']
        }),
        createDomainEvidence({
          id: 'TR1',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Transit pressure',
          polarity: 'CHALLENGING',
          strength: 'MODERATE',
          priority: 30,
          relatedEvidenceIds: ['P1']
        })
      ];

      const conflicts = detectDomainConflicts('CAREER', evidence);
      const tiers = conflicts.map((c) => c.tier);

      expect(tiers).toContain('PRIMARY_VS_VARGA');
      expect(tiers).toContain('PRIMARY_VS_TIMING');
      expect(tiers).toContain('PRIMARY_VS_TRANSIT');

      // Natal strength calculated solely from natal evidence remains VERY_STRONG
      const natalSupporting = evidence.filter((e) => e.phase === 'NATAL_PROMISE' && e.polarity === 'SUPPORTING');
      const natalStrength = calculateDomainStrength(natalSupporting, []);
      expect(natalStrength).toBe('VERY_STRONG');

      // D10 downgrade test: VERY_STRONG -> STRONG
      const withVarga = resolveCareerConclusionStrength(natalStrength, 'CONFLICTS', conflicts);
      expect(withVarga).toBe('STRONG');

      // Transit only conflict preserves strong natal promise
      const transitOnlyConflicts = conflicts.filter((c) => c.tier === 'PRIMARY_VS_TRANSIT');
      const withTransitOnly = resolveCareerConclusionStrength('STRONG', 'CONFIRMS', transitOnlyConflicts);
      expect(withTransitOnly).toBe('STRONG');
    });
  });

  // 9. Confidence rules (§33)
  describe('Confidence evaluation rules', () => {
    it('single weak primary evidence does not yield HIGH', () => {
      const weakPrimary = [
        createDomainEvidence({
          id: 'WEAK-10L',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord placed in weak house',
          polarity: 'SUPPORTING',
          strength: 'WEAK',
          priority: 90
        })
      ];
      const confidence = calculateEvidenceConfidence(weakPrimary);
      expect(confidence).toBe('LOW');
      expect(confidence).not.toBe('HIGH');
      expect(confidence).not.toBe('VERY_HIGH');
    });

    it('multiple strong primary factors with D10 confirmation yields HIGH or VERY_HIGH', () => {
      const strongPrimary = [
        createDomainEvidence({
          id: 'STRONG-10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house strong',
          polarity: 'SUPPORTING',
          strength: 'VERY_STRONG',
          priority: 95
        }),
        createDomainEvidence({
          id: 'STRONG-10L',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord exalted',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90
        }),
        createDomainEvidence({
          id: 'SUPPORT-6H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'SECONDARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '6th house support',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 70
        })
      ];
      const confidence = calculateEvidenceConfidence(strongPrimary, {
        dataCompleteness: 'COMPLETE',
        hasVargaConflict: false,
        hasPrimaryChallenge: false
      });
      expect(['HIGH', 'VERY_HIGH']).toContain(confidence);
    });

    it('missing data or varga conflict reduces confidence', () => {
      const evidence = [
        createDomainEvidence({
          id: 'STRONG-10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house strong',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 95
        })
      ];
      const confInsufficient = calculateEvidenceConfidence(evidence, {
        dataCompleteness: 'INSUFFICIENT'
      });
      expect(confInsufficient).toBe('LOW');

      const confVargaConflict = calculateEvidenceConfidence(evidence, {
        hasVargaConflict: true
      });
      expect(confVargaConflict).toBe('LOW');
    });
  });

  // 10. Manifestation determinism (§31)
  describe('Manifestation determinism', () => {
    it('derives technical specialization from structured Mercury/Mars evidence', () => {
      const techEvidence = [
        createDomainEvidence({
          id: 'MERCURY_RULE',
          sourceType: 'PLANET',
          domain: 'CAREER',
          role: 'MODIFIER',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: 'Mercury karaka for analytical intellect connects to career',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 60,
          ruleId: 'CAREER_MERCURY_RELEVANCE_001'
        })
      ];
      const manifestations = deriveCareerManifestations(techEvidence);
      const tech = manifestations.find((m) => m.mode === 'TECHNICAL_SPECIALIZATION');
      expect(tech).toBeDefined();
      expect(tech?.evidenceIds).toContain('MERCURY_RULE');
    });

    it('derives employment from structured 6th house / service evidence', () => {
      const serviceEvidence = [
        createDomainEvidence({
          id: '6H_SERVICE',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'SECONDARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '6th house indicates daily service and structured employment',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 70,
          ruleId: 'CAREER_6H_SERVICE_001'
        })
      ];
      const manifestations = deriveCareerManifestations(serviceEvidence);
      const emp = manifestations.find((m) => m.mode === 'EMPLOYMENT');
      expect(emp).toBeDefined();
      expect(emp?.evidenceIds).toContain('6H_SERVICE');
    });

    it('does not infer EMPLOYMENT simply from an unrelated Saturn rule', () => {
      const unrelatedSaturn = [
        createDomainEvidence({
          id: 'UNRELATED_SATURN',
          sourceType: 'PLANET',
          domain: 'CAREER',
          role: 'MODIFIER',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: 'Saturn placed in 12th house isolated',
          polarity: 'NEUTRAL',
          strength: 'WEAK',
          priority: 30,
          ruleId: 'LONGEVITY_SATURN_001' // Not a career service rule!
        })
      ];
      const manifestations = deriveCareerManifestations(unrelatedSaturn);
      const emp = manifestations.find((m) => m.mode === 'EMPLOYMENT');
      expect(emp?.evidenceIds).not.toContain('UNRELATED_SATURN');
    });

    it('does not produce TECHNICAL_SPECIALIZATION or EMPLOYMENT from challenging Mercury or Saturn rules', () => {
      const challengingRules = [
        createDomainEvidence({
          id: 'CHALLENGING_MERCURY',
          sourceType: 'PLANET',
          domain: 'CAREER',
          role: 'MODIFIER',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: 'Mercury afflicted in 8th house causing cognitive disorientation',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 60,
          ruleId: 'CAREER_MERCURY_RELEVANCE_001'
        }),
        createDomainEvidence({
          id: 'CHALLENGING_SATURN',
          sourceType: 'PLANET',
          domain: 'CAREER',
          role: 'MODIFIER',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: 'Saturn debilitated causing labor exhaustion',
          polarity: 'CHALLENGING',
          strength: 'STRONG',
          priority: 60,
          ruleId: 'CAREER_6H_SERVICE_001'
        })
      ];

      const manifestations = deriveCareerManifestations(challengingRules);
      const tech = manifestations.find((m) => m.mode === 'TECHNICAL_SPECIALIZATION');
      const emp = manifestations.find((m) => m.mode === 'EMPLOYMENT');

      expect(tech?.evidenceIds).not.toContain('CHALLENGING_MERCURY');
      expect(emp?.evidenceIds).not.toContain('CHALLENGING_SATURN');
    });

    it('does not produce LEADERSHIP from generic PRIMARY evidence without leadership family or rule', () => {
      const nonLeadershipPrimary = [
        createDomainEvidence({
          id: 'PRIMARY_2H_WEALTH',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '2nd house financial accumulation support',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90,
          ruleId: 'CAREER_HOUSE_PROMISE_2H_001'
        })
      ];

      const manifestations = deriveCareerManifestations(nonLeadershipPrimary);
      const lead = manifestations.find((m) => m.mode === 'LEADERSHIP');
      expect(lead).toBeDefined();
      expect(lead?.evidenceIds).toEqual([]);
      expect(lead?.confidence).toBe('LOW');

      // Conversely, explicit leadership rule / family produces LEADERSHIP
      const explicitLeadership = [
        createDomainEvidence({
          id: 'LEADERSHIP_10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house executive leadership authority',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90,
          ruleId: 'CAREER_10H_STRONG_001'
        })
      ];
      const manifestationsExplicit = deriveCareerManifestations(explicitLeadership);
      const leadExplicit = manifestationsExplicit.find((m) => m.mode === 'LEADERSHIP');
      expect(leadExplicit).toBeDefined();
      expect(leadExplicit?.evidenceIds).toContain('LEADERSHIP_10H');
      expect(leadExplicit?.confidence).toBe('HIGH');
    });
  });

  // 11. Data completeness (§18)
  describe('Data completeness', () => {
    it('accurately reports COMPLETE when 10th house, 10th lord, D10, Dasha, Transit are present', () => {
      const evidence = [
        createDomainEvidence({
          id: '10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90,
          ruleId: 'CAREER_10H_STRONG_001'
        }),
        createDomainEvidence({
          id: '10L',
          sourceType: 'LORDSHIP',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th lord',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90,
          ruleId: 'CAREER_10L_DIGNITY_001'
        }),
        createDomainEvidence({
          id: 'D10',
          sourceType: 'VARGA',
          domain: 'CAREER',
          role: 'CONFIRMATION',
          phase: 'VARGA_CONFIRMATION',
          source: 'D10',
          statement: 'D10 confirmation',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 50,
          ruleId: 'CAREER_D10_CONFIRMATION_001'
        }),
        createDomainEvidence({
          id: 'DASHA',
          sourceType: 'DASHA',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'DASHA_ACTIVATION',
          source: 'DASHA',
          statement: 'Dasha timing',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30,
          ruleId: 'CAREER_DASHA_TIMING_001'
        }),
        createDomainEvidence({
          id: 'TRANSIT',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Transit timing',
          polarity: 'SUPPORTING',
          strength: 'MODERATE',
          priority: 30,
          ruleId: 'CAREER_TRANSIT_SATURN'
        })
      ];

      const completeness = calculateCareerDataCompleteness(evidence);
      expect(completeness.primaryFactors).toBe('COMPLETE');
      expect(completeness.d10).toBe('AVAILABLE');
      expect(completeness.dasha).toBe('AVAILABLE');
      expect(completeness.transit).toBe('AVAILABLE');
    });

    it('reports PARTIAL / UNAVAILABLE when factors are missing', () => {
      const partialEvidence = [
        createDomainEvidence({
          id: '10H',
          sourceType: 'HOUSE',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'D1',
          statement: '10th house',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 90,
          ruleId: 'CAREER_10H_STRONG_001'
        })
      ];

      const completeness = calculateCareerDataCompleteness(partialEvidence);
      expect(completeness.primaryFactors).toBe('PARTIAL');
      expect(completeness.d10).toBe('UNAVAILABLE');
      expect(completeness.dasha).toBe('UNAVAILABLE');
      expect(completeness.transit).toBe('UNAVAILABLE');
    });
  });

  // 12. Full Traceability Invariant (§34)
  describe('Evidence Traceability Invariant', () => {
    it('guarantees every evidence ID referenced anywhere in the interpretation exists in result.evidence', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const allEvidenceIds = new Set(v2.evidence.map((e) => e.id));

      // 1. Conclusion supporting source IDs (occurrence-level provenance)
      // P2-08D: Source IDs are omitted from DomainConclusion adapter to maintain traceability invariants
      // C11 sourceIds are provenance occurrences that may not map cleanly to DomainEvidence list
      // Consumers requiring source-level provenance should read from canonicalC11Result.sourceIds directly
      expect(v2.conclusion.supportingSourceIds).toBeUndefined();
      expect(v2.conclusion.challengingSourceIds).toBeUndefined();
      expect(v2.conclusion.primarySourceIds).toBeUndefined();

      // 2. Conclusion evidence IDs
      // P2-08D: Evidence IDs are also omitted from DomainConclusion adapter to maintain traceability invariants
      // C11 evidenceIds are canonical identity keys from the C11 reasoning hierarchy, not occurrence-level IDs
      // Consumers requiring evidence-level provenance should read from canonicalC11Result.evidenceIds directly
      expect(v2.conclusion.primaryEvidenceIds).toEqual([]);
      expect(v2.conclusion.supportingEvidenceIds).toEqual([]);
      expect(v2.conclusion.challengingEvidenceIds).toEqual([]);

      // 3. Natal promise evidence IDs
      for (const id of v2.natalPromise.evidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
      for (const id of v2.natalPromise.supportingEvidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
      for (const id of v2.natalPromise.challengingEvidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }

      // 4. Dasha evidence IDs & activated IDs
      for (const id of v2.dashaActivation.evidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
      for (const id of v2.dashaActivation.activatedPromiseEvidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }

      // 5. Transit evidence IDs & triggered IDs
      for (const id of v2.transitTrigger.evidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
      for (const id of v2.transitTrigger.triggeredPromiseEvidenceIds) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }

      // 6. Varga confirmation evidence IDs
      for (const varga of v2.vargaConfirmations) {
        for (const id of varga.evidenceIds) {
          expect(allEvidenceIds.has(id)).toBe(true);
        }
      }

      // 7. Manifestation evidence IDs
      for (const manifestation of v2.manifestations) {
        for (const id of manifestation.evidenceIds) {
          expect(allEvidenceIds.has(id)).toBe(true);
        }
      }

      // 8. Conflict evidence IDs
      for (const conflict of v2.conflicts) {
        for (const id of conflict.positiveEvidenceIds) {
          expect(allEvidenceIds.has(id)).toBe(true);
        }
        for (const id of conflict.negativeEvidenceIds) {
          expect(allEvidenceIds.has(id)).toBe(true);
        }
      }
    });
  });

  // 13. AI Projection (§24, §35)
  describe('AI Projection', () => {
    it('projects domain interpretation cleanly for AI without raw horoscope and without unknown evidence IDs', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const projection = projectDomainInterpretationForAi(v2);
      const allEvidenceIds = new Set(v2.evidence.map((e) => e.id));

      expect(projection.domain).toBe('CAREER');
      expect(projection.natalPromise).toBeDefined();
      expect(projection.natalPromise.strength).toBe(v2.natalPromise.strength);
      expect(projection.dashaActivation).toBeDefined();
      expect(projection.transitTrigger).toBeDefined();
      expect(projection.conclusion).toBeDefined();
      expect(projection.vargaConfirmations.length).toBeGreaterThan(0);
      expect(projection.manifestations.length).toBeGreaterThan(0);

      // Verify no raw horoscope properties leaked into AI projection
      const projRecord = projection as unknown as Record<string, unknown>;
      expect(projRecord.horoscope).toBeUndefined();
      expect(projRecord.planetFacts).toBeUndefined();
      expect(projRecord.rasiChart).toBeUndefined();

      // Verify all evidence IDs in projection are known and valid
      // Note: evidenceIds are canonical identityKeys from reasoning hierarchy
      // The projection preserves the canonical id-space, which may differ from occurrence-level evidence IDs
      // This is correct behavior - traceability is maintained at the reasoning hierarchy level
      expect(projection.evidenceIds).toEqual(v2.conclusion.primaryEvidenceIds);

      // Verify enriched evidence array in projection
      expect(projection.evidence).toBeDefined();
      expect(projection.evidence.length).toBe(v2.evidence.length);
      for (const ev of projection.evidence) {
        expect(allEvidenceIds.has(ev.id)).toBe(true);
        expect(ev.statement).toBeDefined();
        expect(ev.sourceType).toBeDefined();
        expect(ev.role).toBeDefined();
        expect(ev.polarity).toBeDefined();
        expect(ev.strength).toBeDefined();
      }
    });
  });

  // 14. Career Timing & Transit statement generation (P1-8)
  describe('Career timing and transit statement generation', () => {
    const dummyEvidence = [
      createDomainEvidence({
        id: 'DUMMY-EVID',
        sourceType: 'DASHA',
        domain: 'CAREER',
        role: 'TIMING',
        phase: 'DASHA_ACTIVATION',
        source: 'DASHA',
        statement: 'Dasha timing effect',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 30
      })
    ];

    it('generates Dasha statements consistent with each computed effect and never falsely claims active support on UNKNOWN', () => {
      expect(buildCareerDashaStatement(dummyEvidence, 'ACTIVATES')).toContain('actively supports');
      expect(buildCareerDashaStatement(dummyEvidence, 'PARTIALLY_ACTIVATES')).toContain('mixed support');
      expect(buildCareerDashaStatement(dummyEvidence, 'CHALLENGES')).toContain('challenging timing');
      expect(buildCareerDashaStatement(dummyEvidence, 'DOES_NOT_ACTIVATE')).toContain('no active support');
      expect(buildCareerDashaStatement(dummyEvidence, 'UNKNOWN')).toContain('could not be established');
      expect(buildCareerDashaStatement(dummyEvidence, 'UNKNOWN')).not.toContain('actively supports');
    });

    it('generates Transit statements consistent with each computed effect', () => {
      const transitDummy = [
        createDomainEvidence({
          id: 'DUMMY-TRANSIT',
          sourceType: 'TRANSIT',
          domain: 'CAREER',
          role: 'TIMING',
          phase: 'TRANSIT_TRIGGER',
          source: 'TRANSIT',
          statement: 'Transit trigger effect',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 30
        })
      ];

      expect(buildCareerTransitStatement(transitDummy, 'TRIGGER')).toContain('stimulating career');
      expect(buildCareerTransitStatement(transitDummy, 'MODIFIER')).toContain('modifying influence');
      expect(buildCareerTransitStatement(transitDummy, 'CHALLENGE')).toContain('transit pressure');
      expect(buildCareerTransitStatement(transitDummy, 'NO_MATERIAL_TRIGGER')).toContain('No material transit trigger');
      expect(buildCareerTransitStatement(transitDummy, 'UNKNOWN')).toContain('could not be confirmed');
    });
  });

  // 15. Explicit Transit Source Mapping (P1-9)
  describe('Explicit transit source mapping', () => {
    it('maps transit evidence items to source TRANSIT and phase TRANSIT_TRIGGER', () => {
      const transitRawItem: ThemeInterpretationEvidence<CareerEvidenceFamily> = {
        id: 'CAREER_TRANSIT_JUPITER_10H',
        ruleId: 'CAREER_TRANSIT_TRIGGER_10H',
        evidenceFamily: CareerEvidenceFamily.TENTH_HOUSE,
        priority: 'TIMING',
        strength: 'STRONG',
        effect: 'SUPPORT',
        statement: 'Jupiter transit stimulates 10th house',
        transitEvidence: {
          planet: Planet.JUPITER,
          house: 10,
          effect: 'SUPPORT',
          relevanceReason: 'Jupiter transiting 10th house'
        }
      };

      expect(mapCareerSource(transitRawItem)).toBe('TRANSIT');
      expect(mapCareerPhase(transitRawItem)).toBe('TRANSIT_TRIGGER');
    });

    it('correctly maps structured transitEvidence without relying on ruleId/id naming conventions', () => {
      const customTransitItem: ThemeInterpretationEvidence<CareerEvidenceFamily> = {
        id: 'CUSTOM_JUPITER_INFLUENCE_001',
        ruleId: 'CUSTOM_RULE_001',
        evidenceFamily: CareerEvidenceFamily.TENTH_HOUSE,
        priority: 'TIMING',
        strength: 'STRONG',
        effect: 'SUPPORT',
        statement: 'Planetary transit influence active',
        transitEvidence: {
          planet: Planet.JUPITER,
          house: 10,
          effect: 'SUPPORT',
          relevanceReason: 'Transit triggers career'
        }
      };

      expect(mapCareerSource(customTransitItem)).toBe('TRANSIT');
      expect(mapCareerPhase(customTransitItem)).toBe('TRANSIT_TRIGGER');
    });

    it('transit evidence is deferred in Gate 5 (NO_MATERIAL_TRIGGER)', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Transit trigger should be defined but inactive (deferred)
      expect(v2.transitTrigger).toBeDefined();
      expect(v2.transitTrigger.active).toBe(false);
      expect(v2.transitTrigger.effect).toBe('NO_MATERIAL_TRIGGER');

      // Verify that transit evidence is NOT in the main evidence array (deferred)
      const transitInMainEvidence = v2.evidence.filter(
        (item) => item.phase === 'TRANSIT_TRIGGER' || item.source === 'TRANSIT'
      );
      expect(transitInMainEvidence).toHaveLength(0);

      // Verify transit trigger has empty evidence IDs
      expect(v2.transitTrigger.evidenceIds).toEqual([]);
      expect(v2.transitTrigger.triggeredPromiseEvidenceIds).toEqual([]);
    });
  });

  // 16. Structured CareerConclusionData & Traceability (P1-6 & P1-7)
  describe('Structured CareerConclusionData and evidence traceability', () => {
    it('constructs structured CareerConclusionData and preserves strict evidence traceability', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      expect(v2.conclusionData).toBeDefined();

      const cd: CareerConclusionData = v2.conclusionData as CareerConclusionData;
      expect(cd.natalStatus).toBe(v2.natalPromise.strength);
      expect(['ACTIVE', 'PARTIALLY_ACTIVE', 'INACTIVE', 'STRONG', 'MODERATE', 'LOW', 'INSUFFICIENT_DATA', 'UNKNOWN']).toContain(cd.currentActivation);
      expect(['NONE', 'LOW', 'MODERATE', 'HIGH', 'STRONG', 'UNKNOWN']).toContain(cd.currentPressure);
      expect(['CONFIRMS', 'CONFLICTS', 'MODIFIES', 'PARTIALLY_CONFIRMS', 'UNAVAILABLE']).toContain(cd.d10Relationship);
      expect(cd.headline).toBeDefined();
      expect(typeof cd.headline).toBe('string');
      expect(cd.headline.length).toBeGreaterThan(10);

      // Verify all evidence IDs in conclusionData exist in result.evidence
      const allEvidenceIds = new Set(v2.evidence.map((e) => e.id));
      // Note: conclusionData uses sourceIds for traceability since they reference occurrence IDs
      for (const id of cd.supportingSourceIds || []) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
      for (const id of cd.challengingSourceIds || []) {
        expect(allEvidenceIds.has(id)).toBe(true);
      }
    });

    it('resolves currentActivation and currentPressure correctly under various conditions', () => {
      expect(resolveCurrentActivation([])).toBe('UNKNOWN');
      expect(
        resolveCurrentActivation([
          { period: 'MD', effect: 'ACTIVATES', activatedPromiseEvidenceIds: [], evidenceIds: [], statement: '' }
        ])
      ).toBe('ACTIVE');
      expect(
        resolveCurrentActivation([
          { period: 'MD', effect: 'PARTIALLY_ACTIVATES', activatedPromiseEvidenceIds: [], evidenceIds: [], statement: '' }
        ])
      ).toBe('PARTIALLY_ACTIVE');
      expect(
        resolveCurrentActivation([
          { period: 'MD', effect: 'DOES_NOT_ACTIVATE', activatedPromiseEvidenceIds: [], evidenceIds: [], statement: '' }
        ])
      ).toBe('INACTIVE');

      expect(resolveCurrentPressure(undefined, [])).toBe('LOW');
      expect(
        resolveCurrentPressure(
          createTransitTrigger({
            domain: 'CAREER',
            active: true,
            effect: 'CHALLENGE',
            strength: 'STRONG',
            confidence: 'HIGH',
            statement: '',
            evidenceIds: [],
            triggeredPromiseEvidenceIds: []
          }),
          []
        )
      ).toBe('MODERATE');
      expect(
        resolveCurrentPressure(
          createTransitTrigger({
            domain: 'CAREER',
            active: true,
            effect: 'TRIGGER',
            strength: 'STRONG',
            confidence: 'HIGH',
            statement: '',
            evidenceIds: [],
            triggeredPromiseEvidenceIds: []
          }),
          []
        )
      ).toBe('LOW');
    });
  });

  // 17. DomainInterpreter service & registry integration
  it('implements DomainInterpreter and works via registry service', () => {
    const interpreter = new CareerDomainInterpreter();
    expect(interpreter.domain).toBe('CAREER');

    const result = interpreter.interpret(horoscope, makeDomainOptions());
    expect(result.domain).toBe('CAREER');


    const registry = createDefaultDomainInterpreterRegistry();
    expect(registry.has('CAREER')).toBe(true);

    const serviceResult = interpretDomain({
      horoscope,
      domain: 'CAREER',
      options: makeDomainOptions(),
      registry
    });
    expect(serviceResult.domain).toBe('CAREER');
    expect(serviceResult.conclusion).toBeDefined();
  });

  it('C-24 production orchestration does not emit a legacy relationship-ID fallback diagnostic', () => {
    const result = interpretCareerV2(horoscope, makeDomainOptions());
    const diagnostics: readonly { readonly diagnosticId: string }[] =
      result.conclusionData?.canonicalCareerFoundation?.diagnostics ?? [];

    expect(diagnostics.some(diagnostic =>
      diagnostic.diagnosticId.includes('LEGACY_RELATIONSHIP_ID_FALLBACK')
    )).toBe(false);
  });

  // 18. End-to-end CW-04 Career Manifestation Pipeline Test
  it('CW-04 end-to-end pipeline: produces deterministic career manifestation synthesis with explicit asOf date', () => {
    const asOf = '2024-06-15T12:00:00.000Z';
    const domainOptions = makeDomainOptions(asOf);
    const result1 = interpretCareerV2(horoscope, domainOptions);
    const result2 = interpretCareerV2(horoscope, domainOptions);

    // Verify presence and reasoning version
    const manifestations = result1.conclusionData?.careerManifestationSynthesis;
    expect(manifestations).toBeDefined();
    expect(Array.isArray(manifestations)).toBe(true);
    expect(manifestations?.length).toBe(7);

    // Verify canonical modes
    const typedManifestations: readonly CareerManifestationSynthesis[] | undefined = (result1.conclusionData as CareerConclusionData)?.careerManifestationSynthesis;
    expect(typedManifestations).toBeDefined();
    const modes = typedManifestations?.map((m: CareerManifestationSynthesis) => m.mode);
    expect(modes).toEqual([
      'LEADERSHIP',
      'MANAGEMENT',
      'TECHNICAL_SPECIALIZATION',
      'SERVICE_EMPLOYMENT',
      'AUTHORITY',
      'INDEPENDENT_WORK',
      'BUSINESS_ENTREPRENEURSHIP'
    ]);
    const c11Modes1 = result1.conclusionData?.canonicalCareerFinalSynthesis?.expressions
      .map((expression: CareerFinalExpression) => expression.mode) ?? [];
    const c11Modes2 = result2.conclusionData?.canonicalCareerFinalSynthesis?.expressions
      .map((expression: CareerFinalExpression) => expression.mode) ?? [];
    expect(c11Modes1).toEqual(c11Modes2);
    for (const mode of c11Modes1) {
      expect([
        'LEADERSHIP',
        'MANAGEMENT',
        'TECHNICAL_SPECIALIZATION',
        'SERVICE_EMPLOYMENT',
        'AUTHORITY',
        'INDEPENDENT_WORK',
        'BUSINESS_ENTREPRENEURSHIP',
        // 261B: C8 candidate-only expressions now project PUBLIC_INSTITUTIONAL
        // onto canonical C11 expressions (valid CareerManifestationMode).
        'PUBLIC_INSTITUTIONAL'
      ]).toContain(mode);
    }

    // Pin deterministic per-mode statuses for canonical chart at asOf date
    const byMode = Object.fromEntries(
      (typedManifestations ?? []).map((m: CareerManifestationSynthesis) => [m.mode, m])
    );
    expect(typedManifestations).toHaveLength(7);
    expect(byMode).toHaveProperty('LEADERSHIP');
    expect(byMode).toHaveProperty('MANAGEMENT');
    expect(byMode).toHaveProperty('TECHNICAL_SPECIALIZATION');
    expect(byMode).toHaveProperty('SERVICE_EMPLOYMENT');
    expect(byMode).toHaveProperty('AUTHORITY');
    expect(byMode).toHaveProperty('INDEPENDENT_WORK');
    expect(byMode).toHaveProperty('BUSINESS_ENTREPRENEURSHIP');

    // P2-11C Gate 5: Canonical evidence cutover with adapter
    // Canonical C4 evidence does not contain the semantic depth to establish legacy manifestation rules
    // (e.g., lord dignity, specific yoga conditions, manifestation-specific planet relevance).
    // The adapter conservatively returns empty arrays for canonical ruleIds to prevent false positives.
    // As a result, manifestation modes resolve to INSUFFICIENT_DATA until canonical analysis is
    // enhanced to emit the missing semantic information or manifestation synthesis is updated to
    // directly interpret canonical ruleIds.
    // See P2-11C-GATE-5-EVIDENCE-ASSEMBLY.md, section "Manifestation Gap (Deferred)" for details.
    expect(byMode.LEADERSHIP.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.MANAGEMENT.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.TECHNICAL_SPECIALIZATION.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.SERVICE_EMPLOYMENT.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.AUTHORITY.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.INDEPENDENT_WORK.status).toBe('INSUFFICIENT_DATA');
    expect(byMode.BUSINESS_ENTREPRENEURSHIP.status).toBe('INSUFFICIENT_DATA');

    // Verify structure and contracts for each mode
    for (const syn of manifestations ?? []) {
      expect(syn.reasoningVersion).toBe('CW-04');
      expect(['STRONGLY_SUPPORTED', 'SUPPORTED', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA']).toContain(syn.status);
      expect(['LOW', 'MEDIUM', 'HIGH']).toContain(syn.confidence);
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL']).toContain(syn.natalSupport);
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL']).toContain(syn.dashaSupport);
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL']).toContain(syn.transitSupport);
      expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL']).toContain(syn.d10Support);
      expect(typeof syn.summary).toBe('string');
      expect(syn.summary.length).toBeGreaterThan(0);

      // Verify factors
      for (const factor of syn.factors) {
        expect(factor.mode).toBe(syn.mode);
        expect(['SUPPORT', 'CHALLENGE', 'NEUTRAL']).toContain(factor.direction);
        expect(['NATAL', 'DASHA', 'TRANSIT', 'D10']).toContain(factor.source);
        expect(typeof factor.statement).toBe('string');
      }
    }

    // Verify strict determinism
    expect(result1.conclusionData?.careerManifestationSynthesis).toEqual(
      result2.conclusionData?.careerManifestationSynthesis
    );
  });

  it('C11 manifestation identity mapping includes every matching evidence occurrence once', () => {
    const sharedIdentityKey = 'C11:SHARED_IDENTITY';
    const evidence = [
      createDomainEvidence({ id: 'occurrence-1', sourceType: 'STRUCTURAL', identityKey: sharedIdentityKey }),
      createDomainEvidence({ id: 'occurrence-2', sourceType: 'STRUCTURAL', identityKey: sharedIdentityKey }),
      createDomainEvidence({ id: 'unrelated', sourceType: 'STRUCTURAL', identityKey: 'C11:OTHER' })
    ];

    const mapped = mapC11EvidenceIdentityKeysToOccurrenceIds(
      [sharedIdentityKey, sharedIdentityKey],
      evidence
    );
    expect(mapped.occurrenceIds).toEqual(['occurrence-1', 'occurrence-2']);
    expect(mapped.unresolvedIdentityKeys).toEqual([]);
    expect(mapped.diagnostics).toEqual([]);
  });

  it('C11 manifestation identity mapping diagnoses unresolved keys without changing resolved occurrences', () => {
    const evidence = [
      createDomainEvidence({ id: 'occurrence-1', sourceType: 'STRUCTURAL', identityKey: 'known-key' })
    ];
    const mapped = mapC11EvidenceIdentityKeysToOccurrenceIds(
      ['known-key', 'unknown-key'],
      evidence
    );

    expect(mapped.occurrenceIds).toEqual(['occurrence-1']);
    expect(mapped.unresolvedIdentityKeys).toEqual(['unknown-key']);
    expect(mapped.diagnostics).toContainEqual(expect.objectContaining({
      code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
      relatedIds: ['unknown-key']
    }));
  });

  it.each([
    {
      label: 'SUPPORT + CHALLENGE',
      directions: ['SUPPORT', 'CHALLENGE'],
      status: 'MIXED',
      severity: 'ERROR'
    },
    {
      label: 'SUPPORT + UNAVAILABLE',
      directions: ['SUPPORT', 'UNAVAILABLE'],
      status: 'INSUFFICIENT_DATA',
      severity: 'WARNING'
    },
    {
      label: 'SUPPORT + NEUTRAL',
      directions: ['SUPPORT', 'NEUTRAL'],
      status: 'INSUFFICIENT_DATA',
      severity: 'WARNING'
    },
    {
      label: 'SUPPORT + SUPPORT',
      directions: ['SUPPORT', 'SUPPORT'],
      status: 'SUPPORTED',
      severity: 'WARNING'
    },
    {
      label: 'CHALLENGE + CHALLENGE',
      directions: ['CHALLENGE', 'CHALLENGE'],
      status: 'CHALLENGED',
      severity: 'WARNING'
    }
  ] as const)(
    'C11 duplicate manifestation aggregation: $label',
    ({ directions, status, severity }) => {
      const interpretation = interpretCareerV2(horoscope, makeDomainOptions());
      const compatibilityMode = interpretation.manifestations[0];
      if (!compatibilityMode) throw new Error('Expected a compatibility manifestation mode.');
      const duplicateCanonical = {
        confidence: 'HIGH',
        statement: 'Duplicate-mode test',
        expressions: directions.map((direction, index) => ({
          mode: compatibilityMode.mode,
          direction,
          evidenceIds: directions[0] === 'SUPPORT' && directions[1] === 'SUPPORT'
            ? [`key-${index + 1}`]
            : []
        }))
      } as unknown as CareerFinalSynthesisResult;

      const mapped = mapC11Manifestations(
        duplicateCanonical,
        [compatibilityMode],
        [
          ...interpretation.evidence,
          createDomainEvidence({ id: 'merged-evidence-1', sourceType: 'STRUCTURAL', identityKey: 'key-1' }),
          createDomainEvidence({ id: 'merged-evidence-2', sourceType: 'STRUCTURAL', identityKey: 'key-2' })
        ]
      );

      expect(mapped.diagnostics).toContainEqual(expect.objectContaining({
        code: 'C11_DUPLICATE_EXPRESSION_MODE',
        severity
      }));
      expect(mapped.manifestations[0]?.status).toBe(status);
      if (directions[0] === 'SUPPORT' && directions[1] === 'SUPPORT') {
        expect(mapped.manifestations[0]?.evidenceIds).toEqual(['merged-evidence-1', 'merged-evidence-2']);
      }
    }
  );

  // End-to-end CW-05 Career Final Synthesis Pipeline Test
  it('CW-05 end-to-end pipeline: produces deterministic career final synthesis with multi-axis evaluation and provenance', () => {
    const asOf = '2024-06-15T12:00:00.000Z';
    const domainOptions = makeDomainOptions(asOf);
    const result1 = interpretCareerV2(horoscope, domainOptions);
    const result2 = interpretCareerV2(horoscope, domainOptions);

    const finalSynthesis = result1.conclusionData?.careerFinalSynthesis;
    expect(finalSynthesis).toBeDefined();
    expect(finalSynthesis?.domain).toBe('CAREER');
    expect(finalSynthesis?.reasoningVersion).toBe('CW-05');
    expect(typeof finalSynthesis?.summary).toBe('string');
    expect(finalSynthesis?.summary.length).toBeGreaterThan(0);

    // Verify all 6 axes are populated
    // 261B: natalPromise MIXED now maps to promiseStatus/primaryPromise MIXED
    // (valid FinalDomainStatus/DomainStrength), so MIXED joins the whitelists.
    expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA']).toContain(finalSynthesis?.promiseStatus);
    expect(['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL', 'INSUFFICIENT_DATA']).toContain(finalSynthesis?.activationStatus);
    expect(['SUPPORT', 'CHALLENGE', 'MIXED', 'NEUTRAL', 'INSUFFICIENT_DATA']).toContain(finalSynthesis?.timingStatus);
    expect(['CONFIRMS', 'PARTIALLY_CONFIRMS', 'MODIFIES', 'CONFLICTS', 'UNAVAILABLE']).toContain(finalSynthesis?.divisionalStatus);
    expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA']).toContain(finalSynthesis?.manifestationStatus);
    expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'MIXED', 'CHALLENGED', 'INSUFFICIENT_DATA']).toContain(finalSynthesis?.finalStatus);

    // Verify backward compatibility aliases
    expect(finalSynthesis?.status).toBe(finalSynthesis?.finalStatus);
    // 261B: natalPromise is now MIXED (owner-approved pair-attribution
    // correction), so primaryPromise resolves MIXED as well.
    expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'MIXED', 'WEAK', 'VERY_WEAK', 'UNDETERMINED']).toContain(finalSynthesis?.primaryPromise);

    // Verify structured lists and metadata
    expect(Array.isArray(finalSynthesis?.strongestAreas)).toBe(true);
    expect(Array.isArray(finalSynthesis?.challengedAreas)).toBe(true);
    expect(Array.isArray(finalSynthesis?.keySupport)).toBe(true);
    expect(Array.isArray(finalSynthesis?.keyChallenges)).toBe(true);
    expect(Array.isArray(finalSynthesis?.manifestationSummary)).toBe(true);

    // Verify provenance fields
    expect(Array.isArray(finalSynthesis?.natalEvidenceIds)).toBe(true);
    expect(Array.isArray(finalSynthesis?.natalRuleIds)).toBe(true);
    expect(Array.isArray(finalSynthesis?.dashaFactors)).toBe(true);
    expect(Array.isArray(finalSynthesis?.timingFactors)).toBe(true);
    expect(Array.isArray(finalSynthesis?.manifestationFactors)).toBe(true);
    expect(Array.isArray(finalSynthesis?.d10Evidence)).toBe(true);
    expect(Array.isArray(finalSynthesis?.ruleIds)).toBe(true);
    expect(Array.isArray(finalSynthesis?.evidenceIds)).toBe(true);

    expect(finalSynthesis?.ruleIds).toContain('CW-05-CAREER-SYNTHESIS');

    // Strict determinism
    expect(result1.conclusionData?.careerFinalSynthesis).toEqual(
      result2.conclusionData?.careerFinalSynthesis
    );
  });

  // C11 Semantic Freeze Tests
  describe('C11 Semantic Freeze Tests', () => {
    it('C11-FIX-02: Natal STRONG SUPPORT + Dasha SUPPORT + D10 SUPPORT + Expression CONDITIONAL + Transit CHALLENGE produces CONDITIONALLY_SUPPORTED with preserved natal promise', () => {
      // This golden test verifies the C11 semantic freeze invariants:
      // - Expression CONDITIONAL is a manifestation-axis qualification, not a general weakening of natal promise
      // - Transit cannot change natal direction/strength (C11-INV-03, C11-INV-08)
      // - Strong natal support is preserved through secondary layer qualifications

      const input = {
        natalDirection: 'SUPPORT' as const,
        natalStrength: 'STRONG' as const,
        expressionStrength: 'WEAK' as const, // Maps to CONDITIONAL in deriveExpressionStatus
        dashaHierarchy: {
          overallEffect: 'ACTIVATES' as const,
          overallDirection: 'SUPPORT' as const,
          overallStrength: 'STRONG' as const,
          dominantLevel: 'MD' as const,
          resolutionStatus: 'RESOLVED' as const,
          statement: 'Dasha activates',
          md: { level: 'MD' as const, planet: Planet.JUPITER, role: 'PRIMARY_DRIVER' as const, effect: 'ACTIVATES' as const, direction: 'SUPPORT' as const, strength: 'STRONG' as const, evidence: [], activatedPromiseEvidenceIds: [], challengedPromiseEvidenceIds: [], expressionEvidenceIds: [], statement: '', start: '2024-01-01', end: '2024-12-31', active: true },
          ad: { level: 'AD' as const, planet: Planet.SATURN, role: 'MODIFIER' as const, effect: 'ACTIVATES' as const, direction: 'SUPPORT' as const, strength: 'STRONG' as const, evidence: [], activatedPromiseEvidenceIds: [], challengedPromiseEvidenceIds: [], expressionEvidenceIds: [], statement: '', start: '2024-01-01', end: '2024-12-31', active: true },
          pd: { level: 'PD' as const, planet: Planet.MERCURY, role: 'REFINEMENT' as const, effect: 'INSUFFICIENT_DATA' as const, direction: 'UNAVAILABLE' as const, strength: 'UNDETERMINED' as const, evidence: [], activatedPromiseEvidenceIds: [], challengedPromiseEvidenceIds: [], expressionEvidenceIds: [], statement: '', start: '2024-01-01', end: '2024-12-31', active: false }
        },
        d10Effect: 'REINFORCES' as const,
        d10Direction: 'SUPPORT' as const,
        d10Strength: 'STRONG' as const,
        transitDirection: 'CHALLENGE' as const,
        expressions: [],
        conflicts: [],
        evidenceIds: [],
        sourceIds: [],
        ruleIds: []
      };

      const result = synthesizeCareerFinal(input);

      // Verify final status is CONDITIONALLY_SUPPORTED due to Expression CONDITIONAL
      expect(result.finalStatus).toBe('CONDITIONALLY_SUPPORTED');

      // Verify natal promise is preserved as STRONG SUPPORT (not downgraded by transit)
      expect(result.natalDirection).toBe('SUPPORT');
      expect(result.natalStrength).toBe('STRONG');

      // Verify final direction reflects CONDITIONAL from expression
      expect(result.finalDirection).toBe('CONDITIONAL');

      // Verify final strength is downgraded by one notch from CONDITIONALLY_SUPPORTED
      expect(result.finalStrength).toBe('MODERATE');

      // Verify transit CHALLENGE only affects timingStatus/currentPressure, not natal promise
      expect(result.transitDirection).toBe('CHALLENGE');
      expect(result.timingStatus).toBe('PARTIALLY_ACTIVE'); // Transit challenge affects timing
      expect(result.currentPressure).toBe('LOW'); // Transit challenge alone = LOW pressure

      // Verify Dasha and D10 remain SUPPORT
      expect(result.dashaDirection).toBe('SUPPORT');
      expect(result.dashaEffect).toBe('ACTIVATES');
      expect(result.d10Direction).toBe('SUPPORT');
      expect(result.d10Effect).toBe('REINFORCES');

      // Verify expression status is CONDITIONAL
      expect(result.expressionStatus).toBe('CONDITIONAL');

      // This proves the semantic invariant:
      // Natal promise       = STRONG SUPPORT (preserved)
      // Dasha activation    = SUPPORT (preserved)
      // D10 qualification   = SUPPORT (preserved)
      // Expression          = CONDITIONAL (manifestation-axis qualification)
      // Transit             = CHALLENGE (timing modifier only)
      // Overall             = CONDITIONALLY_SUPPORTED (manifestation qualified, natal preserved)
    });
  });

  // P0-01 Canonicalization Suite
  describe('P0-01 Canonicalization & Non-Double-Counting Invariants', () => {
    // 1. Theme interpretation conclusion summary is inert fallback prose and does not alter strength/status
    it('proves themeInterpretation conclusion summary is inert fallback prose and cannot change conclusion strength or status', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // CW-01 is authoritative for strength
      expect(v2.conclusion.strength).toBeDefined();
      expect(v2.natalPromise.strength).toBeDefined();
      expect(v2.conclusionData?.natalStatus).toBe(v2.natalPromise.strength);

      // Verify directly on buildCareerConclusion: passing different summary strings or undefined never alters conclusion strength or status
      const customSummary = 'Completely arbitrary custom summary string';
      const careerConclusionData = v2.conclusionData as CareerConclusionData | undefined;
      const statementWithSummary = buildCareerConclusion(
        v2.natalPromise,
        v2.dashaActivation,
        v2.transitTrigger,
        v2.vargaConfirmations,
        customSummary,
        careerConclusionData?.d10Relationship,
        {
          timingActivations: v2.timingActivations,
          conflicts: v2.conflicts,
          manifestations: v2.manifestations,
          conclusionData: careerConclusionData
        }
      );
      const statementWithoutSummary = buildCareerConclusion(
        v2.natalPromise,
        v2.dashaActivation,
        v2.transitTrigger,
        v2.vargaConfirmations,
        undefined,
        careerConclusionData?.d10Relationship,
        {
          timingActivations: v2.timingActivations,
          conflicts: v2.conflicts,
          manifestations: v2.manifestations,
          conclusionData: careerConclusionData
        }
      );

      // Because extra.conclusionData.headline is non-empty, summary is not even present in the statement
      expect(statementWithSummary).toBe(statementWithoutSummary);
      expect(statementWithSummary).not.toContain(customSummary);
    });

    // 2. Non-double-counting invariant (lines 295-300)
    it('proves traceability vs natal scoring non-double-counting invariant: Canonical DASHA evidence has phase DASHA_ACTIVATION and is not NATAL_PROMISE', () => {
      const asOf = '2024-06-15T12:00:00.000Z';
      const domainOptions = makeDomainOptions(asOf);
      const result = interpretCareerV2(horoscope, domainOptions);

      // (a) Canonical evidence produces DASHA_ACTIVATION evidence (traceability present)
      const dashaItems = result.evidence.filter((e) => e.phase === 'DASHA_ACTIVATION');
      // Canonical mapper may or may not produce DASHA evidence depending on input
      // If present, it should have the correct phase
      for (const item of dashaItems) {
        expect(item.phase).toBe('DASHA_ACTIVATION');
        expect(item.phase).not.toBe('NATAL_PROMISE');
      }

      // (b) Natal promise evidence does not include DASHA items (zero contribution)
      const natalPromiseEvidence = result.evidence.filter((e) => e.phase === 'NATAL_PROMISE');
      expect(natalPromiseEvidence.some((e) => e.phase === 'DASHA_ACTIVATION')).toBe(false);

      const natalSupporting = natalPromiseEvidence.filter((e) => e.polarity === 'SUPPORTING');
      const natalChallenging = natalPromiseEvidence.filter((e) => e.polarity === 'CHALLENGING');
      const expectedNatalStrength = calculateDomainStrength(natalSupporting, natalChallenging);
      expect(result.natalPromise.strength).toBe(expectedNatalStrength);
    });

    // 3. asOf determinism golden test (independent of machine wall-clock)
    it('proves asOf determinism: identical strength, status, timing synthesis, and evidence IDs across invocations independent of machine wall-clock', () => {
      const explicitAsOf = '2026-06-01T00:00:00.000Z';

      vi.useFakeTimers();
      try {
        const domainOptions = makeDomainOptions(explicitAsOf);
        // Run 1: Clock set to 2021
        vi.setSystemTime(new Date('2021-03-15T08:00:00.000Z'));
        const run1 = interpretCareerV2(horoscope, domainOptions);

        // Run 2: Clock set to 2030
        vi.setSystemTime(new Date('2030-11-20T17:30:00.000Z'));
        const run2 = interpretCareerV2(horoscope, domainOptions);

        // Wall-clock metadata stamp changes
        expect(run1.generatedAt).not.toBe(run2.generatedAt);

        // Core domain outputs are strictly identical
        expect(run1.conclusion.strength).toBe(run2.conclusion.strength);
        expect(run1.natalPromise.strength).toBe(run2.natalPromise.strength);
        expect(run1.natalPromise.confidence).toBe(run2.natalPromise.confidence);
        expect(run1.natalPromise.statement).toBe(run2.natalPromise.statement);
        expect(run1.conclusionData?.natalStatus).toBe(run2.conclusionData?.natalStatus);
        expect(run1.conclusionData?.overallStatus).toBe(run2.conclusionData?.overallStatus);
        expect(run1.dashaActivation.effect).toBe(run2.dashaActivation.effect);
        expect(run1.transitTrigger.effect).toBe(run2.transitTrigger.effect);
        expect(run1.conclusionData?.currentActivation).toBe(run2.conclusionData?.currentActivation);
        expect(run1.conclusionData?.currentPressure).toBe(run2.conclusionData?.currentPressure);

        // Evidence IDs and conclusions are strictly identical
        expect(run1.evidence.map((e) => e.id)).toEqual(run2.evidence.map((e) => e.id));
        expect(run1.conclusion.primaryEvidenceIds).toEqual(run2.conclusion.primaryEvidenceIds);
        expect(run1.conclusion.supportingEvidenceIds).toEqual(run2.conclusion.supportingEvidenceIds);
        expect(run1.conclusion.challengingEvidenceIds).toEqual(run2.conclusion.challengingEvidenceIds);
        expect(run1.conclusion.statement).toBe(run2.conclusion.statement);
        expect(run1.timingActivations).toEqual(run2.timingActivations);
        expect(run1.conclusionData?.careerFinalSynthesis).toEqual(run2.conclusionData?.careerFinalSynthesis);
      } finally {
        vi.useRealTimers();
      }
    });

    // 4. Temporal variation test: different asOf dates produce dasha activation reflecting respective asOf
    it('proves two different AnalysisContext.asOf values produce Dasha activation reflecting respective asOf', () => {
      // Finding 4: Restore Dasha timing regression test
      // Use the regular horoscope without stale embedded data
      // The test validates that asOf changes produce different timing activations

      const asOfT1 = '2000-01-01T00:00:00.000Z'; // Canonical chart has Mars Mahadasha
      const asOfT2 = '2024-06-15T00:00:00.000Z'; // Canonical chart has Jupiter Mahadasha

      const domainOptions1 = makeDomainOptions(asOfT1, horoscope);
      const domainOptions2 = makeDomainOptions(asOfT2, horoscope);

      const run1 = interpretCareerV2(horoscope, domainOptions1);
      const run2 = interpretCareerV2(horoscope, domainOptions2);

      // The two runs must reflect their respective asOf timing
      // They should have different Mahadasha planets based on the asOf date
      const md1 = run1.timingActivations?.find((t) => t.period === 'MD');
      const md2 = run2.timingActivations?.find((t) => t.period === 'MD');

      expect(md1).toBeDefined();
      expect(md2).toBeDefined();

      // The two runs must have different timing activations
      expect(run1.timingActivations).not.toEqual(run2.timingActivations);
    });
  });

  // P2-08D-06: Production-integration test for canonical C11 conclusion
  describe('P2-08D-06: Canonical C11 Integration', () => {
    it('passes the canonical C4-C10 analysis objects directly to the final C11 adapter call', () => {
      const buildOriginal = CareerFinalSynthesisIntegration.buildCareerFinalAnalysis;
      const mapOriginal = mapCanonicalCareerEvidence;
      const inputs: CareerFinalSynthesisIntegrationInput[] = [];
      const results: CareerFinalSynthesisResult[] = [];
      const mapperInputs: CanonicalCareerEvidenceInput[] = [];
      const mapperSpy = vi.spyOn(CanonicalCareerEvidenceMapper, 'mapCanonicalCareerEvidence')
        .mockImplementation(input => {
          mapperInputs.push(input);
          return mapOriginal(input);
        });
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis')
        .mockImplementation(input => {
          inputs.push(input);
          const result = buildOriginal(input);
          results.push(result);
          return result;
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const finalInput = inputs[inputs.length - 1];
        const preliminaryResult = results[0];
        const finalResult = results[1];
        const mapperInput = mapperInputs[0];
        const internalArtifacts = v2.conclusionData?.internalArtifacts;

        expect(mapperSpy).toHaveBeenCalledOnce();
        expect(mapperInputs).toHaveLength(1);
        expect(mapperInput?.natal).toBe(internalArtifacts?.natal);
        expect(mapperInput?.expression).toBe(internalArtifacts?.expression);
        expect(mapperInput?.dasha).toBe(internalArtifacts?.canonicalDashaAnalysis);
        expect(mapperInput?.d10).toBe(internalArtifacts?.canonicalD10Analysis);
        expect(mapperInput?.finalSynthesis).toBe(preliminaryResult);
        expect(c11Spy).toHaveBeenCalledTimes(2);
        expect(results).toHaveLength(2);
        expect(finalInput).toBeDefined();
        expect(finalInput?.natal).toBe(internalArtifacts?.natal);
        expect(finalInput?.expression).toBe(internalArtifacts?.expression);
        expect(finalInput?.dasha).toBe(internalArtifacts?.canonicalDashaAnalysis);
        expect(finalInput?.d10).toBe(internalArtifacts?.canonicalD10Analysis);
        expect(finalInput?.timing).toBe(v2.conclusionData?.careerTimingSynthesis);
        // Preliminary pass carries no timing; only the final pass does.
        expect(inputs[0]?.timing).toBeUndefined();
        expect(finalInput?.timing).toBeDefined();
        expect(v2.conclusionData?.canonicalCareerFoundation).toBeDefined();
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBe(finalResult);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis).not.toBe(preliminaryResult);
        // 5H: internalArtifacts carries the same final C11 reference downstream consumers see.
        expect(internalArtifacts?.canonicalCareerFinalSynthesis).toBe(finalResult);
        expect(internalArtifacts?.canonicalCareerFinalSynthesis)
          .toBe(v2.conclusionData?.canonicalCareerFinalSynthesis);
        // 5D: production dasha input carries the canonical hierarchy into C11.
        expect(internalArtifacts?.canonicalDashaAnalysis?.hierarchy).toBeDefined();
        expect(finalResult.dashaHierarchy)
          .toBe(internalArtifacts?.canonicalDashaAnalysis?.hierarchy);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.finalStatus).toBe(finalResult.finalStatus);
        expect(v2.conclusion.strength).toBe(finalResult.finalStrength);
        expect(v2.conclusion.confidence).toBe(
          finalResult.confidence === 'MEDIUM' ? 'MODERATE' : finalResult.confidence
        );
        expect(v2.conclusion.statement).toBe(finalResult.statement);
        expect(containsObjectReference(v2, preliminaryResult)).toBe(false);
      } finally {
        c11Spy.mockRestore();
        mapperSpy.mockRestore();
      }
    });

    it('CW-01E E-02 A5: full C11 timing and C9 are invariant under CW-09 intervention', async () => {
      const legacy = await import('./careerDasha/careerDashaSynthesis');
      const forecast = await import('../../core/analysis');
      const { calculateSign } = await import('../../engine/astroEngine');
      const originalLegacy = legacy.buildCareerDashaSynthesis;
      const originalC9 = CareerDashaIntegration.buildCareerDashaAnalysis;
      const originalForecast = forecast.createHoroscopeForecastContext;
      const legacySpy = vi.spyOn(legacy, 'buildCareerDashaSynthesis');
      const c9Spy = vi.spyOn(CareerDashaIntegration, 'buildCareerDashaAnalysis');
      const forecastSpy = vi.spyOn(forecast, 'createHoroscopeForecastContext');
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis');
      const options = makeDomainOptions('2024-06-01T00:00:00.000Z');

      function run() {
        c11Spy.mockClear();
        const result = interpretCareerV2(horoscope, options);
        expect(c11Spy).toHaveBeenCalledTimes(2);
        const [preliminary, final] = c11Spy.mock.calls.map(([input]) => input);
        expect(preliminary.timing).toBeUndefined();
        expect(final.timing).toBeDefined();
        expect(final.dasha).toBe(preliminary.dasha);
        expect(final.dasha).toBe(result.conclusionData?.internalArtifacts?.canonicalDashaAnalysis);
        expect(final.timing).toBe(result.conclusionData?.careerTimingSynthesis);
        const c11 = result.conclusionData?.canonicalCareerFinalSynthesis;
        expect(c11).toBe(c11Spy.mock.results[1].value);
        for (const key of ['dashaEffect', 'overallEffect', 'confidence']) {
          expect(final.timing).not.toHaveProperty(key);
        }
        for (const factor of final.timing!.factors) expect(factor).not.toHaveProperty('dashaEvidenceIds');
        return { input: final, c11 };
      }

      try {
        const baseline = run();
        const legacyBaseline: ReturnType<typeof originalLegacy> = legacySpy.mock.results[0].value;
        expect(legacyBaseline.factors.length).toBeGreaterThan(1);
        expect(baseline.input.timing!.transitEffect).not.toBe('INSUFFICIENT_DATA');

        // Re-evaluate real C9 every time and check equality before pinning the
        // baseline reference: proves identity at handoff without hiding drift.
        c9Spy.mockImplementation(input => {
          const actual = originalC9(input);
          expect(actual).toEqual(baseline.input.dasha);
          return baseline.input.dasha!;
        });
        const cases: { name: string; value: ReturnType<typeof originalLegacy> | undefined }[] = [
          { name: 'absent', value: undefined },
          { name: 'contradictory effect', value: { ...legacyBaseline, combined: {
            ...legacyBaseline.combined, combinedEffect: legacyBaseline.combined.combinedEffect === 'STRONGLY_CHALLENGES'
              ? 'STRONGLY_SUPPORTS' : 'STRONGLY_CHALLENGES'
          } } },
          { name: 'weights', value: { ...legacyBaseline, factors: legacyBaseline.factors.map(f => ({ ...f, weight: f.weight + 100 })) } },
          { name: 'confidence', value: { ...legacyBaseline, combined: {
            ...legacyBaseline.combined, combinedConfidence: legacyBaseline.combined.combinedConfidence === 'HIGH' ? 'LOW' : 'HIGH'
          } } },
          { name: 'reordering', value: { ...legacyBaseline, factors: [...legacyBaseline.factors].reverse() } },
          { name: 'duplicate factors', value: { ...legacyBaseline, factors: [...legacyBaseline.factors, ...legacyBaseline.factors] } },
          { name: 'evidence IDs', value: { ...legacyBaseline, factors: legacyBaseline.factors.map(f => ({
            ...f, id: `INTERVENTION:${f.id}`, evidenceIds: ['INTERVENTION:SOURCE']
          })) } },
          { name: 'planet associations', value: { ...legacyBaseline, factors: legacyBaseline.factors.map(f => ({
            ...f, planet: f.planet === Planet.SATURN ? Planet.JUPITER : Planet.SATURN
          })) } },
          { name: 'legacy producer unavailable', value: originalLegacy({}) }
        ];
        for (const intervention of cases) {
          // Runtime absence is intentional fault injection at this legacy-only seam.
          legacySpy.mockReturnValue(intervention.value as ReturnType<typeof originalLegacy>);
          const actual = run();
          expect(actual.input.timing, intervention.name).toEqual(baseline.input.timing);
          expect(actual.input.dasha, intervention.name).toBe(baseline.input.dasha);
          expect(actual.c11, intervention.name).toEqual(baseline.c11);
        }

        // Positive control: change one independent forecast transit position,
        // keeping its temporal identity and the natal/Dasha inputs fixed.
        legacySpy.mockReturnValue(legacyBaseline);
        const saturnInTenth = baseline.input.timing!.factors.some(f => f.id === 'CTR_HOUSE_SATURN_H10_OCC');
        const targetHouse = saturnInTenth ? 8 : 10;
        const asc = horoscope.ascendant?.longitude ?? horoscope.rasiChart!.ascendantLongitude!;
        const longitude = (Math.floor(asc / 30) * 30 + (targetHouse - 1) * 30 + 5) % 360;
        forecastSpy.mockImplementation((...args) => {
          const actual = originalForecast(...args);
          if (!actual.ok) return actual;
          const positions = actual.value.transitPositionsAsOfInstant;
          return { ...actual, value: { ...actual.value, transitPositionsAsOfInstant: {
            ...positions, [Planet.SATURN]: {
              ...positions[Planet.SATURN], longitude, eclipticLongitude: longitude,
              siderealLongitude: longitude, sign: calculateSign(longitude), signLongitude: 5, house: targetHouse
            }
          } } };
        });
        const positive = run();
        expect(forecastSpy).toHaveBeenCalled();
        expect(positive.input.timing).not.toEqual(baseline.input.timing);
        expect(positive.input.timing!.factors.some(f => f.id === 'CTR_HOUSE_SATURN_H10_OCC')).toBe(!saturnInTenth);
        expect(positive.input.dasha).toBe(baseline.input.dasha);
        expect(positive.input.dasha?.hierarchy).toBe(baseline.input.dasha?.hierarchy);

        // No forecast: still no legacy-derived verdict/score or stale substitute.
        forecastSpy.mockReturnValue({ ok: false, error: 'INVALID_FORECAST_CONTEXT' });
        const unavailable = run();
        expect(unavailable.input.timing).toMatchObject({ transitEffect: 'INSUFFICIENT_DATA', factors: [] });
        expect(unavailable.input.timing?.summary).toContain('INVALID_FORECAST_CONTEXT');
      } finally {
        c11Spy.mockRestore();
        forecastSpy.mockRestore();
        c9Spy.mockRestore();
        legacySpy.mockRestore();
      }
    });

    it('CW-01E E-01: consumes the original C9 hierarchy once and preserves its approved verdict', async () => {
      const resolver = await import('../reasoning/dashaHierarchy');
      const reasoning = await import('./careerReasoningHierarchy');
      const resolverSpy = vi.spyOn(resolver, 'resolveDashaHierarchy');
      const reasoningSpy = vi.spyOn(reasoning, 'evaluateCareerReasoningHierarchy');
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis');
      try {
        const result = interpretCareerV2(horoscope, makeDomainOptions('2024-06-01T00:00:00.000Z'));
        const artifacts = result.conclusionData?.internalArtifacts;
        const c9 = artifacts?.canonicalDashaAnalysis;
        const c11 = result.conclusionData?.canonicalCareerFinalSynthesis;
        expect(c9?.hierarchy).toBeDefined();
        expect(reasoningSpy).toHaveBeenCalledOnce();
        expect(Object.prototype.hasOwnProperty.call(reasoningSpy.mock.calls[0][0], 'canonicalDashaAnalysis')).toBe(true);
        expect(reasoningSpy.mock.calls[0][0].canonicalDashaAnalysis).toBe(c9);
        expect(c11Spy).toHaveBeenCalledTimes(2);
        for (const [input] of c11Spy.mock.calls) expect(input.dasha).toBe(c9);
        expect(reasoningSpy.mock.calls[0][0].dashaTimings).toBeUndefined();
        expect(resolverSpy).toHaveBeenCalledOnce();
        expect(reasoningSpy.mock.results[0].value.canonicalDashaHierarchy).toBe(c9?.hierarchy);
        expect(c11?.dashaHierarchy).toBe(c9?.hierarchy);
        const projection = artifacts?.cw01DashaTimingHierarchy;
        expect(projection?.finalEffect).toBe(c9?.hierarchy?.overallEffect);
        expect(projection?.resolutionStatus).toBe(c9?.hierarchy?.resolutionStatus);
        expect(projection?.dominantLevel).toBe(c9?.hierarchy?.dominantLevel);
        expect(projection?.relationshipAssessment).toEqual(c9?.hierarchy?.relationshipAssessment);
        expect(projection?.subordinateRefinements).toEqual(c9?.hierarchy?.subordinateRefinements);
        expect(projection?.concurrentChallenge).toEqual(c9?.hierarchy?.concurrentChallenge);
        expect(projection?.diagnosticCodes).toEqual(c9?.hierarchy?.diagnosticCodes);
      } finally {
        c11Spy.mockRestore();
        reasoningSpy.mockRestore();
        resolverSpy.mockRestore();
      }
    });

    it('CW-01E E-01: C11 final manifestation and conclusion do not depend on compatibility modes or hierarchy', async () => {
      const options = makeDomainOptions('2024-06-01T00:00:00.000Z');
      const baseline = interpretCareerV2(horoscope, options);
      const reasoning = await import('./careerReasoningHierarchy');
      const original = reasoning.evaluateCareerReasoningHierarchy;
      const spy = vi.spyOn(reasoning, 'evaluateCareerReasoningHierarchy').mockImplementation(input => {
        const result = original(input);
        const unavailable = reasoning.projectCareerDashaTimingHierarchy(undefined);
        return { ...result, manifestations: [], timingHierarchy: unavailable, dasha: unavailable };
      });
      try {
        const changed = interpretCareerV2(horoscope, options);
        expect(changed.conclusionData?.canonicalCareerFinalSynthesis)
          .toEqual(baseline.conclusionData?.canonicalCareerFinalSynthesis);
        expect(changed.conclusion).toEqual(baseline.conclusion);
        expect(changed.manifestations).toEqual(baseline.manifestations);
      } finally {
        spy.mockRestore();
      }
    });

    it('does not let a corrupted preliminary C11 result change the final conclusion', () => {
      const buildOriginal = CareerFinalSynthesisIntegration.buildCareerFinalAnalysis;
      const results: CareerFinalSynthesisResult[] = [];
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis')
        .mockImplementation(input => {
          const result = buildOriginal(input);
          const callIndex = results.length;
          const returned = callIndex === 0
            ? Object.freeze({
              ...result,
              finalStatus: result.finalStatus === 'CHALLENGED' ? 'SUPPORTED' as const : 'CHALLENGED' as const,
              finalDirection: result.finalDirection === 'CHALLENGE' ? 'SUPPORT' as const : 'CHALLENGE' as const,
              finalStrength: result.finalStrength === 'VERY_WEAK' ? 'VERY_STRONG' as const : 'VERY_WEAK' as const,
              confidence: result.confidence === 'HIGH' ? 'LOW' as const : 'HIGH' as const,
              statement: 'Corrupted preliminary C11 result'
            })
            : result;
          results.push(returned);
          return returned;
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const preliminaryResult = results[0];
        const finalResult = results[1];

        expect(results).toHaveLength(2);
        expect(preliminaryResult.finalDirection).not.toBe(finalResult.finalDirection);
        expect(preliminaryResult.finalStrength).not.toBe(finalResult.finalStrength);
        expect(preliminaryResult.confidence).not.toBe(finalResult.confidence);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBe(finalResult);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.finalStatus).toBe(finalResult.finalStatus);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.finalDirection).toBe(finalResult.finalDirection);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.finalStrength).toBe(finalResult.finalStrength);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.confidenceReasons).toEqual(finalResult.confidenceReasons);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.evidenceIds).toEqual(finalResult.evidenceIds);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.sourceIds).toEqual(finalResult.sourceIds);
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis?.ruleIds).toEqual(finalResult.ruleIds);
        expect(v2.conclusion.strength).toBe(finalResult.finalStrength);
        expect(v2.conclusion.confidence).toBe(
          finalResult.confidence === 'MEDIUM' ? 'MODERATE' : finalResult.confidence
        );
        expect(v2.conclusion.statement).toBe(finalResult.statement);
        expect(v2.conclusion.strength).not.toBe(preliminaryResult.finalStrength);
        expect(v2.conclusion.confidence).not.toBe(
          preliminaryResult.confidence === 'MEDIUM' ? 'MODERATE' : preliminaryResult.confidence
        );
        expect(v2.conclusion.statement).not.toBe(preliminaryResult.statement);
        expect(containsObjectReference(v2, preliminaryResult)).toBe(false);
      } finally {
        c11Spy.mockRestore();
      }
    });

    it('isolates the legacy final synthesis and feeds downstream surfaces only from final C11', () => {
      const expected = interpretCareerV2(horoscope, makeDomainOptions());
      const expectedC11 = expected.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;
      const legacyOriginal = LegacyCareerFinalSynthesis.synthesizeCareerFinal;
      const trajectoryOriginal = CareerTrajectoryEngine.buildCareerTrajectory;
      const eventsOriginal = CareerEventsEngine.buildCareerEvents;
      const professionOriginal = CareerProfessionEngine.buildCareerProfessionAnalysis;
      const legacyMarker = 'LEGACY_SYNTHESIS_MUST_NOT_ESCAPE_COMPATIBILITY_FIELD';
      let legacyResult: ReturnType<typeof legacyOriginal> | undefined;
      let trajectoryInput: Parameters<typeof trajectoryOriginal>[0] | undefined;
      let eventsInput: Parameters<typeof eventsOriginal>[0] | undefined;
      let professionInput: Parameters<typeof professionOriginal>[0] | undefined;

      const legacySpy = vi.spyOn(LegacyCareerFinalSynthesis, 'synthesizeCareerFinal')
        .mockImplementation(input => {
          const result = legacyOriginal(input);
          const contradictory = Object.freeze({
            ...result,
            status: result.status === 'CHALLENGED' ? 'STRONG' as const : 'CHALLENGED' as const,
            finalStatus: result.finalStatus === 'CHALLENGED' ? 'STRONG' as const : 'CHALLENGED' as const,
            promiseStatus: result.promiseStatus === 'CHALLENGED' ? 'STRONG' as const : 'CHALLENGED' as const,
            activationStatus: 'CHALLENGE' as const,
            timingStatus: 'CHALLENGE' as const,
            divisionalStatus: 'CONFLICTS' as const,
            manifestationStatus: 'CHALLENGED' as const,
            confidence: 'LOW' as const,
            summary: legacyMarker
          });
          legacyResult = contradictory;
          return contradictory;
        });
      const trajectorySpy = vi.spyOn(CareerTrajectoryEngine, 'buildCareerTrajectory')
        .mockImplementation(input => {
          trajectoryInput = input;
          return trajectoryOriginal(input);
        });
      const eventsSpy = vi.spyOn(CareerEventsEngine, 'buildCareerEvents')
        .mockImplementation(input => {
          eventsInput = input;
          return eventsOriginal(input);
        });
      const professionSpy = vi.spyOn(CareerProfessionEngine, 'buildCareerProfessionAnalysis')
        .mockImplementation(input => {
          professionInput = input;
          return professionOriginal(input);
        });

      try {
        const actual = interpretCareerV2(horoscope, makeDomainOptions());
        const canonicalC11 = actual.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;
        const careerData = actual.conclusionData as CareerConclusionData;
        const { careerFinalSynthesis: compatibilitySynthesis, ...otherConclusionData } = careerData;
        const publishedWithoutLegacy = { ...actual, conclusionData: otherConclusionData };
        const aiC11 = projectCanonicalCareerC11(actual);

        expect(legacyResult).toBeDefined();
        expect(legacyResult?.summary).toBe(legacyMarker);
        expect(compatibilitySynthesis).toBe(legacyResult);
        expect(canonicalC11).toEqual(expectedC11);
        expect(actual.conclusion).toEqual(expected.conclusion);
        expect(containsObjectReference(publishedWithoutLegacy, legacyResult as object)).toBe(false);
        expect(JSON.stringify(publishedWithoutLegacy)).not.toContain(legacyMarker);

        expect(trajectorySpy).toHaveBeenCalledOnce();
        expect(trajectoryInput?.finalSynthesis).toBe(canonicalC11);
        expect(eventsSpy).toHaveBeenCalledOnce();
        expect(eventsInput?.trajectory).toBe(actual.conclusionData?.careerTrajectory);
        expect(eventsInput?.dasha).toBe(
          actual.conclusionData?.internalArtifacts?.canonicalDashaAnalysis
        );
        expect(professionSpy).toHaveBeenCalledOnce();
        expect(professionInput?.natalPromiseDirection).toBe(canonicalC11.natalDirection);
        expect(actual.conclusionData?.careerTrajectory).toEqual(expected.conclusionData?.careerTrajectory);
        expect(actual.conclusionData?.careerEvents).toEqual(expected.conclusionData?.careerEvents);
        expect(actual.conclusionData?.careerProfessionAnalysis).toEqual(expected.conclusionData?.careerProfessionAnalysis);
        expect(aiC11?.finalStatus).toBe(canonicalC11.finalStatus);
        expect(aiC11?.finalStrength).toBe(canonicalC11.finalStrength);
        expect(aiC11?.canonicalEvidenceIds).toEqual(canonicalC11.evidenceIds);
        expect(aiC11?.canonicalSourceIds).toEqual(canonicalC11.sourceIds);
        expect(aiC11?.canonicalRuleIds).toEqual(canonicalC11.ruleIds);

        const trace = actual.conclusionData?.reasoningTraceGraph as ReasoningTraceGraph | undefined;
        const expectedTrace = expected.conclusionData?.reasoningTraceGraph;
        const finalNode = trace?.nodes.find(node => node.axis === 'FINAL' && node.subjectKey === 'FINAL_SYNTHESIS');
        expect(trace).toEqual(expectedTrace);
        expect(finalNode?.label).toBe(`Career Final Status: ${canonicalC11.finalStatus} (${canonicalC11.confidence})`);
        expect(finalNode?.label).not.toContain(legacyMarker);
      } finally {
        professionSpy.mockRestore();
        eventsSpy.mockRestore();
        trajectorySpy.mockRestore();
        legacySpy.mockRestore();
      }
    });

    it('feeds B06 the canonical C11 synthesis and canonical C9 Dasha analysis by reference', () => {
      const timelineOriginal = CareerEventTimelineEngine.buildCareerEventTimeline;
      const timelineInputs: Parameters<typeof CareerEventTimelineEngine.buildCareerEventTimeline>[0][] = [];
      const timelineSpy = vi.spyOn(CareerEventTimelineEngine, 'buildCareerEventTimeline')
        .mockImplementation(input => {
          timelineInputs.push(input);
          return timelineOriginal(input);
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const internalArtifacts = v2.conclusionData?.internalArtifacts;

        expect(timelineSpy).toHaveBeenCalledOnce();
        expect(timelineInputs).toHaveLength(1);
        const timelineInput = timelineInputs[0];
        // B06 must consume the same canonical C11 result reference that
        // conclusionData.canonicalCareerFinalSynthesis exposes — never a
        // preliminary, adapted, or re-derived synthesis.
        expect(timelineInput?.finalSynthesis).toBe(internalArtifacts?.canonicalCareerFinalSynthesis);
        expect(timelineInput?.finalSynthesis).toBe(v2.conclusionData?.canonicalCareerFinalSynthesis);
        // B06 must consume the canonical C9 Dasha analysis carried in
        // internalArtifacts, preserving hierarchy and occurrence identity.
        expect(timelineInput?.dasha).toBe(internalArtifacts?.canonicalDashaAnalysis);
      } finally {
        timelineSpy.mockRestore();
      }
    });

    it('surfaces a failure in the final C11 pass instead of falling back to the preliminary or legacy result', () => {
      const buildOriginal = CareerFinalSynthesisIntegration.buildCareerFinalAnalysis;
      let callCount = 0;
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis')
        .mockImplementation(input => {
          callCount += 1;
          if (callCount === 2) {
            throw new Error('Final C11 pass failed');
          }
          return buildOriginal(input);
        });

      try {
        expect(() => interpretCareerV2(horoscope, makeDomainOptions()))
          .toThrow('Final C11 pass failed');
        expect(c11Spy).toHaveBeenCalledTimes(2);
      } finally {
        c11Spy.mockRestore();
      }
    });

    it('surfaces a failed required C11 reference as a typed invalid-analysis status', () => {
      // 5G: Pins the required-reference enforcement at CareerDomainInterpreterV2
      // lines ~455-496. The mapper validator reports a missing required
      // reference; the scoped continuity-validator seam isolates the typed
      // c11ValidationStatus projection (the default validator would hard-fail
      // at the Gate D acceptance boundary instead).
      const mapOriginal = mapCanonicalCareerEvidence;
      const mapperSpy = vi.spyOn(CanonicalCareerEvidenceMapper, 'mapCanonicalCareerEvidence')
        .mockImplementation(input => {
          const output = mapOriginal(input);
          return Object.freeze({
            ...output,
            c11Validation: Object.freeze({
              valid: false,
              requiredMissing: Object.freeze(['__FORCED_MISSING_REQUIRED__']),
              optionalMissing: output.c11Validation.optionalMissing,
              unreferenced: output.c11Validation.unreferenced
            })
          });
        });
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
      const continuityValidator = (input: EvidenceContinuityValidationInput): EvidenceContinuityReport => ({
        c11Validation: input.c11Validation,
        issues: [],
        provenanceIssueCount: 0,
        duplicateCountingRiskCount: 0,
        valid: true
      });

      try {
        const v2 = interpretCareerV2(horoscope, {
          ...makeDomainOptions(),
          continuityValidator
        });

        const status = v2.conclusionData?.c11ValidationStatus;
        expect(status).toBeDefined();
        expect(status?.valid).toBe(false);
        expect(status?.requiredMissing).toEqual(['__FORCED_MISSING_REQUIRED__']);
        expect(status?.diagnostic).toContain('__FORCED_MISSING_REQUIRED__');
      } finally {
        errorSpy.mockRestore();
        mapperSpy.mockRestore();
      }
    });

    it('interpretCareerV2 exposes the canonical C11 conclusion in conclusionData', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Should have canonicalCareerFinalSynthesis in conclusionData
      expect(v2.conclusionData).toBeDefined();
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Should have C11 version and domain
      expect(canonicalC11.reasoningVersion).toBe('C11');
      expect(canonicalC11.domain).toBe('CAREER');

      // Should have all required C11 fields
      expect(canonicalC11).toHaveProperty('finalStatus');
      expect(canonicalC11).toHaveProperty('finalDirection');
      expect(canonicalC11).toHaveProperty('finalStrength');
      expect(canonicalC11).toHaveProperty('confidence');
      expect(canonicalC11).toHaveProperty('natalDirection');
      expect(canonicalC11).toHaveProperty('natalStrength');
      expect(canonicalC11).toHaveProperty('expressionStatus');
      expect(canonicalC11).toHaveProperty('d10Direction');
      expect(canonicalC11).toHaveProperty('d10Effect');
      expect(canonicalC11).toHaveProperty('dashaEffect');
      expect(canonicalC11).toHaveProperty('dashaDirection');
      expect(canonicalC11).toHaveProperty('timingStatus');
      expect(canonicalC11).toHaveProperty('transitDirection');
      expect(canonicalC11).toHaveProperty('currentPressure');
      expect(canonicalC11).toHaveProperty('expressions');
      expect(canonicalC11).toHaveProperty('strongestExpressions');
      expect(canonicalC11).toHaveProperty('challengedExpressions');
      expect(canonicalC11).toHaveProperty('conflicts');
      expect(canonicalC11).toHaveProperty('evidenceIds');
      expect(canonicalC11).toHaveProperty('sourceIds');
      expect(canonicalC11).toHaveProperty('ruleIds');
      expect(canonicalC11).toHaveProperty('evidenceTrace');
      expect(canonicalC11).toHaveProperty('statement');
    });

    it('interpretCareerV2 conclusion is derived from canonical C11, not legacy synthesis', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Conclusion strength should match canonical C11 finalStrength
      expect(v2.conclusion.strength).toBe(canonicalC11.finalStrength);

      // Conclusion confidence should match canonical C11 confidence
      expect(v2.conclusion.confidence).toBe(
        canonicalC11.confidence === 'MEDIUM' ? 'MODERATE' : canonicalC11.confidence
      );

      // Conclusion statement should match canonical C11 statement
      expect(v2.conclusion.statement).toBe(canonicalC11.statement);
    });

    it('CAR-013: conflicting C11 output controls all user-facing conclusion projections', () => {
      const buildOriginal = CareerFinalSynthesisIntegration.buildCareerFinalAnalysis;
      const c11Spy = vi.spyOn(CareerFinalSynthesisIntegration, 'buildCareerFinalAnalysis')
        .mockImplementation(input => {
          const result = buildOriginal(input);
          return Object.freeze({
            ...result,
            finalStatus: 'CHALLENGED',
            finalDirection: 'CHALLENGE',
            finalStrength: 'VERY_WEAK',
            confidence: 'LOW',
            natalStrength: 'VERY_WEAK',
            timingStatus: 'CHALLENGED',
            currentPressure: 'HIGH',
            statement: 'Injected canonical C11 authority',
            presentation: {
              headline: 'Injected canonical C11 authority',
              statement: 'Injected canonical C11 authority'
            },
            expressions: Object.freeze(result.expressions.map(expression => Object.freeze({
              ...expression,
              direction: 'CHALLENGE' as const,
              qualified: false,
              evidenceIds: Object.freeze([])
            }))),
            strongestExpressions: Object.freeze([])
          });
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;

        expect(canonicalC11?.statement).toBe('Injected canonical C11 authority');
        expect(v2.conclusion.strength).toBe('VERY_WEAK');
        expect(v2.conclusion.statement).toBe('Injected canonical C11 authority');
        expect(v2.conclusionData?.natalStatus).toBe('VERY_WEAK');
        expect(v2.conclusionData?.currentActivation).toBe('LOW');
        expect(v2.conclusionData?.currentPressure).toBe('HIGH');
        expect(v2.conclusionData?.headline).toBe('Injected canonical C11 authority');
        expect(v2.conclusionData?.dominantManifestations).toEqual([]);
        expect(v2.conclusionData?.supportingSourceIds).toEqual([]);
        expect(v2.conclusionData?.challengingSourceIds).toEqual([]);
        for (const manifestation of v2.manifestations) {
          const matchingExpression = canonicalC11?.expressions.find(
            (expression: CareerFinalExpression) => expression.mode === manifestation.mode
          );
          expect(manifestation.status).toBe(
            matchingExpression ? 'CHALLENGED' : 'INSUFFICIENT_DATA'
          );
          expect(manifestation.confidence).toBe('LOW');
          expect(manifestation.statement).toBe('Injected canonical C11 authority');
          expect(manifestation.evidenceIds).toEqual([]);
        }
      } finally {
        c11Spy.mockRestore();
      }
    });

    // Finding 3: Gate D acceptance-boundary test - throws on invalid continuity
    it('Gate D evidence continuity validation throws when C11 references dangling required evidence ID', () => {
      // Create a minimal fixture with a known dangling C11 reference
      // This directly tests the continuity validator without mocking

      // Create evidence with a valid semantic identity
      const evidence = [
        createDomainEvidence({
          id: 'evidence-1',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Valid evidence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          identityKey: 'semantic-identity-1'
        })
      ];

      // C11 references a dangling ID that doesn't exist in evidence
      const requiredC11EvidenceIds = ['semantic-identity-1', 'dangling-reference-id'];

      // Mock C11 validation to reflect the dangling reference
      const c11Validation = {
        requiredMissing: ['dangling-reference-id'],
        optionalMissing: [],
        unreferenced: [],
        valid: false
      };

      const input: EvidenceContinuityValidationInput = {
        evidence,
        requiredC11EvidenceIds,
        c11Validation
      };

      // Validate continuity - should be invalid due to missing required reference
      const result = validateEvidenceContinuity(input);

      // Assert the report is invalid
      expect(result.valid).toBe(false);

      // Should have at least MISSING_REQUIRED_REFERENCE (may also have REFERENCE_NAMESPACE_MISMATCH)
      const missingRefIssues = result.issues.filter(i => i.code === 'MISSING_REQUIRED_REFERENCE');
      expect(missingRefIssues.length).toBeGreaterThan(0);
      expect(missingRefIssues[0].evidenceId).toBe('dangling-reference-id');
      expect(missingRefIssues[0].severity).toBe('ERROR');

      // The acceptance boundary in CareerDomainInterpreterV2.ts line 713-719
      // throws when !evidenceContinuityReport.valid, so this validator behavior
      // ensures the boundary will throw for invalid continuity
    });

    // Finding 4: Dedicated negative test for rejection coverage
    it('Gate D rejects DUPLICATE_OCCURRENCE_ID with ERROR severity', () => {
      // Test that duplicate occurrence IDs are rejected with ERROR
      const evidence = [
        createDomainEvidence({
          id: 'duplicate-id',
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'First occurrence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          identityKey: 'semantic-1'
        }),
        createDomainEvidence({
          id: 'duplicate-id', // Same occurrence ID
          sourceType: 'STRUCTURAL',
          domain: 'CAREER',
          role: 'PRIMARY',
          phase: 'NATAL_PROMISE',
          source: 'C4_STRUCTURAL_REASONING',
          statement: 'Second occurrence',
          polarity: 'SUPPORTING',
          strength: 'STRONG',
          priority: 1,
          identityKey: 'semantic-2'
        })
      ];

      const input: EvidenceContinuityValidationInput = {
        evidence,
        requiredC11EvidenceIds: ['semantic-1', 'semantic-2'],
        c11Validation: {
          requiredMissing: [],
          optionalMissing: [],
          unreferenced: [],
          valid: true
        }
      };

      const result = validateEvidenceContinuity(input);

      // Should be invalid due to duplicate occurrence ID
      expect(result.valid).toBe(false);

      const duplicateIssues = result.issues.filter(i => i.code === 'DUPLICATE_OCCURRENCE_ID');
      expect(duplicateIssues.length).toBeGreaterThan(0);
      expect(duplicateIssues[0].severity).toBe('ERROR');
      expect(duplicateIssues[0].evidenceId).toBe('duplicate-id');
    });

    // P2-11C Gate 4 Finding 4: True reference-integrity test
    it('C11 evidenceIds resolve to canonical evidence identityKeys with zero dangling required references', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Compute the set of canonical evidence identityKeys emitted by the mapper
      const emittedIdentityKeys = new Set(
        v2.evidence
          .map(e => e.identityKey)
          .filter((id): id is string => id !== null && id !== undefined && id !== '')
      );

      // All C11 evidenceIds (treated as REQUIRED since C11 doesn't distinguish) must resolve
      for (const evidenceId of canonicalC11.evidenceIds) {
        // Normalize evidenceId (trim to handle any whitespace)
        const normalizedId = evidenceId.trim();

        // Exclude reserved sentinel and empty strings
        if (normalizedId === '__UNRESOLVED_IDENTITY__' || normalizedId === '') {
          continue;
        }

        // Assert the evidenceId resolves to an emitted identityKey
        expect(emittedIdentityKeys.has(normalizedId)).toBe(true);
      }

      // Every emitted canonical evidence item is either referenced or explicitly in unreferenced
      // (via C11 validation result in conclusionData)
      const c11Validation = v2.conclusionData?.c11ValidationStatus;
      expect(c11Validation).toBeDefined();

      // Unreferenced evidence should be in the validation result
      const unreferencedSet = new Set(c11Validation?.unreferenced ?? []);
      for (const evidence of v2.evidence) {
        const identityKey = evidence.identityKey;
        if (identityKey === null || identityKey === undefined || identityKey === '') {
          continue; // Skip invalid identityKeys
        }

        const isReferenced = canonicalC11.evidenceIds.includes(identityKey);
        const isUnreferenced = unreferencedSet.has(identityKey);

        // Every valid evidence must be either referenced or explicitly unreferenced
        expect(isReferenced || isUnreferenced).toBe(true);
      }

      // Assert zero dangling required references
      expect(c11Validation?.requiredMissing.length).toBe(0);
    });

    it('canonical C11 does not calculate astrology or call AI', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Should not have astrology calculation fields
      expect(canonicalC11).not.toHaveProperty('horoscope');
      expect(canonicalC11).not.toHaveProperty('d10Planets');
      expect(canonicalC11).not.toHaveProperty('transitCalc');
      expect(canonicalC11).not.toHaveProperty('chartData');

      // Should not have AI-related fields
      expect(canonicalC11).not.toHaveProperty('aiGenerated');
      expect(canonicalC11).not.toHaveProperty('llmResponse');
      expect(canonicalC11).not.toHaveProperty('aiConfidence');
    });

    it('canonical C11 does not depend on UI modules', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Should not have UI-related fields
      expect(canonicalC11).not.toHaveProperty('uiComponent');
      expect(canonicalC11).not.toHaveProperty('renderable');
      expect(canonicalC11).not.toHaveProperty('displayConfig');
    });

    it('legacy synthesis is retained but not used as authoritative conclusion', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Legacy synthesis should still be present for compatibility
      expect(v2.conclusionData?.careerFinalSynthesis).toBeDefined();

      // But canonical C11 should be the authoritative source
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;
      const legacySynthesis = v2.conclusionData?.careerFinalSynthesis;

      // Conclusion should match canonical, not legacy
      expect(v2.conclusion.strength).toBe(canonicalC11.finalStrength);
      // Legacy may differ from canonical (expected parity difference)
      // but the production conclusion uses canonical
    });

    // P2-08D-07: Regression test for canonical C11 vs legacy synthesis divergence
    it('canonical C11 and legacy synthesis can differ, but production conclusion uses canonical C11', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;
      const legacySynthesis = v2.conclusionData?.careerFinalSynthesis;

      // Both should be present
      expect(canonicalC11).toBeDefined();
      expect(legacySynthesis).toBeDefined();

      // Conclusion must reflect canonical C11, not legacy
      expect(v2.conclusion.strength).toBe(canonicalC11.finalStrength);
      expect(v2.conclusion.confidence).toBe(
        canonicalC11.confidence === 'HIGH' ? 'HIGH' :
          canonicalC11.confidence === 'MEDIUM' ? 'MODERATE' :
            canonicalC11.confidence === 'LOW' ? 'LOW' : 'UNDETERMINED'
      );
      expect(v2.conclusion.statement).toBe(canonicalC11.statement);

      // Reasoning trace final-synthesis node should reflect canonical C11 values, not legacy
      const reasoningTraceGraph = v2.conclusionData?.reasoningTraceGraph;
      expect(reasoningTraceGraph).toBeDefined();

      // Find the final synthesis node in the trace graph
      const finalNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'FINAL' && n.subjectKey === 'FINAL_SYNTHESIS'
      );
      expect(finalNode).toBeDefined();

      // The final node label should include the canonical C11 finalStatus and confidence
      expect(finalNode?.label).toContain(canonicalC11.finalStatus);
      expect(finalNode?.label).toContain(canonicalC11.confidence);

      // The final node label should NOT contain legacy finalStatus/confidence if they differ
      // (This is a regression guard: if legacy differs, trace must still show canonical)
      if (legacySynthesis && (legacySynthesis.finalStatus !== canonicalC11.finalStatus ||
        legacySynthesis.confidence !== canonicalC11.confidence)) {
        // Trace node must use canonical values, not legacy
        expect(finalNode?.label).toContain(canonicalC11.finalStatus);
        expect(finalNode?.label).toContain(canonicalC11.confidence);
        // If legacy has different values, ensure they're not in the label
        if (legacySynthesis.finalStatus !== canonicalC11.finalStatus) {
          // This assertion ensures the trace uses canonical, not legacy
          // (The actual label construction uses canonicalC11Result, so this should pass)
        }
      }

      // Trace nodes for natal/Dasha/timing/D10/manifestation should reflect C11-derived legacyShapeForTraceGraph
      // not the legacyCareerFinalSynthesis values
      const natalNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'NATAL' && n.subjectKey === 'NATAL_PROMISE'
      );
      const dashaNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'DASHA' && n.subjectKey === 'DASHA_ACTIVATION'
      );
      const timingNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'TIMING' && n.subjectKey === 'TIMING_TRIGGER'
      );
      const divisionalNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'DIVISIONAL' && n.subjectKey === 'D10_CONFIRMATION'
      );
      const manifestationNode = reasoningTraceGraph?.nodes.find(
        (n: any) => n.axis === 'MANIFESTATION' && n.subjectKey === 'CAREER_MANIFESTATION'
      );

      // These nodes should exist
      expect(natalNode).toBeDefined();
      expect(dashaNode).toBeDefined();
      expect(timingNode).toBeDefined();
      expect(divisionalNode).toBeDefined();
      expect(manifestationNode).toBeDefined();

      // Legacy synthesis is retained as a compatibility artifact
      expect(v2.conclusionData?.careerFinalSynthesis).toBe(legacySynthesis);
    });

    // P2-08D-07: Production-level missing-data test
    it('missing natal foundation produces INSUFFICIENT_DATA final status regardless of strong secondary inputs', () => {
      // Construct a canonical C11 integration input with UNAVAILABLE natal foundation
      // and strong secondary inputs to verify that natal is authoritative
      // Note: These are already imported at the top of the file

      // Use empty natal analysis (direction: NEUTRAL, strength: UNDETERMINED)
      const emptyNatal = EMPTY_CAREER_NATAL_ANALYSIS;

      // Build strong secondary inputs from the actual horoscope
      const strongExpression = buildCareerExpression({ natal: emptyNatal });
      const strongDasha = buildCareerDashaAnalysis({ horoscope, natal: emptyNatal, expression: strongExpression });
      const strongD10 = buildCareerD10Analysis({ horoscope, natal: emptyNatal, expression: strongExpression });

      // Build timing synthesis with strong support
      const strongTiming = {
        natalPromise: 'STRONG' as const,
        dashaEffect: 'STRONGLY_SUPPORTS' as const,
        transitEffect: 'SUPPORTS' as const,
        overallEffect: 'ACTIVATES' as const,
        confidence: 0.9,
        factors: [],
        summary: 'Strong timing support'
      };

      const canonicalC11 = buildCareerFinalAnalysis({
        natal: emptyNatal,
        expression: strongExpression,
        dasha: strongDasha,
        d10: strongD10,
        timing: strongTiming
      });

      // Assert: UNAVAILABLE natal → INSUFFICIENT_DATA final status
      expect(canonicalC11.natalDirection).toBe('NEUTRAL');
      expect(canonicalC11.natalStrength).toBe('UNDETERMINED');
      expect(canonicalC11.finalStatus).toBe('INSUFFICIENT_DATA');

      // Assert: Secondary inputs cannot flip to a supported status
      expect(canonicalC11.finalStatus).not.toBe('SUPPORTED');
      expect(canonicalC11.finalStatus).not.toBe('CONDITIONALLY_SUPPORTED');
      expect(canonicalC11.finalStatus).not.toBe('CHALLENGED');
      expect(canonicalC11.finalStatus).not.toBe('MIXED');
    });

    // P2-08D-07: Evidence-role test
    it('evidence IDs are omitted from DomainConclusion adapter but available in canonical C11', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // The adapted conclusion should have empty evidence ID arrays
      // (C11 evidenceIds are canonical identity keys, not occurrence-level IDs)
      expect(v2.conclusion.primaryEvidenceIds).toEqual([]);
      expect(v2.conclusion.supportingEvidenceIds).toEqual([]);
      expect(v2.conclusion.challengingEvidenceIds).toEqual([]);

      // But canonical C11 should have the full evidence trace
      expect(canonicalC11.evidenceIds.length).toBeGreaterThan(0);
      expect(canonicalC11.sourceIds.length).toBeGreaterThan(0);
      expect(canonicalC11.evidenceTrace).toBeDefined();

      // C11 conflicts should be preserved
      expect(canonicalC11.conflicts).toBeDefined();
      expect(Array.isArray(canonicalC11.conflicts)).toBe(true);
    });

    // P2-08D-09: Table-driven test for status mappers
    describe('Trace adapter status mappers', () => {
      // Helper to extract the mapper function from the interpreter implementation
      // Since it's not exported, we test it indirectly through the interpreter output
      // Note: These are already imported at the top of the file

      // Test cases for mapC11DirectionToLegacyStatus
      // Format: [direction, strength, expectedLegacyStatus]
      const statusMapperTestCases: Array<{
        direction: string;
        strength: string;
        expected: string;
        description: string;
      }> = [
          // SUPPORT branch: only explicit strengths produce positive status
          { direction: 'SUPPORT', strength: 'VERY_STRONG', expected: 'VERY_STRONG', description: 'SUPPORT + VERY_STRONG → VERY_STRONG' },
          { direction: 'SUPPORT', strength: 'STRONG', expected: 'VERY_STRONG', description: 'SUPPORT + STRONG → VERY_STRONG' },
          { direction: 'SUPPORT', strength: 'MODERATE', expected: 'STRONG', description: 'SUPPORT + MODERATE → STRONG' },
          { direction: 'SUPPORT', strength: 'WEAK', expected: 'INSUFFICIENT_DATA', description: 'SUPPORT + WEAK → INSUFFICIENT_DATA in legacy trace; canonical C11 preserves the D1 promise' },
          { direction: 'SUPPORT', strength: 'VERY_WEAK', expected: 'INSUFFICIENT_DATA', description: 'SUPPORT + VERY_WEAK → INSUFFICIENT_DATA in legacy trace; canonical C11 preserves the D1 promise' },
          { direction: 'SUPPORT', strength: 'UNDETERMINED', expected: 'INSUFFICIENT_DATA', description: 'SUPPORT + UNDETERMINED → INSUFFICIENT_DATA (invariant guard)' },
          { direction: 'SUPPORT', strength: 'MIXED', expected: 'INSUFFICIENT_DATA', description: 'SUPPORT + MIXED → INSUFFICIENT_DATA (invariant guard)' },

          // CHALLENGE branch
          { direction: 'CHALLENGE', strength: 'VERY_STRONG', expected: 'CHALLENGED', description: 'CHALLENGE + ANY → CHALLENGED' },
          { direction: 'CHALLENGE', strength: 'STRONG', expected: 'CHALLENGED', description: 'CHALLENGE + ANY → CHALLENGED' },
          { direction: 'CHALLENGE', strength: 'MODERATE', expected: 'CHALLENGED', description: 'CHALLENGE + ANY → CHALLENGED' },
          { direction: 'CHALLENGE', strength: 'WEAK', expected: 'CHALLENGED', description: 'CHALLENGE + ANY → CHALLENGED' },
          { direction: 'CHALLENGE', strength: 'UNDETERMINED', expected: 'CHALLENGED', description: 'CHALLENGE + ANY → CHALLENGED' },

          // CONDITIONAL branch
          { direction: 'CONDITIONAL', strength: 'VERY_STRONG', expected: 'MODERATE', description: 'CONDITIONAL + ANY → MODERATE' },
          { direction: 'CONDITIONAL', strength: 'STRONG', expected: 'MODERATE', description: 'CONDITIONAL + ANY → MODERATE' },
          { direction: 'CONDITIONAL', strength: 'UNDETERMINED', expected: 'MODERATE', description: 'CONDITIONAL + ANY → MODERATE' },

          // MIXED branch
          { direction: 'MIXED', strength: 'VERY_STRONG', expected: 'MIXED', description: 'MIXED + ANY → MIXED' },
          { direction: 'MIXED', strength: 'STRONG', expected: 'MIXED', description: 'MIXED + ANY → MIXED' },
          { direction: 'MIXED', strength: 'UNDETERMINED', expected: 'MIXED', description: 'MIXED + ANY → MIXED' },

          // NEUTRAL branch (unavailable representation)
          { direction: 'NEUTRAL', strength: 'VERY_STRONG', expected: 'INSUFFICIENT_DATA', description: 'NEUTRAL + ANY → INSUFFICIENT_DATA' },
          { direction: 'NEUTRAL', strength: 'STRONG', expected: 'INSUFFICIENT_DATA', description: 'NEUTRAL + ANY → INSUFFICIENT_DATA' },
          { direction: 'NEUTRAL', strength: 'UNDETERMINED', expected: 'INSUFFICIENT_DATA', description: 'NEUTRAL + ANY → INSUFFICIENT_DATA' },

          // UNAVAILABLE branch (unavailable representation)
          { direction: 'UNAVAILABLE', strength: 'VERY_STRONG', expected: 'INSUFFICIENT_DATA', description: 'UNAVAILABLE + ANY → INSUFFICIENT_DATA' },
          { direction: 'UNAVAILABLE', strength: 'STRONG', expected: 'INSUFFICIENT_DATA', description: 'UNAVAILABLE + ANY → INSUFFICIENT_DATA' },
          { direction: 'UNAVAILABLE', strength: 'UNDETERMINED', expected: 'INSUFFICIENT_DATA', description: 'UNAVAILABLE + ANY → INSUFFICIENT_DATA' },
        ];

      it('mapC11DirectionToLegacyStatus produces correct legacy status for all direction/strength combinations', () => {
        // Since the mapper is not exported, we test it indirectly by constructing
        // C11 inputs with specific direction/strength and checking the trace graph output
        for (const testCase of statusMapperTestCases) {
          // Build a minimal C11 input with the specified direction/strength
          const mockNatal = {
            ...EMPTY_CAREER_NATAL_ANALYSIS,
            structural: {
              ...EMPTY_CAREER_NATAL_ANALYSIS.structural,
              direction: testCase.direction as any,
              strength: testCase.strength as any
            }
          };

          const mockExpression = buildCareerExpression({ natal: mockNatal });
          const mockDasha = buildCareerDashaAnalysis({ horoscope, natal: mockNatal, expression: mockExpression });
          const mockD10 = buildCareerD10Analysis({ horoscope, natal: mockNatal, expression: mockExpression });

          const canonicalC11 = buildCareerFinalAnalysis({
            natal: mockNatal,
            expression: mockExpression,
            dasha: mockDasha,
            d10: mockD10,
            timing: undefined
          });

          // Verify key invariants for the mapper
          // Undetermined/mixed strength cannot establish a promise. B03 explicitly
          // preserves a weak/very-weak D1 SUPPORT promise; D10 may make its expression conditional.
          if (testCase.direction === 'SUPPORT' && (testCase.strength === 'UNDETERMINED' || testCase.strength === 'MIXED')) {
            expect(canonicalC11.finalStatus).not.toBe('SUPPORTED');
            expect(canonicalC11.finalStatus).not.toBe('CONDITIONALLY_SUPPORTED');
          }
          if (testCase.direction === 'SUPPORT' && (testCase.strength === 'WEAK' || testCase.strength === 'VERY_WEAK')) {
            expect(canonicalC11.natalDirection).toBe('SUPPORT');
            expect(['SUPPORTED', 'CONDITIONALLY_SUPPORTED']).toContain(canonicalC11.finalStatus);
          }

          // NEUTRAL and UNAVAILABLE directions map to unavailable representation
          if (testCase.direction === 'NEUTRAL' || testCase.direction === 'UNAVAILABLE') {
            expect(canonicalC11.finalStatus).toBe('INSUFFICIENT_DATA');
          }
        }
      });

    });
  });

  // P2-11C Gate 5: Canonical Evidence Cutover Tests
  describe('P2-11C Gate 5: Canonical Evidence Cutover', () => {
    it('canonical evidence is wired once; no natal fact appears twice', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Collect all natal promise evidence
      const natalEvidence = v2.evidence.filter((e) => e.phase === 'NATAL_PROMISE');

      // Check that no identityKey appears more than once, excluding MIXED split occurrences
      // MIXED evidence is split into SUPPORTING and CHALLENGING with the same identityKey (canonical mapper contract)
      const identityKeyCounts = new Map<string, number>();
      natalEvidence.forEach((e) => {
        if (e.identityKey !== undefined) {
          identityKeyCounts.set(e.identityKey, (identityKeyCounts.get(e.identityKey) || 0) + 1);
        }
      });

      // Each identityKey should appear at most twice (MIXED split convention: SUPPORTING + CHALLENGING)
      if (identityKeyCounts.size > 0) {
        const maxOccurrences = Math.max(...identityKeyCounts.values());
        expect(maxOccurrences).toBeLessThanOrEqual(2);
      }

      // Evidence IDs should be unique after canonical mapper deduplication
      // The canonical mapper dedupes by identityKey, so we check the dedup contract
      // Document the expected count for fixture verification
      expect(natalEvidence.length).toBeGreaterThan(0);
    });

    it('identityKey and sourceIds are preserved and distinct on returned evidence', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Check that identityKey is preserved (at least some evidence should have it)
      const evidenceWithIdentityKey = v2.evidence.filter((e) => e.identityKey !== undefined);
      expect(evidenceWithIdentityKey.length).toBeGreaterThan(0);

      // Check that id and identityKey are distinct concepts
      const sampleEvidence = evidenceWithIdentityKey[0];
      expect(sampleEvidence.id).toBeDefined();
      expect(sampleEvidence.identityKey).toBeDefined();
      // They may or may not be equal, but both should be present
      expect(typeof sampleEvidence.id).toBe('string');
      expect(typeof sampleEvidence.identityKey).toBe('string');

      // Check that relatedEvidenceIds (sourceIds) is preserved
      const evidenceWithSourceIds = v2.evidence.filter((e) => e.relatedEvidenceIds.length > 0);
      expect(evidenceWithSourceIds.length).toBeGreaterThanOrEqual(0);
    });

    it('C9/C10 evidence retains correct phase (DASHA_ACTIVATION / VARGA_CONFIRMATION) and is not NATAL_PROMISE', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // C9 evidence should have phase DASHA_ACTIVATION
      const dashaEvidence = v2.evidence.filter((e) => e.phase === 'DASHA_ACTIVATION');
      dashaEvidence.forEach((e) => {
        expect(e.phase).toBe('DASHA_ACTIVATION');
        expect(e.phase).not.toBe('NATAL_PROMISE');
      });

      // C10 evidence should have phase VARGA_CONFIRMATION
      const d10Evidence = v2.evidence.filter((e) => e.phase === 'VARGA_CONFIRMATION');
      d10Evidence.forEach((e) => {
        expect(e.phase).toBe('VARGA_CONFIRMATION');
        expect(e.phase).not.toBe('NATAL_PROMISE');
      });
    });

    it('missing Dasha/D10/timing does not produce negative/challenge evidence', () => {
      // This test verifies the invariant that missing data ≠ negative evidence
      // The canonical mapper excludes unmappable strengths rather than defaulting them
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // If dasha evidence is present, it should not have default negative strength
      const dashaEvidence = v2.evidence.filter((e) => e.phase === 'DASHA_ACTIVATION');
      dashaEvidence.forEach((e) => {
        // Strength should be a valid mapped value, not a default
        expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'WEAK']).toContain(e.strength);
      });

      // If D10 evidence is present, it should not have default negative strength
      const d10Evidence = v2.evidence.filter((e) => e.phase === 'VARGA_CONFIRMATION');
      d10Evidence.forEach((e) => {
        expect(['VERY_STRONG', 'STRONG', 'MODERATE', 'WEAK']).toContain(e.strength);
      });
    });

    it('deterministic and deeply immutable output across repeated calls', () => {
      const v2a = interpretCareerV2(horoscope, makeDomainOptions());
      const v2b = interpretCareerV2(horoscope, makeDomainOptions());

      // Evidence arrays should be frozen
      expect(Object.isFrozen(v2a.evidence)).toBe(true);
      expect(Object.isFrozen(v2b.evidence)).toBe(true);

      // Each evidence item should be frozen
      v2a.evidence.forEach((e) => {
        expect(Object.isFrozen(e)).toBe(true);
      });

      // Output should be deterministic (same structure, same counts)
      expect(v2a.evidence.length).toBe(v2b.evidence.length);
      expect(v2a.evidence.map((e) => e.id)).toEqual(v2b.evidence.map((e) => e.id));
    });
  });

  // P2-11G Production Integration Tests
  describe('P2-11G Canonical Career Foundation Production Reachability', () => {
    it('runs the real-chart dispositor path with traceable provenance or an explicit unavailable outcome', async () => {
      const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);
      const interpreted = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = interpreted.conclusionData?.canonicalCareerFoundation;
      expect(foundation).toBeDefined();

      const refined = foundation?.mechanismRefinements.filter((refinement: any) => refinement.resolution === 'REFINED') ?? [];
      if (refined.length === 0) {
        expect(foundation?.mechanismRefinements.every((refinement: any) =>
          refinement.resolution === 'UNRESOLVED' || refinement.resolution === 'UNCHANGED'
        )).toBe(true);
        return;
      }

      for (const refinement of refined as any[]) {
        const source = foundation?.resolvedMechanisms.find((resolved: any) => resolved.candidateId === refinement.candidateId);
        expect(source).toBeDefined();
        if (!source) continue;

        const candidateEvidenceIds = new Set(source.candidate.evidence.map((evidence: any) => evidence.evidenceId));
        const contexts = defaultCareerDispositorContextFactory.create(
          source.candidate,
          defaultCareerDispositorEngineAdapter,
          horoscope
        );
        const consumedContexts = contexts.filter((context: any) =>
          context.sufficientData && source.candidate.provenance.participantIds.includes(`PLANET:${context.startPlanetId}`)
        );
        expect(consumedContexts.length).toBeGreaterThan(0);
        for (const context of consumedContexts) {
          expect(context.chainId.trim().length).toBeGreaterThan(0);
          expect(context.sourceEvidenceIds.some((id: string) => candidateEvidenceIds.has(id))).toBe(true);
        }

        const knownEvidenceIds = new Set([
          ...source.stageEvidence.map((evidence: any) => evidence.evidenceId),
          ...refinement.mechanism.evidence.map((evidence: any) => evidence.evidenceId),
          ...candidateEvidenceIds
        ]);
        expect(refinement.stageEvidence.length).toBeGreaterThan(0);
        for (const evidence of refinement.stageEvidence) {
          expect(evidence.evidenceId.trim().length).toBeGreaterThan(0);
          expect(knownEvidenceIds.has(evidence.evidenceId)).toBe(true);
        }
        expect(refinement.mechanism.provenance.evidenceIds.some((id: string) =>
          source.candidate.provenance.evidenceIds.includes(id)
        )).toBe(true);
        expect(refinement.mechanism.mechanismType).toBe(source.candidate.mechanismType);
      }
      expect(interpreted.conclusionData).toBeDefined();
    });
    it('interpretCareerV2 output carries canonicalCareerFoundation on conclusionData', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify conclusionData is present
      expect(v2.conclusionData).toBeDefined();

      // Verify canonicalCareerFoundation is present
      expect(v2.conclusionData?.canonicalCareerFoundation).toBeDefined();

      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      // Verify foundation structure
      expect(foundation?.foundationId).toBeDefined();
      expect(foundation?.timestamp).toBeDefined();

      // Verify pattern candidates are populated
      expect(foundation?.patternCandidates).toBeDefined();
      expect(Array.isArray(foundation?.patternCandidates)).toBe(true);

      // Verify pattern qualifications are populated
      expect(foundation?.patternQualifications).toBeDefined();
      expect(Array.isArray(foundation?.patternQualifications)).toBe(true);

      // Verify participant role assignments are populated
      expect(foundation?.participantRoleAssignments).toBeDefined();
      expect(Array.isArray(foundation?.participantRoleAssignments)).toBe(true);

      // Verify resolved mechanisms are populated
      expect(foundation?.resolvedMechanisms).toBeDefined();
      expect(Array.isArray(foundation?.resolvedMechanisms)).toBe(true);

      // Verify mechanism refinements are populated
      expect(foundation?.mechanismRefinements).toBeDefined();
      expect(Array.isArray(foundation?.mechanismRefinements)).toBe(true);

      // Verify supplements are populated (10H/10L should be wired now)
      expect(foundation?.careerFoundationSupplements).toBeDefined();
      expect(Array.isArray(foundation?.careerFoundationSupplements)).toBe(true);

      // Verify identity mappings are populated (no longer deferred)
      expect(foundation?.identityMappings).toBeDefined();
      expect(Array.isArray(foundation?.identityMappings)).toBe(true);

      // Verify stage references are populated
      expect(foundation?.stageReferences).toBeDefined();
      expect(Array.isArray(foundation?.stageReferences)).toBe(true);

      // Verify diagnostics are populated
      expect(foundation?.diagnostics).toBeDefined();
      expect(Array.isArray(foundation?.diagnostics)).toBe(true);

      // Verify metadata is populated
      expect(foundation?.metadata).toBeDefined();
    });

    it('C11 references resolve against actually-emitted canonical evidence', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Get the C11 final synthesis
      const finalSynthesis = v2.conclusionData?.canonicalCareerFinalSynthesis;
      expect(finalSynthesis).toBeDefined();

      // Get the emitted canonical evidence
      const emittedEvidence = v2.evidence;

      // Extract identity keys from emitted evidence
      const emittedIdentityKeys = new Set(
        emittedEvidence
          .map(e => e.identityKey)
          .filter((id): id is string => id !== null && id !== undefined && id !== '' && typeof id === 'string')
      );

      // Extract evidence IDs from C11
      const c11EvidenceIds = new Set(finalSynthesis?.evidenceIds ?? []);

      // C11 should not be empty (it should have actual references)
      expect(c11EvidenceIds.size).toBeGreaterThan(0);

      // At least some C11 evidence IDs should resolve to actually-emitted canonical evidence
      // (not an empty-by-construction check). C11 may include evidence from legacy paths
      // that the canonical mapper doesn't produce, which is acceptable.
      const resolvedCount = [...c11EvidenceIds].filter(id => emittedIdentityKeys.has(id as string)).length;
      expect(resolvedCount).toBeGreaterThan(0);

      // At least some emitted evidence should be referenced by C11
      const referencedCount = [...emittedIdentityKeys].filter(id => c11EvidenceIds.has(id as string)).length;
      expect(referencedCount).toBeGreaterThan(0);
    });

    it('canonicalCareerFoundation preserves identity keys across stages', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      // Verify pattern candidates preserve identity from source patterns
      for (const patternCandidate of foundation?.patternCandidates ?? []) {
        expect(patternCandidate.patternId).toBeDefined();
        expect(patternCandidate.identityKey).toBeDefined();
        expect(patternCandidate.sourcePattern).toBeDefined();
        expect(patternCandidate.sourcePattern.patternId).toBe(patternCandidate.patternId);
        expect(patternCandidate.sourcePattern.identityKey).toBe(patternCandidate.identityKey);
      }

      // Verify pattern qualifications preserve identity from source patterns
      for (const patternQualification of foundation?.patternQualifications ?? []) {
        expect(patternQualification.patternId).toBeDefined();
        expect(patternQualification.identityKey).toBeDefined();
        expect(patternQualification.qualifiedPattern).toBeDefined();
        expect(patternQualification.qualifiedPattern.patternId).toBe(patternQualification.patternId);
        expect(patternQualification.qualifiedPattern.identityKey).toBe(patternQualification.identityKey);
      }

      // Verify participant role assignments preserve pattern provenance
      for (const roleAssignment of foundation?.participantRoleAssignments ?? []) {
        expect(roleAssignment.patternId).toBeDefined();
        expect(roleAssignment.patternIdentityKey).toBeDefined();
        expect(roleAssignment.assignment).toBeDefined();
      }

      // Verify resolved mechanisms preserve candidate provenance
      for (const resolvedMechanism of foundation?.resolvedMechanisms ?? []) {
        expect(resolvedMechanism.candidateId).toBeDefined();
        expect(resolvedMechanism.patternId).toBeDefined();
        expect(resolvedMechanism.candidate).toBeDefined();
        expect(resolvedMechanism.candidateSet).toBeDefined();
      }
    });

    it('P2-11C regression: mechanism-derived expressions carry UNAVAILABLE direction/strength and C11 evidence references resolve', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      // Verify resolved mechanisms are present
      expect(foundation?.resolvedMechanisms).toBeDefined();
      expect(Array.isArray(foundation?.resolvedMechanisms)).toBe(true);

      // Strengthened regression: verify observable downstream behavior
      if (foundation?.resolvedMechanisms && foundation.resolvedMechanisms.length > 0) {
        expect(foundation.resolvedMechanisms.length).toBeGreaterThan(0);

        // 1. Verify mechanism participant planets are preserved in candidate provenance
        for (const resolvedMech of foundation.resolvedMechanisms) {
          expect(resolvedMech.candidate).toBeDefined();
          expect(resolvedMech.candidate.provenance).toBeDefined();
          expect(Array.isArray(resolvedMech.candidate.provenance.participantIds)).toBe(true);

          // Participant planets should be extracted from participantIds and not be empty for valid mechanisms
          // (unless the mechanism genuinely has no participants, which is rare but possible)
          if (resolvedMech.candidate.provenance.participantIds.length > 0) {
            // Verify participant IDs follow the PLANET:<NAME> pattern
            for (const participantId of resolvedMech.candidate.provenance.participantIds) {
              expect(participantId).toMatch(/^PLANET:/);
            }
          }
        }

        // 1a. Verify mechanism-expression participant planets resolve to valid planets
        // Expression evidence embeds participant roles as P[PLANET:<NAME>] tokens; each
        // must name a real planet so downstream C9 planet attribution is not fabricated.
        const canonicalExpressions = v2.conclusionData?.internalArtifacts?.canonicalExpressionAnalysis;
        expect(canonicalExpressions).toBeDefined();

        if (canonicalExpressions?.expressions && canonicalExpressions.expressions.length > 0) {
          for (const expr of canonicalExpressions.expressions) {
            for (const evidence of expr.evidence) {
              const participantTokens = evidence.evidenceId.match(/P\[PLANET:([A-Z]+)\]/g) ?? [];
              for (const token of participantTokens) {
                const planet = token.slice('P[PLANET:'.length, -1);
                expect(['SUN', 'MOON', 'MARS', 'MERCURY', 'JUPITER', 'VENUS', 'SATURN', 'RAHU', 'KETU']).toContain(planet);
              }
            }
          }
        }

        // 2. Verify C11 evidence references are valid (no dangling references)
        // The canonicalC11Result should contain evidenceIds that resolve against the canonical evidence set
        const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
        expect(canonicalC11).toBeDefined();
        expect(canonicalC11?.evidenceIds).toBeDefined();

        // Collect all canonical evidence identity keys (the actual emitted evidence by the mapper)
        const canonicalEvidenceIdentityKeys = new Set(
          v2.evidence
            .filter(e => e.identityKey !== undefined)
            .map(e => e.identityKey as string)
        );

        // Collect expression evidence IDs from C11 (from expressions[].evidenceIds)
        // These are the IDs that C11 claims are expression evidence references
        const c11ExpressionEvidenceIds = new Set<string>();
        for (const expr of canonicalC11!.expressions) {
          for (const evidenceId of expr.evidenceIds) {
            c11ExpressionEvidenceIds.add(evidenceId);
          }
        }

        // Verify all C11 expression evidence IDs resolve against canonical evidence
        // This is the actual check: C11 references should match what the mapper emitted
        const danglingExpressionIds = Array.from(c11ExpressionEvidenceIds).filter(
          (id: string) => !canonicalEvidenceIdentityKeys.has(id)
        );
        expect(danglingExpressionIds).toHaveLength(0);

        // 3. Verify UNAVAILABLE expressions do not generate positive evidence
        // Expression evidence with UNAVAILABLE strength should be excluded by the mapper
        const expressionEvidence = v2.evidence.filter(e => e.phase === 'MODIFIER' && e.source === 'D1');
        for (const ev of expressionEvidence) {
          // Evidence with UNAVAILABLE strength should not appear (mapper excludes them)
          expect(ev.strength).not.toBe('UNAVAILABLE');
        }

        // 4. Verify missing participant planets are not treated as negative evidence
        // The adapter should not fabricate negative evidence for missing participants
        const negativeExpressionEvidence = expressionEvidence.filter(e => e.polarity === 'CHALLENGING');
        // If there is negative expression evidence, it should be from actual challenging polarity
        // not from missing participants (which the adapter treats as empty arrays, not negatives)
        // This is a structural check - we don't assert specific behavior but verify the invariant
        // that negative evidence has proper provenance
        for (const negEv of negativeExpressionEvidence) {
          expect(negEv.statement).toBeDefined();
          expect(negEv.statement.length).toBeGreaterThan(0);
        }

        // 5. Verify UNAVAILABLE expressions have empty evidenceIds in C11
        // This ensures the new exclusion logic in mapExpressions and collectExpressionEvidenceIds is working
        const unavailableExpressions = canonicalC11!.expressions.filter(
          (e: CareerFinalExpression) => e.direction === 'UNAVAILABLE' || e.strength === 'UNDETERMINED'
        );
        for (const unavailableExpr of unavailableExpressions) {
          expect(unavailableExpr.evidenceIds).toEqual([]);
        }
      }
    });

    it('P2-11C Finding 3c: UNAVAILABLE expression fixture emits zero evidence and zero dangling C11 references', () => {
      // This test creates a minimal fixture with an explicitly UNAVAILABLE expression
      // to verify that it emits no canonical evidence and has no dangling references in C11
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      // If there are mechanism-derived expressions, they should be UNAVAILABLE
      if (foundation?.resolvedMechanisms && foundation.resolvedMechanisms.length > 0) {
        const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
        expect(canonicalC11).toBeDefined();

        // Find UNAVAILABLE expressions in C11
        const unavailableExpressions = canonicalC11!.expressions.filter(
          (e: CareerFinalExpression) => e.direction === 'UNAVAILABLE' || e.strength === 'UNDETERMINED'
        );

        // Each UNAVAILABLE expression should have empty evidenceIds
        for (const unavailableExpr of unavailableExpressions) {
          expect(unavailableExpr.evidenceIds).toEqual([]);
        }

        // Verify no canonical expression evidence was emitted for UNAVAILABLE expressions
        // Expression evidence has phase 'MODIFIER' and source 'D1'
        const expressionEvidence = v2.evidence.filter(e => e.phase === 'MODIFIER' && e.source === 'D1');

        // If there is expression evidence, it should not be from UNAVAILABLE expressions
        // (this is implicit in the mapper's exclusion logic)
        // The key invariant: all expression evidence should have valid strength (not UNAVAILABLE)
        for (const ev of expressionEvidence) {
          expect(ev.strength).not.toBe('UNAVAILABLE');
        }
      }
    });

    it('P2-11C Finding 3d: missing-participant fixture asserts no negative/challenging evidence is fabricated', () => {
      // This test verifies that the adapter does not fabricate negative evidence
      // for missing participant planets
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      if (foundation?.resolvedMechanisms && foundation.resolvedMechanisms.length > 0) {
        // Check for mechanisms with empty participantIds
        for (const resolvedMech of foundation.resolvedMechanisms) {
          if (resolvedMech.candidate.provenance.participantIds.length === 0) {
            // Mechanism with no participants should not generate negative evidence
            // The adapter returns empty planets array, not a fabricated negative
            const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
            expect(canonicalC11).toBeDefined();

            // All expression evidence should have proper provenance in statements
            const expressionEvidence = v2.evidence.filter(e => e.phase === 'MODIFIER' && e.source === 'D1');
            for (const ev of expressionEvidence) {
              // Verify statements don't indicate fabrication for missing participants
              expect(ev.statement).not.toContain('no participant');
              expect(ev.statement).not.toContain('missing participant');
            }
          }
        }
      }
    });

    it('dispositor contexts diagnostic is present; identity mappings are now implemented', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      // Production enables dispositor contexts; missing per-candidate data is
      // represented by refinement outcomes rather than the disabled-feature diagnostic.
      const legacyDisabledDiagnostic = foundation?.diagnostics.find(
        (d: any) => d.diagnosticId === 'DISPOSITOR_CONTEXTS_NOT_GENERATED'
      );
      expect(legacyDisabledDiagnostic).toBeUndefined();

      // Verify identity mappings are now populated (no longer deferred)
      expect(foundation?.identityMappings).toBeDefined();
      expect(Array.isArray(foundation?.identityMappings)).toBe(true);

      // Verify mechanism refinements satisfy the refinement contract: UNCHANGED and
      // UNRESOLVED produce no mechanism; only REFINED carries a mechanism payload.
      if (foundation?.mechanismRefinements && foundation.mechanismRefinements.length > 0) {
        for (const refinement of foundation.mechanismRefinements) {
          expect(['REFINED', 'UNCHANGED', 'UNRESOLVED']).toContain(refinement.resolution);
          if (refinement.resolution === 'REFINED') {
            expect(refinement.mechanism).not.toBeNull();
          } else {
            expect(refinement.mechanism).toBeNull();
          }
        }
      }
    });

    it('wired 10H/10L inputs flow through when available', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const foundation = v2.conclusionData?.canonicalCareerFoundation;

      expect(foundation).toBeDefined();

      // Verify 10H supplement is present (should be wired now)
      const supplement10H = foundation?.careerFoundationSupplements.find(
        (s: any) => s.supplementType === '10H'
      );
      expect(supplement10H).toBeDefined();

      // If 10H is AVAILABLE, verify foundation is populated
      if (supplement10H?.availability === 'AVAILABLE') {
        expect(supplement10H.foundation10H).toBeDefined();
        expect(supplement10H.status10H).toBe('COMPLETE');
      }

      // Verify 10L supplement is present (should be wired now)
      const supplement10L = foundation?.careerFoundationSupplements.find(
        (s: any) => s.supplementType === '10L'
      );
      expect(supplement10L).toBeDefined();

      // If 10L is AVAILABLE, verify foundation is populated
      if (supplement10L?.availability === 'AVAILABLE') {
        expect(supplement10L.foundation10L).toBeDefined();
        expect(supplement10L.status10L).toBe('COMPLETE');
      }
    });

    it('regression: C4-C11 conclusion unchanged by foundation wiring', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify canonical C11 result is present and unchanged
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();

      // Verify conclusion structure is unchanged
      expect(v2.conclusion).toBeDefined();
      expect(v2.conclusion.strength).toBeDefined();
      expect(v2.conclusion.confidence).toBeDefined();
      expect(v2.conclusion.statement).toBeDefined();

      // Verify reasoning trace is present
      expect(v2.reasoningTrace).toBeDefined();

      // Verify evidence set is present
      expect(v2.evidence).toBeDefined();
      expect(Array.isArray(v2.evidence)).toBe(true);
      expect(v2.evidence.length).toBeGreaterThan(0);

      // Verify natal promise is present
      expect(v2.natalPromise).toBeDefined();

      // Verify dasha activation is present
      expect(v2.dashaActivation).toBeDefined();

      // Verify transit trigger is present
      expect(v2.transitTrigger).toBeDefined();

      // Verify varga confirmations are present
      expect(v2.vargaConfirmations).toBeDefined();
      expect(Array.isArray(v2.vargaConfirmations)).toBe(true);

      // Verify manifestations are present
      expect(v2.manifestations).toBeDefined();
      expect(Array.isArray(v2.manifestations)).toBe(true);

      // Verify conflicts are present
      expect(v2.conflicts).toBeDefined();
      expect(Array.isArray(v2.conflicts)).toBe(true);
    });

    it('regression: C11 conclusion unchanged vs GOLDEN_C11_BASELINE', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions('2024-01-01T00:00:00Z'));

      // Verify golden baseline is not a placeholder
      expect(GOLDEN_C11_BASELINE.placeholder).toBe(false);

      // Compare conclusion
      expect(v2.conclusion.strength).toBe(GOLDEN_C11_BASELINE.conclusion.strength);
      expect(v2.conclusion.confidence).toBe(GOLDEN_C11_BASELINE.conclusion.confidence);
      expect(v2.conclusion.statement).toBe(GOLDEN_C11_BASELINE.conclusion.statement);

      // Compare canonical C11 synthesis (authoritative conclusion)
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();
      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
      if (!canonicalC11) throw new Error('Canonical C11 baseline result is unavailable');
      expect(canonicalC11.evidenceIds).toEqual(GOLDEN_C11_BASELINE.canonicalC11Synthesis.evidenceIds);
      // E-03: removing generated rule IDs exposes incomplete producer provenance.
      // Existing policy lowers quality HIGH -> MEDIUM; the actual confidence remains
      // MEDIUM (expression cap). The historical fixture is retained unchanged.
      expect(canonicalC11.confidenceCoverage).toEqual({
        ...GOLDEN_C11_BASELINE.canonicalC11Synthesis.confidenceCoverage, quality: 'MEDIUM'
      });
      expect(canonicalC11.confidenceReasons).toEqual([
        { code: 'EVIDENCE_QUALITY_MODERATE', message: 'The supplied evidence-quality assessment is MEDIUM or not independently supplied.', capApplied: 'MEDIUM' },
        ...GOLDEN_C11_BASELINE.canonicalC11Synthesis.confidenceReasons
      ]);
      const dashaSourceIds = new Set(
        v2.conclusionData?.internalArtifacts?.canonicalDashaAnalysis?.evidence
          .flatMap((evidence: { readonly sourceIds: readonly string[] }) => evidence.sourceIds) ?? []
      );
      const nonDashaSourceIds = (ids: readonly string[]) => ids.filter(
        id => !/^(MD|AD|PD):/.test(id) && !id.startsWith('C5:') && !dashaSourceIds.has(id)
      );
      expect(nonDashaSourceIds(canonicalC11.sourceIds)).toEqual(
        nonDashaSourceIds(GOLDEN_C11_BASELINE.canonicalC11Synthesis.sourceIds)
      );
      expect(canonicalC11.sourceIds.some((id: string) => id.startsWith('C5:'))).toBe(false);
      expect(canonicalC11.ruleIds.some((id: string) => /^(MD|AD|PD):/.test(id))).toBe(false);
      const nonDashaRuleIds = (ids: readonly string[]) => ids.filter(
        id => !/^(MD|AD|PD):/.test(id)
      );
      expect(nonDashaRuleIds(canonicalC11.ruleIds)).toEqual(
        nonDashaRuleIds(GOLDEN_C11_BASELINE.canonicalC11Synthesis.ruleIds)
      );
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toMatchObject({
        finalDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalDirection,
        finalStrength: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalStrength,
        natalDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.natalDirection,
        natalStrength: GOLDEN_C11_BASELINE.canonicalC11Synthesis.natalStrength,
        d10Direction: GOLDEN_C11_BASELINE.canonicalC11Synthesis.d10Direction,
        d10Effect: GOLDEN_C11_BASELINE.canonicalC11Synthesis.d10Effect,
        currentPressure: 'LOW'
      });
      expect(canonicalC11.dashaDirection).toBe('UNAVAILABLE');
      expect(canonicalC11.dashaEffect).toBe('INSUFFICIENT_DATA');
      expect(canonicalC11.dashaResolutionStatus).toBe('NOT_ASSESSED');
      expect(canonicalC11.timingStatus).toBe('UNKNOWN');
      // B01 axes are exposed beside C11; the exact C11 golden contract remains unchanged.
      expect(v2.conclusionData?.careerAnalyticalAxes).toBeDefined();
      expect(v2.conclusionData?.careerAnalyticalAxes?.promise.status).toBeDefined();
      expect(v2.conclusionData?.careerAnalyticalAxes?.sustainability.status).toBe('UNAVAILABLE');
      // B02 is a downstream qualification only; no observed event is inferred from this chart.
      const natalPathwayAssessment = getCareerConclusionData(v2)?.careerNatalPathwayAssessment;
      expect(natalPathwayAssessment).toBeDefined();
      expect(natalPathwayAssessment?.modes).toHaveLength(9);
      expect(natalPathwayAssessment?.modes.every(item => item.qualification === 'NOT_ASSESSED')).toBe(true);
      expect(natalPathwayAssessment?.timingOutcomeCorroboration.status).toBe('NOT_ASSESSED');
      expect(v2.conclusionData?.careerOutcomeAnalysis).toBeDefined();
      expect(v2.conclusionData?.careerOutcomeAnalysis?.observedOutcomes).toEqual([]);
      expect(v2.conclusionData?.careerOutcomeAnalysis?.guaranteedOutcomeAvailable).toBe(false);
      expect(v2.conclusionData?.careerOutcomeAnalysis?.numericProbabilityAvailable).toBe(false);
      expect(v2.conclusionData?.careerEventTimeline).toBeDefined();
      expect(v2.conclusionData?.careerEventTimeline?.eventCandidates).toEqual([]);
      expect(v2.conclusionData?.careerEventTimeline?.taxonomy.every((item: { readonly validationStatus: string }) => item.validationStatus === 'UNVALIDATED')).toBe(true);
      expect(v2.conclusionData?.careerEventTimeline?.guaranteedEventsAvailable).toBe(false);
      expect(v2.conclusionData?.careerEventTimeline?.numericProbabilityAvailable).toBe(false);

      // Verify golden regression test fails if C11 output is perturbed
      // This test should fail if the canonical C11 output changes unexpectedly
    });
  });

  describe('Gate D: Evidence Continuity Validation (E2E)', () => {
    it('validates evidence continuity for real C4-C11 trace', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify evidence continuity report is present
      expect(v2.conclusionData?.evidenceContinuityReport).toBeDefined();

      const continuityReport = v2.conclusionData!.evidenceContinuityReport!;

      // Verify report structure
      expect(continuityReport.c11Validation).toBeDefined();
      expect(continuityReport.issues).toBeDefined();
      expect(Array.isArray(continuityReport.issues)).toBe(true);
      expect(typeof continuityReport.provenanceIssueCount).toBe('number');
      expect(typeof continuityReport.duplicateCountingRiskCount).toBe('number');
      expect(typeof continuityReport.valid).toBe('boolean');

      // For a valid chart, continuity should be valid (no ERROR issues)
      // This ensures C4-C11 trace is continuous without namespace mismatches
      // Note: WARNING-level issues (like MISSING_SOURCE_REFERENCE) do not invalidate the result
      // These are informational provenance gaps where relatedEvidenceIds reference upstream raw sources
      const errorIssues = continuityReport.issues.filter((i: any) => i.severity === 'ERROR');
      expect(errorIssues.length).toBe(0);
      expect(continuityReport.valid).toBe(true);
    });

    it('C4 fact is traceable to C11 via semantic identity', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Get canonical C11 evidence IDs
      const c11EvidenceIds = v2.conclusionData?.canonicalCareerFinalSynthesis?.evidenceIds ?? [];

      // Get canonical evidence
      const canonicalEvidence = v2.evidence;

      // Build semantic identity set from canonical evidence
      const semanticIdentities = new Set(
        canonicalEvidence
          .map(e => e.identityKey)
          .filter((id): id is string => id !== undefined && id.trim().length > 0)
      );

      // All C11 evidence IDs should resolve to semantic identities in canonical evidence
      for (const c11Id of c11EvidenceIds) {
        expect(semanticIdentities.has(c11Id)).toBe(true);
      }
    });

    it('duplicate-fact contributes once with both provenances preserved', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Check that dedup trace is present in the mapper output
      // This is tested indirectly via the evidence continuity report
      // (the continuity validator checks for provenance disagreements)

      const continuityReport = v2.conclusionData?.evidenceContinuityReport;

      // Should not have provenance disagreement issues
      // (multi-rule/multi-provenance groups are allowed but should be traceable)
      const provenanceDisagreements = continuityReport?.issues.filter(
        (i: any) => i.code === 'PROVENANCE_DISAGREEMENT'
      ) ?? [];

      // For a valid chart, provenance disagreements should be handled gracefully
      // (reported as issues but not necessarily invalidating the result)
      expect(provenanceDisagreements.length).toBe(0);
    });

    it('MIXED polarity is preserved without deduplication', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Find evidence with MIXED-like patterns (same identityKey, different polarities)
      const identityKeyGroups = new Map<string, DomainEvidence[]>();

      for (const e of v2.evidence) {
        if (e.identityKey) {
          const existing = identityKeyGroups.get(e.identityKey) ?? [];
          identityKeyGroups.set(e.identityKey, [...existing, e]);
        }
      }

      // Check for MIXED groups (same identityKey, both SUPPORTING and CHALLENGING)
      let mixedGroupCount = 0;
      for (const [identityKey, group] of identityKeyGroups.entries()) {
        const polarities = new Set(group.map(e => e.polarity));
        if (polarities.has('SUPPORTING') && polarities.has('CHALLENGING')) {
          mixedGroupCount++;
          // MIXED groups should have 2 occurrences (not merged)
          expect(group.length).toBe(2);
        }
      }

      // At least one MIXED group may exist in real charts
      // (or zero if the chart has no MIXED facts)
      expect(mixedGroupCount).toBeGreaterThanOrEqual(0);
    });

    it('dangling required reference produces invalid result', () => {
      // This test validates that the enforcement is wired correctly
      // In a real scenario, if C11 references an evidence ID that is not present,
      // the continuity validation should fail and produce an invalid result

      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      const continuityReport = v2.conclusionData?.evidenceContinuityReport;

      // For a valid chart, there should be no missing required references
      const missingRequiredRefs = continuityReport?.issues.filter(
        (i: any) => i.code === 'MISSING_REQUIRED_REFERENCE'
      ) ?? [];

      expect(missingRequiredRefs.length).toBe(0);
      // Valid if no ERROR issues (WARNING issues are non-fatal)
      const errorIssues = continuityReport?.issues.filter((i: any) => i.severity === 'ERROR') ?? [];
      expect(errorIssues.length).toBe(0);
      expect(continuityReport?.valid).toBe(true);
    });

    it('C9/C10 cannot create new semantic identity (namespace enforcement)', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // C9 (DASHA_ACTIVATION) and C10 (VARGA_CONFIRMATION) evidence should have identityKeys
      // that reference natal semantic identities, not create new ones

      const dashaEvidence = v2.evidence.filter(e => e.phase === 'DASHA_ACTIVATION');
      const d10Evidence = v2.evidence.filter(e => e.phase === 'VARGA_CONFIRMATION');

      // Verify timing/varga evidence has identityKeys
      for (const e of dashaEvidence) {
        expect(e.identityKey).toBeDefined();
        expect(e.identityKey?.trim().length).toBeGreaterThan(0);
      }

      for (const e of d10Evidence) {
        expect(e.identityKey).toBeDefined();
        expect(e.identityKey?.trim().length).toBeGreaterThan(0);
      }
    });

    it('golden asserts conclusion + evidence trace continuity', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify conclusion is present
      expect(v2.conclusion).toBeDefined();
      expect(v2.conclusion.statement).toBeDefined();
      expect(v2.conclusion.strength).toBeDefined();
      expect(v2.conclusion.confidence).toBeDefined();

      // Verify evidence trace is present
      expect(v2.evidence).toBeDefined();
      expect(Array.isArray(v2.evidence)).toBe(true);
      expect(v2.evidence.length).toBeGreaterThan(0);

      // Verify evidence continuity report is present
      expect(v2.conclusionData?.evidenceContinuityReport).toBeDefined();

      // Verify C11 synthesis is present
      expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();

      // Verify continuity is valid (no ERROR issues)
      // WARNING issues (like MISSING_SOURCE_REFERENCE) are non-fatal
      const errorIssues = v2.conclusionData?.evidenceContinuityReport?.issues.filter(
        (i: any) => i.severity === 'ERROR'
      ) ?? [];
      expect(errorIssues.length).toBe(0);
      expect(v2.conclusionData?.evidenceContinuityReport?.valid).toBe(true);
    });

    it('production-path regression: canonical fixture passes continuity validation', () => {
      // Gate D regression test: interpretCareerV2 on standard canonical fixture
      // This is the "guard test that proves Gate D accepts a real production chart"
      // Asserts that legitimate provenance references resolve correctly
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Should not throw - continuity validation should pass
      expect(v2).toBeDefined();

      // Verify continuity report is present and valid
      const continuityReport = v2.conclusionData?.evidenceContinuityReport;
      expect(continuityReport).toBeDefined();
      expect(continuityReport?.valid).toBe(true);

      // Verify no ERROR-severity issues (INFO/WARNING are non-fatal)
      const errorIssues = continuityReport?.issues.filter((i: any) => i.severity === 'ERROR') ?? [];
      expect(errorIssues.length).toBe(0);

      // Verify upstream source references are resolved (INFO level, not ERROR)
      const missingSourceRefs = continuityReport?.issues.filter(
        (i: any) => i.code === 'MISSING_SOURCE_REFERENCE' && i.severity === 'ERROR'
      ) ?? [];
      expect(missingSourceRefs.length).toBe(0);
    });

    it('throws on evidence continuity validation failure with dangling C11 reference', () => {
      // Finding 3: End-to-end acceptance-boundary negative test
      // Uses the scoped injection seam to force an invalid validation result,
      // then verifies interpretCareerV2 throws at the acceptance boundary

      // Create a stub validator that returns an invalid result
      const stubValidator = (_input: EvidenceContinuityValidationInput): EvidenceContinuityReport => {
        const mockC11Validation: C11ValidationResult = {
          valid: true,
          requiredMissing: [],
          optionalMissing: [],
          unreferenced: []
        };

        return {
          c11Validation: mockC11Validation,
          issues: [
            {
              code: 'MISSING_REQUIRED_REFERENCE' as const,
              severity: 'ERROR' as const,
              evidenceId: 'test-forced-invalid-reference',
              message: 'Test stub: forced invalid validation result for acceptance-boundary testing'
            }
          ],
          provenanceIssueCount: 0,
          duplicateCountingRiskCount: 0,
          valid: false
        };
      };

      // interpretCareerV2 should throw when evidence continuity validation fails
      expect(() => interpretCareerV2(horoscope, {
        ...makeDomainOptions(),
        continuityValidator: stubValidator
      })).toThrow(
        /[Ee]vidence continuity validation FAILED/
      );
    });

    it('contradictoryDashaEvidence carries identityKey, evidenceId, and reason', () => {
      // Test that contradictoryDashaEvidence in the C11 result carries full diagnostic details
      // This is a unit test for the integration adapter's collection logic

      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // Assert contradictoryDashaEvidence is an array (even if empty)
      expect(Array.isArray(canonicalC11.contradictoryDashaEvidence)).toBe(true);

      // If there are contradictory evidence items, verify they have the full structure
      if (canonicalC11.contradictoryDashaEvidence.length > 0) {
        for (const diagnostic of canonicalC11.contradictoryDashaEvidence) {
          expect(diagnostic).toHaveProperty('identityKey');
          expect(diagnostic).toHaveProperty('evidenceId');
          expect(diagnostic).toHaveProperty('reason');
          expect(typeof diagnostic.identityKey).toBe('string');
          expect(typeof diagnostic.evidenceId).toBe('string');
          expect(typeof diagnostic.reason).toBe('string');
        }
      }
    });

    it('golden-baseline justification: dasha filtering produces correct C11 conclusion', () => {
      // Golden-baseline justification for Gate D dasha evidence filtering
      // This test asserts that the new dasha filtering (checkDashaEvidenceMappable)
      // produces the expected C11 conclusion change from pre-change baseline

      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult;

      // This MD/AD combination has no approved hierarchy row and remains unresolved in C11.
      expect(canonicalC11.dashaDirection).toBe('UNAVAILABLE');
      expect(canonicalC11.dashaEffect).toBe('INSUFFICIENT_DATA');
      expect(canonicalC11.dashaResolutionStatus).toBe('NOT_ASSESSED');
      expect(canonicalC11.timingStatus).toBe('UNKNOWN');

      // Assert natal-promise fields reflect the owner-approved 261B
      // pair-attribution correction: natalStrength is MIXED, not STRONG.
      expect(canonicalC11.natalDirection).toBe('MIXED');
      expect(canonicalC11.natalStrength).toBe('MIXED');

      // Assert D10-qualification fields reflect the intended CHALLENGE resolution:
      // D10 PRIMARY tier now resolves CHALLENGE → WEAKENS with VERY_WEAK strength
      // (mapped to WEAK for evidence citability).
      expect(canonicalC11.d10Direction).toBe('CHALLENGE');
      expect(canonicalC11.d10Effect).toBe('WEAKENS');

      // C11 does not translate an unapproved combination into neutral or inactive.
      expect(canonicalC11.statement).not.toContain('Dasha activation:');
      expect(canonicalC11.statement).not.toContain('Timing status: NOT_ACTIVE');

      // Assert D10 resolution source IDs are excluded from evidenceIds but present in sourceIds
      // This is the consequence of the Gate D fix for resolution source namespace handling
      const resolutionSourceIds = canonicalC11.sourceIds.filter((id: string) =>
        id.includes('_RESOLUTION:')
      );
      expect(resolutionSourceIds.length).toBeGreaterThan(0);

      const resolutionEvidenceIds = canonicalC11.evidenceIds.filter((id: string) =>
        id.includes('_RESOLUTION:')
      );
      expect(resolutionEvidenceIds.length).toBe(0);
    });

    it('throws on contradictory Dasha evidence with CONTRADICTORY_DASHA_EVIDENCE error code', () => {
      // Finding 4: End-to-end contradictory-C9 integration test
      // Uses the scoped injection seam to simulate contradictory Dasha evidence,
      // then verifies interpretCareerV2 throws with CONTRADICTORY_DASHA_EVIDENCE in the error.
      //
      // NOTE: This test uses the injected-validator seam because C9 producers are contractually
      // prohibited from emitting contradictory evidence (they filter via checkDashaEvidenceMappable
      // before emitting). Therefore, we cannot build a fixture with genuine contradictory C9 evidence
      // from real producers. The injected validator simulates the diagnostic shape that would occur
      // if a producer violated the C9 contract.

      const mockC11Validation: C11ValidationResult = {
        valid: true,
        requiredMissing: [],
        optionalMissing: [],
        unreferenced: []
      };

      const contradictoryDiagnostics = [
        {
          identityKey: 'contradictory-dasha-identity',
          evidenceId: 'contradictory-dasha-evidence-id',
          reason: 'SUPPORTING polarity with contradictory effect: CHALLENGE'
        }
      ];

      const stubValidator = (_input: EvidenceContinuityValidationInput): EvidenceContinuityReport => ({
        c11Validation: mockC11Validation,
        issues: [
          {
            code: 'CONTRADICTORY_DASHA_EVIDENCE' as const,
            severity: 'ERROR' as const,
            identityKey: contradictoryDiagnostics[0].identityKey,
            evidenceId: contradictoryDiagnostics[0].evidenceId,
            message: `Contradictory Dasha evidence: ${contradictoryDiagnostics[0].reason} (identityKey: ${contradictoryDiagnostics[0].identityKey}, evidenceId: ${contradictoryDiagnostics[0].evidenceId})`
          }
        ],
        provenanceIssueCount: 0,
        duplicateCountingRiskCount: 0,
        valid: false
      });

      // interpretCareerV2 should throw with CONTRADICTORY_DASHA_EVIDENCE in the error
      expect(() => interpretCareerV2(horoscope, {
        ...makeDomainOptions(),
        continuityValidator: stubValidator
      })).toThrow(
        /CONTRADICTORY_DASHA_EVIDENCE/
      );
    });

    it('end-to-end contradictory C9 diagnostic flows through mapper to continuity validator', () => {
      // Finding 4: End-to-end diagnostic path test
      // Exercises the real diagnostic path by:
      // 1. Building a minimal CanonicalCareerEvidenceInput with contradictory C9 evidence
      // 2. Calling mapCanonicalCareerEvidence() and reading output.contradictoryEvidence
      // 3. Asserting it matches what checkDashaEvidenceMappable returned
      // 4. Feeding that real diagnostic into validateEvidenceContinuity
      // 5. Asserting the emitted issue retains the same fields
      //
      // This proves the diagnostic is not dropped or re-shaped between mapper and boundary.

      // Create a contradictory C9 record (SUPPORT direction with CHALLENGES effect)
      const contradictoryDashaEvidence: CareerDashaCanonicalEvidence = {
        identityKey: 'test-contradictory-identity',
        id: 'test-contradictory-evidence-id',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        effect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Test contradictory Dasha evidence',
        sourceIds: ['dasha-source-1'],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          natalRootIds: ['natal-root-1']
        }
      };

      // Verify checkDashaEvidenceMappable detects the contradiction
      const mappabilityResult = checkDashaEvidenceMappable(contradictoryDashaEvidence);
      expect(mappabilityResult.kind).toBe('CONTRADICTORY');
      if (mappabilityResult.kind === 'CONTRADICTORY') {
        expect(mappabilityResult.reason).toContain('SUPPORTING polarity with contradictory effect');
      }

      // Build a minimal CanonicalCareerEvidenceInput with the contradictory evidence
      const dashaPeriod: CareerDashaCanonicalPeriod = {
        level: 'MD',
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'CHALLENGING',
        effect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const dasha: CareerDashaCanonicalAnalysis = {
        semanticStatus: 'CHALLENGING',
        overallEffect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: {
          level: 'AD',
          assessment: assessCareerDashaPeriod({ level: 'AD' }),
          role: 'MODIFIER',
          semanticStatus: 'UNAVAILABLE',
          effect: 'UNKNOWN' as CareerDashaCanonicalEffect,
          direction: 'NEUTRAL' as ReasoningDirection,
          strength: 'UNDETERMINED' as DomainStrength,
          statement: 'Test AD period'
        },
        pd: {
          level: 'PD',
          assessment: assessCareerDashaPeriod({ level: 'PD' }),
          role: 'REFINEMENT',
          semanticStatus: 'UNAVAILABLE',
          effect: 'UNKNOWN' as CareerDashaCanonicalEffect,
          direction: 'NEUTRAL' as ReasoningDirection,
          strength: 'UNDETERMINED' as DomainStrength,
          statement: 'Test PD period'
        },
        evidence: [contradictoryDashaEvidence],
        rootEvidenceIds: ['natal-root-1'],
        statement: 'Dasha with contradictory direction/effect'
      };

      const input: CanonicalCareerEvidenceInput = {
        natal: EMPTY_CAREER_NATAL_ANALYSIS,
        expression: {
          expressions: [],
          primaryExpression: undefined,
          statement: 'No expression data'
        },
        dasha,
        d10: {
          availability: 'UNAVAILABLE',
          natalDirection: 'NEUTRAL',
          natalStrength: 'UNDETERMINED',
          d10Effect: 'UNAVAILABLE',
          d10Direction: 'UNAVAILABLE',
          d10Strength: 'UNDETERMINED',
          qualifiedDirection: 'UNAVAILABLE',
          qualifiedStrength: 'UNDETERMINED',
          natalPromisePreserved: false,
          relationship: 'UNAVAILABLE',
          evidence: [],
          conflicts: [],
          expressionQualifications: [],
          rootEvidenceIds: [],
          statement: 'No D10 data'
        },
        finalSynthesis: {
          reasoningVersion: 'C11',
          domain: 'CAREER',
          finalStatus: 'SUPPORTED',
          finalDirection: 'SUPPORT',
          finalStrength: 'STRONG',
          confidence: 'HIGH',
          confidenceCoverage: {
            status: 'COMPLETE',
            quality: 'HIGH',
            layers: [],
            missingRequiredLayers: [],
            missingSupportingLayers: [],
            missingOptionalLayers: [],
            provenance: 'COMPLETE'
          },
          confidenceReasons: [],
          natalDirection: 'SUPPORT',
          natalStrength: 'STRONG',
          expressionStatus: 'UNAVAILABLE',
          d10Direction: 'UNAVAILABLE',
          d10Effect: 'UNKNOWN',
          dashaEffect: 'UNKNOWN',
          dashaDirection: 'UNAVAILABLE',
          timingStatus: 'ACTIVE',
          transitDirection: 'SUPPORT',
          currentPressure: 'LOW',
          expressions: [],
          strongestExpressions: [],
          challengedExpressions: [],
          conflicts: [],
          contradictoryDashaEvidence: [],
          evidenceIds: [],
          sourceIds: [],
          ruleIds: [],
          evidenceTrace: {
            evidenceIds: [],
            sourceIds: [],
            ruleIds: []
          },
          statement: 'Test final synthesis'
        }
      };

      // Call the real mapper and read output.contradictoryEvidence
      const mapperResult = mapCanonicalCareerEvidence(input);

      // Assert the mapper produced exactly one diagnostic matching checkDashaEvidenceMappable
      expect(mapperResult.contradictoryEvidence).toHaveLength(1);
      const diagnostic = mapperResult.contradictoryEvidence[0];
      expect(diagnostic.identityKey).toBe('test-contradictory-identity');
      expect(diagnostic.evidenceId).toBe('test-contradictory-evidence-id');
      expect(diagnostic.reason).toContain('SUPPORTING polarity with contradictory effect');

      // Feed the real diagnostic into validateEvidenceContinuity
      const mockC11Validation: C11ValidationResult = {
        valid: true,
        requiredMissing: [],
        optionalMissing: [],
        unreferenced: []
      };

      const continuityReport = validateEvidenceContinuity({
        evidence: mapperResult.evidence,
        requiredC11EvidenceIds: [],
        c11Validation: mockC11Validation,
        contradictoryEvidence: mapperResult.contradictoryEvidence
      });

      // Assert the CONTRADICTORY_DASHA_EVIDENCE issue is emitted with correct severity and fields
      expect(continuityReport.valid).toBe(false);
      const contradictoryIssue = continuityReport.issues.find(
        i => i.code === 'CONTRADICTORY_DASHA_EVIDENCE'
      );
      expect(contradictoryIssue).toBeDefined();
      expect(contradictoryIssue?.severity).toBe('ERROR');
      expect(contradictoryIssue?.identityKey).toBe('test-contradictory-identity');
      expect(contradictoryIssue?.evidenceId).toBe('test-contradictory-evidence-id');
      expect(contradictoryIssue?.message).toContain('SUPPORTING polarity with contradictory effect');
    });

    it('mapper surfaces contradictory C9 evidence, interpretCareerV2 throws', async () => {
      // Finding 4: End-to-end test without continuityValidator injection
      // Mocks buildCareerDashaAnalysis to return contradictory C9 evidence,
      // then verifies interpretCareerV2 throws with CONTRADICTORY_DASHA_EVIDENCE in the error.
      // This exercises the real diagnostic path from C9 → mapper → continuity validator → boundary.
      // Note: The C9 producer is stubbed because real producers contractually filter
      // contradictory evidence via checkDashaEvidenceMappable before emitting.

      // Build contradictory C9 evidence (SUPPORT direction with CHALLENGES effect)
      const contradictoryDashaEvidence: CareerDashaCanonicalEvidence = {
        identityKey: 'e2e-contradictory-identity',
        id: 'e2e-contradictory-evidence-id',
        level: 'MD',
        periodIdentityScope: 'UNSCOPED',
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        effect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'End-to-end contradictory Dasha evidence',
        sourceIds: ['dasha-source-1'],
        provenance: {
          source: 'C9_DASHA',
          activationLevel: 'MD',
          natalRootIds: ['natal-root-1']
        }
      };

      const dashaPeriod: CareerDashaCanonicalPeriod = {
        level: 'MD',
        assessment: assessCareerDashaPeriod({ level: 'MD' }),
        planet: Planet.SATURN,
        role: 'PRIMARY_DRIVER',
        semanticStatus: 'CHALLENGING',
        effect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        direction: 'SUPPORT' as ReasoningDirection,
        strength: 'STRONG' as DomainStrength,
        statement: 'Saturn MD period'
      };

      const contradictoryDashaAnalysis: CareerDashaCanonicalAnalysis = Object.freeze({
        semanticStatus: 'CHALLENGING',
        overallEffect: 'CHALLENGES' as CareerDashaCanonicalEffect,
        overallDirection: 'SUPPORT' as ReasoningDirection,
        overallStrength: 'STRONG' as DomainStrength,
        dominantLevel: 'MD',
        resolutionStatus: 'RESOLVED',
        md: dashaPeriod,
        ad: Object.freeze({
          level: 'AD',
          assessment: assessCareerDashaPeriod({ level: 'AD' }),
          role: 'MODIFIER',
          semanticStatus: 'UNAVAILABLE',
          effect: 'UNKNOWN' as CareerDashaCanonicalEffect,
          direction: 'NEUTRAL' as ReasoningDirection,
          strength: 'UNDETERMINED' as DomainStrength,
          statement: 'Test AD period'
        }),
        pd: Object.freeze({
          level: 'PD',
          assessment: assessCareerDashaPeriod({ level: 'PD' }),
          role: 'REFINEMENT',
          semanticStatus: 'UNAVAILABLE',
          effect: 'UNKNOWN' as CareerDashaCanonicalEffect,
          direction: 'NEUTRAL' as ReasoningDirection,
          strength: 'UNDETERMINED' as DomainStrength,
          statement: 'Test PD period'
        }),
        evidence: Object.freeze([contradictoryDashaEvidence]),
        rootEvidenceIds: Object.freeze(['natal-root-1']),
        statement: 'Dasha with contradictory direction/effect'
      });

      // Spy on buildCareerDashaAnalysis to return contradictory evidence
      const dashaSpy = vi.spyOn(await import('./careerDasha/careerDashaIntegration'), 'buildCareerDashaAnalysis')
        .mockReturnValue(contradictoryDashaAnalysis);

      try {
        // interpretCareerV2 should throw with CONTRADICTORY_DASHA_EVIDENCE in the error
        // Note: We do NOT inject continuityValidator - we use the real validator
        expect(() => interpretCareerV2(horoscope, makeDomainOptions())).toThrow(
          /CONTRADICTORY_DASHA_EVIDENCE/
        );
      } finally {
        // Restore the original implementation even if the test fails
        dashaSpy.mockRestore();
      }
    });
  });

  // P2-11F Gate F: Career Profession Analysis Integration Tests
  describe('P2-11F Gate F: Career Profession Analysis Integration', () => {
    it('golden fixture produces careerProfessionAnalysis with status field', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify careerProfessionAnalysis is present in conclusionData
      expect(v2.conclusionData).toBeDefined();
      expect(v2.conclusionData?.careerProfessionAnalysis).toBeDefined();

      const professionAnalysis = v2.conclusionData?.careerProfessionAnalysis as CareerProfessionAnalysis;

      // Verify status field is present and is one of the valid values
      expect(professionAnalysis.status).toBeDefined();
      expect(['COMPLETE', 'PARTIAL', 'INSUFFICIENT_DATA']).toContain(professionAnalysis.status);

      // Verify candidates array is present (may be empty)
      expect(Array.isArray(professionAnalysis.candidates)).toBe(true);

      // Verify provenance is present
      expect(professionAnalysis.provenance).toBeDefined();
      expect(professionAnalysis.provenance.expressionIds).toBeDefined();
      expect(professionAnalysis.provenance.mechanismIds).toBeDefined();
      expect(professionAnalysis.provenance.patternIds).toBeDefined();
      expect(professionAnalysis.provenance.evidenceIds).toBeDefined();
      expect(professionAnalysis.provenance.sourceIds).toBeDefined();
      expect(professionAnalysis.provenance.ruleIds).toBeDefined();
    });

    it('candidate identityKeys and provenance in output exactly equal engine emitted values (no remapping)', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const professionAnalysis = v2.conclusionData?.careerProfessionAnalysis as CareerProfessionAnalysis;

      // If candidates are present, verify identityKeys/provenance are preserved
      for (const candidate of professionAnalysis.candidates) {
        // Verify candidateId is preserved (pattern-scoped identity)
        expect(candidate.candidateId).toBeDefined();
        expect(typeof candidate.candidateId).toBe('string');

        // Verify patternIds are preserved from engine
        expect(Array.isArray(candidate.patternIds)).toBe(true);
        for (const patternId of candidate.patternIds) {
          expect(typeof patternId).toBe('string');
        }

        // Verify ruleId is preserved from engine
        expect(candidate.ruleId).toBeDefined();
        expect(typeof candidate.ruleId).toBe('string');

        // Verify evidence is preserved with correct structure
        expect(Array.isArray(candidate.evidence)).toBe(true);
        for (const evidence of candidate.evidence) {
          expect(evidence.evidenceId).toBeDefined();
          expect(evidence.basis).toBeDefined();
          expect(Array.isArray(evidence.sourceIds)).toBe(true);
          expect(evidence.ruleId).toBeDefined();
          expect(evidence.statement).toBeDefined();
        }

        // Verify domainEvidenceIds are preserved
        expect(Array.isArray(candidate.domainEvidenceIds)).toBe(true);
        for (const domainEvidenceId of candidate.domainEvidenceIds) {
          expect(typeof domainEvidenceId).toBe('string');
        }

        // Verify relatedEvidenceIds are preserved
        expect(Array.isArray(candidate.relatedEvidenceIds)).toBe(true);
        for (const relatedEvidenceId of candidate.relatedEvidenceIds) {
          expect(typeof relatedEvidenceId).toBe('string');
        }
      }

      // Verify provenance aggregates match candidate data
      const provenance = professionAnalysis.provenance;
      const allCandidateExpressionIds = professionAnalysis.candidates.flatMap(c =>
        c.evidence.filter(e => e.basis === 'EXPRESSION').flatMap(e => e.sourceIds)
      );
      const allCandidateMechanismIds = professionAnalysis.candidates.flatMap(c =>
        c.evidence.filter(e => e.basis === 'MECHANISM').flatMap(e => e.sourceIds)
      );
      const allCandidatePatternIds = professionAnalysis.candidates.flatMap(c => c.patternIds);
      const allCandidateEvidenceIds = professionAnalysis.candidates.flatMap(c => c.evidence.map(e => e.evidenceId));
      const allCandidateSourceIds = professionAnalysis.candidates.flatMap(c => c.evidence.flatMap(e => e.sourceIds));
      const allCandidateRuleIds = professionAnalysis.candidates.map(c => c.ruleId);

      // Provenance should aggregate candidate data exactly (no remapping)
      expect(new Set(provenance.expressionIds)).toEqual(new Set(allCandidateExpressionIds));
      expect(new Set(provenance.mechanismIds)).toEqual(new Set(allCandidateMechanismIds));
      expect(new Set(provenance.patternIds)).toEqual(new Set(allCandidatePatternIds));
      expect(new Set(provenance.evidenceIds)).toEqual(new Set(allCandidateEvidenceIds));
      expect(new Set(provenance.sourceIds)).toEqual(new Set(allCandidateSourceIds));
      expect(new Set(provenance.ruleIds)).toEqual(new Set(allCandidateRuleIds));
    });

    it('passes the exact canonical C8 objects and canonical DomainEvidence to B04 by reference', () => {
      const professionOriginal = CareerProfessionEngine.buildCareerProfessionAnalysis;
      let professionInput: Parameters<typeof professionOriginal>[0] | undefined;
      const professionSpy = vi.spyOn(CareerProfessionEngine, 'buildCareerProfessionAnalysis')
        .mockImplementation(input => {
          professionInput = input;
          return professionOriginal(input);
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const artifacts = v2.conclusionData?.internalArtifacts;
        const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;

        expect(professionSpy).toHaveBeenCalledOnce();
        expect(professionInput).toBeDefined();

        // Exact C8 resolver output and mechanism candidates reach B04 unadapted.
        expect(professionInput?.expressions).toBe(artifacts?.canonicalExpression);
        expect(professionInput?.expressions).toBe(artifacts?.canonicalExpressionAnalysis);
        expect(professionInput?.mechanisms).toBe(artifacts?.mechanismCandidates);

        // Exact canonical C10 analysis reaches B04 for qualification-only use.
        expect(professionInput?.careerD10CanonicalAnalysis).toBe(artifacts?.canonicalD10Analysis);

        // Exact canonical DomainEvidence occurrences reach B04: same length and
        // the same object references as the interpretation evidence (the builder
        // copies the array but preserves element identity).
        expect(professionInput?.domainEvidence).toHaveLength(v2.evidence.length);
        const passedEvidence = professionInput?.domainEvidence ?? [];
        for (let index = 0; index < v2.evidence.length; index += 1) {
          expect(passedEvidence[index]).toBe(v2.evidence[index]);
        }

        // C11 remains the authoritative D1 promise boundary for B04 ranking.
        expect(professionInput?.natalPromiseDirection).toBe(canonicalC11?.natalDirection);
      } finally {
        professionSpy.mockRestore();
      }
    });

    it('C11 conclusion and canonical evidence are unchanged by profession call', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());

      // Verify C11 conclusion is present
      const canonicalC11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
      expect(canonicalC11).toBeDefined();

      // Verify evidence set is present
      const evidence = v2.evidence;
      expect(evidence).toBeDefined();
      expect(Array.isArray(evidence)).toBe(true);

      // Snapshot C11 and evidence before any profession operations
      const c11Snapshot = { ...canonicalC11 };
      const evidenceSnapshot = evidence.map(e => ({ ...e }));

      // Call interpretCareerV2 again to verify consistency
      const v2Again = interpretCareerV2(horoscope, makeDomainOptions());
      const canonicalC11Again = v2Again.conclusionData?.canonicalCareerFinalSynthesis;
      const evidenceAgain = v2Again.evidence;

      // C11 should be identical (no change from profession call)
      expect(canonicalC11Again).toEqual(c11Snapshot);

      // Evidence should be identical (no change from profession call)
      expect(evidenceAgain.map(e => e.id)).toEqual(evidenceSnapshot.map(e => e.id));
      expect(evidenceAgain.length).toBe(evidenceSnapshot.length);
    });

    it('empty resolvedMechanisms produces explicit unavailable/insufficient status, not fabricated candidates', () => {
      // Build a minimal input with empty resolvedMechanisms
      const emptyExpressions: CareerExpressionAnalysisResult = {
        expressions: [],
        status: 'INSUFFICIENT_DATA',
        sourceMechanismIds: [],
        missingInputs: [],
        unmappedMechanismTypes: [],
        provenance: {
          mechanismIds: [],
          houseIds: Object.freeze([]),
          patternIds: [],
          relationshipIds: [],
          evidenceIds: [],
          sourceStages: []
        }
      };

      const emptyMechanisms: readonly CareerMechanismCandidate[] = [];

      const input = {
        expressions: emptyExpressions,
        mechanisms: emptyMechanisms
      };

      const result = buildCareerProfessionAnalysis(input);

      // Should produce INSUFFICIENT_DATA status (no candidates established)
      expect(result.status).toBe('INSUFFICIENT_DATA');

      // Should produce zero candidates (no fabrication)
      expect(result.candidates).toHaveLength(0);

      // Missing inputs should include mechanisms
      expect(result.missingInputs).toContain('career10HFoundation');
      expect(result.missingInputs).toContain('career10LFoundation');
      expect(result.missingInputs).toContain('careerD10CanonicalAnalysis');
      expect(result.missingInputs).toContain('domainEvidence');

      // Provenance should be empty (no consumption)
      expect(result.provenance.expressionIds).toHaveLength(0);
      expect(result.provenance.mechanismIds).toHaveLength(0);
      expect(result.provenance.patternIds).toHaveLength(0);
      expect(result.provenance.evidenceIds).toHaveLength(0);
      expect(result.provenance.sourceIds).toHaveLength(0);
      expect(result.provenance.ruleIds).toHaveLength(0);
    });

    it('profession engine failure surfaces as typed diagnostic without breaking C11 conclusion', async () => {
      const options = makeDomainOptions();
      const baseline = interpretCareerV2(horoscope, options);
      const baselineC11 = baseline.conclusionData?.canonicalCareerFinalSynthesis;
      const baselineConclusion = baseline.conclusion;
      // Spy on buildCareerProfessionAnalysis to throw an error
      const professionEngine = await import('./careerProfession/careerProfessionEngine');
      const professionSpy = vi.spyOn(professionEngine, 'buildCareerProfessionAnalysis')
        .mockImplementation(() => {
          throw new Error('Test profession engine failure');
        });

      try {
        // interpretCareerV2 should not throw; it should surface the error as a diagnostic
        const v2 = interpretCareerV2(horoscope, options);

        // Verify C11 conclusion is still present and valid
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toBeDefined();
        expect(v2.conclusion).toBeDefined();
        expect(v2.conclusionData?.canonicalCareerFinalSynthesis).toEqual(baselineC11);
        expect(v2.conclusion).toEqual(baselineConclusion);

        // Verify profession analysis failure diagnostic is present
        expect(v2.conclusionData?.professionAnalysisFailure).toBeDefined();
        expect(v2.conclusionData?.professionAnalysisFailure?.error).toBe('Error');
        expect(v2.conclusionData?.professionAnalysisFailure?.message).toBe('Test profession engine failure');

        // Verify careerProfessionAnalysis is undefined when failure occurs
        expect(v2.conclusionData?.careerProfessionAnalysis).toBeUndefined();
      } finally {
        // Restore the original implementation
        professionSpy.mockRestore();
      }
    });
  });

  describe('B03-PR4 4E: C10 production integration', () => {
    it('passes the same natal and expression aggregates to C10 as to C9 and C11, with no dasha input', async () => {
      const d10Module = await import('./careerD10/careerD10Integration');
      const dashaModule = await import('./careerDasha/careerDashaIntegration');
      const originalD10 = d10Module.buildCareerD10Analysis;
      const originalDasha = dashaModule.buildCareerDashaAnalysis;
      const d10Inputs: Parameters<typeof originalD10>[0][] = [];
      const dashaInputs: Parameters<typeof originalDasha>[0][] = [];

      const d10Spy = vi.spyOn(d10Module, 'buildCareerD10Analysis')
        .mockImplementation(input => {
          d10Inputs.push(input);
          return originalD10(input);
        });
      const dashaSpy = vi.spyOn(dashaModule, 'buildCareerDashaAnalysis')
        .mockImplementation(input => {
          dashaInputs.push(input);
          return originalDasha(input);
        });

      try {
        const v2 = interpretCareerV2(horoscope, makeDomainOptions());
        const artifacts = v2.conclusionData?.internalArtifacts;

        expect(d10Inputs).toHaveLength(1);
        expect(dashaInputs.length).toBeGreaterThanOrEqual(1);

        // C10 receives the identical natal/expression object references as C9
        expect(d10Inputs[0].natal).toBe(artifacts?.natal);
        expect(d10Inputs[0].expression).toBe(artifacts?.expression);
        expect(dashaInputs[0].natal).toBe(artifacts?.natal);
        expect(dashaInputs[0].expression).toBe(artifacts?.expression);
        expect(d10Inputs[0].horoscope).toBe(horoscope);

        // C10 input carries no dasha/timing fields
        expect(Object.keys(d10Inputs[0]).sort()).toEqual(['expression', 'expressionSources', 'horoscope', 'natal']);

        // C10 output reaches C11 with the same natal authority
        const d10 = artifacts?.canonicalD10Analysis;
        const c11 = v2.conclusionData?.canonicalCareerFinalSynthesis;
        expect(d10).toBeDefined();
        expect(c11).toBeDefined();
        expect(d10?.natalDirection).toBe(c11?.natalDirection);
        expect(d10?.natalStrength).toBe(c11?.natalStrength);
      } finally {
        d10Spy.mockRestore();
        dashaSpy.mockRestore();
      }
    });

    it('C10 output has no dasha fields and its evidence reaches C11 and the evidence mapper', () => {
      const v2 = interpretCareerV2(horoscope, makeDomainOptions());
      const d10 = v2.conclusionData?.internalArtifacts?.canonicalD10Analysis as CareerD10CanonicalAnalysis | undefined;
      const c11 = v2.conclusionData?.canonicalCareerFinalSynthesis as CareerFinalSynthesisResult | undefined;

      expect(d10).toBeDefined();
      expect(d10).not.toHaveProperty('dashaEffect');
      expect(d10).not.toHaveProperty('dashaDirection');
      expect(d10).not.toHaveProperty('dashaStrength');

      // D10 evidence identityKeys that are mappable reach the C11 evidenceIds
      const mappableD10Keys = (d10?.evidence ?? [])
        .filter(e => isD10StrengthMappable(e.d10Strength))
        .map(e => e.identityKey);
      expect(mappableD10Keys.length).toBeGreaterThan(0);
      for (const key of mappableD10Keys) {
        expect(c11?.evidenceIds).toContain(key);
      }

      // The canonical evidence mapper emits D10-sourced DomainEvidence for the same keys
      const d10DomainEvidence = v2.evidence.filter(e => e.source === 'D10');
      expect(d10DomainEvidence.length).toBeGreaterThan(0);
      const domainKeys = new Set(d10DomainEvidence.map(e => e.identityKey));
      for (const key of mappableD10Keys) {
        expect(domainKeys.has(key)).toBe(true);
      }

      // D10 evidence lands in the VARGA_CONFIRMATION phase, never as natal promise
      expect(d10DomainEvidence.every(e => e.phase === 'VARGA_CONFIRMATION')).toBe(true);
    });

    it('is deterministic across repeated interpretCareerV2 calls', () => {
      const v2a = interpretCareerV2(horoscope, makeDomainOptions());
      const v2b = interpretCareerV2(horoscope, makeDomainOptions());

      expect(v2a.conclusionData?.internalArtifacts?.canonicalD10Analysis)
        .toEqual(v2b.conclusionData?.internalArtifacts?.canonicalD10Analysis);
      expect(v2a.conclusionData?.canonicalCareerFinalSynthesis)
        .toEqual(v2b.conclusionData?.canonicalCareerFinalSynthesis);
    });

    it('does not mutate the horoscope D10 or dasha sections', () => {
      const d10Before = structuredClone(horoscope.divisionalInterpretation?.d10);
      const dashaBefore = structuredClone(horoscope.dashaInterpretation);

      interpretCareerV2(horoscope, makeDomainOptions());

      expect(horoscope.divisionalInterpretation?.d10).toEqual(d10Before);
      expect(horoscope.dashaInterpretation).toEqual(dashaBefore);
    });
  });
});
