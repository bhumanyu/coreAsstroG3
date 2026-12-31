import { describe, it, expect } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { CANONICAL_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { interpretCareerV2 } from '../../../domain/career/CareerDomainInterpreterV2';
import { interpretWealthV2 } from '../../../domain/wealth/WealthDomainInterpreterV2';
import { buildDashaTimingViewModel } from '../buildDashaTimingViewModel';
import { mapActiveDasha } from '../../life-analysis/dasha/activeDashaMapper';
import {
  selectCurrentMahadasha,
  selectCurrentAntardasha,
  selectCurrentPratyantardasha,
  selectDashaTimelinePeriods,
  selectDashaBirthAnchor,
  selectDashaInterpretation,
  selectCareerTiming,
  selectWealthTiming,
  selectDashaTimingEvidence,
  selectUnresolvedEvidenceIds
} from '../dashaTimingSelectors';
import { Planet } from '../../../types';
import type { Horoscope } from '../../../types';
import type { CareerTimingProduct, WealthTimingProduct } from '../dashaTimingTypes';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import type { AnalysisTemporalState } from '../../../core/analysis/AnalysisTemporalState';
import type { DomainReasoningOptions } from '../../../domain/reasoning/reasoningTypes';

const testMethodology = {
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
};

function makeDomainOptions(targetHoroscope: Horoscope, asOf: string = '2024-06-01T00:00:00.000Z'): DomainReasoningOptions {
  const context = createAnalysisContext({ asOf, methodology: testMethodology });
  const temporalState = resolveAnalysisTemporalState(targetHoroscope, context);
  return { context, temporalState };
}

function makeTemporalState(targetHoroscope: Horoscope, asOf: string = '2024-06-01T00:00:00.000Z') {
  return makeDomainOptions(targetHoroscope, asOf).temporalState;
}

describe('Dasha & Timing Product View Model & Selectors', () => {
  const fixedAsOf = '2024-06-01T00:00:00.000Z';
  const outOfRangeAsOf = '2500-01-01T00:00:00.000Z';

  it('projects nested MD/AD/PD IDs and reports requested-horizon truncation', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);
    const subPeriodComputer = {
      computeSookshmas: (_planet: Planet, _start: string, _end: string) => [],
      computePranas: (_planet: Planet, _start: string, _end: string) => []
    };
    const viewModel = buildDashaTimingViewModel({
      temporalState,
      horoscope,
      requestedHorizon: outOfRangeAsOf,
      subPeriodComputer
    });
    const md = viewModel.timeline.periods[0];
    const ad = md.antardashas?.[0];
    const pd = ad?.pratyantardashas?.[0];
    expect(md.id).toBeTruthy();
    expect(ad?.id).toBeTruthy();
    expect(pd?.id).toBeTruthy();
    expect(pd?.start).toBeTruthy();
    expect(pd?.end).toBeTruthy();
    expect(pd?.temporalRelation).toMatch(/^(PAST|CURRENT|FUTURE)$/);
    expect(viewModel.timeline.completeness).toEqual({
      status: 'TRUNCATED',
      requestedHorizon: outOfRangeAsOf
    });
    expect(viewModel.timeline.subPeriodComputer).toBe(subPeriodComputer);
  });

  it('validates requested horizon values and rejects incomplete timelines', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);
    const interpretation = temporalState.dashaInterpretation;
    const mahadashas = interpretation?.mahadashas ?? [];
    const lastMd = mahadashas[mahadashas.length - 1];
    expect(lastMd).toBeDefined();
    if (!lastMd || !interpretation) return;

    const complete = buildDashaTimingViewModel({
      temporalState,
      requestedHorizon: lastMd.end
    });
    expect(complete.timeline.completeness?.status).toBe('COMPLETE');

    const invalidHorizon = buildDashaTimingViewModel({
      temporalState,
      requestedHorizon: 'not-an-instant'
    });
    expect(invalidHorizon.timeline.completeness).toEqual({
      status: 'INVALID_HORIZON',
      requestedHorizon: 'not-an-instant'
    });

    const emptyTimelineState: AnalysisTemporalState = {
      ...temporalState,
      dashaInterpretation: temporalState.dashaInterpretation
        ? { ...temporalState.dashaInterpretation, mahadashas: [] }
        : undefined
    };
    const invalidTimeline = buildDashaTimingViewModel({
      temporalState: emptyTimelineState,
      requestedHorizon: lastMd.end
    });
    expect(invalidTimeline.timeline.completeness).toEqual({
      status: 'INVALID_TIMELINE',
      requestedHorizon: lastMd.end
    });

    const incompleteNestedState: AnalysisTemporalState = {
      ...temporalState,
      dashaInterpretation: {
        ...interpretation,
        mahadashas: mahadashas.map((md, index) => index === 0
          ? { ...md, antardashas: [] }
          : md)
      }
    };
    expect(buildDashaTimingViewModel({
      temporalState: incompleteNestedState,
      requestedHorizon: lastMd.end
    }).timeline.completeness?.status).toBe('INVALID_TIMELINE');

    const shiftFuture = (instant: string) =>
      new Date(Date.parse(instant) + 100 * 365.25 * 24 * 60 * 60 * 1000).toISOString();
    const futureMahadashas = mahadashas.map((md) => ({
      ...md,
      start: shiftFuture(md.start),
      end: shiftFuture(md.end),
      antardashas: md.antardashas.map((ad) => ({
        ...ad,
        start: shiftFuture(ad.start),
        end: shiftFuture(ad.end),
        pratyantardashas: ad.pratyantardashas.map((pd) => ({
          ...pd,
          start: shiftFuture(pd.start),
          end: shiftFuture(pd.end)
        }))
      }))
    }));
    const timelineStartsAfterRequest: AnalysisTemporalState = {
      ...temporalState,
      dashaInterpretation: { ...interpretation, mahadashas: futureMahadashas }
    };
    expect(buildDashaTimingViewModel({
      temporalState: timelineStartsAfterRequest,
      requestedHorizon: shiftFuture(lastMd.end)
    }).timeline.completeness?.status).toBe('TRUNCATED');
  });

  it('Test 1: returns UNAVAILABLE when horoscope has no dasha/vimshottari calculations', () => {
    const emptyHoroscope: Horoscope = {
      birthDetails: CANONICAL_BIRTH_DETAILS,
      rasiChart: {} as any,
      charts: {} as any,
      planetFacts: {} as any,
      functionalRoles: {} as any,
      planetaryStrength: {} as any,
      dashaInterpretation: undefined,
      vimshottari: undefined,
      fullNatalAnalysis: {} as any
    };
    const emptyTemporalState = {
      asOf: fixedAsOf,
      dashaInterpretation: undefined
    };

    const viewModel = buildDashaTimingViewModel({
      temporalState: emptyTemporalState,
      horoscope: emptyHoroscope
    });

    expect(viewModel.availability).toBe('UNAVAILABLE');
    expect(viewModel.timeline.availability).toBe('UNAVAILABLE');
    expect(viewModel.timeline.periods).toEqual([]);
    expect(viewModel.timeline.birthAnchor).toBeUndefined();
    expect(viewModel.current).toBeUndefined();
    expect(viewModel.interpretation).toBeUndefined();
    expect(viewModel.career).toBeUndefined();
    expect(viewModel.wealth).toBeUndefined();
  });

  it('Test 2: maps current MD/AD/PD planets and explicit levels correctly', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);
    const viewModel = buildDashaTimingViewModel({
      temporalState,
      horoscope
    });

    expect(viewModel.availability).toBe('AVAILABLE');
    expect(viewModel.current).toBeDefined();

    const md = viewModel.current?.mahadasha;
    const ad = viewModel.current?.antardasha;
    const pd = viewModel.current?.pratyantardasha;

    expect(md).toBeDefined();
    expect(md?.level).toBe('MD');
    expect(md?.planet).toBe(temporalState.dashaInterpretation?.current?.mahadasha.planet);
    expect(md?.start).toBe(temporalState.dashaInterpretation?.current?.mahadasha.start);
    expect(md?.end).toBe(temporalState.dashaInterpretation?.current?.mahadasha.end);

    expect(ad).toBeDefined();
    expect(ad?.level).toBe('AD');
    expect(ad?.planet).toBe(temporalState.dashaInterpretation?.current?.antardasha.planet);
    expect(ad?.start).toBe(temporalState.dashaInterpretation?.current?.antardasha.start);
    expect(ad?.end).toBe(temporalState.dashaInterpretation?.current?.antardasha.end);

    expect(pd).toBeDefined();
    expect(pd?.level).toBe('PD');
    expect(pd?.planet).toBe(temporalState.dashaInterpretation?.current?.pratyantardasha.planet);
    expect(pd?.start).toBe(temporalState.dashaInterpretation?.current?.pratyantardasha.start);
    expect(pd?.end).toBe(temporalState.dashaInterpretation?.current?.pratyantardasha.end);
  });

  it('Test 3: accurately wires D03 interpretation into the view model', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);
    const expectedInterpretation = mapActiveDasha(temporalState.dashaInterpretation?.current);
    const viewModel = buildDashaTimingViewModel({
      temporalState,
      horoscope
    });

    expect(viewModel.interpretation).toBeDefined();
    expect(viewModel.interpretation?.status).toBe('AVAILABLE');
    expect(viewModel.interpretation?.mahadasha?.planet).toBe(expectedInterpretation?.mahadasha?.planet);
    expect(viewModel.interpretation?.antardasha?.planet).toBe(expectedInterpretation?.antardasha?.planet);
    expect(viewModel.interpretation?.pratyantardasha?.planet).toBe(expectedInterpretation?.pratyantardasha?.planet);
    expect(viewModel.interpretation?.evidence.length).toBeGreaterThan(0);
    expect(viewModel.interpretation?.confidence).toBeDefined();
  });

  it('Test 4: preserves planet-consistency between career/wealth timing and active dasha', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const viewModel = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    expect(viewModel.career).toBeDefined();
    expect(viewModel.wealth).toBeDefined();

    // Career timing planets match current MD & AD
    expect(viewModel.career?.mahadasha?.planet).toBe(viewModel.current?.mahadasha?.planet);
    expect(viewModel.career?.antardasha?.planet).toBe(viewModel.current?.antardasha?.planet);

    // Wealth timing planets match current MD & AD
    expect(viewModel.wealth?.mahadasha?.planet).toBe(viewModel.current?.mahadasha?.planet);
    expect(viewModel.wealth?.antardasha?.planet).toBe(viewModel.current?.antardasha?.planet);
  });

  it('Test 5: preserves all four wealth dimensions (accumulation, gains, fortune, speculation) across periods', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const viewModel = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    const mdDims = viewModel.wealth?.mahadasha?.dimensions;
    const adDims = viewModel.wealth?.antardasha?.dimensions;
    const pdDims = viewModel.wealth?.pratyantardasha?.dimensions;

    expect(mdDims).toBeDefined();
    expect(mdDims?.accumulation).toBeDefined();
    expect(mdDims?.gains).toBeDefined();
    expect(mdDims?.fortune).toBeDefined();
    expect(mdDims?.speculation).toBeDefined();

    expect(adDims).toBeDefined();
    expect(adDims?.accumulation).toBeDefined();
    expect(adDims?.gains).toBeDefined();
    expect(adDims?.fortune).toBeDefined();
    expect(adDims?.speculation).toBeDefined();

    expect(pdDims).toBeDefined();
    expect(pdDims?.accumulation).toBeDefined();
    expect(pdDims?.gains).toBeDefined();
    expect(pdDims?.fortune).toBeDefined();
    expect(pdDims?.speculation).toBeDefined();
  });

  it('Test 6: propagates asOf cleanly and deterministically', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const viewModel = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    expect(viewModel.asOf).toBe(fixedAsOf);
    expect(viewModel.career?.asOf).toBe(fixedAsOf);
    expect(viewModel.wealth?.asOf).toBe(fixedAsOf);
  });

  it('Test 7: handles partial availability when timeline is present but active dasha is out of range', () => {
    const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const temporalState: AnalysisTemporalState = {
      asOf: outOfRangeAsOf,
      dashaInterpretation: {
        ...(baseHoroscope.dashaInterpretation as any),
        current: undefined,
        activePeriods: undefined
      }
    };
    const viewModel = buildDashaTimingViewModel({
      temporalState,
      horoscope: baseHoroscope
    });

    expect(viewModel.timeline.availability).toBe('AVAILABLE');
    expect(viewModel.timeline.periods.length).toBeGreaterThan(0);
    expect(viewModel.current).toBeUndefined();
    expect(viewModel.availability).toBe('PARTIAL');
  });

  it('Test 8: selectors extract correct sub-structures from DashaTimingViewModel', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const viewModel = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    expect(selectCurrentMahadasha(viewModel)).toEqual(viewModel.current?.mahadasha);
    expect(selectCurrentAntardasha(viewModel)).toEqual(viewModel.current?.antardasha);
    expect(selectCurrentPratyantardasha(viewModel)).toEqual(viewModel.current?.pratyantardasha);
    expect(selectDashaTimelinePeriods(viewModel)).toEqual(viewModel.timeline.periods);
    expect(selectDashaBirthAnchor(viewModel)).toEqual(viewModel.timeline.birthAnchor);
    expect(selectDashaInterpretation(viewModel)).toEqual(viewModel.interpretation);
    expect(selectCareerTiming(viewModel)).toEqual(viewModel.career);
    expect(selectWealthTiming(viewModel)).toEqual(viewModel.wealth);
    expect(selectDashaTimingEvidence(viewModel)).toEqual(viewModel.evidence);
  });

  it('Test 9a: when canonical Dasha evidence is available, it resolves correctly through model.evidence', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const model = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    expect(model.evidence).toBeDefined();
    expect(model.evidence.length).toBeGreaterThan(0);

    // Assert interpretation-level evidence IDs resolve against model.evidence by id
    const interpretationEvidence = model.interpretation?.evidence ?? [];
    expect(interpretationEvidence.length).toBeGreaterThan(0);
    for (const interpItem of interpretationEvidence) {
      expect(model.evidence.some((e) => e.id === interpItem.ruleId)).toBe(true);
      const matched = model.evidence.find((e) => e.id === interpItem.ruleId);
      expect(matched?.statement).toBeDefined();
      expect(matched?.effect).toBeDefined();
    }
  });

  it('Test 9b: when canonical Dasha evidence is absent, traceability is marked as DEGRADED (Finding 1)', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const model = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    // Check for traceability status on each period
    const careerMd = model.career?.mahadasha;
    const careerAd = model.career?.antardasha;
    const careerPd = model.career?.pratyantardasha;

    // If evidenceIds is non-empty, they must resolve and traceability should be RESOLVED
    if (careerMd && careerMd.evidenceIds.length > 0) {
      expect(careerMd.traceability).toBe('RESOLVED');
      for (const id of careerMd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (careerMd) {
      expect(careerMd.traceability).toBe('DEGRADED');
    }

    if (careerAd && careerAd.evidenceIds.length > 0) {
      expect(careerAd.traceability).toBe('RESOLVED');
      for (const id of careerAd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (careerAd) {
      expect(careerAd.traceability).toBe('DEGRADED');
    }

    if (careerPd && careerPd.evidenceIds.length > 0) {
      expect(careerPd.traceability).toBe('RESOLVED');
      for (const id of careerPd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (careerPd) {
      expect(careerPd.traceability).toBe('DEGRADED');
    }

    // Same for wealth
    const wealthMd = model.wealth?.mahadasha;
    const wealthAd = model.wealth?.antardasha;
    const wealthPd = model.wealth?.pratyantardasha;

    if (wealthMd && wealthMd.evidenceIds.length > 0) {
      expect(wealthMd.traceability).toBe('RESOLVED');
      for (const id of wealthMd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (wealthMd) {
      expect(wealthMd.traceability).toBe('DEGRADED');
    }

    if (wealthAd && wealthAd.evidenceIds.length > 0) {
      expect(wealthAd.traceability).toBe('RESOLVED');
      for (const id of wealthAd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (wealthAd) {
      expect(wealthAd.traceability).toBe('DEGRADED');
    }

    if (wealthPd && wealthPd.evidenceIds.length > 0) {
      expect(wealthPd.traceability).toBe('RESOLVED');
      for (const id of wealthPd.evidenceIds) {
        expect(model.evidence.some((e) => e.id === id)).toBe(true);
      }
    } else if (wealthPd) {
      expect(wealthPd.traceability).toBe('DEGRADED');
    }
  });

  it('Test 10: does NOT fabricate evidence when unresolved IDs are referenced, sets availability to PARTIAL and records unresolvedEvidenceIds', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);

    // Mock an activation referencing an unresolved/unregistered evidence ID
    const unresolvableEvidenceId = 'NON_EXISTENT_EVIDENCE_999';
    const mockCareerTiming: CareerTimingProduct = {
      status: 'AVAILABLE',
      asOf: fixedAsOf,
      mahadasha: {
        period: 'MD',
        planet: Planet.JUPITER,
        effect: 'ACTIVATES',
        evidenceIds: [unresolvableEvidenceId]
      }
    };

    const model = buildDashaTimingViewModel({
      temporalState,
      horoscope,
      careerTiming: mockCareerTiming
    });

    // 1. Assert NO fabricated evidence with template text exists
    const fabricatedEvidence = model.evidence.filter(
      (e) =>
        e.statement?.match(/Astrological timing evidence for/) ||
        e.id === unresolvableEvidenceId
    );
    expect(fabricatedEvidence).toHaveLength(0);

    // 2. Assert availability was downgraded to PARTIAL due to unresolved references
    expect(model.availability).toBe('PARTIAL');

    // 3. Assert unresolvedEvidenceIds contains the unresolvable ID
    expect(model.unresolvedEvidenceIds).toBeDefined();
    expect(model.unresolvedEvidenceIds).toContain(unresolvableEvidenceId);
    expect(selectUnresolvedEvidenceIds(model)).toEqual(model.unresolvedEvidenceIds);
  });

  it('Test 11: is completely deterministic across multiple invocations on identical inputs', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const domainOptions = makeDomainOptions(horoscope);
    const careerInterp = interpretCareerV2(horoscope, domainOptions);
    const wealthInterp = interpretWealthV2(horoscope, domainOptions);

    const model1 = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    const model2 = buildDashaTimingViewModel({
      temporalState: domainOptions.temporalState,
      horoscope,
      careerTiming: careerInterp,
      wealthTiming: wealthInterp
    });

    expect(model1).toEqual(model2);
  });

  it('Test 12: dynamically updates active dasha periods when crossing an Antardasha boundary (asOf temporal sensitivity)', () => {
    const baseHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const mahadashas = baseHoroscope.vimshottari?.mahadashas ?? [];
    expect(mahadashas.length).toBeGreaterThan(0);

    const firstMd = mahadashas[0];
    const antardashas = firstMd.antardashas ?? [];
    expect(antardashas.length).toBeGreaterThan(1);

    // Pick the boundary between first and second Antardasha
    const firstAd = antardashas[0];
    const boundaryTime = new Date(firstAd.end).getTime();

    // 1 hour before and 1 hour after boundary
    const beforeInstant = new Date(boundaryTime - 3600 * 1000).toISOString();
    const afterInstant = new Date(boundaryTime + 3600 * 1000).toISOString();

    const horoscopeBefore = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: beforeInstant });
    const horoscopeAfter = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: afterInstant });

    const temporalBefore = makeTemporalState(horoscopeBefore, beforeInstant);
    const temporalAfter = makeTemporalState(horoscopeAfter, afterInstant);

    const model1 = buildDashaTimingViewModel({
      temporalState: temporalBefore,
      horoscope: horoscopeBefore
    });
    const model2 = buildDashaTimingViewModel({
      temporalState: temporalAfter,
      horoscope: horoscopeAfter
    });

    expect(model1.current?.antardasha?.planet).toBeDefined();
    expect(model2.current?.antardasha?.planet).toBeDefined();
    expect(model1.current?.antardasha?.planet).not.toBe(model2.current?.antardasha?.planet);
  });

  it('Test 13: does NOT fabricate evidence when unresolved Wealth timing evidence IDs are referenced, sets availability to PARTIAL and records unresolvedEvidenceIds', () => {
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const temporalState = makeTemporalState(horoscope, fixedAsOf);

    const unresolvableWealthEvidenceId = 'NON_EXISTENT_WEALTH_EVIDENCE_999';
    const mockWealthTiming: WealthTimingProduct = {
      status: 'AVAILABLE',
      asOf: fixedAsOf,
      mahadasha: {
        period: 'MD',
        planet: Planet.JUPITER,
        effect: 'ACTIVATES',
        dimensions: {
          accumulation: 'ACTIVATES',
          gains: 'ACTIVATES',
          fortune: 'ACTIVATES',
          speculation: 'ACTIVATES'
        },
        evidenceIds: [unresolvableWealthEvidenceId]
      }
    };

    const model = buildDashaTimingViewModel({
      temporalState,
      horoscope,
      wealthTiming: mockWealthTiming
    });

    // 1. Assert NO fabricated evidence with template text exists
    const fabricatedEvidence = model.evidence.filter(
      (e) =>
        e.statement?.match(/Astrological timing evidence for/) ||
        e.id === unresolvableWealthEvidenceId
    );
    expect(fabricatedEvidence).toHaveLength(0);

    // 2. Assert availability was downgraded to PARTIAL due to unresolved references
    expect(model.availability).toBe('PARTIAL');

    // 3. Assert unresolvedEvidenceIds contains the unresolvable ID
    expect(model.unresolvedEvidenceIds).toBeDefined();
    expect(model.unresolvedEvidenceIds).toContain(unresolvableWealthEvidenceId);
    expect(selectUnresolvedEvidenceIds(model)).toEqual(model.unresolvedEvidenceIds);
  });

  it('Test 14: ignores any horoscope.dashaInterpretation and derives current Dasha exclusively from temporalState', () => {
    const canonicalHoroscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS, { asOf: fixedAsOf });
    const canonicalTemporalState = makeTemporalState(canonicalHoroscope, fixedAsOf);

    // Corrupt horoscope.dashaInterpretation with Ketu / fake data
    const corruptedHoroscope: Horoscope = {
      ...canonicalHoroscope,
      dashaInterpretation: {
        current: {
          mahadasha: {
            planet: Planet.KETU,
            startDate: '2020-01-01T00:00:00.000Z',
            endDate: '2027-01-01T00:00:00.000Z'
          },
          antardasha: {
            planet: Planet.KETU,
            startDate: '2020-01-01T00:00:00.000Z',
            endDate: '2021-01-01T00:00:00.000Z'
          },
          pratyantardasha: {
            planet: Planet.KETU,
            startDate: '2020-01-01T00:00:00.000Z',
            endDate: '2020-02-01T00:00:00.000Z'
          }
        },
        activePeriods: {
          mahadasha: {
            planet: Planet.KETU,
            startDate: '2020-01-01T00:00:00.000Z',
            endDate: '2027-01-01T00:00:00.000Z'
          }
        }
      }
    };

    const viewModel = buildDashaTimingViewModel({
      temporalState: canonicalTemporalState,
      horoscope: corruptedHoroscope
    });

    // The current MD should match canonicalTemporalState (JUPITER), NOT corruptedHoroscope (KETU)
    expect(viewModel.current?.mahadasha?.planet).toBe(Planet.JUPITER);
    expect(viewModel.current?.mahadasha?.planet).not.toBe(Planet.KETU);
    expect(viewModel.interpretation?.mahadasha?.planet).toBe(Planet.JUPITER);
  });
});

