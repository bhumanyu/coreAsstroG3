import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { independentlyVerifyCertification } from '../verify-certification.ts';
import {
  canonicalJson,
  semanticFixtureHash,
  sha256Bytes,
  sha256File
} from '../lib/certificationManifest.ts';
import { accountInventory, certificationReportSha256 } from '../lib/certificationReport.ts';
import { CERTIFIED_ARTIFACT_SET } from '../lib/certificationApproval.ts';

const TESTED_SHA = 'a'.repeat(40);
const PUBLICATION_SHA = 'b'.repeat(40);
const FIXTURE_SET = [{ id: 'FIX-1', kind: 'TEST', expected: { value: 1 } }];
const FIXTURE_HASH = semanticFixtureHash(FIXTURE_SET);

const tempDirs: string[] = [];
function tempRoot(): string {
  const dir = mkdtempSync(join(tmpdir(), 'gate0-verify-'));
  tempDirs.push(dir);
  return dir;
}
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function writeJson(root: string, rel: string, value: unknown): void {
  const path = join(root, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

interface WorldOptions {
  approval?: Record<string, unknown> | null;
  parityOverrides?: Record<string, unknown>;
  certificationOverrides?: Record<string, unknown>;
  manifestOverrides?: Record<string, unknown>;
  tamperInput?: boolean;
}

function buildWorld(options: WorldOptions = {}): string {
  const root = tempRoot();
  const approval = options.approval === undefined
    ? {
        schemaVersion: 1,
        fixtureSetSha256: FIXTURE_HASH,
        reviewer: 'bhuma',
        approvedAt: '2026-12-01',
        scope: { fixtureSetSha256: FIXTURE_HASH, artifacts: [...CERTIFIED_ARTIFACT_SET] }
      }
    : options.approval;

  writeJson(root, 'docs/release/release-policy.json', {
    calculationValidation: {
      ownerRole: 'Phase 0 Calculation Validation Owner',
      designatedOwner: 'bhuma'
    }
  });
  if (approval !== null) writeJson(root, 'tools/gate0/approvals.json', approval);
  writeJson(root, 'tools/gate0/captures/manifest.json', { ok: true });
  writeJson(root, 'tools/gate0/captures/boundary-vectors.v1.json', { ok: true });
  writeJson(root, 'tools/gate0/captures/dasha-timelines.v1.json', { ok: true });

  const parity = {
    schemaVersion: 1,
    testedEngineSha: TESTED_SHA,
    reportCommitSha: TESTED_SHA,
    fixtureSetSha256: FIXTURE_HASH,
    releasePolicySha256: sha256File(join(root, 'docs/release/release-policy.json')),
    captureArtifactHashes: {},
    status: 'PASS',
    requiredFixtureIds: ['FIX-1'],
    discoveredFixtureIds: ['FIX-1'],
    resultFixtures: [{ fixtureId: 'FIX-1', status: 'PASS' }],
    perTrackTotals: [],
    ...options.parityOverrides
  };
  writeJson(root, 'artifacts/release/calculation-parity-report.v1.json', parity);

  const inputFiles = [
    'docs/release/release-policy.json',
    'tools/gate0/approvals.json',
    'tools/gate0/captures/manifest.json',
    'tools/gate0/captures/boundary-vectors.v1.json',
    'tools/gate0/captures/dasha-timelines.v1.json',
    'artifacts/release/calculation-parity-report.v1.json'
  ].filter(path => !(approval === null && path === 'tools/gate0/approvals.json'))
    .map(path => ({ path, sha256: sha256File(join(root, path)) }));
  if (options.tamperInput) {
    writeJson(root, 'tools/gate0/captures/manifest.json', { ok: false });
  }

  const manifestPartial = {
    schemaVersion: 1,
    canonicalization: {
      algorithm: 'sorted-json-v1',
      jsonKeys: 'recursive-key-order',
      fixtureOrder: 'id',
      dashaTimelineOrder: 'startUtc,level,sequenceIndex',
      excluded: ['timestamps', 'executionMetadata', 'invocationId', 'reportCommitSha']
    },
    testedEngineSha: TESTED_SHA,
    validationToolSha: TESTED_SHA,
    ciRunId: null,
    validationCommand: 'npm run parity',
    toolchain: { node: 'test' },
    sourceVersions: {},
    inputFiles,
    semanticFixtureSetHash: FIXTURE_HASH,
    approvalIdentity: approval,
    relevantDirtyPaths: [],
    ...options.manifestOverrides
  };
  const manifest = {
    ...manifestPartial,
    manifestSha256: sha256Bytes(Buffer.from(canonicalJson(manifestPartial)))
  };
  writeJson(root, 'artifacts/release/calculation-certification-manifest.v1.json', manifest);

  const inventory = accountInventory(
    (parity.requiredFixtureIds ?? []) as string[],
    (parity.discoveredFixtureIds ?? []) as string[],
    (parity.resultFixtures ?? []) as { fixtureId: string; status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN' }[]
  );
  const certificationPartial = {
    schemaVersion: 1,
    status: 'PASS',
    testedEngineSha: TESTED_SHA,
    validationToolSha: TESTED_SHA,
    publicationSha: null,
    fixtureSetSha256: FIXTURE_HASH,
    parityReportReference: {
      path: 'artifacts/release/calculation-parity-report.v1.json',
      sha256: sha256File(join(root, 'artifacts/release/calculation-parity-report.v1.json'))
    },
    manifestSha256: manifest.manifestSha256,
    inventory,
    perTrackResults: [],
    gateDecisions: { 'RG-09': 'PASS', 'RG-10': 'BLOCKED' },
    approvalReceipts: approval === null ? [] : [approval],
    ...options.certificationOverrides
  };
  const certification = {
    ...certificationPartial,
    reportSha256: certificationReportSha256(certificationPartial)
  };
  writeJson(root, 'artifacts/release/calculation-certification.v1.json', certification);
  return root;
}

const VERIFY_OPTS = {
  fixtureSet: FIXTURE_SET,
  headSha: PUBLICATION_SHA,
  dirtyPaths: [] as readonly string[]
};

describe('independent certification verification', () => {
  it('verifies a consistent artifact set in publication mode for a historical candidate', async () => {
    const root = buildWorld();
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.issues).toEqual([]);
    expect(result.status).toBe('BLOCKED'); // RG-10 stays BLOCKED
    expect(result.drec01).toBe('APPROVED');
    expect(result.testedEngineSha).toBe(TESTED_SHA);
    expect(result.publicationSha).toBe(PUBLICATION_SHA);
    expect(result.candidateSha).toBeNull();
  });

  it('verifies candidate mode only when the checkout matches the tested SHA', async () => {
    const root = buildWorld();
    const ok = await independentlyVerifyCertification(root, TESTED_SHA, {
      ...VERIFY_OPTS,
      mode: 'candidate',
      candidateSha: TESTED_SHA,
      headSha: TESTED_SHA
    });
    expect(ok.issues).toEqual([]);
    expect(ok.candidateSha).toBe(TESTED_SHA);
    expect(ok.publicationSha).toBeNull();

    const bad = await independentlyVerifyCertification(root, 'c'.repeat(40), {
      ...VERIFY_OPTS,
      mode: 'candidate',
      candidateSha: 'c'.repeat(40),
      headSha: TESTED_SHA
    });
    expect(bad.status).toBe('FAIL');
    expect(bad.issues.some(i => i.startsWith('CANDIDATE_SHA_MISMATCH'))).toBe(true);
  });

  it('rejects a tampered manifest input file', async () => {
    const root = buildWorld({ tamperInput: true });
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues).toContain('MANIFEST_INPUT_HASH_MISMATCH:tools/gate0/captures/manifest.json');
  });

  it('fails closed on dirty certification inputs', async () => {
    const root = buildWorld();
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication',
      dirtyPaths: ['tools/gate0/approvals.json']
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues.some(i => i.startsWith('CERTIFICATION_INPUTS_DIRTY'))).toBe(true);
  });

  it('flags fixture-hash mismatches across artifacts', async () => {
    const root = buildWorld({
      parityOverrides: { fixtureSetSha256: 'd'.repeat(64) }
    });
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues).toContain(`FIXTURE_HASH_MISMATCH:parity.fixtureSetSha256`);
  });

  it('flags duplicate fixtureIds in results as invalid inventory', async () => {
    const root = buildWorld({
      parityOverrides: {
        resultFixtures: [
          { fixtureId: 'FIX-1', status: 'PASS' },
          { fixtureId: 'FIX-1', status: 'PASS' }
        ]
      }
    });
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues).toContain('INVENTORY_INVALID');
    expect(result.inventory?.duplicateIds).toContain('FIX-1');
  });

  it('flags stored inventory that disagrees with recomputation', async () => {
    const root = buildWorld({
      certificationOverrides: {
        inventory: {
          required: 1, discovered: 1, executed: 99, passed: 1, failed: 0,
          incomplete: 0, blocked: 0, notRun: 0,
          unaccounted: [], duplicateIds: [], unexpectedIds: [], missingIds: []
        }
      }
    });
    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues).toContain('INVENTORY_MISMATCH:executed');
  });

  it('rejects gate-decision disagreement with the stored report', async () => {
    const root = buildWorld();
    const certPath = join(root, 'artifacts/release/calculation-certification.v1.json');
    const certification = JSON.parse(readFileSync(certPath, 'utf8')) as Record<string, unknown>;
    (certification.gateDecisions as Record<string, string>)['RG-09'] = 'BLOCKED';
    certification.reportSha256 = certificationReportSha256(certification);
    writeFileSync(certPath, `${JSON.stringify(certification, null, 2)}\n`, 'utf8');

    const result = await independentlyVerifyCertification(root, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.status).toBe('FAIL');
    expect(result.issues).toContain('GATE_DECISION_DISAGREEMENT');
  });

  it('keeps DREC-01 UNRESOLVED for wrong-scope or stale approvals', async () => {
    const wrongScope = buildWorld({
      approval: {
        schemaVersion: 1,
        fixtureSetSha256: FIXTURE_HASH,
        reviewer: 'bhuma',
        approvedAt: '2026-12-01',
        scope: { fixtureSetSha256: FIXTURE_HASH, artifacts: ['unrelated.txt'] }
      }
    });
    const result = await independentlyVerifyCertification(wrongScope, undefined, {
      ...VERIFY_OPTS,
      mode: 'publication'
    });
    expect(result.drec01).toBe('UNRESOLVED');
    expect(result.approvalEvaluation?.deficiencies).toContain('APPROVAL_SCOPE_INSUFFICIENT');
    // RG-09 recomputes to BLOCKED; stored report says PASS -> disagreement.
    expect(result.issues).toContain('GATE_DECISION_DISAGREEMENT');
  });
});
