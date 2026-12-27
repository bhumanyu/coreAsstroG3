import { createHash } from 'node:crypto';

export const MAX_SNAPSHOT_BYTES = 128 * 1024 * 1024;

// Stable JSON, independent of JSONB key ordering. Undefined optional object
// properties are omitted; non-JSON values and sparse arrays fail closed.
export function canonicalJson(value: unknown): string {
  const active = new WeakSet<object>();
  let nodes = 0;
  function encode(v: unknown, depth: number): string {
    if (++nodes > 6_000_000 || depth > 100) throw new Error('Snapshot exceeds structural limits');
    if (v === null || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'number' && Number.isFinite(v)) return JSON.stringify(v);
    if (typeof v !== 'object' || v === null || active.has(v)) throw new Error('Non-JSON snapshot value');
    active.add(v);
    try {
      if (Array.isArray(v)) {
        const items: string[] = [];
        for (let i = 0; i < v.length; i++) {
          if (!Object.hasOwn(v, i)) throw new Error('Sparse snapshot array');
          items.push(encode(v[i], depth + 1));
        }
        return '[' + items.join(',') + ']';
      }
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) throw new Error('Non-plain snapshot object');
      const obj = v as Record<string, unknown>;
      return '{' + Object.keys(obj).sort().filter(k => obj[k] !== undefined)
        .map(k => JSON.stringify(k) + ':' + encode(obj[k], depth + 1)).join(',') + '}';
    } finally { active.delete(v); }
  }
  const result = encode(value, 0);
  if (Buffer.byteLength(result, 'utf8') > MAX_SNAPSHOT_BYTES) throw new Error('Snapshot exceeds byte limit');
  return result;
}

export function fingerprint(value: unknown): string {
  return createHash('sha256').update(canonicalJson(value), 'utf8').digest('hex');
}

export function freezeJson<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeJson(child);
    Object.freeze(value);
  }
  return value;
}
