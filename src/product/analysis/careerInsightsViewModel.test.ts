import { describe, it, expect } from 'vitest';
import {
  selectCareerInsightsViewModel,
  classifyEvidenceFamily,
  isB06SuppressedWindows,
  isPresentationSafeText,
  evaluateParticipantAdverseNaming
} from './careerInsightsViewModel';
import { selectCareerViewModel } from './careerViewModel';
import { createProductAnalysis } from './__tests__/testHelpers';
import { makePhase5bAnalyticalAxes, makePhase5bProfession, makePhase5bP4Interpretation, makePhase5bUnavailableEventTimeline } from './__tests__/careerPhase5bFixture';
import type {
  ProductAnalysis,
  ProductCareerProfessionRanking,
  ProductCareerEventTimeline,
  ProductDashaPeriod,
  ProductEvidence
} from './productAnalysisTypes';
import type { CareerProductAnalysis } from './productAnalysisTypes';

function evidence(
  id: string,
  source: string,
  direction: ProductEvidence['direction'] = 'SUPPORT',
  role: ProductEvidence['role'] = 'PRIMARY'
): ProductEvidence {
  return {
    id,
    title: `Title ${id}`,
    statement: `Statement ${id}`,
    direction,
    role,
    source
  };
}

function period(
  level: 'MD' | 'AD' | 'PD',
  evidenceIds: readonly string[],
  conditionAssessment?: 'FULL' | 'PARTIAL' | 'UNAVAILABLE' | string
): ProductDashaPeriod {
  return {
    level,
    planet: 'Jupiter',
    role: 'PRIMARY',
    direction: 'SUPPORT',
    effect: 'ACTIVATES',
    evidenceIds,
    statement: `${level} period.`,
    ...(conditionAssessment !== undefined
      ? { conditionAssessment: conditionAssessment as 'FULL' | 'PARTIAL' | 'UNAVAILABLE' }
      : {})
  };
}

function analysisWith(
  items: readonly ProductEvidence[],
  periods: readonly ProductDashaPeriod[] = []
): ProductAnalysis {
  const base = createProductAnalysis();
  return createProductAnalysis({
    career: {
      ...base.career,
      evidence: [...items],
      activation: {
        ...base.career.activation,
        dasha: {
          ...base.career.activation.dasha,
          periods: [...periods]
        }
      }
    }
  });
}

function insights(analysis: ProductAnalysis) {
  return selectCareerInsightsViewModel(analysis, selectCareerViewModel(analysis));
}

function insightsInLanguage(analysis: ProductAnalysis, language: string) {
  return selectCareerInsightsViewModel(
    analysis,
    selectCareerViewModel(analysis),
    { language }
  );
}

describe('classifyEvidenceFamily', () => {
  it('maps verified ordinary literals', () => {
    expect(classifyEvidenceFamily('C4_STRUCTURAL_REASONING')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C8')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C10_D10')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('C11')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B01-AXIS-PROJECTION-v1')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B02-OUTCOME-QUALIFICATION-01')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B05-DUAL-POTENTIAL-v1')).toBe('ORDINARY');
    expect(classifyEvidenceFamily('B06-EVENT-SPECIFIC-TIMELINE-v1')).toBe('ORDINARY');
  });

  it('maps C9 period-condition and B04 participant literals', () => {
    expect(classifyEvidenceFamily('C9_DASHA')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('CAREER_C9_DASHA_RESULT')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('c9_dasha')).toBe('C9_PERIOD_CONDITION');
    expect(classifyEvidenceFamily('B04')).toBe('B04_PARTICIPANT');
    expect(classifyEvidenceFamily('B04-PROFESSION-RANKING-v1')).toBe('B04_PARTICIPANT');
  });

  it('fails closed on unknown, empty and stage-token-only sources', () => {
    expect(classifyEvidenceFamily('CAREER_ENGINE')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('D1')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('D10')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('DASHA')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('USER_REPORTED')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('C9_DASHA_EXTRA')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily('')).toBe('UNKNOWN');
    expect(classifyEvidenceFamily(undefined)).toBe('UNKNOWN');
  });
});

describe('isPresentationSafeText', () => {
  it('rejects UPPER_SNAKE enum tokens and accepts prose', () => {
    expect(isPresentationSafeText('CAREER_ENGINE')).toBe(false);
    expect(isPresentationSafeText('B04_PROFESSION_RANKING')).toBe(false);
    expect(isPresentationSafeText('Executive Trajectory')).toBe(true);
    expect(isPresentationSafeText('D10 confirms strong status.')).toBe(true);
    expect(isPresentationSafeText('')).toBe(false);
    expect(isPresentationSafeText(undefined)).toBe(false);
  });
});

describe('isB06SuppressedWindows', () => {
  it('detects suppression diagnostics only', () => {
    expect(isB06SuppressedWindows(['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED'])).toBe(true);
    expect(isB06SuppressedWindows(['NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE'])).toBe(true);
    expect(isB06SuppressedWindows(['NO_P2_09B_SOURCE_WINDOWS_AVAILABLE'])).toBe(false);
    expect(isB06SuppressedWindows(['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED'])).toBe(false);
    expect(isB06SuppressedWindows([])).toBe(false);
  });
});

