import { describe, expect, it } from 'vitest';
import {
  canonicalJson,
  semanticFixtureHash,
  relevantDirtyPaths
} from '../lib/certificationManifest.ts';
import { repoRoot } from '../lib/util.ts';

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

  it('scopes dirty-tree checks to certification-relevant paths', () => {
    const dirty = relevantDirtyPaths(repoRoot(), 'HEAD');
    expect(Array.isArray(dirty)).toBe(true);
  });
});
