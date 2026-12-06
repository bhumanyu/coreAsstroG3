import { describe, expect, it } from 'vitest';
import { Planet } from '../../../types';
import type { CareerPlanetaryRelevanceContext } from '../careerPlanetaryRelevance';
import type { CareerLordRelationshipSemantic } from '../careerLordRelationshipSemantics';
import {
  CAREER_DASHA_LINKAGE_CATALOGUE_VERSION,
  CAREER_DASHA_LINKAGE_RULE_CATALOGUE
} from './careerDashaLinkageRules';
import type {
  CareerDashaLinkageApproval,
  CareerDashaLinkageRule
} from './careerDashaLinkageRules';
import { assessCareerDashaLinkage } from './careerDashaLinkage';

function context(
  planet: Planet,
  overrides: Partial<CareerPlanetaryRelevanceContext> = {}
): CareerPlanetaryRelevanceContext {
  return Object.freeze({
    planet,
    ruledHouses: Object.freeze([]),
    aspectsCareerHouse: Object.freeze([]),
    careerRelationshipPlanets: Object.freeze([]),
    careerYogaParticipation: false,
    naturalCareerKaraka: false,
    explicitCareerRelevant: false,
    careerHouseAspects: Object.freeze([]),
    careerAspectFeedAvailability: 'AVAILABLE',
    ...overrides
  });
}

function approvedRuleOptions(ruleId: string): {
  ruleCatalogue: readonly CareerDashaLinkageRule[];
  approvalRegistry: readonly CareerDashaLinkageApproval[];
} {
  const approvalReference = `OWNER-RECEIPT:${ruleId}`;
  const ruleCatalogue = CAREER_DASHA_LINKAGE_RULE_CATALOGUE.map(rule =>
    rule.ruleIds.includes(ruleId)
      ? Object.freeze({ ...rule, approvalReference, approvalStatus: 'APPROVED' as const })
      : rule
  );
  const approvalRegistry = Object.freeze([Object.freeze({
    version: CAREER_DASHA_LINKAGE_CATALOGUE_VERSION,
    approvedRuleIds: Object.freeze([ruleId]),
    approvalReference,
    ownerId: 'career-domain-owner',
    status: 'APPROVED' as const,
    scope: `CAREER-DASHA-LINKAGE:${CAREER_DASHA_LINKAGE_CATALOGUE_VERSION}`
  })]);
  return { ruleCatalogue, approvalRegistry };
}

