import { describe, expect, it } from 'vitest';
import type { ExplanationContext, ExplanationFinding, ExplanationRelationship } from '../../src/ai/types/explanationContextTypes';
import { AI02_MAX_CLAIMS, type Ai02Claim, type Ai02ClaimSubmission } from '../../src/ai/validation/ai02ClaimTypes';
import { relationshipTargetId } from '../../src/ai/validation/validateAi02Claims';
import { buildClaimCatalog } from '../src/ai/claimCatalog';

const evidence = (id: string, ruleId = 'RULE-1', statement = 'Synthetic evidence'): ExplanationFinding => ({
  id: `finding:evidence:${id}`, kind: 'EVIDENCE', owner: 'CAREER',
  evidence: {
    id, source: 'CAREER', ruleId, effect: 'SUPPORT', strength: 'STRONG',
    priority: 'PRIMARY', statement,
  },
});
const assessment = (id = 'finding:assessment:CAREER:domain'): ExplanationFinding => ({
  id: id as `finding:assessment:${string}`, kind: 'ASSESSMENT',
  owner: 'CAREER', assessmentStatus: 'EVALUATED', statement: 'Synthetic assessment',
});
const edge = (source = 'finding:evidence:E1', target = 'finding:assessment:CAREER:domain'): ExplanationRelationship => ({
  sourceFindingId: source as `finding:evidence:${string}`,
  targetFindingId: target as `finding:assessment:${string}`,
  type: 'SUPPORTS', evidenceId: source.slice('finding:evidence:'.length),
});
const graph = (overrides: Partial<ExplanationContext> = {}): ExplanationContext => ({
  schemaVersion: 'AI-01-v1', task: 'CAREER_ANALYSIS',
  ruleVersion: 'synthetic-rule', interpretationPolicyVersion: 'synthetic-policy',
  canonicalConclusion: { sourceModule: 'C11', finalStatus: 'SUPPORTED', statement: 'Synthetic canonical' },
  findings: [assessment(), evidence('E1')],
  relationships: [edge()],
  rules: [{ ruleId: 'RULE-1', findingIds: ['finding:evidence:E1'] }],
  constraints: {
    authoritative: true, allowProviderAddedFindings: false,
    allowProviderAddedRelationships: false, allowPredictionsOrRecommendations: false,
  }, diagnostics: [], ...overrides,
} as ExplanationContext);
const parsed = (input: string) => JSON.parse(input) as { task: string; choices: { id: string; kind: Ai02Claim['kind']; text: string }[] };
const submission = (...claims: { kind: Ai02Claim['kind']; targetId: string }[]): Ai02ClaimSubmission => ({
  schemaVersion: 'AI-02-v1',
  claims: claims.map((c, i) => ({ ...c, claimId: 'provider-controlled-' + i } as Ai02Claim)),
});
const findAlias = (input: string, kind: Ai02Claim['kind'], text?: string): string => {
  const choices = parsed(input).choices.filter(c => c.kind === kind && (!text || c.text.includes(text)));
  expect(choices.length).toBeGreaterThan(0);
  return choices[0].id;
};

