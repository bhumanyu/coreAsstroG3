/**
 * P2-11G Golden Chart Acceptance Fixtures for Career
 *
 * Deterministic fixture catalogue for end-to-end acceptance testing of interpretCareerV2.
 * Each scenario has a stable ID (G01-G21), human-readable description, explicit asOf/temporal context,
 * expected canonical outcome fields (using actual project enums), and explicit "not asserted / blocked" markers.
 *
 * Scenarios use the canonical chart unless a distinct repository chart is explicitly required.
 *
 * HARD CONSTRAINTS:
 * - Do NOT add producers or change the authority of canonical C11
 * - Production may enable dispositor contexts; do not treat configuration as refinement acceptance
 * - Do NOT reconstruct the pipeline inside the test; harness must invoke real interpretCareerV2
 * - Do NOT use buildGoldenCareerInterpretation as production entry point (it's a test fixture)
 * - Do NOT change public interpretCareerV2 return type or C11 authority
 * - Do NOT fabricate evidence identities, D10 correspondences, or rule IDs
 * - Missing data must remain UNAVAILABLE/NOT_PROVIDED, never negative
 * - A missing production dependency MUST become a visible BLOCKED gate
 */

import type { BirthDetails } from '../../../../types';
import type { DashaHierarchyResolutionStatus } from '../../../reasoning/reasoningTypes';
import {
  BOKARO_BIRTH_DETAILS,
  VAISHALI_BIRTH_DETAILS,
  VARUN_BIRTH_DETAILS
} from '../../../../test/fixtures/canonicalChart';
import { ProductMethodology } from '../../../../core/analysis/AnalysisContext';

/**
 * Golden Scenario Metadata
 */
export interface GoldenScenarioMetadata {
  readonly scenarioId: string;
  readonly description: string;
  readonly asOf?: string;
  readonly temporalContext: string;
  readonly expectedC11Fields: ExpectedC11Fields;
  readonly blockedFields: readonly string[];
  readonly notes?: string;
}

export interface ExpectedC11Fields {
  readonly finalStatus?: 'SUPPORTED' | 'CONDITIONALLY_SUPPORTED' | 'MIXED' | 'CHALLENGED' | 'INSUFFICIENT_DATA';
  readonly finalDirection?: 'SUPPORT' | 'CHALLENGE' | 'CONDITIONAL' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
  readonly finalStrength?: 'VERY_STRONG' | 'STRONG' | 'MODERATE' | 'MIXED' | 'WEAK' | 'VERY_WEAK' | 'UNDETERMINED';
  readonly confidence?: 'HIGH' | 'MEDIUM' | 'LOW';
  readonly natalDirection?: 'SUPPORT' | 'CHALLENGE' | 'CONDITIONAL' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
  readonly natalStrength?: 'VERY_STRONG' | 'STRONG' | 'MODERATE' | 'MIXED' | 'WEAK' | 'VERY_WEAK' | 'UNDETERMINED';
  readonly d10Direction?: 'SUPPORT' | 'CHALLENGE' | 'CONDITIONAL' | 'MIXED' | 'NEUTRAL' | 'UNAVAILABLE';
  readonly d10Effect?: 'QUALIFIES' | 'WEAKENS' | 'REINFORCES' | 'CONFLICTS' | 'INSUFFICIENT_DATA' | 'UNAVAILABLE' | 'UNKNOWN';
  readonly dashaEffect?: 'ACTIVATES' | 'PARTIALLY_ACTIVATES' | 'CHALLENGES' | 'DOES_NOT_ACTIVATE' | 'UNKNOWN' | 'INSUFFICIENT_DATA';
  readonly dashaResolutionStatus?: DashaHierarchyResolutionStatus;
  readonly timingStatus?: 'ACTIVE' | 'PARTIALLY_ACTIVE' | 'CHALLENGED' | 'NOT_ACTIVE' | 'UNKNOWN';
  readonly evidenceIdsCount?: number; // Minimum expected count (actual may be higher)
}

