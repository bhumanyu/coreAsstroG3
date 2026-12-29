import i18n from '../../i18n/i18n';

export const REPORT_SECTION_IDS = [
  'birth-information',
  'methodology',
  'executive-summary',
  'ascendant',
  'planets',
  'houses',
  'functional-roles',
  'yogas',
  'planetary-strength',
  'd9',
  'd10',
  'vimshottari',
  'current-dasha',
  'current-transit',
  'life-themes',
  'major-life-periods',
  'overall-synthesis'
] as const;

export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number];

export interface NavigationItem {
  readonly id: ReportSectionId;
  readonly number: number;
  readonly label: string;
}

export const REPORT_NAVIGATION: readonly NavigationItem[] = [
  { id: 'birth-information', number: 1, label: i18n.t('reports:sections.birthInformation') },
  { id: 'methodology', number: 2, label: i18n.t('reports:sections.methodologyScope') },
  { id: 'executive-summary', number: 3, label: i18n.t('reports:sections.executiveSummary') },
  { id: 'ascendant', number: 4, label: i18n.t('reports:sections.ascendant') },
  { id: 'planets', number: 5, label: i18n.t('reports:sections.planetaryAnalysis') },
  { id: 'houses', number: 6, label: i18n.t('reports:sections.houseAnalysis') },
  { id: 'functional-roles', number: 7, label: i18n.t('reports:sections.functionalRoles') },
  { id: 'yogas', number: 8, label: i18n.t('reports:sections.yogaFormations') },
  { id: 'planetary-strength', number: 9, label: i18n.t('reports:sections.planetaryStrengths') },
  { id: 'd9', number: 10, label: i18n.t('reports:sections.d9Navamsha') },
  { id: 'd10', number: 11, label: i18n.t('reports:sections.d10Dashamsha') },
  { id: 'vimshottari', number: 12, label: i18n.t('reports:sections.vimshottariDasha') },
  { id: 'current-dasha', number: 13, label: i18n.t('reports:sections.activeDasha') },
  { id: 'current-transit', number: 14, label: i18n.t('reports:sections.currentTransit') },
  { id: 'life-themes', number: 15, label: i18n.t('reports:sections.lifeThemes') },
  { id: 'major-life-periods', number: 16, label: i18n.t('reports:sections.majorLifePeriods') },
  { id: 'overall-synthesis', number: 17, label: i18n.t('reports:sections.overallSynthesis') }
];

export function formatLongitude(deg?: number): string {
  if (deg === undefined || deg === null || Number.isNaN(deg)) {
    return i18n.t('common:notAvailable');
  }
  return `${deg.toFixed(2)}°`;
}

export function formatConfidence(conf?: string): string {
  if (!conf) return i18n.t('common:notAvailable');
  const key = conf.toUpperCase();
  if (key === 'HIGH') return i18n.t('enums:productConfidence.HIGH');
  if (key === 'MEDIUM') return i18n.t('enums:productConfidence.MEDIUM');
  if (key === 'LOW') return i18n.t('enums:productConfidence.LOW');
  return i18n.t('common:notAvailable');
}

export function formatAvailability(status?: string): string {
  if (!status) return i18n.t('common:notAvailable');
  switch (status.toUpperCase()) {
    case 'AVAILABLE': return i18n.t('enums:dashaAvailability.AVAILABLE');
    case 'PARTIAL': return i18n.t('enums:dashaAvailability.PARTIAL');
    case 'UNAVAILABLE': return i18n.t('enums:dashaAvailability.UNAVAILABLE');
    default: return i18n.t('enums:dashaAvailability.UNAVAILABLE');
  }
}

export function formatPlanetName(planet?: string): string {
  if (!planet) return i18n.t('common:notAvailable');
  return planet.charAt(0).toUpperCase() + planet.slice(1).toLowerCase();
}

export function formatSignName(sign?: string): string {
  if (!sign) return i18n.t('common:notAvailable');
  return sign.charAt(0).toUpperCase() + sign.slice(1).toLowerCase();
}

export function formatLifeThemeLabel(theme?: string): string {
  if (!theme) return i18n.t('common:notAvailable');
  return theme
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatYogaCategory(category?: string): string {
  if (!category) return i18n.t('common:notAvailable');
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function formatFunctionalRole(role?: string): string {
  if (!role) return i18n.t('common:notAvailable');
  const key = role.toUpperCase();
  if (key === 'BENEFIC') return i18n.t('enums:functionalNature.BENEFIC');
  if (key === 'MALEFIC') return i18n.t('enums:functionalNature.MALEFIC');
  if (key === 'MIXED') return i18n.t('enums:functionalNature.MIXED');
  if (key === 'NEUTRAL') return i18n.t('enums:functionalNature.NEUTRAL');
  return i18n.t('common:notAvailable');
}
