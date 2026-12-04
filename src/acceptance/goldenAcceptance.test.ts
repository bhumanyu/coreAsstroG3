import { describe, expect, it } from 'vitest';
import { ACCEPTANCE_MISSING } from './goldenAcceptanceTypes';
import { normalizeAcceptanceConclusion, normalizeAcceptanceSurface, projectDomainEvidenceToAcceptanceProvenance } from './goldenAcceptanceNormalizer';
import { assertConclusionInventory, assertParity, deepEqualAcceptance } from './goldenAcceptanceAssertions';
import { aggregateGateStatus, buildGoldenAcceptanceReport } from './goldenAcceptanceReport';
import type { AcceptanceConclusion, SelectedPeriodAcceptanceProjection } from './goldenAcceptanceTypes';
import type { DomainEvidence } from '../domain/interpretation/DomainEvidence';
import type { DomainInterpretation } from '../domain/interpretation/DomainInterpretation';
import type { CareerFinalSynthesisResult } from '../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { CareerFinalEvidenceTrace } from '../domain/career/careerFinalSynthesis/careerFinalSynthesisTypes';
import type { ReasoningNode } from '../domain/careerWealth/reasoningTrace/reasoningNode';
import { buildAiContext, buildProductAiContext } from '../ai/context/aiContextFactory';
import { buildLifeAnalysis } from '../domain/synthesis';
import {
  type GoldenAcceptanceProjections,
  type GoldenAcceptanceProductionResult,
  createGoldenAcceptanceProductionPipeline,
  buildRequiredSurfaceGates,
  classifySurfaceGateStatus,
  GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES,
  REQUIRED_SURFACES,
  resolveEvidenceIds,
  selectedPeriodDifferences,
  runGoldenAcceptanceProductionGate
} from './goldenAcceptanceProductionHarness';
import { runGoldenAcceptanceParity } from './goldenAcceptanceRunner';
import { GOLDEN_C11_BASELINE } from '../test/fixtures/careerGoldenBaseline';
import { GOLDEN_WEALTH_BASELINE } from '../test/fixtures/wealthGoldenBaseline';
import { SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE, SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE } from '../test/fixtures/selectedPeriodGoldenFixtures';

type AssertFalse<Value extends false> = Value;
type CareerProjectionWithoutTrace = Omit<GoldenAcceptanceProjections<'CAREER'>, 'reasoning-trace'>;
type RequiredProjectionOmissionRejected = AssertFalse<
  CareerProjectionWithoutTrace extends GoldenAcceptanceProjections<'CAREER'> ? true : false
>;
const requiredProjectionTypeCheck: RequiredProjectionOmissionRejected = false;
function projectionAt(projections: GoldenAcceptanceProjections, name: string):
  | AcceptanceConclusion
  | SelectedPeriodAcceptanceProjection
  | readonly AcceptanceConclusion[]
  | typeof ACCEPTANCE_MISSING
  | undefined {
  return (projections as unknown as Readonly<Record<string, AcceptanceConclusion
    | SelectedPeriodAcceptanceProjection
    | readonly AcceptanceConclusion[]
    | typeof ACCEPTANCE_MISSING
    | undefined>>)[name];
}

const supported: AcceptanceConclusion = {
  domain: 'CAREER', scope: 'LIFETIME', subjectId: 'candidate:C1', status: 'SUPPORTED',
  evidence: [
    { id: 'EV-2', owner: 'C1' }, { id: 'EV-1', owner: 'C1' },
    { id: 'EV-1', owner: 'C1' }
  ],
  provenance: [{ evidenceId: 'EV-1', owner: 'C1', type: 'ESTABLISHING' }]
};

