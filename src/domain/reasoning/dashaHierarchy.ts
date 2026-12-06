import type {
  ConcurrentChallenge,
  DirectionalTimingResult,
  DashaHierarchyResolutionStatus,
  SubordinateRefinement,
  TimingActivationEffect,
  TimingHierarchyResult,
  TimingLevel
} from './reasoningTypes';
import type {
  DashaLordRelationshipAssessment,
  DashaRelationshipClass
} from './dashaRelationshipAssessment';

export interface DashaTimingEvidence {
  readonly level: TimingLevel;
  readonly planet?: string;
  readonly effect: TimingActivationEffect;
  readonly evidenceIds: readonly string[];
  readonly confidence?: number;
}

const SUPPORTIVE_AD_EFFECTS: ReadonlySet<TimingActivationEffect> = new Set([
  'ACTIVATES',
  'STRONGLY_SUPPORTS',
  'SUPPORTS'
]);

function toDirectionalResult(input: DashaTimingEvidence): DirectionalTimingResult {
  return Object.freeze({
    level: input.level,
    effect: input.effect,
    ...(input.confidence !== undefined ? { confidence: input.confidence } : {}),
    evidenceIds: Object.freeze([...input.evidenceIds])
  });
}

function freezeRelationshipAssessment(
  assessment: DashaLordRelationshipAssessment
): DashaLordRelationshipAssessment {
  return Object.freeze({
    ...assessment,
    appliedRuleIds: Object.freeze([...assessment.appliedRuleIds]),
    sourceEvidenceIds: Object.freeze([...assessment.sourceEvidenceIds]),
    diagnosticCodes: Object.freeze([...assessment.diagnosticCodes])
  });
}

function makeRefinement(
  input: DashaTimingEvidence,
  disposition: SubordinateRefinement['disposition'],
  explanationCode: string
): SubordinateRefinement {
  return Object.freeze({
    level: input.level as 'AD' | 'PD',
    effect: input.effect,
    disposition,
    evidenceIds: Object.freeze([...input.evidenceIds]),
    explanationCode
  });
}

function refinements(
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence,
  adDisposition: SubordinateRefinement['disposition'],
  adCode: string,
  pdDisposition: SubordinateRefinement['disposition'] = 'PRESERVED_NOT_APPLIED',
  pdCode = 'PD_RETAINED_NOT_APPLIED'
): readonly SubordinateRefinement[] {
  return Object.freeze([
    makeRefinement(ad, adDisposition, adCode),
    makeRefinement(pd, pdDisposition, pdCode)
  ]);
}

function unique(values: readonly string[]): readonly string[] {
  return Object.freeze([...new Set(values)]);
}

function makeResult(
  md: DashaTimingEvidence,
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence,
  input: {
    readonly finalEffect: TimingActivationEffect | null;
    readonly resolutionStatus: DashaHierarchyResolutionStatus;
    readonly dominantLevel: TimingLevel | 'NONE';
    readonly relationshipAssessment?: DashaLordRelationshipAssessment;
    readonly concurrentChallenge?: ConcurrentChallenge;
    readonly subordinateRefinements: readonly SubordinateRefinement[];
    readonly rationale: string;
    readonly diagnosticCodes?: readonly string[];
  }
): TimingHierarchyResult {
  const relationshipAssessment = input.relationshipAssessment
    ? freezeRelationshipAssessment(input.relationshipAssessment)
    : undefined;
  return Object.freeze({
    md: toDirectionalResult(md),
    ad: toDirectionalResult(ad),
    pd: toDirectionalResult(pd),
    finalEffect: input.finalEffect,
    resolutionStatus: input.resolutionStatus,
    governingLevel: 'MD',
    dominantLevel: input.dominantLevel,
    ...(relationshipAssessment ? { relationshipAssessment } : {}),
    ...(input.concurrentChallenge ? { concurrentChallenge: Object.freeze({
      ...input.concurrentChallenge,
      evidenceIds: Object.freeze([...input.concurrentChallenge.evidenceIds])
    }) } : {}),
    subordinateRefinements: Object.freeze([...input.subordinateRefinements]),
    rationale: input.rationale,
    diagnosticCodes: unique([
      ...(relationshipAssessment?.diagnosticCodes ?? []),
      ...(input.diagnosticCodes ?? [])
    ])
  });
}

