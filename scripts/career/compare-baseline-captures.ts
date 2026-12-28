/**
 * CAREER-FIX-01 local-only baseline capture comparison utility.
 *
 * Diffs two PRIVATE career-baseline capture JSON files field-by-field and
 * reports semantic differences grouped by producer section (C8, C9, C10,
 * C11, B01/B02/B04/B05/B06, evidence, presentation, metadata).
 *
 * Captures are produced by the opt-in private export in
 * `src/product/analysis/__tests__/careerFix01Baseline.test.ts`
 * (`CAREER_FIX01_EXPORT` / `CAREER_FIX01_AS_OF`). They contain chart-derived
 * personal data: keep them outside the repository or under `artifacts/`
 * (gitignored). This script never writes inside the repository unless the
 * output path resolves under `artifacts/`.
 *
 * Capture contract (schema CAREER-FIX-01-diagnostic-v2): every capture must
 * be a non-null JSON object with provenance metadata (captureSchema,
 * registryVersion, sourceCommitSha), compatibility metadata (asOf,
 * engineVersion, rulesVersion, optional versionManifest) and the producer
 * sections domain, productCareer, view, insights, report and counts.
 * Malformed JSON, empty objects, unsupported schemas, invalid provenance or
 * missing required sections are rejected before any comparison runs.
 *
 * Difference classification (three categories):
 *   - PROVENANCE: captureSchema, registryVersion, sourceCommitSha,
 *     workingTreeClean, workingTreeDirtyEntries, captureAuthority.
 *     Reported as comparability metadata; never semantic regressions.
 *   - COMPATIBILITY: asOf, engineVersion, rulesVersion, versionManifest.
 *     Reported as comparability limitations (e.g. a differing asOf means
 *     timing-derived fields are expected to differ); never semantic
 *     regressions by themselves.
 *   - SEMANTIC: everything else in the capture body (domain, productCareer,
 *     view, insights, report, counts, methodology, productStatus, ...).
 *
 * Category -> exit-code mapping:
 *   - exit 0: captures are valid and no SEMANTIC differences were found.
 *     Provenance/compatibility differences may still be reported as
 *     comparability limitations; they do not change the exit code.
 *   - exit 1: one or more SEMANTIC differences were found.
 *   - exit 2: usage error, I/O error, or invalid capture input (malformed
 *     JSON, empty object, unsupported captureSchema/registryVersion,
 *     invalid sourceCommitSha/asOf, missing required section). Invalid
 *     input never reaches the semantic-diff path.
 *
 * Usage (Node >= 22.6, no dependencies):
 *   node --experimental-strip-types scripts/career/compare-baseline-captures.ts <captureA.json> <captureB.json> [--out <report.json>]
 */

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SUPPORTED_CAPTURE_SCHEMAS: ReadonlySet<string> = new Set([
  'CAREER-FIX-01-diagnostic-v2'
]);

const REGISTRY_VERSION_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const SOURCE_COMMIT_SHA_PATTERN = /^[0-9a-f]{40}$/i;

/** Provenance metadata compared as PROVENANCE (comparability metadata). */
const PROVENANCE_KEYS = [
  'captureSchema',
  'registryVersion',
  'sourceCommitSha',
  'workingTreeClean',
  'workingTreeDirtyEntries',
  'captureAuthority'
] as const;

/** Compatibility metadata compared as COMPATIBILITY (comparability limits). */
const COMPATIBILITY_KEYS = [
  'asOf',
  'engineVersion',
  'rulesVersion',
  'versionManifest'
] as const;

/** Required provenance/compatibility fields per the capture contract. */
const REQUIRED_STRING_FIELDS = [
  'captureSchema',
  'registryVersion',
  'sourceCommitSha',
  'asOf',
  'engineVersion',
  'rulesVersion'
] as const;

