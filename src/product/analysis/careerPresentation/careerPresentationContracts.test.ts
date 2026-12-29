import { describe, expect, it } from 'vitest';
import { createInstance } from 'i18next';
import { resources } from '../../../i18n/resources';
import { CAREER_STATUS_LABEL_KEYS, careerStatusLabel, type EnumLabelFamily } from './careerStatusLabels';
import { careerFallback } from './careerFallback';
import { careerDateFormat } from './careerDateFormat';
import { careerCandidateLabels } from './careerCandidateLabels';
import { careerConflictNotices, careerEvidenceThemes } from './careerEvidenceThemes';
import { careerNarrativeReasonKey, type CareerNarrativeReasonParams } from '../../../domain/career/careerFinalSynthesis/careerNarrativeReasons';
import type { CareerNarrativeClaim, CareerNarrativeProjection } from '../../../domain/career/careerFinalSynthesis/careerNarrativeProjection';
import { Planet } from '../../../types';
import { careerHierarchyPresentation } from './careerHierarchyPresentation';
import { CAREER_THEME_PRESENTATION_STRING_FIELDS, collectStringLeaves } from '../__tests__/careerLocaleFieldInventory';

function reason(params: CareerNarrativeReasonParams, occurrence: string): CareerNarrativeClaim {
  return { claimId: 'RULE:' + careerNarrativeReasonKey(params), templateKey: 'reason', claimType: 'TRADITIONAL_INTERPRETATION',
    status: 'READY', reasonCode: 'CANONICAL_RULE_INDICATION', templateParams: params,
    evidenceIdentityIds: [params.identityId], evidenceOccurrenceIds: [occurrence], ruleIds: params.ruleIds,
    assessmentRefs: ['SEMANTIC_GROUP:' + params.identityId] };
}
const projected = (claims: readonly CareerNarrativeClaim[]): CareerNarrativeProjection => ({ version: 'CAREER-NARRATIVE-v1', claims, groups: [], coverage: [] });
const relationship = (identityId: string, house: number, direction: 'SUPPORT' | 'CHALLENGE' = 'SUPPORT'): CareerNarrativeReasonParams =>
  ({ family: 'NATAL_RELATIONSHIP', scope: 'C4_C7', direction, identityId, ruleIds: ['RELATIONSHIP_RULE'], relationshipType: 'LORD_IN_HOUSE',
    participants: [{ house: 10, planet: Planet.JUPITER, placementHouse: 11 }, { house }] });
const english = async () => {
  const i18n = createInstance();
  await i18n.init({ resources: structuredClone(resources), lng: 'en', fallbackLng: false, interpolation: { escapeValue: false } });
  return i18n;
};

