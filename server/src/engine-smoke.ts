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
