/**
 * PBA-04 Part 3: Real detector→qualification→resolution integration test
 *
 * This integration test uses the REAL detector, qualification registry, and resolver
 * for a controlled chart fixture (Jupiter-Ketu chart).
 *
 * Asserts the observed state at each stage against the documented investigation in
 * docs/product/period-based-career-wealth/PBA-01-FEATURE-CONTRACT-AND-SOURCE-AUDIT.md section 8.1:
 * - Detection yields exactly the CAREER_HOUSE_NETWORK pattern with houses [1,3,5,6,7,8,9,10,11,12]
 * - Qualification is INSUFFICIENT_DATA because Jupiter has fully assessed weak condition
 * - Fully assessed weak planetary condition makes the pattern INSUFFICIENT_DATA
 * - P2-02 admits contextual houses, forming a CLUSTER; grounded C4 directions
 *   leave no eligible hub or dusthana mechanism pair. Qualification is a separate gate.
 *
 * This test asserts the qualification gate end state, not that a career mechanism exists.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateHoroscope
} from '../../../engine/astroEngine';

import {
  CANONICAL_BIRTH_DETAILS
} from '../../../test/fixtures/canonicalChart';

import {
  buildCanonicalCareerFoundation
} from '../orchestration/canonicalCareerFoundationBuilder';

describe('PBA-04 Part 3: Real integration test (detector→qualification→resolution)', () => {
  it('asserts current qualification gating for the Jupiter-Ketu chart', async () => {
    // Stage 1: Use the real CANONICAL_BIRTH_DETAILS horoscope
    const horoscope = await calculateHoroscope(CANONICAL_BIRTH_DETAILS);

    // Stage 2: Build the canonical career foundation (REAL detector→qualification→resolution)
    const canonicalCareerFoundation = buildCanonicalCareerFoundation({
      horoscope,
      enableDispositorContexts: false // Production default
    });

    // Stage 3: Assert detection yields exactly CAREER_HOUSE_NETWORK pattern with houses [1,3,5,6,7,8,9,10,11,12]
    expect(canonicalCareerFoundation.patternCandidates).toHaveLength(1);
    const pattern = canonicalCareerFoundation.patternCandidates[0];
    expect(pattern.classification).toBe('CAREER_HOUSE_NETWORK');
    expect(pattern.sourcePattern.houses).toEqual([1, 3, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(pattern.sourcePattern.topology).toBe('CLUSTER');

    // Stage 4: A fully assessed weak Jupiter condition is a known disqualifier.
    expect(canonicalCareerFoundation.patternQualifications).toHaveLength(1);
    const qualification = canonicalCareerFoundation.patternQualifications[0];
    expect(qualification.status).toBe('INSUFFICIENT_DATA');

    // Stage 5: corrected directional provenance has no 8↔10 or 12↔10
    // mechanism-establishing edge, and this CLUSTER is not a STAR.
    expect(canonicalCareerFoundation.resolvedMechanisms).toHaveLength(0);
    // INSUFFICIENT_DATA is not the UNQUALIFIED gating branch. It must emit no
    // mechanism-resolution diagnostic and leave resolution empty.
    expect(
      canonicalCareerFoundation.diagnostics.some(
        d => d.diagnosticId ===
          `ORCHESTRATION_UNQUALIFIED_PATTERN_MECHANISM_${pattern.patternId}`
      )
    ).toBe(false);
    expect(
      canonicalCareerFoundation.diagnostics.some(
        d => d.diagnosticId.startsWith('ORCHESTRATION_UNQUALIFIED_PATTERN_MECHANISM_')
      )
    ).toBe(false);
  });
});
