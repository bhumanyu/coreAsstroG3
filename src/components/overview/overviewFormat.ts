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
import { resolveUserFacingCopy } from '../../product/life-analysis/userFacingInterpretation';
import i18n from '../../i18n/i18n';

export function formatDirection(direction?: ProductDirection | string): string {
  return formatUserFacingClassification(direction, resolveUserFacingCopy(i18n.language));
}

export function formatEvidenceRole(role?: ProductEvidenceRole | string): string {
  return formatUserFacingClassification(role, resolveUserFacingCopy(i18n.language));
}

export function formatConfidence(confidence?: ProductConfidence | string): string {
  return formatEvidenceConfidence(confidence, resolveUserFacingCopy(i18n.language));
}

export function formatStrength(strength?: string): string {
  return formatIndicationStrength(strength, resolveUserFacingCopy(i18n.language));
}

export function formatProductStatus(status?: ProductStatus | string): string {
  switch (status) {
    case 'READY': return i18n.t('dashboard:format.productStatus.ready');
    case 'PARTIAL': return i18n.t('dashboard:format.productStatus.partial');
    case 'ERROR': return i18n.t('dashboard:format.productStatus.error');
    default: return i18n.t('dashboard:format.productStatus.inProgress');
  }
}

export function formatRelationship(rel?: string): string {
  if (!rel) return resolveUserFacingCopy(i18n.language).notAvailable;
  return formatUserFacingClassification(rel, resolveUserFacingCopy(i18n.language));
}

export function formatSeverity(severity?: 'LOW' | 'MEDIUM' | 'HIGH' | string): string {
  switch (severity) {
    case 'HIGH': return i18n.t('dashboard:format.severity.high');
    case 'MEDIUM': return i18n.t('dashboard:format.severity.medium');
    case 'LOW': return i18n.t('dashboard:format.severity.low');
    default: return i18n.t('dashboard:format.severity.info');
  }
}

/** Outcome label for Overview domain cards; never concatenates other dimensions. */
export function formatDomainOutcome(status?: string): string {
  return formatOutcome(status, resolveUserFacingCopy(i18n.language));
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