describe('selectCareerInsightsViewModel evidence eligibility', () => {
  it('suppresses evidence whose occurrence id has an identity conflict', () => {
    const base = createProductAnalysis();
    const conflicted = evidence('ev_conflict', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        evidence: [
          conflicted,
          { ...conflicted, direction: 'CHALLENGE' as const }
        ]
      }
    });

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.challenges.factors).toHaveLength(0);
    // First-wins dedup keeps the SUPPORT survivor; only its routed section
    // reports suppression.
    expect(model.strengths.hasSuppressedFactors).toBe(true);
    expect(model.challenges.hasSuppressedFactors).toBe(false);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_conflict', reason: 'IDENTITY_CONFLICT' }
    ]);
  });

  it('sets hasSuppressedFactors only on the section the suppressed occurrence routed to', () => {
    const analysis = analysisWith([
      evidence('ev_ok', 'C4_STRUCTURAL_REASONING', 'SUPPORT'),
      evidence('ev_bad', 'CAREER_ENGINE', 'CHALLENGE')
    ]);

    const model = insights(analysis);
    expect(model.strengths.hasSuppressedFactors).toBe(false);
    expect(model.challenges.hasSuppressedFactors).toBe(true);
    expect(model.strengths.factors).toHaveLength(1);
    expect(model.challenges.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_bad', reason: 'LINKAGE_UNRESOLVED' }
    ]);
  });

  it('does not treat ordinary evidence as condition-dependent even when period-linked', () => {
    const ordinary = evidence('ev_ordinary', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const analysis = analysisWith([ordinary], [
      period('MD', ['ev_ordinary']) // no conditionAssessment at all
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(1);
    expect(model.strengths.factors[0].eligibility).toBe('DISPLAYABLE');
    expect(model.strengths.hasSuppressedFactors).toBe(false);
    expect(model.suppressionDiagnostics).toHaveLength(0);
  });

  it('suppresses unknown-family evidence regardless of period linkage', () => {
    const unknown = evidence('ev_unknown', 'CAREER_ENGINE', 'SUPPORT');
    const analysis = analysisWith([unknown], [
      period('MD', ['ev_unknown'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_unknown', reason: 'LINKAGE_UNRESOLVED' }
    ]);
  });

  it('suppresses B04 participant evidence without verified participant linkage', () => {
    const participant = evidence('ev_b04', 'B04-PROFESSION-RANKING-v1', 'CHALLENGE');
    const analysis = analysisWith([participant], [
      period('MD', ['ev_b04'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.challenges.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_b04', reason: 'LINKAGE_UNRESOLVED' }
    ]);
  });

  it('marks C9 evidence DISPLAYABLE only when every linked period is FULL', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'FULL'),
      period('AD', ['ev_c9'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(1);
    expect(model.strengths.factors[0].eligibility).toBe('DISPLAYABLE');
  });

  it('marks C9 evidence PARTIAL when any linked period is PARTIAL', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'CHALLENGE');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'FULL'),
      period('AD', ['ev_c9'], 'PARTIAL')
    ]);

    const model = insights(analysis);
    expect(model.challenges.factors).toHaveLength(1);
    expect(model.challenges.factors[0].eligibility).toBe('PARTIAL');
    expect(model.challenges.hasSuppressedFactors).toBe(false);
  });

  it.each([
    ['UNAVAILABLE', 'ASSESSMENT_UNAVAILABLE'],
    ['missing', 'ASSESSMENT_MISSING'],
    ['malformed', 'ASSESSMENT_MISSING']
  ])('suppresses C9 evidence with reason %s -> %s', (_label, reason) => {
    const assessment = _label === 'missing' ? undefined : _label;
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], assessment)
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'ev_c9', reason }]);
  });

  it('suppresses C9 evidence with no verified period linkage', () => {
    const c9 = evidence('ev_c9', 'C9_DASHA', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_other'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_c9', reason: 'LINKAGE_UNRESOLVED' }
    ]);
  });

  it('applies the most restrictive assessment across multiple linked periods', () => {
    const c9 = evidence('ev_c9', 'CAREER_C9_DASHA_RESULT', 'SUPPORT');
    const analysis = analysisWith([c9], [
      period('MD', ['ev_c9'], 'PARTIAL'),
      period('AD', ['ev_c9'], 'UNAVAILABLE'),
      period('PD', ['ev_c9'], 'FULL')
    ]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toEqual([
      { evidenceId: 'ev_c9', reason: 'ASSESSMENT_UNAVAILABLE' }
    ]);
  });

  it('excludes non-SUPPORT/CHALLENGE directions from both sections and diagnostics', () => {
    const mixed = evidence('ev_mixed', 'C4_STRUCTURAL_REASONING', 'MIXED');
    const neutral = evidence('ev_neutral', 'CAREER_ENGINE', 'NEUTRAL');
    const analysis = analysisWith([mixed, neutral]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.challenges.factors).toHaveLength(0);
    expect(model.suppressionDiagnostics).toHaveLength(0);
    expect(model.strengths.hasSuppressedFactors).toBe(false);
    expect(model.challenges.hasSuppressedFactors).toBe(false);
  });

  it('keeps B01 risk as a separate aggregate, not an evidence occurrence', () => {
    const support = evidence('ev_support', 'C4_STRUCTURAL_REASONING', 'SUPPORT');
    const base = analysisWith([support]);
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        analyticalAxes: makePhase5bAnalyticalAxes()
      }
    });

    const model = insights(analysis);
    expect(model.riskAssessment).toBe('NO_ADVERSE_EVIDENCE_IN_AVAILABLE_SOURCES');
    expect(model.strengths.factors).toHaveLength(1);
    expect(model.challenges.factors).toHaveLength(0);
  });
});