/** Required producer sections per the capture contract. */
const REQUIRED_SECTIONS = [
  'domain',
  'productCareer',
  'view',
  'insights',
  'report',
  'counts'
] as const;

type DifferenceCategory = 'PROVENANCE' | 'COMPATIBILITY' | 'SEMANTIC';

interface CaptureMetadata {
  readonly captureSchema?: string;
  readonly registryVersion?: string;
  readonly sourceCommitSha?: string;
  readonly workingTreeClean?: boolean;
  readonly workingTreeDirtyEntries?: number;
  readonly captureAuthority?: string;
  readonly asOf?: string;
  readonly engineVersion?: string;
  readonly rulesVersion?: string;
  readonly productStatus?: string;
}

interface FieldDifference {
  readonly path: string;
  readonly section: string;
  readonly kind: 'VALUE' | 'TYPE' | 'MISSING_A' | 'MISSING_B';
  readonly category: DifferenceCategory;
  readonly a?: unknown;
  readonly b?: unknown;
}

interface SectionSummary {
  readonly section: string;
  readonly differences: number;
}

interface CompareReport {
  readonly schema: 'CAREER-FIX-01-capture-compare-v1';
  readonly generatedAt: string;
  readonly toolSourceCommitSha: string;
  readonly captureA: { readonly path: string; readonly metadata: CaptureMetadata };
  readonly captureB: { readonly path: string; readonly metadata: CaptureMetadata };
  readonly metadataComparison: {
    readonly sameSourceCommit: boolean;
    readonly sameAsOf: boolean;
    readonly sameRegistryVersion: boolean;
    readonly notes: readonly string[];
  };
  readonly comparabilityLimited: boolean;
  readonly provenanceDifferenceCount: number;
  readonly compatibilityDifferenceCount: number;
  readonly summary: readonly SectionSummary[];
  readonly semanticDifferenceCount: number;
  readonly differences: readonly FieldDifference[];
  readonly provenanceDifferences: readonly FieldDifference[];
  readonly compatibilityDifferences: readonly FieldDifference[];
}

const MAX_VALUE_LENGTH = 400;

function truncate(value: unknown): unknown {
  if (typeof value === 'string' && value.length > MAX_VALUE_LENGTH) {
    return `${value.slice(0, MAX_VALUE_LENGTH)}…[truncated ${value.length - MAX_VALUE_LENGTH} chars]`;
  }
  if (Array.isArray(value)) {
    return value.length > 20 ? `[array length=${value.length}]` : value.map(truncate);
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length > 20) return `{object with ${entries.length} keys}`;
    return Object.fromEntries(entries.map(([k, v]) => [k, truncate(v)]));
  }
  return value;
}

/** Map a JSON path inside a capture to its owning producer section. */
function classifySection(path: string): string {
  const p = path.toLowerCase();
  if (p.startsWith('metadata.') || p === 'capturemetadata') return 'METADATA';
  if (p.includes('canonicalexpressionanalysis') || p.includes('canonicalexpression.')) return 'C8';
  if (p.includes('canonicaldashaanalysis')) return 'C9';
  if (p.includes('canonicald10analysis')) return 'C10';
  if (p.includes('canonicalcareerfinalsynthesis') || /(^|\.)c11(\.|$)/.test(p)) return 'C11';
  if (p.includes('careeranalyticalaxes')) return 'B01';
  if (p.includes('careeroutcomeanalysis') || p.includes('outcomequalification')) return 'B02';
  if (p.includes('careerprofessionanalysis') || p.includes('profession')) return 'B04';
  if (p.includes('pathwaypotential') || p.includes('pathway')) return 'B05';
  if (p.includes('careereventtimeline') || p.includes('eventtimeline')) return 'B06';
  if (p.includes('.evidence') || p.includes('counts') || p.includes('deduptrace') || p.includes('continuity')) return 'EVIDENCE';
  if (p.startsWith('view.') || p.startsWith('insights.') || p.startsWith('report.')) return 'PRESENTATION';
  if (p.startsWith('productcareer.') || p.startsWith('domain.')) return 'PRODUCT/DOMAIN';
  return 'OTHER';
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function fail(file: string, reason: string): never {
  throw new Error(`Invalid CAREER-FIX-01 capture ${file}: ${reason}`);
}

function requireNonEmptyString(record: Record<string, unknown>, key: string, file: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) {
    fail(file, `missing or invalid required field '${key}'`);
  }
  return value;
}

