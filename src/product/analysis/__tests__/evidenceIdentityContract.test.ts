import { describe, it, expect } from 'vitest';
import { selectCareerViewModel } from '../careerViewModel';
import { selectAllEvidence, selectEvidenceById } from '../productAnalysisSelectors';
import { createProductAnalysis } from './testHelpers';
import type { ProductEvidence } from '../productAnalysisTypes';

/**
 * F-02 — ProductEvidence identity contract regression tests.
 *
 * Contract (see docs/product/CAREER-EXPERIENCE-REMEDIATION-PLAN.md,
 * "Evidence identity contract"):
 *
 * - `ProductEvidence.id` is the SOURCE RECORD identity projected from
 *   `DomainEvidence.id` (an occurrence-level source record id produced by the
 *   domain interpreters). It is NOT the canonical reasoning `identityKey`
 *   (provenance/ruleId + subject/object) and NOT the P4
 *   `evidenceIdentityKeys`/`occurrenceIds` pair, which the product DTO does
 *   not carry on `ProductEvidence`.
 * - `derivedFromIds` carries upstream/provenance record ids.
 * - `ruleId` identifies the producing rule; `direction` (SUPPORT/CHALLENGE/…)
 *   and `role` (PRIMARY/MODIFIER/…) are orthogonal classification axes.
 * - The view-model dedup (`Map` keyed by `id`, first-wins) treats `id` as a
 *   projection key: two records sharing `id` are the SAME source record
 *   re-projected and the later occurrence is suppressed. Records with
 *   distinct `id`s are identity-distinct occurrences and are always
 *   preserved, even when their content is identical.
 */
describe('F-02 ProductEvidence identity contract', () => {
  const base = createProductAnalysis();

  const baseEvidence = (overrides: Partial<ProductEvidence>): ProductEvidence => ({
    id: 'ev_shared',
    title: 'Shared record',
    statement: 'Statement.',
    direction: 'SUPPORT',
    role: 'PRIMARY',
    source: 'CAREER_ENGINE',
    ruleId: 'RULE_A',
    ...overrides
  });

  const withCareerEvidence = (evidence: readonly ProductEvidence[]) =>
    createProductAnalysis({ career: { ...base.career, evidence: [...evidence] } });

  it('suppresses a later record that reuses the same id but differs in direction and role', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_dup', direction: 'SUPPORT', role: 'PRIMARY', ruleId: 'RULE_A' }),
      baseEvidence({ id: 'ev_dup', direction: 'CHALLENGE', role: 'MODIFIER', ruleId: 'RULE_B' })
    ]);

    const vm = selectCareerViewModel(analysis);

    // Occurrence-unique id: the second projection of the same source record
    // is suppressed; the first occurrence wins deterministically.
    expect(vm.evidence).toHaveLength(1);
    expect(vm.evidence[0].id).toBe('ev_dup');
    expect(vm.evidence[0].direction).toBe('SUPPORT');
    expect(vm.evidence[0].role).toBe('PRIMARY');
    expect(vm.evidence[0].ruleId).toBe('RULE_A');

    // Counts are computed over the deduplicated projection, not raw input.
    expect(vm.conclusion.supportingEvidenceCount).toBe(1);
    expect(vm.conclusion.challengingEvidenceCount).toBe(0);
    expect(vm.conclusion.primaryEvidenceCount).toBe(1);
  });

  it('preserves identity-distinct records even when content is identical', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_a', direction: 'SUPPORT', role: 'PRIMARY' }),
      baseEvidence({ id: 'ev_b', direction: 'SUPPORT', role: 'PRIMARY' })
    ]);

    const vm = selectCareerViewModel(analysis);

    expect(vm.evidence.map(e => e.id)).toEqual(['ev_a', 'ev_b']);
    expect(vm.conclusion.supportingEvidenceCount).toBe(2);
  });

  it('keeps first-wins order stable; order is significant and producers must emit each record once', () => {
    const challengingFirst = withCareerEvidence([
      baseEvidence({ id: 'ev_dup', direction: 'CHALLENGE', role: 'MODIFIER' }),
      baseEvidence({ id: 'ev_dup', direction: 'SUPPORT', role: 'PRIMARY' })
    ]);
    const supportingFirst = withCareerEvidence([
      baseEvidence({ id: 'ev_dup', direction: 'SUPPORT', role: 'PRIMARY' }),
      baseEvidence({ id: 'ev_dup', direction: 'CHALLENGE', role: 'MODIFIER' })
    ]);

    const a = selectCareerViewModel(challengingFirst);
    const b = selectCareerViewModel(supportingFirst);

    // Documented contract: first occurrence wins.
    expect(a.evidence[0].direction).toBe('CHALLENGE');
    expect(b.evidence[0].direction).toBe('SUPPORT');
  });

  it('passes id, direction, role, ruleId and derivedFromIds through buildUserFacingEvidence unchanged', () => {
    const analysis = withCareerEvidence([
      baseEvidence({
        id: 'ev_contract',
        direction: 'MIXED',
        role: 'CONFLICTING',
        ruleId: 'RULE_CONTRACT',
        derivedFromIds: ['src_1', 'src_2']
      })
    ]);

    const vm = selectCareerViewModel(analysis);
    const item = vm.evidence[0];

    expect(item.id).toBe('ev_contract');
    expect(item.direction).toBe('MIXED');
    expect(item.role).toBe('CONFLICTING');
    expect(item.ruleId).toBe('RULE_CONTRACT');
    expect(item.derivedFromIds).toEqual(['src_1', 'src_2']);
    expect(item.technical.id).toBe('ev_contract');
  });

  it('selectAllEvidence applies the same first-wins id dedup across career and wealth', () => {
    const shared: ProductEvidence = baseEvidence({ id: 'ev_cross_domain', direction: 'SUPPORT' });
    const analysis = createProductAnalysis({
      career: { ...base.career, evidence: [shared] },
      wealth: {
        ...base.wealth,
        evidence: [
          { ...shared, direction: 'CHALLENGE' as const, source: 'WEALTH_ENGINE' }
        ]
      }
    });

    const all = selectAllEvidence(analysis);
    expect(all.filter(e => e.id === 'ev_cross_domain')).toHaveLength(1);
    expect(selectEvidenceById(analysis, 'ev_cross_domain')?.direction).toBe('SUPPORT');
  });
});