describe('selectCareerInsightsViewModel direction candidates (§3.2)', () => {
  function withProfession(
    profession: NonNullable<CareerProductAnalysis['profession']>
  ): ProductAnalysis {
    const base = createProductAnalysis();
    return createProductAnalysis({
      career: { ...base.career, profession }
    });
  }

  function ranking(
    status: ProductCareerProfessionRanking['status'],
    rankedCandidates: ProductCareerProfessionRanking['rankedCandidates'] = []
  ): ProductCareerProfessionRanking {
    return { policyVersion: 'B04-PROFESSION-RANKING-v1', status, rankedCandidates, diagnostics: [] };
  }

  function rankedEntry(candidateId: string, rank: number, supportingCandidateIds: readonly string[] = []) {
    return {
      candidateId,
      domain: 'LEADERSHIP',
      family: 'EXECUTIVE_MANAGEMENT',
      rank,
      score: 10,
      scoreContributions: [],
      confidence: 'MEDIUM' as const,
      confidenceReasons: [],
      evidenceCoverage: { status: 'COMPLETE' as const, occurrenceCount: 1, semanticIdentityCount: 1, rootIdentityCount: 1, linkedSourceCount: 1 },
      supportingCandidateIds,
      ruleIds: [],
      supportingEvidenceOccurrenceIds: [],
      d10EvidenceOccurrenceIds: [],
      d10Direction: 'SUPPORT' as const,
      counterEvidenceOccurrenceIds: [],
      semanticIdentityKeys: [],
      rootIdentityKeys: [],
      d10Status: 'QUALIFIED' as const,
      reasons: [],
      counterEvidenceReasons: [],
      alternativeExplanation: ''
    };
  }

  it('preserves candidates with independent labels when ranking is UNAVAILABLE', () => {
    const profession = makePhase5bProfession();
    const analysis = withProfession({
      ...profession,
      ranking: ranking('UNAVAILABLE')
    });

    const model = insights(analysis);
    expect(model.profession.candidates).toHaveLength(1);
    const candidate = model.profession.candidates[0];
    expect(candidate.candidateId).toBe('cand_1');
    expect(candidate.family).toBe('EXECUTIVE_LEADERSHIP');
    expect(candidate.d10Status).toBe('QUALIFIED');
    expect(candidate.rankingEligibility).toBe('NOT_ESTABLISHED');
    expect(candidate.rankingResult).toBeUndefined();
    expect(model.profession.rankingStatus).toBe('UNAVAILABLE');
  });

  it('does not infer ranking eligibility from aggregate stageCounts', () => {
    const profession = makePhase5bProfession();
    // stageCounts claim every candidate was ranking-eligible and ranked, but
    // rankedCandidates is empty — eligibility must stay NOT_ESTABLISHED.
    const analysis = withProfession({
      ...profession,
      ranking: ranking('AVAILABLE', [])
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.rankingEligibility).toBe('NOT_ESTABLISHED');
    expect(candidate.rankingResult).toBeUndefined();
  });

  it('links a ranked candidate by candidateId and reports rank with partial flag', () => {
    const profession = makePhase5bProfession();
    const analysis = withProfession({
      ...profession,
      ranking: ranking('PARTIAL', [rankedEntry('cand_1', 2)])
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.rankingEligibility).toBe('ELIGIBLE');
    expect(candidate.rankingResult).toEqual({ rank: 2, partial: true });
  });

  it('matches candidates through supportingCandidateIds only', () => {
    // Default fixture candidate is 'cand_1'; it appears only in the ranked
    // entry's supportingCandidateIds, never as the ranked candidateId.
    const profession = makePhase5bProfession();
    const analysis = withProfession({
      ...profession,
      ranking: ranking('AVAILABLE', [rankedEntry('cand_primary', 1, ['cand_1'])])
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.candidateId).toBe('cand_1');
    expect(candidate.rankingEligibility).toBe('ELIGIBLE');
    expect(candidate.rankingResult).toEqual({ rank: 1, partial: false });
  });

  it('resolves multiple ranked entries referencing the same candidate by rankedCandidates order', () => {
    // cand_1 appears in supportingCandidateIds of two entries; the earliest
    // entry in rankedCandidates order wins (documented deterministic
    // resolution — the producer emits a total order and disjoint groups).
    const profession = makePhase5bProfession();
    const analysis = withProfession({
      ...profession,
      ranking: ranking('AVAILABLE', [
        rankedEntry('cand_a', 1, ['cand_1']),
        rankedEntry('cand_b', 2, ['cand_1'])
      ])
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.candidateId).toBe('cand_1');
    expect(candidate.rankingEligibility).toBe('ELIGIBLE');
    expect(candidate.rankingResult).toEqual({ rank: 1, partial: false });
  });

  it('resolves conflicting direct and supporting links by rankedCandidates order', () => {
    // cand_1 is the direct candidateId of a later entry and a supporting id
    // of an earlier one; the earlier entry still wins regardless of match kind.
    const profession = makePhase5bProfession();
    const analysis = withProfession({
      ...profession,
      ranking: ranking('PARTIAL', [
        rankedEntry('cand_primary', 3, ['cand_1']),
        rankedEntry('cand_1', 1)
      ])
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.rankingEligibility).toBe('ELIGIBLE');
    expect(candidate.rankingResult).toEqual({ rank: 3, partial: true });
  });

  it('keeps D10 qualification independent of ranking result', () => {
    const base = makePhase5bProfession();
    const candidates = base.candidates.map(c => ({
      ...c,
      d10Qualification: {
        status: 'PARTIAL',
        direction: 'SUPPORT' as const,
        effects: ['QUALIFIES' as const],
        evidenceOccurrenceIds: [],
        counterEvidenceOccurrenceIds: [],
        rootIdentityKeys: []
      }
    }));
    const analysis = withProfession({
      ...base,
      candidates: candidates as unknown as typeof base.candidates,
      ranking: ranking('UNAVAILABLE')
    });

    const model = insights(analysis);
    const candidate = model.profession.candidates[0];
    expect(candidate.d10QualificationStatus).toBe('PARTIAL');
    expect(candidate.rankingResult).toBeUndefined();
    expect(candidate.rankingEligibility).toBe('NOT_ESTABLISHED');
  });
});

describe('selectCareerInsightsViewModel confidence provenance', () => {
  it('reports C11_SYNTHESIS only when a C11 confidence is supplied', () => {
    const model = insights(createProductAnalysis());
    expect(model.outlook.confidenceSource).toBe('C11_SYNTHESIS');
    expect(model.outlook.confidence).toBe('HIGH');
  });

  it('reports UNAVAILABLE — never a natal fallback — when C11 confidence is absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        synthesis: {
          ...base.career.synthesis,
          confidence: undefined
        } as CareerProductAnalysis['synthesis']
      }
    });

    const model = insights(analysis);
    expect(model.outlook.confidenceSource).toBe('UNAVAILABLE');
    expect(model.outlook.confidence).toBeUndefined();
    // Natal confidence remains available only as labelled natal context.
    expect(model.outlook.natalConfidence).toBe('HIGH');
    expect(model.outlook.natalStrength).toBe('STRONG');
  });

  it('reports UNAVAILABLE when the whole synthesis is absent', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: { ...base.career, synthesis: undefined }
    });

    const model = insights(analysis);
    expect(model.outlook.confidenceSource).toBe('UNAVAILABLE');
    expect(model.outlook.verdictExists).toBe(false);
  });
});

