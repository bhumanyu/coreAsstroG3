import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { repoRoot } from './util.ts';

export const CERTIFICATION_MANIFEST_SCHEMA_VERSION = 1;

/**
 * Canonical fixture-set identity (`sorted-json-v1`):
 * - object keys are sorted recursively;
 * - fixtures are ordered by `id`;
 * - volatile per-invocation fields are excluded at any depth;
 * - arrays whose every element carries a `startUtc` string (dasha timeline
 *   entries) are ordered by `startUtc`, then `level`, then `sequenceIndex`.
 */
export const SEMANTIC_HASH_EXCLUDED_KEYS = Object.freeze([
  'timestamps',
  'executionMetadata',
  'invocationId',
  'reportCommitSha'
] as const);

const SEMANTIC_HASH_EXCLUDED = new Set<string>(SEMANTIC_HASH_EXCLUDED_KEYS);
const DASHA_TIMELINE_ORDER_FIELDS = ['startUtc', 'level', 'sequenceIndex'] as const;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isDashaTimelineEntry(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && typeof value.startUtc === 'string';
}

function compareCanonicalField(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a ?? '').localeCompare(String(b ?? ''));
}

function compareDashaTimelineEntries(a: Record<string, unknown>, b: Record<string, unknown>): number {
  for (const field of DASHA_TIMELINE_ORDER_FIELDS) {
    const diff = compareCanonicalField(a[field], b[field]);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Recursively drop volatile keys and order dasha timeline arrays. */
export function normalizeFixtureValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(normalizeFixtureValue);
    if (items.length > 1 && items.every(isDashaTimelineEntry)) {
      return [...items].sort(compareDashaTimelineEntries);
    }
    return items;
  }
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (SEMANTIC_HASH_EXCLUDED.has(key)) continue;
      out[key] = normalizeFixtureValue(value[key]);
    }
    return out;
  }
  return value;
}

export function semanticFixtureHash(fixtures: readonly unknown[]): string {
  const fixturesSorted = [...fixtures]
    .sort((a, b) => {
      const aId = (a as { id?: unknown })?.id;
      const bId = (b as { id?: unknown })?.id;
      return String(aId ?? '').localeCompare(String(bId ?? ''));
    })
    .map(normalizeFixtureValue);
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

/**
 * Paths the certification run itself regenerates. Dirty state under these
 * prefixes is expected output, not a tampered input.
 */
export const CERTIFICATION_GENERATED_PATH_PREFIXES = Object.freeze([
  'artifacts/release/',
  'tools/gate0/reports/',
  'tools/gate0/dasha-verification.v1.json'
] as const);

export function isCertificationGeneratedPath(path: string): boolean {
  return CERTIFICATION_GENERATED_PATH_PREFIXES.some(prefix => path.startsWith(prefix));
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

/**
 * Dirty certification inputs after excluding paths the run generates itself.
 * Any entry here means a required input was modified outside the run and
 * certification must fail closed.
 */
export function certificationBlockingDirtyPaths(
  root = repoRoot(),
  candidateHead?: string
): readonly string[] {
  return relevantDirtyPaths(root, candidateHead)
    .filter(path => !isCertificationGeneratedPath(path));
}

/**
 * Resolve a manifest-declared input path safely under the repository root.
 * Returns null for empty, absolute, or `..`-escaping paths.
 */
export function resolveCertificationInputPath(root: string, path: string): string | null {
  if (typeof path !== 'string' || path.trim().length === 0 || path.includes(String.fromCharCode(0))) {
    return null;
  }
  const resolved = resolve(root, path);
  const rel = relative(root, resolved);
  if (rel === '' || rel.startsWith('..') || isAbsolute(rel)) {
    return null;
  }
  return resolved;
}

/**
 * Re-verify every `inputFiles` entry: safe path resolution, existence, and
 * SHA-256 recomputation. Returns issue codes for the caller to record.
 */
export function verifyManifestInputFiles(
  manifest: Pick<CertificationManifest, 'inputFiles'>,
  root = repoRoot()
): readonly string[] {
  const issues: string[] = [];
  for (const input of manifest.inputFiles ?? []) {
    const absolute = resolveCertificationInputPath(root, input.path);
    if (absolute === null) {
      issues.push(`MANIFEST_INPUT_PATH_ESCAPE:${input.path}`);
      continue;
    }
    if (!existsSync(absolute)) {
      issues.push(`MANIFEST_INPUT_MISSING:${input.path}`);
      continue;
    }
    if (sha256File(absolute) !== input.sha256) {
      issues.push(`MANIFEST_INPUT_HASH_MISMATCH:${input.path}`);
    }
  }
  return issues;
}

/**
 * Recompute `manifestSha256` over the manifest's canonical content excluding
 * only its own `manifestSha256` field.
 */
export function verifyManifestSha256(
  manifest: Record<string, unknown>
): boolean {
  const { manifestSha256, ...rest } = manifest;
  return typeof manifestSha256 === 'string'
    && sha256Bytes(Buffer.from(canonicalJson(rest))) === manifestSha256;
}

export function buildCertificationManifest(
  input: CertificationManifestInput,
  root = repoRoot()
): CertificationManifest {
  const actualHead = gitHead(root);
  if (actualHead !== input.testedCandidateSha) {
    throw new Error(`testedCandidateSha mismatch: actual=${actualHead} supplied=${input.testedCandidateSha}`);
  }
  const blockingDirty = certificationBlockingDirtyPaths(root, actualHead);
  if (blockingDirty.length > 0) {
    throw new Error(
      `Certification inputs are dirty; refusing to certify: ${blockingDirty.join(', ')}`
    );
  }
  const inputFiles = [...new Set(input.inputPaths)]
    .sort()
    .map(path => {
      const absolute = resolveCertificationInputPath(root, path);
      if (absolute === null || !existsSync(absolute)) {
        throw new Error(`Required certification input missing or unsafe: ${path}`);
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
      excluded: [...SEMANTIC_HASH_EXCLUDED_KEYS]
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