describe('Career Dasha linkage assessment', () => {
  const houseCases = [
    { house: 10, classification: 'PRIMARY' },
    { house: 2, classification: 'SUPPORTING' },
    { house: 6, classification: 'SUPPORTING' },
    { house: 11, classification: 'SUPPORTING' },
    { house: 8, classification: 'CHALLENGING' },
    { house: 12, classification: 'CHALLENGING' }
  ] as const;

  it.each(houseCases)('maps lordship house $house to $classification', ({ house, classification }) => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [house] })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].classification).toBe(classification);
    expect(result.evidence[0].kind).toBe('LORDSHIP');
  });

  it.each(houseCases)('maps occupancy house $house to $classification', ({ house, classification }) => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { occupiedHouse: house })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].classification).toBe(classification);
    expect(result.evidence[0].kind).toBe('OCCUPANCY');
  });

  it('uses only qualified aspects to the tenth house as conditional candidates', () => {
    const aspect = Object.freeze({
      aspectType: 'FULL_7TH',
      targetHouse: 10,
      targetPlanet: Planet.SATURN,
      houseCategory: 'PRIMARY' as const,
      qualified: true,
      sourceNature: 'UNASSESSED' as const
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { careerHouseAspects: [aspect] })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.evidence).toHaveLength(1);
    expect(result.evidence[0].kind).toBe('ASPECT');
    expect(result.evidence[0].classification).toBe('CONDITIONAL');
    expect(result.status).toBe('NOT_ASSESSED');
  });

  it('does not assess linkage from an unavailable aspect feed', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerAspectFeedAvailability: 'UNAVAILABLE'
      })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  });

  it('treats missing aspect details as incomplete even when availability is claimed', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { careerHouseAspects: undefined })],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: []
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_ASPECT_FEED_UNAVAILABLE');
  });

  it('treats a complete empty aspect feed as assessed with no aspect match', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: []
    })[0];

    expect(result.status).toBe('NOT_LINKED');
    expect(result.assessmentState).toBe('FULL');
    expect(result.evidence).toEqual([]);
  });

  it('retains missing occurrence provenance without synthesizing an ID', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10] })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.evidence[0]).not.toHaveProperty('sourceOccurrenceId');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_SOURCE_OCCURRENCE_ID_UNAVAILABLE');
  });

  it('does not let C8 context evidence create linkage', () => {
    const expression = Object.freeze({
      mode: 'MANAGEMENT' as const,
      direction: 'SUPPORTED' as const,
      strength: 'MODERATE' as const,
      evidence: Object.freeze([Object.freeze({
        id: 'existing-c8-occurrence',
        mode: 'MANAGEMENT' as const,
        role: 'PLANETARY' as const,
        statement: 'Existing expression evidence',
        weight: 1,
        planets: Object.freeze([Planet.SATURN]),
        houses: Object.freeze([10])
      })]),
      supportingEvidenceIds: Object.freeze(['existing-c8-occurrence']),
      statement: 'Existing expression evidence',
      conditional: false
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: [],
      c8Expressions: [expression]
    })[0];

    expect(result.status).toBe('NOT_LINKED');
    expect(result.contextEvidence).toEqual([{
      source: 'C8',
      sourceOccurrenceId: 'existing-c8-occurrence',
      classification: 'CONTEXT_ONLY'
    }]);
  });

  it('keeps MD, AD, and PD assessments independent', () => {
    const result = assessCareerDashaLinkage({
      periods: [
        { level: 'MD', planet: Planet.SATURN },
        { level: 'AD', planet: Planet.JUPITER },
        { level: 'PD', planet: Planet.MERCURY }
      ],
      c5Contexts: [
        context(Planet.SATURN, { ruledHouses: [10] }),
        context(Planet.JUPITER),
        context(Planet.MERCURY, { occupiedHouse: 3 })
      ],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: []
    });

    expect(result.map(item => item.level)).toEqual(['MD', 'AD', 'PD']);
    expect(result.map(item => item.status)).toEqual([
      'NOT_ASSESSED',
      'NOT_LINKED',
      'NOT_LINKED'
    ]);
    expect(result[0].evidence).toHaveLength(1);
    expect(result[1].evidence).toEqual([]);
    expect(result[2].evidence).toEqual([]);
  });

  it('emits LINKED only for registry-approved rules and preserves other candidates', () => {
    const options = approvedRuleOptions('CAREER_DASHA_REL_OWNS_10');
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10, 8] })],
      c5SourceAvailability: 'AVAILABLE'
    }, options)[0];

    expect(result.status).toBe('LINKED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.evidence.map(item => item.classification)).toEqual([
      'PRIMARY',
      'CHALLENGING'
    ]);
    expect(result.supportingEvidence).toHaveLength(1);
    expect(result.challengingEvidence).toHaveLength(1);
    expect(result.evidence[0].approvalReference).toBe(options.approvalRegistry[0].approvalReference);
    expect(result.evidence[1].approvalReference).toBeUndefined();
  });

  it('rejects approval records without a durable owner or reference', () => {
    const options = approvedRuleOptions('CAREER_DASHA_REL_OWNS_10');
    const badRuleCatalogue = options.ruleCatalogue.map(rule =>
      rule.ruleIds.includes('CAREER_DASHA_REL_OWNS_10')
        ? Object.freeze({ ...rule, approvalReference: 'NOT_RECORDED' })
        : rule
    );
    const badApprovalRegistry = options.approvalRegistry.map(approval =>
      Object.freeze({
        ...approval,
        approvalReference: 'NOT_RECORDED',
        ownerId: 'NOT_RECORDED'
      })
    );
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, { ruledHouses: [10] })],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: []
    }, {
      ruleCatalogue: badRuleCatalogue,
      approvalRegistry: badApprovalRegistry
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence[0].approvalReference).toBeUndefined();
  });

  it('keeps relationship, yoga, and natural-karaka candidates non-linking', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN, {
        careerRelationshipPlanets: [Planet.JUPITER],
        careerYogaParticipation: true,
        naturalCareerKaraka: true
      })],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence.map(item => item.kind)).toEqual([
      'RELATIONSHIP',
      'YOGA',
      'NATURAL_KARAKA'
    ]);
    expect(result.evidence[0].source).toBe('C4');
    expect(result.evidence.every(item => item.classification === 'CONTEXT_ONLY')).toBe(true);
    expect(result.evidence.every(item => item.ruleIds.length === 0)).toBe(true);
  });

  it('preserves C7 relationship endpoints as an unapproved candidate', () => {
    const relationship: CareerLordRelationshipSemantic = Object.freeze({
      relationship: Object.freeze({
        type: 'COMMON_LORD',
        houseA: 10,
        houseB: 2,
        lordA: Planet.SATURN,
        lordB: Planet.JUPITER,
        reason: 'Existing relationship source data'
      }),
      relationshipType: 'COMMON_LORD',
      lordA: Planet.SATURN,
      lordB: Planet.JUPITER,
      lordARole: 'PRIMARY_LORD',
      lordBRole: 'SUPPORTING_LORD',
      relevance: 'MIXED',
      effect: 'MIXED',
      strength: 'MODERATE',
      conditional: false,
      statement: 'Existing C7 relationship'
    });
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5SourceAvailability: 'AVAILABLE',
      c7Relationships: [relationship]
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.evidence[0]).toMatchObject({
      kind: 'RELATIONSHIP',
      source: 'C7',
      classification: 'CONTEXT_ONLY',
      relatedPlanet: Planet.JUPITER,
      relationshipHouses: [10, 2],
      ruleIds: []
    });
    expect(result.evidence[0]).not.toHaveProperty('sourceOccurrenceId');
  });

  it('does not emit NOT_LINKED when general C5 completeness is unavailable', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5SourceAvailability: 'PARTIAL'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C5_SOURCE_COMPLETENESS_UNAVAILABLE');
  });

  it('does not emit NOT_LINKED when the C7 relationship source is missing', () => {
    const result = assessCareerDashaLinkage({
      periods: [{ level: 'MD', planet: Planet.SATURN }],
      c5Contexts: [context(Planet.SATURN)],
      c5SourceAvailability: 'AVAILABLE'
    })[0];

    expect(result.status).toBe('NOT_ASSESSED');
    expect(result.assessmentState).toBe('PARTIAL');
    expect(result.diagnostics).toContain('CAREER_LINKAGE_C7_SOURCE_UNAVAILABLE');
  });
});
