import { defineConfig } from 'tsup';
export default defineConfig({
  entry: { 'live-release':'src/production/live-release-cli.ts', 'activation-audit':'src/activation/audit-cli.ts', 'provider-check':'src/activation/provider-check-cli.ts', activate: "src/activation/activate-cli.ts", membership: "src/activation/membership-cli.ts", index: 'src/index.ts', 'migrate-cli': 'src/database/migrate-cli.ts', 'engine-smoke': 'src/engine-smoke.ts', 'real-explanation': 'src/ai/realExplanationService.ts', 'retention-cli':'src/production/retention-cli.ts', 'staging-certify':'src/production/staging-cli.ts', 'runtime-check':'src/production/runtime-check-cli.ts', 'runtime-role-smoke':'src/production/runtime-role-smoke-cli.ts', 'expiry-cli':'src/production/expiry-cli.ts' },
  format: ['esm'], platform: 'node', target: 'node22', clean: true, splitting: false,
  external: ['@kuntay/swisseph', '@kuntay/swisseph-data'],
  define: { 'import.meta.env': JSON.stringify({ DEV: false, PROD: true, MODE: 'production', SSR: true }) }
});
