import { selectWealthViewModel } from '../wealthViewModel';
import { analyzeCareerNatalPathways } from '../../../domain/career/careerPathway/careerNatalPathwayEngine';
import { describe, it, expect } from 'vitest';
import type { BirthDetails, Horoscope } from '../../../types';
import { AyanamsaType, Planet, Sign } from '../../../types';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import {
  mapProductAnalysis,
  createAnalysisId,
  deriveProductAnalysisStatus,
  buildFailedProductAnalysis,
  mapD10Relationship,
  mapD2Relationship,
  mapSpeculativePropensity,
  sanitizeSpeculativePropensityDescription,
  mapMethodology,
  mapDashaPeriodOptions,
  mapConfidence,
  mapEvidenceItems,
  mapCanonicalCareerPeriods,
  projectCareerHierarchyEvidence,
  reconcileCareerHierarchyEvidence
} from '../productAnalysisMapper';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { listSelectableMdAdPeriods, encodePratyantardashaId } from '../../../core/analysis/selectedMdAdPeriod';
import { projectCareerDashaProduct } from '../../../domain/interpretation/domainTimingAdapter';
import { makeC9MapperFixtureRecord, mapC9FixtureEvidence } from '../../../test/fixtures/careerDashaMapperFixture';
import { ProductAnalysisService } from '../productAnalysisService';
import { runLifeAnalysisProduct } from '../../life-analysis/lifeAnalysisProductService';

describe('E-04D canonical career period unavailable projection', () => {
  const projectTiming = (timing: unknown) =>
    mapCanonicalCareerPeriods(timing as import('../../life-analysis/lifeAnalysisTypes').CareerTimingProduct);
  const baseTiming = {
    status: 'AVAILABLE' as const,
    mahadasha: {
      period: 'MD' as const,
      planet: Planet.JUPITER,
      periodId: 'DASHA:V1:MAHADASHA:JUPITER:2020-01-01T00:00:00.000Z:2036-01-01T00:00:00.000Z',
      effect: 'ACTIVATES' as const,
      direction: 'SUPPORT' as const,
      role: 'PRIMARY_DRIVER' as const,
      assessment: {
        level: 'MD' as const,
        completeness: 'FULL' as const,
        sourceCoverage: { relevance: 'FULL', condition: 'FULL', expression: 'FULL', linkage: 'FULL' },
        linkageFamilyCoverage: [],
        diagnostics: []
      },
      evidenceIds: [],
      canonicalEvidenceIds: ['C9-MD-1'],
      start: '2020-01-01T00:00:00.000Z',
      end: '2036-01-01T00:00:00.000Z',
      diagnostics: ['PARTIAL_CANONICAL_TIMING']
    }
  };

  it('preserves identity and maps missing direction to UNAVAILABLE', () => {
    const timing = { ...baseTiming, mahadasha: { ...baseTiming.mahadasha, direction: undefined } };
    const periods = projectTiming(timing);
    expect(periods).toHaveLength(1);
    expect(periods[0]).toMatchObject({
      periodId: baseTiming.mahadasha.periodId,
      level: 'MD',
      direction: 'UNAVAILABLE'
    });
  });

  it('preserves identity and maps missing role to UNAVAILABLE', () => {
    const timing = { ...baseTiming, mahadasha: { ...baseTiming.mahadasha, role: undefined } };
    const periods = projectTiming(timing);
    expect(periods).toHaveLength(1);
    expect(periods[0]).toMatchObject({
      periodId: baseTiming.mahadasha.periodId,
      role: 'UNAVAILABLE',
      assessment: baseTiming.mahadasha.assessment,
      diagnostics: baseTiming.mahadasha.diagnostics,
      level: 'MD'
    });
    expect(periods[0].canonicalRole).toBeUndefined();
    expect(periods[0].role).not.toBe('NEUTRAL');
  });

  it('maps missing assessment to an unavailable assessment state', () => {
    const timing = { ...baseTiming, mahadasha: { ...baseTiming.mahadasha, assessment: undefined } };
    const periods = projectTiming(timing);
    expect(periods).toHaveLength(1);
    expect(periods[0].assessment?.completeness).toBe('UNAVAILABLE');
  });

  it('preserves partial timing and diagnostics', () => {
    const periods = projectTiming(baseTiming);
    expect(periods[0]).toMatchObject({
      periodId: baseTiming.mahadasha.periodId,
      start: baseTiming.mahadasha.start,
      end: baseTiming.mahadasha.end,
      diagnostics: ['PARTIAL_CANONICAL_TIMING']
    });
  });

  it('separates canonical evidence IDs from verified occurrence IDs', () => {
    const timing = {
      ...baseTiming,
      mahadasha: { ...baseTiming.mahadasha, evidenceIds: ['C9-Occurrence-1'] }
    };
    const period = projectTiming(timing)[0];
    expect(period.canonicalEvidenceIds).toEqual(['C9-MD-1']);
    expect(period.evidenceOccurrenceIds).toEqual(['C9-Occurrence-1']);
  });
});
import { createUnavailableWealthFinancialDataSet, createUserReportedFinancialDatum, createConnectedFinancialDatum } from '../../../domain/wealth/wealthFinancialData';
import {
  createDomainInterpretation,
  createDomainEvidence,
  createNatalPromise,
  buildNormalizedCareerTiming,
  getCareerConclusionData
} from '../../../domain/interpretation';
import { interpretCareerV2 } from '../../../domain/career/CareerDomainInterpreterV2';
import type { ProductTemporalRelation } from '../productAnalysisTypes';
import { buildDashaInterpretationProduct } from '../../life-analysis/dasha/buildDashaInterpretationProduct';
import { selectDashaViewModel } from '../dashaViewModel';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import { createProductAnalysis } from './testHelpers';
import type { CareerDashaCanonicalAnalysis } from '../../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerDashaActivationEvidence } from '../../../domain/career/careerDasha/careerDashaActivationTypes';
import type { ProductDashaPeriod } from '../productAnalysisTypes';
import {
  selectCareer,
  selectWealth,
  selectDasha,
  selectReasoning,
  selectOverview,
  selectAllEvidence,
  selectEvidenceById,
  selectEvidenceByIds,
  selectDashaHierarchy,
  deriveOverallStatus
} from '../productAnalysisSelectors';
import type { ProductEvidence, ProductWarning } from '../productAnalysisTypes';
import type { LifeAnalysisViewModel } from '../../life-analysis/lifeAnalysisTypes';
import type { CareerProfessionAnalysis } from '../../../domain/career/careerProfession/careerProfessionTypes';
import type { CareerOutcomeAnalysis } from '../../../domain/career/careerOutcomeQualification/careerOutcomeTypes';
import { CanonicalCareerOrchestrator } from '../../../domain/career/orchestration/canonicalCareerOrchestrator';
import type { CareerOrchestrationPorts } from '../../../domain/career/orchestration/canonicalCareerContracts';
import type { CareerPattern } from '../../../domain/career/careerPattern/careerPatternTypes';

