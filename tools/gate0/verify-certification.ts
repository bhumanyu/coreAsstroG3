import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build as esbuildBuild } from 'esbuild';
import { pathToFileURL } from 'node:url';
import {
  certificationBlockingDirtyPaths,
  gitHead,
  semanticFixtureHash,
  sha256File,
  verifyManifestInputFiles,
  verifyManifestSha256
} from './lib/certificationManifest.ts';
import {
  accountInventory,
  aggregateCertificationStatus,
  certificationReportSha256,
  type CertificationStatus,
  type FixtureResult,
  type InventoryAccounting
} from './lib/certificationReport.ts';
import {
  evaluateCertificationApproval,
  type CertificationApprovalEvaluation,
  type ReleasePolicyApprovalConfig
} from './lib/certificationApproval.ts';
import { evaluateCertificationGates, inventoryIsClean } from './lib/gateEvaluation.ts';
import { repoRoot } from './lib/util.ts';

export type VerificationMode = 'candidate' | 'publication';

export interface IndependentVerificationOptions {
  readonly mode?: VerificationMode;
  /** Required in candidate mode: the SHA the report must certify. */
  readonly candidateSha?: string;
  /** Test hook: precomputed fixture set, skips the esbuild bundle step. */
  readonly fixtureSet?: readonly unknown[];
  /** Test hook: override the detected HEAD sha. */
  readonly headSha?: string;
  /** Test hook: override the computed blocking dirty paths. */
  readonly dirtyPaths?: readonly string[];
}

export interface IndependentVerificationResult {
  readonly schemaVersion: 1;
  readonly mode: VerificationMode;
  readonly status: CertificationStatus;
  readonly issues: readonly string[];
  readonly rg09: CertificationStatus;
  readonly rg10: CertificationStatus;
  readonly drec01: 'UNRESOLVED' | 'APPROVED';
  readonly testedEngineSha: string | null;
  readonly candidateSha: string | null;
  readonly publicationSha: string | null;
  readonly approvalEvaluation: CertificationApprovalEvaluation | null;
  readonly inventory: InventoryAccounting | null;
}

const PARITY_ARTIFACT = 'artifacts/release/calculation-parity-report.v1.json';
const CERTIFICATION_ARTIFACT = 'artifacts/release/calculation-certification.v1.json';
const MANIFEST_ARTIFACT = 'artifacts/release/calculation-certification-manifest.v1.json';
const APPROVALS_ARTIFACT = 'tools/gate0/approvals.json';
const RELEASE_POLICY_ARTIFACT = 'docs/release/release-policy.json';

function isSha(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{40}$/i.test(value);
}

