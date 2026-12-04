import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  calculateIndependentOracleTimeline,
  ORACLE_SEQUENCE,
  type DashaLord
} from './oracles/vimshottariOracle.ts';
import { GATE0_ROOT } from './lib/util.ts';

const CAPTURE_ID = 'CAPTURE-DASHA-TIMELINES-2026-12-04';
const sourceVersion = '1.0.0';
const fractions = [1, 0.5, 0.75, 0.1, 0.25, 0.875, 0.75, 1 / 3, 0.99];
const moonLongitudes = [
  0,
  20,
  36.66666666666667,
  52,
  63.333333333333336,
  68.33333333333333,
  83.33333333333333,
  102.22222222222223,
  106.8
];

const cases = ORACLE_SEQUENCE.map((startLord, index) => {
  const birth = `2000-01-01T00:00:0${index % 10}.000Z`;
  const until = '2120-01-01T00:00:00.000Z';
  const timeline = calculateIndependentOracleTimeline(
    birth,
    until,
    startLord as DashaLord,
    fractions[index]
  );
  return {
    caseId: `DASHA-TIMELINE-${index + 1}-${startLord}`,
    birthDateTime: birth,
    until,
    moonSiderealLongitude: moonLongitudes[index],
    startLord,
    birthBalanceFraction: fractions[index],
    nakshatraBoundaryCase: index < 3,
    timeline
  };
});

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
  files: Record<string, unknown>;
};
const captureBytes = readFileSync(capturePath);
manifest.generatedAtTool = 'tools/gate0/capture-dasha-timelines.ts';
manifest.files['dasha-timelines.v1.json'] = {
  sha256: createHash('sha256').update(captureBytes).digest('hex'),
  bytes: captureBytes.byteLength,
  captureId: CAPTURE_ID,
  status: 'CAPTURED'
};
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
