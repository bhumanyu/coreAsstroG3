import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

/**
 * P2-04: automated coverage for scripts/career/compare-baseline-captures.ts.
 * Uses synthetic non-private fixtures only — no chart data, no private
 * captures. The utility is exercised through its real CLI entrypoint so the
 * exit-code contract (0 semantic-clean / 1 semantic differences / 2 invalid
 * input) is verified end to end.
 */

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const scriptPath = join(repoRoot, 'scripts', 'career', 'compare-baseline-captures.ts');

const tempDirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'career-fix01-compare-'));
  tempDirs.push(dir);
  return dir;
}

afterAll(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function makeCapture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    captureSchema: 'CAREER-FIX-01-diagnostic-v2',
    registryVersion: 'career-fix-01-baseline-v1',
    sourceCommitSha: 'a'.repeat(40),
    asOf: '2026-01-01T00:00:00.000Z',
    engineVersion: 'engine-test-1',
    rulesVersion: 'rules-test-1',
    versionManifest: { engine: 'engine-test-1', rules: 'rules-test-1' },
    productStatus: 'READY',
    methodology: 'test-methodology',
    domain: {
      career: { synthesis: { finalStatus: 'FAVORABLE', confidence: 'HIGH' } },
      evidence: [{ id: 'e1', direction: 'SUPPORT' }]
    },
    productCareer: { profession: { candidates: [] }, synthesis: { finalStatus: 'FAVORABLE' } },
    confidenceMetadata: { career: { coverage: 'COMPLETE' } },
    view: {
      profession: { status: 'AVAILABLE', candidates: [{ candidateId: 'c1', family: 'FAM_A' }] },
      conclusion: { confidence: 'HIGH' }
    },
    insights: { profession: { status: 'AVAILABLE', candidates: [{ candidateId: 'c1' }] } },
    report: { development: { professionFamilies: [{ candidateId: 'c1' }] }, outlook: { finalStatus: 'FAVORABLE' } },
    counts: { canonicalOccurrenceCount: 1, explorerOccurrenceRowCount: 3 },
    ...overrides
  };
}

function writeCapture(dir: string, name: string, content: string | Record<string, unknown>): string {
  const file = join(dir, name);
  writeFileSync(file, typeof content === 'string' ? content : JSON.stringify(content, null, 2), 'utf8');
  return file;
}

function writeValidPair(dir: string): { fileA: string; fileB: string } {
  return {
    fileA: writeCapture(dir, 'capture-a.json', makeCapture()),
    fileB: writeCapture(dir, 'capture-b.json', makeCapture())
  };
}

function runCompare(args: string[]) {
  return spawnSync(
    process.execPath,
    ['--experimental-strip-types', scriptPath, ...args],
    { encoding: 'utf8', cwd: repoRoot, timeout: 60_000 }
  );
}

function reportOf(result: ReturnType<typeof runCompare>): Record<string, unknown> {
  expect(result.status).not.toBe(2);
  // The utility prints the JSON report followed by console.info summary
  // lines on stdout; parse only the JSON document.
  const jsonEnd = result.stdout.indexOf('\nSemantic differences');
  return JSON.parse(jsonEnd === -1 ? result.stdout : result.stdout.slice(0, jsonEnd)) as Record<string, unknown>;
}