/**
 * Test Methodology (matches CareerDomainInterpreterV2.test.ts)
 */
export const GOLDEN_TEST_METHODOLOGY: ProductMethodology = Object.freeze({
  zodiacSystem: 'SIDEREAL',
  houseSystem: 'WHOLE_SIGN',
  ayanamsa: 'LAHIRI',
  calculationEngine: 'ASTRO_CORE_V1',
  rulesEngine: 'PARASHARA_CLASSICAL_RULES_V2',
  vargaRules: 'PARASHARA_D10_D2',
  dashaSystem: 'VIMSHOTTARI'
});

/**
 * G01: Strong natal support reflected in C11
 *
 * The intended acceptance contract requires a positive, strong natal promise.
 * The existing Vaishali repository chart is a distinct input, but its observed
 * natal direction is MIXED; it is not an accepted positive-promise fixture.
 */
export const G01_STRONG_NATAL: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G01',
  description: 'Strong natal support reflected in C11 final synthesis',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Vaishali repository chart at 2026-01-01',
  expectedC11Fields: Object.freeze({
    finalDirection: 'SUPPORT',
    finalStrength: 'STRONG',
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG'
  }),
  blockedFields: Object.freeze([]),
  notes: 'BLOCKED: the existing Vaishali chart produces MIXED/STRONG natal and MIXED/MIXED final output, not the required SUPPORT/STRONG pair. No approved positive strong-natal fixture is present.'
});

/**
 * G02: Challenging Dasha modifies activation without erasing natal promise
 *
 * Per C11-INV-01/04/07: Dasha challenge modifies timingStatus, not natalDirection.
 * Natal promise remains SUPPORT even during challenging Dasha.
 */
export const G02_CHALLENGING_DASHA: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G02',
  description: 'Challenging Dasha modifies activation without erasing natal promise (C11-INV-01/04/07)',
  asOf: '2040-01-01T00:00:00.000Z',
  temporalContext: 'Bokaro chart; Mercury MD, Saturn AD, Jupiter PD; C9 MD result is challenging',
  expectedC11Fields: Object.freeze({
    natalDirection: 'MIXED',
    natalStrength: 'MIXED',
    dashaEffect: 'CHALLENGES',
    timingStatus: 'CHALLENGED',
    finalDirection: 'MIXED',
    finalStrength: 'MIXED'
  }),
  blockedFields: Object.freeze(['dashaEffect', 'timingStatus']),
  notes: 'BLOCKED: the MD CHALLENGES / AD DOES_NOT_ACTIVATE combination has no approved CW-01 hierarchy row; C11 preserves an unresolved result.'
});

/**
 * G03: Conflicting D10 does not erase strong natal
 *
 * Per C11-INV-04: D10 challenge cannot override strong natal support to produce negative final direction.
 * C11-INV-10: Strong natal support (VERY_STRONG/STRONG) cannot be erased by D10 challenge alone.
 */
export const G03_CONFLICTING_D10: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G03',
  description: 'Conflicting D10 qualifies but does not erase strong natal (C11-INV-04)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Requires an approved chart with SUPPORT/STRONG natal and conflicting D10',
  expectedC11Fields: Object.freeze({
    natalDirection: 'SUPPORT',
    natalStrength: 'STRONG',
    d10Direction: 'CHALLENGE',
    d10Effect: 'CONFLICTS',
    finalDirection: 'SUPPORT',
    finalStrength: 'STRONG'
  }),
  blockedFields: Object.freeze([]),
  notes: 'BLOCKED: no approved conflicting-D10 chart is present. The existing Bokaro chart produces MIXED/INSUFFICIENT_DATA D10, not the required conflict.'
});

/**
 * G04: Mixed evidence survives into the trace
 *
 * Chart with both supporting and challenging factors. Validates that evidence list
 * contains both polarities and reasoning trace reflects mixed signals.
 */
