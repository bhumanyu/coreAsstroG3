import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { assessDashaLordRelationship } from './dashaRelationshipAssessment';
import { resolveDashaHierarchy, type DashaTimingEvidence } from './dashaHierarchy';
import type { DashaLordRelationshipAssessment } from './dashaRelationshipAssessment';
import type {
  DashaHierarchyResolutionStatus,
  TimingActivationEffect,
  TimingLevel
} from './reasoningTypes';

function evidence(
  level: TimingLevel,
  effect: TimingActivationEffect,
  evidenceIds: readonly string[] = [`${level}_SOURCE`],
  planet?: string
): DashaTimingEvidence {
  return { level, effect, evidenceIds, planet };
}

function relationship(
  adHouse: number,
  mdPlanet = 'SATURN',
  adPlanet = 'MERCURY'
) {
  return assessDashaLordRelationship({
    mdPlanet,
    adPlanet,
    mdLordHouse: 1,
    adLordHouse: adHouse,
    positionCompleteness: 'COMPLETE',
    sourceEvidenceIds: ['MD_POSITION_SOURCE', 'AD_POSITION_SOURCE']
  });
}

const TIMING_EFFECTS: readonly TimingActivationEffect[] = [
  'ACTIVATES',
  'PARTIALLY_ACTIVATES',
  'CHALLENGES',
  'DOES_NOT_ACTIVATE',
  'STRONGLY_SUPPORTS',
  'SUPPORTS',
  'CONTRADICTS',
  'UNKNOWN',
  'INSUFFICIENT_DATA'
];

type RelationshipMode =
  | 'MISSING'
  | 'FAVOURABLE'
  | 'NEUTRAL'
  | 'ADVERSE'
  | 'INSUFFICIENT_DATA'
  | 'UNASSESSED'
  | 'UNAVAILABLE'
  | 'PARTIAL'
  | 'PLANET_MISMATCH';

interface RelationshipFixture {
  readonly mode: RelationshipMode;
  readonly assessment?: DashaLordRelationshipAssessment;
}

interface ExpectedMatrixResolution {
  readonly finalEffect: TimingActivationEffect | null;
  readonly resolutionStatus: DashaHierarchyResolutionStatus;
  readonly dominantLevel: TimingLevel | 'NONE';
  readonly adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT' | 'SUPPRESSED_BY_RELATIONSHIP' | 'PRESERVED_NOT_APPLIED';
  readonly pdDisposition: 'BOUNDED_BY_MD_ENVIRONMENT' | 'PRESERVED_NOT_APPLIED';
  readonly adExplanationCode: string;
  readonly pdExplanationCode: string;
  readonly diagnosticCodes: readonly string[];
  readonly concurrentChallenge?: {
    readonly level: 'MD';
    readonly effect: 'CHALLENGES' | 'CONTRADICTS';
    readonly evidenceIds: readonly string[];
    readonly relationshipClass: 'FAVOURABLE' | 'NEUTRAL';
    readonly explanationCode: 'MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD';
  };
}

function relationshipFixture(mode: RelationshipMode): RelationshipFixture {
  switch (mode) {
    case 'MISSING':
      return { mode };
    case 'FAVOURABLE':
      return { mode, assessment: relationship(4) };
    case 'NEUTRAL':
      return { mode, assessment: relationship(11) };
    case 'ADVERSE':
      return { mode, assessment: relationship(6) };
    case 'UNASSESSED':
      return { mode, assessment: relationship(7) };
    case 'UNAVAILABLE':
      return {
        mode,
        assessment: assessDashaLordRelationship({
          mdPlanet: 'SATURN',
          adPlanet: 'MERCURY',
          positionCompleteness: 'UNAVAILABLE',
          sourceEvidenceIds: ['REL_SOURCE']
        })
      };
    case 'PARTIAL':
      return {
        mode,
        assessment: assessDashaLordRelationship({
          mdPlanet: 'SATURN',
          adPlanet: 'MERCURY',
          mdLordHouse: 1,
          positionCompleteness: 'PARTIAL',
          sourceEvidenceIds: ['REL_SOURCE']
        })
      };
    case 'INSUFFICIENT_DATA':
      return {
        mode,
        assessment: {
          mdPlanet: 'SATURN',
          adPlanet: 'MERCURY',
          positionalClass: 'INSUFFICIENT_DATA',
          reciprocalAdverse: null,
          completeness: 'COMPLETE',
          appliedRuleIds: [],
          sourceEvidenceIds: ['REL_SOURCE'],
          diagnosticCodes: []
        }
      };
    case 'PLANET_MISMATCH':
      return { mode, assessment: relationship(4, 'JUPITER', 'MERCURY') };
  }
}

// CW-01 v0.2.0 contract §§8–9: explicit MD/AD cells in TIMING_EFFECTS
// column order. R delegates only to the relationship table. No resolver
// branch, result, or rule classifier is used to derive the expected verdict.
type Outcome = 'N' | 'U' | 'I' | 'V' | 'P' | 'F' | 'T' | 'A';
type Cell = Outcome | 'R';
type MatrixRow = readonly [Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell, Cell];
const MD_AD_MATRIX: Record<TimingActivationEffect, MatrixRow> = {
  ACTIVATES:          ['N','N','N','N','N','N','N','N','N'],
  PARTIALLY_ACTIVATES:['N','N','N','N','N','N','N','N','N'],
  CHALLENGES:         ['R','N','N','N','R','R','N','U','I'],
  DOES_NOT_ACTIVATE:  ['N','N','N','N','N','P','N','U','I'],
  STRONGLY_SUPPORTS:  ['N','N','N','N','N','N','N','N','N'],
  SUPPORTS:           ['N','N','N','N','N','N','N','N','N'],
  CONTRADICTS:        ['R','N','N','N','R','R','N','U','I'],
  UNKNOWN:            ['U','U','U','U','U','U','U','U','U'],
  INSUFFICIENT_DATA:  ['I','I','I','I','I','I','I','I','I']
};
const RELATIONSHIP_MATRIX: Record<RelationshipMode, Outcome> = {
  MISSING: 'V', FAVOURABLE: 'F', NEUTRAL: 'T', ADVERSE: 'A',
  INSUFFICIENT_DATA: 'I', UNASSESSED: 'N', UNAVAILABLE: 'V',
  PARTIAL: 'I', PLANET_MISMATCH: 'I'
};
type OutcomeSpec = Omit<ExpectedMatrixResolution, 'pdDisposition' | 'diagnosticCodes' | 'concurrentChallenge'> & {
  readonly boundedPd: boolean;
  readonly concurrentClass?: 'FAVOURABLE' | 'NEUTRAL';
};
const unresolvedSpec = (resolutionStatus: DashaHierarchyResolutionStatus): OutcomeSpec => ({
  finalEffect: null, resolutionStatus, dominantLevel: 'NONE',
  adDisposition: 'PRESERVED_NOT_APPLIED', boundedPd: false,
  adExplanationCode: 'AD_PRESERVED_UNRESOLVED', pdExplanationCode: 'PD_PRESERVED_UNRESOLVED'
});
const OUTCOME_TABLE: Record<Outcome, OutcomeSpec> = {
  N: unresolvedSpec('NOT_ASSESSED'), U: unresolvedSpec('UNKNOWN'),
  I: unresolvedSpec('INSUFFICIENT_DATA'), V: unresolvedSpec('UNAVAILABLE'),
  P: {
    finalEffect: 'PARTIALLY_ACTIVATES', resolutionStatus: 'RESOLVED', dominantLevel: 'AD',
    adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT', boundedPd: true,
    adExplanationCode: 'APPROVED_NON_ACTIVATING_MD_AD_SUPPORT',
    pdExplanationCode: 'PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE'
  },
  F: {
    finalEffect: 'PARTIALLY_ACTIVATES', resolutionStatus: 'RESOLVED', dominantLevel: 'AD',
    adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT', boundedPd: true, concurrentClass: 'FAVOURABLE',
    adExplanationCode: 'FAVOURABLE_RELATIONSHIP_BOUNDS_AD',
    pdExplanationCode: 'PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT'
  },
  T: {
    finalEffect: 'PARTIALLY_ACTIVATES', resolutionStatus: 'RESOLVED', dominantLevel: 'AD',
    adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT', boundedPd: true, concurrentClass: 'NEUTRAL',
    adExplanationCode: 'NEUTRAL_RELATIONSHIP_BOUNDS_AD',
    pdExplanationCode: 'PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT'
  },
  A: {
    finalEffect: 'CHALLENGES', resolutionStatus: 'RESOLVED', dominantLevel: 'MD',
    adDisposition: 'SUPPRESSED_BY_RELATIONSHIP', boundedPd: false,
    adExplanationCode: 'AD_SUPPORT_SUPPRESSED_BY_ADVERSE_RELATIONSHIP',
    pdExplanationCode: 'PD_PRESERVED_UNDER_ADVERSE_RELATIONSHIP'
  }
};

