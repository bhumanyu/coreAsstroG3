import { describe, it, expect } from 'vitest';
import {
  CAREER_EVIDENCE_IDENTITY_CONFLICT,
  collectCareerEvidenceIdentityDiagnostics,
  selectCareerViewModel
} from '../careerViewModel';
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

  const identityConflict = (
    evidenceId: string,
    conflictingFields: readonly ('ruleId' | 'direction' | 'role')[]
  ) => ({
    code: CAREER_EVIDENCE_IDENTITY_CONFLICT,
    evidenceId,
    conflictingFields
  });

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

    // F-02A: disagreeing identity fields on a shared id are a producer
    // contract violation and are diagnosed; suppression still applies.
    expect(vm.evidenceDiagnostics).toEqual([
      identityConflict('ev_dup', ['ruleId', 'direction', 'role'])
    ]);
  });

  it('F-02A: emits CAREER_EVIDENCE_IDENTITY_CONFLICT for same-id duplicates with a conflicting ruleId', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_rule_conflict', ruleId: 'RULE_A', direction: 'SUPPORT', role: 'PRIMARY' }),
      baseEvidence({ id: 'ev_rule_conflict', ruleId: 'RULE_B', direction: 'SUPPORT', role: 'PRIMARY' })
    ]);

    const vm = selectCareerViewModel(analysis);

    expect(vm.evidenceDiagnostics).toEqual([
      identityConflict('ev_rule_conflict', ['ruleId'])
    ]);
    // First-wins suppression is unchanged by the diagnostic.
    expect(vm.evidence).toHaveLength(1);
    expect(vm.evidence[0].ruleId).toBe('RULE_A');
  });

  it('F-02A: suppresses identical-identity-field duplicates silently with no diagnostic', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_identical', title: 'First projection', statement: 'First statement.' }),
      baseEvidence({ id: 'ev_identical', title: 'Second projection', statement: 'Second statement.' })
    ]);

    const vm = selectCareerViewModel(analysis);

    expect(vm.evidence).toHaveLength(1);
    expect(vm.evidence[0].title).toBeTruthy();
    expect(vm.evidenceDiagnostics).toEqual([]);
  });

  it('F-02A: differing derivedFromIds are provenance, not identity — suppressed silently', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_provenance', derivedFromIds: ['src_a'] }),
      baseEvidence({ id: 'ev_provenance', derivedFromIds: ['src_b', 'src_c'] })
    ]);

    const vm = selectCareerViewModel(analysis);

    expect(vm.evidence).toHaveLength(1);
    expect(vm.evidenceDiagnostics).toEqual([]);
  });

  it('F-02A: emits one diagnostic per conflicting id group and none for clean groups', () => {
    const analysis = withCareerEvidence([
      baseEvidence({ id: 'ev_conflict_a', ruleId: 'RULE_A' }),
      baseEvidence({ id: 'ev_conflict_a', ruleId: 'RULE_B' }),
      baseEvidence({ id: 'ev_conflict_b', direction: 'SUPPORT', role: 'PRIMARY' }),
      baseEvidence({ id: 'ev_conflict_b', direction: 'CHALLENGE', role: 'PRIMARY' }),
      baseEvidence({ id: 'ev_clean', ruleId: 'RULE_C' }),
      baseEvidence({ id: 'ev_clean', ruleId: 'RULE_C' })
    ]);

    const vm = selectCareerViewModel(analysis);

    expect(vm.evidenceDiagnostics).toEqual([
      identityConflict('ev_conflict_a', ['ruleId']),
      identityConflict('ev_conflict_b', ['direction'])
    ]);
    expect(vm.evidence.map(e => e.id)).toEqual(['ev_conflict_a', 'ev_conflict_b', 'ev_clean']);
  });

  it('F-02A: collectCareerEvidenceIdentityDiagnostics is a pure pre-dedup pass over raw input', () => {
    const raw: readonly ProductEvidence[] = [
      baseEvidence({ id: 'ev_raw', ruleId: 'RULE_A' }),
      baseEvidence({ id: 'ev_raw', ruleId: 'RULE_B' })
    ];

    expect(collectCareerEvidenceIdentityDiagnostics(raw)).toEqual([
      identityConflict('ev_raw', ['ruleId'])
    ]);
    expect(collectCareerEvidenceIdentityDiagnostics(raw.slice(0, 1))).toEqual([]);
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

  it('F-02A: career evidenceDiagnostics stay scoped to career.evidence while selectAllEvidence keeps cross-domain parity', () => {
    const conflictA = baseEvidence({ id: 'ev_scoped', ruleId: 'RULE_A', direction: 'SUPPORT' });
    const conflictB = baseEvidence({ id: 'ev_scoped', ruleId: 'RULE_B', direction: 'SUPPORT' });
    const analysis = createProductAnalysis({
      career: { ...base.career, evidence: [conflictA, conflictB] },
      wealth: {
        ...base.wealth,
        evidence: [{ ...conflictA, source: 'WEALTH_ENGINE' }]
      }
    });

    const vm = selectCareerViewModel(analysis);
    // The conflict lives inside career.evidence, so the view model diagnoses it.
    expect(vm.evidenceDiagnostics).toEqual([
      identityConflict('ev_scoped', ['ruleId'])
    ]);
    expect(vm.evidence).toHaveLength(1);

    // Cross-domain dedup is unaffected: first occurrence (career) wins.
    const all = selectAllEvidence(analysis);
    expect(all.filter(e => e.id === 'ev_scoped')).toHaveLength(1);
    expect(all.find(e => e.id === 'ev_scoped')?.source).toBe('CAREER_ENGINE');
  });
});
