import { describe, expect, it } from 'vitest';
import { assessDashaLordRelationship } from './dashaRelationshipAssessment';
import { resolveDashaHierarchy, type DashaTimingEvidence } from './dashaHierarchy';
import type { TimingActivationEffect, TimingLevel } from './reasoningTypes';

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
