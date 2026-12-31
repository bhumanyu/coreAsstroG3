import type { CareerDashaProjectionState, CareerTimingProduct } from './dashaTimingTypes';
import { careerStatusLabel } from '../analysis/careerPresentation/careerStatusLabels';
import type { CareerTranslator } from '../analysis/careerPresentation/careerFallback';

/** Locale changes wording only; the projection state is never resolved here. */
const stateLabels = {
  en: {
    INVALID: 'Invalid source',
    MISSING: 'Canonical assessment missing',
    UNAVAILABLE: 'Assessment unavailable',
    UNASSESSED: 'Not assessed',
    PARTIALLY_RESOLVED: 'Partially resolved',
    ASSESSED_EMPTY: 'Assessed; no qualifying evidence',
    ASSESSED_AVAILABLE: 'Assessed; evidence available'
  },
  hi: {
    INVALID: 'अमान्य स्रोत',
    MISSING: 'प्रामाणिक आकलन अनुपस्थित',
    UNAVAILABLE: 'आकलन उपलब्ध नहीं',
    UNASSESSED: 'आकलन नहीं किया गया',
    PARTIALLY_RESOLVED: 'आंशिक रूप से निर्धारित',
    ASSESSED_EMPTY: 'आकलन पूरा; योग्य साक्ष्य नहीं',
    ASSESSED_AVAILABLE: 'आकलन पूरा; साक्ष्य उपलब्ध'
  }
} satisfies Record<'en' | 'hi', Record<CareerDashaProjectionState, string>>;

export function careerDashaProjectionStateLabel(state: CareerDashaProjectionState, language: string): string {
  return stateLabels[language.toLowerCase().startsWith('hi') ? 'hi' : 'en'][state];
}

type Period = NonNullable<CareerTimingProduct['mahadasha']>;
export function careerDashaPeriodLabels(t: CareerTranslator, period: Period, language = 'en') {
  const role = period.role === 'PRIMARY_DRIVER' ? 'PRIMARY' : period.role;
  // Dedicated timing-role copy, deliberately independent of transit-effect vocabulary.
  const roleLabel = role === 'TRIGGER'
    ? (language.toLowerCase().startsWith('hi') ? 'सक्रियण का संकेतक' : 'Activation trigger')
    : role === undefined
      ? t('productEvidenceRole.UNAVAILABLE')
      : careerStatusLabel(t, 'productEvidenceRole', role);
  return {
    role: roleLabel,
    direction: careerStatusLabel(t, 'productDirection', period.direction),
    effect: careerStatusLabel(t, 'activationEffect', period.effect)
  };
}

/** Technical provenance labels; IDs remain unmodified and are never translated. */
export function careerDashaTraceLabels(language: string) {
  return language.toLowerCase().startsWith('hi') ? {
    record: 'प्रामाणिक साक्ष्य रिकॉर्ड', occurrence: 'साक्ष्य घटना ID', rule: 'नियम ID',
    source: 'मूल स्रोत ID', root: 'जन्म कुंडली की अर्थगत पहचान',
    missingOccurrence: 'साक्ष्य घटना का संदर्भ अनिर्धारित', missingRule: 'नियम का संदर्भ अनिर्धारित',
    diagnostics: 'स्रोत निदान', view: 'साक्ष्य और स्रोत देखें'
  } : {
    record: 'Canonical evidence record', occurrence: 'Evidence occurrence ID', rule: 'Rule ID',
    source: 'Upstream source ID', root: 'Natal semantic identity',
    missingOccurrence: 'Unresolved evidence occurrence reference', missingRule: 'Unresolved rule reference',
    diagnostics: 'Source diagnostics', view: 'View evidence and provenance'
  };
}