const BOUNDED_PD: Record<TimingActivationEffect, ExpectedMatrixResolution['pdDisposition']> = {
  ACTIVATES: 'BOUNDED_BY_MD_ENVIRONMENT',
  PARTIALLY_ACTIVATES: 'BOUNDED_BY_MD_ENVIRONMENT',
  CHALLENGES: 'PRESERVED_NOT_APPLIED',
  DOES_NOT_ACTIVATE: 'PRESERVED_NOT_APPLIED',
  STRONGLY_SUPPORTS: 'BOUNDED_BY_MD_ENVIRONMENT',
  SUPPORTS: 'BOUNDED_BY_MD_ENVIRONMENT',
  CONTRADICTS: 'PRESERVED_NOT_APPLIED',
  UNKNOWN: 'PRESERVED_NOT_APPLIED',
  INSUFFICIENT_DATA: 'PRESERVED_NOT_APPLIED'
};

const NOT_APPROVED = 'DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED';
type DiagnosticRow = readonly (string | null)[];
const unapprovedMd: DiagnosticRow = Array(9).fill(NOT_APPROVED);
const noDiagnostic: DiagnosticRow = Array(9).fill(null);
const challengingMd: DiagnosticRow = [
  null, 'DASHA_HIERARCHY_CHALLENGING_MD_AD_EFFECT_NOT_APPROVED',
  'DASHA_HIERARCHY_CHALLENGING_MD_AD_CHALLENGES',
  'DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE', null, null,
  'DASHA_HIERARCHY_CHALLENGING_MD_AD_CONTRADICTS', null, null
];
const DIAGNOSTIC_TABLE: Record<TimingActivationEffect, DiagnosticRow> = {
  ACTIVATES: unapprovedMd, PARTIALLY_ACTIVATES: unapprovedMd,
  CHALLENGES: challengingMd, CONTRADICTS: challengingMd,
  DOES_NOT_ACTIVATE: [
    NOT_APPROVED, NOT_APPROVED, 'DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CHALLENGES_NOT_APPROVED',
    'DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED', NOT_APPROVED, null,
    'DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CONTRADICTS_NOT_APPROVED', null, null
  ],
  STRONGLY_SUPPORTS: unapprovedMd, SUPPORTS: unapprovedMd,
  UNKNOWN: noDiagnostic, INSUFFICIENT_DATA: noDiagnostic
};

// Mechanical table lookup and trace assembly only; outcome cases are enumerated
// above rather than calculated by a duplicate implementation of the resolver.
function expectedMatrixResolution(
  mdEffect: TimingActivationEffect,
  adEffect: TimingActivationEffect,
  pdEffect: TimingActivationEffect,
  relationFixture: RelationshipFixture,
  mdEvidenceIds: readonly string[]
): ExpectedMatrixResolution {
  const column = TIMING_EFFECTS.indexOf(adEffect);
  const cell = MD_AD_MATRIX[mdEffect][column];
  const mode = relationFixture.mode;
  const outcome = mode === 'PLANET_MISMATCH' ? 'I' : cell === 'R' ? RELATIONSHIP_MATRIX[mode] : cell;
  const { boundedPd, concurrentClass, ...spec } = OUTCOME_TABLE[outcome];
  const diagnostic = mode === 'PLANET_MISMATCH'
    ? 'DASHA_RELATIONSHIP_IDENTITY_MISMATCH'
    : cell === 'R' && mode === 'MISSING'
      ? 'DASHA_HIERARCHY_RELATIONSHIP_ASSESSMENT_UNAVAILABLE'
      : DIAGNOSTIC_TABLE[mdEffect][column];
  return {
    ...spec,
    pdDisposition: boundedPd ? BOUNDED_PD[pdEffect] : 'PRESERVED_NOT_APPLIED',
    diagnosticCodes: [...new Set([
      ...(relationFixture.assessment?.diagnosticCodes ?? []),
      ...(diagnostic ? [diagnostic] : [])
    ])],
    ...(concurrentClass ? {
      concurrentChallenge: {
        level: 'MD', effect: mdEffect as 'CHALLENGES' | 'CONTRADICTS',
        evidenceIds: mdEvidenceIds, relationshipClass: concurrentClass,
        explanationCode: 'MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD'
      }
    } : {})
  };
}