export const G04_MIXED_EVIDENCE: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G04',
  description: 'Mixed evidence (supporting + challenging) survives into trace',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Bokaro repository chart with supporting and challenging evidence',
  expectedC11Fields: Object.freeze({
    finalDirection: 'MIXED',
    finalStrength: 'MIXED',
    evidenceIdsCount: 5 // Minimum: at least some evidence present
  }),
  blockedFields: Object.freeze([]),
  notes: 'Asserts non-empty support and challenge groups and their linkage to the exact MIXED/MIXED C11 result.'
});

/**
 * G05: Missing optional inputs → INSUFFICIENT_DATA/UNKNOWN, not negative
 *
 * Per C11-INV-05: Missing evidence ≠ negative evidence. Absence of data must not be treated as challenge.
 * Tests with missing Dasha or D10 inputs.
 */
export const G05_MISSING_OPTIONAL_INPUTS: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G05',
  description: 'Missing optional inputs (Dasha/D10) → UNAVAILABLE, not negative (C11-INV-05)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Dasha interpretation intentionally omitted from the scenario',
  expectedC11Fields: Object.freeze({
    natalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    natalStrength: 'MIXED', // or MODERATE
    dashaEffect: 'INSUFFICIENT_DATA',
    timingStatus: 'UNKNOWN'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Validates C11-INV-05: missing Dasha evidence remains unknown, not inactive or challenging.'
});

/**
 * G06: Mechanism refinement outputs (BLOCKED - no accepted refinement output)
 *
 * Canonical establishing provenance now lets the chart produce mechanism
 * candidates and non-vacuous UNCHANGED refinements, but no refinement produces
 * a mechanism, so there is still no accepted refinement output to verify.
 */
export const G06_MECHANISM_REFINEMENT: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G06',
  description: 'Mechanism refinement outputs (BLOCKED - candidates resolve but no refinement produces a mechanism)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    // No C11 fields expected for mechanism refinement
  }),
  blockedFields: Object.freeze([
    'mechanismRefinement',
    'orchestratorOutput'
  ]),
  notes: 'BLOCKED: the chart now yields 11 resolved mechanism candidates and 11 contract-valid UNCHANGED refinements, but every refinement leaves mechanism null; no accepted refinement output exists to verify.'
});

/**
 * G07: Qualified-mechanism outputs (BLOCKED - production acceptance missing)
 *
 * Owner authorization was granted by bhuma on 2026-11-22. Authorization does not
 * itself establish a production qualified-mechanism output or acceptance fixture.
 */
export const G07_QUALIFIED_MECHANISM: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G07',
  description: 'Qualified-mechanism outputs (BLOCKED - production acceptance missing)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    // No C11 fields expected for qualified mechanism
  }),
  blockedFields: Object.freeze([
    'qualifiedMechanism',
    'patternQualification',
    'orchestratorOutput'
  ]),
  notes: 'BLOCKED: owner authorization is recorded; no production qualified-mechanism output or golden acceptance case is present.'
});

/**
 * G08: Lagna/Moon source rules
 *
 * Validates that evidence from Lagna and Moon sources are correctly identified
 * and distinguished in the evidence trace.
 */
export const G08_LAGNA_MOON_SOURCES: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G08',
  description: 'Lagna/Moon source rules correctly identified in evidence',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    evidenceIdsCount: 5 // Minimum evidence present
  }),
  blockedFields: Object.freeze([]),
  notes: 'BLOCKED: production evidence includes Moon-linked identities but does not expose an exact Lagna source identity and root lineage.'
});

/**
 * G09: Duplicate evidence handled by identityKey dedup, no double count
 *
 * Per P2-09A namespace contract: identityKey is semantic key, deduplication prevents double counting.
 * Distinct occurrences with same identityKey should not inflate strength.
 */
