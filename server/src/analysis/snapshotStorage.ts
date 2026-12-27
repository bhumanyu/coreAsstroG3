import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { canonicalJson, MAX_SNAPSHOT_BYTES } from './canonicalJson';
import { verifySnapshot, type SnapshotRecord } from './trustedSnapshot';

const MAX_COMPRESSED_BYTES = 16 * 1024 * 1024;
const ENCODING = 'canonical-json-gzip-base64-v1';

// JSONB stores a bounded compressed representation of the full canonical
// document. The digest covers the uncompressed canonical UTF-8 bytes.
export function encodeSnapshot(record: SnapshotRecord): string {
  const bytes = Buffer.from(canonicalJson(record.snapshot), 'utf8');
  const compressed = gzipSync(bytes, { level: 6 });
  if (compressed.length > MAX_COMPRESSED_BYTES) throw new Error('Compressed snapshot exceeds limit');
  return JSON.stringify({ encoding: ENCODING, payload: compressed.toString('base64') });
}

export function decodeSnapshot(value: unknown, hash: string): SnapshotRecord | null {
  try {
    if (!value || typeof value !== 'object') return null;
    const { encoding, payload } = value as Record<string, unknown>;
    if (encoding !== ENCODING || typeof payload !== 'string' ||
        payload.length > Math.ceil(MAX_COMPRESSED_BYTES / 3) * 4) return null;
    const compressed = Buffer.from(payload, 'base64');
    if (compressed.length > MAX_COMPRESSED_BYTES || compressed.toString('base64') !== payload) return null;
    const bytes = gunzipSync(compressed, { maxOutputLength: MAX_SNAPSHOT_BYTES });
    if (createHash('sha256').update(bytes).digest('hex') !== hash) return null;
    const snapshot: unknown = JSON.parse(bytes.toString('utf8'));
    if (!verifySnapshot(snapshot, hash)) return null;
    return { snapshot, hash };
  } catch { return null; }
}