describe('selectCareerInsightsViewModel timing states', () => {
  it('marks transit present with status, effect and safe statement', () => {
    const model = insights(createProductAnalysis());
    expect(model.transit.present).toBe(true);
    expect(model.transit.status).toBe('AVAILABLE');
    expect(model.transit.effect).toBe('TRIGGER');
    expect(model.transit.statement?.text).toBe('Saturn transits natal 3rd house.');
    expect(model.transit.statement?.localeAvailable).toBe(true);
  });

  it('keeps transit unavailable distinct from present', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        activation: {
          ...base.career.activation,
          transit: { status: 'UNAVAILABLE', effect: 'UNKNOWN' }
        }
      }
    });

    const model = insights(analysis);
    expect(model.transit.present).toBe(true);
    expect(model.transit.status).toBe('UNAVAILABLE');
    expect(model.transit.statement).toBeUndefined();
  });

  it('drops unsafe enum-token prose from user-facing narrative fields', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: {
          ...base.career.promise,
          headline: 'CAREER_ENGINE_BROKEN'
        },
        d10: { relationship: 'CONFIRMS', statement: 'HAS_UNDERSCORE_TOKEN' },
        synthesis: {
          ...base.career.synthesis!,
          headline: 'B04_PROFESSION_RANKING_V1'
        }
      }
    });

    const model = insights(analysis);
    expect(model.outlook.natalHeadline).toBeUndefined();
    expect(model.d10.statement).toBeUndefined();
  });
});

