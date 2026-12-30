import { beforeAll, describe, expect, it } from 'vitest';
import {
  createGoldenAcceptanceProductionPipeline,
  type GoldenAcceptanceFixtureKind,
  type GoldenAcceptanceProductionResult
} from '../../../acceptance/goldenAcceptanceProductionHarness';
import { selectCareerViewModel } from '../careerViewModel';
import { selectCareerInsightsViewModel } from '../careerInsightsViewModel';
import {
  CAREER_INSIGHTS_STRING_FIELDS,
  CAREER_PRODUCER_TEXT_PARITY,
  CAREER_VIEW_MODEL_STRING_FIELDS,
  LOCALE_EXCLUDED_SENTINEL,
  NO_PRODUCER_TEXT_PARITY,
  collectStringLeaves,
  projectForLocaleParity,
  type LocaleFieldClassification,
  type ProducerTextParity
} from './careerLocaleFieldInventory';

/**
 * Pins EVERY string-typed leaf emitted by the approved golden fixtures to an
 * explicit classification in careerLocaleFieldInventory.ts:
 *
 * - LOCALIZED: locale-dependent display copy translated by an approved copy
 *   provider. A new LOCALIZED field must be added to this inventory
 *   deliberately.
 * - STRUCTURED: IDs, enums, codes, dates, diagnostics, and other non-prose
 *   contract values.
 * - PRODUCER_TEXT: producer-owned prose; its locale parity is explicitly
 *   annotated in CAREER_PRODUCER_TEXT_PARITY. LOCALE_PERMITTED means producer
 *   prose is *tolerated* to vary across locales (it is not copy-provider
 *   translated); it does not assert locale-correct content. LOCALIZED means
 *   translated by an approved copy provider. Current P4 narrative
 *   (integratedInterpretation.*) is English-only producer prose — tolerated
 *   variance, not expected variance.
 *
 * The same inventory drives the EN/HI parity projection in
 * careerInsightsCanonicalAcceptance.test.ts, so a new IDENTICAL_ACROSS_LOCALES
 * field fails parity if EN/HI values differ — there is no separate exclusion
 * list to forget.
 *
 * Path templates normalize every array index to `[]`. Runtime fields come
 * from both approved fixture kinds (STANDARD, MISSING_EVIDENCE); a minimal
 * optional-contract sample additionally covers invalid diagnostics and
 * currently-unproduced theme records without claiming those occur in the
 * authorized charts.
 */

function assertInventory(
  emitted: ReadonlySet<string>,
  classified: Readonly<Record<string, 'LOCALIZED' | 'STRUCTURED' | 'PRODUCER_TEXT'>>,
  producerTextParity: Readonly<Record<string, ProducerTextParity>>,
  dtoName: string
): void {
  const unclassified = [...emitted].filter(path => !(path in classified)).sort();
  const stale = Object.keys(classified).filter(path => !emitted.has(path)).sort();
  const producerTextPaths = Object.keys(classified).filter(path => classified[path] === 'PRODUCER_TEXT');
  const missingParity = producerTextPaths.filter(path => !(path in producerTextParity)).sort();
  const nonProducerParity = Object.keys(producerTextParity)
    .filter(path => classified[path] !== 'PRODUCER_TEXT')
    .sort();
  expect(unclassified, `${dtoName}: new string-typed field(s) require an explicit LOCALIZED/STRUCTURED/PRODUCER_TEXT classification`).toEqual([]);
  expect(stale, `${dtoName}: classified field(s) no longer emitted; remove stale inventory entries`).toEqual([]);
  expect(
    { missingParity, nonProducerParity },
    `${dtoName}: each PRODUCER_TEXT field requires an explicit IDENTICAL_ACROSS_LOCALES or LOCALE_PERMITTED annotation`
  ).toEqual({ missingParity: [], nonProducerParity: [] });
}

