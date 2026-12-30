import { beforeEach, describe, expect, it } from 'vitest';
import i18n from '../../../i18n/i18n';
import {
  formatAvailability,
  formatDirection,
  formatRole,
  formatSeverity,
  formatTransitEffect
} from '../dashaFormat';

const expectNoRawEnumToken = (value: string) => {
  expect(value).not.toMatch(/^[A-Z0-9_]+$/);
};

type StrictFormatterCase = {
  readonly name: string;
  readonly format: (value?: string) => string;
  readonly canonical: string;
  readonly canonicalKey: string;
  readonly fallbackKey: string;
};

const strictFormatterCases: readonly StrictFormatterCase[] = [
  {
    name: 'formatAvailability',
    format: formatAvailability,
    canonical: 'AVAILABLE',
    canonicalKey: 'enums:dashaAvailability.AVAILABLE',
    fallbackKey: 'enums:dashaAvailability.UNAVAILABLE'
  },
  {
    name: 'formatRole',
    format: formatRole,
    canonical: 'PRIMARY',
    canonicalKey: 'enums:productEvidenceRole.PRIMARY',
    fallbackKey: 'enums:productEvidenceRole.UNAVAILABLE'
  },
  {
    name: 'formatTransitEffect',
    format: formatTransitEffect,
    canonical: 'TRIGGER',
    canonicalKey: 'enums:transitEffect.TRIGGER',
    fallbackKey: 'enums:transitEffect.UNAVAILABLE'
  },
  {
    name: 'formatSeverity',
    format: formatSeverity,
    canonical: 'HIGH',
    canonicalKey: 'enums:qualificationSeverity.HIGH',
    fallbackKey: 'common:notAvailable'
  }
];

describe('Dasha formatters', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
  });

  describe('formatDirection', () => {
    it('maps canonical, padded, and lowercase direction values to localized labels', () => {
      expect(formatDirection('SUPPORT')).toBe(i18n.t('enums:productDirection.SUPPORT'));
      expect(formatDirection('  SUPPORT  ')).toBe(i18n.t('enums:productDirection.SUPPORT'));
      expect(formatDirection('challenge')).toBe(i18n.t('enums:productDirection.CHALLENGE'));
      expect(formatDirection('NEUTRAL')).toBe(i18n.t('enums:productDirection.NEUTRAL'));
      expect(formatDirection('MIXED')).toBe(i18n.t('enums:productDirection.MIXED'));
      for (const input of ['SUPPORT', '  SUPPORT  ', 'challenge', 'NEUTRAL', 'MIXED']) {
        expectNoRawEnumToken(formatDirection(input));
      }
    });

    it('fails closed for unavailable, unknown, empty, and missing direction values', () => {
      const inputs: readonly (string | undefined)[] = ['UNAVAILABLE', 'SIDEWAYS', '', undefined];
      for (const input of inputs) {
        const formatted = formatDirection(input);
        expect(formatted).toBe(i18n.t('common:notAvailable'));
        expect(formatted).not.toBe(input);
        expectNoRawEnumToken(formatted);
      }
    });
  });

  it.each(strictFormatterCases)('$name maps canonical enum values to localized labels', ({ format, canonical, canonicalKey }) => {
    const formatted = format(canonical);
    expect(formatted).toBe(i18n.t(canonicalKey));
    expect(formatted).not.toBe(canonical);
    expectNoRawEnumToken(formatted);
  });

  it.each(strictFormatterCases)('$name fails closed for malformed casing and whitespace without normalizing', ({ format, canonical, fallbackKey }) => {
    const inputs: readonly (string | undefined)[] = [
      'UNAVAILABLE',
      'SIDEWAYS',
      '',
      undefined,
      `  ${canonical}  `,
      canonical.toLowerCase(),
      `  ${canonical.toLowerCase()}  `
    ];
    for (const input of inputs) {
      const formatted = format(input);
      expect(formatted).toBe(i18n.t(fallbackKey));
      expect(formatted).not.toBe(input);
      expectNoRawEnumToken(formatted);
    }
  });
});
