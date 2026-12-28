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
 * Usage (Node >= 22.6, no dependencies):
 *   node --experimental-strip-types scripts/career/compare-baseline-captures.ts <captureA.json> <captureB.json> [--out <report.json>]
 *
 * Exit code: 0 = no semantic differences, 1 = semantic differences found,
 * 2 = usage/IO error.
 */

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

interface CaptureMetadata {
  readonly captureSchema?: string;
  readonly registryVersion?: string;
  readonly sourceCommitSha?: string;
  readonly asOf?: string;
  readonly engineVersion?: string;
  readonly rulesVersion?: string;
  readonly productStatus?: string;
}

interface FieldDifference {
  readonly path: string;
  readonly section: string;
  readonly kind: 'VALUE' | 'TYPE' | 'MISSING_A' | 'MISSING_B';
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
  readonly summary: readonly SectionSummary[];
  readonly semanticDifferenceCount: number;
  readonly metadataDifferenceCount: number;
  readonly differences: readonly FieldDifference[];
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

function isSemantic(section: string): boolean {
  return section !== 'METADATA';
}

function diffValues(path: string, a: unknown, b: unknown, out: FieldDifference[]): void {
  if (Object.is(a, b)) return;
  const section = classifySection(path);
  if (a === undefined) {
    out.push({ path, section, kind: 'MISSING_A', b: truncate(b) });
    return;
  }
  if (b === undefined) {
    out.push({ path, section, kind: 'MISSING_B', a: truncate(a) });
    return;
  }
  const aObj = a !== null && typeof a === 'object';
  const bObj = b !== null && typeof b === 'object';
  if (aObj !== bObj) {
    out.push({ path, section, kind: 'TYPE', a: truncate(a), b: truncate(b) });
    return;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) {
      out.push({ path, section, kind: 'TYPE', a: truncate(a), b: truncate(b) });
      return;
    }
    const length = Math.max(a.length, b.length);
    for (let i = 0; i < length; i++) {
      diffValues(`${path}[${i}]`, a[i], b[i], out);
    }
    return;
  }
  if (aObj) {
    const aRecord = a as Record<string, unknown>;
    const bRecord = b as Record<string, unknown>;
    const keys = new Set([...Object.keys(aRecord), ...Object.keys(bRecord)]);
    for (const key of [...keys].sort()) {
      diffValues(path ? `${path}.${key}` : key, aRecord[key], bRecord[key], out);
    }
    return;
  }
  out.push({ path, section, kind: 'VALUE', a: truncate(a), b: truncate(b) });
}

function readCapture(file: string): { readonly metadata: CaptureMetadata; readonly body: unknown } {
  const raw = JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
  const metadata: CaptureMetadata = {
    captureSchema: raw.captureSchema as string | undefined,
    registryVersion: raw.registryVersion as string | undefined,
    sourceCommitSha: raw.sourceCommitSha as string | undefined,
    asOf: raw.asOf as string | undefined,
    engineVersion: raw.engineVersion as string | undefined,
    rulesVersion: raw.rulesVersion as string | undefined,
    productStatus: raw.productStatus as string | undefined
  };
  const { captureSchema: _s, registryVersion: _r, sourceCommitSha: _c, ...rest } = raw;
  return { metadata, body: rest };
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

function assertSafeOutputPath(outPath: string): void {
  const resolved = resolve(outPath);
  const root = resolve(repoRoot());
  const insideRepo = resolved === root || resolved.startsWith(root + sep);
  if (!insideRepo) return;
  const artifactsDir = resolve(root, 'artifacts') + sep;
  if (!resolved.startsWith(artifactsDir)) {
    throw new Error(
      `Refusing to write report inside the repository outside artifacts/ (gitignored): ${resolved}`
    );
  }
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

  const differences: FieldDifference[] = [];
  diffValues('', captureA.body, captureB.body, differences);

  const semantic = differences.filter(d => isSemantic(d.section));
  const metadataOnly = differences.filter(d => !isSemantic(d.section));

  const bySection = new Map<string, number>();
  for (const d of differences) bySection.set(d.section, (bySection.get(d.section) ?? 0) + 1);
  const summary: SectionSummary[] = [...bySection.entries()]
    .map(([section, count]) => ({ section, differences: count }))
    .sort((a, b) => b.differences - a.differences || a.section.localeCompare(b.section));

  const notes: string[] = [];
  if (captureA.metadata.sourceCommitSha !== captureB.metadata.sourceCommitSha) {
    notes.push('Captures were produced at different source commits; differences may include intentional code changes.');
  }
  if (captureA.metadata.asOf !== captureB.metadata.asOf) {
    notes.push('Captures use different as-of timestamps; timing-derived fields are expected to differ.');
  }
  if (captureA.metadata.registryVersion !== captureB.metadata.registryVersion) {
    notes.push('Captures declare different baseline registry versions.');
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
    summary,
    semanticDifferenceCount: semantic.length,
    metadataDifferenceCount: metadataOnly.length,
    differences
  };

  const json = JSON.stringify(report, null, 2);
  if (outPath) {
    assertSafeOutputPath(outPath);
    writeFileSync(resolve(outPath), json, { encoding: 'utf8', flag: 'wx' });
    console.info(`Compare report written: ${resolve(outPath)}`);
  } else {
    console.log(json);
  }

  console.info(`Semantic differences: ${semantic.length}; metadata differences: ${metadataOnly.length}`);
  for (const note of notes) console.info(`note: ${note}`);
  return semantic.length === 0 ? 0 : 1;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