describe('FIX-10 presentation contracts', () => {
  it('renders the typed enum registry in both locales and never exposes an unknown token', async () => {
    const i18n = await english();
    for (const locale of ['en', 'hi']) {
      const t = i18n.getFixedT(locale, 'enums');
      for (const [family, values] of Object.entries(CAREER_STATUS_LABEL_KEYS)) {
        for (const [value, path] of Object.entries(values)) {
          const rendered = careerStatusLabel(t, family as EnumLabelFamily, value);
          expect(rendered, path).not.toBe(path);
          expect(rendered.trim(), path).not.toBe('');
          expect(i18n.exists(path, { ns: 'enums', lng: locale }), path).toBe(true);
          expect(rendered, path).toBe(t(path));
        }
      }
      expect(careerStatusLabel(t, 'professionFamily', 'INVENTED_ENUM')).toBe(i18n.getFixedT(locale,'career')('presentation.unavailable'));
      const candidate = careerCandidateLabels(t, i18n.getFixedT(locale,'career'), 'CANDIDATE');
      const qualified = careerCandidateLabels(t, i18n.getFixedT(locale,'career'), 'QUALIFIED');
      expect(candidate.label).not.toBe(qualified.label);
      expect(candidate.explanation).not.toBe(qualified.explanation);
    }
  });
  it('uses English for a missing Hindi translation, then structured unavailable for unknown keys', async () => {
    const i18n = await english();
    await i18n.changeLanguage('hi');
    i18n.removeResourceBundle('hi','career');
    i18n.addResourceBundle('hi','career',{ presentation: { unavailable: 'उपलब्ध नहीं' } });
    const t = i18n.getFixedT('hi','career');
    expect(careerFallback(t, 'career', 'presentation.members', { count: 3 }, i18n)).toBe('3 distinct findings');
    expect(careerFallback(t, 'career', 'presentation.INVALID', {}, i18n)).toBe('उपलब्ध नहीं');
    expect(careerFallback(t, 'career', 'presentation.members', {}, i18n)).toBe('उपलब्ध नहीं');
  });
  it('formats zoned instants, calendar dates and invalid timestamps without raw ISO leaks', () => {
    expect(careerDateFormat('2026-12-29T10:15:00Z', 'en')).toMatch(/Dec 29, 2026.*UTC/);
    expect(careerDateFormat('2026-12-29T10:15:00Z', 'en', 'Asia/Kolkata')).toContain('Asia/Kolkata');
    expect(careerDateFormat('2026-12-29', 'en')).toBe('Dec 29, 2026');
    expect(careerDateFormat('2026-12-29T10:15:00', 'en')).toBe('Unavailable');
    expect(careerDateFormat('invalid', 'en')).toBe('Unavailable');
  });
  it('unions semantic duplicates, separates counter evidence and retains exact occurrences', () => {
    const claims = [reason(relationship('identity-a', 11), 'row-b'), reason(relationship('identity-a', 11), 'row-a'),
      reason(relationship('identity-b', 6), 'row-c'), reason(relationship('identity-c', 6,'CHALLENGE'), 'row-d')];
    const themes = careerEvidenceThemes(projected(claims));
    expect(themes).toEqual(careerEvidenceThemes(projected([...claims].reverse())));
    expect(themes).toHaveLength(1);
    expect(themes[0].supporting).toHaveLength(2);
    expect(themes[0].counter).toHaveLength(1);
    expect(themes[0].supporting.find(item => item.evidenceIds.includes('identity-a'))?.occurrenceIds).toEqual(['row-a','row-b']);
    expect(themes[0].evidenceIds).toEqual(['identity-a','identity-b','identity-c']);
    const paths = new Set<string>();
    const { supporting, counter, ...base } = themes[0];
    collectStringLeaves({ ...base, supporting: supporting.map(({ claims, ...row }) => row),
      counter: counter.map(({ claims, ...row }) => row) }, '', paths);
    expect([...paths].sort()).toEqual(Object.keys(CAREER_THEME_PRESENTATION_STRING_FIELDS).sort());
  });
  it('keeps four D10 assessment axes distinct inside one disclosure and counts repeated conflict groups', () => {
    const assessments = ['DIRECTION','EFFECT','STRENGTH','QUALIFICATION'] as const;
    const rows = assessments.map(assessment => reason({ family: 'D10_ASSESSMENT', scope: 'C10', direction: 'CHALLENGE',
      identityId: 'D10:' + assessment, ruleIds: ['C10_D10_' + assessment + '_RESOLUTION'], assessment }, assessment));
    const groups = careerEvidenceThemes(projected(rows));
    expect(groups).toHaveLength(1);
    expect(groups[0].counter).toHaveLength(4);
    const conflicts: CareerNarrativeClaim[] = ['a','b','c'].map(id => ({ claimId: id, templateKey: 'conflict', claimType: 'LIMITATION',
      status: 'READY', templateParams: { scope: 'C4_C7' }, reasonCode: 'CONFLICT', ruleIds: [], evidenceIdentityIds: [id],
      evidenceOccurrenceIds: [id], assessmentRefs: ['SEMANTIC_GROUP:' + id] }));
    expect(careerConflictNotices(conflicts)).toEqual([{ key: JSON.stringify(['conflict','CONFLICT','C4_C7']), count: 3, members: conflicts }]);
  });
  it('retains explicit hierarchy limitation independently of available period rows', async () => {
    const i18n = await english();
    const result = careerHierarchyPresentation(i18n.getFixedT('en','career'), { resolutionStatus: 'UNKNOWN', overallEffect: null, overallDirection: 'UNAVAILABLE', statement: 'Unresolved hierarchy',
      diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED'] }, [{ level: 'MD', planet: 'JUPITER' }, { level: 'AD', planet: 'MARS' }]);
    expect(result.levels).toContain('Mahadasha');
    expect(result.levels).toContain('Pratyantardasha');
    expect(result.reason).toContain('No approved rule');
  });

  it('never exposes untranslated Hindi producer rationale', async () => {
    const i18n = await english();
    await i18n.changeLanguage('hi');
    const result = careerHierarchyPresentation(i18n.getFixedT('hi','career'), {
      resolutionStatus: 'UNKNOWN', overallEffect: null, overallDirection: 'UNAVAILABLE',
      statement: 'Unresolved hierarchy', rationale: 'English producer rationale.',
      diagnosticCodes: ['DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED']
    }, [{ level: 'MD', planet: 'JUPITER' }], i18n);
    expect(result.reason).not.toContain('English producer rationale');
    expect(result.reason).toContain(i18n.getFixedT('hi','career')('ui.dasha.hierarchyReasons.DASHA_HIERARCHY_COMBINATION_NOT_ASSESSED'));
  });
});
