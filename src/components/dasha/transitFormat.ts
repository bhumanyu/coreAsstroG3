import type { DashaDomainTransitViewModel } from '../../product/analysis/dashaViewModel';
import type { TransitEffect } from '../../product/analysis/productAnalysisTypes';

const missingByEffect = {
  TRIGGER: 'trigger',
  MODIFIER: 'modifier',
  CHALLENGE: 'challenge',
  NO_MATERIAL_TRIGGER: 'noMaterialTrigger',
  UNKNOWN: 'unknown',
  INSUFFICIENT_DATA: 'insufficientData',
  UNAVAILABLE: 'unavailable'
} as const satisfies Record<TransitEffect, string>;

type MissingReason = typeof missingByEffect[TransitEffect] | 'partial' | 'conditional' | 'generic';
type MissingStatementKey = `sections.transit.missingStatement.${MissingReason}` | 'sections.transit.unavailableFor';

function isKnownEffect(effect: string): effect is TransitEffect {
  return Object.prototype.hasOwnProperty.call(missingByEffect, effect);
}

/** Availability qualifies missing copy before effect. The effect badge is independent;
 * fallback copy never upgrades the effect or changes either canonical field. */
export function resolveMissingStatementKey(transit: DashaDomainTransitViewModel): MissingStatementKey {
  switch (transit.status) {
    case 'UNAVAILABLE': return 'sections.transit.unavailableFor';
    case 'PARTIAL': return 'sections.transit.missingStatement.partial';
    case 'CONDITIONAL': return 'sections.transit.missingStatement.conditional';
    case 'AVAILABLE':
      return `sections.transit.missingStatement.${isKnownEffect(transit.effect) ? missingByEffect[transit.effect] : 'unknown'}`;
    default: return 'sections.transit.missingStatement.generic';
  }
}

/** Presentation only. Suppress effect badges when no assessment is available.
 * Unknown effect strings receive a neutral label, not a new canonical classification.
 */
export function resolveTransitPresentationState(transit: DashaDomainTransitViewModel) {
  return {
    status: transit.status,
    effect: transit.effect,
    knownStatus: ['AVAILABLE', 'PARTIAL', 'CONDITIONAL', 'UNAVAILABLE'].includes(transit.status),
    showEffect: ['AVAILABLE', 'PARTIAL', 'CONDITIONAL'].includes(transit.status),
    knownEffect: isKnownEffect(transit.effect) ? transit.effect : undefined,
    statement: transit.statement?.trim() ? transit.statement : undefined,
    missingStatementKey: resolveMissingStatementKey(transit)
  };
}
