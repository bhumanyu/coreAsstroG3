import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerNarrativeSection, CareerNarrativeFactors, renderCareerNarrativeClaim } from './CareerNarrativeSection';
import type { CareerNarrativeClaim, CareerNarrativeProjection } from '../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
import { careerNarrativeReasonKey, type CareerNarrativeReasonParams } from '../../domain/career/careerFinalSynthesis/careerNarrativeReasons';
import { Planet } from '../../types';

const references = { evidenceIdentityIds: ['natal-id'], evidenceOccurrenceIds: ['natal-occurrence'], ruleIds: ['natal-rule'] } as const;
const projection: CareerNarrativeProjection = { version: 'CAREER-NARRATIVE-v1', groups: [], coverage: [], claims: [
  { ...references, claimId: 'C11:NATAL', reasonCode: 'C11_NATAL_ASSESSMENT', claimType: 'QUALIFIED_CONCLUSION', templateKey: 'natal',
    status: 'READY', templateParams: { direction: 'SUPPORT', strength: 'STRONG' }, assessmentRefs: ['C11:NATAL'] },
  { ...references, claimId: 'C11:INTEGRATED', reasonCode: 'C11_INTEGRATED_ASSESSMENT', claimType: 'QUALIFIED_CONCLUSION', templateKey: 'integrated',
    status: 'READY', templateParams: { status: 'MIXED', direction: 'MIXED', strength: 'MODERATE', confidence: 'MEDIUM' }, assessmentRefs: ['C11:INTEGRATED'] },
  { ...references, claimId: 'COVERAGE:DASHA', reasonCode: 'INCOMPLETE_ASSESSMENT', claimType: 'LIMITATION', templateKey: 'limitation',
    status: 'READY', templateParams: { scope: 'DASHA', state: 'PARTIALLY_QUALIFIED' }, assessmentRefs: ['COVERAGE:DASHA'] },
  { ...references, claimId: 'RULE:natal', reasonCode: 'CANONICAL_RULE_INDICATION', claimType: 'TRADITIONAL_INTERPRETATION', templateKey: 'traditional',
    status: 'READY', templateParams: { scope: 'C4_C7', direction: 'SUPPORT' }, assessmentRefs: ['SEMANTIC_GROUP:natal'] },
  { evidenceIdentityIds: [], evidenceOccurrenceIds: [], ruleIds: [], claimId: 'D10:FACT:SATURN', reasonCode: 'D10_VALIDATED_PLACEMENT',
    claimType: 'CHART_FACT', templateKey: 'chartFact', status: 'READY', templateParams: { planet: Planet.SATURN, house: 11 },
    assessmentRefs: ['D10_CHART_FACT:PLANET:'+Planet.SATURN, 'D10_CHART_FACT:HOUSE:11'] }
] };

describe('FIX-09F shared narrative rendering', () => {
  it.each(['en', 'hi'])('keeps conclusion and limitation sentences identical across all three views (%s)', async language => {
    await i18n.changeLanguage(language);
    const { container, rerender } = render(<CareerNarrativeSection projection={projection} mode="INSIGHTS" />);
    const visible = () => [...container.querySelectorAll('[data-career-claim-id]')].map(node => [
      node.getAttribute('data-career-claim-id'), node.querySelector('p')?.textContent
    ]);
    const compact = visible();
    expect(compact.map(row => row[0])).toEqual(['C11:NATAL','C11:INTEGRATED','COVERAGE:DASHA']);
    rerender(<CareerNarrativeSection projection={projection} mode="FINDINGS" />);
    const findings = visible();
    expect(findings.slice(0, compact.length)).toEqual(compact);
    expect(findings).toHaveLength(5);
    rerender(<CareerNarrativeSection projection={projection} mode="TECHNICAL" />);
    expect(visible()).toEqual(findings);
    expect(container.textContent).toContain('natal-occurrence');
    expect(container.textContent).toContain('natal-rule');
    await i18n.changeLanguage('en');
  });

  it('degrades malformed persisted claims to the complete unavailable sentence', () => {
    const corrupt = { ...projection.claims[0], templateParams: { direction: 'SUPPORT' } } as CareerNarrativeClaim;
    expect(renderCareerNarrativeClaim(corrupt, i18n.getFixedT('en', 'career'))).toBe(i18n.getFixedT('en','career')('narrative.unavailable'));
  });
});

