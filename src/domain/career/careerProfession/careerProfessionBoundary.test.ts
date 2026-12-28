import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

describe('careerProfession Boundary Enforcement', () => {
  const forbiddenImports = [
    'careerDasha',
    'careerFinalSynthesis',
    'domain/timing',
    'transit'
  ];

  const modulePath = join(__dirname);

  // Dynamic enumeration: automatically include all .ts files in the directory
  const sourceFiles = readdirSync(modulePath)
    .filter(file => file.endsWith('.ts') && !file.endsWith('.test.ts'));

  for (const file of sourceFiles) {
    describe(file, () => {
      it('should not import from forbidden modules', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');

        for (const forbidden of forbiddenImports) {
          // Check for import statements
          const importPattern = new RegExp(
            `import.*from.*['"].*${forbidden}.*['"]`,
            'i'
          );
          expect(content).not.toMatch(importPattern);
        }
      });

      it('should not import AI runtime modules', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');
        const forbiddenAiImport = /import\s+(?!type\b)[^;]*?from\s+['"][^'"]*(?:\/ai\/|^ai\/)[^'"]*['"]/i;
        expect(content).not.toMatch(forbiddenAiImport);
      });

      it('may import only canonical D10 types, never the D10 calculation integration', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');
        const forbiddenD10RuntimeImport = /import\s+(?!type\b)[^;]*?from\s+['"][^'"]*careerD10\/[^'"]*['"]/i;
        const forbiddenD10TypeImport = /import\s+type[^;]*?from\s+['"][^'"]*careerD10\/(?!careerD10CanonicalTypes)[^'"]*['"]/i;
        expect(content).not.toMatch(forbiddenD10RuntimeImport);
        expect(content).not.toMatch(forbiddenD10TypeImport);
      });

      it('should not import from AI modules', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');

        // Check for AI-related imports (uppercase-only, case-sensitive)
        // Pattern matches standalone uppercase AI path segments only (e.g. '../AI/engine')
        // Does not match lowercase 'ai' or names like 'openai'/'ai-engine'
        // The 's' flag allows '.' to match newlines for multi-line import statements
        const aiPattern = /import\s+[^;]*?\s+from\s+['"][^'"]*\bAI\b[^'"]*['"]/;
        expect(content).not.toMatch(aiPattern);
      });

      it('should not import from Dasha/event-timing modules used to establish a profession', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');

        // Check for Dasha imports
        const dashaPattern = /import.*from.*['"].*dasha.*['"]/i;
        expect(content).not.toMatch(dashaPattern);

        // Check for event-timing imports
        const timingPattern = /import.*from.*['"].*timing.*['"]/i;
        expect(content).not.toMatch(timingPattern);
      });

      it('should not import from raw horoscope/chart astrology calculation', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');

        // Check for direct horoscope/chart calculation imports
        // This module should only consume pre-computed outputs, not perform calculations
        const horoscopePattern = /import.*from.*['"].*horoscope.*['"]/i;
        expect(content).not.toMatch(horoscopePattern);

        const chartPattern = /import.*from.*['"].*chart.*['"]/i;
        expect(content).not.toMatch(chartPattern);
      });

      it('should not self-match the test file itself', () => {
        const filePath = join(modulePath, file);
        const content = readFileSync(filePath, 'utf-8');

        // The test file should not import from itself
        const selfPattern = new RegExp(
          `import.*from.*['"].*${file}.*['"]`,
          'i'
        );
        expect(content).not.toMatch(selfPattern);
      });
    });
  }

  it('does not let a runtime import span across a permitted type-only D10 import', () => {
    const fixture = [
      "import { something } from '../career/otherModule';",
      "import type { X } from '../careerD10/careerD10CanonicalTypes';",
    ].join('\n');

    const forbiddenD10RuntimeImport = /import\s+(?!type\b)[^;]*?from\s+['"][^'"]*careerD10\/[^'"]*['"]/i;
    const forbiddenD10TypeImport = /import\s+type[^;]*?from\s+['"][^'"]*careerD10\/(?!careerD10CanonicalTypes)[^'"]*['"]/i;

    expect(fixture).not.toMatch(forbiddenD10RuntimeImport);
    expect(fixture).not.toMatch(forbiddenD10TypeImport);
  });

  it('still flags a non-type runtime import from the canonical D10 types module', () => {
    const fixture = "import { x } from '../careerD10/careerD10CanonicalTypes';";

    const forbiddenD10RuntimeImport = /import\s+(?!type\b)[^;]*?from\s+['"][^'"]*careerD10\/[^'"]*['"]/i;

    expect(fixture).toMatch(forbiddenD10RuntimeImport);
  });
});
