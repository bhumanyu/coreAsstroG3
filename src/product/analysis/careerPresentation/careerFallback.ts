import type { i18n, TFunction } from 'i18next';
import { resources } from '../../../i18n/resources';

type Namespace = 'career' | 'enums';
export type CareerTranslator = (key: string, options?: Record<string, unknown>) => string;

function englishValue(namespace: Namespace, key: string): string | undefined {
  let value: unknown = resources.en[namespace];
  for (const part of key.split('.')) {
    if (!value || typeof value !== 'object' || !Object.prototype.hasOwnProperty.call(value, part)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return typeof value === 'string' && value.trim() ? value : undefined;
}

/** Explicit locale → English → unavailable. Never return a translation key or producer enum. */
export function careerFallback(t: CareerTranslator, namespace: Namespace, key: string, params: Record<string, unknown> = {}, instance?: i18n): string {
  const usable = (value: unknown) => typeof value === 'string' && value.trim() && value !== key && value !== namespace + ':' + key && !/\{\{[^}]+\}\}/.test(value);
  const english = englishValue(namespace, key);
  if (english && (!instance || instance.exists(key, { ns: namespace, lng: instance.resolvedLanguage ?? instance.language, fallbackLng: false }))) {
    const localized = t(key, params);
    if (usable(localized)) return localized;
  }
  if (english) {
    // i18next handles interpolation and escaping; static fallback also works for detached projections.
    const translated = t(key, { ...params, lng: 'en', defaultValue: english });
    if (usable(translated)) return translated;
    const interpolated = english.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name) =>
      typeof params[name] === 'string' || typeof params[name] === 'number' ? String(params[name]) : match);
    if (usable(interpolated)) return interpolated;
  }
  const unavailable = t('presentation.unavailable', { ns: 'career' });
  return typeof unavailable === 'string' && unavailable.trim() && unavailable !== 'presentation.unavailable' && unavailable !== 'career:presentation.unavailable'
    ? unavailable : 'Unavailable';
}
export function careerTranslation(t: TFunction, instance?: i18n): CareerTranslator {
  return (key, params) => careerFallback(t as CareerTranslator, 'career', key, params, instance);
}
