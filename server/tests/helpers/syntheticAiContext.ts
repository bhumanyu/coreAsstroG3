import type { AiContext } from '../../../src/ai/types/aiContextTypes';
import { AI_CONTEXT_SCHEMA_VERSION } from '../../../src/ai/types/aiTypes';
import { Planet, Sign } from '../../../src/types';

/**
 * Minimal synthetic AiContext for server tests. Contains no birth details:
 * every collection is empty and both divisional charts are UNAVAILABLE, so
 * downstream selection must settle INSUFFICIENT rather than fabricate
 * evidence. Mirrors the required AiContext shape from
 * src/ai/types/aiContextTypes.ts.
 */
export function syntheticAiContext(): AiContext {
  return {
    schemaVersion: AI_CONTEXT_SCHEMA_VERSION,
    source: { engine: 'CORE_ASTRO', deterministic: true, astrologySystem: 'VEDIC' },
    ascendant: { sign: Sign.ARIES, lord: Planet.MARS },
    planets: [],
    houses: [],
    yogas: [],
    dasha: { system: 'VIMSHOTTARI', periods: [] },
    divisional: {
      d9: { varga: 'D9', status: 'UNAVAILABLE' },
      d10: { varga: 'D10', status: 'UNAVAILABLE' },
    },
    lifeThemes: [],
    evidence: [],
    methodology: {
      zodiac: 'SIDEREAL',
      ayanamsa: 'LAHIRI',
      houseSystem: 'WHOLE_SIGN',
      dashaSystem: 'VIMSHOTTARI',
      aspectSystem: 'PARASHARI',
    },
  };
}