function validateCaptureShape(raw: unknown, file: string): Record<string, unknown> {
  if (!isPlainObject(raw)) {
    fail(file, 'top-level value must be a non-null JSON object');
  }
  if (Object.keys(raw).length === 0) {
    fail(file, 'capture is an empty object');
  }
  for (const key of REQUIRED_STRING_FIELDS) {
    requireNonEmptyString(raw, key, file);
  }
  const captureSchema = raw.captureSchema as string;
  if (!SUPPORTED_CAPTURE_SCHEMAS.has(captureSchema)) {
    fail(file, `unsupported captureSchema '${captureSchema}' (supported: ${[...SUPPORTED_CAPTURE_SCHEMAS].join(', ')})`);
  }
  const registryVersion = raw.registryVersion as string;
  if (!REGISTRY_VERSION_PATTERN.test(registryVersion)) {
    fail(file, `invalid registryVersion '${registryVersion}'`);
  }
  const sourceCommitSha = raw.sourceCommitSha as string;
  if (!SOURCE_COMMIT_SHA_PATTERN.test(sourceCommitSha)) {
    fail(file, `invalid sourceCommitSha '${sourceCommitSha}' (expected a 40-char git SHA)`);
  }
  const asOf = raw.asOf as string;
  if (!Number.isFinite(Date.parse(asOf)) || new Date(asOf).toISOString() !== asOf) {
    fail(file, `asOf '${asOf}' is not a canonical UTC ISO-8601 timestamp`);
  }
  for (const key of REQUIRED_SECTIONS) {
    if (!isPlainObject(raw[key])) {
      fail(file, `missing required section '${key}'`);
    }
  }
  return raw;
}

function readCapture(file: string): {
  readonly metadata: CaptureMetadata;
  readonly provenance: Record<string, unknown>;
  readonly compatibility: Record<string, unknown>;
  readonly body: unknown;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    fail(file, `unreadable or malformed JSON (${error instanceof Error ? error.message : String(error)})`);
  }
  const raw = validateCaptureShape(parsed, file);

  const pick = (keys: readonly string[]): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const key of keys) {
      if (raw[key] !== undefined) out[key] = raw[key];
    }
    return out;
  };
  const provenance = pick(PROVENANCE_KEYS);
  const compatibility = pick(COMPATIBILITY_KEYS);

  const metadata: CaptureMetadata = {
    captureSchema: raw.captureSchema as string,
    registryVersion: raw.registryVersion as string,
    sourceCommitSha: raw.sourceCommitSha as string,
    workingTreeClean: raw.workingTreeClean as boolean | undefined,
    workingTreeDirtyEntries: raw.workingTreeDirtyEntries as number | undefined,
    captureAuthority: raw.captureAuthority as string | undefined,
    asOf: raw.asOf as string,
    engineVersion: raw.engineVersion as string,
    rulesVersion: raw.rulesVersion as string,
    productStatus: raw.productStatus as string | undefined
  };

  const consumed = new Set<string>([...PROVENANCE_KEYS, ...COMPATIBILITY_KEYS]);
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!consumed.has(key)) body[key] = value;
  }
  return { metadata, provenance, compatibility, body };
}

function toolSourceCommitSha(): string {
  try {
    return execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  } catch {
    return 'UNAVAILABLE';
  }
}

function repoRoot(): string {
  try {
    return execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
  } catch {
    return process.cwd();
  }
}

