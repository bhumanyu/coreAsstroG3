import { describe, expect, it } from 'vitest';
import { calculateHoroscope } from '../../../engine/astroEngine';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import { interpretCareerV2 } from '../../../domain/career/CareerDomainInterpreterV2';
import type { DomainInterpretation } from '../../../domain/interpretation';
import type { CareerDashaCanonicalAnalysis } from '../../../domain/career/careerDasha/careerDashaCanonicalTypes';
import type { CareerDashaActivationEvidence } from '../../../domain/career/careerDasha/careerDashaActivationTypes';
import {
  G02_CHALLENGING_DASHA,
  GOLDEN_TEST_METHODOLOGY
} from '../../../domain/career/__tests__/golden/goldenCareerFixtures';
import { BOKARO_BIRTH_DETAILS } from '../../../test/fixtures/canonicalChart';
import { mapEvidenceItems } from '../productAnalysisMapper';
import { buildUserFacingEvidence } from '../../life-analysis/evidencePresentation';
import {
  HINDI_USER_FACING_COPY,
  type UserFacingCopyProvider
} from '../../life-analysis/userFacingInterpretation';
import { createProductAnalysis } from './testHelpers';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import type {
  ProductDashaPeriod,
  ProductEvidence
} from '../productAnalysisTypes';

/**
 * Producer-to-Insights adverse participant prose coverage.
 *
 * The C9 producer emits participant-specific condition findings (e.g.
 * "Planet MERCURY has weak condition ...") inside the canonical Dasha
 * activation hierarchy. This suite feeds the real BOKARO G02 production run
 * through buildUserFacingEvidence -> selectCareerViewModel ->
 * selectCareerInsightsViewModel and checks whether adverse participant prose
 * ever reaches a visible factor ungated, then exercises the verified C9
 * linkage path to show the naming gate is load-bearing rather than
 * defense-in-depth.
 */

// Mirrors the restriction-only prose patterns in careerInsightsViewModel.ts;
// kept independent so this test does not import selector internals.
const PLANET_NAME = /\b(?:sun|moon|mars|mercury|jupiter|venus|saturn|rahu|ketu)\b/i;
const ADVERSE_CONDITION_WORD =
  /\b(?:weak(?:ness|ened)?|afflict(?:ed|ion|ions)?|debilitat(?:ed|ion)|combust(?:ion)?|malefic)\b/i;

function hasAdverseParticipantProse(text: string): boolean {
  return PLANET_NAME.test(text) && ADVERSE_CONDITION_WORD.test(text);
}

interface BokaroProducerRun {
  readonly interpretation: DomainInterpretation;
  readonly evidence: readonly ProductEvidence[];
  readonly dasha: CareerDashaCanonicalAnalysis;
}

let cachedRun: BokaroProducerRun | undefined;

function runBokaroChallengingDasha(): BokaroProducerRun {
  if (cachedRun) return cachedRun;
  const horoscope = calculateHoroscope(BOKARO_BIRTH_DETAILS);
  const context = createAnalysisContext({
    asOf: G02_CHALLENGING_DASHA.asOf,
    methodology: GOLDEN_TEST_METHODOLOGY
  });
  const temporalState = resolveAnalysisTemporalState(horoscope, context);
  const interpretation = interpretCareerV2(horoscope, { context, temporalState });
  const dasha = interpretation.conclusionData?.internalArtifacts?.canonicalDashaAnalysis;
  if (!dasha) {
    throw new Error('BOKARO G02 production run did not expose the canonical C9 Dasha analysis.');
  }
  cachedRun = {
    interpretation,
    evidence: mapEvidenceItems(interpretation.evidence, 'CAREER'),
    dasha
  };
  return cachedRun;
}

function adverseConditionEvidence(): {
  readonly evidence: CareerDashaActivationEvidence;
  readonly period: CareerDashaCanonicalAnalysis['md'];
} {
  const { dasha } = runBokaroChallengingDasha();
  const evidence = dasha.hierarchy?.md?.evidence.find(item =>
    item.role === 'PLANETARY_CONDITION' && /weak condition/i.test(item.statement));
  const period = dasha.md;
  if (!evidence || !period?.reason || !period.conditionAssessment || !period.planet) {
    throw new Error('BOKARO G02 producer did not emit the expected adverse planetary-condition evidence.');
  }
  return { evidence, period };
}

