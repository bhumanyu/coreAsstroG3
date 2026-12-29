import type { BirthDetails } from '../types';
import i18n from '../i18n/i18n';
import { getLocale } from '../i18n/localeUtils';

export interface BirthContext {
  name?: string;
  placeOfBirth?: string;
  formattedDate?: string;
  zoneLabel?: string;
  ayanamsa?: string;
}

export function buildBirthContext(birthDetails: BirthDetails): BirthContext;
export function buildBirthContext(birthDetails?: BirthDetails): BirthContext | undefined;
export function buildBirthContext(birthDetails?: BirthDetails): BirthContext | undefined {
  if (!birthDetails) return undefined;

  const tz = birthDetails.timeZone;
  const isoClean = birthDetails.dateTimeStr;

  let formattedDate = '';
  const language: 'en' | 'hi' = i18n.language.startsWith('hi') ? 'hi' : 'en';
  try {
    formattedDate = new Date(isoClean).toLocaleString(getLocale(language), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: tz,
      numberingSystem: 'latn'
    });
  } catch {
    formattedDate = new Date(isoClean).toLocaleString(getLocale(language), {
      dateStyle: 'medium',
      timeStyle: 'short',
      numberingSystem: 'latn'
    });
  }

  const zoneLabel =
    {
      UTC: 'UTC',
      'Asia/Kolkata': 'IST',
      'America/New_York': 'EST',
      'Europe/London': 'GMT',
      'Asia/Tokyo': 'JST'
    }[tz] || tz;

  return {
    name: birthDetails.name || i18n.t('dashboard:format.birthChart'),
    placeOfBirth: birthDetails.placeOfBirth,
    formattedDate,
    zoneLabel,
    ayanamsa: birthDetails.ayanamsa
  };
}
