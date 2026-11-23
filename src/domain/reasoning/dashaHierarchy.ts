import type {
  DirectionalTimingResult,
  TimingActivationEffect,
  TimingHierarchyResult,
  TimingLevel
} from './reasoningTypes';

export interface DashaTimingEvidence {
  readonly level: TimingLevel;
  readonly effect: TimingActivationEffect;
  readonly evidenceIds: readonly string[];
  readonly confidence: number;
}

function toDirectionalResult(
  input: DashaTimingEvidence
): DirectionalTimingResult {
  return Object.freeze({
    level: input.level,
    effect: input.effect,
    confidence: input.confidence,
    evidenceIds: Object.freeze([
      ...input.evidenceIds
    ])
  });
}

function isNeutralTimingEffect(
  effect: TimingActivationEffect
): boolean {
  return (
    effect === 'DOES_NOT_ACTIVATE' ||
    effect === 'UNKNOWN' ||
    effect === 'INSUFFICIENT_DATA'
  );
}

function isChallengingTimingEffect(
  effect: TimingActivationEffect
): boolean {
  return effect === 'CHALLENGES' || effect === 'CONTRADICTS';
}

export function resolveDashaHierarchy(
  md: DashaTimingEvidence,
  ad: DashaTimingEvidence,
  pd: DashaTimingEvidence
): TimingHierarchyResult {
  let finalEffect: TimingActivationEffect;
  let dominantLevel: TimingLevel | 'NONE' = 'NONE';

  if (
    md.effect === 'INSUFFICIENT_DATA' ||
    md.effect === 'UNKNOWN'
  ) {
    if (
      ad.effect !== 'UNKNOWN' &&
      ad.effect !== 'INSUFFICIENT_DATA'
    ) {
      finalEffect = ad.effect;
      dominantLevel = 'AD';
    } else if (
      pd.effect !== 'UNKNOWN' &&
      pd.effect !== 'INSUFFICIENT_DATA'
    ) {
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
      // Invariant: PD may refine a supportive MD+AD combination
      finalEffect =
        pd.effect === 'CHALLENGES'
          ? 'PARTIALLY_ACTIVATES'
          : 'ACTIVATES';

      dominantLevel =
        pd.effect === 'CHALLENGES'
          ? 'AD'
          : 'MD';
    } else if (ad.effect === 'PARTIALLY_ACTIVATES') {
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'AD';
    } else {
      finalEffect = 'ACTIVATES';
      dominantLevel = 'MD';
    }
  } else if (md.effect === 'PARTIALLY_ACTIVATES') {
    if (ad.effect === 'ACTIVATES') {
      finalEffect =
        pd.effect === 'ACTIVATES'
          ? 'ACTIVATES'
          : 'PARTIALLY_ACTIVATES';
      dominantLevel = 'AD';
    } else if (ad.effect === 'CHALLENGES') {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'AD';
    } else {
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    }
  } else {
    // MD is neutral (DOES_NOT_ACTIVATE) or carries a non-canonical directional
    // effect outside the standard activation vocabulary. Resolve explicitly:
    // - Invariant: a favorable PD must NEVER override a challenging AD. An AD
    //   CHALLENGES/CONTRADICTS always yields CHALLENGES with AD dominant.
    // - A neutral AD (DOES_NOT_ACTIVATE/UNKNOWN/INSUFFICIENT_DATA) carries no
    //   usable signal, so a non-neutral PD effect may surface with PD dominant.
    // - A supportive AD bounds the outcome: PD may refine downward (a
    //   challenging PD demotes ACTIVATES to PARTIALLY_ACTIVATES) but can never
    //   upgrade beyond the AD effect.
    if (isChallengingTimingEffect(ad.effect)) {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'AD';
    } else if (isNeutralTimingEffect(ad.effect)) {
      if (!isNeutralTimingEffect(pd.effect)) {
        finalEffect = pd.effect;
        dominantLevel = 'PD';
      } else {
        finalEffect = md.effect;
        dominantLevel = 'MD';
      }
    } else if (ad.effect === 'ACTIVATES') {
      finalEffect = isChallengingTimingEffect(pd.effect)
        ? 'PARTIALLY_ACTIVATES'
        : 'ACTIVATES';
      dominantLevel = 'AD';
    } else {
      // AD PARTIALLY_ACTIVATES or a stronger legacy support effect: PD cannot
      // upgrade beyond the AD effect, so the AD result stands.
      finalEffect = ad.effect;
      dominantLevel = 'AD';
    }
  }

  return Object.freeze({
    md: toDirectionalResult(md),
    ad: toDirectionalResult(ad),
    pd: toDirectionalResult(pd),
    finalEffect,
    dominantLevel,
    rationale:
      'Dasha hierarchy resolved with MD as primary regime, AD as secondary modification, and PD as tertiary refinement. Invariant: a favorable PD never overrides a challenging AD; a neutral AD lets a non-neutral PD surface; a supportive AD bounds PD refinement so PD cannot upgrade beyond the AD effect.'
  });
}
