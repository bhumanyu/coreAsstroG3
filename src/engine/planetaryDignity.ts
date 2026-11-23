import { Planet, Sign, DignityStatus, PlanetDignity, Relationship } from '../types';
import {
  EXALTATION_DATA,
  DEBILITATION_DATA,
  MOOLATRIKONA_DATA,
  OWN_SIGNS_DATA,
  SIGN_LORDSHIP
} from '../data/astroData';
import { calculateNaturalRelationship } from './chartMath';

/**
 * Calculates classical planetary dignity in a sign.
 */
export function calculateDignity(planet: Planet, sign: Sign, signDegree: number): PlanetDignity {
  // Check Exaltation
  const exaltation = EXALTATION_DATA[planet];
  if (exaltation && exaltation.sign === sign) {
    return { planet, sign, status: DignityStatus.EXALTED, exactDegree: exaltation.degree };
  }

  // Check Debilitation
  const debilitation = DEBILITATION_DATA[planet];
  if (debilitation && debilitation.sign === sign) {
    return { planet, sign, status: DignityStatus.DEBILITATED, exactDegree: debilitation.degree };
  }

  // Check Moolatrikona
  const moolatrikona = MOOLATRIKONA_DATA[planet];
  if (
    moolatrikona &&
    moolatrikona.sign === sign &&
    signDegree >= moolatrikona.startDegree &&
    signDegree <= moolatrikona.endDegree
  ) {
    return { planet, sign, status: DignityStatus.MOOLATRIKONA };
  }

  // Check Own Sign
  const ownSigns = OWN_SIGNS_DATA[planet];
  if (ownSigns && ownSigns.includes(sign)) {
    return { planet, sign, status: DignityStatus.OWN_SIGN };
  }

  // Rahu and Ketu have no classical sign-lordship treatment in this engine.
  // They therefore remain neutral-sign rather than using natural friendship/hostility.
  if (planet === Planet.RAHU || planet === Planet.KETU) {
    return { planet, sign, status: DignityStatus.NEUTRAL_SIGN };
  }

  // NATURAL (naisargika) friendship only. Temporary and compound relationships
  // are deliberately excluded: sign-lord dignity must not mix relationship systems.
  const signLord = SIGN_LORDSHIP[sign];
  const relationship = calculateNaturalRelationship(planet, signLord);
  if (relationship === Relationship.FRIEND) {
    return { planet, sign, status: DignityStatus.FRIEND_SIGN };
  }
  if (relationship === Relationship.ENEMY) {
    return { planet, sign, status: DignityStatus.ENEMY_SIGN };
  }
  return { planet, sign, status: DignityStatus.NEUTRAL_SIGN };
}
