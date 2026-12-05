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
    // MD is DOES_NOT_ACTIVATE. It governs the activation envelope:
    // AD and PD may qualify or refine the period, but neither can manufacture
    // full ACTIVATES while the governing MD does not activate the domain.
    //
    // A challenging AD remains authoritative for its sub-period.
    if (isChallengingTimingEffect(ad.effect)) {
      finalEffect = 'CHALLENGES';
      dominantLevel = 'AD';
    } else if (isNeutralTimingEffect(ad.effect)) {
      // A neutral or unavailable AD does not provide an activation envelope.
      // PD therefore cannot surface an independent activation signal.
      finalEffect = md.effect;
      dominantLevel = 'MD';
    } else if (
      ad.effect === 'ACTIVATES' ||
      ad.effect === 'SUPPORTS' ||
      ad.effect === 'STRONGLY_SUPPORTS' ||
      ad.effect === 'PARTIALLY_ACTIVATES'
    ) {
      // Supportive AD evidence is bounded by non-activating MD: it can only
      // produce a partial result, never full activation. PD refines timing
      // inside that partial envelope and cannot promote it to full activation.
      finalEffect = 'PARTIALLY_ACTIVATES';
      dominantLevel = 'MD';
    } else {
      // Defensive fallback for future effect values: preserve the governing MD
      // rather than allowing an unknown lower-level effect to override it.
      finalEffect = md.effect;
      dominantLevel = 'MD';
    }
  }

  return Object.freeze({
    md: toDirectionalResult(md),
    ad: toDirectionalResult(ad),
    pd: toDirectionalResult(pd),
    finalEffect,
    dominantLevel,
    rationale:
      'Dasha hierarchy resolved with MD as the governing regime, AD as bounded modification, and PD as tertiary refinement. Invariant: lower periods cannot manufacture full activation when MD does not activate; challenging AD remains challenging; PD cannot exceed the MD/AD activation envelope.'
  });
}