function preservedUnresolved(
  md: DashaTimingEvidence,
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence,
  resolutionStatus: DashaHierarchyResolutionStatus,
  rationale: string,
  relationshipAssessment?: DashaLordRelationshipAssessment,
  diagnosticCodes: readonly string[] = []
): TimingHierarchyResult {
  return makeResult(md, ad, pd, {
    finalEffect: null,
    resolutionStatus,
    dominantLevel: 'NONE',
    relationshipAssessment,
    subordinateRefinements: refinements(
      ad,
      pd,
      'PRESERVED_NOT_APPLIED',
      'AD_PRESERVED_UNRESOLVED',
      'PRESERVED_NOT_APPLIED',
      'PD_PRESERVED_UNRESOLVED'
    ),
    rationale,
    diagnosticCodes
  });
}

function relationshipStatus(
  relationship: DashaLordRelationshipAssessment | undefined
): {
  readonly status: DashaHierarchyResolutionStatus;
  readonly relationship?: DashaLordRelationshipAssessment;
  readonly diagnosticCodes: readonly string[];
} {
  if (!relationship) {
    return {
      status: 'UNAVAILABLE',
      diagnosticCodes: ['DASHA_HIERARCHY_RELATIONSHIP_ASSESSMENT_UNAVAILABLE']
    };
  }
  if (relationship.completeness === 'UNAVAILABLE' || relationship.positionalClass === 'UNAVAILABLE') {
    return { status: 'UNAVAILABLE', relationship, diagnosticCodes: [] };
  }
  if (relationship.completeness === 'PARTIAL' || relationship.positionalClass === 'INSUFFICIENT_DATA') {
    return { status: 'INSUFFICIENT_DATA', relationship, diagnosticCodes: [] };
  }
  if (relationship.positionalClass === 'UNASSESSED') {
    return { status: 'NOT_ASSESSED', relationship, diagnosticCodes: [] };
  }
  if (relationship.completeness !== 'COMPLETE') {
    return {
      status: 'INSUFFICIENT_DATA',
      relationship,
      diagnosticCodes: ['DASHA_HIERARCHY_RELATIONSHIP_COMPLETENESS_INVALID']
    };
  }
  return { status: 'RESOLVED', relationship, diagnosticCodes: [] };
}

function relationshipClass(
  relationship: DashaLordRelationshipAssessment
): DashaRelationshipClass {
  return relationship.positionalClass;
}

function isSupported(effect: TimingActivationEffect): boolean {
  return SUPPORTIVE_AD_EFFECTS.has(effect);
}

function dispositionForPdUnderBoundedResult(
  effect: TimingActivationEffect
): SubordinateRefinement['disposition'] {
  if (
    effect === 'ACTIVATES' ||
    effect === 'PARTIALLY_ACTIVATES' ||
    effect === 'SUPPORTS' ||
    effect === 'STRONGLY_SUPPORTS'
  ) {
    return 'BOUNDED_BY_MD_ENVIRONMENT';
  }
  return 'PRESERVED_NOT_APPLIED';
}

export interface DashaHierarchyResolveOptions {
  /**
   * Opt-in compatibility baseline that reproduces the pre-CW-01 MD/AD/PD
   * decision table for callers whose timing evidence carries no CW-01 planet
   * identity or relationship assessment (legacy per-dimension timing effects).
   * The approved CW-01 matrix is bypassed entirely in this mode; canonical
   * consumers must not enable it.
   */
  readonly compatibilityBaseline?: boolean;
}

function isNeutralTimingEffect(effect: TimingActivationEffect): boolean {
  return (
    effect === 'DOES_NOT_ACTIVATE' ||
    effect === 'UNKNOWN' ||
    effect === 'INSUFFICIENT_DATA'
  );
}

function isChallengingTimingEffect(effect: TimingActivationEffect): boolean {
  return effect === 'CHALLENGES' || effect === 'CONTRADICTS';
}

/**
 * Pre-CW-01 decision table retained solely for the opt-in compatibility
 * baseline. It is not an approved CW-01 rule set.
 */