/**
 * Resolve symlinks/junctions/case aliases by realpath-ing the deepest
 * existing ancestor of `target` and re-appending the missing segments.
 */
function nearestRealPath(target: string): string {
  let current = resolve(target);
  const missing: string[] = [];
  while (!existsSync(current)) {
    const parent = dirname(current);
    if (parent === current) break;
    missing.unshift(basename(current));
    current = parent;
  }
  let real = realpathSync(current);
  for (const segment of missing) real = join(real, segment);
  return real;
}

function isInside(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
}

function assertSafeOutputPath(outPath: string): void {
  const resolved = resolve(outPath);
  if (existsSync(resolved)) {
    throw new Error(`Refusing to overwrite existing file: ${resolved}`);
  }
  const realTarget = nearestRealPath(resolved);
  const realRoot = nearestRealPath(repoRoot());
  if (!isInside(realRoot, realTarget)) return;
  const artifactsReal = nearestRealPath(join(realRoot, 'artifacts'));
  if (!isInside(artifactsReal, realTarget)) {
    throw new Error(
      `Refusing to write report inside the repository outside artifacts/ (gitignored): ${resolved}`
    );
  }
}

function diffValues(
  path: string,
  a: unknown,
  b: unknown,
  category: DifferenceCategory,
  out: FieldDifference[]
): void {
  if (Object.is(a, b)) return;
  const section = classifySection(path);
  if (a === undefined) {
    out.push({ path, section, kind: 'MISSING_A', category, b: truncate(b) });
    return;
  }
  if (b === undefined) {
    out.push({ path, section, kind: 'MISSING_B', category, a: truncate(a) });
    return;
  }
  const aObj = a !== null && typeof a === 'object';
  const bObj = b !== null && typeof b === 'object';
  if (aObj !== bObj) {
    out.push({ path, section, kind: 'TYPE', category, a: truncate(a), b: truncate(b) });
    return;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      out.push({ path, section, kind: 'TYPE', category, a: truncate(a), b: truncate(b) });
      return;
    }
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i++) {
      diffValues(`${path}[${i}]`, a[i], b[i], category, out);
    }
    return;
  }
  if (aObj) {
    const aRecord = a as Record<string, unknown>;
    const bRecord = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(aRecord), ...Object.keys(bRecord)]);
    for (const key of [...keys].sort()) {
      diffValues(path ? `${path}.${key}` : key, aRecord[key], bRecord[key], category, out);
    }
    return;
  }
  out.push({ path, section, kind: 'VALUE', category, a: truncate(a), b: truncate(b) });
}

function diffMetadata(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  category: DifferenceCategory
): FieldDifference[] {
  const out: FieldDifference[] = [];
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const key of [...keys].sort()) {
    diffValues(`metadata.${key}`, a[key], b[key], category, out);
  }
  return out;
}

