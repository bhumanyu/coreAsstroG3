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
export function careerDashaPeriodLabels(t: CareerTranslator, period: Period) {
  const role = period.role === 'PRIMARY_DRIVER' ? 'PRIMARY' : period.role;
  // TRIGGER is a timing role, not an evidence polarity; preserve its name.
  const roleLabel = role === 'TRIGGER'
    ? careerStatusLabel(t, 'transitEffect', 'TRIGGER')
    : role === undefined
      ? t('productEvidenceRole.UNAVAILABLE')
      : careerStatusLabel(t, 'productEvidenceRole', role);
  return {
    role: roleLabel,
    direction: careerStatusLabel(t, 'productDirection', period.direction),
    effect: careerStatusLabel(t, 'activationEffect', period.effect)
  };
}