describe('selectCareerInsightsViewModel narrative locale gate', () => {
  it('marks English-only narrative locale-unavailable under hi', () => {
    const model = insightsInLanguage(createProductAnalysis(), 'hi');
    expect(model.outlook.natalHeadline?.text).toBe('Executive Trajectory');
    expect(model.outlook.natalHeadline?.localeAvailable).toBe(false);
    expect(model.d10.statement?.localeAvailable).toBe(false);
    expect(model.manifestations[0]?.localeAvailable).toBe(false);
    expect(model.expression.primaryStyle?.localeAvailable).toBe(false);
    expect(model.transit.statement?.localeAvailable).toBe(false);
    expect(model.dasha.periods.every(period => period.statement?.localeAvailable === false)).toBe(true);
  });

  it('marks narrative locale-available under en and when the default is used', () => {
    const explicit = insightsInLanguage(createProductAnalysis(), 'en');
    const implicit = insights(createProductAnalysis());
    for (const model of [explicit, implicit]) {
      expect(model.outlook.natalHeadline?.localeAvailable).toBe(true);
      expect(model.d10.statement?.localeAvailable).toBe(true);
      expect(model.transit.statement?.localeAvailable).toBe(true);
    }
  });

  it('accepts Devanagari narrative under hi', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: { ...base.career.promise, headline: 'मजबूत करियर संकेत' }
      }
    });

    const model = insightsInLanguage(analysis, 'hi');
    expect(model.outlook.natalHeadline).toEqual({
      text: 'मजबूत करियर संकेत',
      localeAvailable: true
    });
  });

  it('still drops unsafe enum-token narrative under hi', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: { ...base.career.promise, headline: 'CAREER_ENGINE_BROKEN' }
      }
    });

    const model = insightsInLanguage(analysis, 'hi');
    expect(model.outlook.natalHeadline).toBeUndefined();
  });

  it('applies the hi policy to region-tagged Hindi locales', () => {
    const model = insightsInLanguage(createProductAnalysis(), 'hi-IN');
    expect(model.outlook.natalHeadline?.localeAvailable).toBe(false);
  });

  it.each(['fr', 'fr-FR', 'es'])('fails closed for unsupported narrative locale %s', language => {
    const model = insightsInLanguage(createProductAnalysis(), language);
    expect(model.outlook.natalHeadline?.localeAvailable).toBe(false);
    expect(model.d10.statement?.localeAvailable).toBe(false);
    expect(model.transit.statement?.localeAvailable).toBe(false);
  });

  it('allows mixed-script Hindi under the documented script heuristic', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        promise: { ...base.career.promise, headline: 'करियर में leadership के संकेत' }
      }
    });
    expect(insightsInLanguage(analysis, 'hi').outlook.natalHeadline).toEqual({
      text: 'करियर में leadership के संकेत',
      localeAvailable: true
    });
  });
});

describe('selectCareerInsightsViewModel DTO narrowing', () => {
  it('does not leak source projection fields into expression, dasha, d10 or pathways', () => {
    const model = insights(createProductAnalysis());

    expect(model.expression).not.toHaveProperty('available');
    expect(model.expression).not.toHaveProperty('coverageSummary');
    expect(model.dasha).not.toHaveProperty('md');
    expect(model.dasha).not.toHaveProperty('ad');
    expect(model.dasha).not.toHaveProperty('pd');
    expect(model.dasha.periods.length).toBeGreaterThan(0);
    for (const period of model.dasha.periods) {
      expect(period).not.toHaveProperty('evidence');
      expect(period).not.toHaveProperty('evidenceIds');
      expect(period).not.toHaveProperty('diagnostics');
      expect(period).not.toHaveProperty('reasonText');
    }
    expect(Object.keys(model.d10).sort()).toEqual(
      model.d10.statement ? ['relationship', 'statement'] : ['relationship']
    );
  });
});


