import { afterEach, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { ephemerisDir } from '../lib/se.ts';
import { GATE0_ROOT, repoRoot } from '../lib/util.ts';

const originalCwd = process.cwd();

afterEach(() => {
  process.chdir(originalCwd);
});

describe('cwd-independent Gate-0 paths', () => {
  it('resolves ephemeris data and boundary fixtures identically from either launch directory', () => {
    const resolvedPaths = [repoRoot(), GATE0_ROOT].map(cwd => {
      process.chdir(cwd);
      return {
        ephemeris: ephemerisDir(),
        boundaryVectors: join(GATE0_ROOT, 'captures/boundary-vectors.v1.json')
      };
    });

    expect(resolvedPaths[0]).toEqual(resolvedPaths[1]);
  });
});