describe('Career fixture-emitted string-field inventory', () => {
  const fixtureKinds: readonly GoldenAcceptanceFixtureKind[] = ['STANDARD', 'MISSING_EVIDENCE'];
  let careerVmPaths: Set<string>;
  let insightsPaths: Set<string>;

  beforeAll(() => {
    careerVmPaths = new Set();
    insightsPaths = new Set();
    for (const fixtureKind of fixtureKinds) {
      const production = createGoldenAcceptanceProductionPipeline('CAREER', fixtureKind).run() as GoldenAcceptanceProductionResult;
      const vm = selectCareerViewModel(production.productAnalysis);
      const model = selectCareerInsightsViewModel(production.productAnalysis, vm);
      collectStringLeaves(vm, '', careerVmPaths);
      collectStringLeaves(model, '', insightsPaths);
    }
    // Optional FIX-09 excluded identity: a declaration is not a finding.
    const excluded = { narrativeProjection: { coverage: [{ excludedIdentityIds: ['SYNTHETIC-UNPROJECTED'] }] } };
    collectStringLeaves(excluded, '', careerVmPaths);
    collectStringLeaves(excluded, '', insightsPaths);
    // Optional typed reason-family fields may not occur on the approved fixtures.
    // This fixture describes only the DTO shape, not an astrological finding.
    const reasons = { narrativeProjection: { claims: [
      { templateParams: { family: 'NATAL_RELATIONSHIP', identityId: 'SYNTHETIC-IDENTITY', ruleIds: ['SYNTHETIC-RULE'],
        relationshipType: 'EXCHANGE', participants: [{ planet: 'SATURN', role: 'PRIMARY_LORD' }] } },
      { templateParams: { family: 'DASHA_PERIOD', level: 'MD' } },
      { templateParams: { family: 'D10_ASSESSMENT', assessment: 'DIRECTION' } }
    ] } };
    collectStringLeaves(reasons, '', careerVmPaths);
    collectStringLeaves(reasons, '', insightsPaths);
    // E-03 no longer invents C9 rule IDs for the standard charts. These
    // optional DTO fields still exist when a real producer rule is supplied.
    collectStringLeaves({ analyticalAxes: {
      activation: { ruleIds: ['SYNTHETIC-RULE'] },
      timing: { ruleIds: ['SYNTHETIC-RULE'], result: {
        candidateWindows: [{ ruleIds: ['SYNTHETIC-RULE'] }]
      } }
    } }, '', careerVmPaths);
    // Optional FIX-07 source ID coverage; approved chart fixtures do not
    // necessarily emit an invalid normalization diagnostic.
    const natalDiagnostic = { natalPathways: { diagnostics: [{
      code: 'NATAL_PATHWAY_SOURCE_NORMALIZATION_INVALID',
      sourceId: 'SYNTHETIC-C7-ID',
      normalizationCode: 'C8_CONFLICTING_MECHANISM_EVIDENCE_ID',
      normalizationEvidenceId: 'SYNTHETIC-EVIDENCE-ID'
    }] } };
    collectStringLeaves(natalDiagnostic, '', careerVmPaths);
    collectStringLeaves(natalDiagnostic, '', insightsPaths);
    collectStringLeaves({
      natalFoundation: {
        themes: [{
          kind: 'PLANETARY_CONDITION_CONTEXT',
          supportingOccurrenceIds: ['C4-SYNTHETIC-SUPPORT'],
          challengingOccurrenceIds: ['C4-SYNTHETIC-CHALLENGE'],
          contextualOccurrenceIds: ['C6-SYNTHETIC-CONTEXT'],
          correlationIdentityKeys: ['SYNTHETIC-CORRELATION']
        }],
        planets: [{
          assessments: [{ reportedValue: 'COMBUST' }],
          modifiers: [{ diagnosticCodes: ['SYNTHETIC-DIAGNOSTIC'] }]
        }]
      }
    }, '', careerVmPaths);
  });

  it('classifies every emitted CareerViewModel string field', () => {
    assertInventory(careerVmPaths, CAREER_VIEW_MODEL_STRING_FIELDS, CAREER_PRODUCER_TEXT_PARITY, 'CareerViewModel');
  });

  it('classifies every emitted CareerInsightsViewModel string field', () => {
    assertInventory(insightsPaths, CAREER_INSIGHTS_STRING_FIELDS, NO_PRODUCER_TEXT_PARITY, 'CareerInsightsViewModel');
  });
});

