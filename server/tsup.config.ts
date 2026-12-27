import { defineConfig } from 'tsup';
export default defineConfig({
  entry: { index: 'src/index.ts', 'migrate-cli': 'src/database/migrate-cli.ts', 'engine-smoke': 'src/engine-smoke.ts', 'real-explanation': 'src/ai/realExplanationService.ts' },
  format: ['esm'], platform: 'node', target: 'node22', clean: true, splitting: false,
  external: ['@kuntay/swisseph', '@kuntay/swisseph-data'],
  define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', SSR: true }) }
});