export const G09_DUPLICATE_DEDUP: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G09',
  description: 'Duplicate evidence handled by identityKey dedup, no double count',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Chart with potential duplicate evidence (same factor, different occurrence)',
  expectedC11Fields: Object.freeze({
    evidenceIdsCount: 5 // Deduplicated count
  }),
  blockedFields: Object.freeze([]),
  notes: 'Injects a second occurrence with the same semantic identity into the production deduplicator and checks the merged trace.'
});

/**
 * G10: Identity mismatch stays unresolved
 *
 * When evidence identity keys do not match expected patterns, they should remain
 * unresolved rather than forcing a match.
 */
export const G10_IDENTITY_MISMATCH: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G10',
  description: 'Identity mismatch stays unresolved (not forced to match)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Chart with complex factor interactions',
  expectedC11Fields: Object.freeze({
    // No specific C11 fields; this is about internal evidence handling
  }),
  blockedFields: Object.freeze([]),
  notes: 'Injects an occurrence-ID-as-semantic-root mismatch into the production root-link validator and expects unresolved handling.'
});

/**
 * G11: Unrelated Dasha cannot activate natal promise
 *
 * Dasha planet unrelated to career factors should not produce activation.
 * Validates that dashaEffect is DOES_NOT_ACTIVATE or INSUFFICIENT_DATA.
 */
export const G11_UNRELATED_DASHA: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G11',
  description: 'Unrelated Dasha cannot activate natal promise',
  asOf: '2050-01-01T00:00:00.000Z', // Period with unrelated planet
  temporalContext: 'Varun repository chart at 2050-01-01; candidate period is inspected for relevance',
  expectedC11Fields: Object.freeze({
    natalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    dashaEffect: 'DOES_NOT_ACTIVATE', // or INSUFFICIENT_DATA
    timingStatus: 'NOT_ACTIVE' // or UNKNOWN
  }),
  blockedFields: Object.freeze([]),
  notes: 'BLOCKED: the available Varun 2050 period is marked career-relevant by C9; no unrelated-Dasha golden input is established.'
});

/**
 * G12: Profession analysis outputs (PASS - additive production projection)
 *
 * Profession analysis is an additive downstream producer. Its result or typed
 * failure is observable, while canonical C11 remains authoritative.
 */
export const G12_PROFESSION_ANALYSIS: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G12',
  description: 'Profession analysis outputs preserve C11 authority',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    // No C11 fields expected for profession analysis
  }),
  blockedFields: Object.freeze([]),
  notes: 'PASS: result or typed failure is exposed without allowing a downstream projection to replace C11.'
});

/**
 * G13: D10 unavailable stays not-provided
 *
 * When D10 chart is unavailable, d10Direction and d10Effect should be UNAVAILABLE,
 * not treated as CHALLENGE.
 */
export const G13_D10_UNAVAILABLE: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G13',
  description: 'D10 unavailable stays UNAVAILABLE, not CHALLENGE',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Bokaro repository chart with its D10 input explicitly omitted before interpretCareerV2',
  expectedC11Fields: Object.freeze({
    d10Direction: 'UNAVAILABLE',
    d10Effect: 'UNAVAILABLE'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Validates C11-INV-05: omitted D10 is UNAVAILABLE, not negative evidence.'
});

/**
 * G14: AI context/UI do not override canonical C11
 *
 * Validates that AI context and UI view models do not modify the canonical C11 result.
 * C11 remains authoritative regardless of downstream AI/UI processing.
 */
export const G14_AI_UI_OVERRIDE: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G14',
  description: 'AI context/UI do not override canonical C11 (C11 remains authoritative)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Varun repository chart with planetary fact and position records reordered before the production call',
  expectedC11Fields: Object.freeze({
    finalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    finalStrength: 'MIXED', // or MODERATE
    confidence: 'MEDIUM'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Validates that C11 is authoritative; AI/UI are read-only projections.'
});

