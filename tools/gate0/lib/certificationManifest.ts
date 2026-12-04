import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { repoRoot } from './util.ts';

export const CERTIFICATION_MANIFEST_SCHEMA_VERSION = 1;

export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(item => canonicalJson(item)).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map(key =>
      `${JSON.stringify(key)}:${canonicalJson(record[key])}`
    ).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function sha256Bytes(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function sha256File(path: string): string {
  return sha256Bytes(readFileSync(path));
}

export function semanticFixtureHash(fixtures: readonly unknown[]): string {
  const fixturesSorted = [...fixtures].sort((a, b) => {
    const aId = (a as { id?: unknown })?.id;
    const bId = (b as { id?: unknown })?.id;
    return String(aId ?? '').localeCompare(String(bId ?? ''));
  });
  return sha256Bytes(Buffer.from(canonicalJson({
    algorithm: 'sorted-json-v1',
    fixtures: fixturesSorted
  })));
}

export interface CertificationManifestInput {
  readonly testedCandidateSha: string;
  readonly validationCommand: string;
  readonly validationToolSha?: string;
  readonly ciRunId?: string;
  readonly fixtureSet: readonly unknown[];
  readonly inputPaths: readonly string[];
  readonly sourceVersions: Readonly<Record<string, string>>;
  readonly toolchain: Readonly<Record<string, string>>;
  readonly approval: unknown;
}

export interface CertificationManifest {
  readonly schemaVersion: 1;
  readonly canonicalization: {
    readonly algorithm: 'sorted-json-v1';
    readonly jsonKeys: 'recursive-key-order';
    readonly fixtureOrder: 'id';
    readonly dashaTimelineOrder: 'startUtc,level,sequenceIndex';
    readonly excluded: readonly string[];
  };
  readonly testedEngineSha: string;
  readonly validationToolSha: string;
  readonly ciRunId: string | null;
  readonly validationCommand: string;
  readonly toolchain: Readonly<Record<string, string>>;
  readonly sourceVersions: Readonly<Record<string, string>>;
  readonly inputFiles: readonly {
    readonly path: string;
    readonly sha256: string;
  }[];
  readonly semanticFixtureSetHash: string;
  readonly approvalIdentity: unknown;
  readonly relevantDirtyPaths: readonly string[];
  readonly manifestSha256: string;
}

export function gitHead(root = repoRoot()): string {
  return execFileSync('git', ['rev-parse', 'HEAD'], {
    cwd: root,
    encoding: 'utf8'
  }).trim();
}

export function relevantDirtyPaths(root = repoRoot(), candidateHead?: string): readonly string[] {
  const head = candidateHead ?? gitHead(root);
  const output = execFileSync('git', ['diff', '--name-only', head, '--'], {
    cwd: root,
    encoding: 'utf8'
  });
  const tracked = output.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], {
    cwd: root,
    encoding: 'utf8'
  }).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  const relevantPrefixes = [
    'src/engine/validation/',
    'tools/gate0/',
    'docs/release/release-policy.json',
    'tools/gate0/approvals.json'
  ];
  return [...new Set([...tracked, ...untracked])]
    .filter(path => relevantPrefixes.some(prefix =>
      prefix.endsWith('/') ? path.startsWith(prefix) : path === prefix
    ))
    .sort();
}

export function buildCertificationManifest(
  input: CertificationManifestInput,
  root = repoRoot()
): CertificationManifest {
  const actualHead = gitHead(root);
  if (actualHead !== input.testedCandidateSha) {
    throw new Error(`testedCandidateSha mismatch: actual=${actualHead} supplied=${input.testedCandidateSha}`);
  }
  const inputFiles = [...new Set(input.inputPaths)]
    .sort()
    .map(path => {
      const absolute = resolve(root, path);
      if (!existsSync(absolute)) {
        throw new Error(`Required certification input missing: ${path}`);
      }
      return { path, sha256: sha256File(absolute) };
    });
  const partial = {
    schemaVersion: CERTIFICATION_MANIFEST_SCHEMA_VERSION,
    canonicalization: {
      algorithm: 'sorted-json-v1' as const,
      jsonKeys: 'recursive-key-order' as const,
      fixtureOrder: 'id' as const,
      dashaTimelineOrder: 'startUtc,level,sequenceIndex' as const,
      excluded: ['timestamps', 'executionMetadata', 'invocationId', 'reportCommitSha']
    },
    testedEngineSha: actualHead,
    validationToolSha: input.validationToolSha ?? actualHead,
    ciRunId: input.ciRunId ?? null,
    validationCommand: input.validationCommand,
    toolchain: input.toolchain,
    sourceVersions: input.sourceVersions,
    inputFiles,
    semanticFixtureSetHash: semanticFixtureHash(input.fixtureSet),
    approvalIdentity: input.approval,
    relevantDirtyPaths: relevantDirtyPaths(root, actualHead)
  };
  return {
    ...partial,
    manifestSha256: sha256Bytes(Buffer.from(canonicalJson(partial)))
  };
}
