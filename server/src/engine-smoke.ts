// Compiled Node smoke entry; never imported by the health-only app.
import { strict as assert } from 'node:assert';
import { calculateHoroscope } from '../../src/engine/astroEngine';
import { ensureSwissEphemerisAdapter } from '../../src/engine/ephemeris/swissEphemerisAdapter';
import { CANONICAL_BIRTH_DETAILS, CANONICAL_GOLDEN_EXPECTED, VAISHALI_BIRTH_DETAILS } from '../../src/test/fixtures/canonicalChart';
import { Planet } from '../../src/types';
import { executeAi03Explanation } from '../../src/ai/server/ai03Execution';

assert.equal(typeof executeAi03Explanation,'function');
await ensureSwissEphemerisAdapter();
const canonical = calculateHoroscope(CANONICAL_BIRTH_DETAILS);
const vaishali = calculateHoroscope(VAISHALI_BIRTH_DETAILS);
const assertAngle = (actual:number, expected:number, tolerance:number, label:string) => {
  assert.ok(Number.isFinite(actual) && Math.abs(((actual-expected+540)%360)-180)<=tolerance, label+' golden mismatch');
};
assertAngle(canonical.rasiChart.ascendantLongitude,CANONICAL_GOLDEN_EXPECTED.ascendantLongitude,0.000001,'Canonical ascendant');
// Both fixtures share UTC instant and ayanamsa; planetary positions are geocentric.
for (const planet of Object.values(Planet)) {
  const expected=CANONICAL_GOLDEN_EXPECTED.planets[planet];
  assertAngle(canonical.rasiChart.positions[planet].eclipticLongitude,expected,0.000001,'Canonical '+planet);
  assertAngle(vaishali.rasiChart.positions[planet].eclipticLongitude,expected,0.000001,'Vaishali '+planet);
}
// The location differs. A precise independently pinned Vaishali ascendant is
// not available in the repository fixture; retain a bounded geographic check
// rather than mislabel the Patna longitude as a Vaishali golden value.
assertAngle(vaishali.rasiChart.ascendantLongitude,CANONICAL_GOLDEN_EXPECTED.ascendantLongitude,1,'Vaishali ascendant proximity');
assert.notEqual(vaishali.rasiChart.ascendantLongitude,canonical.rasiChart.ascendantLongitude);
console.log('Node golden chart smoke passed');

// AI-05D: exercise the actual production-bundled calculation and serialization.
const { createTrustedAnalysisService } = await import('./analysis/trustedAnalysisService');
assert.equal(typeof createTrustedAnalysisService, 'function');
const { calculateTrustedSnapshot } = await import('./analysis/trustedSnapshot');
const { encodeSnapshot, decodeSnapshot } = await import('./analysis/snapshotStorage');
const trusted = await calculateTrustedSnapshot(
  { subject: 'smoke-user', tenantId: 'smoke-tenant', expiresAtMs: Date.now() + 60000 },
  CANONICAL_BIRTH_DETAILS, new Date('2026-12-27T00:00:00.000Z'), 'a'.repeat(40),
);
const restored = decodeSnapshot(JSON.parse(encodeSnapshot(trusted)), trusted.hash);
assert.ok(restored, 'Trusted snapshot storage round trip');
assert.equal(restored.snapshot.data.temporalState.asOf, '2026-12-27T00:00:00.000Z');
assertAngle(restored.snapshot.data.horoscope.rasiChart.ascendantLongitude,
  CANONICAL_GOLDEN_EXPECTED.ascendantLongitude, 0.000001, 'Trusted snapshot ascendant');
console.log('Node trusted snapshot smoke passed');

// AI-05E compiles the governance services into the production-mode Node smoke.
const { createGovernanceService } = await import('./governance/governanceService');
const { createGovernedAnalysisService } = await import('./governance/governedAnalysisService');
const { DEFAULT_GOVERNANCE_POLICY, validateGovernancePolicy } = await import('./governance/governancePolicy');
assert.equal(typeof createGovernanceService, 'function');
assert.equal(typeof createGovernedAnalysisService, 'function');
assert.match(validateGovernancePolicy(DEFAULT_GOVERNANCE_POLICY).fingerprint,/^[0-9a-f]{64}$/);
console.log('Node governance policy smoke passed');

// AI-05F: import the real composition in the Node build without contacting OpenAI.
const { createAi05fComposition } = await import('./ai/realExplanationService');
const { MAX_ESTIMATED_COST } = await import('./ai/openAiResponses');
assert.equal(typeof createAi05fComposition,'function');
assert.ok(MAX_ESTIMATED_COST <= DEFAULT_GOVERNANCE_POLICY.explanationCostMicrousd);
console.log('Node real LLM integration contract smoke passed (no network)');