describe('Canonical ProductAnalysis Mapper & Selectors (P-UI-02)', () => {
  it('E-04D isolates invalid PD requests at the final ProductAnalysis boundary', async () => {
    const service = new ProductAnalysisService({ calculateHoroscope, runPipeline: runLifeAnalysisProduct });
    const run = await service.analyzeRun(CANONICAL_BIRTH_DETAILS, {
      asOf: new Date('2024-01-01T00:00:00Z'), includeAiExplanation: false
    });
    const report = run.snapshot.pipelineState?.temporalState?.dashaInterpretation;
    const md = report?.mahadashas.find((node, index) => index > 0 && node.periodId &&
      node.antardashas.filter(ad => ad.periodId && ad.pratyantardashas.length).length > 1);
    const ad = md?.antardashas[0];
    const foreign = md?.antardashas[1]?.pratyantardashas[0];
    const own = ad?.pratyantardashas[0];
    if (!md?.periodId || !ad?.periodId || !foreign?.periodId || !own) throw new Error('Expected real MD/AD/PD timeline');
    const wealthBaseline = await service.selectPeriodForRun(run.snapshot, md.periodId, ad.periodId, false);
    expect(wealthBaseline.selectedPeriod?.status).toBe('OK');
    if (wealthBaseline.selectedPeriod?.status !== 'OK') throw new Error('Expected valid MD/AD selection');
    const wrongParentAlias = encodePratyantardashaId(own.planet, own.start, own.end, foreign.parentPeriodId!);
    for (const rejectedId of [foreign.periodId, wrongParentAlias]) {
      const result = await service.selectPeriodForRun(run.snapshot, md.periodId, ad.periodId, false, rejectedId);
      expect(result.career).toEqual(run.analysis.career);
      expect(result.wealth).toEqual(run.analysis.wealth);
      expect(result.dasha.current).toEqual(run.analysis.dasha.current);
      expect(result.selectedPeriod?.status).toBe('OK');
      if (result.selectedPeriod?.status !== 'OK') throw new Error('Expected independently available Wealth');
      const selected = result.selectedPeriod.synthesis;
      expect(selected.career.canonicalDashaDiagnostic).toBe('INVALID_SELECTED_CAREER_PD');
      expect(selected.career.canonicalDashaProjection).toBeUndefined();
      expect(selected.career.expressions).toEqual([]);
      expect(selected.career.qualificationBasis).toBe('UNAVAILABLE');
      expect(selected.provenance.career.status).toBe('MISSING');
      expect(selected.qualificationStatus).toBe('UNAVAILABLE');
      expect(selected.provenance.wealth.status).toBe('PRESENT');
      expect(selected.wealth).toEqual(wealthBaseline.selectedPeriod.synthesis.wealth);
      expect(selected.period.rejectedPratyantardashaId).toBe(rejectedId);
      expect(selected.period.periodIdentity?.pratyantardasha).toBeUndefined();
      expect(selected.natalBaseline.career?.unchanged).toBe(true);
    }

    // Legacy-only replay: two children have the same resolver identity.
    // Strip producer IDs from a cloned report, not from the retained run.
    const state = run.snapshot.pipelineState!;
    const legacyReport = JSON.parse(JSON.stringify(report, (key, value) =>
      key === 'periodId' || key === 'parentPeriodId' || key === 'periodIdDiagnostics' ? undefined : value
    )) as NonNullable<typeof report>;
    const mdIndex = report!.mahadashas.indexOf(md);
    const legacyMd = legacyReport.mahadashas[mdIndex];
    const legacyAd = legacyMd.antardashas[0];
    const legacyPd = legacyAd.pratyantardashas[0];
    const ambiguousAd = { ...legacyAd, pratyantardashas: [...legacyAd.pratyantardashas, { ...legacyPd }] };
    const ambiguousMd = { ...legacyMd, antardashas: [ambiguousAd, ...legacyMd.antardashas.slice(1)] };
    const ambiguousReport = { ...legacyReport, mahadashas: legacyReport.mahadashas.map((node, i) => i === mdIndex ? ambiguousMd : node) };
    const replay = { ...run.snapshot, pipelineState: { ...state,
      temporalState: { ...state.temporalState!, dashaInterpretation: ambiguousReport }
    } };
    const options = listSelectableMdAdPeriods(ambiguousReport);
    const legacyMdOption = options.mahadashas.find(option => option.start === legacyMd.start && option.end === legacyMd.end)!;
    const legacyAdOption = options.antardashas.find(option => option.mahadashaId === legacyMdOption.id &&
      option.start === legacyAd.start && option.end === legacyAd.end)!;
    const ambiguousId = encodePratyantardashaId(legacyPd.planet, legacyPd.start, legacyPd.end, legacyAdOption.id);
    const broad = await service.selectPeriodForRun(replay, legacyMdOption.id, legacyAdOption.id, false);
    const rejected = await service.selectPeriodForRun(replay, legacyMdOption.id, legacyAdOption.id, false, ambiguousId);
    expect(broad.selectedPeriod?.status).toBe('OK');
    expect(rejected.selectedPeriod?.status).toBe('OK');
    if (broad.selectedPeriod?.status !== 'OK' || rejected.selectedPeriod?.status !== 'OK') throw new Error('Expected validated legacy MD/AD');
    expect(rejected.career).toEqual(broad.career);
    expect(rejected.wealth).toEqual(broad.wealth);
    expect(rejected.dasha.current).toEqual(broad.dasha.current);
    expect(rejected.selectedPeriod.synthesis.career.canonicalDashaDiagnostic).toBe('INVALID_SELECTED_CAREER_PD');
    expect(rejected.selectedPeriod.synthesis.career.canonicalDashaProjection).toBeUndefined();
    expect(rejected.selectedPeriod.synthesis.career.expressions).toEqual([]);
    expect(rejected.selectedPeriod.synthesis.provenance.career.status).toBe('MISSING');
    expect(rejected.selectedPeriod.synthesis.provenance.wealth.status).toBe('PRESENT');
    expect(rejected.selectedPeriod.synthesis.wealth).toEqual(broad.selectedPeriod.synthesis.wealth);
    expect(rejected.selectedPeriod.synthesis.period.rejectedPratyantardashaId).toBe(ambiguousId);
    expect(rejected.selectedPeriod.synthesis.period.periodIdentity?.pratyantardasha).toBeUndefined();
  });

  it('keeps Career Activation and Life Analysis effects equal to C9 for the same chart periods', () => {
    const asOf = '2026-11-14T00:00:00.000Z';
    const context = createAnalysisContext({
      asOf,
      methodology: mapMethodology(CANONICAL_BIRTH_DETAILS)
    });
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf });
    const temporalState = resolveAnalysisTemporalState(horoscope, context);
    const careerInterpretation = interpretCareerV2(horoscope, { context, temporalState });
    const careerConclusion = getCareerConclusionData(careerInterpretation);
    const canonicalDasha = careerConclusion?.internalArtifacts?.canonicalDashaAnalysis;
    const canonicalFoundation = careerConclusion?.canonicalCareerFoundation;
    const professionAnalysis = careerConclusion?.careerProfessionAnalysis;
    const activeDasha = temporalState.dashaInterpretation?.current;
    const normalizedTiming = buildNormalizedCareerTiming(careerInterpretation, asOf);
    const timingWithUnavailableExpression = normalizedTiming?.mahadasha
      ? {
          ...normalizedTiming,
          mahadasha: {
            ...normalizedTiming.mahadasha,
            expressionAnalysisStatus: 'FAILED' as const,
            diagnostics: ['C9_PRIMARY_FALLBACK_EXPRESSION_ANALYSIS_UNAVAILABLE' as const]
          }
        }
      : normalizedTiming;

    expect(canonicalDasha).toBeDefined();
    // Real producer output → E-04B projection → E-04D product periods.
    // Ordinary C9 record IDs may equal occurrence IDs by mapper convention.
    // A MIXED record exercises the non-identical namespace with actual emitted rows.
    const source = canonicalDasha!;
    const mixedPeriod = { ...source.md, effect: 'PARTIALLY_ACTIVATES' as const,
      direction: 'MIXED' as const, semanticStatus: 'MIXED' as const };
    const mixedRecord = makeC9MapperFixtureRecord(mixedPeriod);
    const mixedCanonical = { ...source, md: mixedPeriod, evidence: [mixedRecord] };
    const emitted = mapC9FixtureEvidence(mixedCanonical).evidence;
    expect(emitted).toHaveLength(2);
    expect(emitted.every(row => row.identityKey === mixedRecord.identityKey)).toBe(true);
    expect(emitted.map(row => row.polarity).sort()).toEqual(['CHALLENGING', 'SUPPORTING']);
    const projected = projectCareerDashaProduct({
      scope: 'CURRENT', canonical: mixedCanonical, evidence: emitted, asOf
    });
    const productMd = mapCanonicalCareerPeriods(projected.timing).find(row => row.level === 'MD');
    expect(productMd?.canonicalEvidenceIds).toEqual([mixedRecord.id]);
    expect(productMd?.evidenceOccurrenceIds).toEqual(emitted.map(row => row.id).sort((a, b) => a.localeCompare(b)));
    expect(productMd?.evidenceOccurrenceIds).not.toContain(mixedRecord.id);
    const emptyLedger = projectCareerDashaProduct({ scope: 'CURRENT', canonical: mixedCanonical, evidence: [], asOf });
    expect(mapCanonicalCareerPeriods(emptyLedger.timing)[0].canonicalEvidenceIds).toEqual([mixedRecord.id]);
    expect(mapCanonicalCareerPeriods(emptyLedger.timing)[0].evidenceOccurrenceIds).toEqual([]);
    expect(canonicalFoundation).toBeDefined();
    expect(professionAnalysis).toBeDefined();
    expect(activeDasha).toBeDefined();

    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        timing: timingWithUnavailableExpression,
        profession: professionAnalysis
      }
    };
    const product = mapProductAnalysis({
      birthDetails: CANONICAL_BIRTH_DETAILS,
      horoscope,
      lifeAnalysisViewModel,
      context,
      temporalState,
      domainInterpretations: [careerInterpretation]
    });
    const hierarchy = canonicalDasha!.hierarchy;
    expect(product.career.activation.dasha.hierarchyAssessment).toEqual(
      hierarchy
        ? {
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
          }
        : undefined
    );
    const careerView = selectCareerViewModel(product);
    expect(careerView.dasha.hierarchyAssessment).toEqual(
      product.career.activation.dasha.hierarchyAssessment
    );
    expect(
      selectCareerInsightsViewModel(product, careerView).dasha.hierarchyAssessment
    ).toEqual(product.career.activation.dasha.hierarchyAssessment);
    const nonQuarantinedQualifications = canonicalFoundation!.patternQualifications.filter(
      ({ qualifiedPattern }) => !canonicalFoundation!.quarantineRecords.some(
        record => record.patternId === qualifiedPattern.patternId
      )
    );
    const productQualifications = product.career.profession?.patternQualifications;
    expect(nonQuarantinedQualifications.length).toBeGreaterThan(0);
    expect(productQualifications).toHaveLength(nonQuarantinedQualifications.length);
    const sourceQualification = nonQuarantinedQualifications[0];
    if (!sourceQualification) {
      throw new Error('Expected at least one non-quarantined pattern qualification.');
    }
    const sourcePattern = sourceQualification.qualifiedPattern;
    const projectedPattern = productQualifications?.find(
      qualification => qualification.patternId === sourcePattern.patternId
    );
    const sourceParticipant = sourcePattern.participants[0];
    if (!sourceParticipant) {
      throw new Error('Expected the projected pattern to include a participant.');
    }
    expect(projectedPattern).toMatchObject({
      patternId: sourcePattern.patternId,
      classification: sourcePattern.classification,
      name: sourcePattern.name,
      status: sourcePattern.status,
      explanation: sourcePattern.explanation,
      dimensions: { careerRelevance: sourcePattern.dimensions.careerRelevance },
      policyEvidence: sourcePattern.policyEvidence.map(({ sourceType, dimension, relationshipIds, explanation, disposition }) => ({
        sourceType,
        dimension,
        relationshipIds,
        explanation,
        ...(disposition ? { disposition } : {})
      })),
      ...(sourcePattern.decisionReasonCodes !== undefined
        ? { decisionReasonCodes: sourcePattern.decisionReasonCodes }
        : {}),
      decisionBlockingReasons: sourcePattern.decisionBlockingReasons,
      deferredDimensions: sourcePattern.deferredDimensions
    });
    expect(projectedPattern?.participants[0]).toEqual({
      planet: sourceParticipant.planet,
      relevance: sourceParticipant.relevance,
      condition: sourceParticipant.condition,
      sourceCondition: sourceParticipant.conditionSource?.condition,
      conditionAssessment: sourceParticipant.conditionSource?.assessment,
      combustion: sourceParticipant.conditionSource?.combustion,
      affliction: sourceParticipant.conditionSource?.affliction,
      dignity: sourceParticipant.conditionSource?.dignity,
      positiveFactorLabels: sourceParticipant.conditionSource?.positiveFactors.map(factor => factor.type) ?? [],
      negativeFactorLabels: sourceParticipant.conditionSource?.negativeFactors.map(factor => factor.type) ?? []
    });
    expect(projectedPattern?.decisionBlockingReasons).toBe(sourcePattern.decisionBlockingReasons);
    expect(projectedPattern?.deferredDimensions).toBe(sourcePattern.deferredDimensions);
    expect(productQualifications?.some(
      qualification => canonicalFoundation!.quarantineRecords.some(
        record => record.patternId === qualification.patternId
      )
    )).toBe(false);
    const dashaViewModel = selectDashaViewModel(product);
    const lifeDasha = buildDashaInterpretationProduct(activeDasha, canonicalDasha);
    const lifePeriods = [
      lifeDasha.mahadasha?.canonicalCareerActivation,
      lifeDasha.antardasha?.canonicalCareerActivation,
      lifeDasha.pratyantardasha?.canonicalCareerActivation
    ].filter((period): period is NonNullable<typeof period> => period !== undefined);
    const careerPeriods = product.career.activation.dasha.periods;

    expect(lifePeriods).toHaveLength(3);
    for (const lifePeriod of lifePeriods) {
      const careerPeriod = careerPeriods.find((period) =>
        period.level === lifePeriod.level && period.planet === lifePeriod.planet
      );
      const activationCardPeriod = dashaViewModel.careerActivation.periods.find((period) =>
        period.level === lifePeriod.level && period.planet === lifePeriod.planet
      );
      const canonicalPeriod = canonicalDasha![lifePeriod.level.toLowerCase() as 'md' | 'ad' | 'pd'];
      const levelEvidence = canonicalDasha!.evidence.filter(
        (item) => item.level === canonicalPeriod.level
      );
      const expectedTally = {
        supportingCount: levelEvidence.filter((item) => item.direction === 'SUPPORT').length,
        challengingCount: levelEvidence.filter((item) => item.direction === 'CHALLENGE').length,
        neutralCount: levelEvidence.filter((item) => item.direction === 'NEUTRAL').length
      };
      const hasDirectionalEvidence = levelEvidence.some(
        (item) => item.direction === 'SUPPORT' ||
          item.direction === 'CHALLENGE' ||
          item.direction === 'NEUTRAL'
      );

      expect(careerPeriod?.effect).toBe(canonicalPeriod.effect);
      expect(activationCardPeriod?.effect).toBe(canonicalPeriod.effect);
      expect(lifePeriod.effect).toBe(canonicalPeriod.effect);
      expect(careerPeriod?.direction).toBe(canonicalPeriod.direction);
      expect(careerPeriod?.canonicalRole).toBe(canonicalPeriod.role);
      expect(careerPeriod?.periodId).toBe(canonicalPeriod.periodId);
      expect(careerPeriod?.parentPeriodId).toBe(canonicalPeriod.parentPeriodId);
      expect(careerPeriod?.assessment).toEqual(canonicalPeriod.assessment);
      expect(careerPeriod?.semanticStatus).toBe(canonicalPeriod.semanticStatus);
      expect(careerPeriod?.diagnostics).toEqual(canonicalPeriod.diagnostics);
      // Single verdict: the evidence tally is a display-only count projection
      // and must match the canonical evidence array exactly.
      if (!hasDirectionalEvidence) {
        expect(careerPeriod?.evidenceTally).toBeUndefined();
      } else {
        expect(careerPeriod?.evidenceTally).toEqual(expectedTally);
      }
      // Canonical activation statements are sanitized at the product boundary:
      // no raw enum tokens may reach the product statement.
      expect(lifePeriod.statement ?? '').not.toMatch(/[A-Z]+_[A-Z]+/);
    }
  });

  it('maps evidence direction and derivation from C4 polarity and provenance, not role', () => {
    const evidence = createDomainEvidence({
      id: 'CAREER_STRUCTURAL_TEST',
      sourceType: 'HOUSE',
      domain: 'CAREER',
      role: 'PRIMARY',
      phase: 'NATAL_PROMISE',
      source: 'C4_STRUCTURAL_REASONING',
      statement: 'A structural career challenge.',
      polarity: 'CHALLENGING',
      strength: 'MODERATE',
      priority: 1,
      ruleId: 'CAREER_STRUCTURAL_TEST',
      relatedEvidenceIds: [],
      provenance: {
        evidenceId: 'CAREER_STRUCTURAL_TEST',
        ruleId: 'CAREER_STRUCTURAL_TEST',
        domain: 'CAREER',
        axis: 'NATAL',
        source: 'C4_STRUCTURAL_REASONING',
        effect: 'CHALLENGE',
        derivedFromIds: ['C4_STRUCTURAL_REASONING'],
        strength: 'PRIMARY'
      }
    });

    expect(mapEvidenceItems([evidence])[0]).toMatchObject({
      role: 'PRIMARY',
      direction: 'CHALLENGE',
      derivedFromIds: ['C4_STRUCTURAL_REASONING']
    });
  });

  it('preserves UNAVAILABLE confidence through the product confidence mapper', () => {
    expect(mapConfidence('UNAVAILABLE')).toBe('UNAVAILABLE');
    expect(mapConfidence('unavailable')).toBe('UNAVAILABLE');
  });

  const sampleBirth: BirthDetails = {
    name: 'Test Chart A',
    placeOfBirth: 'New Delhi, India',
    dateTimeStr: '1990-01-15T08:30:00.000Z',
    timeZone: 'Asia/Kolkata',
    latitude: 28.6139,
    longitude: 77.209,
    ayanamsa: AyanamsaType.LAHIRI
  };

  const sampleHoroscope = {
    birthDetails: sampleBirth,
    rasiChart: {
      ascendantSign: Sign.CAPRICORN,
      ascendantLongitude: 285.5
    },
    planetFacts: {
      [Planet.SUN]: { sign: Sign.CAPRICORN, position: { sign: Sign.CAPRICORN } },
      [Planet.MOON]: {
        sign: Sign.LEO,
        position: { sign: Sign.LEO },
        nakshatraResult: { nakshatra: 'Magha' }
      }
    }
  } as unknown as Horoscope;

  const sampleViewModel: LifeAnalysisViewModel = {
    status: 'READY',
    overall: {
      status: 'STRONGLY_SUPPORTED',
      headline: 'Dominant Life Direction',
      statement: 'Natal indicators show sustained executive trajectory.',
      strongestDomainNames: ['CAREER'],
      challengedDomainNames: []
    },
    strongestDomains: [],
    domains: [
      {
        domain: 'CAREER',
        displayName: 'Career & Vocation',
        status: 'STRONGLY_SUPPORTED',
        strength: 'STRONG',
        confidence: 'HIGH',
        headline: 'Executive Trajectory',
        statement: 'High vocational promise.',
        conclusion: 'High vocational promise across 10th lord and Lagna.',
        supportingEvidenceCount: 2,
        challengingEvidenceCount: 0
      },
      {
        domain: 'WEALTH',
        displayName: 'Wealth & Prosperity',
        status: 'SUPPORTED',
        strength: 'MODERATE',
        confidence: 'MODERATE',
        headline: 'Stable Wealth Accumulation',
        statement: 'Solid 2nd house foundation.',
        conclusion: 'Solid 2nd house foundation.',
        supportingEvidenceCount: 1,
        challengingEvidenceCount: 0
      }
    ],
    careerDetail: {
      canonicalFinalSynthesis: {
        finalStatus: 'SUPPORTED', natalStrength: 'STRONG', confidence: 'HIGH',
        presentation: {
          headline: 'Executive Trajectory',
          statement: 'High vocational promise across 10th lord and Lagna.'
        }
      } as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis'],
      status: 'STRONG',
      natalPromise: 'STRONG',
      d10Relationship: 'CONFIRMS',
      currentDashaEffect: 'ACTIVATES',
      currentTransitEffect: 'TRIGGER',
      promiseHeadline: 'Executive Trajectory',
      promiseStatement: 'High vocational promise across 10th lord and Lagna.',
      capacityLevel: 'LEADERSHIP',
      manifestations: ['Corporate Leadership', 'Strategic Direction'],
      d10Statement: 'Dasamsa confirms strong 10th house status.',
      timing: {
        status: 'AVAILABLE',
        mahadasha: {
          period: 'MD',
          planet: Planet.JUPITER,
          effect: 'ACTIVATES',
          evidenceIds: ['ev_md_1'],
          conditionAssessment: 'PARTIAL',
          afflictionAssessed: false,
          statement: 'Jupiter Mahadasha establishes primary career elevation.'
        },
        antardasha: {
          period: 'AD',
          planet: Planet.SATURN,
          effect: 'CHALLENGES',
          evidenceIds: ['ev_ad_1'],
          conditionAssessment: 'FULL',
          afflictionAssessed: true,
          statement: 'Saturn Antardasha introduces structural discipline.'
        },
        pratyantardasha: {
          period: 'PD',
          planet: Planet.MERCURY,
          effect: 'ACTIVATES',
          evidenceIds: ['ev_pd_1'],
          statement: 'Mercury Pratyantardasha triggers communication gains.'
        },
        currentActivation: 'Jupiter / Saturn',
        currentPressure: 'High structural demands',
        transitEffect: 'TRIGGER',
        transitStatement: 'Saturn transits natal 3rd house.'
      },
      qualifications: [
        {
          type: 'COMBUSTION',
          severity: 'LOW',
          description: 'Mercury combust by 8 degrees.'
        }
      ],
      actionableTakeaways: ['Focus on strategic management'],
      careerEventTimeline: {
        reasoningVersion: 'B06',
        methodVersion: 'B06-EVENT-SPECIFIC-TIMELINE-v1',
        status: 'GENERIC_WINDOWS_ONLY',
        taxonomy: [{
          eventType: 'PROMOTION_ROLE_EXPANSION',
          validationStatus: 'UNVALIDATED',
          requiredEvidence: ['D1_NATAL_PROMISE', 'D10_SAME_EXPRESSION_QUALIFICATION'],
          validationGap: 'Authority expression is not evidence of promotion.',
          releaseEnabled: false
        }],
        eventCandidates: [],
        genericWindows: [{
          windowId: 'B06_GENERIC_WINDOW:source-event-1',
          sourceEventId: 'source-event-1',
          genericType: 'CAREER_OPPORTUNITY_WINDOW',
          status: 'GENERIC_CANDIDATE_WINDOW',
          specificEventInference: 'NOT_MADE',
          timing: { type: 'DASHA_PERIOD_WINDOW', start: '2027-01-01', end: '2027-12-31' },
          opportunityId: 'opportunity-1',
          activationId: 'activation-1',
          qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
          conditions: ['B02_CANDIDATE_OUTCOME_QUALIFIED'],
          counterEvidenceOccurrenceIds: [],
          evidence: {
            semanticIdentityIds: ['natal-identity-1', 'activation-1'],
            occurrenceIds: ['natal-occ-1', 'dasha-occ-1'],
            rootIdentityKeys: ['natal-root-1'],
            ruleIds: ['P2-09B-EVT-01']
          },
          limitations: ['Generic candidate window only.']
        }],
        observedOutcomeReportIds: ['report-1'],
        diagnostics: ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED'],
        guaranteedEventsAvailable: false,
        numericProbabilityAvailable: false,
        statement: 'Generic candidate window only.'
      }
    },
    wealthDetail: {
      status: 'MODERATE',
      overallStatus: 'SUPPORTED',
      natalPromise: 'MODERATE',
      accumulationStatus: 'STRONGLY_SUPPORTED',
      gainsStatus: 'SUPPORTED',
      fortuneStatus: 'STRONGLY_SUPPORTED',
      speculationStatus: 'SUPPORTED',
      d2Relationship: 'CONFIRMS',
      d2AvailabilityReason: 'D2 calculation and interpretation have not passed independent validation; D2 remains unavailable.',
      currentDashaEffect: 'ACTIVATES',
      currentTransitEffect: 'NO_MATERIAL_TRIGGER',
      promiseHeadline: 'Stable Accumulation',
      promiseStatement: 'Consistent growth with steady savings.',
      accumulation: { status: 'STRONGLY_SUPPORTED', statement: '2nd lord exalted.' },
      gains: { status: 'SUPPORTED', statement: '11th lord neutral.' },
      fortune: { status: 'STRONGLY_SUPPORTED', statement: '9th lord well-placed.' },
      speculation: { status: 'SUPPORTED', statement: '5th house stable.' },
      d2Statement: 'Hora D2 confirms liquid capital accumulation.',
      timing: {
        status: 'AVAILABLE',
        currentActivation: 'Jupiter dasha brings steady financial inflow.',
        transitEffect: 'NO_MATERIAL_TRIGGER',
        transitStatement: 'Transits neutral for wealth.'
      },
      qualifications: []
    },
    sharedTiming: [],
    conflicts: [],
    confidence: 'HIGH',
    completeness: { overall: 'COMPLETE', label: 'Complete' },
    why: {
      integrity: { status: 'VALID', totalReferenced: 0, resolved: 0, unresolved: 0, unresolvedIds: [] },
      evidence: [],
      grouped: { primary: [], supporting: [], challenging: [], conflicting: [], modifiers: [], confirmations: [], timing: [] }
    },
    evidence: []
  };

  const sampleInputEvidence: ProductEvidence = {
    id: 'ev_career_gold_101',
    title: '10th Lord Exaltation in Kendra',
    statement: 'Mars exalted in Capricorn in the 1st house forming Ruchaka Yoga.',
    direction: 'SUPPORT',
    role: 'PRIMARY',
    source: 'CAREER_ENGINE',
    ruleId: 'RULE_RUCHAKA_YOGA_10TH',
    derivedFromIds: ['ev_astronomy_mars_capricorn', 'ev_house_1_kendra']
  };

  const sampleContext = createAnalysisContext({
    asOf: '2026-01-15T08:30:00.000Z',
    methodology: mapMethodology(sampleBirth)
  });

  it('1. MANDATORY evidence-provenance preservation: deep-equals input ProductEvidence', () => {
    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      careerEvidence: [sampleInputEvidence],
      context: sampleContext
    });

    expect(analysis.career.evidence).toHaveLength(1);
    const mappedEvidence = analysis.career.evidence[0];

    // Assert that every provenance field is intact and deep-equals the input
    expect(mappedEvidence).toEqual(sampleInputEvidence);
    expect(mappedEvidence.id).toBe('ev_career_gold_101');
    expect(mappedEvidence.title).toBe('10th Lord Exaltation in Kendra');
    expect(mappedEvidence.statement).toBe('Mars exalted in Capricorn in the 1st house forming Ruchaka Yoga.');
    expect(mappedEvidence.direction).toBe('SUPPORT');
    expect(mappedEvidence.role).toBe('PRIMARY');
    expect(mappedEvidence.source).toBe('CAREER_ENGINE');
    expect(mappedEvidence.ruleId).toBe('RULE_RUCHAKA_YOGA_10TH');
    expect(mappedEvidence.derivedFromIds).toEqual(['ev_astronomy_mars_capricorn', 'ev_house_1_kendra']);
    expect(analysis.wealth.d2.relationship).toBe('UNAVAILABLE');
    expect(analysis.wealth.d2.statement).toContain('independent validation');
    expect(selectWealthViewModel(analysis).d2).toEqual(analysis.wealth.d2);
    expect(analysis.career.eventTimeline?.reasoningVersion).toBe('B06');
    expect(analysis.career.eventTimeline?.genericWindows).toHaveLength(1);
    expect(analysis.career.eventTimeline?.genericWindows[0].specificEventInference).toBe('NOT_MADE');
    expect(analysis.career.eventTimeline?.taxonomy[0].releaseEnabled).toBe(false);
    expect(analysis.career.eventTimeline?.observedOutcomeReportIds).toEqual(['report-1']);
    expect(analysis.career.eventTimeline?.diagnostics).toEqual(['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED']);
    // B06 never guarantees events or emits numeric probability; the mapper must
    // propagate those closed flags unchanged.
    expect(analysis.career.eventTimeline?.guaranteedEventsAvailable).toBe(false);
    expect(analysis.career.eventTimeline?.numericProbabilityAvailable).toBe(false);
    expect(analysis.career.eventTimeline?.eventCandidates).toEqual([]);
  });

  it('projects domain diagnostics into product warnings with their severity and domain', () => {
    const interpretation = createDomainInterpretation({
      domain: 'CAREER',
      natalPromise: createNatalPromise({ domain: 'CAREER', strength: 'UNDETERMINED' }),
      diagnostics: [
        {
          code: 'C11_DUPLICATE_EXPRESSION_MODE',
          severity: 'ERROR',
          message: 'Contradictory duplicate manifestation mode.'
        },
        {
          code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
          severity: 'WARNING',
          message: 'An expression evidence identity key did not resolve.'
        }
      ]
    });

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context: sampleContext,
      domainInterpretations: [interpretation]
    });

    expect(analysis.warnings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        code: 'C11_DUPLICATE_EXPRESSION_MODE',
        severity: 'ERROR',
        domain: 'CAREER'
      }),
      expect.objectContaining({
        code: 'C11_UNRESOLVED_EVIDENCE_IDENTITY_KEY',
        severity: 'WARNING',
        domain: 'CAREER'
      })
    ]));
  });

  it('projects structured canonical career and wealth synthesis while retaining diagnostic statements', () => {
    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        canonicalFinalSynthesis: {
          finalStatus: 'MIXED',
          finalDirection: 'MIXED',
          finalStrength: 'MIXED',
          confidence: 'HIGH',
          natalDirection: 'MIXED',
          natalStrength: 'STRONG',
          dashaDirection: 'SUPPORT',
          timingStatus: 'NOT_ACTIVE',
          presentation: {
            headline: 'Executive Trajectory',
            statement: 'High vocational promise across 10th lord and Lagna.'
          }
        } as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']
      },
      wealthDetail: {
        ...sampleViewModel.wealthDetail!,
        finalSynthesis: {
          finalStatus: 'MIXED',
          promiseStatus: 'MIXED',
          confidence: 'MEDIUM',
          primaryStrength: 'STRONG',
          activationStatus: 'SUPPORT',
          timingStatus: 'INSUFFICIENT_DATA',
          dimensions: {
            ACCUMULATION: { finalStatus: 'STRONG' },
            GAINS: { finalStatus: 'CHALLENGED' },
            FORTUNE: { finalStatus: 'MIXED' },
            SPECULATION: { finalStatus: 'INSUFFICIENT_DATA' }
          }
        } as NonNullable<LifeAnalysisViewModel['wealthDetail']>['finalSynthesis']
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel,
      context: sampleContext
    });

    expect(analysis.career.synthesis).toMatchObject({
      finalStatus: 'MIXED',
      finalDirection: 'MIXED',
      finalStrength: 'MIXED',
      confidence: 'HIGH',
      natalDirection: 'MIXED',
      natalStrength: 'STRONG',
      dashaDirection: 'SUPPORT',
      timingStatus: 'NOT_ACTIVE'
    });
    expect(analysis.wealth.synthesis).toMatchObject({
      overallStatus: 'MIXED',
      promiseStatus: 'MIXED',
      dimensionStatuses: {
        ACCUMULATION: 'STRONG',
        GAINS: 'CHALLENGED',
        FORTUNE: 'MIXED',
        SPECULATION: 'INSUFFICIENT_DATA'
      },
      confidence: 'MEDIUM',
      natalStrength: 'STRONG',
      dashaDirection: 'SUPPORT',
      timingStatus: 'INSUFFICIENT_DATA'
    });
    expect(analysis.career.synthesis?.statement).toBe(sampleViewModel.careerDetail?.promiseStatement);
    expect(analysis.career.synthesis?.canonicalTraceStatement).toBeUndefined();
    expect(analysis.wealth.synthesis?.statement).toBe(sampleViewModel.wealthDetail?.promiseStatement);
  });

  it('passes the resolved currentActivation through to career.activation.dasha without reinterpretation', () => {
    // detail.currentActivation carries CareerConclusionData.currentActivation
    // verbatim; detail.timing.currentActivation is preferred only when the
    // timing projection supplies one. Neither vocabulary is remapped here.
    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        currentActivation: 'MODERATE',
        timing: { status: 'AVAILABLE' }
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel,
      context: sampleContext
    });

    expect(analysis.career.activation.dasha.status).toBe('AVAILABLE');
    expect(analysis.career.activation.dasha.currentActivation).toBe('MODERATE');

    const withTimingOverride: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        currentActivation: 'MODERATE',
        timing: { status: 'AVAILABLE', currentActivation: 'Jupiter / Saturn' }
      }
    };

    const overridden = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: withTimingOverride,
      context: sampleContext
    });

    expect(overridden.career.activation.dasha.currentActivation).toBe('Jupiter / Saturn');
  });

  describe('P3-09 C11 authority (proposed regression set)', () => {
    const project = (fields?: Partial<NonNullable<NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']>>) =>
      mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        context: sampleContext,
        lifeAnalysisViewModel: {
          ...sampleViewModel,
          careerDetail: {
            ...sampleViewModel.careerDetail!,
            canonicalFinalSynthesis: fields as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']
          }
        }
      }).career;

    it('ignores contradictory natal summary and detail status', () => {
      expect(project({ finalStatus: 'CHALLENGED' }).status).toBe('CHALLENGED');
    });

    it('leaves missing canonical conclusions unavailable', () => {
      expect(project().promise).toMatchObject({
        status: 'UNAVAILABLE', strength: 'UNAVAILABLE', confidence: 'UNAVAILABLE'
      });
      expect(project().synthesis?.statement).toBeUndefined();
    });

    it('does not infer a verdict from canonical natal strength', () => {
      expect(project({ natalStrength: 'STRONG' }).status).toBe('UNAVAILABLE');
    });

    it('does not infer strength from a verdict or legacy promise', () => {
      expect(project({ finalStatus: 'SUPPORTED' }).promise.strength).toBe('UNAVAILABLE');
    });

    it('keeps low confidence independent of a supported verdict', () => {
      expect(project({ finalStatus: 'SUPPORTED', confidence: 'LOW' }).promise.confidence).toBe('LOW');
    });
  });

  it('keeps a canonical C11 trace statement out of promise presentation fields', () => {
    const traceStatement = 'MIXED CHALLENGE SUPPORT INSUFFICIENT_DATA NOT_ACTIVE';
    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        promiseHeadline: 'Career outlook',
        promiseStatement: 'Career results vary by period.',
        headline: traceStatement,
        statement: traceStatement,
        canonicalFinalSynthesis: {
          finalStatus: 'MIXED',
          finalDirection: 'MIXED',
          finalStrength: 'MIXED',
          confidence: 'MEDIUM',
          natalDirection: 'MIXED',
          natalStrength: 'STRONG',
          dashaDirection: 'SUPPORT',
          timingStatus: 'NOT_ACTIVE',
          statement: traceStatement,
          presentation: {
            headline: 'Mixed Career Outlook',
            statement: 'Career results vary by period.'
          }
        } as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']
      }
    };

    const career = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel,
      context: sampleContext
    }).career;

    // Presentation fields come exclusively from the C11-owned presentation
    // object — never from diagnostic statements or enum-bearing detail strings.
    expect(career.promise.headline).toBe('Mixed Career Outlook');
    expect(career.promise.statement).toBe('Career results vary by period.');
    expect(career.promise.headline).not.toBe(traceStatement);
    expect(career.promise.statement).not.toBe(traceStatement);
    expect(career.synthesis?.canonicalTraceStatement).toBe(traceStatement);
  });

  it('uses canonical C11 confidence instead of the legacy career summary confidence', () => {
    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        canonicalFinalSynthesis: {
          finalStatus: 'CHALLENGED',
          finalDirection: 'CHALLENGE',
          finalStrength: 'WEAK',
          confidence: 'LOW',
          natalDirection: 'CHALLENGE',
          natalStrength: 'WEAK',
          dashaDirection: 'UNAVAILABLE',
          timingStatus: 'UNKNOWN'
        } as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel,
      context: sampleContext
    });

    expect(analysis.career.promise.confidence).toBe('LOW');
    expect(analysis.career.promise.confidence).not.toBe('HIGH');
  });

  it('marks product career confidence unavailable when canonical C11 omits confidence', () => {
    const lifeAnalysisViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        canonicalFinalSynthesis: {
          finalStatus: 'MIXED',
          finalDirection: 'MIXED',
          finalStrength: 'MIXED',
          natalDirection: 'MIXED',
          natalStrength: 'MIXED',
          dashaDirection: 'MIXED',
          timingStatus: 'UNKNOWN'
        } as NonNullable<LifeAnalysisViewModel['careerDetail']>['canonicalFinalSynthesis']
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel,
      context: sampleContext
    });

    expect(analysis.career.promise.confidence).toBe('UNAVAILABLE');
  });

  it('1.1 projects canonical Career analytical axes into the product DTO without sharing mutable arrays', () => {
    const axes = {
      version: 'B01-AXIS-PROJECTION-v1',
      promise: {
        axis: 'PROMISE',
        status: 'AVAILABLE',
        result: { direction: 'SUPPORT', strength: 'STRONG' },
        supportingEvidenceOccurrenceIds: ['promise-occurrence'],
        conflictingEvidenceOccurrenceIds: [],
        ruleIds: ['RULE_PROMISE'],
        coverage: { status: 'COMPLETE', availableSources: ['C4_C7_NATAL'], missingSources: [], evidenceOccurrenceCount: 1 },
        confidence: { status: 'NOT_ASSESSED', reason: 'Axis-specific confidence is not defined.' },
        methodVersion: 'B01-AXIS-PROJECTION-v1'
      },
      activation: {
        axis: 'ACTIVATION',
        status: 'PARTIAL',
        result: { direction: 'CHALLENGE', effect: 'CHALLENGES', strength: 'MODERATE', dominantLevel: 'MD' },
        supportingEvidenceOccurrenceIds: [],
        conflictingEvidenceOccurrenceIds: ['dasha-occurrence'],
        ruleIds: ['RULE_DASHA'],
        coverage: { status: 'PARTIAL', availableSources: ['C9_DASHA_EVIDENCE'], missingSources: ['C9_DASHA_PERIOD_LEVELS'], evidenceOccurrenceCount: 1 },
        confidence: { status: 'NOT_ASSESSED', reason: 'Axis-specific confidence is not defined.' },
        methodVersion: 'B01-AXIS-PROJECTION-v1'
      },
      sustainability: {
        axis: 'SUSTAINABILITY',
        status: 'UNAVAILABLE',
        result: { assessment: 'NOT_ASSESSED', requiredEvidenceFamily: 'CAREER_SUSTAINABILITY' },
        supportingEvidenceOccurrenceIds: [],
        conflictingEvidenceOccurrenceIds: [],
        ruleIds: [],
        coverage: { status: 'INSUFFICIENT', availableSources: [], missingSources: ['CAREER_SUSTAINABILITY_EVIDENCE'], evidenceOccurrenceCount: 0 },
        confidence: { status: 'NOT_ASSESSED', reason: 'No validated evidence family.' },
        methodVersion: 'B01-AXIS-PROJECTION-v1',
        unavailableReason: 'No validated sustainability evidence family.'
      },
      risk: {
        axis: 'RISK',
        status: 'AVAILABLE',
        result: { assessment: 'ADVERSE_EVIDENCE_PRESENT', conflictCount: 1, nonActivationOccurrences: [] },
        supportingEvidenceOccurrenceIds: ['risk-occurrence'],
        conflictingEvidenceOccurrenceIds: [],
        ruleIds: ['RULE_RISK'],
        coverage: { status: 'COMPLETE', availableSources: ['C4_C7_NATAL', 'C9_DASHA', 'C10_D10'], missingSources: [], evidenceOccurrenceCount: 1 },
        confidence: { status: 'NOT_ASSESSED', reason: 'Risk confidence is not calibrated.' },
        methodVersion: 'B01-AXIS-PROJECTION-v1'
      },
      timing: {
        axis: 'TIMING',
        status: 'PARTIAL',
        result: {
          candidateWindows: [{
            level: 'MD', start: '2025-01-01', end: '2026-01-01', dated: true,
            effect: 'ACTIVATES', direction: 'SUPPORT', strength: 'STRONG',
            activatedPromiseEvidenceIds: ['promise-key'],
            supportingEvidenceOccurrenceIds: ['timing-occurrence'], ruleIds: ['RULE_MD']
          }],
          untimedLevels: ['AD'],
          guarantee: 'NONE'
        },
        supportingEvidenceOccurrenceIds: ['timing-occurrence'],
        conflictingEvidenceOccurrenceIds: [],
        ruleIds: ['RULE_MD'],
        coverage: { status: 'PARTIAL', availableSources: ['C9_DASHA_PERIODS'], missingSources: ['C9_DASHA_PERIOD_LEVELS'], evidenceOccurrenceCount: 1 },
        confidence: { status: 'NOT_ASSESSED', reason: 'No timing probability is inferred.' },
        methodVersion: 'B01-AXIS-PROJECTION-v1'
      }
    };
    const viewModelWithAxes: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        analyticalAxes: axes as any
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithAxes,
      context: sampleContext
    });

    expect(analysis.career.analyticalAxes).toEqual(axes);
    expect(analysis.career.analyticalAxes).not.toBe(axes);
    expect(analysis.career.analyticalAxes?.promise.supportingEvidenceOccurrenceIds)
      .not.toBe(axes.promise.supportingEvidenceOccurrenceIds);
    expect(selectCareer(analysis).analyticalAxes).toEqual(axes);
  });

  it('1.2 projects B02 outcome candidates and user-reported facts as separate collections', () => {
    const outcomeQualification: CareerOutcomeAnalysis = {
      reasoningVersion: 'B02',
      methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
      status: 'CONDITIONAL',
      candidateOutcomes: [],
      observedOutcomes: [{
        reportId: 'reported-career-event-1',
        outcomeType: 'PROMOTION',
        statement: 'User reported a promotion.',
        source: 'USER_REPORTED',
        occurredAt: '2025-07-01'
      }],
      diagnostics: [],
      guaranteedOutcomeAvailable: false,
      numericProbabilityAvailable: false,
      statement: 'Candidate qualification is conditional; observed facts are user-reported.'
    };
    const viewModelWithOutcome: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        careerOutcomeAnalysis: outcomeQualification
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithOutcome,
      context: sampleContext
    });

    expect(analysis.career.outcomeQualification).toEqual(outcomeQualification);
    expect(analysis.career.outcomeQualification).not.toBe(outcomeQualification);
    expect(analysis.career.outcomeQualification?.observedOutcomes[0]?.source).toBe('USER_REPORTED');
    expect(selectCareer(analysis).outcomeQualification).toEqual(outcomeQualification);
  });

  it('1.3 maps B05 dual-potential analysis from explicit B02 outcome candidates', () => {
    const makeCandidate = (
      candidateId: string,
      outcomeType: 'EMPLOYMENT_OR_SERVICE_OPPORTUNITY' | 'INDEPENDENT_OR_BUSINESS_ACTIVITY',
      qualification: 'SUPPORTED_CANDIDATE' | 'CONDITIONALLY_SUPPORTED_CANDIDATE'
    ) => ({
      candidateId,
      outcomeType,
      status: 'CANDIDATE' as const,
      qualification,
      qualificationBasis: 'NATAL_PROMISE_AND_LINKED_DASHA_ACTIVATION' as const,
      sourceEventId: 'event-' + candidateId,
      opportunityId: 'opportunity-' + candidateId,
      activationId: 'activation-' + candidateId,
      timing: { type: 'UNTIMED' as const },
      supportingEvidence: {
        natalPromiseOccurrenceIds: ['natal-' + candidateId],
        activationOccurrenceIds: ['activation-' + candidateId],
        candidateEventEvidenceIds: [],
        ruleIds: ['rule-' + candidateId]
      },
      executionConditions: {
        professionAnalysisStatus: 'COMPLETE' as const,
        d10Qualification: 'QUALIFIED' as const,
        practicalExecution: 'NOT_ASSESSED' as const,
        requiredChecks: [
          'SKILLS_AND_EXPERIENCE_FIT',
          'REAL_WORLD_OPPORTUNITY',
          'USER_ACTION_AND_EXECUTION',
          'EMPLOYER_MARKET_AND_RESOURCE_CONSTRAINTS'
        ] as const
      },
      counterIndications: { severity: 'NONE' as const, evidenceOccurrenceIds: [], conflicts: [] },
      guarantee: 'NONE' as const
    });
    const outcomeQualification: CareerOutcomeAnalysis = {
      reasoningVersion: 'B02',
      methodVersion: 'B02-OUTCOME-QUALIFICATION-v1',
      status: 'CANDIDATES_AVAILABLE',
      candidateOutcomes: [
        makeCandidate('employment-1', 'EMPLOYMENT_OR_SERVICE_OPPORTUNITY', 'SUPPORTED_CANDIDATE'),
        makeCandidate('business-1', 'INDEPENDENT_OR_BUSINESS_ACTIVITY', 'CONDITIONALLY_SUPPORTED_CANDIDATE')
      ],
      observedOutcomes: [],
      diagnostics: [],
      guaranteedOutcomeAvailable: false,
      numericProbabilityAvailable: false,
      statement: 'Two pathway candidate modes are present.'
    };
    const viewModelWithOutcome: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        careerOutcomeAnalysis: outcomeQualification
      }
    };

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithOutcome,
      context: sampleContext
    });

    expect(analysis.career.pathwayPotential?.reasoningVersion).toBe('B05');
    expect(analysis.career.pathwayPotential?.verdict).toBe('CONDITIONAL_DUAL_POTENTIAL');
    expect(analysis.career.pathwayPotential?.employment.candidates[0]?.candidateId).toBe('employment-1');
    expect(analysis.career.pathwayPotential?.independent.candidates[0]?.candidateId).toBe('business-1');
    expect(analysis.career.pathwayPotential?.suitabilityAvailable).toBe(false);
    expect(analysis.career.pathwayPotential?.otherCareerCandidateCount).toBe(0);
    expect(selectCareer(analysis).pathwayPotential).toEqual(analysis.career.pathwayPotential);
  });

  it('projects natal pathway assessment without B02 or B05 and preserves the exact source DTO', () => {
    const natal = analyzeCareerNatalPathways({});
    const viewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        careerOutcomeAnalysis: undefined,
        careerNatalPathwayAssessment: natal
      }
    };
    const analysis = mapProductAnalysis({ birthDetails: sampleBirth, horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModel, context: sampleContext });
    expect(analysis.career.natalPathways).toEqual(natal);
    expect(analysis.career.natalPathways).not.toBe(natal);
    expect(analysis.career.pathwayPotential).toBeUndefined();
    const career = selectCareerViewModel(analysis);
    expect(career.natalPathways).toEqual(natal);
    expect(selectCareerInsightsViewModel(analysis, career).natalPathways).toEqual(natal);
  });

  it('preserves partial natal mode linkage independently of evidence discovery and B05 availability', () => {
    const base = analyzeCareerNatalPathways({});
    const natal = {
      ...base, sourceCoverage: 'PARTIAL' as const,
      modes: base.modes.map(row => row.mode === 'EMPLOYMENT_SERVICE' ? {
        ...row, status: 'CONTEXT_ONLY' as const, reason: 'WORK_CONTEXT_NOT_ARRANGEMENT' as const,
        sourceLinkageStatus: 'PARTIAL' as const,
        evidence: [{
          mechanismCandidateId: 'natal-fixture', mechanismType: 'SERVICE_EMPLOYMENT' as const,
          patternId: 'pattern-fixture', patternIdentityKey: 'identity-fixture',
          patternQualificationStatus: 'INSUFFICIENT_DATA' as const, role: 'WORK_CONTEXT_ONLY' as const,
          scopedHouseIds: [2], patternHouseIds: [2, 10],
          establishingEvidenceIds: ['evidence-fixture'], structuralEvidenceIds: ['structural-fixture'], establishingRelationshipIds: ['relationship-fixture'],
          patternClassificationEvidenceIds: [], patternClassificationRuleIds: [], participantIds: []
        }]
      } : row)
    };
    const analysis = mapProductAnalysis({ birthDetails: sampleBirth, horoscope: sampleHoroscope,
      lifeAnalysisViewModel: { ...sampleViewModel, careerDetail: {
        ...sampleViewModel.careerDetail!, careerOutcomeAnalysis: undefined, careerNatalPathwayAssessment: natal
      } }, context: sampleContext });
    const career = selectCareerViewModel(analysis);
    const expected = { status: 'CONTEXT_ONLY', reason: 'WORK_CONTEXT_NOT_ARRANGEMENT', sourceLinkageStatus: 'PARTIAL' };
    const projected = analysis.career.natalPathways?.modes.find(row => row.mode === 'EMPLOYMENT_SERVICE');
    expect(projected).toMatchObject(expected);
    expect(projected?.evidence[0].establishingEvidenceIds).toEqual(['evidence-fixture']);
    expect(projected?.evidence[0].structuralEvidenceIds).toEqual(['structural-fixture']);
    expect(Object.isFrozen(projected?.evidence[0].structuralEvidenceIds)).toBe(true);
    expect(projected?.evidence[0].structuralEvidenceIds).not.toBe(natal.modes.find(row => row.mode === 'EMPLOYMENT_SERVICE')?.evidence[0].structuralEvidenceIds);
    expect(career.natalPathways?.modes.find(row => row.mode === 'EMPLOYMENT_SERVICE')).toMatchObject(expected);
    expect(selectCareerInsightsViewModel(analysis, career).natalPathways?.modes.find(row => row.mode === 'EMPLOYMENT_SERVICE')).toMatchObject(expected);
    expect(analysis.career.pathwayPotential).toBeUndefined();
  });

  it('2. D10 relationship mapping preserves semantics and never returns percentage', () => {
    expect(mapD10Relationship('CONFIRMS')).toBe('CONFIRMS');
    expect(mapD10Relationship('PARTIALLY_CONFIRMS')).toBe('PARTIALLY_CONFIRMS');
    expect(mapD10Relationship('MODIFIES')).toBe('MODIFIES');
    expect(mapD10Relationship('CONFLICTS')).toBe('CONFLICTS');
    expect(mapD10Relationship(undefined)).toBe('UNAVAILABLE');
    expect(mapD10Relationship('unknown_string')).toBe('UNAVAILABLE');

    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context: sampleContext
    });
    expect(analysis.career.d10.relationship).toBe('CONFIRMS');
    expect('percentage' in analysis.career.d10).toBe(false);
  });

  it('3. D2 relationship and speculative risk mapping', () => {
    expect(mapD2Relationship('CONFIRMS')).toBe('UNAVAILABLE');
    expect(mapD2Relationship('MODIFIES')).toBe('UNAVAILABLE');
    expect(mapD2Relationship(undefined)).toBe('UNAVAILABLE');

    expect(mapSpeculativePropensity('VERY_STRONG')).toBe('VERY_STRONG');
    expect(mapSpeculativePropensity('STRONG')).toBe('STRONG');
    expect(mapSpeculativePropensity('MODERATE')).toBe('MODERATE');
    expect(mapSpeculativePropensity('MIXED')).toBe('MIXED');
    expect(mapSpeculativePropensity('CHALLENGED')).toBe('CHALLENGED');
    expect(mapSpeculativePropensity(undefined)).toBe('INSUFFICIENT_DATA');
    expect(mapSpeculativePropensity('HIGH RISK')).toBe('INSUFFICIENT_DATA');
    expect(sanitizeSpeculativePropensityDescription('Fifth house indicates speculative interest.')).toBe('Fifth house indicates speculative interest.');
    expect(sanitizeSpeculativePropensityDescription('Options may provide higher returns.')).toBeUndefined();
    expect(sanitizeSpeculativePropensityDescription('Buy shares during this period.')).toBeUndefined();
    expect(sanitizeSpeculativePropensityDescription('Expected profit is high.')).toBeUndefined();
  });

  it('maps only explicit financial-source facts into financialData and leaves chart output non-prescriptive', () => {
    const absent = mapProductAnalysis({
      birthDetails: sampleBirth, horoscope: sampleHoroscope, lifeAnalysisViewModel: sampleViewModel, context: sampleContext
    });
    expect(absent.wealth.financialData).toBeUndefined();
    expect(absent.wealth.speculativePropensity).toMatchObject({ source: 'ASTROLOGICAL_INDICATION', adviceAvailable: false });
    expect(absent.wealth.riskAndSuitability).toMatchObject({ actualExposure: 'UNAVAILABLE', tradingHistory: 'UNAVAILABLE', suitability: 'UNAVAILABLE' });

    const base = createUnavailableWealthFinancialDataSet();
    const p = { reportedBy: 'USER' as const, reportId: 'rep-1', reportedAt: '2026-11-04T06:00:00Z' };
    const data = [...base.data];
    data[data.findIndex((d) => d.concept === 'TRADING_EXPOSURE')] = createUserReportedFinancialDatum({
      id: 'trade-exposure', concept: 'TRADING_EXPOSURE', value: { gross: 5000 }, currency: 'INR', provenance: p
    });
    data[data.findIndex((d) => d.concept === 'TRADING_HISTORY')] = createConnectedFinancialDatum({
      id: 'trade-history', concept: 'TRADING_HISTORY', value: { count: 4 },
      provenance: { sourceType: 'BROKERAGE', providerId: 'broker', connectionId: 'connection', retrievedAt: '2026-11-04T06:05:00Z' }
    });
    const supplied = mapProductAnalysis({
      birthDetails: sampleBirth, horoscope: sampleHoroscope, lifeAnalysisViewModel: sampleViewModel, context: sampleContext,
      wealthFinancialData: { schemaVersion: 'C01-v1', status: 'AVAILABLE', data }
    });
    expect(supplied.wealth.financialData?.status).toBe('AVAILABLE');
    expect(supplied.wealth.financialData?.data).toHaveLength(12);
    expect(supplied.wealth.speculativePropensity).toMatchObject({ source: 'ASTROLOGICAL_INDICATION', adviceAvailable: false });
    expect(supplied.wealth.riskAndSuitability).toMatchObject({ actualExposure: 'AVAILABLE', tradingHistory: 'AVAILABLE', suitability: 'UNAVAILABLE' });
  });

  it('4. Dasha hierarchy mapping: MD -> PRIMARY, AD -> MODIFIER, PD -> REFINEMENT', () => {
    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context: sampleContext,
      // The global Dasha view is populated only from the canonical
      // temporalState.dashaInterpretation.current; activation periods alone
      // no longer populate it.
      temporalState: {
        asOf: sampleContext.asOf,
        dashaInterpretation: {
          system: 'VIMSHOTTARI',
          birthAnchor: {
            nakshatra: 'Ashwini',
            nakshatraLord: Planet.KETU,
            nakshatraProgress: 0.5,
            remainingFraction: 0.5
          },
          mahadashas: [],
          current: {
            at: sampleContext.asOf,
            mahadasha: {
              planet: Planet.JUPITER,
              start: '2020-01-01T00:00:00.000Z',
              end: '2036-01-01T00:00:00.000Z'
            },
            antardasha: {
              planet: Planet.SATURN,
              start: '2026-01-01T00:00:00.000Z',
              end: '2027-01-01T00:00:00.000Z'
            },
            pratyantardasha: {
              planet: Planet.MERCURY,
              start: '2026-06-01T00:00:00.000Z',
              end: '2026-07-01T00:00:00.000Z'
            }
          },
          confidence: 'HIGH'
        }
      } as unknown as import('../../../core/analysis/AnalysisTemporalState').AnalysisTemporalState
    });

    const { periods } = analysis.career.activation.dasha;
    expect(periods).toHaveLength(3);

    const md = periods.find((p) => p.level === 'MD')!;
    const ad = periods.find((p) => p.level === 'AD')!;
    const pd = periods.find((p) => p.level === 'PD')!;

    expect(md.role).toBe('PRIMARY');
    expect(md.direction).toBe('SUPPORT');
    expect(md.evidenceIds).toEqual(['ev_md_1']);
    expect(md.conditionAssessment).toBe('PARTIAL');
    expect(md.afflictionAssessed).toBe(false);

    expect(ad.role).toBe('MODIFIER');
    expect(ad.direction).toBe('CHALLENGE');
    expect(ad.evidenceIds).toEqual(['ev_ad_1']);
    expect(ad.conditionAssessment).toBe('FULL');
    expect(ad.afflictionAssessed).toBe(true);

    expect(pd.role).toBe('REFINEMENT');
    expect(pd.direction).toBe('SUPPORT');
    expect(pd.evidenceIds).toEqual(['ev_pd_1']);

    // Dasha hierarchy selector
    const hierarchy = selectDashaHierarchy(analysis);
    expect(hierarchy.map((p) => p.level)).toEqual(['MD', 'AD', 'PD']);
  });

  it('4.5. Profession field flows from careerDetail.profession to CareerProductAnalysis', () => {
    // When profession is absent, the field should be undefined (fail-closed)
    const analysisWithoutProfession = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context: sampleContext
    });

    expect(analysisWithoutProfession.career.profession).toBeUndefined();
  });

  it('round-trips orchestrator quarantine records through ProductAnalysis serialization', () => {
    const makePattern = (name: string): CareerPattern => ({
      patternId: 'PATTERN_DUPLICATE',
      identityKey: 'IDENTITY_PATTERN_DUPLICATE',
      family: 'CAREER_HOUSE_NETWORK',
      level: 'HOUSE_NETWORK',
      classification: 'CAREER_HOUSE_NETWORK',
      name,
      topology: 'DIRECT_LINK',
      direction: 'FORWARD',
      houses: [10],
      houseRoles: {},
      planets: [],
      networkIds: [],
      relationshipIds: [],
      mechanisms: [],
      relationships: [],
      evidence: [],
      provenance: {
        sourceNetworkIds: [],
        relationshipIds: [],
        ruleIds: [],
        establishingRelationshipIds: [],
        supportingRelationshipIds: []
      }
    });
    const ports = {
      qualification: { qualifyCareerPatterns: () => ({ qualifiedPatterns: [] }) },
      participantRoles: { assignParticipantRoles: () => ({ assignments: [] }) },
      mechanismResolver: { resolve: () => ({}), resolveAll: () => [] },
      mechanismRefiner: { refine: () => ({}) }
    } as unknown as CareerOrchestrationPorts;
    const foundation = new CanonicalCareerOrchestrator(ports).orchestrate({
      patterns: [makePattern('Original'), makePattern('Conflicting')],
      relevance: [],
      condition: [],
      networks: []
    });
    const viewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        careerOrchestrationQuarantineRecords: foundation.quarantineRecords
      }
    };
    const productAnalysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModel,
      context: sampleContext
    });
    const restored = JSON.parse(JSON.stringify(productAnalysis)) as typeof productAnalysis;

    expect(restored.career.quarantineRecords).toEqual([{
      patternId: 'PATTERN_DUPLICATE',
      stage: 'PATTERN',
      reason: 'CONFLICTING_CANDIDATE_PAYLOAD',
      rejectedRecordCount: 2,
      differingFields: ['name'],
      relatedIds: ['PATTERN_DUPLICATE']
    }]);
  });

  it('4.6. Profession with candidates maps correctly with available status and d10Status derivation', () => {
    const stageCounts = Object.freeze({
      inputExpressions: 5,
      matchedRules: 3,
      generatedCandidates: 2,
      d10QualifiedCandidates: 1,
      d10RemovedCandidates: 1,
      rankingEligibleCandidates: 1,
      rankedCandidates: 1
    });
    // Test COMPLETE status with candidates
    const viewModelWithCompleteProfession: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        profession: {
          status: 'COMPLETE',
          candidates: [
            {
              candidateId: 'candidate-1',
              domain: 'TECHNOLOGY',
              family: 'TECHNICAL_LEADERSHIP',
              basis: 'EXPRESSION',
              expressionTypes: ['TECHNICAL_SPECIALIZATION'],
              mechanismTypes: [],
              patternIds: ['pattern-1'],
              d10Status: 'QUALIFIED',
              evidenceOccurrenceIds: [],
              semanticIdentityKeys: [],
              rootIdentityKeys: [],
              evidence: [
                {
                  evidenceId: 'ev-1',
                  basis: 'EXPRESSION',
                  sourceIds: ['source-1'],
                  ruleId: 'RULE_1',
                  statement: 'Evidence for technical leadership'
                }
              ],
              domainEvidenceIds: ['domain-ev-1'],
              relatedEvidenceIds: ['related-ev-1'],
              ruleId: 'RULE_CANDIDATE_1'
            },
            {
              candidateId: 'candidate-2',
              domain: 'FINANCE',
              family: 'FINANCIAL_SERVICES',
              basis: 'MECHANISM',
              expressionTypes: [],
              mechanismTypes: ['RESOURCE_MANAGEMENT'],
              patternIds: ['pattern-2'],
              d10Status: 'NOT_PROVIDED',
              evidenceOccurrenceIds: [],
              semanticIdentityKeys: [],
              rootIdentityKeys: [],
              evidence: [
                {
                  evidenceId: 'ev-2',
                  basis: 'MECHANISM',
                  sourceIds: ['source-2'],
                  ruleId: 'RULE_2',
                  statement: 'Evidence for financial services'
                }
              ],
              domainEvidenceIds: ['domain-ev-2'],
              relatedEvidenceIds: ['related-ev-2'],
              ruleId: 'RULE_CANDIDATE_2'
            }
          ],
          unresolvedExpressionTypes: [],
          mappedTypes: ['TECHNICAL_SPECIALIZATION'],
          missingInputs: [],
          stageCounts,
          ranking: {
            policyVersion: 'B04-PROFESSION-RANKING-v1',
            status: 'AVAILABLE',
            rankedCandidates: [],
            diagnostics: []
          },
          provenance: {
            expressionIds: [],
            mechanismIds: [],
            patternIds: [],
            evidenceIds: [],
            sourceIds: [],
            ruleIds: []
          }
        }
      }
    } as any;

    const analysisComplete = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithCompleteProfession,
      context: sampleContext
    });

    expect(analysisComplete.career.profession).toBeDefined();
    expect(analysisComplete.career.profession!.available).toBe(true);
    expect(analysisComplete.career.profession!.status).toBe('COMPLETE');
    expect(analysisComplete.career.profession!.candidates).toHaveLength(2);
    expect(analysisComplete.career.profession!.candidates[0].candidateId).toBe('candidate-1');
    expect(analysisComplete.career.profession!.candidates[0].domainEvidenceIds).toEqual(['domain-ev-1']);
    expect(analysisComplete.career.profession!.candidates[0].ruleId).toBe('RULE_CANDIDATE_1');
    expect(analysisComplete.career.profession!.candidates[0].evidence[0]).toMatchObject({
      evidenceId: 'ev-1',
      sourceIds: ['source-1'],
      ruleId: 'RULE_1'
    });
    expect(analysisComplete.career.profession!.candidates[0].d10Status).toBe('QUALIFIED');
    expect(analysisComplete.career.profession!.candidates[1].d10Status).toBe('NOT_PROVIDED');
    // Aggregate d10Status should be QUALIFIED (any candidate qualified)
    expect(analysisComplete.career.profession!.d10Status).toBe('QUALIFIED');
    expect(analysisComplete.career.profession!.ranking.status).toBe('AVAILABLE');
    expect(analysisComplete.career.profession!.stageCounts).toBe(stageCounts);

    // Test PARTIAL status with candidates
    const viewModelWithPartialProfession: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        profession: {
          status: 'PARTIAL',
          candidates: [
            {
              candidateId: 'candidate-3',
              domain: 'HEALTHCARE',
              family: 'MEDICAL_PRACTICE',
              basis: 'EXPRESSION',
              expressionTypes: ['SERVICE_WORK'],
              mechanismTypes: [],
              patternIds: ['pattern-3'],
              d10Status: 'UNAVAILABLE',
              evidenceOccurrenceIds: [],
              evidenceResolution: 'NOT_AVAILABLE',
              unresolvedExpressionEvidenceIds: [],
              unresolvedMechanismRelationshipIds: [],
              mechanismProvenanceResolution: 'NOT_AVAILABLE',
              semanticIdentityKeys: [],
              rootIdentityKeys: [],
              evidence: [
                {
                  evidenceId: 'ev-3',
                  basis: 'EXPRESSION',
                  sourceIds: ['source-3'],
                  ruleId: 'RULE_3',
                  statement: 'Evidence for medical practice'
                }
              ],
              domainEvidenceIds: ['domain-ev-3'],
              relatedEvidenceIds: ['related-ev-3'],
              ruleId: 'RULE_CANDIDATE_3'
            }
          ],
          unresolvedExpressionTypes: [],
          mappedTypes: ['SERVICE_WORK'],
          missingInputs: ['D10_DATA'],
          provenance: {
            expressionIds: [],
            mechanismIds: [],
            patternIds: [],
            evidenceIds: [],
            sourceIds: [],
            ruleIds: []
          }
        }
      }
    };

    const analysisPartial = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithPartialProfession as any,
      context: sampleContext
    });

    expect(analysisPartial.career.profession).toBeDefined();
    expect(analysisPartial.career.profession!.available).toBe(true); // PARTIAL is available
    expect(analysisPartial.career.profession!.status).toBe('PARTIAL');
    expect(analysisPartial.career.profession!.candidates).toHaveLength(1);
    // Aggregate d10Status should be UNAVAILABLE (single candidate is UNAVAILABLE)
    expect(analysisPartial.career.profession!.d10Status).toBe('UNAVAILABLE');

    // Test INSUFFICIENT_DATA status (should not be available)
    const viewModelWithInsufficientData: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        profession: {
          status: 'INSUFFICIENT_DATA',
          candidates: [],
          unresolvedExpressionTypes: [],
          mappedTypes: [],
          missingInputs: ['EXPRESSIONS'],
          provenance: {
            expressionIds: [],
            mechanismIds: [],
            patternIds: [],
            evidenceIds: [],
            sourceIds: [],
            ruleIds: []
          }
        }
      }
    };

    const analysisInsufficient = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: viewModelWithInsufficientData as any,
      context: sampleContext
    });

    expect(analysisInsufficient.career.profession).toBeDefined();
    expect(analysisInsufficient.career.profession!.available).toBe(false); // INSUFFICIENT_DATA is not available
    expect(analysisInsufficient.career.profession!.status).toBe('INSUFFICIENT_DATA');
    expect(analysisInsufficient.career.profession!.candidates).toHaveLength(0);
    // Aggregate d10Status should be NOT_PROVIDED (no candidates)
    expect(analysisInsufficient.career.profession!.d10Status).toBe('NOT_PROVIDED');
  });

  it('5. Status derivation: READY, PARTIAL, and ERROR', () => {
    const readyAnalysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context: sampleContext
    });
    expect(readyAnalysis.status).toBe('READY');
    expect(deriveOverallStatus(readyAnalysis)).toBe('READY');

    // Warning triggers PARTIAL
    const warning: ProductWarning = {
      code: 'PARTIAL_CALC',
      message: 'Planetary strength calculation partial',
      severity: 'WARNING'
    };
    const partialAnalysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      warnings: [warning],
      context: sampleContext
    });
    expect(partialAnalysis.status).toBe('PARTIAL');

    // Error warning triggers ERROR
    const errorWarning: ProductWarning = {
      code: 'ENGINE_CRASH',
      message: 'Transit engine failed',
      severity: 'ERROR'
    };
    const errorAnalysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      warnings: [errorWarning],
      context: sampleContext
    });
    expect(errorAnalysis.status).toBe('ERROR');
  });

  it('6. Deterministic analysisId produces distinct IDs for different births', () => {
    const asOf = '2026-01-01T00:00:00.000Z';
    const idA = createAnalysisId(sampleBirth, asOf);

    const birthB: BirthDetails = {
      ...sampleBirth,
      dateTimeStr: '1985-05-20T14:15:00.000Z',
      latitude: 40.7128,
      longitude: -74.006
    };
    const idB = createAnalysisId(birthB, asOf);

    expect(idA).not.toBe(idB);
    expect(idA).toContain('pa_');
    expect(idB).toContain('pa_');
  });

  it('7. Selectors return identical object references without recomputation', () => {
    const analysis = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      careerEvidence: [sampleInputEvidence],
      context: sampleContext
    });

    expect(selectCareer(analysis)).toBe(analysis.career);
    expect(selectWealth(analysis)).toBe(analysis.wealth);
    expect(selectDasha(analysis)).toBe(analysis.dasha);
    expect(selectReasoning(analysis)).toBe(analysis.reasoning);

    const overview = selectOverview(analysis);
    expect(overview.analysisId).toBe(analysis.analysisId);
    expect(overview.careerPromise).toBe(analysis.career.promise);
    expect(overview.wealthOverall).toBe(analysis.wealth.overall);

    const allEv = selectAllEvidence(analysis);
    expect(allEv).toContain(sampleInputEvidence);

    const found = selectEvidenceById(analysis, 'ev_career_gold_101');
    expect(found).toBe(sampleInputEvidence);

    const map = selectEvidenceByIds(analysis, ['ev_career_gold_101']);
    expect(map.get('ev_career_gold_101')).toBe(sampleInputEvidence);
  });

  it('8. buildFailedProductAnalysis returns clean fallback without throwing', () => {
    const failed = buildFailedProductAnalysis(sampleBirth, new Error('Computational crash'), sampleContext);
    expect(failed.status).toBe('ERROR');
    expect(failed.warnings).toHaveLength(1);
    expect(failed.warnings[0].severity).toBe('ERROR');
    expect(failed.warnings[0].message).toBe('Computational crash');
    expect(failed.career.promise.strength).toBe('UNAVAILABLE');
    expect(failed.wealth.overall.status).toBe('UNAVAILABLE');
    expect(failed.ai.status).toBe('FAILED');
  });

  it('9. computeTemporalRelation returns UNKNOWN for invalid/unparseable dates', () => {
    // Verify the ProductTemporalRelation type includes 'UNKNOWN'
    const validRelations: ProductTemporalRelation[] = ['PAST', 'CURRENT', 'FUTURE', 'UNKNOWN'];
    expect(validRelations).toContain('UNKNOWN');

    // Test mapDashaPeriodOptions with invalid dates to ensure it doesn't crash
    // and returns 'UNKNOWN' for temporalRelation
    // Create a mock selectable periods result with invalid dates
    const invalidSelectablePeriods = {
      mahadashas: [
        {
          id: 'md_invalid',
          planet: Planet.JUPITER,
          start: 'invalid-date',
          end: 'also-invalid',
          valid: true,
          diagnostics: []
        }
      ],
      antardashas: [],
      diagnostics: []
    };

    const result = mapDashaPeriodOptions(invalidSelectablePeriods, '2026-01-15T08:30:00.000Z');

    // Should not crash and should return temporalRelation as 'UNKNOWN'
    expect(result.mahadashas).toHaveLength(1);
    expect(result.mahadashas[0].temporalRelation).toBe('UNKNOWN');
  });

  describe('mapDashaState single canonical Dasha authority', () => {
    const canonicalAsOf = sampleContext.asOf;

    const canonicalTemporalState = {
      asOf: canonicalAsOf,
      dashaInterpretation: {
        system: 'VIMSHOTTARI',
        birthAnchor: {
          nakshatra: 'Ashwini',
          nakshatraLord: Planet.KETU,
          nakshatraProgress: 0.5,
          remainingFraction: 0.5
        },
        mahadashas: [],
        current: {
          at: canonicalAsOf,
          mahadasha: {
            planet: Planet.JUPITER,
            start: '2020-01-01T00:00:00.000Z',
            end: '2036-01-01T00:00:00.000Z'
          },
          antardasha: {
            planet: Planet.SATURN,
            start: '2026-01-01T00:00:00.000Z',
            end: '2027-01-01T00:00:00.000Z'
          },
          pratyantardasha: {
            planet: Planet.MERCURY,
            start: '2026-06-01T00:00:00.000Z',
            end: '2026-07-01T00:00:00.000Z'
          }
        },
        confidence: 'HIGH'
      }
    } as unknown as import('../../../core/analysis/AnalysisTemporalState').AnalysisTemporalState;

    const absentTemporalState = {
      asOf: canonicalAsOf,
      dashaInterpretation: undefined
    } as unknown as import('../../../core/analysis/AnalysisTemporalState').AnalysisTemporalState;

    const wealthOnlyPeriods = {
      status: 'AVAILABLE' as const,
      mahadasha: {
        period: 'MD' as const,
        planet: Planet.JUPITER,
        effect: 'ACTIVATES' as const,
        dimensions: {
          accumulation: 'ACTIVATES' as const,
          gains: 'ACTIVATES' as const,
          fortune: 'ACTIVATES' as const,
          speculation: 'ACTIVATES' as const
        },
        evidenceIds: ['wealth_md_ev'],
        statement: 'Wealth MD effect.'
      },
      antardasha: {
        period: 'AD' as const,
        planet: Planet.SATURN,
        effect: 'CHALLENGES' as const,
        dimensions: {
          accumulation: 'CHALLENGES' as const,
          gains: 'CHALLENGES' as const,
          fortune: 'CHALLENGES' as const,
          speculation: 'CHALLENGES' as const
        },
        evidenceIds: ['wealth_ad_ev'],
        statement: 'Wealth AD effect.'
      },
      pratyantardasha: {
        period: 'PD' as const,
        planet: Planet.MERCURY,
        effect: 'ACTIVATES' as const,
        dimensions: {
          accumulation: 'ACTIVATES' as const,
          gains: 'ACTIVATES' as const,
          fortune: 'ACTIVATES' as const,
          speculation: 'ACTIVATES' as const
        },
        evidenceIds: ['wealth_pd_ev'],
        statement: 'Wealth PD effect.'
      }
    };

    const careerOnlyViewModel: LifeAnalysisViewModel = sampleViewModel;

    const wealthOnlyViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      careerDetail: {
        ...sampleViewModel.careerDetail!,
        timing: undefined
      },
      wealthDetail: {
        ...sampleViewModel.wealthDetail!,
        timing: wealthOnlyPeriods
      }
    };

    const bothDomainsViewModel: LifeAnalysisViewModel = {
      ...sampleViewModel,
      wealthDetail: {
        ...sampleViewModel.wealthDetail!,
        timing: wealthOnlyPeriods
      }
    };

    it('legacy LifeAnalysis verdict cannot manufacture a canonical global Dasha effect', () => {
      const conflictCareer = {
        ...careerOnlyViewModel,
        careerDetail: {
          ...careerOnlyViewModel.careerDetail!,
          // Legacy LifeAnalysis verdict injected as SUPPORT — must be ignored.
          currentTimingEffect: 'SUPPORT',
          currentDashaEffect: 'ACTIVATES',
          canonicalFinalSynthesis: {
            ...careerOnlyViewModel.careerDetail?.canonicalFinalSynthesis,
            dashaDirection: 'SUPPORT',
            statement: 'Legacy LifeAnalysis says SUPPORT.'
          } as any
        }
      } as LifeAnalysisViewModel;

      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: conflictCareer,
        context: sampleContext,
        temporalState: canonicalTemporalState
      });

      // Fact 1: the injected legacy LifeAnalysis verdict is SUPPORT.
      expect(conflictCareer.careerDetail?.currentTimingEffect).toBe('SUPPORT');
      // Fact 2: historical Career presentation is still readable, but has no canonical source.
      const c9Md = analysis.career.activation.dasha.periods.find((p) => p.level === 'MD');
      expect(c9Md?.effect).toBe('ACTIVATES');
      // Fact 3: global annotation must be unavailable without C9 ownership.
      expect(analysis.dasha.current.mahadasha?.effect).toBe('UNAVAILABLE');
      expect(analysis.dasha.current.mahadasha?.effect).not.toBe('SUPPORT');
    });

    it('canonical C9 periods absent + legacy LifeAnalysis present -> UNAVAILABLE, never the legacy value', () => {
      const legacyOnlyCareer = {
        ...careerOnlyViewModel,
        careerDetail: {
          ...careerOnlyViewModel.careerDetail!,
          timing: undefined,
          currentTimingEffect: 'SUPPORT',
          currentDashaEffect: 'ACTIVATES',
          canonicalFinalSynthesis: {
            ...careerOnlyViewModel.careerDetail?.canonicalFinalSynthesis,
            dashaDirection: 'SUPPORT',
            statement: 'Legacy LifeAnalysis says SUPPORT.'
          } as any
        }
      } as LifeAnalysisViewModel;

      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: legacyOnlyCareer,
        context: sampleContext,
        temporalState: canonicalTemporalState
      });

      // Canonical C9 periods are absent; the legacy SUPPORT/ACTIVATES verdicts
      // must not be promoted into the global Dasha state.
      expect(analysis.career.activation.dasha.periods).toHaveLength(0);
      expect(analysis.dasha.current.mahadasha?.effect).toBe('UNAVAILABLE');
      expect(analysis.dasha.current.mahadasha?.effect).not.toBe('SUPPORT');
      expect(analysis.dasha.current.mahadasha?.effect).not.toBe('ACTIVATES');
      expect(analysis.dasha.current.antardasha?.effect).toBe('UNAVAILABLE');
      expect(analysis.dasha.current.pratyantardasha?.effect).toBe('UNAVAILABLE');
    });

    it('canonical absent + career-only activation -> explicitly unavailable global dasha', () => {
      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: careerOnlyViewModel,
        context: sampleContext,
        temporalState: absentTemporalState
      });

      expect(analysis.dasha.current.mahadasha).toBeUndefined();
      expect(analysis.dasha.current.antardasha).toBeUndefined();
      expect(analysis.dasha.current.pratyantardasha).toBeUndefined();
      // Career/wealth activation data remains domain-scoped, not promoted.
      expect(analysis.career.activation.dasha.periods.length).toBeGreaterThan(0);
      expect(selectDashaViewModel(analysis).hero.availability).toBe('UNAVAILABLE');
    });

    it('canonical absent + wealth-only activation -> explicitly unavailable global dasha', () => {
      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: wealthOnlyViewModel,
        context: sampleContext,
        temporalState: absentTemporalState
      });

      expect(analysis.dasha.current.mahadasha).toBeUndefined();
      expect(analysis.dasha.current.antardasha).toBeUndefined();
      expect(analysis.dasha.current.pratyantardasha).toBeUndefined();
      expect(analysis.wealth.activation.dasha.periods.length).toBeGreaterThan(0);
      expect(selectDashaViewModel(analysis).hero.availability).toBe('UNAVAILABLE');
    });

    it('canonical absent + both activations -> explicitly unavailable global dasha', () => {
      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: bothDomainsViewModel,
        context: sampleContext,
        temporalState: absentTemporalState
      });

      expect(analysis.dasha.current.mahadasha).toBeUndefined();
      expect(analysis.dasha.current.antardasha).toBeUndefined();
      expect(analysis.dasha.current.pratyantardasha).toBeUndefined();
      expect(analysis.career.activation.dasha.periods.length).toBeGreaterThan(0);
      expect(analysis.wealth.activation.dasha.periods.length).toBeGreaterThan(0);
    });

    it('canonical present + wealth-only periods -> canonical timing with UNAVAILABLE effects', () => {
      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: wealthOnlyViewModel,
        context: sampleContext,
        temporalState: canonicalTemporalState
      });

      const { mahadasha, antardasha, pratyantardasha } = analysis.dasha.current;
      expect(mahadasha?.planet).toBe(Planet.JUPITER);
      expect(mahadasha?.start).toBe('2020-01-01T00:00:00.000Z');
      expect(mahadasha?.end).toBe('2036-01-01T00:00:00.000Z');
      expect(antardasha?.planet).toBe(Planet.SATURN);
      expect(pratyantardasha?.planet).toBe(Planet.MERCURY);

      // Wealth-sourced effects must not populate the global Dasha view.
      for (const period of [mahadasha, antardasha, pratyantardasha]) {
        expect(period?.effect).toBe('UNAVAILABLE');
        expect(period?.direction).toBe('UNAVAILABLE');
        expect(period?.evidenceIds).toEqual([]);
      }
      expect(analysis.dasha.summary).toContain('Mahadasha: JUPITER');
      // Wealth activation periods remain available under the wealth domain.
      expect(analysis.wealth.activation.dasha.periods.length).toBeGreaterThan(0);
    });

    it('temporal nodes plus historical Career periods do not establish canonical annotations', () => {
      const analysis = mapProductAnalysis({
        birthDetails: sampleBirth,
        horoscope: sampleHoroscope,
        lifeAnalysisViewModel: careerOnlyViewModel,
        context: sampleContext,
        temporalState: canonicalTemporalState
      });

      expect(analysis.dasha.current.mahadasha?.planet).toBe(Planet.JUPITER);
      expect(analysis.dasha.current.mahadasha?.effect).toBe('UNAVAILABLE');
      expect(analysis.dasha.current.antardasha?.effect).toBe('UNAVAILABLE');
      expect(analysis.dasha.current.pratyantardasha?.effect).toBe('UNAVAILABLE');
    });
  });

  it('P4-07 forwards integrated interpretation without changing existing Career product fields', () => {
    const context = createAnalysisContext({
      asOf: '2026-12-22T00:00:00.000Z',
      methodology: mapMethodology(sampleBirth)
    });
    const integrated = Object.freeze({
      availability: 'PARTIAL' as const,
      headline: 'Integrated headline',
      summary: 'Integrated summary',
      overallExplanation: 'Integrated explanation',
      sections: Object.freeze([]),
      claims: Object.freeze([]),
      limitations: Object.freeze([]),
      diagnostics: Object.freeze([]),
      sourcePresent: Object.freeze({
        c11: true,
        c8: true,
        c9: true,
        c10: true,
        transit: false
      }),
      sourceStatus: Object.freeze({
        c11: 'PARTIAL' as const,
        c8: 'PARTIAL' as const,
        c9: 'RESOLVED' as const,
        c10: 'AVAILABLE' as const,
        transit: null
      })
    });
    const base = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: sampleViewModel,
      context
    });
    const withIntegrated = mapProductAnalysis({
      birthDetails: sampleBirth,
      horoscope: sampleHoroscope,
      lifeAnalysisViewModel: {
        ...sampleViewModel,
        careerDetail: {
          ...sampleViewModel.careerDetail!,
          integratedInterpretation: integrated
        }
      },
      context
    });

    expect(withIntegrated.career.integratedInterpretation).toBe(integrated);
    const careerWithoutIntegrated = Object.fromEntries(
      Object.entries(withIntegrated.career).filter(([key]) => key !== 'integratedInterpretation')
    );
    expect(careerWithoutIntegrated).toEqual(base.career);
  });

});


