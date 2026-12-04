import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build as esbuildBuild } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { canonicalJson, gitHead, semanticFixtureHash, sha256Bytes } from './lib/certificationManifest.ts';
import { accountInventory, aggregateCertificationStatus, certificationReportSha256 } from './lib/certificationReport.ts';
import { repoRoot } from './lib/util.ts';

export interface IndependentVerificationResult {
  readonly status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  readonly issues: readonly string[];
  readonly rg09: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  readonly rg10: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  readonly drec01: 'UNRESOLVED' | 'APPROVED';
}

export async function independentlyVerifyCertification(root = repoRoot(), suppliedSha?: string) {
  const issues: string[] = [];
  const actualHead = gitHead(root);
  if (suppliedSha && suppliedSha !== actualHead) issues.push('SHA_MISMATCH');
  const parityPath = join(root, 'artifacts/release/calculation-parity-report.v1.json');
  const certificationPath = join(root, 'artifacts/release/calculation-certification.v1.json');
  if (!existsSync(parityPath) || !existsSync(certificationPath)) {
    return {
      status: 'INCOMPLETE' as const,
      issues: ['MISSING_CERTIFICATION_ARTIFACT'],
      rg09: 'INCOMPLETE' as const,
      rg10: 'BLOCKED' as const,
      drec01: 'UNRESOLVED' as const
    };
  }
  const parity = JSON.parse(readFileSync(parityPath, 'utf8')) as Record<string, unknown>;
  const certification = JSON.parse(readFileSync(certificationPath, 'utf8')) as Record<string, unknown>;
  if (certification.testedEngineSha !== actualHead) issues.push('CERTIFICATION_TESTED_SHA_MISMATCH');
  if (parity.testedEngineSha !== actualHead) issues.push('PARITY_TESTED_SHA_MISMATCH');
  if (typeof certification.reportSha256 === 'string'
    && certification.reportSha256 !== certificationReportSha256(certification)) {
    issues.push('CERTIFICATION_REPORT_TAMPERED');
  }

  const tempOut = join(root, 'artifacts/release', `.verification-${randomUUID()}.mjs`);
  let fixtureModule: {
    CALCULATION_REFERENCE_FIXTURES: readonly unknown[];
    CALCULATION_COVERAGE_POLICY: unknown;
    calculateMissingCalculationCoverage: (fixtures: readonly unknown[], policy: unknown) => readonly string[];
  };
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
    fixtureModule = await import(pathToFileURL(tempOut).href);
  } catch (error) {
    return {
      status: 'BLOCKED',
      issues: [...issues, 'FIXTURE_MODULE_LOAD_BLOCKED'],
      rg09: 'BLOCKED',
      rg10: 'BLOCKED',
      drec01: 'UNRESOLVED'
    } as IndependentVerificationResult;
  } finally {
    if (existsSync(tempOut)) unlinkSync(tempOut);
  }

  const currentFixtureHash = semanticFixtureHash(fixtureModule.CALCULATION_REFERENCE_FIXTURES);
  const manifestPath = join(root, 'artifacts/release/calculation-certification-manifest.v1.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
    if (manifest.semanticFixtureSetHash !== currentFixtureHash) {
      issues.push('SEMANTIC_FIXTURE_SET_SHA_MISMATCH');
    }
  } else {
    issues.push('CERTIFICATION_MANIFEST_MISSING');
  }

  const approvalPath = join(root, 'tools/gate0/approvals.json');
  let approval: Record<string, unknown> | null = null;
  if (existsSync(approvalPath)) {
    approval = JSON.parse(readFileSync(approvalPath, 'utf8')) as Record<string, unknown>;
  }
  const approvalMatches = approval?.schemaVersion === 1
    && approval.fixtureSetSha256 === currentFixtureHash
    && typeof approval.reviewer === 'string'
    && String(approval.reviewer).trim().length > 0
    && typeof approval.approvedAt === 'string';
  const drec01 = approvalMatches ? 'APPROVED' as const : 'UNRESOLVED' as const;

  const missingCoverage = fixtureModule.calculateMissingCalculationCoverage(
    fixtureModule.CALCULATION_REFERENCE_FIXTURES,
    fixtureModule.CALCULATION_COVERAGE_POLICY
  );
  const requiredIds = (parity.requiredFixtureIds ?? []) as readonly string[];
  const discoveredIds = (parity.discoveredFixtureIds ?? []) as readonly string[];
  const resultFixtures = (parity.resultFixtures ?? []) as readonly {
    fixtureId: string;
    status: 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  }[];
  const inventory = accountInventory(requiredIds, discoveredIds, resultFixtures);
  const inventoryInvalid = inventory.required
    !== inventory.passed + inventory.failed + inventory.incomplete + inventory.blocked + inventory.notRun
    || inventory.unaccounted.length > 0
    || inventory.duplicateIds.length > 0
    || inventory.unexpectedIds.length > 0
    || inventory.missingIds.length > 0;

  let rg09: IndependentVerificationResult['rg09'] = 'PASS';
  if (missingCoverage.length || inventoryInvalid) rg09 = 'INCOMPLETE';
  if (!approvalMatches) rg09 = 'BLOCKED';
  if (parity.status === 'FAIL' || inventory.failed > 0) rg09 = 'FAIL';

  const rg10: IndependentVerificationResult['rg10'] = 'BLOCKED';
  const d2CalculationOnly = typeof fixtureModule.CALCULATION_COVERAGE_POLICY === 'object';
  if (!d2CalculationOnly) issues.push('D2_POLICY_RESTRICTION_UNVERIFIABLE');

  const parityStatus = parity.status as 'PASS' | 'FAIL' | 'INCOMPLETE' | 'BLOCKED' | 'NOT_RUN';
  const finalStatus = issues.length
    ? aggregateCertificationStatus(['FAIL', 'BLOCKED', 'INCOMPLETE'])
    : aggregateCertificationStatus([parityStatus, rg09, rg10, drec01 === 'UNRESOLVED' ? 'BLOCKED' : 'PASS']);
  return {
    status: finalStatus,
    issues,
    rg09,
    rg10,
    drec01
  };
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const result = await independentlyVerifyCertification(repoRoot(), process.env.PR9_EXPECTED_SHA);
  const outputPath = join(repoRoot(), 'artifacts/release/calculation-verification.v1.json');
  writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  process.exitCode = result.status === 'PASS' ? 0 : 1;
  console.log(JSON.stringify(result));
}
