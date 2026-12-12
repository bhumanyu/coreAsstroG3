/**
 * Overview Presentation Formatters (P-UI-03).
 *
 * Adapter over the shared product-layer user-facing interpretation contract.
 * Canonical enums remain unchanged; only their display representation changes.
 */
import type {
  ProductConfidence,
  ProductDirection,
  ProductEvidenceRole,
  ProductStatus
} from '../../product/analysis/productAnalysisTypes';
import type { AppPage } from '../../app/navigation/navigationTypes';
import type { OverviewFinding } from '../../product/analysis/overviewViewModel';
import {
  formatEvidenceConfidence,
  formatIndicationStrength,
  formatOutcome,
  formatUserFacingClassification
} from '../../product/life-analysis/userFacingInterpretation';

export function formatDirection(direction?: ProductDirection | string): string {
  return formatUserFacingClassification(direction);
}

export function formatEvidenceRole(role?: ProductEvidenceRole | string): string {
  return formatUserFacingClassification(role);
}

export function formatConfidence(confidence?: ProductConfidence | string): string {
  return formatEvidenceConfidence(confidence);
}

export function formatStrength(strength?: string): string {
  return formatIndicationStrength(strength);
}

export function formatProductStatus(status?: ProductStatus | string): string {
  switch (status) {
    case 'READY': return 'Complete';
    case 'PARTIAL': return 'Partially complete';
    case 'ERROR': return 'Could not be completed';
    default: return 'In progress';
  }
}

export function formatRelationship(rel?: string): string {
  if (!rel) return 'Not available';
  return formatUserFacingClassification(rel);
}

export function formatSeverity(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  switch (severity) {
    case 'HIGH': return 'High severity';
    case 'MEDIUM': return 'Moderate';
    case 'LOW': return 'Low impact';
    default: return 'Information';
  }
}

/** Outcome label for Overview domain cards; never concatenates other dimensions. */
export function formatDomainOutcome(status?: string): string {
  return formatOutcome(status);
}

/**
 * UX-09: maps an overview finding to the canonical page that owns its
 * underlying evidence, so each finding can deep-link into the analysis.
 * Returns undefined when no single owning page can be determined.
 */
export function findingTargetPage(finding: OverviewFinding): AppPage | undefined {
  const source = finding.technical.source.trim().toUpperCase();
  switch (source) {
    case 'DASHA':
      return 'dasha';
    case 'TRANSIT':
      return 'transit';
    case 'CAREER':
      return 'career';
    case 'WEALTH':
      return 'wealth';
    default:
      break;
  }
  if (/^D(?:[2-9]|1\d|2\d|3\d|4\d)$/.test(source)) {
    return 'divisional';
  }
  if (source === 'NATAL' || source === 'D1' || source === 'C4_STRUCTURAL_REASONING'
    || source === 'HOUSE' || source === 'PLANET' || source === 'ASTROLOGICAL_INDICATION') {
    return 'horoscope';
  }
  return undefined;
}