describe('locale parity projection array membership', () => {
  // Excluded array elements are replaced by a stable sentinel, never removed:
  // array length and ordering must stay comparable across locales.
  const inventory: Readonly<Record<string, LocaleFieldClassification>> = {
    'items[]': 'PRODUCER_TEXT',
    'kept[]': 'STRUCTURED'
  };
  const parity: Readonly<Record<string, ProducerTextParity>> = {
    'items[]': 'LOCALE_PERMITTED'
  };

  it('preserves array length when elements are excluded', () => {
    expect(projectForLocaleParity({ items: ['a', 'b', 'c'] }, inventory, parity))
      .toEqual({ items: [LOCALE_EXCLUDED_SENTINEL, LOCALE_EXCLUDED_SENTINEL, LOCALE_EXCLUDED_SENTINEL] });
  });

  it('does not project arrays of different lengths equal', () => {
    const shorter = projectForLocaleParity({ items: ['a'] }, inventory, parity);
    const longer = projectForLocaleParity({ items: ['a', 'b', 'c'] }, inventory, parity);
    expect(shorter).not.toEqual(longer);
  });

  it('projects same-length arrays with different localized content equal', () => {
    const first = projectForLocaleParity({ items: ['alpha', 'beta'] }, inventory, parity);
    const second = projectForLocaleParity({ items: ['gamma', 'delta'] }, inventory, parity);
    expect(first).toEqual(second);
  });

  it('keeps excluded and retained elements in position', () => {
    const projected = projectForLocaleParity(
      { items: ['x', 'y'], kept: ['k1', 'k2'] },
      inventory,
      parity
    ) as Record<string, unknown[]>;
    expect(projected.items).toEqual([LOCALE_EXCLUDED_SENTINEL, LOCALE_EXCLUDED_SENTINEL]);
    expect(projected.kept).toEqual(['k1', 'k2']);
  });

  it('keeps object-array element identity when a structured leaf differs', () => {
    const objectInventory: Readonly<Record<string, LocaleFieldClassification>> = {
      'factors[].id': 'STRUCTURED',
      'factors[].title': 'LOCALIZED'
    };
    const first = projectForLocaleParity(
      { factors: [{ id: 'a', title: 'alpha' }] },
      objectInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    const second = projectForLocaleParity(
      { factors: [{ id: 'b', title: 'beta' }] },
      objectInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    expect(first).not.toEqual(second);
  });

  it('treats object-array elements with same structured leaves but different localized leaves equal', () => {
    const objectInventory: Readonly<Record<string, LocaleFieldClassification>> = {
      'factors[].id': 'STRUCTURED',
      'factors[].title': 'LOCALIZED'
    };
    const first = projectForLocaleParity(
      { factors: [{ id: 'a', title: 'alpha' }] },
      objectInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    const second = projectForLocaleParity(
      { factors: [{ id: 'a', title: 'beta' }] },
      objectInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    expect(first).toEqual(second);
  });

  it('compares a real string equal to the legacy sentinel text by value in STRUCTURED fields', () => {
    // Regression: the sentinel is a frozen object, so a producer string that
    // happens to equal the old '__LOCALE_EXCLUDED__' marker must still be
    // compared verbatim — never treated as an excluded leaf.
    const structuredInventory: Readonly<Record<string, LocaleFieldClassification>> = {
      'code': 'STRUCTURED',
      'codes[]': 'STRUCTURED'
    };
    const projected = projectForLocaleParity(
      { code: '__LOCALE_EXCLUDED__', codes: ['__LOCALE_EXCLUDED__'] },
      structuredInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    expect(projected).toEqual({ code: '__LOCALE_EXCLUDED__', codes: ['__LOCALE_EXCLUDED__'] });
    expect(projected).not.toEqual({
      code: LOCALE_EXCLUDED_SENTINEL,
      codes: [LOCALE_EXCLUDED_SENTINEL]
    });
    const different = projectForLocaleParity(
      { code: 'OTHER_CODE', codes: ['__LOCALE_EXCLUDED__'] },
      structuredInventory,
      NO_PRODUCER_TEXT_PARITY
    );
    expect(projected).not.toEqual(different);
  });
});
