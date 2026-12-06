/**
 * Golden baseline for C11 regression testing.
 *
 * This baseline preserves the canonical C11 synthesis output before
 * changes, enabling regression detection for structural integrity changes.
 *
 * Regenerated from actual interpretCareerV2 output on 2026-10-12 for commit d18448d352919f64025d46267bdaa37907ad73f1.
 * All identityKey tokens now use fully underscore-normalized format (e.g., 7_1 instead of 7:1).
 *
 * Updated on 2026-10-16 for Gate D fix: Dasha evidence collector now filters unmappable evidence
 * via checkDashaEvidenceMappable predicate, preventing dangling C11 references. This changes the
 * C11 conclusion statement to include Dasha activation status when unmappable evidence is filtered.
 *
 * Updated on 2026-10-16 for Gate D fix: D10 resolution-source records are now distinguished via
 * evidenceKind field and excluded from C11 evidenceIds and ruleIds. Resolution-source records
 * remain in sourceIds/provenance only. This changes C11 output to exclude C10_D10_*_RESOLUTION
 * ruleIds while preserving resolution source IDs in sourceIds.
 *
 * Updated on 2026-10-16 for Gate D Finding 3: Removed global test hook and added scoped injection seam.
 * Added contradictoryDashaEvidence field to canonicalC11Synthesis (empty array in baseline).
 * Added D10 resolution ruleIds to ruleIds array.
 *
 * Updated on 2026-10-17 for vargaConfirmations fix: D10 resolution records are now projected as OCCURRENCE
 * with semantic identityKeys (e.g., CAREER_D10_D10_C10_D10_DIRECTION:PRIMARY) instead of RESOLUTION_SOURCE.
 * The original raw evidence IDs (CAREER_D10_QUAL:*) are preserved in sourceIds and provenance for traceability.
 * This changes vargaConfirmations.evidenceIds to use the new semantic identityKey format.
 *
 * Updated on 2026-10-17: Golden baseline reasoning trace regenerated to reflect D10 identityKey changes
 * and normalizeSourceIds normalization (colons → underscores in relatedEvidenceIds). The core fix
 * semantic change is legitimate; the reasoning trace update is a side effect of the normalization contract.
 *
 * Updated on 2026-10-17: Test pinned to asOf=2024-01-01T00:00:00Z for date-independent baseline comparison.
 * This ensures golden baseline regression test is deterministic regardless of when tests run.
 * At 2024-01-01, active dasha is MD=JUPITER, AD=SATURN, PD=SATURN (confirmed via diagnostic).
 *
 * Updated on 2026-10-17 for Gate D final cleanup: RESOLUTION_SOURCE enum removed (all records now OCCURRENCE),
 * console.error removed from profession engine catch block (typed diagnostic sufficient), and identity
 * derivation comment clarified (string manipulation is intentional for semantic engine sources).
 *
 * Updated on 2026-11-03: C11 confidence is MEDIUM because the golden fixture has complete provenance
 * but no EXPRESSION supporting layer; the C11 policy caps one missing supporting layer at MEDIUM.
 * The domain conclusion maps C11 MEDIUM to MODERATE without changing the domain vocabulary.
 * The baseline also records the explicit coverage reasons and restored Dasha rule provenance.
 *
 * C6 partial-condition resolution intentionally changes canonical C9/C11 timing outputs. Tests
 * compare unaffected baseline fields and assert the new C9/C11 results separately.
 *
 * Updated for natural-friendship dignity (237f7216) + VERY_WEAK→WEAK evidence mappability:
 * Jupiter/Venus now resolve FRIEND_SIGN dignity, flipping C6 condition WEAK→MODERATE, C9 dasha
 * directions to NEUTRAL/DOES_NOT_ACTIVATE, and the D10 PRIMARY tier to CHALLENGE/WEAKENS/VERY_WEAK.
 * VERY_WEAK dasha and D10 strengths now map to WEAK so the evidence remains citable.
 *
 * Regenerated for CW-01 (relationship-aware hierarchy): the canonical
 * chart's MD=JUPITER / AD=SATURN / PD=SATURN combination is all
 * DOES_NOT_ACTIVATE, which resolves under the approved aligned
 * non-activation row, so C11 reports dashaEffect DOES_NOT_ACTIVATE /
 * dashaResolutionStatus RESOLVED / timingStatus NOT_ACTIVE and keeps the
 * Dasha activation sentence. Per-level C9 evidence and reasoning trace
 * directions are unchanged.
 */