describe('PR-139 follow-up: adverse naming is independent of eligibility', () => {
  it.each([
    [true, 'FULL', 'WEAK', true],
    [true, 'FULL', 'AFFLICTED', true],
    [true, 'FULL', 'STRONG', false],
    [true, 'FULL', 'NEUTRAL', false],
    [true, 'PARTIAL', 'WEAK', false],
    [true, 'PARTIAL', 'AFFLICTED', false],
    [true, 'UNAVAILABLE', 'WEAK', false],
    [true, undefined, 'WEAK', false],
    [true, 'malformed', 'WEAK', false],
    [true, 'FULL', undefined, false],
    [true, 'FULL', 'malformed', false],
    [false, 'FULL', 'WEAK', false],
    [false, 'FULL', 'AFFLICTED', false]
  ] as const)('permits naming for linkage=%s assessment=%s condition=%s: %s',
    (linkage, assessment, condition, expected) => {
      expect(evaluateParticipantAdverseNaming(linkage, assessment, condition)).toBe(expected);
    });

  it('retains ordinary DISPLAYABLE challenge narrative rather than blanking the whole direction', () => {
    const item = {
      ...evidence('ordinary-challenge', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      statement: 'The tenth-house relationship challenges career development.'
    };
    const factor = insights(analysisWith([item])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.explanation).toEqual({ text: item.statement, localeAvailable: true });
  });

  it('retains an ordinary structural challenge that mentions a planet without asserting an adverse condition', () => {
    const item = {
      ...evidence('structural-challenge', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      planet: 'Saturn',
      statement: 'Saturn forms a challenging relationship with the tenth house.'
    };
    const factor = insights(analysisWith([item])).challenges.factors[0];
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.explanation.text).toBe(item.statement);
  });

  it('does not treat ordinary missing assessment as suppression, but withholds unverified named adverse prose', () => {
    const item = {
      ...evidence('unverified-adverse', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      planet: 'Saturn',
      statement: 'Saturn is weak.'
    };
    const model = insights(analysisWith([item]));
    expect(model.challenges.factors[0]).toMatchObject({ eligibility: 'DISPLAYABLE', neutralCopy: true });
    expect(model.challenges.factors[0].evidence.explanation.text).toBe('');
    expect(model.suppressionDiagnostics).toEqual([]);
  });

  it.each(['FULL', 'PARTIAL'] as const)('gates named C9 prose on linked reason and %s assessment', assessment => {
    const item = {
      ...evidence('linked-adverse', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter is afflicted.'
    };
    const linkedPeriod: ProductDashaPeriod = {
      ...period('MD', [item.id], assessment),
      reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'AFFLICTED' }
    };
    const factor = insights(analysisWith([item], [linkedPeriod])).challenges.factors[0];
    expect(factor.eligibility).toBe(assessment === 'FULL' ? 'DISPLAYABLE' : 'PARTIAL');
    expect(factor.neutralCopy).toBe(assessment !== 'FULL');
    expect(factor.evidence.explanation.text).toBe(assessment === 'FULL' ? item.statement : '');
  });

  it('does not allow named C9 prose solely on a FULL period without the recorded condition', () => {
    const item = {
      ...evidence('no-condition', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter is weak.'
    };
    const factor = insights(analysisWith([item], [period('MD', [item.id], 'FULL')])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(true);
  });

  it('never lets the condition of one linked planet authorize adverse prose about another', () => {
    const item = {
      ...evidence('other-planet', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Saturn is afflicted.'
    };
    const linkedPeriod: ProductDashaPeriod = {
      ...period('MD', [item.id], 'FULL'),
      reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'WEAK' }
    };
    const factor = insights(analysisWith([item], [linkedPeriod])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(true);
    expect(factor.evidence.explanation.text).toBe('');
  });

  it('does not borrow a C9 period condition to authorize an ordinary participant claim', () => {
    const item = {
      ...evidence('ordinary-planet', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter is weak.'
    };
    const linkedPeriod: ProductDashaPeriod = {
      ...period('MD', [item.id], 'FULL'),
      reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'WEAK' }
    };
    const factor = insights(analysisWith([item], [linkedPeriod])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(true);
  });

  it('neutralizes C9 challenge prose with adverse phrasing outside ADVERSE_CONDITION_WORDS', () => {
    // "difficult dignity" is not a requiresGate token, so the prose-based
    // path alone would retain the narrative. Structured linkage is the sole
    // naming authority for C9 challenges: without a verified adverse
    // condition the copy must still be neutralized.
    const item = {
      ...evidence('unlisted-adverse', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter sits in a difficult dignity'
    };
    const factor = insights(analysisWith([item], [
      period('MD', [item.id], 'FULL')
    ])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(true);
    expect(factor.evidence.explanation.text).toBe('');
  });

  it('retains named C9 challenge prose when verified linkage establishes FULL adverse naming', () => {
    const item = {
      ...evidence('verified-adverse', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: 'Jupiter is weak'
    };
    const linkedPeriod: ProductDashaPeriod = {
      ...period('MD', [item.id], 'FULL'),
      reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'WEAK' }
    };
    const factor = insights(analysisWith([item], [linkedPeriod])).challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.explanation.text).toBe(item.statement);
  });

  it('ignores a non-identity diagnostic at the same occurrence ID', () => {
    const analysis = analysisWith([evidence('ev_valid', 'C4_STRUCTURAL_REASONING')]);
    const vm = selectCareerViewModel(analysis);
    // Deliberately exercise an unexpected future/foreign diagnostic at the
    // runtime input boundary. Do not extend the canonical diagnostic union.
    const source = {
      ...vm,
      evidenceDiagnostics: [{
        code: 'UNRELATED_TEST_DIAGNOSTIC', evidenceId: 'ev_valid', conflictingFields: ['direction']
      }]
    } as unknown as typeof vm;
    const model = selectCareerInsightsViewModel(analysis, source);
    expect(model.strengths.factors.map(factor => factor.evidence.id)).toEqual(['ev_valid']);
    expect(model.suppressionDiagnostics).toEqual([]);
    expect(model.strengths.hasSuppressedFactors).toBe(false);
  });
});

describe('PR-139 follow-up: B06 presentation state precedence', () => {
  const candidateWindow: ProductCareerEventTimeline['genericWindows'][number] = {
    windowId: 'test-window',
    sourceEventId: 'test-event',
    genericType: 'CAREER_CONDITIONAL_WINDOW',
    status: 'GENERIC_CANDIDATE_WINDOW',
    specificEventInference: 'NOT_MADE',
    timing: { type: 'DASHA_PERIOD_WINDOW', start: '2025-01-01T00:00:00.000Z', end: '2025-02-01T00:00:00.000Z' },
    opportunityId: null,
    activationId: 'test-activation',
    qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
    conditions: [],
    counterEvidenceOccurrenceIds: [],
    evidence: { semanticIdentityIds: [], occurrenceIds: [], rootIdentityKeys: [], ruleIds: [] },
    limitations: []
  };

  const statuses = ['UNAVAILABLE', 'PARTIAL', 'GENERIC_WINDOWS_ONLY'] as const;
  const diagnostics = [
    [],
    ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED'],
    ['UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED'],
    ['NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE'],
    ['EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED', 'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED', 'NO_NATAL_LINKED_GENERIC_WINDOWS_AVAILABLE']
  ] as const;
  const matrix = statuses.flatMap(status =>
    [false, true].flatMap(hasWindows => diagnostics.map(codes => ({
      status, hasWindows, codes,
      expected: status === 'UNAVAILABLE' ? 'UNAVAILABLE' :
        codes.some(code => code !== 'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED') ? 'SUPPRESSED' :
        hasWindows ? 'WINDOWS_AVAILABLE' : 'EXECUTED_EMPTY'
    })))
  );

  it.each(matrix)('maps $status windows=$hasWindows diagnostics=$codes to $expected', ({ status, hasWindows, codes, expected }) => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({ career: {
      ...base.career,
      eventTimeline: {
        ...makePhase5bUnavailableEventTimeline(),
        status,
        genericWindows: hasWindows ? [candidateWindow] : [],
        diagnostics: codes
      }
    } });
    const model = insights(analysis);
    expect(model.eventTimelineState).toBe(expected);
    expect(model.eventTimeline?.status).toBe(status);
    expect(model.eventTimeline?.genericWindows).toEqual(expected === 'WINDOWS_AVAILABLE'
      ? [{ genericType: candidateWindow.genericType, timing: candidateWindow.timing }]
      : []);
    expect(model).not.toHaveProperty('eventTimelineDiagnostics');
    expect(model.eventTimeline).not.toHaveProperty('diagnostics');
    expect(model).not.toHaveProperty('eventsSuppressed');
  });

  it.each(diagnostics.map(codes => ({ codes })))('keeps absent source ABSENT even with diagnostics $codes', ({ codes }) => {
    // Supply diagnostics at the view-model boundary to exercise the
    // intentionally contradictory input without inventing a source result.
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({ career: { ...base.career, eventTimeline: undefined } });
    const vm = selectCareerViewModel(analysis);
    const model = selectCareerInsightsViewModel(analysis, {
      ...vm, eventTimelineDiagnostics: codes
    });
    expect(model.eventTimelineState).toBe('ABSENT');
    expect(model.eventTimeline).toBeUndefined();
  });
});

describe('PR-139 follow-up: P4 flags qualify explanation only', () => {
  const availabilityValues = ['AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'INSUFFICIENT'] as const;
  const matrix = availabilityValues.flatMap(availability =>
    [false, true].flatMap(p4Explainable =>
      [false, true].flatMap(p4SourcesSufficient =>
        [false, true].map(verdictExists => ({ availability, p4Explainable, p4SourcesSufficient, verdictExists }))
      )
    )
  );

  it.each(matrix)('keeps C11 unchanged for $availability explainable=$p4Explainable sufficient=$p4SourcesSufficient verdict=$verdictExists', ({
    availability, p4Explainable, p4SourcesSufficient, verdictExists
  }) => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({ career: {
      ...base.career,
      synthesis: verdictExists ? base.career.synthesis : undefined,
      integratedInterpretation: makePhase5bP4Interpretation({
        availability,
        sourcePresent: { c11: true, c8: true, c9: true, c10: true, transit: p4SourcesSufficient }
      })
    } });
    const vm = selectCareerViewModel(analysis);
    // Inject independent flags only at the selector boundary to test every
    // cross-product, including states the current producer does not emit.
    const source = { ...vm, interpretationStates: { ...vm.interpretationStates, p4Explainable, p4SourcesSufficient } };
    const model = selectCareerInsightsViewModel(analysis, source);
    const outlook = model.outlook;
    expect(outlook.verdictExists).toBe(verdictExists);
    expect(outlook.finalStatus).toBe(analysis.career.synthesis?.finalStatus);
    expect(outlook.finalDirection).toBe(analysis.career.synthesis?.finalDirection);
    expect(outlook.finalStrength).toBe(analysis.career.synthesis?.finalStrength);
    expect(outlook.confidence).toBe(analysis.career.synthesis?.confidence);
    expect(outlook.confidenceSource).toBe(verdictExists ? 'C11_SYNTHESIS' : 'UNAVAILABLE');
    expect(outlook.natalStrength).toBe(analysis.career.promise.strength);
    expect(outlook.natalConfidence).toBe(analysis.career.promise.confidence);
    expect(outlook.coverageComplete).toBe(vm.interpretationStates.coverageComplete);
    expect(outlook.p4Explainable).toBe(p4Explainable);
    expect(outlook.p4SourcesSufficient).toBe(p4SourcesSufficient);
    const canExplain = p4Explainable && (availability === 'AVAILABLE' || availability === 'PARTIAL');
    expect(outlook.p4Available).toBe(canExplain);
    expect(outlook.p4Explanation?.text).toBe(canExplain ? 'Integrated career explanation.' : undefined);
    expect(outlook.p4Summary?.text).toBe(canExplain ? 'Integrated career summary' : undefined);
    expect(outlook).not.toHaveProperty('headline');
  });

  it.each([false, true])('does not create explanation or change verdict when P4 is absent (%s)', verdictExists => {
    const base = createProductAnalysis();
    const model = insights(createProductAnalysis({ career: {
      ...base.career, synthesis: verdictExists ? base.career.synthesis : undefined,
      integratedInterpretation: undefined
    } }));
    expect(model.outlook.verdictExists).toBe(verdictExists);
    expect(model.outlook.p4Available).toBe(false);
    expect(model.outlook.p4Explainable).toBe(false);
    expect(model.outlook.p4SourcesSufficient).toBe(false);
    expect(model.outlook.p4Explanation).toBeUndefined();
  });
});


describe('PR-143 exact occurrence identity regressions', () => {
  it('does not suppress another occurrence sharing rule, planet, prose or an ID prefix', () => {
    const common = {
      ...evidence('occurrence', 'C4_STRUCTURAL_REASONING'),
      ruleId: 'RULE_SHARED',
      planet: 'Jupiter',
      statement: 'A structural relationship supports career development.'
    };
    const analysis = analysisWith([
      common, { ...common, direction: 'CHALLENGE' },
      { ...common, id: 'occurrence-extra' },
      { ...common, id: 'other-occurrence' }
    ]);
    const model = insights(analysis);
    expect(model.strengths.factors.map(f => f.evidence.id)).toEqual(['occurrence-extra', 'other-occurrence']);
    expect(model.challenges.factors).toEqual([]);
    expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'occurrence', reason: 'IDENTITY_CONFLICT' }]);
  });

  it('does not deduplicate the supplied VM a second time', () => {
    const analysis = analysisWith([evidence('exact', 'C4_STRUCTURAL_REASONING')]);
    const vm = selectCareerViewModel(analysis);
    // Deliberately exercise the input boundary; CareerViewModel owns dedup.
    const model = selectCareerInsightsViewModel(analysis, { ...vm, evidence: [...vm.evidence, ...vm.evidence] });
    expect(model.strengths.factors.map(f => f.evidence.id)).toEqual(['exact', 'exact']);
  });

  it('requires exact C9 occurrence linkage rather than a prefix or a shared planet', () => {
    const analysis = analysisWith([
      { ...evidence('c9-occurrence', 'C9_DASHA', 'CHALLENGE'), planet: 'Jupiter' },
      { ...evidence('c9-occurrence-extra', 'C9_DASHA', 'CHALLENGE'), planet: 'Jupiter' }
    ], [{
      ...period('MD', ['c9-occurrence-extra'], 'FULL'),
      reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'AFFLICTED' }
    }]);
    const model = insights(analysis);
    expect(model.challenges.factors.map(f => f.evidence.id)).toEqual(['c9-occurrence-extra']);
    expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'c9-occurrence', reason: 'LINKAGE_UNRESOLVED' }]);
  });

  it('prioritizes an exact identity conflict over a linked partial assessment', () => {
    const item = evidence('c9-conflict', 'C9_DASHA', 'CHALLENGE');
    const model = insights(analysisWith([item, { ...item, role: 'SUPPORTING' }], [
      period('MD', [item.id], 'PARTIAL')
    ]));
    expect(model.challenges.factors).toEqual([]);
    expect(model.suppressionDiagnostics).toEqual([{ evidenceId: item.id, reason: 'IDENTITY_CONFLICT' }]);
  });
});