describe('FIX-09 review: reason-specific explanatory factors', () => {
  const makeReason = (identityId: string, planet: Planet, house: number): Extract<CareerNarrativeClaim, { templateKey: 'reason'; status: 'READY' }> => {
    const templateParams: CareerNarrativeReasonParams = { family: 'NATAL_RELATIONSHIP', scope: 'C4_C7', direction: 'SUPPORT',
      identityId, ruleIds: ['relationship-rule'], relationshipType: 'LORD_CONJUNCTION',
      participants: [{ house, planet, role: 'PRIMARY_LORD' }, { house: 10, planet: Planet.SATURN, role: 'SUPPORTING_LORD' }] };
    return { claimId: 'RULE:'+careerNarrativeReasonKey(templateParams), reasonCode: 'CANONICAL_RULE_INDICATION',
      templateKey: 'reason', claimType: 'TRADITIONAL_INTERPRETATION', status: 'READY', templateParams,
      evidenceIdentityIds: [identityId], evidenceOccurrenceIds: [identityId+'-a', identityId+'-b'],
      ruleIds: templateParams.ruleIds, assessmentRefs: ['SEMANTIC_GROUP:'+identityId] };
  };
  const claims = [
    makeReason('rel-1', Planet.JUPITER, 2),
    makeReason('rel-2', Planet.MERCURY, 5),
    makeReason('rel-3', Planet.VENUS, 9)
  ];
  it.each(['en', 'hi'])('renders all three distinct supportive C4_C7 relationships, not the summary (%s)', async language => {
    await i18n.changeLanguage(language);
    const { container } = render(<CareerNarrativeFactors projection={{ ...projection, claims: [...claims, projection.claims[3]] }}
      direction="SUPPORT" empty="No factors" />);
    const findings = [...container.querySelectorAll('details > ul > li')].map(li => li.textContent);
    expect(findings).toHaveLength(3);
    expect(new Set(findings).size).toBe(3);
    expect(findings.every(text => text && !text.includes('narrative.'))).toBe(true);
    expect(findings[0]).toContain(i18n.getFixedT(language, 'career')('narrative.labels.planet.JUPITER'));
    await i18n.changeLanguage('en');
  });

  it('renders every claim for every semantic member in an expanded theme', () => {
    const first = makeReason('rel-a', Planet.JUPITER, 2);
    const second = makeReason('rel-a', Planet.MERCURY, 5);
    const third = makeReason('rel-b', Planet.VENUS, 9);
    const fourth = makeReason('rel-b', Planet.SATURN, 10);
    const { getByText } = render(<CareerNarrativeFactors
      projection={{ ...projection, claims: [first, second, third, fourth] }}
      direction="SUPPORT"
      empty="No factors"
      themes={[{
        theme: 'RELATIONSHIP',
        supporting: [
          { key: 'a', evidenceIds: ['rel-a'], occurrenceIds: ['rel-a-a'], occurrenceCount: 1, claims: [first, second] },
          { key: 'b', evidenceIds: ['rel-b'], occurrenceIds: ['rel-b-a'], occurrenceCount: 1, claims: [third, fourth] }
        ],
        counter: [],
        evidenceIds: ['rel-a', 'rel-b']
      }]}
    />);
    const statements = [first, second, third, fourth].map(claim => renderCareerNarrativeClaim(claim, i18n.getFixedT('en', 'career')));
    statements.forEach(statement => expect(getByText(statement)).toBeInTheDocument());
  });

  it('fails closed for invalid family, relationship, participant, role, house, lineage and unknown template', () => {
    const t = i18n.getFixedT('en', 'career');
    const claim = claims[0];
    if (claim.templateKey !== 'reason' || claim.status !== 'READY' || claim.templateParams.family !== 'NATAL_RELATIONSHIP') throw new Error('Invalid test fixture');
    const params = claim.templateParams;
    const invalid = [
      { ...claim, templateParams: { ...params, family: 'UNKNOWN' } },
      { ...claim, templateParams: { ...params, relationshipType: 'INVENTED' } },
      { ...claim, templateParams: { ...params, participants: [{ house: 19, planet: Planet.JUPITER }, params.participants[1]] } },
      { ...claim, templateParams: { ...params, participants: [{ house: 2, planet: 'INVENTED' }, params.participants[1]] } },
      { ...claim, templateParams: { ...params, participants: [{ house: 2, role: 'INVENTED' }, params.participants[1]] } },
      { ...claim, evidenceIdentityIds: ['other-id'] },
      { ...claim, ruleIds: ['other-rule'] },
      { ...claim, templateKey: 'UNKNOWN' }
    ];
    for (const corrupt of invalid) expect(renderCareerNarrativeClaim(corrupt as CareerNarrativeClaim, t)).toBe(t('narrative.unavailable'));
  });

  it('labels D10 placement references as non-canonical and rejects fabricated occurrence/rule references', () => {
    const t = i18n.getFixedT('en', 'career');
    const fact = projection.claims[4];
    expect(fact.evidenceIdentityIds).toEqual([]);
    expect(fact.evidenceOccurrenceIds).toEqual([]);
    expect(fact.ruleIds).toEqual([]);
    const { container } = render(<CareerNarrativeSection projection={{ ...projection, claims: [fact] }} mode="TECHNICAL" />);
    expect(container.textContent).toContain(t('narrative.chartFactAssessmentRefs'));
    expect(container.textContent).toContain('D10_CHART_FACT:PLANET:SATURN');
    expect(renderCareerNarrativeClaim({ ...fact, evidenceOccurrenceIds: [fact.assessmentRefs[0]] }, t)).toBe(t('narrative.unavailable'));
    expect(renderCareerNarrativeClaim({ ...fact, evidenceIdentityIds: [fact.assessmentRefs[0]], ruleIds: [fact.assessmentRefs[1]] }, t)).toBe(t('narrative.unavailable'));
  });
});
