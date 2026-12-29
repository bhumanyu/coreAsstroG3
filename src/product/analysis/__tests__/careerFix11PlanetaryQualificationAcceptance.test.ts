import { beforeAll, describe, expect, it } from 'vitest';
import { projectPlanetaryQualification } from '../../../domain/career/planetaryQualification/planetStrengthQualificationIntegration';
import { qualifyPlanetStrengthWithTrace } from '../../../domain/career/planetaryQualification/planetStrengthQualification';
import { buildLifeAnalysisViewModel } from '../../life-analysis/lifeAnalysisMapper';
import type { LifeAnalysisCareerDetailViewModel } from '../../life-analysis/lifeAnalysisTypes';
import { mapEvidenceItems, mapProductAnalysis } from '../productAnalysisMapper';
import type { CareerProductAnalysis } from '../productAnalysisTypes';
import type { CareerConclusionData } from '../../../domain/career/careerTypes';
import { Planet } from '../../../types';
import { BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { createProductAnalysisService, type ProductAnalysisRun } from '../productAnalysisService';

describe('FIX-11E production planetary source projection', () => {
  let run: ProductAnalysisRun;
  beforeAll(async () => {
    run = await createProductAnalysisService().analyzeRun(BOKARO_BIRTH_DETAILS, {
      context: createAnalysisContext({ asOf: '2040-01-01T00:00:00.000Z' }),
      includeAiExplanation: false, includeSelectedPeriodAiExplanation: false
    });
    expect(run.analysis.status).not.toBe('ERROR');
  }, 120000);

  it('projects Rahu and Jupiter independently from the existing canonical pipeline', () => {
    const career = run.snapshot.pipelineState!.career!.conclusionData! as CareerConclusionData;
    const projections = run.analysis.career.planetaryQualifications!;
    expect(projections).toEqual(career.planetaryQualifications);
    expect(projections.map(row => row.planet)).toEqual([Planet.RAHU, Planet.JUPITER]);
    const jupiter = projections.find(row => row.planet === Planet.JUPITER)!;
    const rahu = projections.find(row => row.planet === Planet.RAHU)!;
    expect(jupiter.qualification.planet).toBe(Planet.JUPITER);
    expect(rahu.qualification.dignity.value?.planet).toBe(Planet.RAHU);
    expect(jupiter.qualification.shadbala.value?.planet).toBe(Planet.JUPITER);
    expect(jupiter.qualification.combustionDetected).toBe('DETECTED');
    expect(jupiter.combustionLink.status).toBe('LINKED');
    expect(jupiter.combustionLink.sourceReference?.producer).toBe('C6');
    expect(jupiter.combustionLink.sourceReference?.planet).toBe(Planet.JUPITER);
    expect(jupiter.combustionLink.careerEffectApplied).toBe('NOT_ASSESSED');
    expect(jupiter.c11Application).toBe('NOT_ASSESSED');
    expect(jupiter.qualification.aspects.status).not.toBe('INVALID_SOURCE');
  });

  it('is evaluation-order invariant and never mutates C4/C6/C9/C10/C11 or B-series records', () => {
    const career = run.snapshot.pipelineState!.career!.conclusionData! as CareerConclusionData;
    const artifacts = career.internalArtifacts!;
    const horoscope = run.snapshot.horoscope!;
    const c11 = career.canonicalCareerFinalSynthesis!;
    const foundation = career.natalFoundation!;
    const before = JSON.stringify({ artifacts, c11, foundation, axes: career.careerAnalyticalAxes,
      outcome: career.careerOutcomeAnalysis, events: career.careerEventTimeline });
    const project = (planet: Planet) => projectPlanetaryQualification(planet, horoscope, artifacts.natal, foundation, c11);
    const jupiter = project(Planet.JUPITER);
    const rahu = project(Planet.RAHU);
    expect([project(Planet.RAHU), project(Planet.JUPITER)]).toEqual([rahu, jupiter]);
    expect(JSON.stringify({ artifacts, c11, foundation, axes: career.careerAnalyticalAxes,
      outcome: career.careerOutcomeAnalysis, events: career.careerEventTimeline })).toBe(before);
    const related = foundation.planets.find(row => row.relationships.some(rel => rel.sourceStatus === 'VALID'))!;
    expect(related).toBeDefined();
    const projected = project(related.planet);
    expect(projected.careerRelationships.length).toBeGreaterThan(0);
    expect(new Set(projected.careerRelationships.map(row => row.sourceOccurrenceId)).size).toBe(projected.careerRelationships.length);
    const wrongTrace = artifacts.natal.condition.find(row => row.planet === Planet.RAHU)!.planetaryInfluenceTrace!;
    const rejected = qualifyPlanetStrengthWithTrace({ planet: Planet.JUPITER, horoscope }, wrongTrace);
    expect(rejected.aspects.status).toBe('INVALID_SOURCE');
    expect(rejected.conjunctions.status).toBe('INVALID_SOURCE');
    expect(rejected.shadbala).toEqual(jupiter.qualification.shadbala);
    if (jupiter.qualification.aspects.status === 'AVAILABLE') {
      expect(jupiter.qualification.aspects.value?.every(row => row.targetPlanet === Planet.JUPITER)).toBe(true);
    } else {
      expect(jupiter.qualification.aspects.value).toBeUndefined();
    }
    const missing = projectPlanetaryQualification(Planet.JUPITER, horoscope, {
      ...artifacts.natal, condition: artifacts.natal.condition.filter(row => row.planet !== Planet.JUPITER)
    }, foundation, c11);
    expect(missing.combustionLink.status).toBe('NOT_ASSESSED');
    expect(missing.qualification.combustionDetected).toBe('DETECTED');
    expect(missing.qualification.aspects.status).toBe('NOT_ASSESSED');
  });

  it('preserves canonical combustion detection on every failed C6 linkage', () => {
    const career = run.snapshot.pipelineState!.career!.conclusionData! as CareerConclusionData;
    const natal = career.internalArtifacts!.natal;
    const foundation = career.natalFoundation!;
    const c11 = career.canonicalCareerFinalSynthesis!;
    const planet = Planet.JUPITER;
    const condition = natal.condition.find(row => row.planet === planet)!;
    const foundationPlanet = foundation.planets.find(row => row.planet === planet)!;
    const assessment = foundationPlanet.assessments.find(row => row.dimension === 'combustion')!;
    const replaceCondition = (replacement: typeof condition) => ({
      ...natal, condition: natal.condition.map(row => row.planet === planet ? replacement : row)
    });
    const replaceAssessment = (replacement: typeof assessment) => ({
      ...foundation, planets: foundation.planets.map(row => row.planet === planet ? {
        ...row, assessments: row.assessments.map(item => item.dimension === 'combustion' ? replacement : item)
      } : row)
    });
    const assertLink = (status: 'NOT_ASSESSED' | 'INVALID_SOURCE', n = natal, f = foundation, c = c11) => {
      const result = projectPlanetaryQualification(planet, run.snapshot.horoscope!, n, f, c);
      expect(result.qualification.combustionDetected).toBe('DETECTED');
      expect(result.combustionLink).toEqual({ status, sourceOccurrenceIds: [], careerEffectApplied: 'NOT_ASSESSED' });
      expect(result.c11Application).toBe('NOT_ASSESSED');
    };
    assertLink('NOT_ASSESSED', { ...natal, condition: natal.condition.filter(row => row.planet !== planet) });
    assertLink('NOT_ASSESSED', replaceCondition({ ...condition, combustionAssessment: undefined, planetaryInfluenceTrace: undefined }));
    assertLink('NOT_ASSESSED', natal, { ...foundation, planets: foundation.planets.map(row => row.planet === planet
      ? { ...row, assessments: row.assessments.filter(item => item.dimension !== 'combustion') } : row) });
    assertLink('INVALID_SOURCE', replaceCondition({ ...condition, combustion: 'NOT_COMBUST' }));
    assertLink('INVALID_SOURCE', { ...natal, condition: [...natal.condition, condition] });
    assertLink('INVALID_SOURCE', natal, replaceAssessment({ ...assessment, value: 'NOT_COMBUST' }));
    assertLink('INVALID_SOURCE', natal, replaceAssessment({ ...assessment, sourceReference: { ...assessment.sourceReference, planet: Planet.RAHU } }));
    assertLink('INVALID_SOURCE', natal, replaceAssessment({ ...assessment, sourceReference: { ...assessment.sourceReference, producer: 'C4' } }));
    assertLink('INVALID_SOURCE', natal, replaceAssessment({ ...assessment, sourceReference: { ...assessment.sourceReference, path: 'unresolvable.path' } }));
    assertLink('INVALID_SOURCE', natal, { ...foundation, planets: foundation.planets.map(row => row.planet === planet
      ? { ...row, assessments: [...row.assessments, assessment] } : row) });
    // Use an existing eligible natal occurrence to exercise declared-reference validation.
    // This is a negative linkage fixture, not a new canonical combustion occurrence.
    const occurrence = foundationPlanet.evidenceOccurrences.find(row =>
      c11.sourceIds.includes(row.occurrenceId) && natal.evidence.some(item => item.sourceIds.includes(row.occurrenceId) &&
        c11.evidenceIds.includes(item.identityKey) && c11.evidenceIntegrity?.resolvedIdentities.includes(item.identityKey))) ??
      foundation.evidenceOccurrences.find(row => c11.sourceIds.includes(row.occurrenceId));
    expect(occurrence).toBeDefined();
    const id = occurrence!.occurrenceId;
    const linkedFoundation = replaceAssessment({ ...assessment, sourceOccurrenceIds: [id] });
    const f = { ...linkedFoundation, planets: linkedFoundation.planets.map(row => row.planet === planet &&
      !row.evidenceOccurrences.some(item => item.occurrenceId === id) ? { ...row, evidenceOccurrences: [...row.evidenceOccurrences, occurrence!] } : row) };
    assertLink('INVALID_SOURCE', natal, f, { ...c11, sourceIds: c11.sourceIds.filter(sourceId => sourceId !== id) });
    assertLink('INVALID_SOURCE', natal, f, { ...c11, sourceIds: [...c11.sourceIds, id] });
    assertLink('INVALID_SOURCE', natal, f, { ...c11, evidenceScopeCoverage: c11.evidenceScopeCoverage?.map(row =>
      row.scope === 'NATAL' ? { ...row, excludedIdentityIds: [...row.excludedIdentityIds, id,
        ...natal.evidence.filter(item => item.sourceIds.includes(id)).map(item => item.identityKey)] } : row) });
    assertLink('INVALID_SOURCE', natal, replaceAssessment({ ...assessment, sourceOccurrenceIds: [id, id] }));
  });

  it('preserves backward-compatible DTOs and exact detached source projections', () => {
    const state = run.snapshot.pipelineState!;
    const career = state.career!;
    const conclusion = career.conclusionData! as CareerConclusionData;
    const { planetaryQualifications, ...legacyConclusion } = conclusion;
    const build = (data: CareerConclusionData) => buildLifeAnalysisViewModel(state.lifeAnalysis!,
      { ...career, conclusionData: data }, state.wealth!, state.analysis!.evidence, state.temporalState?.dashaInterpretation?.current);
    const legacy = build(legacyConclusion);
    const current = build(conclusion);
    const legacyDetail: LifeAnalysisCareerDetailViewModel = legacy.careerDetail!;
    const currentDetail: LifeAnalysisCareerDetailViewModel = current.careerDetail!;
    expect(legacyConclusion).not.toHaveProperty('planetaryQualifications');
    expect(legacyDetail).not.toHaveProperty('planetaryQualifications');
    expect(currentDetail.planetaryQualifications).toEqual(planetaryQualifications);
    const { planetaryQualifications: detailProjection, ...detailWithout } = currentDetail;
    expect(detailProjection).toEqual(planetaryQualifications);
    expect(detailWithout).toEqual(legacyDetail);
    const map = (lifeAnalysisViewModel: typeof legacy) => mapProductAnalysis({
      birthDetails: run.snapshot.birthDetails, horoscope: run.snapshot.horoscope!, context: run.snapshot.context,
      lifeAnalysisViewModel, careerEvidence: mapEvidenceItems(career.evidence, 'CAREER'),
      temporalState: state.temporalState
    }).career;
    const oldProduct: CareerProductAnalysis = map(legacy);
    const newProduct: CareerProductAnalysis = map(current);
    expect(oldProduct).not.toHaveProperty('planetaryQualifications');
    expect(JSON.parse(JSON.stringify(oldProduct))).not.toHaveProperty('planetaryQualifications');
    const { planetaryQualifications: projected, ...productWithout } = newProduct;
    expect(productWithout).toEqual(oldProduct);
    expect(projected).toEqual(planetaryQualifications);
    expect(JSON.parse(JSON.stringify(projected))).toEqual(JSON.parse(JSON.stringify(planetaryQualifications)));
    for (const row of projected!) {
      expect(row.qualification).not.toHaveProperty('horoscope');
      expect(row.qualification).not.toHaveProperty('planetFacts');
      expect(row.qualification).not.toHaveProperty('birthDetails');
      expect(row.qualification.factors).toEqual(planetaryQualifications!.find(p => p.planet === row.planet)!.qualification.factors);
      expect(row.qualification.provenance).toEqual(planetaryQualifications!.find(p => p.planet === row.planet)!.qualification.provenance);
    }
    expect(newProduct.evidence).toEqual(oldProduct.evidence);
    expect(conclusion.planetaryQualifications).toEqual(planetaryQualifications);
  });

  it('does not introduce new C6/C11 evidence identities, source IDs, rule IDs or product votes', () => {
    const c11 = run.snapshot.pipelineState!.career!.conclusionData!.canonicalCareerFinalSynthesis!;
    const projections = run.analysis.career.planetaryQualifications!;
    for (const row of projections) {
      for (const ref of row.careerRelationships) {
        for (const id of ref.c11EvidenceIdentityIds) expect(c11.evidenceIds).toContain(id);
      }
      for (const id of row.combustionLink.sourceOccurrenceIds) expect(c11.sourceIds).toContain(id);
      expect(row.qualification.provenance.every(p => !p.c11Eligible)).toBe(true);
      expect(row.qualification.factors.every(f => f.careerEffect === 'NOT_ASSESSED')).toBe(true);
    }
    expect([...c11.evidenceIds, ...c11.sourceIds, ...c11.ruleIds].some(id => id.startsWith('PQ'))).toBe(false);
    expect(run.analysis.career.evidence.some(row => row.id.startsWith('PQ'))).toBe(false);
  });
});