describe('PR-143 independent adverse naming predicate cross-product', () => {
  const cases = [false, true].flatMap(linkage =>
    ['FULL', 'PARTIAL', 'UNAVAILABLE', undefined, 'malformed'].flatMap(assessment =>
      ['WEAK', 'AFFLICTED', 'STRONG', 'NEUTRAL', undefined, 'malformed'].map(condition => ({
        linkage, assessment, condition
      }))
    )
  );
  it.each(cases)('requires all three conditions: $linkage $assessment $condition', ({ linkage, assessment, condition }) => {
    expect(evaluateParticipantAdverseNaming(linkage, assessment, condition)).toBe(
      linkage === true && assessment === 'FULL' && (condition === 'WEAK' || condition === 'AFFLICTED')
    );
  });
});

describe('PR-143 P4 cannot fill missing C11 confidence', () => {
  it.each([false, true])('preserves confidence absence with C11 verdict present=%s and fully explainable P4', verdictExists => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        synthesis: { ...base.career.synthesis, finalStatus: verdictExists ? base.career.synthesis?.finalStatus : undefined, confidence: undefined },
        integratedInterpretation: makePhase5bP4Interpretation({
          availability: 'AVAILABLE',
          sourcePresent: { c11: true, c8: true, c9: true, c10: true, transit: true }
        })
      }
    });
    const model = insights(analysis);
    expect(model.outlook.verdictExists).toBe(verdictExists);
    expect(model.outlook.confidenceSource).toBe('UNAVAILABLE');
    expect(model.outlook.confidence).toBeUndefined();
    expect(model.outlook.p4Explainable).toBe(true);
    expect(model.outlook.p4SourcesSufficient).toBe(true);
    expect(model.outlook.natalConfidence).toBe(base.career.promise.confidence);
  });
});