const scenarios: readonly { readonly name: string; readonly input: AcceptanceConclusion; readonly expectedStatus: string }[] = [
  { name: 'supported', input: { ...supported }, expectedStatus: 'SUPPORTED' },
  { name: 'unsupported', input: { ...supported, status: 'UNSUPPORTED', evidence: [], provenance: [] }, expectedStatus: 'UNSUPPORTED' },
  { name: 'unresolved', input: { ...supported, status: 'UNRESOLVED', evidence: [], provenance: [] }, expectedStatus: 'UNRESOLVED' },
  { name: 'conflicted', input: { ...supported, status: 'CONFLICTED' }, expectedStatus: 'CONFLICTED' },
  { name: 'neutral-only', input: { ...supported, status: 'NEUTRAL', evidence: [{ id: 'EV-NEUTRAL', owner: 'C1' }], provenance: [] }, expectedStatus: 'NEUTRAL' },
  { name: 'unlinked', input: { ...supported, status: 'UNLINKED', evidence: [{ id: 'EV-UNLINKED', owner: 'C1' }], provenance: [] }, expectedStatus: 'UNLINKED' },
  { name: 'reordered input', input: { ...supported, evidence: [{ id: 'EV-2', owner: 'C1' }, { id: 'EV-1', owner: 'C1' }] }, expectedStatus: 'SUPPORTED' },
  { name: 'exact-duplicate evidence', input: { ...supported, evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-1', owner: 'C1' }] }, expectedStatus: 'SUPPORTED' }
];

describe('PR-8 golden acceptance contract', () => {
  it('normalizes evidence and provenance deterministically without fabricating identities', () => {
    const normalized = normalizeAcceptanceConclusion(supported);
    expect(normalized.evidence.map(item => item.id)).toEqual(['EV-1', 'EV-1', 'EV-2']);
    expect(normalized.provenance).toEqual([{ evidenceId: 'EV-1', owner: 'C1', type: 'ESTABLISHING' }]);
  });

  it('reports duplicate IDs with different owners', () => {
    const expected = normalizeAcceptanceConclusion({ ...supported, evidence: [], provenance: [] });
    const differences = assertParity(expected, [normalizeAcceptanceSurface('canonical', {
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-1', owner: 'C2' }]
    })]);
    expect(differences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'DUPLICATE_EVIDENCE' }),
      expect.objectContaining({ kind: 'OWNER_MISMATCH' })
    ]));
  });

  it('reports missing surfaces as MISSING rather than empty parity', () => {
    const expected = normalizeAcceptanceConclusion(supported);
    const differences = assertParity(expected, [normalizeAcceptanceSurface('ui', undefined)]);
    expect(differences[0]).toEqual(expect.objectContaining({ kind: 'MISSING' }));
  });

  it('reports EXTERNAL as evidence outside the declared domain namespace', () => {
    const expected = normalizeAcceptanceConclusion({
      ...supported,
      evidence: [],
      provenance: []
    });
    const differences = assertParity(expected, [normalizeAcceptanceSurface('external-surface', {
      ...supported,
      evidence: [{ id: 'EXTERNAL-EV', resolution: 'EXTERNAL' }],
      provenance: [{ evidenceId: 'EXTERNAL-EV' }]
    })]);
    expect(differences).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: 'EXTERNAL_EVIDENCE',
        actual: expect.objectContaining({ id: 'EXTERNAL-EV' })
      })
    ]));
  });

  it('allows declared external evidence only on approved surfaces and still checks its provenance', () => {
    const externalProvenance = {
      evidenceId: 'EXTERNAL-EV',
      owner: 'WEALTH',
      source: 'WEALTH_SOURCE',
      ruleId: 'WEALTH_RULE',
      occurrence: 'EXTERNAL-EV'
    };
    const externalConclusion: AcceptanceConclusion = {
      ...supported,
      evidence: [{
        id: 'EXTERNAL-EV',
        owner: 'WEALTH',
        resolution: 'EXTERNAL',
        namespaceOwner: 'WEALTH',
        resolvedProvenance: externalProvenance
      }],
      provenance: [externalProvenance]
    };
    const expected = normalizeAcceptanceConclusion({ ...supported, evidence: [], provenance: [] });
    const allowed = normalizeAcceptanceSurface('ai-context', externalConclusion, ['EXTERNAL_EVIDENCE'], {
      evidenceContract: 'SURFACE_SPECIFIC',
      externalEvidencePolicy: 'ALLOW_DECLARED'
    });
    const required = normalizeAcceptanceSurface('canonical', externalConclusion);

    const allowedDifferences = assertParity(expected, [allowed]);
    expect(allowedDifferences).toEqual([]);
    expect(classifySurfaceGateStatus('ai-context', allowedDifferences)).toBe('PASS');
    expect(assertParity(expected, [required])).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: 'EXTERNAL_EVIDENCE',
        actual: expect.objectContaining({ id: 'EXTERNAL-EV' })
      })
    ]));
    expect(assertParity(expected, [{
      ...allowed,
      conclusion: normalizeAcceptanceConclusion({
        ...externalConclusion,
        evidence: [{ ...externalConclusion.evidence[0], owner: 'CAREER' }],
        provenance: [{ ...externalConclusion.provenance[0], owner: 'CAREER', ruleId: 'UNEXPECTED_RULE' }]
      })
    }])).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'EXTERNAL_OWNER_MISMATCH', path: '$.evidence' }),
      expect.objectContaining({ kind: 'PROVENANCE_MISMATCH', path: '$.provenance' })
    ]));
  });

  it('fails external evidence with a wrong namespace owner or dangling provenance', () => {
    const expected = normalizeAcceptanceConclusion({ ...supported, evidence: [], provenance: [] });
    const resolvedProvenance = {
      evidenceId: 'EXTERNAL-EV',
      owner: 'WEALTH',
      source: 'WEALTH_SOURCE',
      ruleId: 'WEALTH_RULE',
      occurrence: 'EXTERNAL-EV'
    };
    const wrongOwner = normalizeAcceptanceSurface('ai-context', {
      ...supported,
      evidence: [{
        id: 'EXTERNAL-EV',
        owner: 'WEALTH',
        namespaceOwner: 'CAREER',
        resolution: 'EXTERNAL',
        resolvedProvenance
      }],
      provenance: [resolvedProvenance]
    }, ['EXTERNAL_EVIDENCE'], {
      evidenceContract: 'SURFACE_SPECIFIC',
      externalEvidencePolicy: 'ALLOW_DECLARED'
    });
    const wrongOwnerDifferences = assertParity(expected, [wrongOwner]);
    expect(classifySurfaceGateStatus('ai-context', wrongOwnerDifferences)).toBe('FAIL');
    expect(wrongOwnerDifferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'EXTERNAL_OWNER_MISMATCH' })
    ]));

    const danglingProvenance = normalizeAcceptanceSurface('ai-context', {
      ...supported,
      evidence: [{
        id: 'EXTERNAL-EV',
        owner: 'WEALTH',
        namespaceOwner: 'WEALTH',
        resolution: 'EXTERNAL',
        resolvedProvenance
      }],
      provenance: []
    }, ['EXTERNAL_EVIDENCE'], {
      evidenceContract: 'SURFACE_SPECIFIC',
      externalEvidencePolicy: 'ALLOW_DECLARED'
    });
    const danglingDifferences = assertParity(expected, [danglingProvenance]);
    expect(classifySurfaceGateStatus('ai-context', danglingDifferences)).toBe('FAIL');
    expect(danglingDifferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'EXTERNAL_DANGLING_REFERENCE', path: '$.provenance' })
    ]));
  });

  it('resolves Career C11 semantic identities without conflating occurrence IDs', () => {
    const firstOccurrence = {
      id: 'CAREER-OCC-A',
      identityKey: 'CAREER-FACT-10H',
      domain: 'CAREER',
      provenance: { source: 'D1', ruleId: 'CAREER_RULE_A' }
    };
    const secondOccurrence = {
      id: 'CAREER-OCC-B',
      identityKey: 'CAREER-FACT-10H',
      domain: 'CAREER',
      provenance: { source: 'D10', ruleId: 'CAREER_RULE_B' }
    };

    const semanticResolution = resolveEvidenceIds(
      ['CAREER-FACT-10H'],
      { domainUniverse: [secondOccurrence, firstOccurrence] },
      'CAREER',
      'IDENTITY'
    );
    expect(semanticResolution.get('CAREER-FACT-10H')).toEqual({
      resolution: 'RESOLVED',
      record: firstOccurrence
    });

    // The same string must not resolve as an occurrence reference.
    const occurrenceNamespaceResolution = resolveEvidenceIds(
      ['CAREER-FACT-10H'],
      { domainUniverse: [secondOccurrence, firstOccurrence] },
      'CAREER',
      'OCCURRENCE'
    );
    expect(occurrenceNamespaceResolution.get('CAREER-FACT-10H')).toEqual({
      resolution: 'DANGLING'
    });

    // Occurrence references continue to resolve only by their exact occurrence ID.
    const exactOccurrenceResolution = resolveEvidenceIds(
      ['CAREER-OCC-B'],
      { domainUniverse: [secondOccurrence, firstOccurrence] },
      'CAREER'
    );
    expect(exactOccurrenceResolution.get('CAREER-OCC-B')).toEqual({
      resolution: 'RESOLVED',
      record: secondOccurrence
    });
  });

  it('uses explicit namespace precedence and ambiguity rules for collisions', () => {
    const domainRecord = { id: 'SHARED', domain: 'CAREER', source: 'DOMAIN' };
    const wrongDomainRecord = { id: 'SHARED-WRONG', domain: 'WEALTH', source: 'DOMAIN' };
    const externalRecord = { id: 'SHARED', domain: 'WEALTH', source: 'EXTERNAL' };
    const firstExternalRecord = { id: 'DUPLICATE-EXTERNAL', domain: 'CAREER', source: 'EXTERNAL-A' };
    const secondExternalRecord = { id: 'DUPLICATE-EXTERNAL', domain: 'CAREER', source: 'EXTERNAL-B' };

    const resolutions = resolveEvidenceIds(
      ['SHARED', 'SHARED-WRONG', 'DUPLICATE-EXTERNAL'],
      {
        domainUniverse: [domainRecord, wrongDomainRecord],
        externalNamespaces: [
          { owner: 'WEALTH', records: [externalRecord] },
          { owner: 'CAREER', records: [firstExternalRecord, secondExternalRecord] }
        ]
      },
      'CAREER'
    );

    expect(resolutions.get('SHARED')).toEqual({ resolution: 'RESOLVED', record: domainRecord });
    expect(resolutions.get('SHARED')).not.toMatchObject({ resolution: 'EXTERNAL' });
    expect(resolutions.get('SHARED-WRONG')).toEqual({
      resolution: 'OWNER_MISMATCH',
      record: wrongDomainRecord,
      actualOwner: 'WEALTH'
    });
    expect(resolutions.get('DUPLICATE-EXTERNAL')).toEqual({ resolution: 'AMBIGUOUS' });
  });

  it('keeps selected-period available evidence in its declared external namespace', () => {
    const record = {
      id: 'SELECTED-EXTERNAL-EV',
      domain: 'CAREER',
      source: 'SELECTED_PERIOD_SOURCE',
      ruleId: 'SELECTED_PERIOD_RULE'
    };
    const resolvedProvenance = {
      evidenceId: record.id,
      owner: 'CAREER',
      source: record.source,
      ruleId: record.ruleId,
      occurrence: record.id
    };
    const differences = selectedPeriodDifferences('CAREER', {
      ...SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE,
      evidence: [{
        id: record.id,
        owner: 'CAREER',
        namespaceOwner: 'CAREER',
        resolution: 'EXTERNAL',
        resolvedProvenance
      }],
      provenance: [resolvedProvenance]
    }, [], [record], []);

    expect(differences).toContainEqual(expect.objectContaining({
      kind: 'EXTERNAL_EVIDENCE',
      actual: record.id
    }));
    expect(differences).not.toContainEqual(expect.objectContaining({
      kind: 'OWNER_MISMATCH',
      actual: record.id
    }));
  });

  it('compares conclusion kinds by surface contract and still checks presentation status', () => {
    const expected = normalizeAcceptanceConclusion({ ...supported, conclusionKind: 'SYNTHESIS_FINAL' });
    const surface = normalizeAcceptanceSurface('career-ui', {
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-2', owner: 'C1' }],
      status: 'UNSUPPORTED',
      conclusionKind: 'PROFESSION_COMPLETENESS'
    }, [], {
      expectedConclusionKind: 'PROFESSION_COMPLETENESS',
      evidenceContract: 'SURFACE_SPECIFIC',
      compareStatus: true
    });
    expect(assertParity(expected, [surface])).toEqual([
      expect.objectContaining({
        kind: 'STATUS_MISMATCH',
        surface: 'career-ui',
        expected: 'SUPPORTED',
        actual: 'UNSUPPORTED'
      })
    ]);
    const invalidKindSurface = normalizeAcceptanceSurface('career-ui', {
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-2', owner: 'C1' }],
      conclusionKind: 'PRESENTATION'
    }, [], { expectedConclusionKind: 'PROFESSION_COMPLETENESS' });
    expect(assertParity(expected, [invalidKindSurface])).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: 'VALUE_MISMATCH',
        path: '$.conclusionKind',
        expected: 'PROFESSION_COMPLETENESS',
        actual: 'PRESENTATION'
      })
    ]));
  });

  it('reports raw evidence duplicates for canonical, UI, and AI surfaces', () => {
    const expected = normalizeAcceptanceConclusion({ ...supported, evidence: [], provenance: [] });
    const sameOwnerDuplicate: AcceptanceConclusion = {
      ...supported,
      evidence: [{ id: 'E1', owner: 'WEALTH' }, { id: 'E1', owner: 'WEALTH' }],
      provenance: []
    };
    const sameOwnerDifferences = assertParity(expected, [
      normalizeAcceptanceSurface('canonical', sameOwnerDuplicate)
    ]);
    expect(sameOwnerDifferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'DUPLICATE_EVIDENCE', actual: expect.any(Array) })
    ]));

    const conflictingOwnerDuplicate: AcceptanceConclusion = {
      ...supported,
      evidence: [{ id: 'E1', owner: 'WEALTH' }, { id: 'E1', owner: 'CAREER' }],
      provenance: []
    };
    const conflictingDifferences = assertParity(expected, [
      normalizeAcceptanceSurface('canonical', conflictingOwnerDuplicate)
    ]);
    expect(conflictingDifferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'DUPLICATE_EVIDENCE' }),
      expect.objectContaining({ kind: 'OWNER_MISMATCH' })
    ]));

    for (const surfaceName of ['career-ui', 'ai-context']) {
      const differences = assertParity(expected, [
        normalizeAcceptanceSurface(surfaceName, sameOwnerDuplicate, ['EXTERNAL_EVIDENCE'], {
          evidenceContract: surfaceName === 'career-ui' ? 'SURFACE_SPECIFIC' : 'CANONICAL'
        })
      ]);
      expect(differences, surfaceName).toEqual(expect.arrayContaining([
        expect.objectContaining({ kind: 'DUPLICATE_EVIDENCE', surface: surfaceName })
      ]));
    }
  });

  it('uses real deep equality and distinct conclusions inventory', () => {
    expect(deepEqualAcceptance({ a: [1, 2] }, { a: [1, 2] })).toBe(true);
    expect(deepEqualAcceptance({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
    expect(assertConclusionInventory([
      normalizeAcceptanceConclusion(supported), normalizeAcceptanceConclusion(supported)
    ])).toEqual([expect.objectContaining({ kind: 'DUPLICATE_CONCLUSION' })]);
  });

  it('checks duplicate and conflicting conclusion inventory within each production surface', () => {
    const expected = normalizeAcceptanceConclusion(supported);
    const differences = runGoldenAcceptanceParity({
      run: () => ({}),
      knownGaps: Object.freeze({}),
      collect: () => ({
        'career-ui': [
          supported,
          { ...supported, status: 'UNSUPPORTED' },
          { ...supported, subjectId: 'candidate:C2' }
        ],
        'wealth-ui': ACCEPTANCE_MISSING,
        'ai-context': ACCEPTANCE_MISSING,
        'product-ai-context': ACCEPTANCE_MISSING,
        'reasoning-trace': ACCEPTANCE_MISSING,
        'json-export': ACCEPTANCE_MISSING,
        canonical: { ...supported, domain: 'CAREER', scope: 'LIFETIME', subjectId: 'chart:career' },
        'selected-period-ui': {
          domain: 'CAREER',
          scope: 'SELECTED_PERIOD',
          subjectId: 'chart:career',
          resultState: 'OK',
          evidence: [],
          provenance: []
        }
      })
    }, expected, ['career-ui']);
    expect(differences.map(item => item.kind)).toContain('CONFLICT');
    expect(differences.map(item => item.kind)).toContain('VALUE_MISMATCH');
  });

  it('keeps lifetime and selected-period scopes temporally distinct', () => {
    const lifetime = normalizeAcceptanceConclusion({ ...supported, scope: 'LIFETIME', temporalScope: { kind: 'LIFETIME' } });
    const selected = normalizeAcceptanceConclusion({ ...supported, scope: 'SELECTED_PERIOD', temporalScope: { start: '2026-01-01', end: '2026-02-01' } });
    expect(lifetime.scope).toBe('LIFETIME');
    expect(selected.scope).toBe('SELECTED_PERIOD');
    expect(selected.temporalScope).not.toEqual(lifetime.temporalScope);
  });

  it('only preserves a supplied insufficient-data status without rewriting missing evidence domain semantics', () => {
    const normalized = normalizeAcceptanceConclusion({
      ...supported,
      status: 'INSUFFICIENT_DATA',
      evidence: [],
      provenance: []
    });
    expect(normalized.status).toBe('INSUFFICIENT_DATA');
    expect(normalized.evidence).toEqual([]);
    expect(normalized.provenance).toEqual([]);
  });

  it.each(scenarios)('normalizes the $name scenario', ({ input, expectedStatus }) => {
    const normalized = normalizeAcceptanceConclusion(input);
    expect(normalized.status).toBe(expectedStatus);
    expect(normalized.subjectId).toBe('candidate:C1');
    if (input.status === 'UNSUPPORTED') {
      expect(normalized.evidence).toEqual([]);
    }
  });

  it('normalizes reordered evidence byte-identically while preserving duplicate entries', () => {
    const forward = normalizeAcceptanceConclusion({ ...supported, evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-2', owner: 'C1' }] });
    const reverse = normalizeAcceptanceConclusion({ ...supported, evidence: [{ id: 'EV-2', owner: 'C1' }, { id: 'EV-1', owner: 'C1' }] });
    const duplicate = normalizeAcceptanceConclusion({ ...supported, evidence: [{ id: 'EV-1', owner: 'C1' }, { id: 'EV-1', owner: 'C1' }] });
    expect(JSON.stringify(forward)).toBe(JSON.stringify(reverse));
    expect(duplicate.evidence.map(item => item.id)).toEqual(['EV-1', 'EV-1']);
  });

  it('rejects provenance owner mismatch and dangling evidence references', () => {
    expect(() => normalizeAcceptanceConclusion({
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }],
      provenance: [{ evidenceId: 'EV-1', owner: 'C2' }]
    })).toThrow(expect.objectContaining({ code: 'SAME_ID_DIFFERENT_OWNER', conflictingId: 'EV-1' }));
    expect(() => normalizeAcceptanceConclusion({
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }],
      provenance: [{ evidenceId: 'EV-NOT-IN-EVIDENCE', owner: 'C1' }]
    })).toThrow(expect.objectContaining({ code: 'DANGLING_PROVENANCE', conflictingId: 'EV-NOT-IN-EVIDENCE' }));
  });

  it('preserves source-stage provenance identity instead of collapsing it', () => {
    const normalized = normalizeAcceptanceConclusion({
      ...supported,
      evidence: [{ id: 'EV-1', owner: 'C1' }],
      provenance: [
        { evidenceId: 'EV-1', owner: 'C1', source: 'PATTERN', ruleId: 'RULE-1' },
        { evidenceId: 'EV-1', owner: 'C1', source: 'ACTIVATION', ruleId: 'RULE-1' }
      ]
    });
    expect(normalized.provenance).toHaveLength(2);
  });

  it('projects synthetic DomainEvidence provenance as a unit contract', () => {
    const evidence = {
      id: 'EV-1', sourceType: 'CANONICAL', domain: 'CAREER', role: 'PRIMARY', phase: 'NATAL',
      source: 'C4_STRUCTURAL_REASONING', statement: 'test', polarity: 'SUPPORTING', strength: 'STRONG',
      priority: 1, ruleId: 'RULE-DOMAIN', relatedEvidenceIds: [],
      provenance: {
        evidenceId: 'EV-1', ruleId: 'RULE-PROVENANCE', domain: 'CAREER', axis: 'NATAL',
        source: 'D10', effect: 'SUPPORT', strength: 'PRIMARY'
      }
    } as unknown as DomainEvidence;

    expect(projectDomainEvidenceToAcceptanceProvenance(evidence, 'C1')).toEqual({
      evidenceId: 'EV-1', owner: 'C1', source: 'D10', ruleId: 'RULE-PROVENANCE',
      occurrence: 'EV-1', stage: 'NATAL', type: 'PRIMARY'
    });
  });

  it('does not positionally associate C11 trace arrays with evidence IDs', () => {
      const makeEvidence = (id: string, source?: string, ruleId?: string): DomainEvidence => ({
        id,
        sourceType: 'CANONICAL',
        domain: 'CAREER',
        role: 'PRIMARY',
        phase: 'NATAL',
        source: source ?? '',
        statement: 'evidence',
        polarity: 'SUPPORTING',
        strength: 'STRONG',
        priority: 1,
        ...(ruleId === undefined ? {} : { ruleId }),
        relatedEvidenceIds: []
      } as unknown as DomainEvidence);
      const scenarios: readonly {
        readonly name: string;
        readonly evidence: DomainEvidence;
        readonly expectedSource?: string;
        readonly expectedRuleId?: string;
      }[] = [
        {
          name: 'evidence with source and rule',
          evidence: makeEvidence('EV-A', 'EVIDENCE-SOURCE', 'EVIDENCE-RULE'),
          expectedSource: 'EVIDENCE-SOURCE',
          expectedRuleId: 'EVIDENCE-RULE'
        },
        {
          name: 'missing evidence source and rule remain unavailable',
          evidence: makeEvidence('EV-A')
        }
      ];
      for (const scenario of scenarios) {
        const projection = projectDomainEvidenceToAcceptanceProvenance(scenario.evidence, 'C1');
        expect(projection.source, scenario.name).toBe(scenario.expectedSource);
        expect(projection.ruleId, scenario.name).toBe(scenario.expectedRuleId);
      }
  });

  it.each(['CAREER', 'WEALTH'] as const)('connects the real %s production result to every acceptance surface', domain => {
    const pipeline = createGoldenAcceptanceProductionPipeline(domain);
    const result = pipeline.run();
    const projections = pipeline.collect(result);

    const uiSurface = domain === 'CAREER' ? 'career-ui' : 'wealth-ui';
    const expectedUiStatus = domain === 'CAREER'
      ? GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES.CAREER['career-ui']
      : GOLDEN_ACCEPTANCE_SURFACE_STATUS_BASELINES.WEALTH['wealth-ui'];
    expect(projectionAt(projections, uiSurface)).toMatchObject({ status: expectedUiStatus });
    expect(projections.canonical).toBeDefined();
    expect(projectionAt(projections, `${domain.toLowerCase()}-ui`)).toBeDefined();
    expect(projections['ai-context']).toBeDefined();
    expect(projections['product-ai-context']).toBeDefined();
    expect(projections['reasoning-trace']).toBeDefined();
    expect(projections['json-export']).toBeDefined();
    const selectedPeriod = projections['selected-period-ui'] as SelectedPeriodAcceptanceProjection;
    expect(selectedPeriod).toMatchObject({
      domain,
      scope: 'SELECTED_PERIOD'
    });
    // Selected period now has typed fields instead of JSON-encoded status
    expect(selectedPeriod.resultState).toBeDefined();
    expect(projections.canonical).toMatchObject({ conclusionKind: 'SYNTHESIS_FINAL' });
  });

  it('preserves real interpreter provenance and owner from evidence records', () => {
    const result = createGoldenAcceptanceProductionPipeline('CAREER').run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const evidence = result.career.evidence.find(item =>
      item.provenance?.source !== undefined &&
      item.provenance.ruleId !== undefined &&
      item.provenance.axis !== undefined
    );
    expect(evidence).toBeDefined();
    if (!evidence) throw new Error('Production fixture emitted no provenance-complete career evidence.');

    expect(projectDomainEvidenceToAcceptanceProvenance(evidence, 'CAREER')).toEqual({
      evidenceId: evidence.id,
      owner: 'CAREER',
      source: evidence.provenance?.source ?? evidence.source,
      ruleId: evidence.provenance?.ruleId ?? evidence.ruleId,
      occurrence: evidence.id,
      stage: evidence.provenance?.axis,
      type: evidence.role
    });
  });

  it('projects AI synthesis provenance from resolved domain records without inventing owners', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const result = pipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const projections = pipeline.collect(result);

    for (const surfaceName of ['ai-context', 'product-ai-context']) {
      const conclusion = projectionAt(projections, surfaceName) as AcceptanceConclusion;
      const evidence = conclusion.evidence.find(item => {
        const occurrenceId = item.resolvedProvenance?.occurrence;
        const record = result.career.evidence.find(candidate => candidate.id === occurrenceId);
        return item.resolution === 'RESOLVED'
          && record?.provenance?.source !== undefined
          && record.provenance.ruleId !== undefined;
      });
      expect(evidence, surfaceName).toBeDefined();
      if (!evidence) throw new Error(`${surfaceName} emitted no resolved provenance-complete evidence.`);
      const occurrenceId = evidence.resolvedProvenance?.occurrence;
      const record = result.career.evidence.find(item => item.id === occurrenceId);
      if (!record) throw new Error(`${surfaceName} semantic identity did not resolve to a real domain occurrence.`);
      expect(conclusion.provenance.find(item => item.evidenceId === evidence.id)).toEqual({
        ...projectDomainEvidenceToAcceptanceProvenance(record, record.domain),
        // The conclusion references the semantic identity; occurrence remains the
        // concrete source record selected by the resolver.
        evidenceId: evidence.id
      });

      for (const item of conclusion.evidence.filter(candidate => candidate.resolution === 'DANGLING' || candidate.resolution === 'EXTERNAL')) {
        expect(item).not.toHaveProperty('owner');
      }
    }
  });

  it('asserts real canonical results against the approved golden baselines', () => {
    const career = createGoldenAcceptanceProductionPipeline('CAREER').run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const c11 = career.career.conclusionData?.canonicalCareerFinalSynthesis;
    expect(c11).toBeDefined();
    expect(c11).toMatchObject({
      finalStatus: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalStatus,
      finalDirection: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalDirection,
      finalStrength: GOLDEN_C11_BASELINE.canonicalC11Synthesis.finalStrength,
      confidence: GOLDEN_C11_BASELINE.canonicalC11Synthesis.confidence,
      evidenceIds: GOLDEN_C11_BASELINE.canonicalC11Synthesis.evidenceIds
    });

    const wealth = createGoldenAcceptanceProductionPipeline('WEALTH').run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const wealthSynthesis = wealth.wealth.conclusionData?.wealthFinalSynthesis;
    expect(wealthSynthesis).toBeDefined();
    expect(wealthSynthesis).toMatchObject({
      finalStatus: GOLDEN_WEALTH_BASELINE.finalStatus,
      status: GOLDEN_WEALTH_BASELINE.status,
      ruleIds: GOLDEN_WEALTH_BASELINE.ruleIds,
      evidenceIds: GOLDEN_WEALTH_BASELINE.evidenceIds
    });
    for (const dimension of ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'] as const) {
      expect(wealthSynthesis?.dimensions?.[dimension]?.finalStatus).toBe(GOLDEN_WEALTH_BASELINE.dimensions[dimension].finalStatus);
      // NOTE: dataStatus, promiseEvidenceIds, and dashaRuleReferences are NOT part of the canonical
      // WealthDimensionFinalSynthesis contract. They exist only in selected-period synthesis.
    }
  });

  it('does not project malformed C11 through either AI conclusion adapter when legacy Career synthesis exists', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const result = pipeline.run() as GoldenAcceptanceProductionResult;
    const malformedCareer: DomainInterpretation = {
      ...result.career,
      conclusionData: {
        ...result.career.conclusionData,
        canonicalCareerFinalSynthesis: {
          reasoningVersion: 'C11',
          domain: 'CAREER'
        } as unknown as CareerFinalSynthesisResult
      }
    };
    expect(malformedCareer.conclusionData?.careerFinalSynthesis).toBeDefined();

    const lifeAnalysis = buildLifeAnalysis([malformedCareer, result.wealth]);
    const aiContext = buildAiContext(result.horoscope, {
      domainInterpretations: [malformedCareer, result.wealth],
      lifeAnalysis,
      temporalState: result.temporalState
    });
    const productAiContext = buildProductAiContext(result.horoscope, {
      domainInterpretations: [malformedCareer, result.wealth],
      lifeAnalysis,
      temporalState: result.temporalState
    });
    const legacy = result.productAiContext.wealth?.finalSynthesis;
    if (!legacy) throw new Error('Expected a Wealth compatibility synthesis for the harness fixture.');
    // Deliberately injected contradictory fixture: proves adapters ignore a legacy
    // field when one is manually supplied. Not evidence that a production
    // Wealth-to-Career projection path exists.
    const contradictoryLegacy = {
      ...legacy,
      domain: 'CAREER' as const,
      status: 'CHALLENGED' as const,
      finalStatus: 'CHALLENGED' as const
    };
    const withLegacyCareerFact = (context: typeof aiContext) => {
      if (!context.career) throw new Error('Expected Career AI context for malformed C11 fixture.');
      return {
        ...context,
        career: {
          ...context.career,
          canonicalC11: undefined,
          finalSynthesis: contradictoryLegacy
        }
      };
    };

    const projections = pipeline.collect({
      ...result,
      aiContext: withLegacyCareerFact(aiContext),
      productAiContext: withLegacyCareerFact(productAiContext)
    });
    expect(projectionAt(projections, 'ai-context')).toBe(ACCEPTANCE_MISSING);
    expect(projectionAt(projections, 'product-ai-context')).toBe(ACCEPTANCE_MISSING);
  });

  it('keeps non-conclusion Career facts but emits no AI conclusions when C11 is absent', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const result = pipeline.run() as GoldenAcceptanceProductionResult;
    const careerWithoutC11: DomainInterpretation = {
      ...result.career,
      conclusionData: {
        ...result.career.conclusionData,
        canonicalCareerFinalSynthesis: undefined
      }
    };
    expect(careerWithoutC11.conclusionData?.careerFinalSynthesis).toBeDefined();

    const lifeAnalysis = buildLifeAnalysis([careerWithoutC11, result.wealth]);
    const aiContext = buildAiContext(result.horoscope, {
      domainInterpretations: [careerWithoutC11, result.wealth],
      lifeAnalysis,
      temporalState: result.temporalState
    });
    const productAiContext = buildProductAiContext(result.horoscope, {
      domainInterpretations: [careerWithoutC11, result.wealth],
      lifeAnalysis,
      temporalState: result.temporalState
    });
    expect(productAiContext.career?.profession).toBeDefined();
    expect(productAiContext.career?.timing).toBeDefined();
    expect(productAiContext.career?.manifestationSynthesis).toBeDefined();

    const legacy = result.productAiContext.wealth?.finalSynthesis;
    if (!legacy) throw new Error('Expected a Wealth compatibility synthesis for the harness fixture.');
    // Deliberately injected contradictory fixture: proves adapters ignore a legacy
    // field when one is manually supplied. Not evidence that a production
    // Wealth-to-Career projection path exists.
    const contradictoryLegacy = {
      ...legacy,
      domain: 'CAREER' as const,
      status: 'CHALLENGED' as const,
      finalStatus: 'CHALLENGED' as const
    };
    const withLegacyCareerFact = (context: typeof aiContext) => {
      if (!context.career) throw new Error('Expected Career AI context when C11 is absent.');
      return {
        ...context,
        career: {
          ...context.career,
          canonicalC11: undefined,
          finalSynthesis: contradictoryLegacy
        }
      };
    };

    const projections = pipeline.collect({
      ...result,
      aiContext: withLegacyCareerFact(aiContext),
      productAiContext: withLegacyCareerFact(productAiContext)
    });
    expect(projectionAt(projections, 'ai-context')).toBe(ACCEPTANCE_MISSING);
    expect(projectionAt(projections, 'product-ai-context')).toBe(ACCEPTANCE_MISSING);
  });

  it('preserves native missing-evidence status across real production projections', () => {
    const careerPipeline = createGoldenAcceptanceProductionPipeline('CAREER', 'MISSING_EVIDENCE');
    const careerResult = careerPipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const careerC11 = careerResult.career.conclusionData?.canonicalCareerFinalSynthesis;
    expect(careerC11?.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(careerC11?.evidenceIds).toEqual([]);

    const wealthPipeline = createGoldenAcceptanceProductionPipeline('WEALTH', 'MISSING_EVIDENCE');
    const wealthResult = wealthPipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const wealthSynthesis = wealthResult.wealth.conclusionData?.wealthFinalSynthesis;
    expect(wealthSynthesis?.finalStatus).toBe('INSUFFICIENT_DATA');
    expect(wealthSynthesis?.evidenceIds).toEqual([]);

    for (const [domain, projections] of [
      ['CAREER', careerPipeline.collect(careerResult)],
      ['WEALTH', wealthPipeline.collect(wealthResult)]
    ] as const) {
      expect(projections['selected-period-ui']).toMatchObject({
        domain,
        scope: 'SELECTED_PERIOD'
      });

      for (const [surface, projection] of Object.entries(projections)) {
        if (surface === 'canonical') continue;
        if (surface === 'selected-period-ui') {
          const selectedPeriod = projection as SelectedPeriodAcceptanceProjection;
          expect(selectedPeriod, `${domain} ${surface}`).toMatchObject({
            domain,
            scope: 'SELECTED_PERIOD'
          });
          expect(selectedPeriod.resultState).toBeDefined();
        } else if (surface === 'json-export' && domain === 'CAREER') {
          expect(projection, `${domain} ${surface}`).toMatchObject({
            domain,
            status: 'UNAVAILABLE'
          });
        } else if (surface === 'json-export') {
          expect(projection, `${domain} ${surface}`).toMatchObject({
            domain,
            status: expect.any(String)
          });
        } else {
          expect(projection, `${domain} ${surface}`).toMatchObject({
            domain,
            status: expect.any(String)
          });
        }
      }
    }
  });

  it.each(['CAREER', 'WEALTH'] as const)(
    'does not expose MODERATE confidence in missing-evidence %s AI projections',
    domain => {
      const result = createGoldenAcceptanceProductionPipeline(domain, 'MISSING_EVIDENCE')
        .run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
      const confidenceValues: unknown[] = [];
      const visit = (value: unknown): void => {
        if (Array.isArray(value)) {
          value.forEach(visit);
        } else if (value !== null && typeof value === 'object') {
          for (const [key, nestedValue] of Object.entries(value)) {
            if (key.toLowerCase().includes('confidence')) confidenceValues.push(nestedValue);
            visit(nestedValue);
          }
        }
      };

      visit(result.aiContext);
      visit(result.productAiContext);
      expect(confidenceValues).not.toContain('MODERATE');
    }
  );

  it.each(['CAREER', 'WEALTH'] as const)('runs separate canonical-baseline and surface gates for %s in one interpreter run', domain => {
    const gate = runGoldenAcceptanceProductionGate(domain);
    expect(gate.expected.domain).toBe(domain);
    expect(gate.baselineDifferences).toEqual([]);

    const expectedSurfaceStatuses = [
      { name: `${domain.toLowerCase()}-ui`, status: 'PASS' },
      { name: 'ai-context', status: 'PASS' },
      { name: 'product-ai-context', status: 'PASS' },
      { name: 'selected-period-ui', status: 'PASS' }
    ];

    for (const { name, status } of expectedSurfaceStatuses) {
      const gateEntry = gate.surfaceGates.find(g => g.name === name);
      expect(gateEntry?.status, `${domain} ${name}`).toBe(status);
      expect(gate.report.gates.find(g => g.name === 'canonical')?.status).toBe('PASS');
      expect(gate.report.gates.find(g => g.name === name)?.status).toBe(status);
      if (status === 'PASS') {
        expect(gate.surfaceDifferences.filter(difference => difference.surface === name)).toEqual([]);
      }
    }

    const currentBlockingDifferenceSets = {
      'reasoning-trace': [
        { kind: 'EVIDENCE_MISMATCH', path: '$.evidence' },
        { kind: 'PROVENANCE_MISMATCH', path: '$.provenance' }
      ],
      'json-export': [
        { kind: 'STATUS_MISMATCH', path: '$.status' },
        ...(domain === 'CAREER'
          ? []
          : [
              { kind: 'EVIDENCE_MISMATCH', path: '$.evidence' },
              { kind: 'PROVENANCE_MISMATCH', path: '$.provenance' }
            ])
      ]
    } as const;
    for (const [name, expectedDifferences] of Object.entries(currentBlockingDifferenceSets)) {
      const actualDifferences = gate.surfaceDifferences
        .filter(difference => difference.surface === name)
        .map(({ kind, path }) => ({ kind, path }));
      const surfaceStatus = gate.surfaceGates.find(surface => surface.name === name)?.status;
      if (actualDifferences.length === 0) {
        expect(surfaceStatus, `${domain} ${name}`).toBe('PASS');
      } else {
        expect(actualDifferences, `${domain} ${name} difference set`).toEqual(expectedDifferences);
        expect(surfaceStatus, `${domain} ${name}`).toBe('FAIL');
      }
    }

    expect(gate.report.surfaceGates).toEqual(gate.surfaceGates);
    expect(gate.report.status).toBe(gate.surfaceDifferences.length === 0 ? 'PASS' : 'FAIL');
    expect(gate.selectedPeriod?.scope).toBe('SELECTED_PERIOD');
  });

  it('uses the required-surface inventory for runtime gate coverage', () => {
    for (const domain of ['CAREER', 'WEALTH'] as const) {
      const gate = runGoldenAcceptanceProductionGate(domain);
      const pipeline = createGoldenAcceptanceProductionPipeline(domain);
      const projections = pipeline.collect(pipeline.run());
      for (const surface of REQUIRED_SURFACES[domain]) {
        expect(gate.surfaceGates.find(item => item.name === surface), `${domain} ${surface}`).toBeDefined();
        expect(Object.prototype.hasOwnProperty.call(projections, surface), `${domain} ${surface}`).toBe(true);
        expect(projectionAt(projections, surface), `${domain} ${surface}`).not.toBeUndefined();
      }
    }

    const missingProjectionGate = buildRequiredSurfaceGates(
      ['reasoning-trace'],
      {},
      [{ surface: 'reasoning-trace', kind: 'MISSING', path: '$', reason: 'projection omitted' }],
      []
    );
    expect(missingProjectionGate).toEqual([{
      name: 'reasoning-trace',
      status: 'FAIL',
      details: '1 difference(s)'
    }]);
  });

  it('keeps difference-kind gate policies strict for trace, AI, JSON, and selected period', () => {
    const difference = (surface: string, kind: import('./goldenAcceptanceTypes').ParityDifference['kind']) => ({
      surface, kind, path: '$', reason: `${kind} injected for gate policy test`
    });

    expect(classifySurfaceGateStatus('reasoning-trace', [difference('reasoning-trace', 'STATUS_MISMATCH')])).toBe('FAIL');
    expect(classifySurfaceGateStatus('ai-context', [difference('ai-context', 'DANGLING_REFERENCE')])).toBe('FAIL');
    expect(classifySurfaceGateStatus(
      'ai-context',
      [difference('ai-context', 'OWNER_MISMATCH')],
      false,
      [],
      ['OWNER_MISMATCH']
    )).toBe('FAIL');
    expect(classifySurfaceGateStatus('json-export', [difference('json-export', 'STATUS_MISMATCH')])).toBe('FAIL');
    expect(classifySurfaceGateStatus('reasoning-trace', [{
      surface: 'reasoning-trace',
      kind: 'EVIDENCE_MISMATCH',
      path: '$.evidence',
      expected: [{ id: 'CANONICAL', resolution: 'RESOLVED' }],
      actual: [
        { id: 'CANONICAL', resolution: 'RESOLVED' },
        { id: 'TRACE-EXTRA', resolution: 'RESOLVED' }
      ],
      reason: 'trace-only resolved evidence'
    }], false, ['CANONICAL'], ['EVIDENCE_MISMATCH'])).toBe('BLOCKED');
    const indexedTraceDifference = {
      surface: 'reasoning-trace[0]',
      kind: 'EVIDENCE_MISMATCH' as const,
      path: '$.evidence',
      expected: [{ id: 'CANONICAL', resolution: 'RESOLVED' }],
      actual: [
        { id: 'CANONICAL', resolution: 'RESOLVED' },
        { id: 'TRACE-EXTRA', resolution: 'RESOLVED' }
      ],
      reason: 'indexed trace-only resolved evidence'
    };
    const indexedTraceGates = buildRequiredSurfaceGates(
      ['reasoning-trace'],
      { 'reasoning-trace': [] },
      [indexedTraceDifference],
      ['CANONICAL'],
      {
        'reasoning-trace': {
          differenceKinds: ['EVIDENCE_MISMATCH'],
          rationale: 'Only resolved trace-only references are blocked.'
        }
      }
    );
    expect(indexedTraceGates[0].status).toBe('BLOCKED');
    expect(buildGoldenAcceptanceReport(indexedTraceGates, [indexedTraceDifference], true).status).toBe('BLOCKED');
    expect(classifySurfaceGateStatus('reasoning-trace', [{
      surface: 'reasoning-trace',
      kind: 'EVIDENCE_MISMATCH',
      path: '$.evidence',
      expected: [{ id: 'CANONICAL', resolution: 'RESOLVED' }],
      actual: [
        { id: 'CANONICAL', resolution: 'RESOLVED' },
        { id: 'TRACE-EXTRA', resolution: 'DANGLING' }
      ],
      reason: 'trace-only dangling evidence'
    }], false, ['CANONICAL'], ['EVIDENCE_MISMATCH'])).toBe('FAIL');
    const exportResolutionOmission = {
      surface: 'json-export',
      kind: 'EVIDENCE_MISMATCH' as const,
      path: '$.evidence',
      expected: [{ id: 'E1', owner: 'CAREER', resolution: 'RESOLVED' }],
      actual: [{ id: 'E1', owner: 'CAREER' }],
      reason: 'JSON export omits the resolver annotation.'
    };
    expect(classifySurfaceGateStatus(
      'json-export',
      [exportResolutionOmission],
      false,
      [],
      ['EVIDENCE_MISMATCH']
    )).toBe('BLOCKED');
    expect(classifySurfaceGateStatus(
      'json-export',
      [difference('json-export', 'STATUS_MISMATCH')],
      false,
      [],
      ['EVIDENCE_MISMATCH', 'PROVENANCE_MISMATCH']
    )).toBe('FAIL');
    const selectedPeriodGate = buildRequiredSurfaceGates(
      ['selected-period-ui'],
      { 'selected-period-ui': {} },
      [difference('selected-period-ui', 'STATUS_MISMATCH')],
      []
    );
    expect(selectedPeriodGate).toEqual([{ name: 'selected-period-ui', status: 'FAIL', details: '1 difference(s)' }]);
    expect(buildRequiredSurfaceGates(
      ['selected-period-ui'],
      {},
      [difference('selected-period-ui', 'MISSING')],
      []
    )).toEqual([{ name: 'selected-period-ui', status: 'FAIL', details: '1 difference(s)' }]);
  });

  it('fails required surfaces that are absent from production projections', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const result = pipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const conclusionData = result.career.conclusionData;
    if (!conclusionData) throw new Error('Production fixture emitted no career conclusion data.');
    const withoutTrace = {
      ...result,
      career: {
        ...result.career,
        conclusionData: {
          ...conclusionData,
          reasoningTraceGraph: undefined
        }
      }
    };

    const gate = runGoldenAcceptanceProductionGate('CAREER', 'STANDARD', withoutTrace);
    expect(gate.surfaceDifferences).toContainEqual(expect.objectContaining({
      surface: 'reasoning-trace',
      kind: 'MISSING'
    }));
    expect(gate.surfaceGates.find(surface => surface.name === 'reasoning-trace')?.status).toBe('FAIL');
    expect(gate.report.status).toBe('FAIL');
  });

  it('makes any parity difference fail even when gates pass or block', () => {
    const difference = { surface: 'ui', kind: 'VALUE_MISMATCH' as const, path: '$.status', reason: 'status differs' };
    expect(buildGoldenAcceptanceReport([{ name: 'gate', status: 'PASS' }], [difference]).status).toBe('FAIL');
    expect(buildGoldenAcceptanceReport([{ name: 'gate', status: 'BLOCKED' }], [difference]).status).toBe('FAIL');
  });

  it('asserts selected-period projection against approved golden baseline', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('WEALTH');
    const result = pipeline.run();
    const projections = pipeline.collect(result);
    const selectedPeriod = projections['selected-period-ui'] as SelectedPeriodAcceptanceProjection;

    // Dimensions, interval, and relation are golden for the fixed fixture; evidence and provenance are runtime-derived.
    expect(selectedPeriod).toMatchObject({
      domain: SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.domain,
      scope: SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.scope,
      resultState: SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.resultState,
      careerQualificationStatus: SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.careerQualificationStatus
    });
    expect(selectedPeriod.wealthDimensions?.map(({ dimension, effect, dataStatus }) => ({ dimension, effect, dataStatus })))
      .toEqual(SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.wealthDimensions);
    expect(selectedPeriod.interval).toEqual(SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.interval);
    expect(selectedPeriod.temporalRelation).toBe(SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE.temporalRelation);
    expect(['PAST', 'CURRENT', 'FUTURE', 'UNKNOWN']).toContain(selectedPeriod.temporalRelation);
    expect(Array.isArray(selectedPeriod.evidence)).toBe(true);
    expect(Array.isArray(selectedPeriod.provenance)).toBe(true);
  });

  it('asserts selected-period projection against approved golden baseline for CAREER', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const result = pipeline.run();
    const projections = pipeline.collect(result);
    const selectedPeriod = projections['selected-period-ui'] as SelectedPeriodAcceptanceProjection;

    // Qualification status, interval, and relation are golden for the fixed fixture; evidence and provenance are runtime-derived.
    expect(selectedPeriod).toMatchObject({
      domain: SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.domain,
      scope: SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.scope,
      resultState: SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.resultState,
      careerQualificationStatus: SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.careerQualificationStatus
    });
    expect(selectedPeriod.interval).toEqual(SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.interval);
    expect(selectedPeriod.temporalRelation).toBe(SELECTED_PERIOD_CAREER_ACCEPTANCE_BASELINE.temporalRelation);
    expect(['PAST', 'CURRENT', 'FUTURE', 'UNKNOWN']).toContain(selectedPeriod.temporalRelation);
    expect(Array.isArray(selectedPeriod.evidence)).toBe(true);
    expect(Array.isArray(selectedPeriod.provenance)).toBe(true);
  });

  it('fails selected-period projections with dangling promise evidence IDs', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('WEALTH');
    const productionResult = pipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const selectedPeriod = productionResult.productAnalysis.selectedPeriod;
    if (!selectedPeriod || selectedPeriod.status !== 'OK') {
      throw new Error('Production fixture emitted no product selected-period synthesis.');
    }
    const corruptedResult = {
      ...productionResult,
      productAnalysis: {
        ...productionResult.productAnalysis,
        selectedPeriod: {
          ...selectedPeriod,
          synthesis: {
            ...selectedPeriod.synthesis,
            wealth: {
              ...selectedPeriod.synthesis.wealth,
              dimensions: {
                ...selectedPeriod.synthesis.wealth.dimensions,
                  GAINS: {
                    ...selectedPeriod.synthesis.wealth.dimensions.GAINS,
                    promiseEvidenceIds: ['DANGLING-PROMISE-EVIDENCE']
                  }
              }
            }
          }
        }
      }
    };

    const gate = runGoldenAcceptanceProductionGate('WEALTH', 'STANDARD', corruptedResult);
    expect(gate.surfaceDifferences).toContainEqual(expect.objectContaining({
      surface: 'selected-period-ui',
      kind: 'DANGLING_REFERENCE',
      actual: 'DANGLING-PROMISE-EVIDENCE'
    }));
    expect(gate.surfaceGates.find(item => item.name === 'selected-period-ui')?.status).toBe('FAIL');
  });

  it('fails selected-period evidence that resolves but has no provenance entry', () => {
    const record = { id: 'SELECTED-EVIDENCE-1', domain: 'WEALTH', source: 'WEALTH_SOURCE', ruleId: 'WEALTH_RULE' };
    const projection: SelectedPeriodAcceptanceProjection = {
      ...SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE,
      evidence: [{ id: record.id, owner: 'WEALTH', resolution: 'RESOLVED' }],
      provenance: []
    };
    const differences = selectedPeriodDifferences('WEALTH', projection, [record], [], []);
    expect(differences).toContainEqual(expect.objectContaining({
      surface: 'selected-period-ui',
      kind: 'DANGLING_REFERENCE',
      path: '$.provenance',
      actual: record.id
    }));
    const gates = buildRequiredSurfaceGates(
      ['selected-period-ui'],
      { 'selected-period-ui': projection },
      differences,
      []
    );
    expect(gates[0].status).toBe('FAIL');
  });

  it('reports duplicate evidence in selected-period projections', () => {
    const projection: SelectedPeriodAcceptanceProjection = {
      ...SELECTED_PERIOD_WEALTH_ACCEPTANCE_BASELINE,
      evidence: [
        { id: 'E1', owner: 'WEALTH' },
        { id: 'E1', owner: 'WEALTH' },
        { id: 'E2', owner: 'WEALTH' },
        { id: 'E2', owner: 'CAREER' }
      ],
      provenance: []
    };
    const differences = selectedPeriodDifferences('WEALTH', projection, [], [], []);
    expect(differences).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'DUPLICATE_EVIDENCE', actual: expect.any(Array) }),
      expect.objectContaining({ kind: 'OWNER_MISMATCH', actual: expect.objectContaining({ id: 'E2' }) })
    ]));
  });

  it('aggregates gates conservatively and blocks external/owner-gated gates', () => {
    expect(aggregateGateStatus([
      { name: 'required', status: 'PASS' }, { name: 'blocked-external', status: 'BLOCKED' }
    ])).toBe('BLOCKED');
    expect(aggregateGateStatus([
      { name: 'failed', status: 'FAIL' }, { name: 'not-run', status: 'NOT_RUN' }
    ])).toBe('FAIL');
    const report = buildGoldenAcceptanceReport([
      { name: 'swiss-jpl', status: 'BLOCKED' },
      { name: 'owner-gated-mechanisms', status: 'BLOCKED' }
    ]);
    expect(report.status).toBe('BLOCKED');
    expect(report.surfaceGates).toEqual(report.gates);
  });

  it('reports honest coverage for blocked adapter surfaces', () => {
    const report = buildGoldenAcceptanceReport([
      { name: 'report-renderer', status: 'BLOCKED', details: 'PR-8D adapter not yet implemented' },
      { name: 'app-controller-async-state', status: 'BLOCKED', details: 'PR-8D adapter not yet implemented' }
    ]);
    expect(report.status).toBe('BLOCKED');
    expect(report.gates).toHaveLength(2);
    expect(report.gates.every(g => g.status === 'BLOCKED')).toBe(true);
  });

  it('resolves a production-shaped reasoning graph through trace and production gates', () => {
    const pipeline = createGoldenAcceptanceProductionPipeline('CAREER');
    const productionResult = pipeline.run() as import('./goldenAcceptanceProductionHarness').GoldenAcceptanceProductionResult;
    const canonicalEvidenceId = productionResult.career.conclusionData
      ?.canonicalCareerFinalSynthesis?.evidenceIds[0];
    if (!canonicalEvidenceId) throw new Error('Production fixture emitted no canonical career evidence ID.');
    const resolvedEvidence = productionResult.career.evidence.find(item => item.id !== canonicalEvidenceId);
    if (!resolvedEvidence) throw new Error('Production fixture emitted no additional career evidence record.');

    const danglingId = 'TRACE-DANGLING-EV';
    const duplicatedId = 'DUPLICATE-EV-2';
    const wrongOwnerId = 'WRONG-OWNER-EV';
    const duplicateOne: DomainEvidence = { ...resolvedEvidence, id: duplicatedId };
    const duplicateTwo: DomainEvidence = { ...resolvedEvidence, id: duplicatedId, statement: `${resolvedEvidence.statement} duplicate` };
    const wrongOwnerEvidence: DomainEvidence = { ...resolvedEvidence, id: wrongOwnerId, domain: 'WEALTH' };
    const evidenceNode = (nodeId: string, evidenceId: string): ReasoningNode => ({
      nodeId,
      type: 'EVIDENCE',
      domain: 'CAREER',
      axis: 'NATAL',
      evidenceId,
      subjectKey: 'production-fixture',
      label: evidenceId
    });
    const reasoningTraceGraph = {
      traceId: 'CW-TRACE-CAREER',
      nodes: [
        evidenceNode('trace-dangling', danglingId),
        evidenceNode('trace-duplicate', duplicatedId),
        evidenceNode('trace-wrong-owner', wrongOwnerId),
        evidenceNode('trace-resolved', resolvedEvidence.id),
        {
          nodeId: 'trace-synthesis',
          type: 'SYNTHESIS',
          domain: 'CAREER',
          axis: 'FINAL',
          subjectKey: 'production-fixture',
          label: 'Career synthesis'
        }
      ] satisfies readonly ReasoningNode[],
      edges: []
    };
    const fixtureRun = {
      ...productionResult,
      career: {
        ...productionResult.career,
        evidence: [
          ...productionResult.career.evidence,
          duplicateOne,
          duplicateTwo,
          wrongOwnerEvidence
        ],
        conclusionData: {
          ...productionResult.career.conclusionData,
          reasoningTraceGraph
        }
      }
    };

    const projections = pipeline.collect(fixtureRun);
    const trace = projections['reasoning-trace'] as AcceptanceConclusion;
    expect(trace.evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: danglingId, resolution: 'DANGLING' }),
      expect.objectContaining({ id: duplicatedId, resolution: 'AMBIGUOUS' }),
      expect.objectContaining({ id: wrongOwnerId, resolution: 'OWNER_MISMATCH', owner: 'WEALTH' }),
      expect.objectContaining({ id: resolvedEvidence.id, resolution: 'RESOLVED', owner: 'CAREER' })
    ]));
    expect(trace.evidence.find(item => item.id === danglingId)).not.toHaveProperty('owner');
    expect(trace.evidence.find(item => item.id === duplicatedId)).not.toHaveProperty('owner');
    expect(trace.provenance.find(item => item.evidenceId === resolvedEvidence.id)).toMatchObject({
      owner: 'CAREER',
      source: resolvedEvidence.provenance?.source ?? resolvedEvidence.source,
      ruleId: resolvedEvidence.provenance?.ruleId ?? resolvedEvidence.ruleId,
      occurrence: resolvedEvidence.id
    });

    const canonical = projections.canonical as AcceptanceConclusion;
    expect(canonical.evidence.find(item => item.id === canonicalEvidenceId)).toMatchObject({
      id: canonicalEvidenceId,
      resolution: 'RESOLVED',
      owner: 'CAREER'
    });

    const gate = runGoldenAcceptanceProductionGate('CAREER', 'STANDARD', fixtureRun);
    expect(gate.surfaceDifferences).toEqual(expect.arrayContaining([
      expect.objectContaining({ surface: 'reasoning-trace', kind: 'DANGLING_REFERENCE', actual: danglingId }),
      expect.objectContaining({ surface: 'reasoning-trace', kind: 'AMBIGUOUS_EVIDENCE', actual: duplicatedId }),
      expect.objectContaining({ surface: 'reasoning-trace', kind: 'OWNER_MISMATCH', actual: wrongOwnerId })
    ]));
    expect(gate.surfaceGates.find(item => item.name === 'reasoning-trace')?.status).toBe('FAIL');
    expect(gate.report.gates.find(item => item.name === 'reasoning-trace')?.status).toBe('FAIL');
    expect(gate.report.status).toBe('FAIL');
  });
});
