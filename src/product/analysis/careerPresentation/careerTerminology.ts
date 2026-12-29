import { careerFallback, type CareerTranslator } from './careerFallback';
const planets = new Set(['SUN','MOON','MARS','MERCURY','JUPITER','VENUS','SATURN','RAHU','KETU']);
export function careerPlanet(t: CareerTranslator, value?: string | null): string {
  const key = value?.toUpperCase();
  return careerFallback(t, 'career', key && planets.has(key) ? 'narrative.labels.planet.' + key : 'presentation.unavailable');
}
export function careerHouse(t: CareerTranslator, house: number, role: 'HOUSE' | 'LORD' = 'HOUSE'): string {
  return Number.isInteger(house) && house >= 1 && house <= 12
    ? careerFallback(t, 'career', 'presentation.house.' + role, { house })
    : careerFallback(t, 'career', 'presentation.unavailable');
}
export function careerCondition(t: CareerTranslator, value: string): string {
  return careerFallback(t, 'career', 'presentation.condition.' + value);
}

/** A validated participant is passed through; no lordship or placement is calculated here. */
export function careerNarrativeParticipant(t: CareerTranslator, item: {
  house: number; planet?: string; role?: string; placementHouse?: number
}): string {
  const base = item.planet
    ? careerFallback(t, 'career', 'narrative.participant.lord', { planet: careerPlanet(t, item.planet), house: item.house })
    : careerFallback(t, 'career', 'narrative.participant.house', { house: item.house });
  const role = item.role ? careerFallback(t, 'career', 'narrative.participant.role', {
    role: careerFallback(t, 'career', 'narrative.labels.lordRole.' + item.role)
  }) : '';
  const placement = item.placementHouse !== undefined
    ? careerFallback(t, 'career', 'narrative.participant.placement', { house: item.placementHouse }) : '';
  return [base, role, placement].filter(Boolean).join(' ');
}

/** D10 chart facts carry the astronomical record's DignityStatus vocabulary,
 * not the separate pattern-assessment dignity vocabulary. */
export function careerDignity(t: CareerTranslator, value?: string): string {
  return careerFallback(t, 'career', 'presentation.dignity.' + (value ?? 'UNAVAILABLE'));
}
export function careerSign(t: CareerTranslator, value?: string): string {
  return careerFallback(t, 'career', 'presentation.signs.' + (value ?? 'UNAVAILABLE'));
}