function resolveCompatibilityBaseline(
  md: DashaTimingEvidence,
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence
): TimingHierarchyResult {
  let finalEffect: TimingActivationEffect;
  let dominantLevel: TimingLevel | 'NONE' = 'NONE';

  if (md.effect === 'INSUFFICIENT_DATA' || md.effect === 'UNKNOWN') {
    if (ad.effect !== 'UNKNOWN' && ad.effect !== 'INSUFFICIENT_DATA') {
      finalEffect = ad.effect;
      dominantLevel = 'AD';
    } else if (pd.effect !== 'UNKNOWN' && pd.effect !== 'INSUFFICIENT_DATA') {
      finalEffect = pd.effect;
      dominantLevel = 'PD';
    } else {
      finalEffect = 'UNKNOWN';
      dominantLevel = 'NONE';
    }
  } else if (md.effect === 'CHALLENGES') {
    if (ad.effect === 'CHALLENGES') {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'MD';
    } else if (ad.effect === 'ACTIVATES') {
      // Invariant: MD CHALLENGES + AD ACTIVATES must NOT become full ACTIVATES
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    } else {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'MD';
    }
  } else if (md.effect === 'ACTIVATES') {
    if (ad.effect === 'CHALLENGES') {
      // Invariant: MD ACTIVATES + AD CHALLENGES -> PARTIALLY_ACTIVATES
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    } else if (ad.effect === 'ACTIVATES') {
      finalEffect = pd.effect === 'CHALLENGES' ? 'PARTIALLY_ACTIVATES' : 'ACTIVATES';
      dominantLevel = pd.effect === 'CHALLENGES' ? 'AD' : 'MD';
    } else if (ad.effect === 'PARTIALLY_ACTIVATES') {
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'AD';
    } else {
      finalEffect = 'ACTIVATES';
      dominantLevel = 'MD';
    }
  } else if (md.effect === 'PARTIALLY_ACTIVATES') {
    if (ad.effect === 'ACTIVATES') {
      finalEffect = pd.effect === 'ACTIVATES' ? 'ACTIVATES' : 'PARTIALLY_ACTIVATES';
      dominantLevel = 'AD';
    } else if (ad.effect === 'CHALLENGES') {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'AD';
    } else {
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    }
  } else {
    // MD is DOES_NOT_ACTIVATE (or another non-activating effect): it governs
    // the activation envelope; AD and PD cannot manufacture full activation.
    if (isChallengingTimingEffect(ad.effect)) {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'AD';
    } else if (isNeutralTimingEffect(ad.effect)) {
      finalEffect = md.effect;
      dominantLevel = 'MD';
    } else if (
      ad.effect === 'ACTIVATES' ||
      ad.effect === 'SUPPORTS' ||
      ad.effect === 'STRONGLY_SUPPORTS' ||
      ad.effect === 'PARTIALLY_ACTIVATES'
    ) {
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    } else {
      finalEffect = md.effect;
      dominantLevel = 'MD';
    }
  }

  return makeResult(md, ad, pd, {
    finalEffect,
    resolutionStatus: 'RESOLVED',
    dominantLevel,
    subordinateRefinements: refinements(
      ad,
      pd,
      'PRESERVED_NOT_APPLIED',
      'COMPATIBILITY_AD_PRESERVED',
      'PRESERVED_NOT_APPLIED',
      'COMPATIBILITY_PD_PRESERVED'
    ),
    rationale: 'Compatibility baseline resolved the legacy MD/AD/PD decision table for a caller without CW-01 planet identity; this is not an approved CW-01 conclusion.',
    diagnosticCodes: ['DASHA_HIERARCHY_COMPATIBILITY_BASELINE']
  });
}

/**
 * Resolves the frozen MD-environment / independent-AD / relationship-qualified /
 * PD-refinement hierarchy. Unlisted combinations remain explicit and unresolved.
 */
