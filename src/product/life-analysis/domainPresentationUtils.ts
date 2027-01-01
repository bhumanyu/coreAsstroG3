/**
 * Domain presentation utilities for P-029 product layer.
 * Provides shared registry and formatting functions for domain display in UI.
 */

import i18n from '../../i18n/i18n';
import { getPlanetName } from '../../i18n/astrologyNames';
import type { DomainId } from '../../domain/interpretation';
import type {
  TimingActivationEffect,
  TransitTriggerEffect,
  EvidenceSource
} from '../../domain/interpretation';
import type { DomainEvidence } from '../../domain/interpretation/DomainEvidence';
import type {
  EvidenceSourceViewModel,
  EvidenceSourceType
} from './lifeAnalysisEvidenceTypes';

/**
 * Map of domain IDs to their UI display names.
 * Used consistently across all P-029 components.
 * Stage-1 only supports CAREER and WEALTH; others are included for future expansion.
 */
export const DOMAIN_DISPLAY_NAMES: Record<DomainId | string, string> = {
  CAREER: 'Career',
  WEALTH: 'Wealth',
  MARRIAGE: 'Marriage',
  CHILDREN: 'Children',
  PROPERTY: 'Property',
  HEALTH: 'Health',
  SPIRITUALITY: 'Spirituality'
};

const VARGA_NAMES: Record<string, string> = {
  D1: 'D1 Rasi',
  D2: 'D2 Hora',
  D3: 'D3 Drekkana',
  D7: 'D7 Saptamsa',
  D9: 'D9 Navamsa',
  D10: 'D10 Dasamsa',
  D12: 'D12 Dvadasamsa',
  D16: 'D16 Shodasamsa',
  D20: 'D20 Vimsamsa',
  D24: 'D24 Chaturvimsamsa',
  D27: 'D27 Saptavimsamsa',
  D30: 'D30 Trimsamsa',
  D40: 'D40 Khavedamsa',
  D45: 'D45 Akshavedamsa',
  D60: 'D60 Shastiamsa'
};

/**
 * Format a domain ID to its UI display name.
 * Falls back to title-casing the domain ID if not in registry.
 */
export function formatDomainDisplayName(domain: DomainId | string, language = 'en'): string {
  if (Object.prototype.hasOwnProperty.call(DOMAIN_DISPLAY_NAMES, domain)) {
    return i18n.t('reports:lifeAnalysis.presentation.domains.' + domain, { lng: language });
  }
  return i18n.t('reports:lifeAnalysis.presentation.unavailable', { lng: language });
}

/**
 * Resolves the display label for a domain evidence item based on its sourceType and source.
 */
export function resolveEvidenceSourceLabel(
  evidence: Pick<DomainEvidence, 'sourceType' | 'source' | 'timing'>,
  language = 'en'
): string {
  const t = (key: string, options = {}) => i18n.t('reports:lifeAnalysis.presentation.' + key, { lng: language, ...options });
  if (evidence.sourceType === 'VARGA') {
    return Object.prototype.hasOwnProperty.call(VARGA_NAMES, evidence.source)
      ? t('vargas.' + evidence.source) : t('sources.VARGA');
  }
  if (evidence.sourceType === 'DASHA' && evidence.timing?.planet) {
    return t('dashaPlanet', { planet: getPlanetName(evidence.timing.planet, language.startsWith('hi') ? 'hi' : 'en') });
  }
  const type = evidence.sourceType;
  return ['HOUSE','LORDSHIP','PLANET','ASPECT','YOGA','STRENGTH','DASHA','TRANSIT'].includes(type)
    ? t('sources.' + type) : t(evidence.source === 'D1' ? 'sources.NATAL' : 'sources.OTHER');
}

/**
 * Maps domain evidence to an EvidenceSourceViewModel.
 * Driven deterministically by `evidence.sourceType`.
 */
export function mapEvidenceSource(
  evidence: DomainEvidence
): EvidenceSourceViewModel {
  return Object.freeze({
    type: evidence.sourceType,
    source: evidence.source,
    planet: evidence.timing?.planet,
    label: resolveEvidenceSourceLabel(evidence)
  });
}

/**
 * Format analysis data completeness label for UI display.
 */
export function formatCompletenessLabel(
  overall: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA',
  language = 'en'
): string {
  return i18n.t('reports:lifeAnalysis.presentation.labels.' + (['COMPLETE','PARTIAL','INSUFFICIENT_DATA'].includes(overall) ? overall : 'UNAVAILABLE'), { lng: language });
}

/**
 * Map data completeness level to product status for UI state.
 */
export function mapProductStatus(
  overall: 'COMPLETE' | 'PARTIAL' | 'INSUFFICIENT_DATA'
): 'READY' | 'PARTIAL' | 'INSUFFICIENT_DATA' {
  if (overall === 'COMPLETE') {
    return 'READY';
  }
  if (overall === 'PARTIAL') {
    return 'PARTIAL';
  }
  return 'INSUFFICIENT_DATA';
}

/**
 * Map a Dasha/Timing activation effect to a UI tone for styling/presentation.
 * Used to classify visual treatment (positive, warning, negative, neutral).
 */
export function getTimingEffectTone(
  effect: TimingActivationEffect | string | undefined
): 'positive' | 'warning' | 'negative' | 'neutral' {
  switch (effect) {
    case 'ACTIVATES':
    case 'PARTIALLY_ACTIVATES':
      return 'positive';
    case 'CHALLENGES':
      return 'negative';
    case 'DOES_NOT_ACTIVATE':
    case 'INSUFFICIENT_DATA':
      return 'neutral';
    default:
      return 'neutral';
  }
}

/**
 * Map a Transit trigger effect to a UI tone for styling/presentation.
 * Used to classify visual treatment (positive, warning, negative, neutral).
 */
export function getTransitEffectTone(
  effect: TransitTriggerEffect | string | undefined
): 'positive' | 'warning' | 'negative' | 'neutral' {
  switch (effect) {
    case 'TRIGGER':
      return 'positive';
    case 'CHALLENGE':
      return 'negative';
    case 'MODIFIER':
      return 'warning';
    case 'NO_MATERIAL_TRIGGER':
    case 'INSUFFICIENT_DATA':
      return 'neutral';
    default:
      return 'neutral';
  }
}
