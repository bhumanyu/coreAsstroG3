import { describe, it, expect } from 'vitest';
import {
  formatStrength,
  formatConfidence,
  formatDirection,
  formatEvidenceRole,
  formatD10Relationship,
  formatActivationEffect,
  formatTransitEffect,
  formatSeverity,
  formatCurrentActivation,
  careerNarrativeText,
  careerNarrativeOriginalText,
  resolveCareerNarrative,
  resolveCurrentActivationPresentation
} from '../careerFormat';

describe('Career presentation formatters (P-UI-04)', () => {
  describe('formatStrength', () => {
    it('formats known strengths into title case', () => {
      expect(formatStrength('STRONG')).toBe('Strong');
      expect(formatStrength('VERY_STRONG')).toBe('Very Strong');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatStrength(undefined)).toBe('Unavailable');
      expect(formatStrength('UNAVAILABLE')).toBe('Unavailable');
      expect(formatStrength('unavailable')).toBe('Unavailable');
    });
  });

  describe('formatConfidence', () => {
    it('formats known confidence literals', () => {
      expect(formatConfidence('HIGH')).toBe('High Confidence');
      expect(formatConfidence('MEDIUM')).toBe('Medium Confidence');
      expect(formatConfidence('LOW')).toBe('Low Confidence');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatConfidence(undefined)).toBe('Not available');
      expect(formatConfidence('UNAVAILABLE')).toBe('Not available');
    });
  });

  describe('formatDirection', () => {
    it('formats known direction literals', () => {
      expect(formatDirection('SUPPORT')).toBe('Supporting');
      expect(formatDirection('CHALLENGE')).toBe('Challenging');
      expect(formatDirection('NEUTRAL')).toBe('Neutral');
      expect(formatDirection('MIXED')).toBe('Mixed');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatDirection(undefined)).toBe('Not available');
      expect(formatDirection('UNAVAILABLE')).toBe('Not available');
      expect(formatDirection('')).toBe('Not available');
      expect(formatDirection('UNKNOWN_DIRECTION')).toBe('Not available');
    });

    it('normalizes casing and surrounding whitespace', () => {
      expect(formatDirection('  sUpPoRt  ')).toBe('Supporting');
    });
  });

  describe('formatEvidenceRole', () => {
    it('formats all 7 real product evidence roles', () => {
      expect(formatEvidenceRole('PRIMARY')).toBe('Primary Driver');
      expect(formatEvidenceRole('SUPPORTING')).toBe('Supporting');
      expect(formatEvidenceRole('CHALLENGING')).toBe('Challenging');
      expect(formatEvidenceRole('MODIFIER')).toBe('Modifier');
      expect(formatEvidenceRole('REFINEMENT')).toBe('Refinement');
      expect(formatEvidenceRole('CONFLICTING')).toBe('Conflicting');
      expect(formatEvidenceRole('NEUTRAL')).toBe('Contextual');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatEvidenceRole(undefined)).toBe('Not available');
      expect(formatEvidenceRole('UNAVAILABLE')).toBe('Not available');
    });
  });

  describe('formatD10Relationship', () => {
    it('formats valid D10 relationship enum values', () => {
      expect(formatD10Relationship('CONFIRMS')).toBe('Confirms');
      expect(formatD10Relationship('PARTIALLY_CONFIRMS')).toBe('Partially Confirms');
      expect(formatD10Relationship('MODIFIES')).toBe('Modifies');
      expect(formatD10Relationship('CONFLICTS')).toBe('Conflicts');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatD10Relationship(undefined)).toBe('Unavailable');
      expect(formatD10Relationship('UNAVAILABLE')).toBe('Unavailable');
    });
  });

  describe('formatActivationEffect', () => {
    it('formats activation effects', () => {
      expect(formatActivationEffect('ACTIVATES')).toBe('Activates');
      expect(formatActivationEffect('CHALLENGES')).toBe('Challenges');
      expect(formatActivationEffect('SUPPORTS')).toBe('Supports');
      expect(formatActivationEffect('NEUTRAL')).toBe('Neutral');
      expect(formatActivationEffect('AMPLIFIES')).toBe('Amplifies');
      expect(formatActivationEffect('OBSTRUCTS')).toBe('Obstructs');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatActivationEffect(undefined)).toBe('Unavailable');
      expect(formatActivationEffect('UNAVAILABLE')).toBe('Unavailable');
    });
  });

  describe('formatTransitEffect', () => {
    it('formats transit trigger effects', () => {
      expect(formatTransitEffect('TRIGGER')).toBe('Trigger');
      expect(formatTransitEffect('MODIFIER')).toBe('Modifier');
      expect(formatTransitEffect('CHALLENGE')).toBe('Challenge');
      expect(formatTransitEffect('NO_MATERIAL_TRIGGER')).toBe('No Material Trigger');
      expect(formatTransitEffect('UNKNOWN')).toBe('Unknown');
      expect(formatTransitEffect('INSUFFICIENT_DATA')).toBe('Insufficient Data');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatTransitEffect(undefined)).toBe('Unavailable');
      expect(formatTransitEffect('UNAVAILABLE')).toBe('Unavailable');
    });
  });

  describe('formatCurrentActivation', () => {
    it('formats the legacy C11 timing-status vocabulary', () => {
      expect(formatCurrentActivation('ACTIVE')).toBe('Active');
      expect(formatCurrentActivation('PARTIALLY_ACTIVE')).toBe('Partially active');
      expect(formatCurrentActivation('INACTIVE')).toBe('Inactive');
      expect(formatCurrentActivation('UNKNOWN')).toBe('Unknown');
    });

    it('formats the CW-01 hierarchy vocabulary', () => {
      expect(formatCurrentActivation('STRONG')).toBe('Strong');
      expect(formatCurrentActivation('MODERATE')).toBe('Moderate');
      expect(formatCurrentActivation('LOW')).toBe('Low');
      expect(formatCurrentActivation('INSUFFICIENT_DATA')).toBe('Insufficient data');
    });

    it('passes free-form legacy timing strings through verbatim', () => {
      expect(formatCurrentActivation('Jupiter / Saturn')).toBe('Jupiter / Saturn');
    });

    it('returns Unavailable for undefined, empty, or UNAVAILABLE', () => {
      expect(formatCurrentActivation(undefined)).toBe('Not available');
      expect(formatCurrentActivation('')).toBe('Not available');
      expect(formatCurrentActivation('UNAVAILABLE')).toBe('Not available');
    });
  });

  describe('resolveCareerNarrative / careerNarrativeText', () => {
    it('returns the narrative when it is available in the locale', () => {
      expect(careerNarrativeText('Executive trajectory confirmed.', 'en')).toBe('Executive trajectory confirmed.');
      expect(careerNarrativeText('करियर पथ मजबूत है।', 'hi')).toBe('करियर पथ मजबूत है।');
      expect(resolveCareerNarrative('Executive trajectory confirmed.', 'en')).toEqual({
        kind: 'available',
        text: 'Executive trajectory confirmed.'
      });
    });

    it('returns the localized fallback for English-only narrative under Hindi', () => {
      expect(careerNarrativeText('Executive trajectory confirmed.', 'hi')).toBe('हिंदी में व्याख्या उपलब्ध नहीं है');
      expect(resolveCareerNarrative('Executive trajectory confirmed.', 'hi')).toEqual({
        kind: 'locale-unavailable',
        fallbackText: 'हिंदी में व्याख्या उपलब्ध नहीं है',
        sourceText: 'Executive trajectory confirmed.'
      });
    });

    it('distinguishes absent narrative from untranslated narrative', () => {
      expect(careerNarrativeText(undefined, 'hi')).toBeUndefined();
      expect(careerNarrativeText('', 'en')).toBeUndefined();
      expect(careerNarrativeText('RAW_ENUM_TOKEN_VALUE', 'en')).toBeUndefined();
      expect(careerNarrativeText('English only prose.', 'hi')).not.toBeUndefined();
      expect(careerNarrativeOriginalText(undefined, 'hi')).toBeUndefined();
      expect(careerNarrativeOriginalText('English only prose.', 'en')).toBeUndefined();
      expect(careerNarrativeOriginalText('English only prose.', 'hi')).toBe('English only prose.');
    });
  });

  describe('resolveCurrentActivationPresentation', () => {
    it('localizes known enum tokens regardless of casing and whitespace', () => {
      expect(resolveCurrentActivationPresentation('ACTIVE', 'en')).toBe('Active');
      expect(resolveCurrentActivationPresentation('  partially_active ', 'en')).toBe('Partially active');
      expect(resolveCurrentActivationPresentation('insufficient_data', 'en')).toBe('Insufficient data');
      expect(resolveCurrentActivationPresentation('UNKNOWN', 'en')).toBe('Unknown');
      expect(resolveCurrentActivationPresentation('UNAVAILABLE', 'en')).toBe('Not available');
      expect(resolveCurrentActivationPresentation('STRONG', 'en')).toBe('Strong');
      expect(resolveCurrentActivationPresentation('MODERATE', 'en')).toBe('Moderate');
      expect(resolveCurrentActivationPresentation('LOW', 'en')).toBe('Low');
    });

    it('localizes tokens in Hindi', () => {
      expect(resolveCurrentActivationPresentation('ACTIVE', 'hi')).toBe('सक्रिय');
      expect(resolveCurrentActivationPresentation('INSUFFICIENT_DATA', 'hi')).toBe('अपर्याप्त डेटा');
    });

    it('routes producer prose through the narrative safety/locale gate', () => {
      expect(resolveCurrentActivationPresentation('High-leverage vocational period.', 'en'))
        .toBe('High-leverage vocational period.');
      expect(resolveCurrentActivationPresentation('High-leverage vocational period.', 'hi'))
        .toBe('हिंदी में व्याख्या उपलब्ध नहीं है');
      expect(resolveCurrentActivationPresentation('करियर की अवधि सक्रिय है।', 'hi'))
        .toBe('करियर की अवधि सक्रिय है।');
    });

    it('never returns raw enum-like or unsafe strings', () => {
      expect(resolveCurrentActivationPresentation('SOME_FUTURE_TOKEN', 'en')).toBeUndefined();
      expect(resolveCurrentActivationPresentation('Jupiter / Saturn', 'hi')).toBe('हिंदी में व्याख्या उपलब्ध नहीं है');
      expect(resolveCurrentActivationPresentation('   ', 'en')).toBeUndefined();
      expect(resolveCurrentActivationPresentation(undefined, 'en')).toBeUndefined();
      expect(resolveCurrentActivationPresentation('', 'hi')).toBeUndefined();
    });
  });

  describe('formatSeverity', () => {
    it('formats qualification severities', () => {
      expect(formatSeverity('HIGH')).toBe('High Severity');
      expect(formatSeverity('MEDIUM')).toBe('Moderate');
      expect(formatSeverity('LOW')).toBe('Low Impact');
    });

    it('returns Unavailable for undefined or UNAVAILABLE', () => {
      expect(formatSeverity(undefined)).toBe('Not available');
      expect(formatSeverity('UNAVAILABLE')).toBe('Not available');
    });
  });
});
