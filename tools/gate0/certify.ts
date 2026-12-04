import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { existsSync, unlinkSync } from 'node:fs';
import { build as esbuildBuild } from 'esbuild';
import { pathToFileURL } from 'node:url';
import {
  buildCertificationManifest,
  gitHead,
  sha256File
} from './lib/certificationManifest.ts';
import {
  accountInventory,
  aggregateCertificationStatus,
  certificationReportSha256
} from './lib/certificationReport.ts';
import { repoRoot } from './lib/util.ts';

const root = repoRoot();
const suppliedSha = process.env.PR9_EXPECTED_SHA?.trim();
if (!suppliedSha || !/^[0-9a-f]{40}$/i.test(suppliedSha)) {
  throw new Error('PR9_EXPECTED_SHA is required');
}
const actualHead = gitHead(root);
if (suppliedSha.toLowerCase() !== actualHead.toLowerCase()) {
  throw new Error(`Candidate SHA mismatch: supplied=${suppliedSha} actual=${actualHead}`);
}

const parityPath = join(root, 'artifacts/release/calculation-parity-report.v1.json');
const parity = JSON.parse(readFileSync(parityPath, 'utf8')) as {
  testedEngineSha: string;
  validationToolSha: string;
  fixtureSetSha256: string;
  status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  perTrackTotals: readonly {
    track: string;
    total: number;
    passed: number;
    failed: number;
    incomplete: number;
    blocked: number;
  }[];
  deviations: readonly unknown[];
};
if (parity.testedEngineSha !== actualHead) {
  throw new Error('Parity testedEngineSha does not match actual Git HEAD');
}

const requiredIds = (parity as { requiredFixtureIds?: readonly string[] }).requiredFixtureIds ?? [];
const discoveredIds = (parity as { discoveredFixtureIds?: readonly string[] }).discoveredFixtureIds ?? [];
const resultIds = (parity as { resultFixtures?: readonly { fixtureId: string; status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN' }[] }).resultFixtures ?? [];
const inventory = accountInventory(requiredIds, discoveredIds, resultIds);
const parityStatus = parity.status;
const finalStatus = aggregateCertificationStatus([
  parityStatus,
  inventory.missingIds.length || inventory.unexpectedIds.length || inventory.duplicateIds.length
    ? 'INCOMPLETE'
    : 'PASS'
]);

const fixtureBundle = join(root, 'artifacts/release', `.fixture-set-${randomUUID()}.mjs`);
await esbuildBuild({
  entryPoints: [join(root, 'src/engine/validation/calculationReferenceFixtures.ts')],
  outfile: fixtureBundle,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  packages: 'external'
});
const fixtureModule = await import(pathToFileURL(fixtureBundle).href) as {
  CALCULATION_REFERENCE_FIXTURES: readonly unknown[];
};
const fixtureSet = fixtureModule.CALCULATION_REFERENCE_FIXTURES;
if (existsSync(fixtureBundle)) unlinkSync(fixtureBundle);

const manifest = buildCertificationManifest({
  testedCandidateSha: actualHead,
  validationCommand: 'npm run parity',
  validationToolSha: parity.validationToolSha,
  ciRunId: process.env.CI_RUN_ID ?? process.env.GITHUB_RUN_ID,
  fixtureSet,
  inputPaths: [
    'docs/release/release-policy.json',
    'tools/gate0/captures/manifest.json',
    'tools/gate0/captures/boundary-vectors.v1.json',
    'tools/gate0/captures/dasha-timelines.v1.json',
    'tools/gate0/approvals.json',
    'artifacts/release/calculation-parity-report.v1.json'
  ],
  sourceVersions: {
    swissEphemeris: '@kuntay/swisseph@0.2.2',
    astronomyEngine: 'astronomy-engine@2.1.19'
  },
  toolchain: {
    node: process.version,
    npm: process.env.npm_config_user_agent ?? 'unknown'
  },
  approval: JSON.parse(readFileSync(join(root, 'tools/gate0/approvals.json'), 'utf8'))
}, root);

const report = {
  schemaVersion: 1,
  status: finalStatus,
  testedEngineSha: actualHead,
  validationToolSha: parity.validationToolSha,
  publicationSha: null,
  fixtureSetSha256: parity.fixtureSetSha256,
  parityReportReference: {
    path: 'artifacts/release/calculation-parity-report.v1.json',
    sha256: sha256File(parityPath)
  },
  manifestSha256: manifest.manifestSha256,
  inventory,
  perTrackResults: parity.perTrackTotals,
  gateDecisions: {
    'RG-09': finalStatus === 'PASS' ? 'PASS' : 'BLOCKED',
    'RG-10': 'BLOCKED'
  },
  approvalReceipts: [manifest.approvalIdentity],
  limitations: [
    'Independent Swiss Ephemeris/JPL Horizons external parity remains unavailable.',
    'DREC-01 remains UNRESOLVED until durable exact-SHA owner approval exists.'
  ]
};
const reportSha256 = certificationReportSha256(report);
const finalReport = { ...report, reportSha256 };
const outDir = join(root, 'artifacts/release');
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, 'calculation-certification.v1.json'),
  JSON.stringify(finalReport, null, 2) + '\n',
  'utf8'
);
writeFileSync(
  join(outDir, 'calculation-certification-manifest.v1.json'),
  JSON.stringify(manifest, null, 2) + '\n',
  'utf8'
);
process.exitCode = finalStatus === 'PASS' ? 0 : 1;