describe('resolveDashaHierarchy', () => {
  it.each([
    'ACTIVATES',
    'PARTIALLY_ACTIVATES',
    'CHALLENGES',
    'CONTRADICTS',
    'DOES_NOT_ACTIVATE',
    'UNKNOWN',
    'INSUFFICIENT_DATA',
    'SUPPORTS',
    'STRONGLY_SUPPORTS'
  ] as const)(
    'resolves DOES_NOT_ACTIVATE / SUPPORTS / PD=%s as bounded activation',
    (pdEffect) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'DOES_NOT_ACTIVATE'),
        evidence('AD', 'SUPPORTS'),
        evidence('PD', pdEffect)
      );

      expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.resolutionStatus).toBe('RESOLVED');
      expect(result.governingLevel).toBe('MD');
      expect(result.dominantLevel).toBe('AD');
    }
  );

  it('preserves a CONTRADICTS MD in the concurrent challenge result', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'CONTRADICTS', ['MD_CONTRADICTION'], 'SATURN'),
      evidence('AD', 'SUPPORTS', ['AD_SUPPORT'], 'MERCURY'),
      evidence('PD', 'ACTIVATES', ['PD_SUPPORT'], 'JUPITER'),
      relationship(4)
    );

    expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(result.concurrentChallenge).toMatchObject({
      effect: 'CONTRADICTS',
      evidenceIds: ['MD_CONTRADICTION']
    });
  });

  it.each([
    'ACTIVATES',
    'STRONGLY_SUPPORTS',
    'PARTIALLY_ACTIVATES'
  ] as const)(
    'does not infer an unapproved non-activating MD / AD=%s combination',
    (adEffect) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'DOES_NOT_ACTIVATE'),
        evidence('AD', adEffect),
        evidence('PD', 'ACTIVATES')
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.dominantLevel).toBe('NONE');
    }
  );

  it.each([
    'CHALLENGES',
    'CONTRADICTS'
  ] as const)(
    'keeps unapproved non-activating MD / AD=%s unresolved',
    (adEffect) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'DOES_NOT_ACTIVATE', ['MD_1'], 'SATURN'),
        evidence('AD', adEffect, ['AD_1'], 'MERCURY'),
        evidence('PD', 'ACTIVATES', ['PD_1'], 'JUPITER')
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.governingLevel).toBe('MD');
      expect(result.dominantLevel).toBe('NONE');
      expect(result.diagnosticCodes).toContain(
        adEffect === 'CHALLENGES'
          ? 'DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CHALLENGES_NOT_APPROVED'
          : 'DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CONTRADICTS_NOT_APPROVED'
      );
      expect(result.ad.effect).toBe(adEffect);
      expect(result.pd.effect).toBe('ACTIVATES');
    }
  );

  it('keeps aligned non-activation unresolved until a hierarchy rule is approved', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'DOES_NOT_ACTIVATE', ['MD_1'], 'JUPITER'),
      evidence('AD', 'DOES_NOT_ACTIVATE', ['AD_1'], 'MERCURY'),
      evidence('PD', 'DOES_NOT_ACTIVATE', ['PD_1'], 'VENUS')
    );

    expect(result.finalEffect).toBeNull();
    expect(result.resolutionStatus).toBe('NOT_ASSESSED');
    expect(result.governingLevel).toBe('MD');
    expect(result.dominantLevel).toBe('NONE');
    expect(result.diagnosticCodes).toContain('DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED');
    expect(result.md.effect).toBe('DOES_NOT_ACTIVATE');
    expect(result.ad.effect).toBe('DOES_NOT_ACTIVATE');
    expect(result.pd.effect).toBe('DOES_NOT_ACTIVATE');
  });

  it.each([
    ['FAVOURABLE', 4, 'PARTIALLY_ACTIVATES', 'AD'],
    ['NEUTRAL', 11, 'PARTIALLY_ACTIVATES', 'AD'],
    ['ADVERSE', 6, 'CHALLENGES', 'MD']
  ] as const)(
    'qualifies challenging MD with %s relationship',
    (relationshipClass, adHouse, finalEffect, dominantLevel) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'CHALLENGES', ['MD_CHALLENGE'], 'SATURN'),
        evidence('AD', 'ACTIVATES', ['AD_SUPPORT'], 'MERCURY'),
        evidence('PD', 'ACTIVATES', ['PD_SUPPORT'], 'JUPITER'),
        relationship(adHouse)
      );

      expect(result.relationshipAssessment?.positionalClass).toBe(relationshipClass);
      expect(result.finalEffect).toBe(finalEffect);
      expect(result.resolutionStatus).toBe('RESOLVED');
      expect(result.governingLevel).toBe('MD');
      expect(result.dominantLevel).toBe(dominantLevel);
      if (relationshipClass === 'ADVERSE') {
        expect(result.subordinateRefinements[0].disposition).toBe('SUPPRESSED_BY_RELATIONSHIP');
        expect(result.concurrentChallenge).toBeUndefined();
      } else {
        expect(result.concurrentChallenge).toMatchObject({
          level: 'MD',
          effect: 'CHALLENGES',
          evidenceIds: ['MD_CHALLENGE'],
          relationshipClass
        });
        expect(result.subordinateRefinements[0].disposition).toBe('BOUNDED_BY_MD_ENVIRONMENT');
      }
    }
  );

  it.each(['ACTIVATES', 'STRONGLY_SUPPORTS', 'SUPPORTS'] as const)(
    'applies favourable relationship row for AD %s',
    (adEffect) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
        evidence('AD', adEffect, ['AD_1'], 'MERCURY'),
        evidence('PD', 'CHALLENGES', ['PD_1']),
        relationship(4)
      );

      expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(result.dominantLevel).toBe('AD');
      expect(result.subordinateRefinements[1]).toMatchObject({
        level: 'PD',
        effect: 'CHALLENGES',
        disposition: 'PRESERVED_NOT_APPLIED',
        evidenceIds: ['PD_1']
      });
    }
  );

  it.each([
    ['UNKNOWN', 'UNKNOWN'],
    ['INSUFFICIENT_DATA', 'INSUFFICIENT_DATA']
  ] as const)(
    'preserves unresolved MD %s without lower-level promotion',
    (mdEffect, expectedStatus) => {
      const result = resolveDashaHierarchy(
        evidence('MD', mdEffect),
        evidence('AD', 'ACTIVATES'),
        evidence('PD', 'ACTIVATES')
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe(expectedStatus);
      expect(result.governingLevel).toBe('MD');
      expect(result.dominantLevel).toBe('NONE');
    }
  );

  it.each([
    ['INSUFFICIENT_DATA', 'INSUFFICIENT_DATA'],
    ['UNASSESSED', 'NOT_ASSESSED'],
    ['UNAVAILABLE', 'UNAVAILABLE']
  ] as const)(
    'distinguishes relationship state %s when MD is challenging',
    (relationshipState, expectedStatus) => {
      const incomplete = relationshipState === 'INSUFFICIENT_DATA'
        ? assessDashaLordRelationship({
            mdPlanet: 'SATURN',
            adPlanet: 'MERCURY',
            mdLordHouse: 1,
            adLordHouse: 4,
            positionCompleteness: 'PARTIAL',
            sourceEvidenceIds: []
          })
        : relationshipState === 'UNAVAILABLE'
          ? assessDashaLordRelationship({
              mdPlanet: 'SATURN',
              adPlanet: 'MERCURY',
              positionCompleteness: 'UNAVAILABLE',
              sourceEvidenceIds: []
            })
          : relationship(1);
      const result = resolveDashaHierarchy(
        evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
        evidence('AD', 'SUPPORTS', ['AD_1'], 'MERCURY'),
        evidence('PD', 'ACTIVATES'),
        incomplete
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe(expectedStatus);
      expect(result.dominantLevel).toBe('NONE');
    }
  );

  it('returns unavailable when the required relationship assessment is absent', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
      evidence('AD', 'SUPPORTS', ['AD_1'], 'MERCURY'),
      evidence('PD', 'ACTIVATES')
    );

    expect(result.finalEffect).toBeNull();
    expect(result.resolutionStatus).toBe('UNAVAILABLE');
    expect(result.diagnosticCodes).toContain('DASHA_HIERARCHY_RELATIONSHIP_ASSESSMENT_UNAVAILABLE');
  });

  it.each([
    ['UNKNOWN', 'ACTIVATES'],
    ['DOES_NOT_ACTIVATE', 'SUPPORTS'],
    ['CHALLENGES', 'SUPPORTS'],
    ['ACTIVATES', 'ACTIVATES']
  ] as const)(
    'rejects a mismatched assessment for MD=%s / AD=%s before any resolver branch',
    (mdEffect, adEffect) => {
      const mismatchedRelationship = relationship(4, 'JUPITER', 'MERCURY');
      const result = resolveDashaHierarchy(
        evidence('MD', mdEffect, ['MD_1'], 'SATURN'),
        evidence('AD', adEffect, ['AD_1'], 'MERCURY'),
        evidence('PD', 'ACTIVATES'),
        mismatchedRelationship
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe('INSUFFICIENT_DATA');
      expect(result.relationshipAssessment).toEqual(mismatchedRelationship);
      expect(result.diagnosticCodes).toContain('DASHA_RELATIONSHIP_IDENTITY_MISMATCH');
    }
  );

  it('keeps challenging MD with a non-activating AD unresolved until approved', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
      evidence('AD', 'DOES_NOT_ACTIVATE', ['AD_1'], 'MERCURY'),
      evidence('PD', 'ACTIVATES', ['PD_1'], 'JUPITER'),
      relationship(6)
    );

    expect(result.finalEffect).toBeNull();
    expect(result.resolutionStatus).toBe('NOT_ASSESSED');
    expect(result.governingLevel).toBe('MD');
    expect(result.dominantLevel).toBe('NONE');
    expect(result.diagnosticCodes).toContain('DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE');
    expect(result.relationshipAssessment).toEqual(relationship(6));
  });

  it.each([
    ['CHALLENGES', 'NOT_ASSESSED', 'DASHA_HIERARCHY_CHALLENGING_MD_AD_CHALLENGES'],
    ['CONTRADICTS', 'NOT_ASSESSED', 'DASHA_HIERARCHY_CHALLENGING_MD_AD_CONTRADICTS'],
    ['DOES_NOT_ACTIVATE', 'NOT_ASSESSED', 'DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE'],
    ['UNKNOWN', 'UNKNOWN', undefined],
    ['INSUFFICIENT_DATA', 'INSUFFICIENT_DATA', undefined],
    ['PARTIALLY_ACTIVATES', 'NOT_ASSESSED', 'DASHA_HIERARCHY_CHALLENGING_MD_AD_EFFECT_NOT_APPROVED']
  ] as const)(
    'deliberately preserves challenging MD with AD=%s as %s',
    (adEffect, expectedStatus, expectedDiagnostic) => {
      const result = resolveDashaHierarchy(
        evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
        evidence('AD', adEffect, ['AD_1'], 'MERCURY'),
        evidence('PD', 'ACTIVATES'),
        relationship(4)
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe(expectedStatus);
      if (expectedDiagnostic) {
        expect(result.diagnosticCodes).toContain(expectedDiagnostic);
      }
    }
  );

  it.each(['ACTIVATES', 'PARTIALLY_ACTIVATES'] as const)(
    'keeps unapproved legacy MD %s behavior unresolved',
    (mdEffect) => {
      const result = resolveDashaHierarchy(
        evidence('MD', mdEffect),
        evidence('AD', 'ACTIVATES'),
        evidence('PD', 'ACTIVATES')
      );

      expect(result.finalEffect).toBeNull();
      expect(result.resolutionStatus).toBe('NOT_ASSESSED');
      expect(result.diagnosticCodes).toContain('DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED');
    }
  );

  it('preserves every level and relationship occurrence ID without mutation', () => {
    const relation = relationship(6);
    const result = resolveDashaHierarchy(
      evidence('MD', 'CHALLENGES', ['MD_OCC_1', 'MD_OCC_2'], 'SATURN'),
      evidence('AD', 'SUPPORTS', ['AD_OCC_1'], 'MERCURY'),
      evidence('PD', 'CONTRADICTS', ['PD_OCC_1']),
      relation
    );

    expect(result.md.evidenceIds).toEqual(['MD_OCC_1', 'MD_OCC_2']);
    expect(result.ad.evidenceIds).toEqual(['AD_OCC_1']);
    expect(result.pd.evidenceIds).toEqual(['PD_OCC_1']);
    expect(result.relationshipAssessment?.sourceEvidenceIds).toEqual([
      'MD_POSITION_SOURCE',
      'AD_POSITION_SOURCE'
    ]);
    expect(result.subordinateRefinements.map(item => item.evidenceIds)).toEqual([
      ['AD_OCC_1'],
      ['PD_OCC_1']
    ]);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.md.evidenceIds)).toBe(true);
    expect(Object.isFrozen(result.subordinateRefinements)).toBe(true);
    expect(Object.isFrozen(result.relationshipAssessment?.sourceEvidenceIds)).toBe(true);
  });

  it.each([
    ['empty', [], [], []],
    ['multiple', ['MD_1', 'MD_2'], ['AD_1', 'AD_2'], ['PD_1', 'PD_2']],
    ['repeated', ['MD_1', 'MD_1', 'MD_2'], ['AD_1', 'AD_1'], ['PD_1', 'PD_2', 'PD_2']]
  ] as const)(
    'preserves %s evidence IDs, frozen inputs, and multiple diagnostics',
    (_label, mdIds, adIds, pdIds) => {
      const inputs = [
        Object.freeze({ level: 'MD' as const, effect: 'CHALLENGES' as const, evidenceIds: Object.freeze([...mdIds]), planet: 'SATURN' }),
        Object.freeze({ level: 'AD' as const, effect: 'SUPPORTS' as const, evidenceIds: Object.freeze([...adIds]), planet: 'MERCURY' }),
        Object.freeze({ level: 'PD' as const, effect: 'ACTIVATES' as const, evidenceIds: Object.freeze([...pdIds]), planet: 'VENUS' })
      ] as const;
      const relationshipWithMultipleDiagnostics = assessDashaLordRelationship({
        mdPlanet: 'SATURN',
        adPlanet: 'MERCURY',
        positionCompleteness: 'UNAVAILABLE',
        sourceEvidenceIds: []
      });

      const result = resolveDashaHierarchy(
        inputs[0],
        inputs[1],
        inputs[2],
        relationshipWithMultipleDiagnostics
      );

      expect(result.md.evidenceIds).toEqual(mdIds);
      expect(result.ad.evidenceIds).toEqual(adIds);
      expect(result.pd.evidenceIds).toEqual(pdIds);
      expect(result.subordinateRefinements.map(refinement => refinement.evidenceIds))
        .toEqual([adIds, pdIds]);
      expect(result.diagnosticCodes).toEqual([
        'DASHA_RELATIONSHIP_SOURCE_EVIDENCE_IDS_UNAVAILABLE',
        'DASHA_RELATIONSHIP_POSITION_UNAVAILABLE'
      ]);
      expect(inputs[0].evidenceIds).toEqual(mdIds);
      expect(inputs[1].evidenceIds).toEqual(adIds);
      expect(inputs[2].evidenceIds).toEqual(pdIds);
      expect(Object.isFrozen(inputs[0])).toBe(true);
      expect(Object.isFrozen(inputs[0].evidenceIds)).toBe(true);
      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.md.evidenceIds)).toBe(true);
      expect(Object.isFrozen(result.subordinateRefinements[0])).toBe(true);
      expect(Object.isFrozen(result.subordinateRefinements[0].evidenceIds)).toBe(true);
      expect(Object.isFrozen(result.relationshipAssessment?.diagnosticCodes)).toBe(true);
    }
  );

  it('retains the challenging result when PD supports under an adverse relationship', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'CHALLENGES', ['MD_1'], 'SATURN'),
      evidence('AD', 'ACTIVATES', ['AD_1'], 'MERCURY'),
      evidence('PD', 'ACTIVATES', ['PD_1']),
      relationship(6)
    );

    expect(result.finalEffect).toBe('CHALLENGES');
    expect(result.subordinateRefinements[0].disposition).toBe('SUPPRESSED_BY_RELATIONSHIP');
    expect(result.subordinateRefinements[1].disposition).toBe('PRESERVED_NOT_APPLIED');
    expect(result.subordinateRefinements[1].evidenceIds).toEqual(['PD_1']);
  });

  it('matches the frozen matrix for every MD×AD×PD effect and relationship state', () => {
    const relationshipModes: readonly RelationshipMode[] = [
      'MISSING',
      'FAVOURABLE',
      'NEUTRAL',
      'ADVERSE',
      'INSUFFICIENT_DATA',
      'UNASSESSED',
      'UNAVAILABLE',
      'PARTIAL',
      'PLANET_MISMATCH'
    ];
    const relationshipFixtures = relationshipModes.map(relationshipFixture);
    const cases = TIMING_EFFECTS.flatMap(mdEffect =>
      TIMING_EFFECTS.flatMap(adEffect =>
        TIMING_EFFECTS.flatMap(pdEffect =>
          relationshipFixtures.map(relationFixture => ({
            mdEffect,
            adEffect,
            pdEffect,
            relationFixture
          }))
        )
      )
    );
    expect(cases).toHaveLength(6_561);
    expect(new Set(cases.map(c => [c.mdEffect, c.adEffect, c.pdEffect, c.relationFixture.mode].join('/'))).size).toBe(6_561);

    for (const { mdEffect, adEffect, pdEffect, relationFixture } of cases) {
      const mdIds = ['MD_OCC_1'];
      const adIds = ['AD_OCC_1'];
      const pdIds = ['PD_OCC_1'];
      const result = resolveDashaHierarchy(
        evidence('MD', mdEffect, mdIds, 'SATURN'),
        evidence('AD', adEffect, adIds, 'MERCURY'),
        evidence('PD', pdEffect, pdIds, 'VENUS'),
        relationFixture.assessment
      );
      const expected = expectedMatrixResolution(
        mdEffect,
        adEffect,
        pdEffect,
        relationFixture,
        mdIds
      );

      expect({
        md: result.md,
        ad: result.ad,
        pd: result.pd,
        finalEffect: result.finalEffect,
        resolutionStatus: result.resolutionStatus,
        governingLevel: result.governingLevel,
        dominantLevel: result.dominantLevel,
        relationshipAssessment: result.relationshipAssessment,
        concurrentChallenge: result.concurrentChallenge,
        subordinateRefinements: result.subordinateRefinements,
        diagnosticCodes: result.diagnosticCodes
      }, `matrix ${mdEffect}/${adEffect}/${pdEffect}/${relationFixture.mode}`).toEqual({
        md: { level: 'MD', effect: mdEffect, evidenceIds: mdIds },
        ad: { level: 'AD', effect: adEffect, evidenceIds: adIds },
        pd: { level: 'PD', effect: pdEffect, evidenceIds: pdIds },
        finalEffect: expected.finalEffect,
        resolutionStatus: expected.resolutionStatus,
        governingLevel: 'MD',
        dominantLevel: expected.dominantLevel,
        relationshipAssessment: relationFixture.assessment,
        concurrentChallenge: expected.concurrentChallenge,
        subordinateRefinements: [
          {
            level: 'AD',
            effect: adEffect,
            disposition: expected.adDisposition,
            evidenceIds: adIds,
            explanationCode: expected.adExplanationCode
          },
          {
            level: 'PD',
            effect: pdEffect,
            disposition: expected.pdDisposition,
            evidenceIds: pdIds,
            explanationCode: expected.pdExplanationCode
          }
        ],
        diagnosticCodes: expected.diagnosticCodes
      });
    }
  });

  it('keeps every approved row invariant across all PD effects', () => {
    const approvedRows = [
      {
        mdEffect: 'DOES_NOT_ACTIVATE',
        adEffect: 'SUPPORTS',
        relationFixture: relationshipFixture('MISSING')
      },
      ...(['CHALLENGES', 'CONTRADICTS'] as const).flatMap(mdEffect =>
        (['ACTIVATES', 'STRONGLY_SUPPORTS', 'SUPPORTS'] as const).flatMap(adEffect =>
          (['FAVOURABLE', 'NEUTRAL', 'ADVERSE'] as const).map(mode => ({
            mdEffect,
            adEffect,
            relationFixture: relationshipFixture(mode)
          }))
        )
      )
    ] as const;

    for (const { mdEffect, adEffect, relationFixture } of approvedRows) {
      const expectedFinal = relationFixture.mode === 'ADVERSE' ? 'CHALLENGES' : 'PARTIALLY_ACTIVATES';
      for (const pdEffect of TIMING_EFFECTS) {
        const pdIds = ['PD_OCC_1', 'PD_OCC_2'];
        const result = resolveDashaHierarchy(
          evidence('MD', mdEffect, ['MD_OCC_1'], 'SATURN'),
          evidence('AD', adEffect, ['AD_OCC_1'], 'MERCURY'),
          evidence('PD', pdEffect, pdIds, 'VENUS'),
          relationFixture.assessment
        );
        expect(result.finalEffect).toBe(expectedFinal);
        expect(result.resolutionStatus).toBe('RESOLVED');
        expect(result.dominantLevel).toBe(relationFixture.mode === 'ADVERSE' ? 'MD' : 'AD');
        expect(result.diagnosticCodes).not.toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
        const pdRefinement = result.subordinateRefinements[1];
        expect(result.pd.effect).toBe(pdEffect);
        expect(result.pd.evidenceIds).toEqual(pdIds);
        expect(pdRefinement.effect).toBe(pdEffect);
        expect(pdRefinement.evidenceIds).toEqual(pdIds);
        expect(pdRefinement.disposition).toBe(
          relationFixture.mode === 'ADVERSE'
            ? 'PRESERVED_NOT_APPLIED'
            : pdEffect === 'ACTIVATES' ||
                pdEffect === 'PARTIALLY_ACTIVATES' ||
                pdEffect === 'STRONGLY_SUPPORTS' ||
                pdEffect === 'SUPPORTS'
              ? 'BOUNDED_BY_MD_ENVIRONMENT'
              : 'PRESERVED_NOT_APPLIED'
        );
      }
    }
  });
});

