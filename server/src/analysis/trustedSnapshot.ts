import { randomUUID, createHash } from 'node:crypto';
import { z } from 'zod';
import { AyanamsaType, Planet, type BirthDetails } from '../../../src/types';
import { validateBirthDetails } from '../../../src/core/validation/birthDetailsValidation';
import { parseUtcDate } from '../../../src/engine/solarTime';
import { ProductAnalysisService } from '../../../src/product/analysis/productAnalysisService';
import { swissEphemerisAdapter } from '../../../src/engine/ephemeris/swissEphemerisAdapter';
import { AI_ASSISTANT_INTERPRETATION_POLICY_VERSION } from '../../../src/ai/policy/aiAssistantTaskPolicy';
import type { Ai03StoredAnalysis } from '../../../src/ai/server/ai03Execution';
import type { AnalysisContext, AnalysisVersionConfiguration } from '../../../src/core/analysis/AnalysisContext';
import type { Principal } from '../auth/identityRepository';
import { canonicalJson, fingerprint, freezeJson } from './canonicalJson';

export const SNAPSHOT_SCHEMA = 'AI-05D-v1';
export const SNAPSHOT_TTL_MS = 24 * 60 * 60 * 1000;
export const isRevisionId = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export const isBuildRevision = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{40}$/.test(v);

const birthInput = z.object({
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timeZone: z.string().min(1).max(100),
  ayanamsa: z.nativeEnum(AyanamsaType).refine(v => v !== AyanamsaType.TROPICAL),
  dateTimeStr: z.string().max(40).regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/),
}).strict();
export type TrustedBirthInput = z.infer<typeof birthInput>;

export function parseTrustedBirth(value: unknown, asOf: Date): TrustedBirthInput {
  const parsed = birthInput.safeParse(value);
  if (!parsed.success || validateBirthDetails(parsed.data as BirthDetails).length) throw new Error('Invalid trusted birth input');
  const date = parseUtcDate(parsed.data.dateTimeStr);
  if (!Number.isFinite(asOf.getTime()) || date.getUTCFullYear() < 1800 || date.getUTCFullYear() > 2399 ||
      date.getTime() > asOf.getTime()) throw new Error('Birth instant outside supported range');
  return parsed.data;
}

export interface SnapshotMetadata {
  readonly analysisId: string;
  readonly revisionId: string;
  readonly tenantId: string;
  readonly ownerUserId: string;
  readonly asOf: string;
  readonly createdAt: string;
  readonly expiresAt: string;
}
export interface SnapshotConfiguration {
  readonly buildRevision: string;
  readonly methodology: AnalysisContext['methodology'];
  readonly engineVersion: string;
  readonly ruleVersion: string;
  readonly interpretationPolicyVersion: string;
  readonly versionConfiguration: AnalysisVersionConfiguration;
  readonly ephemeris: { readonly adapterVersion: string; readonly ephemerisVersion: string; readonly dataSource: string };
}
export interface TrustedSnapshot {
  readonly schemaVersion: typeof SNAPSHOT_SCHEMA;
  readonly metadata: SnapshotMetadata;
  readonly input: TrustedBirthInput;
  readonly inputFingerprint: string;
  readonly configuration: SnapshotConfiguration;
  readonly configurationFingerprint: string;
  readonly status: 'READY' | 'PARTIAL';
  readonly data: Ai03StoredAnalysis;
}
export interface SnapshotRecord {
  readonly snapshot: TrustedSnapshot;
  readonly hash: string;
}