/**
 * G15: Deterministic repetition
 *
 * Run interpretCareerV2 twice with identical inputs. Output should be byte-identical
 * after normalization (C11-INV-11: deterministic output).
 */
export const G15_DETERMINISTIC_REPETITION: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G15',
  description: 'Deterministic repetition: interpretCareerV2 produces identical output on repeated calls',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    finalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    finalStrength: 'MIXED', // or MODERATE
    confidence: 'MEDIUM'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Validates C11-INV-11: Deterministic output for identical inputs.'
});

/**
 * G16: Input permutation on semantically unordered collections
 *
 * Reorder evidence arrays or relatedEvidenceIds. Conclusion and evidence links
 * should remain unchanged after normalization with collision-safe sort keys.
 */
export const G16_INPUT_PERMUTATION: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G16',
  description: 'Input permutation on semantically unordered collections (normalized output unchanged)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    finalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    finalStrength: 'MIXED', // or MODERATE
    confidence: 'MEDIUM'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Runs interpretCareerV2 twice with a real reversed record order and compares normalized C11 and evidence outputs.'
});

/**
 * G17: Malformed temporal data follows validation/unavailable behavior
 *
 * Invalid asOf date or malformed temporal state should trigger validation error
 * or UNAVAILABLE status, not fabricate data.
 */
export const G17_MALFORMED_TEMPORAL: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G17',
  description: 'Malformed temporal data follows validation/unavailable behavior',
  asOf: 'invalid-date', // Malformed date string
  temporalContext: 'Invalid asOf date string',
  expectedC11Fields: Object.freeze({}),
  blockedFields: Object.freeze([]),
  notes: 'Passes malformed context.asOf directly to interpretCareerV2 after valid context setup and asserts the production boundary throws.'
});

/**
 * G18: Trajectory/Events outputs (PASS - trajectory/events engines wired in production)
 *
 * buildCareerTrajectory and buildCareerEvents from P2-09A/P2-09B.
 * Wired into production path in commit a8e0172 as downstream consumers of C11 and C9.
 * Expected to be present in conclusionData.careerTrajectory and conclusionData.careerEvents.
 */
export const G18_TRAJECTORY_EVENTS: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G18',
  description: 'Trajectory/Events outputs (PASS - trajectory/events engines wired in production)',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    // Trajectory/events are downstream consumers, not C11 fields
    // Test asserts presence in conclusionData.careerTrajectory and conclusionData.careerEvents
  }),
  blockedFields: Object.freeze([]),
  notes: 'PASS: trajectory and events are downstream consumers and do not replace C11.'
});

/**
 * G19: Orchestrator foundation outputs (PASS - additive production foundation)
 *
 * The foundation is available to the production entry point. It supplies
 * structural lineage but remains additive: canonical C11 is still the only
 * authoritative career conclusion.
 */
export const G19_ORCHESTRATOR_FOUNDATION: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G19',
  description: 'Foundation relationship mappings are available without replacing C11',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    // No C11 fields expected for orchestrator foundation
  }),
  blockedFields: Object.freeze([]),
  notes: 'PASS: foundation lineage is produced in the real entry point; refinement activation remains separately blocked by G06.'
});

/**
 * G20: interpretCareerV2 + CW-01 compatibility preserved
 *
 * Validates that interpretCareerV2 preserves CW-01 reasoning hierarchy compatibility.
 * reasoningVersion should be 'CW-01' and reasoning trace should be present.
 */
export const G20_CW01_COMPATIBILITY: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G20',
  description: 'interpretCareerV2 + CW-01 compatibility preserved',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart',
  expectedC11Fields: Object.freeze({
    finalDirection: 'MIXED', // Canonical chart produces MIXED (actual behavior)
    finalStrength: 'MIXED', // or MODERATE
    confidence: 'MEDIUM'
  }),
  blockedFields: Object.freeze([]),
  notes: 'Validates that reasoningVersion is CW-01 and reasoning trace is present.'
});