describe('resolveDashaHierarchy compatibilityBaseline option', () => {
  it('resolves activating MD combinations through the legacy decision table only when opted in', () => {
    const md = evidence('MD', 'ACTIVATES', ['MD_1']);
    const ad = evidence('AD', 'ACTIVATES', ['AD_1']);
    const pd = evidence('PD', 'ACTIVATES', ['PD_1']);

    const strict = resolveDashaHierarchy(md, ad, pd);
    expect(strict.finalEffect).toBeNull();
    expect(strict.resolutionStatus).toBe('NOT_ASSESSED');

    const compat = resolveDashaHierarchy(md, ad, pd, undefined, {
      compatibilityBaseline: true
    });
    expect(compat.finalEffect).toBe('ACTIVATES');
    expect(compat.resolutionStatus).toBe('RESOLVED');
    expect(compat.dominantLevel).toBe('MD');
    expect(compat.diagnosticCodes).toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
  });

  it('bounds a challenging AD under activating MD through the compatibility baseline', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'ACTIVATES', ['MD_1']),
      evidence('AD', 'CHALLENGES', ['AD_1']),
      evidence('PD', 'ACTIVATES', ['PD_1']),
      undefined,
      { compatibilityBaseline: true }
    );

    expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(result.resolutionStatus).toBe('RESOLVED');
    expect(result.dominantLevel).toBe('MD');
  });

  it('resolves a challenging MD with activating AD through the compatibility baseline', () => {
    const result = resolveDashaHierarchy(
      evidence('MD', 'CHALLENGES', ['MD_1']),
      evidence('AD', 'ACTIVATES', ['AD_1']),
      evidence('PD', 'INSUFFICIENT_DATA', ['PD_1']),
      undefined,
      { compatibilityBaseline: true }
    );

    expect(result.finalEffect).toBe('PARTIALLY_ACTIVATES');
    expect(result.resolutionStatus).toBe('RESOLVED');
    expect(result.dominantLevel).toBe('MD');
  });

  it('resolves the approved DNA/SUPPORTS row by default even when compatibility happens to match its effect', () => {
    const inputs: readonly [DashaTimingEvidence, DashaTimingEvidence, DashaTimingEvidence][] = [
      [
        evidence('MD', 'DOES_NOT_ACTIVATE', ['MD_1'], 'JUPITER'),
        evidence('AD', 'SUPPORTS', ['AD_1'], 'MERCURY'),
        evidence('PD', 'ACTIVATES', ['PD_1'], 'VENUS')
      ]
    ];

    for (const [md, ad, pd] of inputs) {
      const strict = resolveDashaHierarchy(md, ad, pd);
      const compat = resolveDashaHierarchy(md, ad, pd, undefined, {
        compatibilityBaseline: true
      });
      // The compatibility baseline is a different decision table; callers must
      // not mix modes. This case documents that opt-in bypasses approved rows.
      expect(strict.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(compat.finalEffect).toBe('PARTIALLY_ACTIVATES');
      expect(strict.dominantLevel).toBe('AD');
      expect(compat.dominantLevel).toBe('MD');
      expect(strict.diagnosticCodes).not.toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
      expect(compat.diagnosticCodes).toContain('DASHA_HIERARCHY_COMPATIBILITY_BASELINE');
    }
  });
});

