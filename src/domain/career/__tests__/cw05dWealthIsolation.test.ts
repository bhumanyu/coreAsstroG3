import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Planet } from '../../../types';
import type { SelectedPeriodActivationContext } from '../../../core/analysis';
import { calculateHoroscope } from '../../../engine/astroEngine';
import {
  CANONICAL_BIRTH_DETAILS,
  CANONICAL_UTC_INSTANT
} from '../../../test/fixtures/canonicalChart';
import { createAnalysisContext } from '../../../core/analysis/analysisContextFactory';
import { resolveAnalysisTemporalState } from '../../../core/analysis/resolveAnalysisTemporalState';
import type { DomainReasoningOptions } from '../../reasoning/reasoningTypes';
import { interpretWealthV2 } from '../../wealth/WealthDomainInterpreterV2';
import type {
  DashaAntardashaInterpretation,
  DashaInterpretationEvidence,
  DashaMahadashaInterpretation
} from '../../../engine/dashaInterpretation/dashaInterpretationTypes';
import { createDomainEvidence } from '../../interpretation/DomainEvidence';
import type { DomainEvidence } from '../../interpretation/DomainEvidence';
import { evaluateSelectedWealthPeriodActivation } from '../../wealth/selectedWealthDashaActivation';
import {
  SELECTED_PERIOD_CONTEXT_VERSION
} from '../../../core/analysis';
import { MD_AD_PERIOD_RESOLVER_VERSION } from '../../../core/analysis/selectedMdAdPeriod';

/**
 * CW-05D Wealth isolation regression.
 *
 * Career-only scope: the C5 qualified-aspect evidence, C6 resolved-empty
 * semantics, and C9 conditional eligibility marker must produce zero Wealth
 * output delta. These tests pin the Wealth selected-period activation
 * vocabulary (ACTIVATES / PROMISE_NOT_LINKED / UNKNOWN /
 * PARTIALLY_ACTIVATES) and assert the Wealth result carries no Career
 * artifacts.
 */

function dashaEvidence(
  ruleId: string,
  effect: DashaInterpretationEvidence['effect'],
  houses: number[],
  planets: Planet[] = []
): DashaInterpretationEvidence {
  return {
    ruleId,
    type: 'HOUSE_DOMAIN',
    level: 'MAHADASHA',
    planets,
    houses,
    statement: `fixture ${ruleId}`,
    effect,
    source: 'test-fixture'
  };
}

function makeContext(
  mdEvidence: readonly DashaInterpretationEvidence[],
  adEvidence: readonly DashaInterpretationEvidence[] = [],
  mdPlanet: Planet = Planet.SATURN,
  adPlanet: Planet = Planet.MERCURY
): SelectedPeriodActivationContext {
  const mdId = 'md-1';
  const adId = 'ad-1';
  const mdNode = {
    planet: mdPlanet,
    evidence: mdEvidence,
    start: '2020-01-01T00:00:00.000Z',
    end: '2039-01-01T00:00:00.000Z'
  } as unknown as DashaMahadashaInterpretation;
  const adNode = {
    planet: adPlanet,
    evidence: adEvidence,
    start: '2025-01-01T00:00:00.000Z',
    end: '2027-01-01T00:00:00.000Z'
  } as unknown as DashaAntardashaInterpretation;
  const selectedPeriodId = `pba-period:${SELECTED_PERIOD_CONTEXT_VERSION}:${encodeURIComponent(mdId)}:${encodeURIComponent(adId)}`;
  return {
    contextVersion: SELECTED_PERIOD_CONTEXT_VERSION,
    dashaSystem: 'VIMSHOTTARI' as const,
    level: 'MD_AD',
    selectedPeriodId,
    resolverVersion: MD_AD_PERIOD_RESOLVER_VERSION,
    analysisAsOf: '2026-01-01T00:00:00.000Z',
    temporalRelation: 'CURRENT',
    intervalSemantics: '[start,end)',
    interval: { start: '2025-01-01T00:00:00.000Z', end: '2027-01-01T00:00:00.000Z' },
    mahadasha: {
      id: mdId,
      planet: mdPlanet,
      start: '2020-01-01T00:00:00.000Z',
      end: '2039-01-01T00:00:00.000Z'
    },
    antardasha: {
      id: adId,
      mahadashaId: mdId,
      planet: adPlanet,
      start: '2025-01-01T00:00:00.000Z',
      end: '2027-01-01T00:00:00.000Z'
    },
    mahadashaNode: mdNode,
    antardashaNode: adNode
  } as unknown as SelectedPeriodActivationContext;
}

