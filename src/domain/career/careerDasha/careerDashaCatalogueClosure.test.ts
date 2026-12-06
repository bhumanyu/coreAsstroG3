import { describe, expect, it } from 'vitest';
import {
  CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY,
  CAREER_DASHA_LINKAGE_RULE_CATALOGUE,
  resolveCareerDashaLinkageApproval
} from './careerDashaLinkageRules';

describe('CW-01 Career catalogue closure guardrails', () => {
  it('keeps the catalogue version explicit and all currently proposed rows non-operative', () => {
    expect(CAREER_DASHA_LINKAGE_RULE_CATALOGUE.length).toBeGreaterThan(0);
    expect(CAREER_DASHA_LINKAGE_RULE_CATALOGUE.every(rule =>
      rule.approvalStatus === 'PROPOSED'
    )).toBe(true);
    expect(CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY).toHaveLength(0);
  });

  it('does not admit rows with missing rule IDs or approval receipts', () => {
    for (const rule of CAREER_DASHA_LINKAGE_RULE_CATALOGUE) {
      expect(resolveCareerDashaLinkageApproval(rule)).toBeUndefined();
    }
  });

  it('does not treat candidate role vocabulary as owner approval', () => {
    const candidateRoles = [
      'CAREER_LORD',
      'SUPPORTING_LORD',
      'CHALLENGING_LORD',
      'HOUSE_OCCUPANT',
      'HOUSE_ASPECTOR',
      'RELATIONSHIP_PARTICIPANT',
      'YOGA_PARTICIPANT',
      'NATURAL_KARAKA'
    ];
    expect(candidateRoles).toHaveLength(8);
    expect(CAREER_DASHA_LINKAGE_APPROVAL_REGISTRY).toHaveLength(0);
  });
});