describe('CW-01B relationship and evidence boundary', () => {
  it.each([
    ['missing MD', undefined, 'MERCURY'], ['missing AD', 'SATURN', undefined],
    ['wrong MD', 'JUPITER', 'MERCURY'], ['wrong AD', 'SATURN', 'VENUS'],
    ['both wrong', 'JUPITER', 'VENUS']
  ] as const)('rejects %s identity even on the relationship-independent approved row', (_name, mdPlanet, adPlanet) => {
    const rel = relationship(4);
    const result = resolveDashaHierarchy(
      evidence('MD', 'DOES_NOT_ACTIVATE', ['MD'], mdPlanet),
      evidence('AD', 'SUPPORTS', ['AD'], adPlanet),
      evidence('PD', 'ACTIVATES', ['PD']), rel
    );
    expect(result).toMatchObject({
      finalEffect: null, resolutionStatus: 'INSUFFICIENT_DATA', dominantLevel: 'NONE',
      relationshipAssessment: rel,
      diagnosticCodes: [...rel.diagnosticCodes, 'DASHA_RELATIONSHIP_IDENTITY_MISMATCH']
    });
  });

  it.each([
    ['PARTIAL', 'FAVOURABLE', 'INSUFFICIENT_DATA'],
    ['PARTIAL', 'UNASSESSED', 'INSUFFICIENT_DATA'],
    ['PARTIAL', 'UNAVAILABLE', 'UNAVAILABLE'],
    ['UNAVAILABLE', 'FAVOURABLE', 'UNAVAILABLE'],
    ['COMPLETE', 'UNASSESSED', 'NOT_ASSESSED']
  ] as const)('uses completeness %s and class %s without promotion', (completeness, positionalClass, resolutionStatus) => {
    const rel = { ...relationship(4), completeness, positionalClass };
    const result = resolveDashaHierarchy(
      evidence('MD', 'CONTRADICTS', ['MD'], 'SATURN'),
      evidence('AD', 'SUPPORTS', ['AD'], 'MERCURY'),
      evidence('PD', 'ACTIVATES', ['PD']), rel
    );
    expect(result).toMatchObject({ finalEffect: null, resolutionStatus, dominantLevel: 'NONE', relationshipAssessment: rel });
    expect(result.concurrentChallenge).toBeUndefined();
  });

  it.each(['FAVOURABLE', 'NEUTRAL'] as const)('preserves exact ordered IDs and deep freezes %s concurrent challenge', mode => {
    const base = relationshipFixture(mode).assessment!;
    const rel = Object.freeze({
      ...base,
      appliedRuleIds: Object.freeze(['R2', 'R1', 'R2']),
      sourceEvidenceIds: Object.freeze(['S2', 'S1', 'S2']),
      diagnosticCodes: Object.freeze([...base.diagnosticCodes])
    });
    const md = Object.freeze({ ...evidence('MD', 'CONTRADICTS', Object.freeze(['M2', 'M1', 'M2']), 'SATURN'), confidence: 0 });
    const ad = Object.freeze(evidence('AD', 'SUPPORTS', Object.freeze([]), 'MERCURY'));
    const pd = Object.freeze(evidence('PD', 'CHALLENGES', Object.freeze(['P2', 'P1', 'P2']), 'VENUS'));
    const before = JSON.stringify([md, ad, pd, rel]);
    const result = resolveDashaHierarchy(md, ad, pd, rel);
    expect(result.md).toEqual({ level: 'MD', effect: 'CONTRADICTS', evidenceIds: md.evidenceIds, confidence: 0 });
    expect(result.ad).toEqual({ level: 'AD', effect: 'SUPPORTS', evidenceIds: [] });
    expect(result.pd).toEqual({ level: 'PD', effect: 'CHALLENGES', evidenceIds: pd.evidenceIds });
    expect(result.concurrentChallenge).toEqual({
      level: 'MD', effect: 'CONTRADICTS', evidenceIds: md.evidenceIds,
      relationshipClass: mode, explanationCode: 'MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD'
    });
    expect(result.relationshipAssessment).toEqual(rel);
    expect(result.subordinateRefinements.map(x => x.evidenceIds)).toEqual([ad.evidenceIds, pd.evidenceIds]);
    expect(JSON.stringify([md, ad, pd, rel])).toBe(before);
    expect(resolveDashaHierarchy(md, ad, pd, rel)).toEqual(result);
    for (const item of [
      result, result.md, result.ad, result.pd, result.md.evidenceIds,
      result.ad.evidenceIds, result.pd.evidenceIds, result.concurrentChallenge,
      result.concurrentChallenge?.evidenceIds, result.relationshipAssessment,
      result.relationshipAssessment?.sourceEvidenceIds, result.relationshipAssessment?.appliedRuleIds,
      result.relationshipAssessment?.diagnosticCodes, result.diagnosticCodes,
      result.subordinateRefinements, ...result.subordinateRefinements,
      ...result.subordinateRefinements.map(x => x.evidenceIds)
    ]) {
      expect(item).toBeDefined();
      expect(Object.isFrozen(item)).toBe(true);
    }
  });

  it('reproduces aligned non-activation as unresolved by default and MD-dominant only in compatibility', () => {
    const md = evidence('MD', 'DOES_NOT_ACTIVATE');
    const ad = evidence('AD', 'DOES_NOT_ACTIVATE');
    const pd = evidence('PD', 'ACTIVATES');
    expect(resolveDashaHierarchy(md, ad, pd)).toMatchObject({
      finalEffect: null, resolutionStatus: 'NOT_ASSESSED', dominantLevel: 'NONE',
      diagnosticCodes: ['DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED']
    });
    expect(resolveDashaHierarchy(md, ad, pd, undefined, { compatibilityBaseline: true })).toMatchObject({
      finalEffect: 'DOES_NOT_ACTIVATE', resolutionStatus: 'RESOLVED', dominantLevel: 'MD',
      diagnosticCodes: ['DASHA_HIERARCHY_COMPATIBILITY_BASELINE']
    });
  });
});