describe('CW-01E-04E canonical assessment state boundaries', () => {
  it('covers the seven-state precedence table without fabricating a canonical analysis', async () => {
    const { coverageCases } = await import('./careerDashaProjectionFixture');
    const { classifyCareerDashaProjectionState } = await import('../buildDashaTimingViewModel');
    for (const [state, facts] of coverageCases()) {
      expect(classifyCareerDashaProjectionState(facts)).toBe(state);
    }
  });

  it('preserves real current and missing/invalid/unavailable producer outputs, including diagnostics', async () => {
    const { makeCareerDashaProjectionFixture } = await import('./careerDashaProjectionFixture');
    const { projectCareerDashaProduct, getCareerConclusionData } = await import('../../../domain/interpretation/domainTimingAdapter');
    const { input, canonical, run } = await makeCareerDashaProjectionFixture();
    const real = buildDashaTimingViewModel(input);
    expect(real.canonicalCareerDasha).toBe(canonical);
    expect(real.career).toBe(canonical.timing);
    expect(real.careerDashaState?.diagnostics).toEqual(expect.arrayContaining([...(canonical.canonical.diagnosticCodes ?? [])]));
    const missing = buildDashaTimingViewModel({ ...input, canonicalCareerDasha: undefined });
    expect(missing.careerDashaState?.state).toBe('MISSING');
    expect(missing.canonicalCareerDasha).toBeUndefined();
    const temporalStates = [
      ['UNAVAILABLE', { ...input.temporalState, dashaInterpretation: undefined }],
      ['INVALID', { ...input.temporalState, asOf: '2025-06-01T00:00:00.000Z' }]
    ] as const;
    for (const [expected, temporalState] of temporalStates) {
      const career = interpretCareerV2(run.snapshot.horoscope!, { context: run.snapshot.context, temporalState });
      const conclusion = getCareerConclusionData(career);
      const source = conclusion?.internalArtifacts?.canonicalDashaAnalysis;
      if (!source) throw new Error('Expected producer unavailable/invalid result');
      const projection = projectCareerDashaProduct({
        scope: 'CURRENT', canonical: source, evidence: career.evidence,
        finalSynthesis: conclusion?.canonicalCareerFinalSynthesis, asOf: temporalState.asOf
      });
      const vm = buildDashaTimingViewModel({ ...input, temporalState, canonicalCareerDasha: projection, careerTiming: career });
      expect(vm.careerDashaState?.state).toBe(expected);
      expect(vm.canonicalCareerDasha).toBe(projection);
      expect(vm.career).toBe(projection.timing);
      expect(vm.careerDashaState?.diagnostics).toEqual(expect.arrayContaining([...(source.diagnosticCodes ?? [])]));
      expect(vm.careerHierarchy).toBeUndefined();
    }
  });
});

