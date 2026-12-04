import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { existsSync, unlinkSync } from 'node:fs';
import { build as esbuildBuild } from 'esbuild';
import { pathToFileURL } from 'node:url';
import {
  buildCertificationManifest,
  gitHead,
  semanticFixtureHash,
  sha256File
} from './lib/certificationManifest.ts';
import {
  accountInventory,
  aggregateCertificationStatus,
  certificationReportSha256
} from './lib/certificationReport.ts';
import {
  evaluateCertificationApproval,
  type ReleasePolicyApprovalConfig
} from './lib/certificationApproval.ts';
import { evaluateCertificationGates } from './lib/gateEvaluation.ts';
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
  CALCULATION_COVERAGE_POLICY: unknown;
  calculateMissingCalculationCoverage: (fixtures: readonly unknown[], policy: unknown) => readonly string[];
};
const fixtureSet = fixtureModule.CALCULATION_REFERENCE_FIXTURES;
if (existsSync(fixtureBundle)) unlinkSync(fixtureBundle);

// One fixture-set identity: the semantic hash recomputed under the declared
// canonicalization must match what the parity report recorded.
const canonicalFixtureHash = semanticFixtureHash(fixtureSet);
if (parity.fixtureSetSha256 !== canonicalFixtureHash) {
  throw new Error(
    `Parity fixtureSetSha256 ${parity.fixtureSetSha256} does not match ` +
    `recomputed semantic fixture hash ${canonicalFixtureHash}`
  );
}

const releasePolicy = JSON.parse(
  readFileSync(join(root, 'docs/release/release-policy.json'), 'utf8')
) as { calculationValidation?: ReleasePolicyApprovalConfig };
const approvalRecord = JSON.parse(
  readFileSync(join(root, 'tools/gate0/approvals.json'), 'utf8')
) as unknown;
const approvalEvaluation = evaluateCertificationApproval(
  approvalRecord,
  canonicalFixtureHash,
  releasePolicy.calculationValidation ?? null
);
const missingCoverage = fixtureModule.calculateMissingCalculationCoverage(
  fixtureSet,
  fixtureModule.CALCULATION_COVERAGE_POLICY
);

const gateEvaluation = evaluateCertificationGates({
  fixtureCount: fixtureSet.length,
  coverageComplete: missingCoverage.length === 0,
  missingCoverage,
  inventory,
  parityStatus,
  approval: approvalEvaluation,
  externalReferenceParityAvailable: false
});

const inventoryInvalid = inventory.required
  !== inventory.passed + inventory.failed + inventory.incomplete + inventory.blocked + inventory.notRun
  || inventory.unaccounted.length > 0
  || inventory.duplicateIds.length > 0
  || inventory.unexpectedIds.length > 0
  || inventory.missingIds.length > 0;
const finalStatus = aggregateCertificationStatus([
  parityStatus,
  gateEvaluation.rg09,
  gateEvaluation.rg10,
  inventoryInvalid ? 'INCOMPLETE' : 'PASS'
]);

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
  approval: approvalRecord
}, root);

const report = {
  schemaVersion: 1,
  status: finalStatus,
  testedEngineSha: actualHead,
  validationToolSha: parity.validationToolSha,
  publicationSha: null,
  fixtureSetSha256: canonicalFixtureHash,
  parityReportReference: {
    path: 'artifacts/release/calculation-parity-report.v1.json',
    sha256: sha256File(parityPath)
  },
  manifestSha256: manifest.manifestSha256,
  inventory,
  perTrackResults: parity.perTrackTotals,
  gateDecisions: {
    'RG-09': gateEvaluation.rg09,
    'RG-10': gateEvaluation.rg10
  },
  gateDecisionBasis: gateEvaluation.decisions,
  approvalReceipts: [manifest.approvalIdentity],
  approvalEvaluation,
  limitations: [
    'Independent Swiss Ephemeris/JPL Horizons external parity remains unavailable.',
    approvalEvaluation.drec01 === 'UNRESOLVED'
      ? `DREC-01 remains UNRESOLVED: ${approvalEvaluation.deficiencies.join(', ')}.`
      : 'DREC-01 resolved by exact-SHA owner approval.'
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
