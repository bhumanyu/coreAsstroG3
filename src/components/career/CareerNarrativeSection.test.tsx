import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import i18n from '../../i18n/i18n';
import { CareerNarrativeSection, renderCareerNarrativeClaim } from './CareerNarrativeSection';
import type { CareerNarrativeClaim, CareerNarrativeProjection } from '../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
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
