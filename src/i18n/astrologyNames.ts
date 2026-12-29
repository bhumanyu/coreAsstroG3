import { Nakshatra, Planet, Sign } from '../types';
import type { AppLanguage as I18nAppLanguage } from './config';

export const ENGLISH_NAMES = {
  planets: {
    [Planet.SUN]: 'Sun',
    [Planet.MOON]: 'Moon',
    [Planet.MARS]: 'Mars',
    [Planet.MERCURY]: 'Mercury',
    [Planet.JUPITER]: 'Jupiter',
    [Planet.VENUS]: 'Venus',
    [Planet.SATURN]: 'Saturn',
    [Planet.RAHU]: 'Rahu',
    [Planet.KETU]: 'Ketu'
  } satisfies Record<Planet, string>,
  signs: {
    [Sign.ARIES]: 'Aries',
    [Sign.TAURUS]: 'Taurus',
    [Sign.GEMINI]: 'Gemini',
    [Sign.CANCER]: 'Cancer',
    [Sign.LEO]: 'Leo',
    [Sign.VIRGO]: 'Virgo',
    [Sign.LIBRA]: 'Libra',
    [Sign.SCORPIO]: 'Scorpio',
    [Sign.SAGITTARIUS]: 'Sagittarius',
    [Sign.CAPRICORN]: 'Capricorn',
    [Sign.AQUARIUS]: 'Aquarius',
    [Sign.PISCES]: 'Pisces'
  } satisfies Record<Sign, string>,
  nakshatras: {
    [Nakshatra.ASHWINI]: 'Ashwini',
    [Nakshatra.BHARANI]: 'Bharani',
    [Nakshatra.KRITTIKA]: 'Krittika',
    [Nakshatra.ROHINI]: 'Rohini',
    [Nakshatra.MRIGASHIRA]: 'Mrigashira',
    [Nakshatra.ARDRA]: 'Ardra',
    [Nakshatra.PUNARVASU]: 'Punarvasu',
    [Nakshatra.PUSHYA]: 'Pushya',
    [Nakshatra.ASHLESHA]: 'Ashlesha',
    [Nakshatra.MAGHA]: 'Magha',
    [Nakshatra.PURVA_PHALGUNI]: 'Purva Phalguni',
    [Nakshatra.UTTARA_PHALGUNI]: 'Uttara Phalguni',
    [Nakshatra.HASTA]: 'Hasta',
    [Nakshatra.CHITRA]: 'Chitra',
    [Nakshatra.SWATI]: 'Swati',
    [Nakshatra.VISHAKHA]: 'Vishakha',
    [Nakshatra.ANURADHA]: 'Anuradha',
    [Nakshatra.JYESHTHA]: 'Jyeshtha',
    [Nakshatra.MULA]: 'Mula',
    [Nakshatra.PURVA_ASHADHA]: 'Purva Ashadha',
    [Nakshatra.UTTARA_ASHADHA]: 'Uttara Ashadha',
    [Nakshatra.SHRAVANA]: 'Shravana',
    [Nakshatra.DHANISHTA]: 'Dhanishtha',
    [Nakshatra.SHATABHISHA]: 'Shatabhisha',
    [Nakshatra.PURVA_BHADRAPADA]: 'Purva Bhadrapada',
    [Nakshatra.UTTARA_BHADRAPADA]: 'Uttara Bhadrapada',
    [Nakshatra.REVATI]: 'Revati'
  } satisfies Record<Nakshatra, string>
};