/**
 * G21: Fail-closed negative fixture - non-overlapping evidenceIds/natalRootIds
 *
 * Validates that when a trajectory opportunity's evidenceIds do not overlap with
 * activating Dasha period's natalRootIds, no CAREER_OPPORTUNITY_WINDOW event is produced.
 * This is a fail-closed test: missing overlap must NOT fabricate events.
 *
 * This scenario is tested at the buildCareerEvents unit level with the real production
 * input shape, as it cannot be reliably produced through interpretCareerV2 inputs alone.
 */
export const G21_FAIL_CLOSED_NON_OVERLAP: GoldenScenarioMetadata = Object.freeze({
  scenarioId: 'G21',
  description: 'Fail-closed: Non-overlapping evidenceIds/natalRootIds produces no opportunity events',
  asOf: '2026-01-01T00:00:00.000Z',
  temporalContext: 'Standard canonical chart - tested at unit level',
  expectedC11Fields: Object.freeze({
    // This scenario is tested at buildCareerEvents unit level
    // See careerEventEngine.test.ts for the actual test implementation
  }),
  blockedFields: Object.freeze([]),
  notes: 'Fail-closed test: Validated at buildCareerEvents unit level with real production input shape. See careerEventEngine.test.ts for implementation.'
});

/**
 * Complete fixture catalogue
 */
export const GOLDEN_SCENARIOS: readonly GoldenScenarioMetadata[] = Object.freeze([
  G01_STRONG_NATAL,
  G02_CHALLENGING_DASHA,
  G03_CONFLICTING_D10,
  G04_MIXED_EVIDENCE,
  G05_MISSING_OPTIONAL_INPUTS,
  G06_MECHANISM_REFINEMENT,
  G07_QUALIFIED_MECHANISM,
  G08_LAGNA_MOON_SOURCES,
  G09_DUPLICATE_DEDUP,
  G10_IDENTITY_MISMATCH,
  G11_UNRELATED_DASHA,
  G12_PROFESSION_ANALYSIS,
  G13_D10_UNAVAILABLE,
  G14_AI_UI_OVERRIDE,
  G15_DETERMINISTIC_REPETITION,
  G16_INPUT_PERMUTATION,
  G17_MALFORMED_TEMPORAL,
  G18_TRAJECTORY_EVENTS,
  G19_ORCHESTRATOR_FOUNDATION,
  G20_CW01_COMPATIBILITY,
  G21_FAIL_CLOSED_NON_OVERLAP
]);

/**
 * Distinct repository chart inputs for golden scenarios.
 */
export const SCENARIO_BIRTH_DETAILS: Record<string, Partial<BirthDetails>> = Object.freeze({
  G01: VAISHALI_BIRTH_DETAILS,
  G02: BOKARO_BIRTH_DETAILS,
  G03: BOKARO_BIRTH_DETAILS,
  G04: BOKARO_BIRTH_DETAILS,
  G08: BOKARO_BIRTH_DETAILS,
  G09: BOKARO_BIRTH_DETAILS,
  G10: VARUN_BIRTH_DETAILS,
  G11: VARUN_BIRTH_DETAILS,
  G13: BOKARO_BIRTH_DETAILS,
  G16: VARUN_BIRTH_DETAILS
});

/**
 * Scenario status enum for test reporting
 */
export type ScenarioStatus = 'PASS' | 'FAIL' | 'BLOCKED' | 'SKIPPED';

/**
 * Scenario result with optional level marker
 */
export interface ScenarioResult {
  readonly scenarioId: string;
  readonly status: ScenarioStatus;
  readonly level?: 'ACCEPTANCE' | 'UNIT';
  readonly productionEntryPoint: string;
  readonly expected: ExpectedC11Fields;
  readonly actual?: ExpectedC11Fields;
  readonly traceCheck: boolean;
  readonly reason?: string;
  readonly blockedDependency?: string;
}
