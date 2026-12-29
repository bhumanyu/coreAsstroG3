import { beforeAll, describe, expect, it } from 'vitest';
import { projectPlanetaryQualification } from '../../../domain/career/planetaryQualification/planetStrengthQualificationIntegration';
import { qualifyPlanetStrengthWithTrace } from '../../../domain/career/planetaryQualification/planetStrengthQualification';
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
    expect(jupiter.qualification.aspects.value?.every(row => row.targetPlanet === Planet.JUPITER)).toBe(true);
    const missing = projectPlanetaryQualification(Planet.JUPITER, horoscope, {
      ...artifacts.natal, condition: artifacts.natal.condition.filter(row => row.planet !== Planet.JUPITER)
    }, foundation, c11);
    expect(missing.combustionLink.status).toBe('NOT_ASSESSED');
    expect(missing.qualification.combustionDetected).toBe('DETECTED');
    expect(missing.qualification.aspects.status).toBe('NOT_ASSESSED');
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