function promise(
  id: string,
  dimension: DomainEvidence['dimension'],
  house: number,
  planet: Planet
): DomainEvidence {
  return createDomainEvidence({
    id,
    sourceType: 'HOUSE',
    domain: 'WEALTH',
    role: 'PRIMARY',
    phase: 'NATAL_PROMISE',
    source: 'D1',
    statement: `${dimension} promise fixture`,
    polarity: 'SUPPORTING',
    strength: 'STRONG',
    priority: 90,
    relatedEvidenceIds: [],
    dimension,
    house,
    planet
  });
}

const ALL_DIMENSIONS = ['ACCUMULATION', 'GAINS', 'FORTUNE', 'SPECULATION'] as const;

describe('CW-05D Wealth isolation regression', () => {
  it('wealth promise-linked dasha evidence preserves per-level effects under the strict hierarchy', () => {
    const result = evaluateSelectedWealthPeriodActivation({
      selectedPeriod: makeContext(
        [dashaEvidence('MD_2H_SUPPORT', 'SUPPORT', [2])],
        [dashaEvidence('AD_2H_SUPPORT', 'SUPPORT', [2])]
      ),
      wealthEvidence: [promise('NATAL_ACC', 'ACCUMULATION', 2, Planet.SATURN)]
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // MD ACTIVATES + AD ACTIVATES is not a CW-01-approved row: the combined
    // effect stays unresolved while per-level effects remain auditable.
    expect(result.value.dimensions.ACCUMULATION.effect).toBeNull();
    expect(result.value.dimensions.ACCUMULATION.finalEffect).toBeNull();
    expect(result.value.dimensions.ACCUMULATION.resolutionStatus).toBe('NOT_ASSESSED');
    expect(result.value.dimensions.ACCUMULATION.linkageStatus).toBe('LINKED');
    expect(result.value.dimensions.ACCUMULATION.md.effect).toBe('ACTIVATES');
    expect(result.value.dimensions.ACCUMULATION.ad.effect).toBe('ACTIVATES');
    expect(result.value.dimensions.ACCUMULATION.insufficientReason).toBe('LINKED');
  });

  it('wealth promise without period linkage → PROMISE_NOT_LINKED', () => {
    const result = evaluateSelectedWealthPeriodActivation({
      selectedPeriod: makeContext(
        [dashaEvidence('MD_11H_CHALLENGE', 'CHALLENGE', [11])],
        [dashaEvidence('AD_11H_CHALLENGE', 'CHALLENGE', [11])]
      ),
      wealthEvidence: [promise('NATAL_ACC', 'ACCUMULATION', 2, Planet.SATURN)]
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.dimensions.ACCUMULATION.insufficientReason).toBe('PROMISE_NOT_LINKED');
    expect(result.value.dimensions.ACCUMULATION.effect).not.toBe('CHALLENGES');
  });

  it('wealth linked neutral-only evidence retains MD-level UNKNOWN without a hierarchy result', () => {
    const result = evaluateSelectedWealthPeriodActivation({
      selectedPeriod: makeContext([dashaEvidence('MD_2H_NEUTRAL', 'NEUTRAL', [2])]),
      wealthEvidence: [promise('NATAL_ACC', 'ACCUMULATION', 2, Planet.SATURN)]
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.dimensions.ACCUMULATION.effect).toBeNull();
    expect(result.value.dimensions.ACCUMULATION.linkageStatus).toBe('LINKED');
    expect(result.value.dimensions.ACCUMULATION.resolutionStatus).toBeUndefined();
    expect(result.value.dimensions.ACCUMULATION.md.effect).toBe('UNKNOWN');
    expect(result.value.dimensions.ACCUMULATION.insufficientReason).toBe('LINKED');
  });

  it('wealth linked support + challenge evidence retains the MD-level partial effect without a hierarchy result', () => {
    const result = evaluateSelectedWealthPeriodActivation({
      selectedPeriod: makeContext([
        dashaEvidence('MD_2H_SUPPORT', 'SUPPORT', [2]),
        dashaEvidence('MD_2H_CHALLENGE', 'CHALLENGE', [2])
      ]),
      wealthEvidence: [promise('NATAL_ACC', 'ACCUMULATION', 2, Planet.SATURN)]
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.dimensions.ACCUMULATION.effect).toBeNull();
    expect(result.value.dimensions.ACCUMULATION.linkageStatus).toBe('LINKED');
    expect(result.value.dimensions.ACCUMULATION.resolutionStatus).toBeUndefined();
    expect(result.value.dimensions.ACCUMULATION.md.effect).toBe('PARTIALLY_ACTIVATES');
  });

  it('career-side artifacts never enter the Wealth result and evaluation is deterministic', () => {
    const selectedPeriod = makeContext(
      [dashaEvidence('MD_2H_SUPPORT', 'SUPPORT', [2])],
      [dashaEvidence('AD_2H_SUPPORT', 'SUPPORT', [2])]
    );
    const wealthEvidence = [promise('NATAL_ACC', 'ACCUMULATION', 2, Planet.SATURN)];

    const first = evaluateSelectedWealthPeriodActivation({
      selectedPeriod,
      wealthEvidence
    });
    const second = evaluateSelectedWealthPeriodActivation({
      selectedPeriod,
      wealthEvidence
    });

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (!first.ok || !second.ok) return;

    // Identical inputs → identical outputs (no hidden career state).
    expect(second.value).toEqual(first.value);

    // The Wealth result shape carries no Career CW-05D artifacts.
    const serialized = JSON.stringify(first.value);
    expect(serialized).not.toContain('activationEligibility');
    expect(serialized).not.toContain('careerHouseAspects');
    expect(serialized).not.toContain('CONDITIONAL_ASPECT');
    expect(serialized).not.toContain('C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK');

    for (const dimension of ALL_DIMENSIONS) {
      expect(first.value.dimensions[dimension]).not.toHaveProperty('activationEligibility');
    }
  });

  it('canonical Wealth V2 interpretation is byte-for-byte identical to the pre-CW-05D baseline', () => {
    // CW-05D touched zero Wealth production files, so the canonical-pipeline
    // output must serialize identically to the pre-CW-05D baseline. The
    // snapshot pins the full serialized interpretation — any Wealth delta
    // (including key-order or diagnostic changes) fails this test.
    const horoscope = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
    const context = createAnalysisContext({
      asOf: CANONICAL_UTC_INSTANT,
      methodology: {
        zodiacSystem: 'SIDEREAL',
        houseSystem: 'WHOLE_SIGN',
        ayanamsa: 'LAHIRI',
        calculationEngine: 'ASTRO_CORE_V1',
        rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
        vargaRules: 'PARASHARA_D10_D2',
        dashaSystem: 'VIMSHOTTARI'
      }
    });
    const options: DomainReasoningOptions = {
      context,
      temporalState: resolveAnalysisTemporalState(horoscope, context)
    };

    // generatedAt is wall-clock volatile; every other byte is pinned.
    const serialized = JSON.stringify(interpretWealthV2(horoscope, options))
      .replace(/"generatedAt":"[^"]+"/g, '"generatedAt":"<GENERATED_AT>"');
    // Snapshot diffs require review of semantic output changes — regeneration
    // is a reviewed decision, not automatic. Do not normalize asOf, dasha
    // interval timestamps, or other derived values; they are intentional
    // regression anchors.
    expect(serialized).toMatchSnapshot();
  });

  it('no Wealth-domain source file contains CW-05D Career artifacts', () => {
    // Enumerates every Wealth surface file and asserts zero CW-05D markers —
    // the static counterpart of the byte-for-byte golden pin above.
    const testDir = dirname(fileURLToPath(import.meta.url));
    const wealthRoots = [
      join(testDir, '..', '..', 'wealth'),                    // src/domain/wealth
      join(testDir, '..', '..', 'careerWealth'),              // src/domain/careerWealth
      join(testDir, '..', '..', 'timing', 'careerWealthTiming'),
      join(testDir, '..', '..', '..', 'components', 'wealth'),
      join(testDir, '..', '..', '..', 'product', 'analysis')
    ];
    const forbiddenMarkers = [
      'activationEligibility',
      'careerHouseAspects',
      'CONDITIONAL_ASPECT',
      'C9_SUPPORTING_QUALIFIED_ASPECT_FALLBACK'
    ];

    const offenders: string[] = [];
    const scan = (dir: string): void => {
      for (const entry of readdirSync(dir)) {
        const path = join(dir, entry);
        if (statSync(path).isDirectory()) {
          // The guard targets source files; test-infrastructure files under
          // __tests__ (e.g., src/product/analysis/__tests__/careerLocaleFieldInventory.ts)
          // legitimately reference Career field names and are not Wealth-domain
          // source surfaces.
          if (entry !== '__tests__') scan(path);
          continue;
        }
        if (!/\.(ts|tsx)$/.test(entry)) continue;
        const source = readFileSync(path, 'utf8');
        for (const marker of forbiddenMarkers) {
          if (source.includes(marker)) {
            offenders.push(`${relative(testDir, path)}: ${marker}`);
          }
        }
      }
    };
    for (const root of wealthRoots) {
      scan(root);
    }

    expect(offenders).toEqual([]);
  });
});