describe('C9 hierarchy projection collision and role contract', () => {
  // Projection-only cases. Canonical period identity and row membership are
  // explicit fixture inputs, never generated by the product mapper.
  const periodId = 'DASHA:V1:MAHADASHA:MERCURY:2020-01-01T00:00:00.000Z:2037-01-01T00:00:00.000Z';
  const period: ProductDashaPeriod = {
    level: 'MD', periodId, planet: 'MERCURY', role: 'PRIMARY',
    direction: 'CHALLENGE', effect: 'CHALLENGES', evidenceIds: [],
    conditionAssessment: 'FULL',
    reason: { code: 'CONDITION_CHALLENGES', planet: Planet.MERCURY, condition: 'WEAK' }
  };
  function row(id: string, direction: CareerDashaActivationEvidence['direction']): CareerDashaActivationEvidence {
    return {
      id, direction, role: 'PLANETARY_CONDITION', level: 'MD', planet: Planet.MERCURY,
      statement: 'Mercury has weak condition.', relatedPlanetIds: [],
      relevanceEvidenceIds: [], conditionEvidenceIds: [], expressionEvidenceIds: [],
      activationRuleIds: ['RULE_CONDITION'], sourceIds: ['source-occurrence']
    };
  }
  function project(rows: readonly CareerDashaActivationEvidence[], periods: readonly ProductDashaPeriod[] = [period]) {
    // The helper consumes only hierarchy MD and the mapped period; this is
    // an intentionally isolated mapper contract input, not producer output.
    const canonical = {
      hierarchy: { md: { level: 'MD', periodId, evidence: rows } }
    } as unknown as CareerDashaCanonicalAnalysis;
    return projectCareerHierarchyEvidence(canonical, periods);
  }

  it.each([
    ['CHALLENGE', 'CHALLENGING'],
    ['SUPPORT', 'SUPPORTING'],
    ['MIXED', 'CONFLICTING'],
    ['UNAVAILABLE', 'NEUTRAL'],
    ['NEUTRAL', 'NEUTRAL']
  ] as const)('maps %s to %s and preserves the canonical category through CareerViewModel', (direction, role) => {
    const input = row('hierarchy-role', direction);
    const projected = project([input]);
    expect(projected.evidence).toHaveLength(1);
    expect(projected.evidence[0]).toMatchObject({
      id: input.id, direction, role, dimension: input.role, source: 'C9_DASHA'
    });
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: { ...base.career, evidence: projected.evidence }
    });
    const vm = selectCareerViewModel(analysis);
    expect(vm.evidence[0]).toMatchObject({
      id: input.id, direction, role,
      technical: { dimension: input.role, source: 'C9_DASHA' }
    });
  });

  it('replaces a verified same-occurrence aggregate in place, retaining canonical hierarchy fields', () => {
    const input = row('shared-occurrence', 'CHALLENGE');
    const original = [{ ...period, evidenceIds: [input.id] }];
    const projected = project([input], original);
    const canonical = projected.evidence[0];
    const aggregate: ProductEvidence = { ...canonical, source: 'DASHA', role: 'PRIMARY', dimension: undefined };
    const unrelated: ProductEvidence = { ...aggregate, id: 'unrelated' };
    const result = reconcileCareerHierarchyEvidence([unrelated, aggregate, aggregate], original, projected);
    expect(result.evidence).toEqual([unrelated, canonical]);
    expect(result.periods[0].evidenceIds).toEqual([input.id]);
    expect(result.warnings).toEqual([]);
  });

  it.each(['different source', 'different statement', 'different direction', 'different planet', 'different rule', 'different category', 'missing original membership'] as const)(
    'rejects a genuinely different occurrence: %s', reason => {
      const input = row('collision', 'CHALLENGE');
      const original = [{ ...period, evidenceIds: reason === 'missing original membership' ? [] : [input.id] }];
      const projected = project([input], original);
      const canonical = projected.evidence[0];
      const aggregate: ProductEvidence = {
        ...canonical, source: reason === 'different source' ? 'C4_STRUCTURAL_REASONING' : 'DASHA',
        statement: reason === 'different statement' ? 'Different occurrence.' : canonical.statement,
        direction: reason === 'different direction' ? 'SUPPORT' : canonical.direction,
        planet: reason === 'different planet' ? 'SATURN' : canonical.planet,
        ruleId: reason === 'different rule' ? 'OTHER_RULE' : canonical.ruleId,
        dimension: reason === 'different category' ? 'TIMING' : canonical.dimension
      };
      const result = reconcileCareerHierarchyEvidence([aggregate], original, projected);
      expect(result.evidence).toEqual([aggregate]);
      expect(result.periods[0].evidenceIds).toEqual(original[0].evidenceIds);
      expect(result.warnings).toEqual([{
        code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', domain: 'CAREER', severity: 'INFO', message: 'Career evidence occurrence identity conflict.', evidenceId: input.id
      }]);
      expect(result.warnings[0].message).not.toContain(input.id);
      const base = createProductAnalysis();
      const analysis = createProductAnalysis({
        warnings: result.warnings,
        career: { ...base.career, evidence: result.evidence,
          activation: { ...base.career.activation, dasha: { ...base.career.activation.dasha, periods: result.periods } } }
      });
      const vm = selectCareerViewModel(analysis);
      expect(vm.evidenceDiagnostics).toEqual([{
        code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', evidenceId: input.id, conflictingFields: []
      }]);
      const insights = selectCareerInsightsViewModel(analysis, vm);
      expect(insights.suppressionDiagnostics).toContainEqual({ evidenceId: input.id, reason: 'IDENTITY_CONFLICT' });
      expect([...insights.strengths.factors, ...insights.challenges.factors].map(f => f.evidence.id)).not.toContain(input.id);
    }
  );
  it('emits one structured warning per unique conflicting occurrence', () => {
    const projected = project([row('occurrence-1', 'CHALLENGE'), row('occurrence-2', 'SUPPORT'), row('valid-row', 'SUPPORT')]);
    const existing = projected.evidence.slice(0, 2).map(e => ({ ...e, source: 'C4' }));
    const result = reconcileCareerHierarchyEvidence([...existing, existing[0]], [period], projected);
    expect(result.warnings).toEqual(existing.map(e => ({
      code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', domain: 'CAREER', severity: 'INFO',
      message: 'Career evidence occurrence identity conflict.', evidenceId: e.id
    })));
    for (const warning of result.warnings) expect(warning.message).not.toContain(warning.evidenceId!);
    expect(result.periods[0].evidenceIds).toEqual(['valid-row']);
    expect(result.evidence).toEqual([...existing, existing[0], projected.evidence[2]]);
  });

});
