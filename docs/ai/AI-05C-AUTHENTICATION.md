# AI-05C — Authentication and tenant isolation

Baseline: 435c36fa85eb4e5a771e13621aab876d941b0df0 (CoreAstroG3).
This is a provider-neutral JWT resource-server implementation, not an identity provider.

## Decisions

- Use an operator-configured OAuth/OIDC identity provider that issues RFC 9068-style RS256 JWT access tokens. No tokens are minted by CoreAstro; no passwords, refresh tokens or signing keys are stored.
- The provider must support the access-token profile in this document. Non-conforming providers require a deliberate adapter/security review, not a relaxation of verification.
- Authentication routes default OFF. Remote explanation routes remain unmounted regardless of auth or remote AI flags. No chart content, snapshots, claims or provider prompts are exposed.
- Existing 001/002 tables are sufficient. No migration modifications. Users/tenants are provisioned by an authorized operator; identity is the exact (issuer, subject) pair, and CoreAstro users.id is the internal principal subject. No automatic enrollment.
- X-CoreAstro-Tenant is a *selector*, never proof of authorization. Every request checks the active user/tenant/membership. Analysis access is owner-only, with tenant match, current membership, non-deleted/non-revoked and future non-null expiry. Old rows with NULL expiry fail closed; AI-05D defines the actual trusted snapshot/revision service.
- SQL is parameterized, and no snapshot is selected by the authorization probe. Missing and inaccessible analyses return the same 404 after authentication.
- Intended for same-origin HTTPS reverse proxy or direct non-browser bearer requests. Cross-origin browser preflight and the native/mobile login flow are deferred to AI-05G. Do not add wildcard CORS, cookies or tokens to URLs.
- No RLS in this increment: tenant isolation is enforced by this repository boundary, not a database-wide guarantee against arbitrary SQL. Use a dedicated read-only runtime role; AI-05D/E must define scoped write paths and review database-level defense in depth.
- Token lifetime is at most 15 minutes; membership/tenant/user revocation checked on each request and access probe. Upstream access-token revocation is not instantaneous for offline JWT verification: use short expiry and internal account/membership revocation; if immediate IdP session revocation is required, add provider-supported introspection or revocation handling before exposure.
- The AI-03 adapter is intentionally unmounted; AI-05F must recheck exact authorised revision, current identity and token lifetime just before delivery, and retain execution capacity until work settles. AI-05B detached shutdown and Gate-0/browser regressions remain mandatory release gates.

## Install dependency and verify

After applying the code patch, use the supported Node 22.20.x/npm 10.9.2. The server dependency is pinned to jose 6.3.1; the npm-generated server lockfile is committed. From the repository root:

    npm.cmd ci
    npm.cmd --prefix server ci
    npm.cmd --prefix server run verify
    npm.cmd run lint
    npm.cmd test
    npm.cmd run verify:bundle

For dependency upgrades, update and commit both server/package.json and server/package-lock.json using npm. Use npm rather than npm.cmd on Linux. Do not bypass the protected root or backend CI steps. CI already supplies COREASTRO_TEST_DATABASE_URL; local tests skip integration only when not in CI and that variable is absent. Run integration tests on a disposable local Postgres server with a dedicated test administrator, never production.

## Configuration

Existing .env settings are unchanged. Auth startup requires:

    COREASTRO_AUTH_ENABLED=true
    COREASTRO_AUTH_ISSUER=https://<your-issuer>/
    COREASTRO_AUTH_AUDIENCE=coreastro-api
    COREASTRO_AUTH_JWKS_URL=https://<your-issuer>/<trusted-jwks-path>
    COREASTRO_AUTH_CLIENT_ID=<registered-client-id>
    COREASTRO_REMOTE_AI_ENABLED=false