export function resolveDashaHierarchy(
  md: DashaTimingEvidence,
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence,
  relationshipAssessment?: DashaLordRelationshipAssessment,
  options?: DashaHierarchyResolveOptions
): TimingHierarchyResult {
  if (options?.compatibilityBaseline === true) {
    return resolveCompatibilityBaseline(md, ad, pd);
  }

  if (
    relationshipAssessment &&
    (!md.planet ||
      !ad.planet ||
      relationshipAssessment.mdPlanet !== md.planet ||
      relationshipAssessment.adPlanet !== ad.planet)
  ) {
    return preservedUnresolved(
      md,
      ad,
      pd,
      'INSUFFICIENT_DATA',
      'The supplied MD–AD relationship assessment does not identify the active MD and AD lords.',
      relationshipAssessment,
      ['DASHA_RELATIONSHIP_IDENTITY_MISMATCH']
    );
  }

  if (md.effect === 'UNKNOWN') {
    return preservedUnresolved(
      md, ad, pd, 'UNKNOWN',
      'MD assessment is unknown; lower levels are preserved but cannot resolve the hierarchy.',
      relationshipAssessment
    );
  }
  if (md.effect === 'INSUFFICIENT_DATA') {
    return preservedUnresolved(
      md, ad, pd, 'INSUFFICIENT_DATA',
      'MD evidence is insufficient; lower levels are preserved but cannot resolve the hierarchy.',
      relationshipAssessment
    );
  }

  if (md.effect === 'DOES_NOT_ACTIVATE') {
    if (ad.effect === 'SUPPORTS') {
      return makeResult(md, ad, pd, {
        finalEffect: 'PARTIALLY_ACTIVATES',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'AD',
        relationshipAssessment,
        subordinateRefinements: refinements(
          ad,
          pd,
          'BOUNDED_BY_MD_ENVIRONMENT',
          'APPROVED_NON_ACTIVATING_MD_AD_SUPPORT',
          dispositionForPdUnderBoundedResult(pd.effect),
          'PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE'
        ),
        rationale: 'MD governs the environment; approved AD support produces bounded partial activation, while PD is preserved without changing the frozen result.'
      });
    }

    if (ad.effect === 'UNKNOWN') {
      return preservedUnresolved(md, ad, pd, 'UNKNOWN',
        'AD assessment is unknown under a non-activating MD.', relationshipAssessment);
    }
    if (ad.effect === 'INSUFFICIENT_DATA') {
      return preservedUnresolved(md, ad, pd, 'INSUFFICIENT_DATA',
        'AD evidence is insufficient under a non-activating MD.', relationshipAssessment);
    }

    if (ad.effect === 'CHALLENGES' || ad.effect === 'CONTRADICTS') {
      return makeResult(md, ad, pd, {
        finalEffect: 'CHALLENGES',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'AD',
        relationshipAssessment,
        subordinateRefinements: refinements(
          ad,
          pd,
          'APPLIED',
          'AD_CHALLENGE_GOVERNS_NON_ACTIVATING_MD',
          dispositionForPdUnderBoundedResult(pd.effect),
          'PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE'
        ),
        rationale: 'A non-activating MD cannot absorb an independent AD challenge; the AD challenge governs the timing result while PD remains bounded by the MD environment.'
      });
    }

    if (ad.effect === 'DOES_NOT_ACTIVATE') {
      return makeResult(md, ad, pd, {
        finalEffect: 'DOES_NOT_ACTIVATE',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'MD',
        relationshipAssessment,
        subordinateRefinements: refinements(
          ad,
          pd,
          'INERT',
          'AD_NON_ACTIVATION_ALIGNS_WITH_MD',
          dispositionForPdUnderBoundedResult(pd.effect),
          'PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE'
        ),
        rationale: 'MD and AD agree on non-activation; the MD environment governs and PD cannot manufacture activation beneath it.'
      });
    }

    return preservedUnresolved(md, ad, pd, 'NOT_ASSESSED',
      'This non-activating-MD and AD combination has no approved hierarchy rule.', relationshipAssessment,
      ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']);
  }

  if ((md.effect === 'CHALLENGES' || md.effect === 'CONTRADICTS') && isSupported(ad.effect)) {
    const relationship = relationshipStatus(relationshipAssessment);
    if (relationship.status !== 'RESOLVED' || !relationship.relationship) {
      return preservedUnresolved(
        md,
        ad,
        pd,
        relationship.status,
        'The challenging-MD result requires a complete, matching MD–AD relationship assessment.',
        relationship.relationship,
        relationship.diagnosticCodes
      );
    }

    const positionalClass = relationshipClass(relationship.relationship);
    if (positionalClass === 'FAVOURABLE' || positionalClass === 'NEUTRAL') {
      const concurrentChallenge: ConcurrentChallenge = Object.freeze({
        level: 'MD',
        effect: md.effect,
        evidenceIds: Object.freeze([...md.evidenceIds]),
        relationshipClass: positionalClass,
        explanationCode: 'MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD'
      });
      return makeResult(md, ad, pd, {
        finalEffect: 'PARTIALLY_ACTIVATES',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'AD',
        relationshipAssessment: relationship.relationship,
        concurrentChallenge,
        subordinateRefinements: refinements(
          ad,
          pd,
          'BOUNDED_BY_MD_ENVIRONMENT',
          positionalClass === 'FAVOURABLE'
            ? 'FAVOURABLE_RELATIONSHIP_BOUNDS_AD'
            : 'NEUTRAL_RELATIONSHIP_BOUNDS_AD',
          dispositionForPdUnderBoundedResult(pd.effect),
          'PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT'
        ),
        rationale: 'The challenging MD remains concurrently relevant; a supportive AD under a favourable or neutral relationship yields bounded partial activation.'
      });
    }

    if (positionalClass === 'ADVERSE') {
      return makeResult(md, ad, pd, {
        finalEffect: 'CHALLENGES',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'MD',
        relationshipAssessment: relationship.relationship,
        subordinateRefinements: refinements(
          ad,
          pd,
          'SUPPRESSED_BY_RELATIONSHIP',
          'AD_SUPPORT_SUPPRESSED_BY_ADVERSE_RELATIONSHIP',
          'PRESERVED_NOT_APPLIED',
          'PD_PRESERVED_UNDER_ADVERSE_RELATIONSHIP'
        ),
        rationale: 'The adverse MD–AD relationship suppresses AD support; the MD challenge governs while AD and PD evidence remain auditable.'
      });
    }
  }

  if (md.effect === 'CHALLENGES' || md.effect === 'CONTRADICTS') {
    switch (ad.effect) {
      case 'UNKNOWN':
        return preservedUnresolved(
          md, ad, pd, 'UNKNOWN',
          'The AD assessment is unknown under a challenging MD.',
          relationshipAssessment
        );
      case 'INSUFFICIENT_DATA':
        return preservedUnresolved(
          md, ad, pd, 'INSUFFICIENT_DATA',
          'The AD evidence is insufficient under a challenging MD.',
          relationshipAssessment
        );
      case 'DOES_NOT_ACTIVATE':
        return makeResult(md, ad, pd, {
          finalEffect: 'CHALLENGES',
          resolutionStatus: 'RESOLVED',
          dominantLevel: 'MD',
          relationshipAssessment,
          subordinateRefinements: refinements(
            ad,
            pd,
            'INERT',
            'AD_NON_ACTIVATING_PRESERVED_UNDER_CHALLENGING_MD',
            'PRESERVED_NOT_APPLIED',
            'PD_PRESERVED_UNDER_CHALLENGING_MD'
          ),
          rationale: 'A non-activating AD cannot soften a challenging MD; the MD challenge governs while AD and PD evidence remain auditable.'
        });
      case 'CHALLENGES':
        return preservedUnresolved(
          md, ad, pd, 'NOT_ASSESSED',
          'A challenging AD under a challenging MD has no approved combination rule.',
          relationshipAssessment,
          ['DASHA_HIERARCHY_CHALLENGING_MD_AD_CHALLENGES']
        );
      case 'CONTRADICTS':
        return preservedUnresolved(
          md, ad, pd, 'NOT_ASSESSED',
          'A contradicting AD under a challenging MD has no approved combination rule.',
          relationshipAssessment,
          ['DASHA_HIERARCHY_CHALLENGING_MD_AD_CONTRADICTS']
        );
      default:
        return preservedUnresolved(
          md, ad, pd, 'NOT_ASSESSED',
          'This AD effect under a challenging MD has no approved combination rule.',
          relationshipAssessment,
          ['DASHA_HIERARCHY_CHALLENGING_MD_AD_EFFECT_NOT_APPROVED']
        );
    }
  }

  return preservedUnresolved(
    md,
    ad,
    pd,
    'NOT_ASSESSED',
    'No approved hierarchy rule covers this MD/AD combination; all level evidence is preserved.',
    relationshipAssessment,
    ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
  );
}