export const GOLDEN_C11_BASELINE = {
  placeholder: false,
  conclusion: {
    domain: 'CAREER',
    strength: 'MIXED',
    confidence: 'MODERATE',
    statement: 'Career final synthesis evaluates to MIXED (MIXED, MIXED) with MEDIUM confidence. Natal foundation: MIXED (STRONG). Dasha activation: NEUTRAL. Timing status: NOT_ACTIVE.',
    primaryEvidenceIds: [],
    supportingEvidenceIds: [],
    challengingEvidenceIds: [],
    unresolvedQuestions: []
  },
  natalPromise: {
    domain: 'CAREER',
    strength: 'STRONG',
    confidence: 'LOW',
    statement: 'Natal career promise presents mixed structural indications with 10 supporting and 5 challenging factors.',
    evidenceIds: [
      'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
      'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING'
    ],
    supportingEvidenceIds: [
      'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
      'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING'
    ],
    challengingEvidenceIds: [
      'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING'
    ]
  },
  dashaActivation: {
    domain: 'CAREER',
    active: true,
    effect: 'UNKNOWN',
    strength: 'UNDETERMINED',
    confidence: 'UNDETERMINED',
    statement: 'Dasha activation could not be established from linked natal career evidence.',
    evidenceIds: [
      'CAREER_DASHA:AD:SATURN:MODIFIER:DOES_NOT_ACTIVATE',
      'CAREER_DASHA:MD:JUPITER:PRIMARY_DRIVER:DOES_NOT_ACTIVATE',
      'CAREER_DASHA:PD:SATURN:REFINEMENT:DOES_NOT_ACTIVATE'
    ],
    activatedPromiseEvidenceIds: []
  },
  transitTrigger: {
    domain: 'CAREER',
    active: false,
    effect: 'NO_MATERIAL_TRIGGER',
    strength: 'UNDETERMINED',
    confidence: 'UNDETERMINED',
    statement: 'No material transit trigger identified for career timing.',
    evidenceIds: [],
    triggeredPromiseEvidenceIds: []
  },
  vargaConfirmations: [
    {
      domain: 'CAREER',
      varga: 'D10',
      relationship: 'MODIFIES',
      strength: 'WEAK',
      confidence: 'UNDETERMINED',
      statement: 'D10 Dasamsa modifies the career orientation toward specialized divisional roles.',
      evidenceIds: [
        'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING:CHALLENGE:WEAKENS:VERY_WEAK'
      ]
    }
  ],
  timingActivations: [
    {
      period: 'MD',
      planet: 'JUPITER',
      effect: 'UNKNOWN',
      activatedPromiseEvidenceIds: [],
      evidenceIds: [
        'CAREER_DASHA:MD:JUPITER:PRIMARY_DRIVER:DOES_NOT_ACTIVATE'
      ],
      statement: 'MD activation could not be established from linked natal career evidence.'
    },
    {
      period: 'AD',
      planet: 'SATURN',
      effect: 'UNKNOWN',
      activatedPromiseEvidenceIds: [],
      evidenceIds: [
        'CAREER_DASHA:AD:SATURN:MODIFIER:DOES_NOT_ACTIVATE'
      ],
      statement: 'AD activation could not be established from linked natal career evidence.'
    },
    {
      period: 'PD',
      planet: 'SATURN',
      effect: 'UNKNOWN',
      activatedPromiseEvidenceIds: [],
      evidenceIds: [
        'CAREER_DASHA:PD:SATURN:REFINEMENT:DOES_NOT_ACTIVATE'
      ],
      statement: 'PD activation could not be established from linked natal career evidence.'
    }
  ],
  evidenceCount: 19,
  evidenceIds: [
    'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
    'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
    'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
    'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING',
    'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
    'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
    'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
    'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING:CHALLENGE:WEAKENS:VERY_WEAK'
  ],
  canonicalC11Synthesis: {
    reasoningVersion: 'C11',
    domain: 'CAREER',
    finalStatus: 'MIXED',
    finalDirection: 'MIXED',
    finalStrength: 'MIXED',
    confidence: 'MEDIUM',
    confidenceCoverage: {
      status: 'PARTIAL',
      quality: 'HIGH',
      layers: [
        {
          layer: 'NATAL',
          requirement: 'REQUIRED',
          availability: 'AVAILABLE'
        },
        {
          layer: 'DASHA',
          requirement: 'SUPPORTING',
          availability: 'AVAILABLE'
        },
        {
          layer: 'D10',
          requirement: 'SUPPORTING',
          availability: 'AVAILABLE'
        },
        {
          layer: 'EXPRESSION',
          requirement: 'SUPPORTING',
          availability: 'UNAVAILABLE'
        },
        {
          layer: 'TRANSIT',
          requirement: 'OPTIONAL',
          availability: 'UNAVAILABLE'
        }
      ],
      missingRequiredLayers: [],
      missingSupportingLayers: [
        'EXPRESSION'
      ],
      missingOptionalLayers: [
        'TRANSIT'
      ],
      provenance: 'COMPLETE'
    },
    confidenceReasons: [
      {
        code: 'SUPPORTING_LAYER_UNAVAILABLE',
        message: 'Supporting evidence layer EXPRESSION is unavailable; confidence is capped at MEDIUM under the C11 coverage policy.',
        capApplied: 'MEDIUM',
        layer: 'EXPRESSION'
      },
      {
        code: 'OPTIONAL_LAYER_UNAVAILABLE',
        message: 'Optional evidence layer TRANSIT is unavailable and does not reduce confidence.',
        capApplied: null,
        layer: 'TRANSIT'
      }
    ],
    natalDirection: 'MIXED',
    natalStrength: 'STRONG',
    expressionStatus: 'UNAVAILABLE',
    d10Direction: 'CHALLENGE',
    d10Effect: 'WEAKENS',
    dashaEffect: 'DOES_NOT_ACTIVATE',
    dashaDirection: 'NEUTRAL',
    dashaResolutionStatus: 'RESOLVED',
    timingStatus: 'NOT_ACTIVE',
    transitDirection: 'UNAVAILABLE',
    currentPressure: 'LOW',
    expressions: [],
    strongestExpressions: [],
    challengedExpressions: [],
    conflicts: [],
    evidenceIds: [
      'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY',
      'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY',
      'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY',
      'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING',
      'CAREER_DASHA:AD:SATURN:MODIFIER',
      'CAREER_DASHA:MD:JUPITER:PRIMARY_DRIVER',
      'CAREER_DASHA:PD:SATURN:REFINEMENT',
      'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
      'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false'
    ],
    sourceIds: [
      'AD:SATURN:MODIFIER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'AD:SATURN:MODIFIER:NEUTRAL:CONDITION:MODERATE',
      'AD:SATURN:MODIFIER:NEUTRAL:RELEVANCE:SUPPORTING',
      'AD:SATURN:MODIFIER:NEUTRAL:STRUCTURAL',
      'AD:SATURN:MODIFIER:NEUTRAL:TIMING',
      'CAREER_D10_QUAL:C10_D10_DIRECTION_RESOLUTION:CHALLENGE:PRIMARY',
      'CAREER_D10_QUAL:C10_D10_EFFECT_RESOLUTION:CHALLENGE:PRIMARY',
      'CAREER_D10_QUAL:C10_D10_QUALIFICATION_RESOLUTION:CHALLENGE:PRIMARY',
      'CAREER_D10_QUAL:C10_D10_STRENGTH_RESOLUTION:CHALLENGE:SUPPORTING',
      'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
      'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
      'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:CONDITION:MODERATE',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:RELEVANCE:PRIMARY',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:STRUCTURAL',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:TIMING',
      'PD:SATURN:REFINEMENT:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'PD:SATURN:REFINEMENT:NEUTRAL:CONDITION:MODERATE',
      'PD:SATURN:REFINEMENT:NEUTRAL:RELEVANCE:SUPPORTING',
      'PD:SATURN:REFINEMENT:NEUTRAL:STRUCTURAL',
      'PD:SATURN:REFINEMENT:NEUTRAL:TIMING'
    ],
    ruleIds: [
      'AD:SATURN:MODIFIER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'AD:SATURN:MODIFIER:NEUTRAL:CONDITION:MODERATE',
      'AD:SATURN:MODIFIER:NEUTRAL:RELEVANCE:SUPPORTING',
      'AD:SATURN:MODIFIER:NEUTRAL:STRUCTURAL',
      'AD:SATURN:MODIFIER:NEUTRAL:TIMING',
      'C10_D10_DIRECTION_RESOLUTION',
      'C10_D10_EFFECT_RESOLUTION',
      'C10_D10_QUALIFICATION_RESOLUTION',
      'C10_D10_STRENGTH_RESOLUTION',
      'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
      'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
      'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:CONDITION:MODERATE',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:RELEVANCE:PRIMARY',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:STRUCTURAL',
      'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:TIMING',
      'PD:SATURN:REFINEMENT:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
      'PD:SATURN:REFINEMENT:NEUTRAL:CONDITION:MODERATE',
      'PD:SATURN:REFINEMENT:NEUTRAL:RELEVANCE:SUPPORTING',
      'PD:SATURN:REFINEMENT:NEUTRAL:STRUCTURAL',
      'PD:SATURN:REFINEMENT:NEUTRAL:TIMING'
    ],
    evidenceTrace: {
      evidenceIds: [
        'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY',
        'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY',
        'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY',
        'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING',
        'CAREER_DASHA:AD:SATURN:MODIFIER',
        'CAREER_DASHA:MD:JUPITER:PRIMARY_DRIVER',
        'CAREER_DASHA:PD:SATURN:REFINEMENT',
        'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
        'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false'
      ],
      sourceIds: [
        'AD:SATURN:MODIFIER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'AD:SATURN:MODIFIER:NEUTRAL:CONDITION:MODERATE',
        'AD:SATURN:MODIFIER:NEUTRAL:RELEVANCE:SUPPORTING',
        'AD:SATURN:MODIFIER:NEUTRAL:STRUCTURAL',
        'AD:SATURN:MODIFIER:NEUTRAL:TIMING',
        'CAREER_D10_QUAL:C10_D10_DIRECTION_RESOLUTION:CHALLENGE:PRIMARY',
        'CAREER_D10_QUAL:C10_D10_EFFECT_RESOLUTION:CHALLENGE:PRIMARY',
        'CAREER_D10_QUAL:C10_D10_QUALIFICATION_RESOLUTION:CHALLENGE:PRIMARY',
        'CAREER_D10_QUAL:C10_D10_STRENGTH_RESOLUTION:CHALLENGE:SUPPORTING',
        'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
        'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
        'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING',
        'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:SUPPORTING',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:CONDITION:MODERATE',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:RELEVANCE:PRIMARY',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:STRUCTURAL',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:TIMING',
        'PD:SATURN:REFINEMENT:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'PD:SATURN:REFINEMENT:NEUTRAL:CONDITION:MODERATE',
        'PD:SATURN:REFINEMENT:NEUTRAL:RELEVANCE:SUPPORTING',
        'PD:SATURN:REFINEMENT:NEUTRAL:STRUCTURAL',
        'PD:SATURN:REFINEMENT:NEUTRAL:TIMING'
      ],
      ruleIds: [
        'AD:SATURN:MODIFIER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'AD:SATURN:MODIFIER:NEUTRAL:CONDITION:MODERATE',
        'AD:SATURN:MODIFIER:NEUTRAL:RELEVANCE:SUPPORTING',
        'AD:SATURN:MODIFIER:NEUTRAL:STRUCTURAL',
        'AD:SATURN:MODIFIER:NEUTRAL:TIMING',
        'C10_D10_DIRECTION_RESOLUTION',
        'C10_D10_EFFECT_RESOLUTION',
        'C10_D10_QUALIFICATION_RESOLUTION',
        'C10_D10_STRENGTH_RESOLUTION',
        'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
        'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:CONDITION:MODERATE',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:RELEVANCE:PRIMARY',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:STRUCTURAL',
        'MD:JUPITER:PRIMARY_DRIVER:NEUTRAL:TIMING',
        'PD:SATURN:REFINEMENT:NEUTRAL:ACTIVATION:DOES_NOT_ACTIVATE',
        'PD:SATURN:REFINEMENT:NEUTRAL:CONDITION:MODERATE',
        'PD:SATURN:REFINEMENT:NEUTRAL:RELEVANCE:SUPPORTING',
        'PD:SATURN:REFINEMENT:NEUTRAL:STRUCTURAL',
        'PD:SATURN:REFINEMENT:NEUTRAL:TIMING'
      ]
    },
    statement: 'Career final synthesis evaluates to MIXED (MIXED, MIXED) with MEDIUM confidence. Natal foundation: MIXED (STRONG). Dasha activation: NEUTRAL. Timing status: NOT_ACTIVE.',
    contradictoryDashaEvidence: []
  },
  reasoningTrace: {
    primaryPromise: [
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 5,
        statement: 'Career relationship between houses 10 and 11. Aspectual relationship between lord of house 10 (JUPITER) and lord of house 11 (MARS). Career relevance: PRIMARY. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_ASPECT_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_ASPECT:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 5,
        statement: 'Career relationship between houses 10 and 6. Aspectual relationship between lord of house 10 (JUPITER) and lord of house 6 (MARS). Career relevance: PRIMARY. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_ASPECT_6_10_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_ASPECT:6:10:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false',
        layer: 'PRIMARY_PROMISE',
        direction: 'CHALLENGE',
        strength: 'MODERATE',
        priority: 2,
        weight: 5,
        statement: 'Career relationship between houses 10 and 8. Aspectual relationship between lord of house 10 (JUPITER) and lord of house 8 (SATURN). Career relevance: PRIMARY. Effect: CHALLENGE.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_ASPECT_8_10_JUPITER_SATURN_11_7_PRIMARY_CHALLENGE_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_ASPECT:8:10:JUPITER:SATURN:11:7:PRIMARY:CHALLENGE:MODERATE:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false',
        layer: 'PRIMARY_PROMISE',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 5,
        statement: 'Career relationship between houses 10 and 11. Lord of house 10 (JUPITER) placed in house 11. Career relevance: PRIMARY. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_10_11_JUPITER_MARS_11_8_PRIMARY_SUPPORT_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:10:11:JUPITER:MARS:11:8:PRIMARY:SUPPORT:MODERATE:false'
        ],
        occurrenceCount: 1
      }
    ],
    secondarySupport: [
      {
        identityKey: 'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
        evidenceId: 'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false',
        ruleId: 'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false',
        layer: 'SECONDARY_SUPPORT',
        direction: 'SUPPORT',
        strength: 'STRONG',
        priority: 3,
        weight: 3.125,
        statement: 'Career relationship between houses 6 and 11. Single planet (MARS) rules both house 6 and house 11. Career relevance: SUPPORTING. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_COMMON_LORD_6_11_MARS_MARS___SUPPORTING_SUPPORT_STRONG_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:COMMON_LORD:6:11:MARS:MARS:::SUPPORTING:SUPPORT:STRONG:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
        evidenceId: 'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false',
        ruleId: 'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false',
        layer: 'SECONDARY_SUPPORT',
        direction: 'SUPPORT',
        strength: 'WEAK',
        priority: 1,
        weight: 1.25,
        statement: 'Career relationship between houses 6 and 11. Aspectual connection between house 6 lord and house 11. Career relevance: SUPPORTING. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_HOUSE_ASPECT_6_11_MARS_MARS_8_8_SUPPORTING_SUPPORT_WEAK_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:HOUSE_ASPECT:6:11:MARS:MARS:8:8:SUPPORTING:SUPPORT:WEAK:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false',
        layer: 'SECONDARY_SUPPORT',
        direction: 'CHALLENGE',
        strength: 'MODERATE',
        priority: 2,
        weight: 2.5,
        statement: 'Career relationship between houses 8 and 12. Aspectual relationship between lord of house 8 (SATURN) and lord of house 12 (VENUS). Career relevance: CHALLENGING. Effect: CHALLENGE.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_ASPECT_8_12_SATURN_VENUS_7_1_CHALLENGING_CHALLENGE_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_ASPECT:8:12:SATURN:VENUS:7:1:CHALLENGING:CHALLENGE:MODERATE:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        layer: 'SECONDARY_SUPPORT',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 2.5,
        statement: 'Career relationship between houses 2 and 11. Lords of house 2 (MOON) and house 11 (MARS) are conjunct in house 8. Career relevance: SUPPORTING. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_11_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:11:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false',
        ruleId: 'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false',
        layer: 'SECONDARY_SUPPORT',
        direction: 'SUPPORT',
        strength: 'MODERATE',
        priority: 2,
        weight: 2.5,
        statement: 'Career relationship between houses 6 and 2. Lords of house 6 (MARS) and house 2 (MOON) are conjunct in house 8. Career relevance: SUPPORTING. Effect: SUPPORT.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_CONJUNCTION_2_6_MARS_MOON_8_8_SUPPORTING_SUPPORT_MODERATE_false'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_CONJUNCTION:2:6:MARS:MOON:8:8:SUPPORTING:SUPPORT:MODERATE:false'
        ],
        occurrenceCount: 1
      }
    ],
    modifiers: [
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
        ruleId: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        layer: 'MODIFIER',
        direction: 'MIXED',
        strength: 'MODERATE',
        priority: 2,
        weight: 1.5,
        statement: 'Career relationship between houses 2 and 8. Lord of house 2 (MOON) placed in house 8. Career relevance: MIXED. Effect: MIXED.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false_CHALLENGING',
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_2_8_MOON_SATURN_8_7_MIXED_MIXED_MODERATE_false_SUPPORTING'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:2:8:MOON:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING'
        ],
        occurrenceCount: 2
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
        ruleId: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        layer: 'MODIFIER',
        direction: 'MIXED',
        strength: 'MODERATE',
        priority: 2,
        weight: 1.5,
        statement: 'Career relationship between houses 6 and 8. Lord of house 6 (MARS) placed in house 8. Career relevance: MIXED. Effect: MIXED.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false_CHALLENGING',
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_6_8_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false_SUPPORTING'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:6:8:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING'
        ],
        occurrenceCount: 2
      },
      {
        identityKey: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        evidenceId: 'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
        ruleId: 'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false',
        layer: 'MODIFIER',
        direction: 'MIXED',
        strength: 'MODERATE',
        priority: 2,
        weight: 1.5,
        statement: 'Career relationship between houses 11 and 8. Lord of house 11 (MARS) placed in house 8. Career relevance: MIXED. Effect: MIXED.',
        relatedEvidenceIds: [
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false_CHALLENGING',
          'CAREER_STRUCTURAL_LORD_IN_HOUSE_8_11_MARS_SATURN_8_7_MIXED_MIXED_MODERATE_false_SUPPORTING'
        ],
        sourceIds: [
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:CHALLENGING',
          'CAREER_STRUCTURAL:LORD_IN_HOUSE:8:11:MARS:SATURN:8:7:MIXED:MIXED:MODERATE:false:CHALLENGING:SUPPORTING'
        ],
        occurrenceCount: 2
      }
    ],
    yogas: [],
    varga: [
      {
        identityKey: 'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY',
        evidenceId: 'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        ruleId: 'C10_D10_DIRECTION_RESOLUTION',
        layer: 'VARGA',
        direction: 'CHALLENGE',
        strength: 'WEAK',
        priority: 1,
        weight: 1.25,
        statement: 'D10 resolves to direction CHALLENGE.',
        relatedEvidenceIds: [
          'CAREER_D10_QUAL_C10_D10_DIRECTION_RESOLUTION_CHALLENGE_PRIMARY'
        ],
        sourceIds: [
          'CAREER_D10:D10_C10_D10_DIRECTION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY',
        evidenceId: 'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        ruleId: 'C10_D10_EFFECT_RESOLUTION',
        layer: 'VARGA',
        direction: 'CHALLENGE',
        strength: 'WEAK',
        priority: 1,
        weight: 1.25,
        statement: 'D10 qualification effect is WEAKENS.',
        relatedEvidenceIds: [
          'CAREER_D10_QUAL_C10_D10_EFFECT_RESOLUTION_CHALLENGE_PRIMARY'
        ],
        sourceIds: [
          'CAREER_D10:D10_C10_D10_EFFECT:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY',
        evidenceId: 'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK',
        ruleId: 'C10_D10_QUALIFICATION_RESOLUTION',
        layer: 'VARGA',
        direction: 'CHALLENGE',
        strength: 'WEAK',
        priority: 1,
        weight: 1.25,
        statement: 'Qualified direction is CHALLENGE (natal: MIXED, D10: CHALLENGE).',
        relatedEvidenceIds: [
          'CAREER_D10_QUAL_C10_D10_QUALIFICATION_RESOLUTION_CHALLENGE_PRIMARY'
        ],
        sourceIds: [
          'CAREER_D10:D10_C10_D10_QUALIFICATION:PRIMARY:CHALLENGE:WEAKENS:VERY_WEAK'
        ],
        occurrenceCount: 1
      },
      {
        identityKey: 'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING',
        evidenceId: 'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING:CHALLENGE:WEAKENS:VERY_WEAK',
        ruleId: 'C10_D10_STRENGTH_RESOLUTION',
        layer: 'VARGA',
        direction: 'CHALLENGE',
        strength: 'WEAK',
        priority: 0.5,
        weight: 1.25,
        statement: 'D10 strength is VERY_WEAK.',
        relatedEvidenceIds: [
          'CAREER_D10_QUAL_C10_D10_STRENGTH_RESOLUTION_CHALLENGE_SUPPORTING'
        ],
        sourceIds: [
          'CAREER_D10:D10_C10_D10_STRENGTH:SUPPORTING:CHALLENGE:WEAKENS:VERY_WEAK'
        ],
        occurrenceCount: 1
      }
    ],
    dasha: [],
    transit: []
  }
};
