import { useMemo } from 'react';
import i18n from './i18n';
import type { AppLanguage } from './config';
import type { Nakshatra, Planet, Sign } from '../types';
import { getNakshatraName, getPlanetName, getSignName } from './astrologyNames';

export function useAstrologyNames() {
  const language = (i18n.resolvedLanguage?.startsWith('hi') ? 'hi' : 'en') as AppLanguage;
  return useMemo(() => ({
    language,
    planetName: (planet: Planet | string) => getPlanetName(planet, language),
    signName: (sign: Sign | string | undefined) => getSignName(sign, language),
    nakshatraName: (nakshatra: Nakshatra | string | undefined) => getNakshatraName(nakshatra, language)
  }), [language]);
}