// Source-level guard at the actual Career production paths (not another unit
// test of the resolver). Parse calls so comments and whitespace cannot satisfy
// the boundary, and fail if another Career caller is introduced unnoticed.
describe('CW-01B canonical Career call sites', () => {
  const careerRoot = join(process.cwd(), 'src/domain/career');
  function sourceFiles(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
      const path = join(dir, entry.name);
      return entry.isDirectory() ? sourceFiles(path)
        : entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') &&
          !entry.name.endsWith('.spec.ts') && !entry.name.endsWith('.d.ts') &&
          !path.includes('__tests__') ? [path] : [];
    });
  }
  function calls(name: string): { file: string; call: ts.CallExpression }[] {
    return sourceFiles(careerRoot).flatMap(file => {
      const content = readFileSync(file, 'utf8');
      if (!content.includes(name)) return [];
      const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
      const matches: { file: string; call: ts.CallExpression }[] = [];
      function visit(node: ts.Node) {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === name) {
          matches.push({ file: file.slice(careerRoot.length + 1).replaceAll('\\', '/'), call: node });
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
      return matches;
    });
  }
  it('passes only canonical inputs from both current and selected C9 integration into the shared resolver', () => {
    const activationCalls = calls('resolveCareerDashaActivation');
    expect(activationCalls.map(x => x.file)).toEqual([
      'careerDasha/careerDashaIntegration.ts', 'careerDasha/careerDashaIntegration.ts'
    ]);
    for (const { call } of activationCalls) expect(call.arguments.map(x => x.getText())).toEqual(['context']);
    const hierarchyCalls = calls('resolveDashaHierarchy');
    const canonical = hierarchyCalls.filter(x => x.file === 'careerDasha/careerDashaActivation.ts');
    expect(canonical).toHaveLength(1);
    expect(canonical[0].call.arguments.map(x => x.getText())).toEqual([
      'mdEvidence', 'adEvidence', 'pdEvidence', 'relationshipAssessment'
    ]);
    expect(hierarchyCalls.map(x => x.file).sort()).toEqual([
      'careerDasha/careerDashaActivation.ts', 'careerReasoningHierarchy.ts', 'careerReasoningHierarchy.ts'
    ]);
  });

  it('E-02 authoritative transit handoff has no legacy Dasha dependency', () => {
    const transitSites = calls('synthesizeCareerTransit');
    const timingSites = calls('synthesizeCareerTiming');
    expect(transitSites.map(site => site.file)).toEqual(['CareerDomainInterpreterV2.ts']);
    expect(timingSites.map(site => site.file)).toEqual(['CareerDomainInterpreterV2.ts']);
    expect(transitSites[0].call.arguments.map(arg => arg.getText())).toEqual(['horoscope', 'forecastContext.value']);
    expect(timingSites[0].call.arguments.map(arg => arg.getText())).toEqual([
      'mapC11StrengthToDomain(preliminaryC11Result.natalStrength)', 'careerTransitSynthesis'
    ]);
    const producer = readFileSync(join(careerRoot, '../timing/careerWealthTiming/careerTransitSynthesis.ts'), 'utf8');
    const parsed = ts.createSourceFile('careerTransitSynthesis.ts', producer, ts.ScriptTarget.Latest, true);
    const functions = parsed.statements.filter(ts.isFunctionDeclaration);
    for (const name of ['synthesizeCareerTransit', 'synthesizeCareerTiming']) {
      const fn = functions.find(node => node.name?.text === name);
      expect(fn?.parameters).toHaveLength(2);
      expect(fn?.getText()).not.toMatch(/CareerDashaSynthesis|dashaSynthesis|dashaEvidenceIds|matchingDashaFactors|1\.25|resolveCareerTransitEffect/);
    }
    const interpreter = transitSites[0].call.getSourceFile().getText();
    expect(interpreter).not.toMatch(/dashaEffect:\s*careerDashaSynthesis|timing:\s*careerDashaSynthesis/);
    const integration = readFileSync(join(careerRoot, 'careerFinalSynthesis/careerFinalSynthesisIntegration.ts'), 'utf8');
    expect(integration).toContain('mapTransitEffectToFinalDirection(timing.transitEffect)');
    expect(integration).not.toMatch(/timing\??\.(?:overallEffect|dashaEffect|confidence)|CareerDashaSynthesis/);
  });

  it('E-01 consumer inventory: one C9 const binding reaches reasoning and both C11 inputs unchanged', () => {
    const reasoningSites = calls('evaluateCareerReasoningHierarchy');
    const builderSites = calls('buildCareerDashaAnalysis');
    const c11Sites = calls('buildCareerFinalAnalysis');
    const projectionSites = calls('projectCareerDashaTimingHierarchy');
    expect(reasoningSites.map(site => site.file)).toEqual(['CareerDomainInterpreterV2.ts']);
    expect(builderSites.map(site => site.file)).toEqual(['CareerDomainInterpreterV2.ts']);
    expect(c11Sites.map(site => site.file)).toEqual(['CareerDomainInterpreterV2.ts', 'CareerDomainInterpreterV2.ts']);
    expect(projectionSites.map(site => site.file)).toEqual(['careerReasoningHierarchy.ts']);

    const source = reasoningSites[0].call.getSourceFile();
    function singleConst(name: string): ts.VariableDeclaration {
      const matches: ts.VariableDeclaration[] = [];
      function visit(node: ts.Node) {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
          matches.push(node);
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
      expect(matches).toHaveLength(1);
      const declaration = matches[0];
      expect(ts.isVariableDeclarationList(declaration.parent)).toBe(true);
      expect(declaration.parent.flags & ts.NodeFlags.Const).toBe(ts.NodeFlags.Const);
      return declaration;
    }
    const c9 = singleConst('canonicalDashaAnalysis');
    expect(c9.initializer && ts.isCallExpression(c9.initializer)).toBe(true);
    if (!c9.initializer || !ts.isCallExpression(c9.initializer)) throw new Error('Expected one C9 producer binding');
    expect(c9.initializer.expression.getText()).toBe('buildCareerDashaAnalysis');

    const reasoningInput = reasoningSites[0].call.arguments[0];
    if (!ts.isObjectLiteralExpression(reasoningInput)) throw new Error('Expected explicit reasoning object');
    const c9Properties = reasoningInput.properties.filter(property =>
      property.name?.getText() === 'canonicalDashaAnalysis');
    expect(c9Properties).toHaveLength(1);
    expect(ts.isShorthandPropertyAssignment(c9Properties[0])).toBe(true);
    expect(reasoningInput.properties.some(ts.isSpreadAssignment)).toBe(false);

    expect(c11Sites.map(site => site.call.arguments[0].getText())).toEqual([
      'canonicalC11Input', 'finalCanonicalC11Input'
    ]);
    for (const name of ['canonicalC11Input', 'finalCanonicalC11Input']) {
      const declaration = singleConst(name);
      const initializer = declaration.initializer;
      if (!initializer || !ts.isCallExpression(initializer)) throw new Error('Expected frozen C11 input');
      expect(initializer.expression.getText()).toBe('Object.freeze');
      const object = initializer.arguments[0];
      if (!ts.isObjectLiteralExpression(object)) throw new Error('Expected explicit C11 input object');
      expect(object.properties.some(ts.isSpreadAssignment)).toBe(false);
      const bindings = object.properties.filter(property => property.name?.getText() === 'dasha');
      expect(bindings).toHaveLength(1);
      const binding = bindings[0];
      if (!ts.isPropertyAssignment(binding)) throw new Error('Expected direct C9 binding');
      expect(ts.isIdentifier(binding.initializer)).toBe(true);
      expect(binding.initializer.getText()).toBe('canonicalDashaAnalysis');
    }
    expect(projectionSites[0].call.arguments.map(argument => argument.getText())).toEqual(['params.canonicalDashaAnalysis']);
    expect(calls('deriveDashaTimingConfidence')).toEqual([]);
  });

  it('keeps the production interpreter on the canonical C9 projection branch', () => {
    const sites = calls('evaluateCareerReasoningHierarchy');
    expect(sites.map(x => x.file)).toEqual(['CareerDomainInterpreterV2.ts']);
    const options = sites[0].call.arguments[0];
    expect(ts.isObjectLiteralExpression(options)).toBe(true);
    if (!ts.isObjectLiteralExpression(options)) throw new Error('Reasoning options must be explicit');
    const flags = options.properties.filter(p => ts.isPropertyAssignment(p) && p.name.getText() === 'useLegacyDashaCompatibility');
    expect(flags).toHaveLength(1);
    expect(flags[0].getText()).toMatch(/^useLegacyDashaCompatibility:\s*false$/);
    expect(options.properties.some(ts.isSpreadAssignment)).toBe(false);
    expect(options.properties.some(p => ts.isShorthandPropertyAssignment(p) && p.name.getText() === 'canonicalDashaAnalysis')).toBe(true);
    expect(options.properties.some(p => ts.isPropertyAssignment(p) && p.name.getText() === 'dashaTimings')).toBe(false);
    const sitesInReasoning = calls('resolveDashaHierarchy').filter(x => x.file === 'careerReasoningHierarchy.ts');
    expect(sitesInReasoning.map(x => x.call.arguments.length).sort()).toEqual([3, 5]);
    const compatibility = sitesInReasoning.find(x => x.call.arguments.length === 5)!.call;
    expect(compatibility.arguments[4].getText()).toMatch(/^\{\s*compatibilityBaseline:\s*true\s*\}$/);
    expect(ts.isConditionalExpression(compatibility.parent)).toBe(true);
    if (!ts.isConditionalExpression(compatibility.parent)) throw new Error('Legacy opt-in must stay guarded');
    expect(compatibility.parent.condition.getText()).toBe('useLegacyDashaCompatibility');
    expect(compatibility.parent.whenTrue).toBe(compatibility);
    const guarded = compatibility.parent.parent;
    expect(ts.isConditionalExpression(guarded)).toBe(true);
    if (!ts.isConditionalExpression(guarded)) throw new Error('Canonical projection must guard both legacy resolver calls');
    expect(guarded.condition.getText()).toBe('canonicalSupplied');
    expect(guarded.whenTrue.getText()).toContain('projectCareerDashaTimingHierarchy');
    expect(guarded.whenFalse).toBe(compatibility.parent);
  });
});