// This pure calculation boundary has no provider/client/chart injection point.
// The service below is the authorized persistence boundary.
export async function calculateTrustedSnapshot(
  principal: Principal, value: unknown, asOf: Date, buildRevision: string, signal?: AbortSignal,
): Promise<SnapshotRecord> {
  signal?.throwIfAborted();
  if (!isBuildRevision(buildRevision)) throw new Error('Invalid producing build revision');
  const input = parseTrustedBirth(value, asOf);
  const asOfIso = asOf.toISOString();
  const { snapshot: run } = await new ProductAnalysisService().analyzeRun(input, {
    asOf: asOfIso, includeAiExplanation: false, includeSelectedPeriodAiExplanation: false,
  });
  signal?.throwIfAborted();
  const p = run.pipelineState;
  const { context, horoscope, versionConfiguration } = run;
  if (!p || (p.status !== 'READY' && p.status !== 'PARTIAL') || !horoscope ||
      !p.domainInterpretations || !p.lifeAnalysis || !p.temporalState || !versionConfiguration ||
      context.asOf !== asOfIso || p.temporalState.asOf !== asOfIso ||
      versionConfiguration.interpretationPolicyVersion !== AI_ASSISTANT_INTERPRETATION_POLICY_VERSION) {
    throw new Error('CoreAstro did not produce a trusted analysis');
  }
  const configuration: SnapshotConfiguration = {
    buildRevision, methodology: context.methodology, engineVersion: context.engineVersion,
    ruleVersion: context.rulesVersion, interpretationPolicyVersion: AI_ASSISTANT_INTERPRETATION_POLICY_VERSION,
    versionConfiguration,
    ephemeris: { adapterVersion: swissEphemerisAdapter.version, ephemerisVersion: swissEphemerisAdapter.ephemerisVersion,
      dataSource: swissEphemerisAdapter.dataSource },
  };
  const createdAt = new Date(Math.max(asOf.getTime(), Date.now()));
  const snapshot: TrustedSnapshot = {
    schemaVersion: SNAPSHOT_SCHEMA,
    metadata: { analysisId: randomUUID(), revisionId: randomUUID(), tenantId: principal.tenantId,
      ownerUserId: principal.subject, asOf: asOfIso, createdAt: createdAt.toISOString(),
      expiresAt: new Date(createdAt.getTime() + SNAPSHOT_TTL_MS).toISOString() },
    input, inputFingerprint: fingerprint(input), configuration, configurationFingerprint: fingerprint(configuration),
    status: p.status,
    data: { horoscope, domainInterpretations: p.domainInterpretations, lifeAnalysis: p.lifeAnalysis,
      temporalState: p.temporalState, ruleVersion: context.rulesVersion,
      interpretationPolicyVersion: AI_ASSISTANT_INTERPRETATION_POLICY_VERSION },
  };
  const serialized = canonicalJson(snapshot);
  const normalized = freezeJson(JSON.parse(serialized) as TrustedSnapshot);
  const hash = createHash('sha256').update(serialized, 'utf8').digest('hex');
  if (!snapshotShapeValid(normalized)) throw new Error('Incomplete trusted analysis');
  return Object.freeze({ snapshot: normalized, hash });
}

// Integrity check for the known schema. This is not a signature or proof
// against a database administrator who can rewrite both data and digest.
function snapshotShapeValid(value: unknown): value is TrustedSnapshot {
  try {
    const s = value as TrustedSnapshot;
    const m = s.metadata, c = s.configuration, d = s.data;
    const created = new Date(m.createdAt), asOf = new Date(m.asOf), expires = new Date(m.expiresAt);
    const valid = s.schemaVersion === SNAPSHOT_SCHEMA && isRevisionId(m.analysisId) && isRevisionId(m.revisionId) &&
      typeof m.tenantId === 'string' && typeof m.ownerUserId === 'string' &&
      created.toISOString() === m.createdAt && asOf.toISOString() === m.asOf && expires.toISOString() === m.expiresAt &&
      asOf <= created && expires.getTime() - created.getTime() === SNAPSHOT_TTL_MS &&
      (s.status === 'READY' || s.status === 'PARTIAL') && isBuildRevision(c.buildRevision) &&
      !!c.engineVersion && !!c.ruleVersion && !!c.interpretationPolicyVersion &&
      c.methodology.calculationEngine === c.engineVersion && c.methodology.rulesEngine === c.ruleVersion &&
      c.versionConfiguration.interpretationPolicyVersion === c.interpretationPolicyVersion &&
      !!c.ephemeris.adapterVersion && !!c.ephemeris.ephemerisVersion && !!c.ephemeris.dataSource &&
      d.ruleVersion === c.ruleVersion && d.interpretationPolicyVersion === c.interpretationPolicyVersion &&
      d.temporalState.asOf === m.asOf && Object.values(Planet).every(p => !!d.horoscope.planetFacts[p]) &&
      Array.isArray(d.domainInterpretations) && d.domainInterpretations.length > 0 &&
      Array.isArray(d.lifeAnalysis.domains) && d.lifeAnalysis.domains.length > 0 &&
      fingerprint(parseTrustedBirth(s.input, asOf)) === s.inputFingerprint &&
      fingerprint(d.horoscope.birthDetails) === s.inputFingerprint &&
      fingerprint(c) === s.configurationFingerprint;
    return valid;
  } catch { return false; }
}

export function verifySnapshot(value: unknown, hash: string): value is TrustedSnapshot {
  try { return snapshotShapeValid(value) && fingerprint(value) === hash; } catch { return false; }
}