export const HINDI_NAMES = {
  planets: {
    [Planet.SUN]: 'सूर्य',
    [Planet.MOON]: 'चंद्र',
    [Planet.MARS]: 'मंगल',
    [Planet.MERCURY]: 'बुध',
    [Planet.JUPITER]: 'बृहस्पति',
    [Planet.VENUS]: 'शुक्र',
    [Planet.SATURN]: 'शनि',
    [Planet.RAHU]: 'राहु',
    [Planet.KETU]: 'केतु'
  } satisfies Record<Planet, string>,
  signs: {
    [Sign.ARIES]: 'मेष',
    [Sign.TAURUS]: 'वृषभ',
    [Sign.GEMINI]: 'मिथुन',
    [Sign.CANCER]: 'कर्क',
    [Sign.LEO]: 'सिंह',
    [Sign.VIRGO]: 'कन्या',
    [Sign.LIBRA]: 'तुला',
    [Sign.SCORPIO]: 'वृश्चिक',
    [Sign.SAGITTARIUS]: 'धनु',
    [Sign.CAPRICORN]: 'मकर',
    [Sign.AQUARIUS]: 'कुम्भ',
    [Sign.PISCES]: 'मीन'
  } satisfies Record<Sign, string>,
  nakshatras: {
    [Nakshatra.ASHWINI]: 'अश्विनी',
    [Nakshatra.BHARANI]: 'भरणी',
    [Nakshatra.KRITTIKA]: 'कृत्तिका',
    [Nakshatra.ROHINI]: 'रोहिणी',
    [Nakshatra.MRIGASHIRA]: 'मृगशिरा',
    [Nakshatra.ARDRA]: 'आर्द्रा',
    [Nakshatra.PUNARVASU]: 'पुनर्वसु',
    [Nakshatra.PUSHYA]: 'पुष्य',
    [Nakshatra.ASHLESHA]: 'आश्लेषा',
    [Nakshatra.MAGHA]: 'मघा',
    [Nakshatra.PURVA_PHALGUNI]: 'पूर्व फाल्गुनी',
    [Nakshatra.UTTARA_PHALGUNI]: 'उत्तर फाल्गुनी',
    [Nakshatra.HASTA]: 'हस्त',
    [Nakshatra.CHITRA]: 'चित्रा',
    [Nakshatra.SWATI]: 'स्वाती',
    [Nakshatra.VISHAKHA]: 'विशाखा',
    [Nakshatra.ANURADHA]: 'अनुराधा',
    [Nakshatra.JYESHTHA]: 'ज्येष्ठा',
    [Nakshatra.MULA]: 'मूल',
    [Nakshatra.PURVA_ASHADHA]: 'पूर्वाषाढ़ा',
    [Nakshatra.UTTARA_ASHADHA]: 'उत्तराषाढ़ा',
    [Nakshatra.SHRAVANA]: 'श्रवण',
    [Nakshatra.DHANISHTA]: 'धनिष्ठा',
    [Nakshatra.SHATABHISHA]: 'शतभिषा',
    [Nakshatra.PURVA_BHADRAPADA]: 'पूर्व भाद्रपद',
    [Nakshatra.UTTARA_BHADRAPADA]: 'उत्तर भाद्रपद',
    [Nakshatra.REVATI]: 'रेवती'
  } satisfies Record<Nakshatra, string>
};

export function getPlanetName(planet: Planet | string, language: I18nAppLanguage): string {
  if (!(planet in ENGLISH_NAMES.planets)) return String(planet);
  return language === 'hi'
    ? HINDI_NAMES.planets[planet as Planet]
    : ENGLISH_NAMES.planets[planet as Planet];
}

export function getSignName(sign: Sign | string | undefined, language: I18nAppLanguage): string {
  if (!sign) return '';
  if (!(sign in ENGLISH_NAMES.signs)) return String(sign);
  return language === 'hi'
    ? HINDI_NAMES.signs[sign as Sign]
    : ENGLISH_NAMES.signs[sign as Sign];
}

export function getNakshatraName(nakshatra: Nakshatra | string | undefined, language: I18nAppLanguage): string {
  if (!nakshatra) return '';
  if (!(nakshatra in ENGLISH_NAMES.nakshatras)) return String(nakshatra);
  return language === 'hi'
    ? HINDI_NAMES.nakshatras[nakshatra as Nakshatra]
    : ENGLISH_NAMES.nakshatras[nakshatra as Nakshatra];
}
