import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ts from 'typescript';
import { registeredNamespaces } from './i18n';
import { resources } from './resources';
import { ENUM_LABEL_KEYS, type EnumLabelFamily } from './enumLabels';

function flattenKeys(value: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
      return flattenKeys(child as Record<string, unknown>, path);
    }
    return [path];
  }).sort();
}

function listSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.(ts|tsx)$/.test(entry.name)
      ? [path]
      : [];
  });
}

function hasTranslationKey(language: 'en' | 'hi', namespace: string, key: string): boolean {
  let value: unknown = (resources[language] as Record<string, unknown>)[namespace];
  for (const segment of key.split('.')) {
    if (!value || typeof value !== 'object' || !(segment in value)) return false;
    value = (value as Record<string, unknown>)[segment];
  }
  return typeof value === 'string';
}

// Exact-string allowlist for JSX copy that is intentionally not translated:
// technical abbreviations/symbols (house numbers, dasha level sigils, chart
// markers), proper names (brand, ayanamsa systems, Sanskrit technical terms),
// and intentional language labels in the language switcher.
const ALLOWED_HARDCODED_COPY = new Set([
  // Brand and language switcher labels (intentional endonyms)
  'CoreAstro',
  'EN',
  'हिन्दी',
  // Chart/house technical abbreviations
  'ASC',
  'ASC:',
  'H',
  'P',
  'H Lagna)',
  'H Moon /',
  '(from H',
  '° E',
  '° N,',
  '(R)',
  '°/d)',
  '[R]',
  // Classical Sanskrit technical term kept in transliteration
  'Yogakaraka',
  // Dasha/UTC technical sigils
  'MD →',
  'MD:',
  'AD',
  'AD:',
  'UTC',
  'UTC →',
  'UTC (',
  'UTC -',
  'v',
  // Ayanamsa system proper names in BirthFormModal <option> labels
  'Lahiri (Chitra Paksha - Standard Vedic)',
  'B.V. Raman',
  'Krishnamurti (KP)',
  'Tropical (Sayana / Western)',
  'Fagan-Bradley (Western Sidereal)'
]);

function findHardcodedJsxCopy(file: string): string[] {
  const sourceText = readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const violations: string[] = [];
  const userFacingAttributes = new Set(['aria-label', 'alt', 'title', 'placeholder']);

  const isNonEmptyCopy = (value: string) => /[A-Za-z\u0900-\u097F]/.test(value.trim());
  const isAllowedCopy = (value: string) => ALLOWED_HARDCODED_COPY.has(value.trim());
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && isNonEmptyCopy(node.text) && !isAllowedCopy(node.text)) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      violations.push(`${relative(process.cwd(), file)}:${line}: JSX text "${node.text.trim()}"`);
    }
    if (ts.isJsxAttribute(node)) {
      const name = node.name.getText(source);
      const initializer = node.initializer;
      if (userFacingAttributes.has(name) && initializer) {
        const value = ts.isStringLiteral(initializer)
          ? initializer.text
          : ts.isJsxExpression(initializer) && initializer.expression && ts.isStringLiteral(initializer.expression)
            ? initializer.expression.text
            : undefined;
        if (value && isNonEmptyCopy(value) && !isAllowedCopy(value)) {
          const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
          violations.push(`${relative(process.cwd(), file)}:${line}: ${name}="${value}"`);
        }
      }
    }
    if (ts.isPropertyAssignment(node) && node.name.getText(source) === 'defaultValue'
      && ts.isStringLiteral(node.initializer) && isNonEmptyCopy(node.initializer.text) && !isAllowedCopy(node.initializer.text)) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      violations.push(`${relative(process.cwd(), file)}:${line}: defaultValue="${node.initializer.text}"`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return violations;
}