function loadJson(path: string): Record<string, unknown> | null {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function emptyResult(
  mode: VerificationMode,
  status: CertificationStatus,
  issues: readonly string[]
): IndependentVerificationResult {
  return {
    schemaVersion: 1,
    mode,
    status,
    issues,
    rg09: 'INCOMPLETE',
    rg10: 'BLOCKED',
    drec01: 'UNRESOLVED',
    testedEngineSha: null,
    candidateSha: null,
    publicationSha: null,
    approvalEvaluation: null,
    inventory: null
  };
}

export async function independentlyVerifyCertification(
  root = repoRoot(),
  suppliedSha?: string,
  options: IndependentVerificationOptions = {}
): Promise<IndependentVerificationResult> {
  const mode: VerificationMode = options.mode
    ?? (suppliedSha ? 'candidate' : 'publication');
  const issues: string[] = [];
  let actualHead = options.headSha ?? '';
  if (!actualHead) {
    try {
      actualHead = gitHead(root);
    } catch {
      issues.push('HEAD_SHA_UNAVAILABLE');
    }
  }

  const parityPath = join(root, PARITY_ARTIFACT);
  const certificationPath = join(root, CERTIFICATION_ARTIFACT);
  const manifestPath = join(root, MANIFEST_ARTIFACT);
  const parity = loadJson(parityPath);
  const certification = loadJson(certificationPath);
  const manifest = loadJson(manifestPath);
  if (parity === null || certification === null) {
    return emptyResult(mode, 'INCOMPLETE', ['MISSING_CERTIFICATION_ARTIFACT']);
  }

  // ---- mode-specific identity checks -------------------------------------
  const testedEngineSha = typeof certification.testedEngineSha === 'string'
    ? certification.testedEngineSha
    : null;
  if (mode === 'candidate') {
    const candidateSha = options.candidateSha ?? suppliedSha;
    if (!isSha(candidateSha)) {
      issues.push('CANDIDATE_SHA_REQUIRED');
    } else {
      for (const [label, artifact] of [
        ['parity', parity],
        ['certification', certification],
        ['manifest', manifest]
      ] as const) {
        if (artifact === null) continue;
        if (artifact.testedEngineSha !== candidateSha) {
          issues.push(`CANDIDATE_SHA_MISMATCH:${label}`);
        }
      }
      if (isSha(actualHead) && actualHead !== candidateSha) {
        issues.push('CANDIDATE_CHECKOUT_MISMATCH');
      }
    }
  } else {
    // Publication mode: the current commit publishes the report unchanged;
    // it is never treated as the tested engine commit.
    if (testedEngineSha !== null && !isSha(testedEngineSha)) {
      issues.push('TESTED_ENGINE_SHA_INVALID');
    }
    if (typeof certification.publicationSha === 'string' && certification.publicationSha !== null
      && certification.publicationSha !== actualHead) {
      issues.push('PUBLICATION_SHA_MISMATCH');
    }
  }

  // Cross-artifact tested-SHA consistency (both modes).
  if (manifest !== null) {
    const shas = [parity.testedEngineSha, certification.testedEngineSha, manifest.testedEngineSha];
    if (shas.some(sha => !isSha(sha)) || new Set(shas).size > 1) {
      issues.push('TESTED_SHA_INCONSISTENT');
    }
  }

  // ---- self-integrity of stored artifacts ---------------------------------
  if (typeof certification.reportSha256 === 'string'
    && certification.reportSha256 !== certificationReportSha256(certification)) {
    issues.push('CERTIFICATION_REPORT_TAMPERED');
  }
  const parityRef = certification.parityReportReference as { sha256?: unknown } | undefined;
  if (typeof parityRef?.sha256 === 'string'
    && parityRef.sha256 !== sha256File(parityPath)) {
    issues.push('PARITY_REPORT_HASH_MISMATCH');
  }
  if (manifest !== null) {
    if (certification.manifestSha256 !== manifest.manifestSha256) {
      issues.push('MANIFEST_REFERENCE_MISMATCH');
    }
    if (!verifyManifestSha256(manifest)) {
      issues.push('MANIFEST_SHA_MISMATCH');
    }
    issues.push(...verifyManifestInputFiles(manifest, root));
  } else {
    issues.push('CERTIFICATION_MANIFEST_MISSING');
  }
  const parityPolicySha = parity.releasePolicySha256;
  const policyPath = join(root, RELEASE_POLICY_ARTIFACT);
  if (typeof parityPolicySha === 'string' && existsSync(policyPath)
    && parityPolicySha !== sha256File(policyPath)) {
    issues.push('RELEASE_POLICY_HASH_MISMATCH');
  }
  const captureHashes = parity.captureArtifactHashes as Record<string, unknown> | undefined;
  if (captureHashes) {
    const captureFiles: Record<string, string> = {
      boundaryVectors: 'tools/gate0/captures/boundary-vectors.v1.json',
      dashaTimelines: 'tools/gate0/captures/dasha-timelines.v1.json',
      manifest: 'tools/gate0/captures/manifest.json'
    };
    for (const [key, relPath] of Object.entries(captureFiles)) {
      const expected = captureHashes[key];
      const filePath = join(root, relPath);
      if (typeof expected === 'string' && existsSync(filePath)
        && expected !== sha256File(filePath)) {
        issues.push(`CAPTURE_HASH_MISMATCH:${key}`);
      }
    }
  }

  // ---- recompute the canonical fixture-set identity -----------------------
  let fixtureSet = options.fixtureSet;
  let coverageModule: {
    CALCULATION_COVERAGE_POLICY: unknown;
    calculateMissingCalculationCoverage: (fixtures: readonly unknown[], policy: unknown) => readonly string[];
  } | undefined;
  if (fixtureSet === undefined) {
    const tempOut = join(root, 'artifacts/release', `.verification-${randomUUID()}.mjs`);
    try {
      await esbuildBuild({
        entryPoints: [join(root, 'src/engine/validation/calculationReferenceFixtures.ts')],
        outfile: tempOut,
        bundle: true,
        platform: 'node',
        format: 'esm',
        target: 'node22',
        packages: 'external'
      });
      const fixtureModule = await import(pathToFileURL(tempOut).href) as {
        CALCULATION_REFERENCE_FIXTURES: readonly unknown[];
        CALCULATION_COVERAGE_POLICY: unknown;
        calculateMissingCalculationCoverage: (fixtures: readonly unknown[], policy: unknown) => readonly string[];
      };
      fixtureSet = fixtureModule.CALCULATION_REFERENCE_FIXTURES;
      coverageModule = fixtureModule;
    } catch {
      return {
        ...emptyResult(mode, 'BLOCKED', [...issues, 'FIXTURE_MODULE_LOAD_BLOCKED']),
        testedEngineSha,
        candidateSha: mode === 'candidate' ? (options.candidateSha ?? suppliedSha ?? null) : null,
        publicationSha: mode === 'publication' ? (actualHead || null) : null
      };
    } finally {
      if (existsSync(tempOut)) unlinkSync(tempOut);
    }
  }
  const resolvedFixtureSet = fixtureSet ?? [];
  const currentFixtureHash = semanticFixtureHash(resolvedFixtureSet);
  const recordedHashes: Record<string, unknown> = {
    'parity.fixtureSetSha256': parity.fixtureSetSha256,
    'certification.fixtureSetSha256': certification.fixtureSetSha256,
    'manifest.semanticFixtureSetHash': manifest?.semanticFixtureSetHash
  };
  for (const [label, recorded] of Object.entries(recordedHashes)) {
    if (recorded !== undefined && recorded !== currentFixtureHash) {
      issues.push(`FIXTURE_HASH_MISMATCH:${label}`);
    }
  }

  // ---- release policy + owner-aware approval ------------------------------
  const releasePolicy = loadJson(policyPath);
  const policyConfig = (releasePolicy?.calculationValidation ?? null) as ReleasePolicyApprovalConfig | null;
  const approvalRecord = loadJson(join(root, APPROVALS_ARTIFACT));
  const approvalEvaluation = evaluateCertificationApproval(
    approvalRecord,
    currentFixtureHash,
    policyConfig
  );
  const approvalReceipts = certification.approvalReceipts;
  if (Array.isArray(approvalReceipts)) {
    const receipt = approvalReceipts[0] as Record<string, unknown> | undefined;
    const approvalHash = (approvalRecord as Record<string, unknown> | null)?.fixtureSetSha256;
    if (receipt && typeof approvalHash === 'string' && receipt.fixtureSetSha256 !== approvalHash) {
      issues.push('APPROVAL_RECEIPT_MISMATCH');
    }
  }

  // ---- inventory reconciliation --------------------------------------------
  const requiredIds = (parity.requiredFixtureIds ?? []) as readonly string[];
  const discoveredIds = (parity.discoveredFixtureIds ?? []) as readonly string[];
  const resultFixtures = (parity.resultFixtures ?? []) as readonly FixtureResult[];
  const inventory = accountInventory(requiredIds, discoveredIds, resultFixtures);
  const storedInventory = certification.inventory as Partial<InventoryAccounting> | undefined;
  if (storedInventory) {
    for (const key of ['required', 'discovered', 'executed', 'passed', 'failed',
      'incomplete', 'blocked', 'notRun'] as const) {
      if (storedInventory[key] !== inventory[key]) {
        issues.push(`INVENTORY_MISMATCH:${key}`);
      }
    }
    for (const key of ['unaccounted', 'duplicateIds', 'unexpectedIds', 'missingIds'] as const) {
      const stored = JSON.stringify([...(storedInventory[key] ?? [])].sort());
      const recomputed = JSON.stringify([...inventory[key]].sort());
      if (stored !== recomputed) issues.push(`INVENTORY_MISMATCH:${key}`);
    }
  }
  const inventoryInvalid = !inventoryIsClean(inventory);
  if (inventoryInvalid) issues.push('INVENTORY_INVALID');

  // ---- shared policy-driven gate evaluation -------------------------------
  let missingCoverage: readonly string[] = [];
  const fixtureCount = resolvedFixtureSet.length;
  if (coverageModule !== undefined) {
    missingCoverage = coverageModule.calculateMissingCalculationCoverage(
      resolvedFixtureSet,
      coverageModule.CALCULATION_COVERAGE_POLICY
    );
  } else if (options.fixtureSet === undefined) {
    issues.push('COVERAGE_POLICY_UNVERIFIABLE');
  }
  const gateEvaluation = evaluateCertificationGates({
    fixtureCount,
    coverageComplete: missingCoverage.length === 0,
    missingCoverage,
    inventory,
    parityStatus: (parity.status ?? 'NOT_RUN') as CertificationStatus,
    approval: approvalEvaluation,
    externalReferenceParityAvailable: false
  });
  const storedGates = certification.gateDecisions as Record<string, unknown> | undefined;
  if (storedGates?.['RG-09'] !== gateEvaluation.rg09
    || storedGates?.['RG-10'] !== gateEvaluation.rg10) {
    issues.push('GATE_DECISION_DISAGREEMENT');
  }

  // ---- fail-closed dirty-state check ---------------------------------------
  let blockingDirty: readonly string[];
  if (options.dirtyPaths !== undefined) {
    blockingDirty = options.dirtyPaths;
  } else {
    try {
      blockingDirty = certificationBlockingDirtyPaths(root, actualHead || undefined);
    } catch {
      issues.push('DIRTY_STATE_UNVERIFIABLE');
      blockingDirty = [];
    }
  }
  if (blockingDirty.length > 0) {
    issues.push(`CERTIFICATION_INPUTS_DIRTY:${blockingDirty.join(',')}`);
  }

  // ---- aggregate ------------------------------------------------------------
  const rg09 = gateEvaluation.rg09;
  const rg10 = gateEvaluation.rg10;
  const drec01 = approvalEvaluation.drec01;
  const parityStatus = (parity.status ?? 'NOT_RUN') as CertificationStatus;
  if (parityStatus === 'FAIL') issues.push('PARITY_STATUS_FAIL');
  if (inventory.failed > 0) issues.push(`INVENTORY_FAILED_FIXTURES:${inventory.failed}`);
  let status: CertificationStatus;
  if (issues.length > 0) {
    status = 'FAIL';
  } else {
    status = aggregateCertificationStatus([
      parityStatus,
      rg09,
      rg10,
      drec01 === 'UNRESOLVED' ? 'BLOCKED' : 'PASS'
    ]);
  }
  if (status === 'FAIL' && issues.length === 0) {
    // FAIL without recorded issues is itself a defect; never emit it.
    issues.push('UNCATEGORIZED_CERTIFICATION_FAILURE');
  }
  return {
    schemaVersion: 1,
    mode,
    status,
    issues,
    rg09,
    rg10,
    drec01,
    testedEngineSha,
    candidateSha: mode === 'candidate' ? (options.candidateSha ?? suppliedSha ?? null) : null,
    publicationSha: mode === 'publication' ? (actualHead || null) : null,
    approvalEvaluation,
    inventory
  };
}

function parseArgs(argv: readonly string[]): {
  mode: VerificationMode;
  candidateSha?: string;
} {
  const args = [...argv];
  let mode: VerificationMode = 'publication';
  let candidateSha: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--candidate') {
      mode = 'candidate';
      candidateSha = args[++i];
    } else if (args[i] === '--publication') {
      mode = 'publication';
    } else if (args[i] === '--candidate-sha' && args[i + 1]) {
      mode = 'candidate';
      candidateSha = args[++i];
    }
  }
  return { mode, candidateSha };
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const { mode, candidateSha } = parseArgs(process.argv.slice(2));
  const result = await independentlyVerifyCertification(repoRoot(), process.env.PR9_EXPECTED_SHA, {
    mode,
    candidateSha
  });
  const outputPath = join(repoRoot(), 'artifacts/release/calculation-verification.v1.json');
  writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  process.exitCode = result.status === 'PASS' ? 0 : 1;
  console.log(JSON.stringify(result));
}