describe('DES-02C3 typed catalog admission and translation', () => {
  it('constructs canonical, assessment, evidence, relationship and rule choices', () => {
    const result = buildClaimCatalog(graph());
    expect(result.completeness).toBe('COMPLETE');
    expect(result.omissions).toEqual([]);
    expect(result.omitted).toBe(0);
    expect(parsed(result.input).choices.map(c => c.kind)).toEqual([
      'CANONICAL', 'FINDING', 'FINDING', 'RELATIONSHIP', 'RULE',
    ]);
    expect(result.bytes).toBe(Buffer.byteLength(result.input, 'utf8'));
  });

  it.each([2048, 2049])('enforces statement UTF-8 limit at %i bytes', length => {
    const result = buildClaimCatalog(graph({
      canonicalConclusion: { sourceModule: 'C11', finalStatus: 'SUPPORTED', statement: 'x'.repeat(length) },
    } as Partial<ExplanationContext>));
    expect(result.canonicalOmitted).toBe(length > 2048);
    expect(result.completeness).toBe(length > 2048 ? 'INSUFFICIENT' : 'COMPLETE');
    if (length > 2048) expect(result.omissions[0].reason).toBe('STATEMENT_BYTE_LIMIT');
  });

  it('counts multibyte UTF-8 bytes, not JavaScript string length', () => {
    const tooLong = buildClaimCatalog(graph({
      canonicalConclusion: { sourceModule: 'C11', finalStatus: 'SUPPORTED', statement: 'é'.repeat(1025) },
    } as Partial<ExplanationContext>));
    expect(tooLong.omissions[0].reason).toBe('STATEMENT_BYTE_LIMIT');
    const exact = buildClaimCatalog(graph({
      canonicalConclusion: { sourceModule: 'C11', finalStatus: 'SUPPORTED', statement: 'é'.repeat(1024) },
    } as Partial<ExplanationContext>));
    expect(exact.canonicalOmitted).toBe(false);
    expect(exact.bytes).toBe(Buffer.byteLength(exact.input));
  });

  it('enforces the exact serialized byte budget at boundary and boundary minus one', () => {
    const source = graph({ findings: [], relationships: [], rules: [] });
    const full = buildClaimCatalog(source);
    const accepted = buildClaimCatalog(source, { capacity: { maxBytes: full.bytes } });
    const rejected = buildClaimCatalog(source, { capacity: { maxBytes: full.bytes - 1 } });
    expect(accepted.completeness).toBe('COMPLETE');
    expect(accepted.bytes).toBe(full.bytes);
    expect(rejected.canonicalOmitted).toBe(true);
    expect(rejected.completeness).toBe('INSUFFICIENT');
    expect(rejected.omissions[0].reason).toBe('CATALOG_BYTE_LIMIT');
  });

  it('enforces the production 12 KiB serialized boundary at 12287, 12288 and 12289 bytes', () => {
    const make = (variable: number) => graph({
      findings: [
        ...Array.from({ length: 7 }, (_, i) => evidence('FIXED-' + i, '', 'x'.repeat(1600))),
        evidence('VARIABLE', '', 'x'.repeat(variable)),
      ],
      relationships: [], rules: [],
    });
    const first = buildClaimCatalog(make(1), { capacity: { maxBytes: 100000 } });
    const exactLength = 1 + (12 * 1024 - first.bytes);
    expect(exactLength).toBeGreaterThan(0);
    expect(exactLength).toBeLessThanOrEqual(2048);
    const exact = buildClaimCatalog(make(exactLength), { capacity: { maxBytes: 12 * 1024 } });
    expect(exact.bytes).toBe(12 * 1024);
    expect(exact.completeness).toBe('COMPLETE');
    const over = buildClaimCatalog(make(exactLength + 1), { capacity: { maxBytes: 12 * 1024 } });
    expect(over.omissions).toContainEqual(expect.objectContaining({
      kind: 'FINDING', reason: 'CATALOG_BYTE_LIMIT',
    }));
    expect(over.bytes).toBeLessThan(12 * 1024);
    const under = buildClaimCatalog(make(exactLength - 1), { capacity: { maxBytes: 12 * 1024 } });
    expect(under.bytes).toBe(12 * 1024 - 1);
    const overUnbounded = buildClaimCatalog(make(exactLength + 1), { capacity: { maxBytes: 100000 } });
    expect(overUnbounded.bytes).toBe(12 * 1024 + 1);
  });

  it('rejects a large earlier candidate then admits a later smaller candidate within byte budget', () => {
    const context = graph({
      findings: [
        evidence('A-LARGE', '', 'x'.repeat(1700)),
        evidence('Z-SMALL', '', 'tiny'),
      ], relationships: [], rules: [],
    });
    const smallOnly = buildClaimCatalog(graph({
      findings: [evidence('Z-SMALL', '', 'tiny')], relationships: [], rules: [],
    }));
    const result = buildClaimCatalog(context, {
      capacity: { maxBytes: smallOnly.bytes },
    });
    expect(result.bytes).toBeLessThanOrEqual(12 * 1024);
    expect(result.bytes).toBe(smallOnly.bytes);
    expect(result.omissions).toContainEqual({
      kind: 'FINDING', sourceId: 'finding:evidence:A-LARGE', reason: 'CATALOG_BYTE_LIMIT',
    });
    expect(parsed(result.input).choices.some(c => c.text.includes('tiny'))).toBe(true);
    expect(parsed(result.input).choices.some(c => c.text.includes('x'.repeat(100)))).toBe(false);
    expect(result.completeness).toBe('PARTIAL');
  });

  it('does not promote unrelated findings, inactive conditions or transitive dependencies to mandatory', () => {
    const source = graph({ relationships: [], rules: [] });
    const canonical = buildClaimCatalog(source);
    const canonicalAlias = findAlias(canonical.input, 'CANONICAL');
    const assessmentAlias = findAlias(canonical.input, 'FINDING', 'assessment');
    const evidenceAlias = findAlias(canonical.input, 'FINDING', 'Synthetic evidence');
    const c = { kind: 'CANONICAL' as const, targetId: canonicalAlias };
    const a = { kind: 'FINDING' as const, targetId: assessmentAlias };
    const e = { kind: 'FINDING' as const, targetId: evidenceAlias };
    const catalog = buildClaimCatalog(source, {
      submissionDependencies: [
        { sourceTargetId: 'CANONICAL:conclusion:C11',
          targetTargetId: 'FINDING:finding:assessment:CAREER:domain', category: 'REQUIRED' },
        { sourceTargetId: 'FINDING:finding:assessment:CAREER:domain',
          targetTargetId: 'FINDING:finding:evidence:E1', category: 'REQUIRED' },
        { sourceTargetId: 'CANONICAL:conclusion:C11',
          targetTargetId: 'FINDING:finding:evidence:E1', category: 'CONDITIONAL', condition: 'OFF' },
      ],
    });
    // Only direct dependencies of submitted claims are checked; no automatic
    // expansion of the selection to include the dependency's dependencies.
    expect(() => catalog.translate(submission(c))).toThrow('Required submission dependency');
    expect(() => catalog.translate(submission(c, a))).toThrow('Required submission dependency');
    expect(catalog.translate(submission(c, a, e)).claims).toHaveLength(3);
    const inactive = buildClaimCatalog(source, {
      submissionDependencies: [{
        sourceTargetId: 'CANONICAL:conclusion:C11',
        targetTargetId: 'FINDING:finding:evidence:E1',
        category: 'CONDITIONAL', condition: 'OFF',
      }],
    });
    expect(inactive.completeness).toBe('COMPLETE');
    expect(inactive.translate(submission(c)).claims).toHaveLength(1);
    const unknown = buildClaimCatalog(source, {
      submissionDependencies: [{
        sourceTargetId: 'CANONICAL:conclusion:C11',
        targetTargetId: 'FINDING:finding:evidence:E1', category: 'UNKNOWN',
      }],
    });
    expect(() => unknown.translate(submission(c))).toThrow('Unknown submission dependency');
  });

  it('documents absent metadata as disabled additional checks or explicit rejection', () => {
    const source = graph({ relationships: [], rules: [] });
    const catalog = buildClaimCatalog(source);
    const canonicalAlias = findAlias(catalog.input, 'CANONICAL');
    const onlyCanonical = submission({ kind: 'CANONICAL', targetId: canonicalAlias });
    expect(catalog.translate(onlyCanonical).claims).toHaveLength(1);
    expect(() => buildClaimCatalog(source, {
      missingMetadataPolicy: 'REJECT',
    }).translate(onlyCanonical)).toThrow('Missing submission dependency metadata');
  });

  it('enforces exactly 80 choices and records the 81st once', () => {
    const many = graph({
      findings: Array.from({ length: 80 }, (_, i) => evidence('E' + String(i).padStart(3, '0'), '', 'x')),
      relationships: [], rules: [],
    });
    const result = buildClaimCatalog(many, { capacity: { maxBytes: 200000 } });
    expect(result.size).toBe(80);
    expect(result.omitted).toBe(1);
    expect(result.omissions[0].reason).toBe('CATALOG_CHOICE_LIMIT');
    expect(result.completeness).toBe('PARTIAL');
  });

  it('reports canonical empty, over-limit, byte-limited and AI-02-invalid separately', () => {
    const variants = [
      { statement: ' ', reason: 'EMPTY_STATEMENT' },
      { statement: 'x'.repeat(2049), reason: 'STATEMENT_BYTE_LIMIT' },
    ];
    for (const variant of variants) {
      const result = buildClaimCatalog(graph({
        canonicalConclusion: { sourceModule: 'C11', finalStatus: 'SUPPORTED', statement: variant.statement },
      } as Partial<ExplanationContext>));
      expect(result.canonicalOmitted).toBe(true);
      expect(result.omissions[0].reason).toBe(variant.reason);
      expect(result.completeness).toBe('INSUFFICIENT');
      const findingAlias = findAlias(result.input, 'FINDING');
      expect(() => result.translate(submission({ kind: 'FINDING', targetId: findingAlias })))
        .toThrow('Missing canonical conclusion');
    }
    const invalid = buildClaimCatalog(graph({
      canonicalConclusion: { sourceModule: 'CW-05', finalStatus: 'SUPPORTED', summary: 'Wrong source' },
    } as unknown as Partial<ExplanationContext>));
    expect(invalid.omissions[0].reason).toBe('AI02_VALIDATION_FAILED');
    expect(invalid.completeness).toBe('INSUFFICIENT');
    const absent = buildClaimCatalog(graph({ canonicalConclusion: null }));
    expect(absent.omissions[0].reason).toBe('CANONICAL_UNAVAILABLE_FOR_TASK');
    expect(absent.completeness).toBe('INSUFFICIENT');
  });

  it.each([
    ['SOURCE', 'finding:evidence:ABSENT', 'finding:assessment:CAREER:domain'],
    ['TARGET', 'finding:evidence:E1', 'finding:assessment:CAREER:ABSENT'],
  ] as const)('records missing %s relationship endpoint and no partial relationship', (endpoint, source, target) => {
    const result = buildClaimCatalog(graph({ relationships: [edge(source, target)], rules: [] }));
    expect(result.omissions).toContainEqual({
      kind: 'RELATIONSHIP', sourceId: relationshipTargetId(edge(source, target)),
      reason: 'DEPENDENCY_NOT_ADMITTED', endpoint,
    });
    expect(parsed(result.input).choices.some(c => c.kind === 'RELATIONSHIP')).toBe(false);
    expect(result.completeness).toBe('INSUFFICIENT');
  });

  it('omits rules with unadmitted associated findings, without fabricating partial rule claims', () => {
    const result = buildClaimCatalog(graph({
      rules: [{ ruleId: 'RULE-1', findingIds: ['finding:evidence:E1', 'finding:evidence:MISSING'] }],
    }));
    expect(result.omissions).toContainEqual({
      kind: 'RULE', sourceId: 'RULE-1',
      reason: 'DEPENDENCY_NOT_ADMITTED', endpoint: 'ASSOCIATED_FINDING',
    });
    expect(parsed(result.input).choices.some(c => c.kind === 'RULE')).toBe(false);
  });

  it('reports dependents of AI-02-unclaimable endpoints as validation failures, not dependency loss', () => {
    // SELECTED_PERIOD_ANALYSIS admits only period-referenced EVIDENCE findings;
    // the assessment endpoint can never be a FINDING choice, so the relationship
    // is unclaimable for the same reason rather than a missing dependency.
    const result = buildClaimCatalog(graph({
      task: 'SELECTED_PERIOD_ANALYSIS',
      canonicalConclusion: null,
      selectedPeriodReferences: [{ evidenceId: 'E1', effect: 'SUPPORT' }],
    } as Partial<ExplanationContext>));
    expect(result.omissions).toContainEqual({
      kind: 'FINDING', sourceId: 'finding:assessment:CAREER:domain',
      reason: 'AI02_VALIDATION_FAILED',
    });
    expect(result.omissions).toContainEqual({
      kind: 'RELATIONSHIP',
      sourceId: relationshipTargetId(edge()),
      reason: 'AI02_VALIDATION_FAILED', endpoint: 'TARGET',
    });
    expect(result.completeness).toBe('PARTIAL');
    expect(parsed(result.input).choices.map(c => c.kind)).toEqual(
      expect.arrayContaining(['FINDING', 'RULE']),
    );
    expect(parsed(result.input).choices.some(c => c.kind === 'RELATIONSHIP')).toBe(false);
  });

  it('preserves distinct ruleIds for multiple rules with distinct findings', () => {
    const result = buildClaimCatalog(graph({
      findings: [assessment(), evidence('E1', 'R:A'), evidence('E2', 'R:B')],
      rules: [
        { ruleId: 'R:A', findingIds: ['finding:evidence:E1'] },
        { ruleId: 'R:B', findingIds: ['finding:evidence:E2'] },
      ],
    }));
    expect(result.completeness).toBe('COMPLETE');
    expect(result.omissions).toEqual([]);
    expect(parsed(result.input).choices.filter(c => c.kind === 'RULE')).toHaveLength(2);
  });

  it('preserves distinct ruleIds for multiple rules sharing a finding', () => {
    // Contract test: one finding carries a single evidence.ruleId, so it can
    // satisfy at most one rule under the AI-02 RULE_ASSOCIATION_INVALID check.
    // The mismatched rule is omitted as AI02_VALIDATION_FAILED, not admitted.
    const result = buildClaimCatalog(graph({
      findings: [assessment(), evidence('E1', 'R:A')],
      rules: [
        { ruleId: 'R:A', findingIds: ['finding:evidence:E1'] },
        { ruleId: 'R:B', findingIds: ['finding:evidence:E1'] },
      ],
    }));
    expect(result.completeness).toBe('PARTIAL');
    expect(result.omissions).toEqual([
      { kind: 'RULE', sourceId: 'R:B', reason: 'AI02_VALIDATION_FAILED' },
    ]);
    expect(parsed(result.input).choices.filter(c => c.kind === 'RULE')).toHaveLength(1);
  });

  it('records duplicate target omission without generating duplicate aliases', () => {
    const result = buildClaimCatalog(graph({
      findings: [assessment(), evidence('E1'), evidence('E1')],
    }));
    expect(result.omissions).toContainEqual({
      kind: 'FINDING', sourceId: 'finding:evidence:E1', reason: 'DUPLICATE_TARGET',
    });
    expect(result.omitted).toBe(1);
  });

  it('rewrites provider claim IDs, rejects unknown aliases, duplicate aliases and wrong kinds', () => {
    const catalog = buildClaimCatalog(graph());
    const canonical = findAlias(catalog.input, 'CANONICAL');
    const finding = findAlias(catalog.input, 'FINDING');
    const output = catalog.translate(submission(
      { kind: 'CANONICAL', targetId: canonical }, { kind: 'FINDING', targetId: finding },
    ));
    expect(output.claims.map(c => c.claimId)).toEqual(['claim-1', 'claim-2']);
    expect(output.claims[0].targetId).toBe('conclusion:C11');
    expect(() => catalog.translate(submission({ kind: 'CANONICAL', targetId: 'unknown' }))).toThrow();
    expect(() => catalog.translate(submission(
      { kind: 'CANONICAL', targetId: canonical }, { kind: 'CANONICAL', targetId: canonical },
    ))).toThrow('Invalid selection');
    expect(() => catalog.translate(submission({ kind: 'FINDING', targetId: canonical }))).toThrow();
    expect(() => catalog.translate(submission({ kind: 'FINDING', targetId: finding }))).toThrow('Missing canonical conclusion');
  });

  it.each([1, 24, 25])('applies the independent submission boundary at %i claims', count => {
    const many = graph({
      findings: Array.from({ length: 30 }, (_, i) => evidence('E' + i, '', 'x')),
      relationships: [], rules: [],
    });
    const catalog = buildClaimCatalog(many);
    const choices = parsed(catalog.input).choices;
    const selected = choices.slice(0, count).map(c => ({ kind: c.kind, targetId: c.id }));
    expect(choices.length).toBeGreaterThan(25);
    if (count > 24) expect(() => catalog.translate(submission(...selected))).toThrow('Invalid selection');
    else expect(catalog.translate(submission(...selected)).claims).toHaveLength(count);
  });

  it('enforces only directly submitted relationship endpoints and rule associated findings', () => {
    const catalog = buildClaimCatalog(graph());
    const canonical = findAlias(catalog.input, 'CANONICAL');
    const assessmentAlias = findAlias(catalog.input, 'FINDING', 'assessment');
    const evidenceAlias = findAlias(catalog.input, 'FINDING', 'Synthetic evidence');
    const relationshipAlias = findAlias(catalog.input, 'RELATIONSHIP');
    const ruleAlias = findAlias(catalog.input, 'RULE');
    const c = { kind: 'CANONICAL' as const, targetId: canonical };
    const a = { kind: 'FINDING' as const, targetId: assessmentAlias };
    const e = { kind: 'FINDING' as const, targetId: evidenceAlias };
    const r = { kind: 'RELATIONSHIP' as const, targetId: relationshipAlias };
    const rule = { kind: 'RULE' as const, targetId: ruleAlias };
    expect(() => catalog.translate(submission(c, r))).toThrow('Required submission dependency');
    expect(() => catalog.translate(submission(c, a, r))).toThrow('Required submission dependency');
    expect(catalog.translate(submission(c, a, e, r)).claims).toHaveLength(4);
    expect(() => catalog.translate(submission(c, rule))).toThrow('Required submission dependency');
    // Rule depends on its associated evidence, not on unrelated assessment.
    expect(catalog.translate(submission(c, e, rule)).claims).toHaveLength(3);
    // Canonical-only submission is valid: no universal closure of every graph edge.
    expect(catalog.translate(submission(c)).claims).toHaveLength(1);
  });

  it('enforces explicit REQUIRED and active CONDITIONAL; OPTIONAL does not block, UNKNOWN rejects', () => {
    const base = buildClaimCatalog(graph());
    const canonical = findAlias(base.input, 'CANONICAL');
    const finding = findAlias(base.input, 'FINDING');
    const dep = {
      sourceTargetId: 'CANONICAL:conclusion:C11',
      targetTargetId: 'FINDING:finding:assessment:CAREER:domain',
    };
    const onlyCanonical = submission({ kind: 'CANONICAL', targetId: canonical });
    const required = buildClaimCatalog(graph(), {
      submissionDependencies: [{ ...dep, category: 'REQUIRED' }],
    });
    expect(() => required.translate(onlyCanonical)).toThrow('Required submission dependency');
    const optional = buildClaimCatalog(graph(), {
      submissionDependencies: [{ ...dep, category: 'OPTIONAL' }],
    });
    expect(optional.translate(onlyCanonical).claims).toHaveLength(1);
    const conditional = buildClaimCatalog(graph(), {
      submissionDependencies: [{ ...dep, category: 'CONDITIONAL', condition: 'ACTIVE' }],
      activeConditions: ['ACTIVE'],
    });
    expect(() => conditional.translate(onlyCanonical)).toThrow('Required submission dependency');
    const inactive = buildClaimCatalog(graph(), {
      submissionDependencies: [{ ...dep, category: 'CONDITIONAL', condition: 'ACTIVE' }],
    });
    expect(inactive.translate(onlyCanonical).claims).toHaveLength(1);
    const unknown = buildClaimCatalog(graph(), {
      submissionDependencies: [{ ...dep, category: 'UNKNOWN' }],
    });
    expect(() => unknown.translate(onlyCanonical)).toThrow('Unknown submission dependency');
    expect(required.translate(submission(
      { kind: 'CANONICAL', targetId: canonical }, { kind: 'FINDING', targetId: finding },
    )).claims).toHaveLength(2);
  });

  it('is permutation-deterministic for aliases, bytes, omissions and completeness', () => {
    const source = graph({
      findings: [assessment(), evidence('E2'), evidence('E1')],
      relationships: [edge('finding:evidence:E2'), edge('finding:evidence:E1')],
      rules: [{ ruleId: 'R2', findingIds: ['finding:evidence:E2'] },
        { ruleId: 'RULE-1', findingIds: ['finding:evidence:E1'] }],
    });
    const reverse = graph({
      ...source,
      findings: [...source.findings].reverse(),
      relationships: [...source.relationships].reverse(),
      rules: [...source.rules].reverse(),
    });
    const a = buildClaimCatalog(source);
    const b = buildClaimCatalog(reverse);
    expect({ input: a.input, bytes: a.bytes, omissions: a.omissions, completeness: a.completeness })
      .toEqual({ input: b.input, bytes: b.bytes, omissions: b.omissions, completeness: b.completeness });
  });
  const overrideFields = ['maxBytes', 'maxChoices', 'maxSelectedClaims', 'maxStatementBytes'] as const;
  const invalidValues = [NaN, Infinity, -Infinity, 1.5, -1, 0];
  it.each(overrideFields.flatMap(key => invalidValues.map(value => [key, value] as const)))(
    'rejects %s=%s under positive safe-integer capacity contract', (key, value) => {
      expect(() => buildClaimCatalog(graph(), { capacity: { [key]: value } }))
        .toThrow('Invalid claim catalog capacity');
    },
  );

  it.each(overrideFields)(
    'accepts smallest positive safe-integer override for %s', key => {
      const result = buildClaimCatalog(graph(), { capacity: { [key]: 1 } });
      expect(result.bytes).toBe(Buffer.byteLength(result.input, 'utf8'));
      expect(result.omitted).toBe(result.omissions.length);
    },
  );

  it('accepts AI02_MAX_CLAIMS and rejects AI02_MAX_CLAIMS + 1 without changing default', () => {
    expect(buildClaimCatalog(graph(), {
      capacity: { maxSelectedClaims: AI02_MAX_CLAIMS },
    }).completeness).toBe('COMPLETE');
    expect(() => buildClaimCatalog(graph(), {
      capacity: { maxSelectedClaims: AI02_MAX_CLAIMS + 1 },
    })).toThrow('Invalid claim catalog capacity');
    expect(buildClaimCatalog(graph()).completeness).toBe('COMPLETE');
  });

  it('catalog omission accounting and exact serialized bytes remain stable across repeated builds', () => {
    const context = graph({
      findings: [assessment(), evidence('Z-LARGE', '', 'x'.repeat(2049)), evidence('A-SMALL', '', 'small')],
      relationships: [], rules: [],
    });
    const first = buildClaimCatalog(context);
    const second = buildClaimCatalog(context);
    expect(first.input).toBe(second.input);
    expect(first.bytes).toBe(second.bytes);
    expect(first.omissions).toEqual(second.omissions);
    expect(first.completeness).toBe(second.completeness);
    expect(first.omitted).toBe(first.omissions.length);
    expect(first.bytes).toBe(Buffer.byteLength(first.input, 'utf8'));
    expect(first.omissions).toContainEqual(expect.objectContaining({
      kind: 'FINDING', reason: 'STATEMENT_BYTE_LIMIT',
    }));
    expect(parsed(first.input).choices.some(c => c.text.includes('small'))).toBe(true);
  });

});