describe('CW-01E-04E review state classification', () => {
  it('distinguishes completed per-level assessments from missing or incomplete hierarchy resolution', async () => {
    const { makeCareerDashaProjectionFixture } = await import('./careerDashaProjectionFixture');
    const { mapCareerDashaProjectionState } = await import('../buildDashaTimingViewModel');
    const { assessCareerDashaPeriod } = await import('../../../domain/career/careerDasha/careerDashaPeriodAssessment');
    const { canonical } = await makeCareerDashaProjectionFixture();
    const source = canonical.canonical;
    // Perturb only the projection boundary; the assessment producer supplies FULL.
    const fullPeriod = (period: typeof source.md) => ({
      ...period,
      assessment: assessCareerDashaPeriod({
        level: period.level, conditionAssessment: 'FULL',
        diagnosticTraceLevel: { level: period.level, contextResolved: true,
          expressionAnalysisStatus: 'EXECUTED', direction: 'SUPPORT', effect: 'ACTIVATES' },
        linkageAssessment: { level: period.level, planet: period.planet!, status: 'LINKED', assessmentState: 'FULL',
          evidence: [], supportingEvidence: [], challengingEvidence: [], contextEvidence: [], diagnostics: [],
          familyCoverage: (['C5_LORDSHIP', 'C5_OCCUPANCY', 'C5_QUALIFIED_ASPECT', 'C5_YOGA', 'C5_NATURAL_KARAKA'] as const)
            .map(family => ({ family, status: 'ASSESSED' })) }
      })
    });
    const complete = { ...source, md: fullPeriod(source.md), ad: fullPeriod(source.ad), pd: fullPeriod(source.pd) };
    expect([complete.md, complete.ad, complete.pd].every(p => p.assessment.completeness === 'FULL')).toBe(true);
    expect(mapCareerDashaProjectionState({ ...canonical, canonical: { ...complete, hierarchy: undefined } }).state)
      .toBe('PARTIALLY_RESOLVED');
    expect(source.hierarchy).toBeDefined();
    expect(mapCareerDashaProjectionState({ ...canonical, canonical: { ...complete,
      ad: { ...complete.ad, assessment: assessCareerDashaPeriod({ level: 'AD' }) } } }).state)
      .toBe('PARTIALLY_RESOLVED');
    expect(mapCareerDashaProjectionState({ ...canonical, canonical: { ...complete, resolutionStatus: 'NOT_ASSESSED' } }).state)
      .toBe('PARTIALLY_RESOLVED');
  });

  it('classifies every upstream C9 temporal diagnostic, including missing and fallback', async () => {
    const { readFileSync } = await import('node:fs');
    const { temporalDiagnosticClassification } = await import('../buildDashaTimingViewModel');
    const files = ['careerDashaActivationTypes.ts', 'careerDashaActiveChain.ts', 'careerDashaTemporalSource.ts'];
    const codes = new Set(files.flatMap(file => [...readFileSync(new URL(
      '../../../domain/career/careerDasha/' + file, import.meta.url), 'utf8').matchAll(/'((?:C9_TEMPORAL_)[A-Z_]+)'/g)]
      .map(match => match[1])));
    expect(Object.keys(temporalDiagnosticClassification).sort()).toEqual([...codes].sort());
    expect(temporalDiagnosticClassification.C9_TEMPORAL_LEGACY_FALLBACK).toBe('TRACE_ONLY');
    expect(temporalDiagnosticClassification.C9_TEMPORAL_PERIOD_MISSING).toBe('MISSING_PERIOD');
  });
});