function toProductEvidence(item: CareerDashaActivationEvidence): ProductEvidence {
  return {
    id: item.id,
    title: '',
    statement: item.statement,
    direction: item.direction ?? 'UNAVAILABLE',
    role: 'CHALLENGING',
    source: 'C9_DASHA',
    planet: item.planet ? String(item.planet) : undefined,
    ruleId: item.activationRuleIds[0]
  };
}

function toProductPeriod(
  period: CareerDashaCanonicalAnalysis['md'],
  evidenceId: string
): ProductDashaPeriod {
  return {
    level: 'MD',
    planet: period.planet ? String(period.planet) : undefined,
    role: 'PRIMARY',
    direction: period.direction,
    effect: period.effect,
    evidenceIds: [evidenceId],
    statement: period.statement,
    start: period.start,
    end: period.end,
    conditionAssessment: period.conditionAssessment,
    reason: period.reason
  };
}

interface InsightsOptions {
  readonly copy?: UserFacingCopyProvider;
  readonly language?: string;
}

function insightsFor(
  evidence: readonly ProductEvidence[],
  periods: readonly ProductDashaPeriod[],
  options?: InsightsOptions
) {
  const base = createProductAnalysis();
  const analysis = createProductAnalysis({
    career: {
      ...base.career,
      evidence: [...evidence],
      activation: {
        ...base.career.activation,
        dasha: { status: 'AVAILABLE', periods: [...periods] }
      }
    }
  });
  const vm = selectCareerViewModel(analysis, options?.copy);
  return {
    analysis,
    vm,
    model: selectCareerInsightsViewModel(
      analysis,
      vm,
      options?.language ? { language: options.language } : undefined
    )
  };
}