describe('English/Hindi localization resource parity', () => {
  it('registers every namespace provided by the translation resources', () => {
    const registered = new Set<string>(registeredNamespaces);
    expect(Object.keys(resources.en).filter((namespace) => !registered.has(namespace))).toEqual([]);
    expect(registeredNamespaces).toContain('enums');
  });

  it.each(Object.keys(resources.en) as Array<keyof typeof resources.en>)('has matching non-empty %s keys', (namespace) => {
    const en = resources.en[namespace] as Record<string, unknown>;
    const hi = resources.hi[namespace] as Record<string, unknown>;
    expect(flattenKeys(hi)).toEqual(flattenKeys(en));

    const assertNonEmptyStrings = (value: Record<string, unknown>) => {
      for (const child of Object.values(value)) {
        if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
          assertNonEmptyStrings(child as Record<string, unknown>);
        } else if (typeof child === 'string') {
          expect(child).not.toBe('');
        }
      }
    };
    assertNonEmptyStrings(hi);
  });

  it('resolves every statically referenced translation key in both languages', () => {
    const sourceDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
    const missing: string[] = [];
    const flattenedEnglish = Object.fromEntries(
      Object.entries(resources.en).map(([namespace, value]) => [
        namespace,
        flattenKeys(value as Record<string, unknown>)
      ])
    );
    const flattenedHindi = Object.fromEntries(
      Object.entries(resources.hi).map(([namespace, value]) => [
        namespace,
        flattenKeys(value as Record<string, unknown>)
      ])
    );

    for (const file of listSourceFiles(sourceDirectory)) {
      const source = readFileSync(file, 'utf8');
      const namespacesByTranslator = new Map<string, string>();
      const translationHooks = /(?:const|let|var)\s*\{([^{}]+)\}\s*=\s*useTranslation\(\s*['"]([^'"]+)['"]\s*\)/gs;
      for (const match of source.matchAll(translationHooks)) {
        const namespace = match[2];
        for (const binding of match[1].split(',')) {
          const [original, alias] = binding.trim().split(/\s*:\s*/);
          if (original === 't') namespacesByTranslator.set(alias ?? original, namespace);
        }
      }

      for (const [translator, defaultNamespace] of namespacesByTranslator) {
        const calls = new RegExp(`\\b${translator}\\(\\s*['"]([^'"]+)['"]`, 'g');
        for (const match of source.matchAll(calls)) {
          const [explicitNamespace, key] = match[1].includes(':')
            ? match[1].split(/:(.*)/s).filter(Boolean)
            : [defaultNamespace, match[1]];
          if (!key || !hasTranslationKey('en', explicitNamespace, key) || !hasTranslationKey('hi', explicitNamespace, key)) {
            missing.push(`${relative(sourceDirectory, file)}: ${match[1]}`);
          }
        }
      }

      const singletonCalls = /\bi18n\.t\(\s*['"]([^'"]+)['"]/g;
      for (const match of source.matchAll(singletonCalls)) {
        const [namespace, key] = match[1].split(/:(.*)/s).filter(Boolean);
        const dynamicPrefix = match[1].endsWith('.');
        const prefixKey = dynamicPrefix ? key.replace(/\.$/, '') : key;
        const prefixPresent = dynamicPrefix &&
          namespace &&
          prefixKey &&
          (flattenedEnglish[namespace] ?? []).some(candidate => candidate.startsWith(`${prefixKey}.`)) &&
          (flattenedHindi[namespace] ?? []).some(candidate => candidate.startsWith(`${prefixKey}.`));
        if (!key || (!prefixPresent && (!hasTranslationKey('en', namespace, key) || !hasTranslationKey('hi', namespace, key)))) {
          missing.push(`${relative(sourceDirectory, file)}: ${match[1]}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });

  it('keeps component and page copy out of JSX literals and defaultValue fallbacks', () => {
    const sourceDirectory = join(dirname(fileURLToPath(import.meta.url)), '..');
    const componentFiles = listSourceFiles(join(sourceDirectory, 'components'))
      .filter((file) => file.endsWith('.tsx'));
    const pageFiles = listSourceFiles(join(sourceDirectory, 'pages'))
      .filter((file) => file.endsWith('.tsx'));
    const files = [...componentFiles, ...pageFiles];
    const violations = files.flatMap(findHardcodedJsxCopy);

    expect(violations).toEqual([]);
  });

  it('provides bilingual entries for computed Career layer and report copy', () => {
    const states = [
      'SUPPORTED',
      'CONDITIONALLY_SUPPORTED',
      'MIXED',
      'CHALLENGED',
      'INSUFFICIENT_DATA',
      'NO_CANONICAL_CONCLUSION'
    ];
    const keys = [
      'ui.journey.dashaAnalysis',
      'ui.journey.dashaAnalysisDescription',
      'ui.experienceLayer.aria',
      'ui.experienceLayer.insights',
      'ui.experienceLayer.insightsPanel',
      'ui.experienceLayer.detailedAnalysis',
      'ui.experienceLayer.detailedAnalysisPanel',
      'ui.experienceLayer.technicalEvidence',
      'ui.experienceLayer.technicalEvidencePanel',
      ...['AVAILABLE', 'PARTIAL', 'UNAVAILABLE', 'INSUFFICIENT'].map(
        (state) => `ui.integratedInterpretation.availability.${state}`
      ),
      ...['OVERALL', 'FOUNDATION', 'EXPRESSION', 'D10', 'PERIOD', 'TRANSIT', 'LIMITATIONS'].map(
        (section) => `ui.integratedInterpretation.sections.${section}`
      ),
      ...states.flatMap((state) => [
        `ui.predictiveReport.outlook.headline.${state}`,
        `ui.predictiveReport.outlook.statement.${state}`
      ]),
      ...['AVAILABLE', 'PARTIAL', 'INSUFFICIENT_DATA', 'UNAVAILABLE', 'UNKNOWN'].map(
        (state) => `ui.predictiveReport.professionStatus.${state}`
      ),
      ...[
        'outlookUnavailable',
        'dashaUnavailable',
        'professionIncomplete',
        'pathwayUnresolved',
        'eventUnavailable',
        'professionInputUnavailable',
        'expressionTypeUnresolved',
        'd10Unavailable',
        'sourceWarning'
      ].map((key) => `ui.predictiveReport.limitations.${key}`)
    ];

    for (const key of keys) {
      expect(hasTranslationKey('en', 'career', key), `en:career:${key}`).toBe(true);
      expect(hasTranslationKey('hi', 'career', key), `hi:career:${key}`).toBe(true);
    }
  });

  it('covers every typed enum-label registry key in both locales', () => {
    for (const family of Object.keys(ENUM_LABEL_KEYS) as EnumLabelFamily[]) {
      for (const key of Object.values(ENUM_LABEL_KEYS[family])) {
        expect(hasTranslationKey('en', 'enums', key), `en:enums:${key}`).toBe(true);
        expect(hasTranslationKey('hi', 'enums', key), `hi:enums:${key}`).toBe(true);
      }
    }
  });

  it('provides both locales for computed career and wealth translation key families', () => {
    const careerStatusKeys = [
      'ui.axes.available',
      'ui.axes.partial',
      'ui.axes.blocked',
      'ui.axes.insufficient',
      'ui.axes.notApplicable',
      'ui.axes.unavailableStatus'
    ];
    const professionStatusKeys = ['complete', 'partial', 'insufficient'].flatMap((status) => [
      `ui.profession.${status}Label`,
      `ui.profession.${status}Explanation`
    ]);
    const professionMissingKeys = [
      'ui.profession.noResolvedMechanismsExplanation',
      'ui.profession.missingInputs',
      'ui.profession.missingInputsAria',
      'ui.profession.missingCareer10H',
      'ui.profession.missingCareer10L',
      'ui.profession.missingD10',
      'ui.profession.missingDomainEvidence'
    ];
    const careerJourneyStateKeys = [
      'available',
      'partial',
      'unavailable',
      'absent',
      'notAssessed',
      'executedNoCandidates',
      'qualificationBlocked'
    ].flatMap((state) => [
      `ui.journey.${state}`
    ]);
    const dashaLevelKeys = ['MD', 'AD', 'PD'].map((level) => `ui.dasha.levels.${level}`);
    const careerDynamicKeys = [
      ...careerStatusKeys,
      ...professionStatusKeys,
      ...professionMissingKeys,
      'ui.hero.notices',
      'ui.hero.noticePlural',
      'ui.axes.partialConditionAssessment',
      'ui.axes.expressionAnalysisUnavailable',
      'ui.axes.provenanceIncomplete',
      'ui.axes.nonActivationOccurrences',
      'ui.expression.executedNoCandidatesTitle',
      'ui.expression.executedNoCandidatesDescription',
      'ui.expression.executedNoCandidatesMessage',
      'ui.expression.noMechanismCandidates',
      'ui.expression.noPatternsDiscovered',
      'ui.expression.qualificationResultsMissing',
      'ui.expression.noPatternsQualified',
      'ui.expression.participantRoleAssignmentFailed',
      'ui.expression.participantRoleAssignmentSkipped',
      'ui.expression.missingNetworkEvidence',
      'ui.expression.incompleteNetworkEvidence',
      'ui.expression.mechanismsNotResolved',
      'ui.expression.noMechanismRuleMatched',
      'ui.dasha.partialAssessment',
      ...careerJourneyStateKeys,
      ...dashaLevelKeys
    ];
    const wealthJourneyStateKeys = ['available', 'partial', 'unavailable'].map((state) => `ui.journey.${state}`);
    const wealthDynamicKeys = [
      ...wealthJourneyStateKeys,
      ...dashaLevelKeys
    ];

    for (const key of careerDynamicKeys) {
      expect(hasTranslationKey('en', 'career', key), `en:career:${key}`).toBe(true);
      expect(hasTranslationKey('hi', 'career', key), `hi:career:${key}`).toBe(true);
    }
    for (const key of wealthDynamicKeys) {
      expect(hasTranslationKey('en', 'wealth', key), `en:wealth:${key}`).toBe(true);
      expect(hasTranslationKey('hi', 'wealth', key), `hi:wealth:${key}`).toBe(true);
    }
  });
});
