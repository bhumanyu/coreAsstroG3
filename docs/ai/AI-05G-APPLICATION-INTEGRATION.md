# AI-05G — Application integration

## Scope

AI-05G mounts the governed AI-05D/E/F services behind AI-05C authentication,
with a browser-safe API client, OAuth authorization code + PKCE (S256), memory-only
access tokens, explicit consent, and the existing AI-04 explanation renderer.
Local mode remains the default. Remote mode has no automatic fallback, retry,
free-form question, chat history, or direct browser-to-OpenAI request. Career,
wealth, chart synthesis and life analysis are supported remotely. Dasha, life
themes and selected period remain local. This is evidence selection, not new
model-authored astrology or a conversational assistant.

No identity provider is assumed or provisioned by this PR. An operator must
configure an OAuth public web client and provision tenant memberships. No
registration, account recovery, password management, IdP-wide logout, refresh
token storage, or Android custom-scheme login is implemented. Sign-out cancels
local requests and clears the in-memory session; it does not revoke a token at
the issuer. The access token expires within 15 minutes. Refresh or reload
requires sign-in again. UI flow is intended for HTTPS web or loopback development.

## HTTP surface (all authentication required; no public generation)

| Method | Path | JWT scope | Body / result |
| --- | --- | --- | --- |
| GET | /v1/auth/me | coreastro:read | internal user and verified tenant |
| GET | /v1/analyses/:analysisId/access | coreastro:read | AI-05C ownership/access probe; authorized true or 404, no chart data |
| GET | /v1/ai/capabilities | coreastro:read | remote enabled, allowed tasks via UI, create/explain permissions, consent version |
| GET | /v1/ai/usage | coreastro:read | own UTC window, reserved requests/cost, active leases, own limits, halted |
| POST | /v1/analyses | coreastro:analysis:create | birth + consentVersion -> 201 trusted receipt |
| GET | /v1/analyses/:analysisId/revisions/:revisionId | coreastro:read | metadata-only owner-authorized receipt, no raw chart |
| POST | /v1/ai/explanations | coreastro:explanation:generate | exact IDs/hash/task + consentVersion -> validated result and provenance |

All tokens also require coreastro:read under AI-05C. Each call uses Authorization
Bearer and X-CoreAstro-Tenant. POST must be application/json with an exact
allowed Origin; cross-origin GET/POST use a narrow CORS preflight and no cookies.
Fastify assigns request UUID; caller requestId, identity, cost, lease, raw chart,
question, and additional fields are rejected. The browser validates the server
returned request ID and immutable revision on explanations. Server checks
readiness, JWT scope, active membership, and final exact provenance authorization.
Application handlers verify the JWT once per HTTP request and reuse only its
immutable verified claims for the same token. Before successful delivery they
re-query active membership, check token expiry/scope and recheck exact revision
authorization where applicable. Nothing is cached across requests; failures
are not cached. Issuer key/claim changes are evaluated at the next request,
not mid-request (existing JWKS cache policy still applies). Local DB revocation
continues to be checked before delivery.
Read receipts do not decompress raw snapshots; generation still loads and
verifies the full snapshot behind the quota lease. Inaccessible/expired/unknown
revisions are indistinguishable (404); unauthorized identity is 401, missing
scope 403, invalid input 400, quota 429, provider rejection 422, disabled/halted/
unavailable service 503, duplicate admission 409, deadline 408.

Birth payload (never name, place label or client-calculated evidence):

```json
{"birth":{"latitude":25.75,"longitude":85.4167,"timeZone":"Asia/Kolkata","ayanamsa":"LAHIRI","dateTimeStr":"1988-05-08T09:30:00+05:30"},"consentVersion":"AI-05G-v1"}
```

Explanation payload:
```json
{"analysisId":"<server UUID>","revisionId":"<server UUID>","snapshotHash":"<server SHA-256>","task":"CAREER_ANALYSIS","consentVersion":"AI-05G-v1"}
```