describe('producer-to-Insights adverse participant prose', () => {
  it('never renders canonical producer adverse participant prose ungated', () => {
    const { evidence } = runBokaroChallengingDasha();
    const { model } = insightsFor(evidence, []);

    // The producer does emit participant-specific adverse condition prose in
    // its user-facing projection; the selector must gate every occurrence.
    // Only SUPPORT/CHALLENGE occurrences can route into a visible factor;
    // neutral/mixed records are never routed to either section.
    const adverseProse = evidence.filter(item =>
      (item.direction === 'SUPPORT' || item.direction === 'CHALLENGE') &&
      hasAdverseParticipantProse(buildUserFacingEvidence(item).explanation));
    expect(adverseProse.length).toBeGreaterThan(0);

    const visible = [...model.strengths.factors, ...model.challenges.factors];
    for (const item of adverseProse) {
      const factor = visible.find(entry => entry.evidence.id === item.id);
      if (factor) {
        expect(factor.neutralCopy).toBe(true);
        expect(factor.evidence.title.text).toBe('');
        expect(factor.evidence.explanation.text).toBe('');
      } else {
        expect(model.suppressionDiagnostics).toContainEqual(
          expect.objectContaining({ evidenceId: item.id }));
      }
    }

    // The MD period record carrying the adverse period prose reaches the DTO
    // under the unverified 'DASHA' literal and is suppressed before the
    // naming gate can ever see it.
    const mdPeriodEvidence = evidence.find(item => item.id.includes('MAHADASHA:MERCURY'));
    expect(mdPeriodEvidence).toBeDefined();
    expect(model.suppressionDiagnostics).toContainEqual({
      evidenceId: mdPeriodEvidence!.id,
      reason: 'LINKAGE_UNRESOLVED'
    });
  });

  it('permits adverse participant naming only through verified FULL/WEAK C9 linkage', () => {
    const { evidence: adverse, period } = adverseConditionEvidence();
    expect(adverse.direction).toBe('CHALLENGE');
    expect(period.direction).toBe('CHALLENGE');

    const productEvidence = toProductEvidence(adverse);
    const producerProjection = buildUserFacingEvidence(productEvidence);
    // The producer's own output contains the adverse participant prose
    // ungated; only the selector decides whether it may render.
    expect(producerProjection.explanation).toContain('weak condition');
    expect(hasAdverseParticipantProse(producerProjection.explanation)).toBe(true);

    const mdPeriod = toProductPeriod(period, productEvidence.id);
    const { model } = insightsFor([productEvidence], [mdPeriod]);

    const factor = model.challenges.factors.find(entry => entry.evidence.id === productEvidence.id);
    expect(factor).toBeDefined();
    expect(factor!.eligibility).toBe('DISPLAYABLE');
    expect(factor!.neutralCopy).toBe(false);
    expect(factor!.evidence.explanation.text).toBe(producerProjection.explanation);
    expect(model.suppressionDiagnostics).toEqual([]);
  });

  it.each([
    ['moderate recorded condition', (period: ProductDashaPeriod): ProductDashaPeriod => ({
      ...period,
      reason: { ...period.reason!, condition: 'MODERATE' }
    })],
    ['partial condition assessment', (period: ProductDashaPeriod): ProductDashaPeriod => ({
      ...period,
      conditionAssessment: 'PARTIAL'
    })]
  ])('withholds adverse participant prose under %s', (_label, degrade) => {
    const { evidence: adverse, period } = adverseConditionEvidence();
    const productEvidence = toProductEvidence(adverse);
    const mdPeriod = degrade(toProductPeriod(period, productEvidence.id));
    const { model } = insightsFor([productEvidence], [mdPeriod]);

    const factor = model.challenges.factors.find(entry => entry.evidence.id === productEvidence.id);
    expect(factor).toBeDefined();
    expect(factor!.neutralCopy).toBe(true);
    expect(factor!.evidence.title.text).toBe('');
    expect(factor!.evidence.explanation.text).toBe('');
  });

  it('carries real canonical C9 period evidenceIds into verified adverse naming', () => {
    const { dasha } = runBokaroChallengingDasha();
    const { evidence: adverseRow, period: mdPeriod } = adverseConditionEvidence();

    // Real canonical periods and their actual evidenceIds: each hierarchy
    // activation's emitted evidence rows ARE the period's occurrence IDs.
    // They are carried verbatim — never reconstructed as a single-element
    // list and never re-derived from planet or rule matching.
    const levels = [
      { level: 'MD' as const, period: dasha.md, activation: dasha.hierarchy?.md },
      { level: 'AD' as const, period: dasha.ad, activation: dasha.hierarchy?.ad },
      { level: 'PD' as const, period: dasha.pd, activation: dasha.hierarchy?.pd }
    ];
    const periods: ProductDashaPeriod[] = [];
    const mappedEvidence: ProductEvidence[] = [];
    for (const { level, period, activation } of levels) {
      if (!activation) {
        throw new Error(`BOKARO G02 canonical Dasha analysis is missing the ${level} activation hierarchy.`);
      }
      const periodEvidenceIds = activation.evidence.map(item => item.id);
      // Hierarchy rows carry no `source` field; the mapper's fallbackDomain
      // supplies the producer-declared canonical provenance literal.
      const mapped = mapEvidenceItems(activation.evidence, 'C9_DASHA');
      expect(mapped.map(item => item.id)).toEqual(periodEvidenceIds);
      for (const item of mapped) buildUserFacingEvidence(item);
      mappedEvidence.push(...mapped);
      periods.push({
        level,
        planet: period.planet ? String(period.planet) : undefined,
        role: level === 'MD' ? 'PRIMARY' : level === 'AD' ? 'MODIFIER' : 'REFINEMENT',
        direction: period.direction,
        effect: period.effect,
        evidenceIds: periodEvidenceIds,
        statement: period.statement,
        start: period.start,
        end: period.end,
        ...(period.conditionAssessment !== undefined
          ? { conditionAssessment: period.conditionAssessment }
          : {}),
        ...(period.reason !== undefined ? { reason: period.reason } : {})
      });
    }

    // The adverse participant finding is a real emitted occurrence: its id is
    // one of the MD period's actual evidenceIds, not a fabricated link.
    const adverseId = adverseRow.id;
    const mdProductPeriod = periods.find(entry => entry.level === 'MD');
    expect(mdProductPeriod?.evidenceIds).toContain(adverseId);
    expect(mdPeriod.conditionAssessment).toBe('FULL');
    expect(['WEAK', 'AFFLICTED']).toContain(mdPeriod.reason?.condition);
    expect(mdPeriod.reason?.planet).toBe(mdPeriod.planet);

    const adverse = mappedEvidence.find(item => item.id === adverseId);
    expect(adverse).toBeDefined();
    const projection = buildUserFacingEvidence(adverse!);
    expect(adverse!.direction).toBe('CHALLENGE');
    expect(projection.explanation).toContain('weak condition');
    expect(hasAdverseParticipantProse(projection.explanation)).toBe(true);

    const { model } = insightsFor(mappedEvidence, periods);
    const factor = model.challenges.factors.find(entry => entry.evidence.id === adverseId);
    expect(factor).toBeDefined();
    expect(factor!.eligibility).toBe('DISPLAYABLE');
    expect(factor!.neutralCopy).toBe(false);
    expect(factor!.evidence.explanation.text).toBe(projection.explanation);
  });

  it('applies the adverse-naming gate identically to mixed-script Hindi participant prose', () => {
    const { evidence: adverse, period } = adverseConditionEvidence();
    const productEvidence = toProductEvidence(adverse);
    const mdPeriod = toProductPeriod(period, productEvidence.id);

    // Coverage limitation: no C9 producer path emits Devanagari adverse prose
    // in `evidence.statement` — producer statements are always English
    // ("Planet X has weak condition ..."), so `buildUserFacingEvidence`'s
    // `explanation` can never contain a Devanagari planet name. The genuine
    // mixed-script surface is the localized title: under
    // HINDI_USER_FACING_COPY (the provider CareerPage resolves for `hi`) the
    // planet label renders in Devanagari while the explanation keeps the
    // English adverse condition wording. The selector scans
    // title + explanation + technical.statement, so this exercises the same
    // adverse-naming gate on real mixed-script producer output rather than
    // fabricated statement text.
    const hindiProjection = buildUserFacingEvidence(productEvidence, HINDI_USER_FACING_COPY);
    const planetKey = String(adverse.planet ?? period.planet).toUpperCase();
    const hindiPlanetLabel = HINDI_USER_FACING_COPY.evidencePlanetLabels[planetKey];
    expect(hindiPlanetLabel).toBeDefined();
    expect(hindiProjection.title).toContain(hindiPlanetLabel!);
    expect(hindiProjection.title).toMatch(/[ऀ-ॿ]/);
    expect(hindiProjection.explanation).toContain('weak condition');
    expect(hasAdverseParticipantProse(hindiProjection.explanation)).toBe(true);

    const { model } = insightsFor([productEvidence], [mdPeriod], {
      copy: HINDI_USER_FACING_COPY,
      language: 'hi'
    });

    const factor = model.challenges.factors.find(entry => entry.evidence.id === productEvidence.id);
    expect(factor).toBeDefined();
    expect(factor!.eligibility).toBe('DISPLAYABLE');
    expect(factor!.neutralCopy).toBe(false);
    expect(factor!.evidence.title.text).toBe(hindiProjection.title);
    expect(factor!.evidence.title.localeAvailable).toBe(true);
    // The English-only producer explanation fails the `hi` Devanagari script
    // heuristic; the text still renders, flagged localeAvailable=false.
    expect(factor!.evidence.explanation.text).toBe(hindiProjection.explanation);
    expect(factor!.evidence.explanation.localeAvailable).toBe(false);
    expect(model.suppressionDiagnostics).toEqual([]);

    // The gate is linkage-authorized, not script-dependent: degrading the
    // recorded condition withholds the same mixed-script naming.
    const degraded = insightsFor(
      [productEvidence],
      [{ ...mdPeriod, reason: { ...mdPeriod.reason!, condition: 'MODERATE' } }],
      { copy: HINDI_USER_FACING_COPY, language: 'hi' }
    );
    const degradedFactor = degraded.model.challenges.factors
      .find(entry => entry.evidence.id === productEvidence.id);
    expect(degradedFactor).toBeDefined();
    expect(degradedFactor!.neutralCopy).toBe(true);
    expect(degradedFactor!.evidence.title.text).toBe('');
    expect(degradedFactor!.evidence.explanation.text).toBe('');
  });
});
