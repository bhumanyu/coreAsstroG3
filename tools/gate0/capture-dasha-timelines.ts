import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  calculateIndependentOracleTimeline,
  ORACLE_SEQUENCE,
  validateOracleCorpusCoverage,
  type OracleCaptureCase
} from './oracles/vimshottariOracle.ts';
import { GATE0_ROOT } from './lib/util.ts';

const CAPTURE_ID = 'CAPTURE-DASHA-TIMELINES-2026-12-04';
const sourceVersion = '1.0.0';
const span = 360 / 27;
const moonLongitudes = ORACLE_SEQUENCE.map((_, index) => index * span);

const baseCases = ORACLE_SEQUENCE.map((_, index) => {
  const birth = `2000-01-01T00:00:${String(index).padStart(2, '0')}.000Z`;
  const until = '2120-01-01T00:00:00.000Z';
  const moon = moonLongitudes[index];
  const timeline = calculateIndependentOracleTimeline(birth, until, moon);
  return {
    caseId: `DASHA-TIMELINE-${index + 1}-${timeline.startLord}`,
    birthDateTime: birth,
    until,
    moonSiderealLongitude: moon,
    startLord: timeline.startLord,
    birthBalanceFraction: timeline.birthBalanceFraction,
    nakshatraBoundaryCase: index < 3,
    timeline
  };
});

const boundaryCases = [
  { caseId: 'DASHA-BOUNDARY-APPROX-ONE', moon: 0.000001, until: '2020-01-01T00:00:00Z' },
  { caseId: 'DASHA-BOUNDARY-APPROX-ZERO', moon: 13.333333333333332 - 0.000001, until: '2020-01-01T00:00:00Z' },
  { caseId: 'DASHA-BOUNDARY-EXACT', moon: 13.333333333333334, until: '2020-01-01T00:00:00Z' }
].map((caseDef, index) => {
  const birth = `2001-01-01T00:00:${String(index).padStart(2, '0')}.000Z`;
  const timeline = calculateIndependentOracleTimeline(birth, caseDef.until, caseDef.moon);
  return {
    caseId: caseDef.caseId,
    birthDateTime: birth,
    until: caseDef.until,
    moonSiderealLongitude: caseDef.moon,
    startLord: timeline.startLord,
    birthBalanceFraction: timeline.birthBalanceFraction,
    nakshatraBoundaryCase: true,
    timeline
  };
});

const cutoffCases = [
  { caseId: 'DASHA-CUTOFF-MD', until: '2007-01-01T00:00:00Z', moon: 0 },
  { caseId: 'DASHA-CUTOFF-AD', until: '2001-08-01T00:00:00Z', moon: 20 },
  { caseId: 'DASHA-CUTOFF-PD', until: '2000-08-01T00:00:00Z', moon: 40 }
].map((caseDef, index) => {
  const birth = `2000-01-01T00:00:${String(index).padStart(2, '0')}.000Z`;
  const timeline = calculateIndependentOracleTimeline(birth, caseDef.until, caseDef.moon);
  return {
    caseId: caseDef.caseId,
    birthDateTime: birth,
    until: caseDef.until,
    moonSiderealLongitude: caseDef.moon,
    startLord: timeline.startLord,
    birthBalanceFraction: timeline.birthBalanceFraction,
    nakshatraBoundaryCase: false,
    cutoffLevel: caseDef.caseId.endsWith('PD') ? 'PD' : caseDef.caseId.endsWith('AD') ? 'AD' : 'MD',
    timeline
  };
});

const cases: readonly OracleCaptureCase[] = [
  ...baseCases,
  ...boundaryCases,
  ...cutoffCases
] as readonly OracleCaptureCase[];
const corpusIssues = validateOracleCorpusCoverage(cases);
if (corpusIssues.length > 0) {
  throw new Error(`Independent Dasha corpus incomplete: ${corpusIssues.join(', ')}`);
}

const artifact = {
  schemaVersion: 1,
  captureId: CAPTURE_ID,
  sourceName: 'Independent Vimshottari timeline oracle',
  sourceVersion,
  methodology: 'Frozen MD/AD/PD timelines computed with independent sequence/duration arithmetic, 365.25-day year convention, and known-birth-balance cases.',
  independenceStatement: 'Expected timelines were generated only by tools/gate0/oracles/vimshottariOracle.ts; no production Vimshottari or referenceDasha/grid dasha implementation was imported.',
  sourceArtifactSha256: '',
  cases
};
const sourceArtifactSha256 = createHash('sha256')
  .update(JSON.stringify(cases))
  .digest('hex');
const finalArtifact = { ...artifact, sourceArtifactSha256 };

mkdirSync(join(GATE0_ROOT, 'captures'), { recursive: true });
const capturePath = join(GATE0_ROOT, 'captures/dasha-timelines.v1.json');
writeFileSync(
  capturePath,
  JSON.stringify(finalArtifact, null, 2) + '\n',
  'utf8'
);

const manifestPath = join(GATE0_ROOT, 'captures/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
  generatedAtTool?: string;
  generatedBy?: Record<string, string>;
  files: Record<string, unknown>;
};
const captureBytes = readFileSync(capturePath);
manifest.generatedAtTool = 'tools/gate0/capture-dasha-timelines.ts';
manifest.generatedBy = {
  ...(manifest.generatedBy ?? {}),
  'dasha-timelines.v1.json': 'tools/gate0/capture-dasha-timelines.ts'
};
manifest.files['dasha-timelines.v1.json'] = {
  sha256: createHash('sha256').update(captureBytes).digest('hex'),
  bytes: captureBytes.byteLength,
  captureId: CAPTURE_ID,
  status: 'CAPTURED'
};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
