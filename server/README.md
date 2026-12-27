# AI-05B server foundation

Health-only by default. AI-05C adds optional, default-off JWT identity and owner-access probe routes; see [AI-05C authentication](../docs/ai/AI-05C-AUTHENTICATION.md). No AI execution route is mounted, including when the remote flag is true. AI-05D–G remain separate increments. Do not expose an explanation endpoint until the AI-03 production readiness checklist is met.

## Local setup (Node 22.20.x, npm 10.9.2)

From repository root:

    npm ci
    npm --prefix server ci
    npm --prefix server run verify
    npm test
    npm run lint
    npm run verify:bundle

The server requires a committed server/package-lock.json. If absent, generate it using npm 10.9.2 with npm --prefix server install --package-lock-only and commit it before running CI or Docker builds.

Copy server/.env.example to server/.env, set actual DB credentials and allowed origins; do not commit secrets. Build with npm --prefix server run build, then from server/:

    node --env-file=.env dist/migrate-cli.js
    node --env-file=.env dist/index.js

GET /health/live checks process health; GET /health/ready verifies the migration ledger and database availability. Run migrations as a separate deployment job with DDL rights; runtime credentials should have least privilege. The runner takes a transaction-scoped advisory lock and verifies SHA-256 checksums. No automatic migrations on HTTP startup.

Docker: build from repo root with docker build -f server/Dockerfile . (the build context must exclude local .env files and node_modules). Supply configuration at runtime. Run the migration command separately before readiness succeeds.

## Configuration

See .env.example and serverConfig.ts. DATABASE_URL and ALLOWED_ORIGINS are required. Remote flag defaults false; true requires allowlisted model and API key but does not mount any AI route. Request deadline is capped at 30s, provider deadline at 15s. Database connection, statement and lock deadlines are bounded. Ingress limit is process-global, not distributed. Future host adapters must honor deadlineSignal and enforce distributed quotas.

## Review limitations

The detailed approved configuration table and DDL were not accessible during implementation. The environment names, defaults and schema are proposed foundations and require comparison before adoption. Migration unit tests use a simulated ledger; CI also runs real PostgreSQL integration tests against a uniquely named disposable database. Never point the integration test URL at production. Verify on a disposable PostgreSQL instance before deployment. Engine smoke verification bundles a separate Node entry using a static production import.meta.env shim; it calculates the canonical and Vaishali golden charts after initializing Swiss Ephemeris, without executing AI. No engine code is modified. Browser bundle exclusion and all runtime checks require local execution.

### AI-05E governance (internal only)

Migrations 006–007 add distributed admission, exact integer cost ceilings,
lease accounting and privacy-minimized audit records. No remote explanation
or generation route is activated. See [AI-05E governance](../docs/ai/AI-05E-GOVERNANCE.md)
for the policy, internal service contract and production activation requirements.

### AI-05F real LLM integration (internal only)

See [AI-05F real LLM integration](../docs/ai/AI-05F-REAL-LLM.md) for the
server-only composition, provider contract, token/cost accounting, migration
008, privacy conditions and local verification. No new HTTP route is mounted.

### AI-05G application integration (default off)

See [AI-05G application integration](../docs/ai/AI-05G-APPLICATION-INTEGRATION.md)
for endpoint contracts, scope and consent, migration 009, web OAuth/PKCE setup,
explicit activation flags, local verification and production limitations.
