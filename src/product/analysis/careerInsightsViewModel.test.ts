import { describe, it, expect } from 'vitest';
import {
  selectCareerInsightsViewModel,
  classifyEvidenceFamily,
  isB06SuppressedWindows,
  isPresentationSafeText,
  evaluateParticipantAdverseNaming,
  type CareerInsightEventTimelineState
} from './careerInsightsViewModel';
import { selectCareerViewModel, type CareerEvidenceViewModel } from './careerViewModel';
import { createProductAnalysis } from './__tests__/testHelpers';
import { makePhase5bAnalyticalAxes, makePhase5bConfidenceMetadata, makePhase5bProfession, makePhase5bP4Interpretation, makePhase5bUnavailableEventTimeline } from './__tests__/careerPhase5bFixture';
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

  it('does not suppress a canonical occurrence for a whitespace-padded diagnostic identity', () => {
    const base = createProductAnalysis();
    const analysis = createProductAnalysis({
      career: {
        ...base.career,
        evidence: [evidence('occurrence-1', 'C4_STRUCTURAL_REASONING', 'SUPPORT')]
      },
      warnings: [{
        code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT',
        domain: 'CAREER',
        severity: 'INFO',
        message: 'Career evidence occurrence identity conflict.',
        evidenceId: ' occurrence-1 '
      }]
    });

    const model = insights(analysis);
    expect(model.suppressionDiagnostics).toEqual([]);
    expect(model.strengths.factors).toHaveLength(1);
    expect(model.strengths.hasSuppressedFactors).toBe(false);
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

  it('does not deduplicate the supplied VM a second time (selector-ownership boundary test)', () => {
    // Selector-ownership boundary: this deliberately violates the selector's
    // input contract by feeding it a VM whose evidence list was already
    // projected AND then duplicated. It documents that occurrence dedup is
    // owned by selectCareerViewModel — the Insights selector must not
    // re-deduplicate a supplied view model. The production-path counterpart
    // (duplicate canonical evidence through selectCareerViewModel) is the
    // next test.
    const analysis = analysisWith([evidence('exact', 'C4_STRUCTURAL_REASONING')]);
    const vm = selectCareerViewModel(analysis);
    const model = selectCareerInsightsViewModel(analysis, { ...vm, evidence: [...vm.evidence, ...vm.evidence] });
    expect(model.strengths.factors.map(f => f.evidence.id)).toEqual(['exact', 'exact']);
  });

  it('production path: duplicate canonical evidence survives exactly once through selectCareerViewModel', () => {
    // Two canonical records share one occurrence id and agree on every
    // producer-identity field (ruleId/direction/role), differing only in
    // provenance (derivedFromIds) and statement — a valid duplicate
    // projection per collectCareerEvidenceIdentityDiagnostics. The
    // first-wins survivor must appear exactly once in the Insights output.
    const first = {
      ...evidence('dup-prod', 'C4_STRUCTURAL_REASONING', 'SUPPORT'),
      statement: 'First canonical occurrence statement.',
      derivedFromIds: ['src_a']
    };
    const second = {
      ...first,
      statement: 'Second canonical occurrence statement.',
      derivedFromIds: ['src_b']
    };
    const analysis = analysisWith([first, second]);

    const vm = selectCareerViewModel(analysis);
    expect(vm.evidence.filter(item => item.id === 'dup-prod')).toHaveLength(1);
    expect(vm.evidenceDiagnostics).toEqual([]);

    const model = insights(analysis);
    expect(model.strengths.factors).toHaveLength(1);
    const factor = model.strengths.factors[0];
    expect(factor.evidence.id).toBe('dup-prod');
    // First-wins: the surviving occurrence is the first canonical record.
    expect(factor.evidence.explanation.text).toBe('First canonical occurrence statement.');
    expect(JSON.stringify(model.strengths.factors)).not.toContain('Second canonical occurrence statement.');
    expect(model.suppressionDiagnostics).toEqual([]);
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

describe('B06 eventTimeline five-state precedence cross-product', () => {
  const SUPPRESSION_DIAGNOSTIC = 'UNLINKED_OR_UNQUALIFIED_GENERIC_WINDOWS_SUPPRESSED';
  const NEUTRAL_DIAGNOSTIC = 'EVENT_SPECIFIC_TAXONOMY_NOT_VALIDATED';

  const makeWindow = (): ProductCareerEventTimeline['genericWindows'][number] => ({
    windowId: 'b06-window',
    sourceEventId: 'b06-event',
    genericType: 'CAREER_CONDITIONAL_WINDOW',
    status: 'GENERIC_CANDIDATE_WINDOW',
    specificEventInference: 'NOT_MADE',
    timing: { type: 'DASHA_PERIOD_WINDOW', start: '2025-01-01T00:00:00.000Z', end: '2025-02-01T00:00:00.000Z' },
    opportunityId: null,
    activationId: 'b06-activation',
    qualificationBasis: 'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION',
    conditions: [],
    counterEvidenceOccurrenceIds: [],
    evidence: { semanticIdentityIds: [], occurrenceIds: [], rootIdentityKeys: [], ruleIds: [] },
    limitations: []
  });

  type TimelineKind = 'ABSENT' | 'UNAVAILABLE' | 'PARTIAL' | 'GENERIC_WINDOWS_ONLY';
  const kinds: readonly TimelineKind[] = ['ABSENT', 'UNAVAILABLE', 'PARTIAL', 'GENERIC_WINDOWS_ONLY'];
  const diagnosticVariants = [
    { label: 'none', codes: [] as string[], suppresses: false },
    { label: 'unrelated', codes: [NEUTRAL_DIAGNOSTIC], suppresses: false },
    { label: 'suppression', codes: [SUPPRESSION_DIAGNOSTIC], suppresses: true },
    { label: 'suppression+unrelated', codes: [NEUTRAL_DIAGNOSTIC, SUPPRESSION_DIAGNOSTIC], suppresses: true }
  ] as const;

  // First-match precedence: ABSENT -> UNAVAILABLE -> SUPPRESSED ->
  // EXECUTED_EMPTY -> WINDOWS_AVAILABLE.
  function expectedState(kind: TimelineKind, suppresses: boolean, hasWindows: boolean): CareerInsightEventTimelineState {
    if (kind === 'ABSENT') return 'ABSENT';
    if (kind === 'UNAVAILABLE') return 'UNAVAILABLE';
    if (suppresses) return 'SUPPRESSED';
    return hasWindows ? 'WINDOWS_AVAILABLE' : 'EXECUTED_EMPTY';
  }

  function modelFor(kind: TimelineKind, diagnostics: readonly string[], hasWindows: boolean) {
    const base = createProductAnalysis();
    const eventTimeline = kind === 'ABSENT' ? undefined : (() => {
      const status = kind === 'UNAVAILABLE' ? 'UNAVAILABLE' as const
        : kind === 'PARTIAL' ? 'PARTIAL' as const
        : 'GENERIC_WINDOWS_ONLY' as const;
      return {
        ...makePhase5bUnavailableEventTimeline(),
        status,
        genericWindows: hasWindows ? [makeWindow()] : [],
        diagnostics
      };
    })();
    const analysis = createProductAnalysis({ career: { ...base.career, eventTimeline } });
    const vm = selectCareerViewModel(analysis);
    // An absent timeline carries no diagnostics upstream; inject them at the
    // selector boundary to exercise the contradictory input, matching the
    // established ABSENT-boundary pattern above.
    const source = kind === 'ABSENT' ? { ...vm, eventTimelineDiagnostics: [...diagnostics] } : vm;
    return selectCareerInsightsViewModel(analysis, source);
  }

  const rows = kinds.flatMap(kind =>
    diagnosticVariants.flatMap(variant =>
      [false, true].map(hasWindows => ({
        label: `${kind} diag=${variant.label} windows=${hasWindows}`,
        kind, variant, hasWindows,
        expected: expectedState(kind, variant.suppresses, hasWindows)
      }))
    )
  );

  it.each(rows)('$label -> $expected', ({ kind, variant, hasWindows, expected }) => {
    const model = modelFor(kind, variant.codes, hasWindows);
    expect(model.eventTimelineState).toBe(expected);
    if (kind === 'ABSENT') {
      expect(model.eventTimeline).toBeUndefined();
      return;
    }
    expect(model.eventTimeline?.status).toBe(kind);
    expect(model.eventTimeline?.genericWindows).toEqual(expected === 'WINDOWS_AVAILABLE'
      ? [{
          genericType: 'CAREER_CONDITIONAL_WINDOW',
          timing: { type: 'DASHA_PERIOD_WINDOW', start: '2025-01-01T00:00:00.000Z', end: '2025-02-01T00:00:00.000Z' }
        }]
      : []);
    // Diagnostics never leak into the presentation projection.
    expect(model).not.toHaveProperty('eventTimelineDiagnostics');
    expect(model.eventTimeline).not.toHaveProperty('diagnostics');
  });

  it.each(['PARTIAL', 'GENERIC_WINDOWS_ONLY'] as const)(
    'SUPPRESSED takes precedence over window presence for non-UNAVAILABLE status %s',
    status => {
      const model = modelFor(status, [SUPPRESSION_DIAGNOSTIC], true);
      expect(model.eventTimelineState).toBe('SUPPRESSED');
      expect(model.eventTimeline?.genericWindows).toEqual([]);
    }
  );

  it('UNAVAILABLE takes precedence over suppression diagnostics and windows', () => {
    const model = modelFor('UNAVAILABLE', [SUPPRESSION_DIAGNOSTIC], true);
    expect(model.eventTimelineState).toBe('UNAVAILABLE');
    expect(model.eventTimeline?.genericWindows).toEqual([]);
  });
});

describe('selector-level adverse-prose boundary', () => {
  const BENIGN = {
    title: 'Tenth-house structural observation',
    explanation: 'A neutral structural note about the career house.',
    statement: 'Neutral canonical producer statement.'
  };
  const ADVERSE = 'Jupiter is afflicted by this period.';

  const c9DeniedPeriod: ProductDashaPeriod = {
    ...period('MD', ['ev_boundary'], 'FULL'),
    // evaluateParticipantAdverseNaming(true, 'FULL', 'STRONG') === false: the
    // recorded condition is not adverse, so the structured-linkage gate must
    // deny participant naming regardless of what the prose claims.
    reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'STRONG' }
  };
  const c9AllowedPeriod: ProductDashaPeriod = {
    ...period('MD', ['ev_verified'], 'FULL'),
    reason: { code: 'CONDITION_CHALLENGES', planet: 'Jupiter', condition: 'WEAK' }
  };

  interface BoundaryScenario {
    readonly name: string;
    readonly source: string;
    readonly direction: 'SUPPORT' | 'CHALLENGE';
    readonly planet?: string;
    readonly periods: readonly ProductDashaPeriod[];
    readonly section: 'strengths' | 'challenges';
  }

  const scenarios: readonly BoundaryScenario[] = (['CHALLENGE', 'SUPPORT'] as const).flatMap(direction => [
    {
      name: `ordinary ${direction} (no participant linkage exists)`,
      source: 'C4_STRUCTURAL_REASONING',
      direction,
      periods: [] as readonly ProductDashaPeriod[],
      section: direction === 'SUPPORT' ? 'strengths' as const : 'challenges' as const
    },
    {
      name: `C9 ${direction} FULL-linked but recorded condition STRONG`,
      source: 'C9_DASHA',
      direction,
      planet: 'Jupiter',
      periods: [c9DeniedPeriod],
      section: direction === 'SUPPORT' ? 'strengths' as const : 'challenges' as const
    }
  ]);

  type Placement = 'title' | 'explanation' | 'technical.statement';
  const placements: readonly Placement[] = ['title', 'explanation', 'technical.statement'];

  const rows = scenarios.flatMap(scenario =>
    placements.map(placement => ({
      label: `${scenario.name} — adverse prose only in ${placement}`,
      scenario, placement
    }))
  );

  it.each(rows)('$label', ({ scenario, placement }) => {
    const item: ProductEvidence = {
      ...evidence('ev_boundary', scenario.source, scenario.direction),
      ...(scenario.planet ? { planet: scenario.planet } : {}),
      statement: BENIGN.statement
    };
    const analysis = analysisWith([item], scenario.periods);
    const vm = selectCareerViewModel(analysis);
    const target = vm.evidence.find(entry => entry.id === 'ev_boundary');
    expect(target).toBeDefined();
    // Adversarial prose is injected at the view-model boundary so each of the
    // three prose carriers participantConditionProse scans can be varied
    // independently: title, explanation and technical.statement.
    const mutated: CareerEvidenceViewModel = {
      ...target!,
      title: placement === 'title' ? ADVERSE : BENIGN.title,
      explanation: placement === 'explanation' ? ADVERSE : BENIGN.explanation,
      technical: {
        ...target!.technical,
        statement: placement === 'technical.statement' ? ADVERSE : BENIGN.statement
      }
    };
    const model = selectCareerInsightsViewModel(analysis, {
      ...vm,
      evidence: vm.evidence.map(entry => (entry.id === target!.id ? mutated : entry))
    });

    const section = model[scenario.section];
    expect(section.factors).toHaveLength(1);
    const factor = section.factors[0];
    expect(factor.neutralCopy).toBe(true);
    expect(factor.evidence.title).toEqual({ text: '', localeAvailable: false });
    expect(factor.evidence.explanation).toEqual({ text: '', localeAvailable: false });
    const serialized = JSON.stringify(section.factors);
    expect(serialized).not.toContain('afflicted');
    expect(serialized).not.toContain('Jupiter');
  });

  it('retains benign ordinary prose in all three carriers', () => {
    const item: ProductEvidence = {
      ...evidence('ev_benign', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      statement: BENIGN.statement
    };
    const analysis = analysisWith([item]);
    const vm = selectCareerViewModel(analysis);
    const target = vm.evidence.find(entry => entry.id === 'ev_benign')!;
    const mutated: CareerEvidenceViewModel = {
      ...target,
      title: BENIGN.title,
      explanation: BENIGN.explanation,
      technical: { ...target.technical, statement: BENIGN.statement }
    };
    const model = selectCareerInsightsViewModel(analysis, {
      ...vm,
      evidence: vm.evidence.map(entry => (entry.id === target.id ? mutated : entry))
    });
    const factor = model.challenges.factors[0];
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.title.text).toBe(BENIGN.title);
    expect(factor.evidence.explanation.text).toBe(BENIGN.explanation);
  });

  it('retains adverse wording that names no participant (boundary precision)', () => {
    // Adverse-condition wording alone is not participant-specific adverse
    // naming: with no planet reference in prose or technical.planet, the
    // requiresGate path stays closed and ordinary structural prose survives.
    const genericAdverse = 'The house shows affliction pressure in this period.';
    const item: ProductEvidence = {
      ...evidence('ev_generic', 'C4_STRUCTURAL_REASONING', 'CHALLENGE'),
      statement: BENIGN.statement
    };
    const analysis = analysisWith([item]);
    const vm = selectCareerViewModel(analysis);
    const target = vm.evidence.find(entry => entry.id === 'ev_generic')!;
    const mutated: CareerEvidenceViewModel = {
      ...target,
      title: BENIGN.title,
      explanation: genericAdverse,
      technical: { ...target.technical, statement: BENIGN.statement }
    };
    const model = selectCareerInsightsViewModel(analysis, {
      ...vm,
      evidence: vm.evidence.map(entry => (entry.id === target.id ? mutated : entry))
    });
    const factor = model.challenges.factors[0];
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.explanation.text).toBe(genericAdverse);
  });

  it('retains verified FULL adverse C9 prose — the structured gate opens only with linkage', () => {
    const item: ProductEvidence = {
      ...evidence('ev_verified', 'C9_DASHA', 'CHALLENGE'),
      planet: 'Jupiter',
      statement: ADVERSE
    };
    const model = insights(analysisWith([item], [c9AllowedPeriod]));
    const factor = model.challenges.factors[0];
    expect(factor.eligibility).toBe('DISPLAYABLE');
    expect(factor.neutralCopy).toBe(false);
    expect(factor.evidence.explanation.text).toContain('afflicted');
  });
});

describe('C11/P4/natal confidence independence matrix', () => {
  const verdicts = [false, true] as const;
  const confidences = [false, true] as const;
  const p4Availabilities = ['UNAVAILABLE', 'AVAILABLE'] as const;
  const sourceSufficiency = [false, true] as const;
  const coverages = ['PARTIAL', 'COMPLETE'] as const;
  const natalConfidences = ['LOW', 'HIGH'] as const;

  const rows = verdicts.flatMap(verdict =>
    confidences.flatMap(confidence =>
      p4Availabilities.flatMap(p4 =>
        sourceSufficiency.flatMap(sufficient =>
          coverages.flatMap(coverage =>
            natalConfidences.map(natal => ({ verdict, confidence, p4, sufficient, coverage, natal }))
          )
        )
      )
    )
  );

  it.each(rows)(
    'verdict=$verdict c11Confidence=$confidence p4=$p4 sufficient=$sufficient coverage=$coverage natal=$natal',
    ({ verdict, confidence, p4, sufficient, coverage, natal }) => {
      const base = createProductAnalysis();
      const baseSynthesis = base.career.synthesis!;
      const synthesis = verdict || confidence
        ? {
            ...baseSynthesis,
            finalStatus: verdict ? baseSynthesis.finalStatus : undefined,
            confidence: confidence ? baseSynthesis.confidence : undefined
          }
        : undefined;
      const analysis = createProductAnalysis({
        career: {
          ...base.career,
          promise: { ...base.career.promise, confidence: natal },
          synthesis,
          integratedInterpretation: makePhase5bP4Interpretation({
            availability: p4,
            sourcePresent: { c11: true, c8: true, c9: true, c10: true, transit: sufficient }
          })
        },
        confidenceMetadata: makePhase5bConfidenceMetadata(coverage)
      });

      const model = insights(analysis);
      const outlook = model.outlook;

      // C11 verdict and confidence are independent channels: P4 availability,
      // source sufficiency, coverage and natal confidence never create a
      // verdict and never substitute for C11 confidence.
      expect(outlook.verdictExists).toBe(verdict);
      expect(outlook.finalStatus).toBe(verdict ? baseSynthesis.finalStatus : undefined);
      expect(outlook.confidence).toBe(confidence ? baseSynthesis.confidence : undefined);
      expect(outlook.confidenceSource).toBe(confidence ? 'C11_SYNTHESIS' : 'UNAVAILABLE');

      // P4 explainability depends only on its own availability token;
      // sufficiency is reported independently and cannot open explanation.
      expect(outlook.p4Available).toBe(p4 === 'AVAILABLE');
      expect(outlook.p4Explainable).toBe(p4 === 'AVAILABLE');
      expect(outlook.p4SourcesSufficient).toBe(sufficient);
      expect(outlook.p4Summary !== undefined).toBe(p4 === 'AVAILABLE');
      expect(outlook.p4Explanation !== undefined).toBe(p4 === 'AVAILABLE');

      // Coverage is the C11 coverage signal only.
      expect(outlook.coverageComplete).toBe(coverage === 'COMPLETE');

      // Natal context is always labelled natal — never an outlook fallback.
      expect(outlook.natalConfidence).toBe(natal);
      expect(outlook.natalStrength).toBe(base.career.promise.strength);
    }
  );
});

describe('source-family eligibility matrix', () => {
  const ORDINARY_SOURCES = [
    'C4', 'C4_STRUCTURAL_REASONING', 'C5', 'C6', 'C7', 'C8',
    'C10_D10', 'C10_D10_NATAL_PROMISE_CHECK', 'C11',
    'B01-AXIS-PROJECTION-V1', 'B01_NATAL_RISK_AND_LINKED_CHALLENGE_ACTIVATION',
    'B02_NATAL_PROMISE_AND_LINKED_ACTIVATION', 'B02-OUTCOME-QUALIFICATION-01',
    'B05-DUAL-POTENTIAL-V1', 'B06', 'B06-EVENT-SPECIFIC-TIMELINE-V1',
    // Case variants normalize to verified literals.
    'c4_structural_reasoning', 'b06-event-specific-timeline-v1'
  ] as const;
  const C9_SOURCES = ['C9_DASHA', 'CAREER_C9_DASHA_RESULT', 'c9_dasha'] as const;
  const B04_SOURCES = ['B04', 'B04-PROFESSION-RANKING-v1', 'B04-PROFESSION-RANKING-V1'] as const;
  const UNKNOWN_SOURCES = ['CAREER_ENGINE', 'USER_REPORTED', 'C9_DASHA_EXTRA', 'DASHA', 'D1', ''] as const;

  it.each(ORDINARY_SOURCES)('ordinary family %s is DISPLAYABLE with and without period linkage', source => {
    const item = evidence('ev_ord', source, 'SUPPORT');

    const unlinked = insights(analysisWith([item]));
    expect(unlinked.strengths.factors).toHaveLength(1);
    expect(unlinked.strengths.factors[0].eligibility).toBe('DISPLAYABLE');
    expect(unlinked.suppressionDiagnostics).toEqual([]);

    // Ordinary evidence is eligible under its own contract even when a
    // period linkage carries an inapplicable assessment.
    const linked = insights(analysisWith([item], [period('MD', ['ev_ord'], 'UNAVAILABLE')]));
    expect(linked.strengths.factors).toHaveLength(1);
    expect(linked.strengths.factors[0].eligibility).toBe('DISPLAYABLE');
    expect(linked.suppressionDiagnostics).toEqual([]);
  });

  const c9AssessmentCases = [
    { label: 'FULL', periods: [period('MD', ['ev_c9'], 'FULL')], eligibility: 'DISPLAYABLE' as const, reason: undefined },
    { label: 'PARTIAL', periods: [period('MD', ['ev_c9'], 'PARTIAL')], eligibility: 'PARTIAL' as const, reason: undefined },
    { label: 'UNAVAILABLE', periods: [period('MD', ['ev_c9'], 'UNAVAILABLE')], eligibility: undefined, reason: 'ASSESSMENT_UNAVAILABLE' as const },
    { label: 'missing', periods: [period('MD', ['ev_c9'])], eligibility: undefined, reason: 'ASSESSMENT_MISSING' as const },
    { label: 'malformed', periods: [period('MD', ['ev_c9'], 'malformed')], eligibility: undefined, reason: 'ASSESSMENT_MISSING' as const },
    { label: 'no linkage', periods: [period('MD', ['ev_other'], 'FULL')], eligibility: undefined, reason: 'LINKAGE_UNRESOLVED' as const }
  ];
  const c9Rows = C9_SOURCES.flatMap(source =>
    c9AssessmentCases.map(assessment => ({ source, ...assessment }))
  );

  it.each(c9Rows)('C9 source $source with linked assessment $label', ({ source, periods, eligibility, reason }) => {
    const item = evidence('ev_c9', source, 'SUPPORT');
    const model = insights(analysisWith([item], periods));
    if (eligibility === undefined) {
      expect(model.strengths.factors).toHaveLength(0);
      expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'ev_c9', reason }]);
    } else {
      expect(model.strengths.factors).toHaveLength(1);
      expect(model.strengths.factors[0].eligibility).toBe(eligibility);
      expect(model.suppressionDiagnostics).toEqual([]);
    }
  });

  const multiPeriodRows = [
    { label: 'FULL+PARTIAL', assessments: ['FULL', 'PARTIAL'] as const, eligibility: 'PARTIAL' as const, reason: undefined },
    { label: 'FULL+FULL+PARTIAL', assessments: ['FULL', 'FULL', 'PARTIAL'] as const, eligibility: 'PARTIAL' as const, reason: undefined },
    { label: 'FULL+UNAVAILABLE', assessments: ['FULL', 'UNAVAILABLE'] as const, eligibility: undefined, reason: 'ASSESSMENT_UNAVAILABLE' as const },
    { label: 'PARTIAL+UNAVAILABLE', assessments: ['PARTIAL', 'UNAVAILABLE'] as const, eligibility: undefined, reason: 'ASSESSMENT_UNAVAILABLE' as const },
    { label: 'FULL+missing', assessments: ['FULL', undefined] as const, eligibility: undefined, reason: 'ASSESSMENT_MISSING' as const },
    { label: 'FULL+malformed', assessments: ['FULL', 'malformed'] as const, eligibility: undefined, reason: 'ASSESSMENT_MISSING' as const },
    { label: 'PARTIAL+missing', assessments: ['PARTIAL', undefined] as const, eligibility: undefined, reason: 'ASSESSMENT_MISSING' as const },
    { label: 'UNAVAILABLE+missing', assessments: ['UNAVAILABLE', undefined] as const, eligibility: undefined, reason: 'ASSESSMENT_UNAVAILABLE' as const },
    { label: 'FULL+PARTIAL+UNAVAILABLE', assessments: ['FULL', 'PARTIAL', 'UNAVAILABLE'] as const, eligibility: undefined, reason: 'ASSESSMENT_UNAVAILABLE' as const }
  ];

  it.each(multiPeriodRows)('multi-period most-restrictive: $label', ({ assessments, eligibility, reason }) => {
    const levels = ['MD', 'AD', 'PD'] as const;
    const periods = assessments.map((assessment, index) =>
      period(levels[index], ['ev_c9'], assessment)
    );
    const model = insights(analysisWith([evidence('ev_c9', 'CAREER_C9_DASHA_RESULT', 'SUPPORT')], periods));
    if (eligibility === undefined) {
      expect(model.strengths.factors).toHaveLength(0);
      expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'ev_c9', reason }]);
    } else {
      expect(model.strengths.factors).toHaveLength(1);
      expect(model.strengths.factors[0].eligibility).toBe(eligibility);
    }
  });

  it.each(B04_SOURCES)('B04 participant source %s fails closed even when period-linked', source => {
    for (const direction of ['SUPPORT', 'CHALLENGE'] as const) {
      const item = evidence('ev_b04', source, direction);
      const model = insights(analysisWith([item], [period('MD', ['ev_b04'], 'FULL')]));
      const section = direction === 'SUPPORT' ? model.strengths : model.challenges;
      expect(section.factors).toHaveLength(0);
      expect(section.hasSuppressedFactors).toBe(true);
      expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'ev_b04', reason: 'LINKAGE_UNRESOLVED' }]);
    }
  });

  it.each(UNKNOWN_SOURCES)('unknown family source %s fails closed', source => {
    const item = evidence('ev_unknown', source, 'SUPPORT');
    const model = insights(analysisWith([item], [period('MD', ['ev_unknown'], 'FULL')]));
    expect(model.strengths.factors).toHaveLength(0);
    expect(model.strengths.hasSuppressedFactors).toBe(true);
    expect(model.suppressionDiagnostics).toEqual([{ evidenceId: 'ev_unknown', reason: 'LINKAGE_UNRESOLVED' }]);
  });
});