describe('compare-baseline-captures utility (synthetic fixtures)', () => {
  it('reports exit 0 for identical valid captures', () => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);
    const result = runCompare([fileA, fileB]);
    expect(result.status).toBe(0);
    const report = reportOf(result);
    expect(report.semanticDifferenceCount).toBe(0);
    expect(report.comparabilityLimited).toBe(false);
    expect(report.schema).toBe('CAREER-FIX-01-capture-compare-v1');
  });

  it.each([
    ['malformed JSON', '{not json'],
    ['empty object', '{}'],
    ['empty array', '[]'],
    ['JSON null', 'null'],
    ['JSON string', '"capture"']
  ])('rejects %s with exit 2 and never diffs', (_label, content) => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);
    const bad = writeCapture(dir, 'bad.json', content);
    for (const pair of [[bad, fileB], [fileA, bad]] as const) {
      const result = runCompare([...pair]);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain('Invalid CAREER-FIX-01 capture');
    }
  });

  it('rejects unsupported captureSchema and registryVersion with exit 2', () => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);
    const badSchema = writeCapture(dir, 'bad-schema.json', makeCapture({ captureSchema: 'CAREER-FIX-01-diagnostic-v1' }));
    const badRegistry = writeCapture(dir, 'bad-registry.json', makeCapture({ registryVersion: 'not a registry version!' }));
    for (const bad of [badSchema, badRegistry]) {
      const result = runCompare([fileA, bad]);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain('Invalid CAREER-FIX-01 capture');
    }
  });

  it('rejects invalid provenance metadata with exit 2', { timeout: 300_000 }, () => {
    const dir = tempDir();
    const { fileA } = writeValidPair(dir);
    const badSha = writeCapture(dir, 'bad-sha.json', makeCapture({ sourceCommitSha: 'not-a-sha' }));
    const badAsOf = writeCapture(dir, 'bad-asof.json', makeCapture({ asOf: '2026-01-01 00:00:00' }));
    const badAsOf2 = writeCapture(dir, 'bad-asof2.json', makeCapture({ asOf: '2026-13-40T99:99:99.999Z' }));
    for (const bad of [badSha, badAsOf, badAsOf2]) {
      const result = runCompare([fileA, bad]);
      expect(result.status).toBe(2);
    }
    // Two empty-object captures must never report equivalence.
    const emptyA = writeCapture(dir, 'empty-a.json', '{}');
    const emptyB = writeCapture(dir, 'empty-b.json', '{}');
    expect(runCompare([emptyA, emptyB]).status).toBe(2);
  });

  it('rejects captures missing required sections with exit 2', { timeout: 300_000 }, () => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);
    for (const section of ['domain', 'productCareer', 'view', 'insights', 'report', 'counts']) {
      const broken = makeCapture();
      delete broken[section];
      const bad = writeCapture(dir, `missing-${section}.json`, broken);
      const result = runCompare([fileA, bad]);
      expect(result.status).toBe(2);
      expect(result.stderr).toContain(`missing required section '${section}'`);
    }
    expect(runCompare([fileA, fileB]).status).toBe(0);
  });

  it('classifies provenance and compatibility differences as comparability limits (exit 0)', () => {
    const dir = tempDir();
    const fileA = writeCapture(dir, 'a.json', makeCapture());
    const fileB = writeCapture(dir, 'b.json', makeCapture({
      sourceCommitSha: 'b'.repeat(40),
      registryVersion: 'career-fix-01-baseline-v1',
      asOf: '2027-06-01T00:00:00.000Z',
      engineVersion: 'engine-test-2',
      workingTreeClean: false,
      workingTreeDirtyEntries: 3,
      captureAuthority: 'NON_AUTHORITATIVE_DIRTY_WORKING_TREE'
    }));
    const result = runCompare([fileA, fileB]);
    expect(result.status).toBe(0);
    const report = reportOf(result);
    expect(report.semanticDifferenceCount).toBe(0);
    expect(report.comparabilityLimited).toBe(true);
    expect(report.provenanceDifferenceCount).toBeGreaterThan(0);
    expect(report.compatibilityDifferenceCount).toBeGreaterThan(0);
    const notes = (report.metadataComparison as { notes: string[] }).notes;
    expect(notes.some(note => note.includes('as-of'))).toBe(true);
    expect(notes.some(note => note.includes('non-authoritative'))).toBe(true);
  });

  it('reports nested semantic differences with exit 1', () => {
    const dir = tempDir();
    const fileA = writeCapture(dir, 'a.json', makeCapture());
    const changed = makeCapture();
    (changed.view as { profession: { candidates: { candidateId: string }[] } })
      .profession.candidates[0].candidateId = 'c2-different';
    const fileB = writeCapture(dir, 'b.json', changed);
    const result = runCompare([fileA, fileB]);
    expect(result.status).toBe(1);
    const report = reportOf(result);
    expect(report.semanticDifferenceCount).toBeGreaterThan(0);
    const differences = report.differences as { path: string; category: string }[];
    expect(differences.some(d => d.path === 'view.profession.candidates[0].candidateId' && d.category === 'SEMANTIC')).toBe(true);
  });

  it('reports array differences with exit 1', () => {
    const dir = tempDir();
    const fileA = writeCapture(dir, 'a.json', makeCapture());
    const changed = makeCapture();
    (changed.domain as { evidence: { id: string }[] }).evidence = [{ id: 'e1' }, { id: 'e2-extra' }];
    const fileB = writeCapture(dir, 'b.json', changed);
    const result = runCompare([fileA, fileB]);
    expect(result.status).toBe(1);
    const report = reportOf(result);
    const differences = report.differences as { path: string }[];
    expect(differences.some(d => d.path === 'domain.evidence[1]')).toBe(true);
  });

  it('enforces output-path restrictions', { timeout: 300_000 }, () => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);

    // Repository-local output outside artifacts/ is refused.
    const insideRepo = join(repoRoot, `career-fix01-report-${process.pid}.json`);
    const refused = runCompare([fileA, fileB, '--out', insideRepo]);
    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain('artifacts/');
    expect(existsSync(insideRepo)).toBe(false);

    // Existing files are never overwritten, even outside the repository.
    const existing = join(dir, 'existing-report.json');
    writeFileSync(existing, 'pre-existing', 'utf8');
    const overwrite = runCompare([fileA, fileB, '--out', existing]);
    expect(overwrite.status).toBe(2);
    expect(overwrite.stderr).toContain('Refusing to overwrite');

    // artifacts/ (gitignored) output succeeds.
    const artifactsDir = join(repoRoot, 'artifacts');
    mkdirSync(artifactsDir, { recursive: true });
    const allowed = join(artifactsDir, `career-fix01-compare-test-${process.pid}.json`);
    try {
      const ok = runCompare([fileA, fileB, '--out', allowed]);
      expect(ok.status).toBe(0);
      expect(existsSync(allowed)).toBe(true);
    } finally {
      rmSync(allowed, { force: true });
    }
  });

  it('covers all three exit codes', { timeout: 300_000 }, () => {
    const dir = tempDir();
    const { fileA, fileB } = writeValidPair(dir);
    expect(runCompare([fileA, fileB]).status).toBe(0);
    const changed = makeCapture();
    (changed.counts as { canonicalOccurrenceCount: number }).canonicalOccurrenceCount = 99;
    const fileC = writeCapture(dir, 'c.json', changed);
    expect(runCompare([fileA, fileC]).status).toBe(1);
    expect(runCompare([fileA, join(dir, 'does-not-exist.json')]).status).toBe(2);
    expect(runCompare([fileA]).status).toBe(2);
  });
});
