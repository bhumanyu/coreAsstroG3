import { describe, expect, it } from 'vitest';
import {
  canonicalJson,
  relevantDirtyPaths,
  resolveCertificationInputPath,
  semanticFixtureHash,
  sha256Bytes,
  verifyManifestInputFiles,
  verifyManifestSha256
} from '../lib/certificationManifest.ts';
import { repoRoot } from '../lib/util.ts';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

describe('certification manifest canonicalization', () => {
  it('sorts object keys and fixture ids deterministically', () => {
    expect(canonicalJson({ b: 2, a: 1 })).toBe('{"a":1,"b":2}');
    const first = semanticFixtureHash([
      { id: 'B', expected: 2 },
      { id: 'A', expected: 1 }
    ]);
    const second = semanticFixtureHash([
      { expected: 1, id: 'A' },
      { expected: 2, id: 'B' }
    ]);
    expect(first).toBe(second);
  });

  it('detects semantic fixture tampering', () => {
    const original = semanticFixtureHash([{ id: 'A', expected: 1 }]);
    expect(semanticFixtureHash([{ id: 'A', expected: 2 }])).not.toBe(original);
  });

  it('orders dasha timeline arrays by startUtc,level,sequenceIndex', () => {
    const entry = (startUtc: string, level: string, sequenceIndex: number, payload: string) => ({
      startUtc, level, sequenceIndex, payload
    });
    const forward = semanticFixtureHash([{
      id: 'D',
      timeline: [
        entry('2020-01-01T00:00:00Z', 'MD', 0, 'a'),
        entry('2020-01-01T00:00:00Z', 'AD', 1, 'b'),
        entry('2019-01-01T00:00:00Z', 'MD', 0, 'c')
      ]
    }]);
    const shuffled = semanticFixtureHash([{
      id: 'D',
      timeline: [
        entry('2020-01-01T00:00:00Z', 'AD', 1, 'b'),
        entry('2019-01-01T00:00:00Z', 'MD', 0, 'c'),
        entry('2020-01-01T00:00:00Z', 'MD', 0, 'a')
      ]
    }]);
    expect(forward).toBe(shuffled);
    // Non-timeline arrays keep declaration order.
    const ordered = semanticFixtureHash([{ id: 'X', values: [2, 1] }]);
    const reversed = semanticFixtureHash([{ id: 'X', values: [1, 2] }]);
    expect(ordered).not.toBe(reversed);
  });

  it('excludes volatile fields at any depth', () => {
    const base = { id: 'A', expected: { value: 1 } };
    const volatile = {
      id: 'A',
      expected: { value: 1 },
      timestamps: { startedAt: 1 },
      executionMetadata: { host: 'x' },
      invocationId: 'inv-1',
      reportCommitSha: 'abc',
      nested: { invocationId: 'inv-2', keep: true }
    };
    expect(semanticFixtureHash([volatile]))
      .toBe(semanticFixtureHash([{ ...base, nested: { keep: true } }]));
    expect(semanticFixtureHash([{
      ...base,
      timestamps: { a: 1 },
      invocationId: 'x'
    }])).toBe(semanticFixtureHash([base]));
  });

  it('scopes dirty-tree checks to certification-relevant paths', () => {
    const dirty = relevantDirtyPaths(repoRoot(), 'HEAD');
    expect(Array.isArray(dirty)).toBe(true);
  });
});

describe('manifest input verification', () => {
  const tempDirs: string[] = [];
  function tempRoot(): string {
    const dir = mkdtempSync(join(tmpdir(), 'gate0-manifest-'));
    tempDirs.push(dir);
    return dir;
  }
  function cleanup() {
    for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  }

  it('rejects tampered, missing, and escaping input files', () => {
    const root = tempRoot();
    try {
      mkdirSync(join(root, 'inputs'), { recursive: true });
      writeFileSync(join(root, 'inputs', 'a.json'), '{"v":1}');
      const goodSha = sha256Bytes(Buffer.from('{"v":1}'));

      expect(resolveCertificationInputPath(root, 'inputs/a.json')).not.toBeNull();
      expect(resolveCertificationInputPath(root, '../escape.json')).toBeNull();
      expect(resolveCertificationInputPath(root, '..\\escape.json')).toBeNull();
      expect(resolveCertificationInputPath(root, '')).toBeNull();

      const issues = verifyManifestInputFiles({
        inputFiles: [
          { path: 'inputs/a.json', sha256: goodSha },
          { path: 'inputs/missing.json', sha256: '0'.repeat(64) },
          { path: '../outside.json', sha256: '0'.repeat(64) },
          { path: 'inputs/a.json', sha256: 'f'.repeat(64) }
        ]
      }, root);
      expect(issues).toContain('MANIFEST_INPUT_MISSING:inputs/missing.json');
      expect(issues).toContain('MANIFEST_INPUT_PATH_ESCAPE:../outside.json');
      expect(issues).toContain('MANIFEST_INPUT_HASH_MISMATCH:inputs/a.json');

      writeFileSync(join(root, 'inputs', 'a.json'), '{"v":2}');
      const stale = verifyManifestInputFiles({
        inputFiles: [{ path: 'inputs/a.json', sha256: goodSha }]
      }, root);
      expect(stale).toEqual(['MANIFEST_INPUT_HASH_MISMATCH:inputs/a.json']);
    } finally {
      cleanup();
    }
  });

  it('verifies manifestSha256 over canonical content minus the field itself', () => {
    const partial = { schemaVersion: 1, b: 2, a: { z: 1, y: 2 } };
    const manifest = {
      ...partial,
      manifestSha256: sha256Bytes(Buffer.from(canonicalJson(partial)))
    };
    expect(verifyManifestSha256(manifest)).toBe(true);
    expect(verifyManifestSha256({ ...manifest, a: { z: 1, y: 3 } })).toBe(false);
    expect(verifyManifestSha256({ ...manifest, manifestSha256: 'f'.repeat(64) })).toBe(false);
  });
});