Replace placeholders with actual IdP values, exact issuer including any trailing slash. Set issuer, audience, JWKS URL and client ID from the controlled provider configuration. Use an HTTPS issuer/JWKS URL, no URL credentials or query strings. The IdP must issue RS256 access tokens with typ=at+jwt, a kid, iss, sub, a sole aud matching the resource, exp, iat, jti, client_id and scope including coreastro:read. Token expiry and age max 900 seconds, with 5 seconds of clock tolerance for verification but no post-expiry delivery. ID tokens, HS256 and unsigned tokens are not API credentials. Tokens must be acquired by a legitimate IdP flow; no demo token signing endpoint.

A single configured issuer/client is supported in this increment. Key rotation is handled by the shared remote JWKS resolver (3-second timeout, 30-second refresh cooldown and 5-minute cache). No token-supplied key URLs. Rate limits across instances are part of AI-05E. Keep the endpoint behind HTTPS and trusted ingress controls.

## Operator enrollment and database privileges

There is no public provisioning API. An authorized operator creates the tenant, user and membership using the exact verified IdP issuer and sub. The example is a psql template, not automatically run by the app. Set these variables to real operator-approved values in a protected administrative session; do not reuse an existing internal ID for another identity.

    BEGIN;
    INSERT INTO tenants(id) VALUES (:'tenant_id');
    INSERT INTO users(id, issuer, subject)
      VALUES (:'user_id', :'issuer', :'external_subject');
    INSERT INTO tenant_memberships(tenant_id, user_id)
      VALUES (:'tenant_id', :'user_id');
    COMMIT;

For existing identities, resolve the exact issuer/subject to the existing internal ID and create only an approved membership. No upsert that changes ownership or reenables revoked accounts. No user-supplied ID decides authorization. Runtime DB user should not own the schema or have CREATE, UPDATE, DELETE, TRUNCATE, superuser or BYPASSRLS access in phase C; separately controlled migration and provisioning roles may write. Grant read privileges for the migration ledger and identity tables and only the analysis metadata columns needed by the query. Verify privileges in the deployment environment.

## Routes

When auth is OFF, the existing health routes are the only application routes. When auth is ON:

| Method/path | Headers | Output |
|---|---|---|
| GET /v1/auth/me | Authorization: Bearer ACCESS_TOKEN, X-CoreAstro-Tenant: TENANT_ID | 200 {userId,tenantId} |
| GET /v1/analyses/ANALYSIS_ID/access | same | 200 {authorized:true} or 404 |
| POST /v1/ai/explanations | any | 404 (not mounted) |

401 invalid/absent token; 400 invalid tenant or analysis ID; 403 valid token but no active selected membership; 404 indistinguishable missing/denied analysis; 503 dependency unavailable; 408 request deadline. Responses use no-store and generic errors. No JWT, birth details, claim contents or external subjects in logs. Health probes remain anonymous under the existing origin policy.

Example PowerShell after securely acquiring a real token (do not paste tokens into chat or commit them):

    curl.exe -i -H "Authorization: Bearer $env:COREASTRO_ACCESS_TOKEN" -H "X-CoreAstro-Tenant: tenant-a" http://127.0.0.1:8080/v1/auth/me

Use HTTPS except on loopback for local development.

## Required acceptance

Existing root lint/tests, Gate-0 and browser bundle/acceptance gates; server build/lint/test/engine smoke; actual Postgres owner/tenant/issuer/active membership/revocation isolation; JWT valid/wrong issuer/audience/client/algorithm/type/key/signature/expiry/scope, missing credential and dependency outage; default-off routes and remote routes always unavailable; execution slots retained until auth work settles; no changes to AI-00–AI-04 or applied SQL. Check actual provider-issued test token in the configured test deployment, and verify deployment DB privileges. Test local and Docker auth enablement; the included tests use a signed local JWKS plus disposable PostgreSQL, not a hosted IdP.

Local review validation: Node 22.20.0 / npm 10.9.2; root and server npm ci passed; server verify passed (TypeScript, 31 tests passed including 10 auth tests, 8 real PostgreSQL tests skipped without an isolated local integration database, build, and Node golden chart smoke). CI must run the real integration tests. Actual IdP interoperability, Docker auth enablement, deployment privileges and remaining release gates must be verified before exposure.