function main(): number {
  const args = process.argv.slice(2);
  const positional: string[] = [];
  let outPath: string | undefined;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') {
      outPath = args[++i];
      if (!outPath) throw new Error('--out requires a path');
    } else {
      positional.push(args[i]);
    }
  }
  if (positional.length !== 2) {
    console.error('Usage: node --experimental-strip-types scripts/career/compare-baseline-captures.ts <captureA.json> <captureB.json> [--out <report.json>]');
    return 2;
  }
  const [fileA, fileB] = positional;
  for (const file of [fileA, fileB]) {
    if (!existsSync(file)) throw new Error(`Capture file not found: ${file}`);
  }

  const captureA = readCapture(fileA);
  const captureB = readCapture(fileB);

  const semanticDifferences: FieldDifference[] = [];
  diffValues('', captureA.body, captureB.body, 'SEMANTIC', semanticDifferences);
  const provenanceDifferences = diffMetadata(captureA.provenance, captureB.provenance, 'PROVENANCE');
  const compatibilityDifferences = diffMetadata(captureA.compatibility, captureB.compatibility, 'COMPATIBILITY');
  const differences = [...semanticDifferences];

  const bySection = new Map<string, number>();
  for (const d of semanticDifferences) bySection.set(d.section, (bySection.get(d.section) ?? 0) + 1);
  const summary: SectionSummary[] = [...bySection.entries()]
    .map(([section, count]) => ({ section, differences: count }))
    .sort((a, b) => b.differences - a.differences || a.section.localeCompare(b.section));

  const notes: string[] = [];
  for (const d of provenanceDifferences) {
    notes.push(`provenance difference at ${d.path}: captures are not from identical provenance.`);
  }
  for (const d of compatibilityDifferences) {
    notes.push(`comparability limitation at ${d.path}: ${d.path === 'metadata.asOf'
      ? 'captures use different as-of timestamps; timing-derived fields are expected to differ.'
      : 'capture compatibility metadata differs; interpret semantic differences with care.'}`);
  }
  if (captureA.metadata.sourceCommitSha !== captureB.metadata.sourceCommitSha) {
    notes.push('Captures were produced at different source commits; differences may include intentional code changes.');
  }
  if (captureA.metadata.asOf !== captureB.metadata.asOf) {
    notes.push('Captures use different as-of timestamps; timing-derived fields are expected to differ.');
  }
  if (captureA.metadata.registryVersion !== captureB.metadata.registryVersion) {
    notes.push('Captures declare different baseline registry versions.');
  }
  if (captureA.metadata.captureAuthority === 'NON_AUTHORITATIVE_DIRTY_WORKING_TREE' ||
      captureB.metadata.captureAuthority === 'NON_AUTHORITATIVE_DIRTY_WORKING_TREE') {
    notes.push('At least one capture was produced from a dirty working tree and is marked non-authoritative.');
  }
  if (!captureA.metadata.sourceCommitSha || captureA.metadata.sourceCommitSha === 'UNAVAILABLE') {
    notes.push('Capture A has no usable sourceCommitSha metadata.');
  }
  if (!captureB.metadata.sourceCommitSha || captureB.metadata.sourceCommitSha === 'UNAVAILABLE') {
    notes.push('Capture B has no usable sourceCommitSha metadata.');
  }

  const report: CompareReport = {
    schema: 'CAREER-FIX-01-capture-compare-v1',
    generatedAt: new Date().toISOString(),
    toolSourceCommitSha: toolSourceCommitSha(),
    captureA: { path: fileA, metadata: captureA.metadata },
    captureB: { path: fileB, metadata: captureB.metadata },
    metadataComparison: {
      sameSourceCommit: captureA.metadata.sourceCommitSha === captureB.metadata.sourceCommitSha,
      sameAsOf: captureA.metadata.asOf === captureB.metadata.asOf,
      sameRegistryVersion: captureA.metadata.registryVersion === captureB.metadata.registryVersion,
      notes
    },
    comparabilityLimited: provenanceDifferences.length > 0 || compatibilityDifferences.length > 0,
    provenanceDifferenceCount: provenanceDifferences.length,
    compatibilityDifferenceCount: compatibilityDifferences.length,
    summary,
    semanticDifferenceCount: semanticDifferences.length,
    differences,
    provenanceDifferences,
    compatibilityDifferences
  };

  const json = JSON.stringify(report, null, 2);
  if (outPath) {
    assertSafeOutputPath(outPath);
    writeFileSync(resolve(outPath), json, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    console.info(`Compare report written: ${resolve(outPath)}`);
  } else {
    console.log(json);
  }

  console.info(
    `Semantic differences: ${semanticDifferences.length}; ` +
    `provenance differences: ${provenanceDifferences.length}; ` +
    `compatibility differences: ${compatibilityDifferences.length}`
  );
  for (const note of notes) console.info(`note: ${note}`);
  return semanticDifferences.length === 0 ? 0 : 1;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