describe('structured mapper conflict exact occurrence suppression', () => {
  const warning = { code: 'CAREER_EVIDENCE_IDENTITY_CONFLICT', domain: 'CAREER', severity: 'INFO' as const, message: 'Career evidence occurrence identity conflict.' };
  it.each([
    { ids: ['support'], support: ['support-extra'], challenge: ['challenge', 'challenge-extra'] },
    { ids: ['challenge'], support: ['support', 'support-extra'], challenge: ['challenge-extra'] },
    { ids: ['support', 'challenge', 'support'], support: ['support-extra'], challenge: ['challenge-extra'] },
    { ids: ['unrelated'], support: ['support', 'support-extra'], challenge: ['challenge', 'challenge-extra'] },
    { ids: [undefined, ' '], support: ['support', 'support-extra'], challenge: ['challenge', 'challenge-extra'] }
  ])('suppresses only $ids', ({ ids, support, challenge }) => {
    const base = analysisWith([
      evidence('support', 'C4'), evidence('support-extra', 'C4'),
      evidence('challenge', 'C4', 'CHALLENGE'), evidence('challenge-extra', 'C4', 'CHALLENGE')
    ]);
    const analysis = { ...base, warnings: ids.map(evidenceId => ({ ...warning, evidenceId })) };
    const model = insights(analysis);
    expect(model.strengths.factors.map(f => f.evidence.id)).toEqual(support);
    expect(model.challenges.factors.map(f => f.evidence.id)).toEqual(challenge);
    expect(model.suppressionDiagnostics).toEqual(['support', 'challenge'].filter(id => ids.includes(id)).map(evidenceId => ({ evidenceId, reason: 'IDENTITY_CONFLICT' })));
  });
  it.each(['C9_DASHA', 'B04', 'UNKNOWN'])('identity conflict takes precedence for %s', source => {
    const base = analysisWith([evidence('target', source)], [period('MD', ['target'], 'UNAVAILABLE')]);
    expect(insights({ ...base, warnings: [{ ...warning, evidenceId: 'target' }] }).suppressionDiagnostics).toEqual([{ evidenceId: 'target', reason: 'IDENTITY_CONFLICT' }]);
  });
});