Consent is an affirmative acknowledgement for this operation and chart (including
permission to share another person's chart), not a claim of legal compliance.
Migration 009 adds immutable consent_version to admitted governance operations.
Historical and internal reservations may be null; public routes require the
actual current version on both creation and generation. A new consent text
requires a new version and additive schema update. A reservation records
acknowledgement even on an eventual failure. No consent is stored in browser
storage. Unchecking or switching chart/account/mode stops future sends; it
does not delete prior data. 24-hour snapshot access expiry is not physical
deletion. Retention/deletion, legal/privacy review and provider controls are
AI-05H requirements. Local profile data is independent of server identity.

## Operator configuration

1. Apply migration 009 with the existing runner. Do not edit 001–008. Verify nine
   ledger entries. The local DB owner can migrate; production migrator/runtime
   roles remain separate.
2. Server .env: keep application and remote disabled until ready. To enable
   authenticated application endpoints set:
   ```
   COREASTRO_APPLICATION_AI_ENABLED=true
   COREASTRO_BUILD_REVISION=<exact 40-character producing source Git SHA>
   COREASTRO_AUTH_ENABLED=true
   COREASTRO_AUTH_ISSUER=https://your-issuer.example/
   COREASTRO_AUTH_AUDIENCE=<exact resource audience>
   COREASTRO_AUTH_JWKS_URL=https://your-issuer.example/jwks
   COREASTRO_AUTH_CLIENT_ID=<public client ID>
   ALLOWED_ORIGINS=http://localhost:3000
   COREASTRO_REMOTE_AI_ENABLED=false
   ```
   Use your existing DB configuration and actual Vite origin. The API runs on
   8081 in the user's local setup. Application enablement requires auth and
   build provenance; no runtime auto-migration.
3. Configure the IdP public web client for authorization code, PKCE S256, exact
   redirect URI, token endpoint CORS, API resource audience and the three scopes
   above. AI-05C requires RS256 access tokens with typ at+jwt, kid, iss, sub,
   aud (single), exp, iat, jti, client_id and scope. Max lifetime 900 seconds.
   Provider-specific token configuration is necessary; an arbitrary ID token
   or opaque access token will not work. The issuer/authorization/token endpoints
   are pinned to one HTTPS issuer origin. Resource indicator is optional.
4. An administrator provisions entries in users (issuer and external token sub),
   tenants and tenant_memberships; do not accept arbitrary browser sign-up.
   User selects a tenant ID at sign-in; server checks membership at every call.
5. Copy .env.ai05g.example values to root .env.local, set the actual issuer,
   authorization URL, token URL, client ID, exact redirect URI, API origin,
   and VITE_COREASTRO_APPLICATION_AI_ENABLED=true. These are public settings,
   never put an API key or OAuth client secret in Vite env. Start/rebuild Vite
   after changing env. The transient PKCE verifier/state is sessionStorage only,
   consumed once, max five minutes, callback parameters scrubbed before exchange.
   Tokens are kept in memory for at most 15 minutes; no refresh tokens are used.
   Configure deployment to redact authorization code URLs from access logs and
   serve HTTPS, CSP and restrictive connect-src for the API/IdP. A single
   configured issuer avoids arbitrary discovery; issuer response parameter is
   checked if present. Browser token client requires token endpoint CORS.
6. Once the provider contract is live-certified and privacy/billing controls
   approved, set server COREASTRO_REMOTE_AI_ENABLED=true, OPENAI_MODEL to the
   AI-05F allowlisted model, and set OPENAI_API_KEY server-side only. Restart
   backend. Application activation plus remote activation are separate switches.
   Do not assume OpenAI model alias availability or pricing from unit tests.

## UX flow

Open a chart, choose Explain This Result -> Remote -> select tenant -> Sign in.
The redirect may return to the active chart route; reopen explanation and select
Remote. Check consent and choose an available remote task, then Generate
Explanation. The server calculates a new chart at server time, stores an
immutable revision, and emits its receipt. On regeneration the same scoped
receipt is fetched/verified and reused until expiry (not silently recalculated).
Timing may differ from a locally calculated chart; server as-of, hash, build
and revision are displayed explicitly. A chart/account change or unmount cancels
local requests, resets consent and discards stale response. Cancel does not
guarantee provider-side cancellation or refund; quota may remain reserved.
Usage is refreshed after execution and manually, not continuously polled.
Local mode remains available regardless of auth/API status; remote failures
never silently switch to local. No remote result or receipt is saved in local
storage. User must explicitly retry; ambiguous POST operations may have
committed, and a later retry is a new charge/admission.

## Local certification (no provider credentials necessary for automated tests)

From repo root, Windows PowerShell:
```powershell
npm.cmd --prefix server ci
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
```
Set COREASTRO_TEST_DATABASE_URL to the disposable test database before verify.
New tests cover route admission/scope/consent/strict payload, readiness, CORS,
exact metadata authorization, status mapping, consent storage immutability,
browser receipt/provenance binding, no retry, cancellation, PKCE state/replay
and the AI panel's remote consent/revision reuse. Existing AI-05D/E/F tests
exercise actual DB/engine and mocked OpenAI. Review full results and then test
the chosen IdP and provider end-to-end in a staging environment; no IdP or
provider is contacted by these deterministic mocks. AI-05H also needs load
and multi-process certification, billing/retention/revocation operations, XSS/
CSP review and actual mobile browser support.
