/** Projection rules identify existing sources; they are not career modifiers. */
export const PLANET_QUALIFICATION_RULES = Object.freeze({
  DIGNITY: 'PQ:D1:DIGNITY:RECORDED',
  COMBUSTION: 'PQ:D1:COMBUSTION:RECORDED',
  SHADBALA: 'PQ:D1:SHADBALA:RECORDED',
  PLACEMENT: 'PQ:D1:PLACEMENT:RECORDED',
  LORDSHIP: 'PQ:D1:LORDSHIP:RECORDED',
  CAREER_RELEVANCE: 'PQ:D1:CAREER_RELEVANCE:RECORDED',
  DISPOSITOR: 'PQ:D1:DISPOSITOR:RECORDED',
  ASPECTS: 'PQ:D1:ASPECTS:RECORDED',
  CONJUNCTIONS: 'PQ:D1:CONJUNCTIONS:RECORDED'
} as const);

/** Existing repository node convention; used to validate, never generate a missing dignity. */
export const RAHU_DIGNITY_CONVENTION = Object.freeze({
  ruleId: 'PQ:D1:RAHU:DIGNITY:TAURUS_SCORPIO',
  source: 'data/astroData.ts:EXALTATION_DATA/DEBILITATION_DATA; engine/planetaryDignity.ts',
  exaltationSign: 'TAURUS',
  debilitationSign: 'SCORPIO',
  otherwise: 'NEUTRAL_SIGN'
} as const);

/** Existing engine rule version and Jupiter detection metadata, not a modifier. */
export const JUPITER_COMBUSTION_SOURCE_RULE = Object.freeze({
  ruleVersion: 'BPHS-SANTHANAM-v1',
  appliedOrbDegrees: 11,
  deepOrbDegrees: 3,
  provenance: 'astroEngine.calculateCombustion'
} as const);
