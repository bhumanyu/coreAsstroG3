import { describe, expect, it } from 'vitest';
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

function expectedMatrixResolution(
  mdEffect: TimingActivationEffect,
  adEffect: TimingActivationEffect,
  pdEffect: TimingActivationEffect,
  relationFixture: RelationshipFixture,
  mdEvidenceIds: readonly string[]
): ExpectedMatrixResolution {
  const relationshipAssessment = relationFixture.assessment;
  const relationshipDiagnostics = relationshipAssessment?.diagnosticCodes ?? [];
  const supportiveAd = adEffect === 'ACTIVATES' ||
    adEffect === 'STRONGLY_SUPPORTS' ||
    adEffect === 'SUPPORTS';
  const supportivePd = pdEffect === 'ACTIVATES' ||
    pdEffect === 'PARTIALLY_ACTIVATES' ||
    pdEffect === 'STRONGLY_SUPPORTS' ||
    pdEffect === 'SUPPORTS';
  const unresolved = (
    status: DashaHierarchyResolutionStatus,
    diagnostics: readonly string[] = []
  ): ExpectedMatrixResolution => ({
    finalEffect: null,
    resolutionStatus: status,
    dominantLevel: 'NONE',
    adDisposition: 'PRESERVED_NOT_APPLIED',
    pdDisposition: 'PRESERVED_NOT_APPLIED',
    adExplanationCode: 'AD_PRESERVED_UNRESOLVED',
    pdExplanationCode: 'PD_PRESERVED_UNRESOLVED',
    diagnosticCodes: [...new Set([...relationshipDiagnostics, ...diagnostics])]
  });

  if (
    relationshipAssessment &&
    (relationshipAssessment.mdPlanet !== 'SATURN' ||
      relationshipAssessment.adPlanet !== 'MERCURY')
  ) {
    return unresolved('INSUFFICIENT_DATA', ['DASHA_RELATIONSHIP_IDENTITY_MISMATCH']);
  }
  if (mdEffect === 'UNKNOWN') return unresolved('UNKNOWN');
  if (mdEffect === 'INSUFFICIENT_DATA') return unresolved('INSUFFICIENT_DATA');

  if (mdEffect === 'DOES_NOT_ACTIVATE') {
    if (adEffect === 'SUPPORTS') {
      return {
        finalEffect: 'PARTIALLY_ACTIVATES',
        resolutionStatus: 'RESOLVED',
        dominantLevel: 'AD',
        adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT',
        pdDisposition: supportivePd ? 'BOUNDED_BY_MD_ENVIRONMENT' : 'PRESERVED_NOT_APPLIED',
        adExplanationCode: 'APPROVED_NON_ACTIVATING_MD_AD_SUPPORT',
        pdExplanationCode: 'PD_RETAINED_WITHIN_NON_ACTIVATING_MD_ENVELOPE',
        diagnosticCodes: [...relationshipDiagnostics]
      };
    }
    if (adEffect === 'UNKNOWN') return unresolved('UNKNOWN');
    if (adEffect === 'INSUFFICIENT_DATA') return unresolved('INSUFFICIENT_DATA');
    if (adEffect === 'CHALLENGES') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CHALLENGES_NOT_APPROVED']);
    }
    if (adEffect === 'CONTRADICTS') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_NON_ACTIVATING_MD_AD_CONTRADICTS_NOT_APPROVED']);
    }
    if (adEffect === 'DOES_NOT_ACTIVATE') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_ALIGNED_NON_ACTIVATION_NOT_APPROVED']);
    }
    return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']);
  }

  if (mdEffect === 'CHALLENGES' || mdEffect === 'CONTRADICTS') {
    if (supportiveAd) {
      const relationshipClass = relationshipAssessment?.positionalClass;
      if (relationFixture.mode === 'MISSING') {
        return unresolved('UNAVAILABLE', ['DASHA_HIERARCHY_RELATIONSHIP_ASSESSMENT_UNAVAILABLE']);
      }
      if (relationFixture.mode === 'FAVOURABLE' || relationFixture.mode === 'NEUTRAL') {
        const boundedClass = relationFixture.mode;
        return {
          finalEffect: 'PARTIALLY_ACTIVATES',
          resolutionStatus: 'RESOLVED',
          dominantLevel: 'AD',
          adDisposition: 'BOUNDED_BY_MD_ENVIRONMENT',
          pdDisposition: supportivePd ? 'BOUNDED_BY_MD_ENVIRONMENT' : 'PRESERVED_NOT_APPLIED',
          adExplanationCode: `${boundedClass}_RELATIONSHIP_BOUNDS_AD`,
          pdExplanationCode: 'PD_RETAINED_WITHOUT_OVERRIDING_MD_AD_RESULT',
          diagnosticCodes: [...relationshipDiagnostics],
          concurrentChallenge: {
            level: 'MD',
            effect: mdEffect,
            evidenceIds: mdEvidenceIds,
            relationshipClass: boundedClass,
            explanationCode: 'MD_CHALLENGE_RETAINED_WITH_BOUNDED_AD'
          }
        };
      }
      if (relationFixture.mode === 'ADVERSE') {
        return {
          finalEffect: 'CHALLENGES',
          resolutionStatus: 'RESOLVED',
          dominantLevel: 'MD',
          adDisposition: 'SUPPRESSED_BY_RELATIONSHIP',
          pdDisposition: 'PRESERVED_NOT_APPLIED',
          adExplanationCode: 'AD_SUPPORT_SUPPRESSED_BY_ADVERSE_RELATIONSHIP',
          pdExplanationCode: 'PD_PRESERVED_UNDER_ADVERSE_RELATIONSHIP',
          diagnosticCodes: [...relationshipDiagnostics]
        };
      }
      if (relationFixture.mode === 'UNAVAILABLE') return unresolved('UNAVAILABLE');
      if (relationFixture.mode === 'UNASSESSED') return unresolved('NOT_ASSESSED');
      if (relationFixture.mode === 'PARTIAL' || relationFixture.mode === 'INSUFFICIENT_DATA') {
        return unresolved('INSUFFICIENT_DATA');
      }
      if (relationshipClass === 'UNAVAILABLE') return unresolved('UNAVAILABLE');
      if (relationshipClass === 'UNASSESSED') return unresolved('NOT_ASSESSED');
      if (relationshipClass === 'INSUFFICIENT_DATA') return unresolved('INSUFFICIENT_DATA');
    }

    if (adEffect === 'UNKNOWN') return unresolved('UNKNOWN');
    if (adEffect === 'INSUFFICIENT_DATA') return unresolved('INSUFFICIENT_DATA');
    if (adEffect === 'DOES_NOT_ACTIVATE') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_CHALLENGING_MD_AD_DOES_NOT_ACTIVATE']);
    }
    if (adEffect === 'CHALLENGES') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_CHALLENGING_MD_AD_CHALLENGES']);
    }
    if (adEffect === 'CONTRADICTS') {
      return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_CHALLENGING_MD_AD_CONTRADICTS']);
    }
    return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_CHALLENGING_MD_AD_EFFECT_NOT_APPROVED']);
  }

  return unresolved('NOT_ASSESSED', ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']);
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
      }).toEqual({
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
      let firstResolution: {
        readonly finalEffect: TimingActivationEffect | null;
        readonly resolutionStatus: DashaHierarchyResolutionStatus;
      } | undefined;

      for (const pdEffect of TIMING_EFFECTS) {
        const pdIds = ['PD_OCC_1', 'PD_OCC_2'];
        const result = resolveDashaHierarchy(
          evidence('MD', mdEffect, ['MD_OCC_1'], 'SATURN'),
          evidence('AD', adEffect, ['AD_OCC_1'], 'MERCURY'),
          evidence('PD', pdEffect, pdIds, 'VENUS'),
          relationFixture.assessment
        );
        const resolution = {
          finalEffect: result.finalEffect,
          resolutionStatus: result.resolutionStatus
        };
        if (firstResolution) expect(resolution).toEqual(firstResolution);
        else firstResolution = resolution;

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

  it('keeps approved CW-01 rows identical with and without the flag', () => {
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
    }
  });
});
