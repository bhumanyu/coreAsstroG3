# LA-01 through LA-03 | From health checks to authenticated application APIs

The deliverable is a real OAuth login, a separately approved database membership,
and an authenticated API smoke check with remote generation off. The server has
no public sign-up, role assignment, token minting or debug endpoint. The operator
runs these commands manually. Use synthetic identities on a local development DB
or isolated staging. No migration beyond 010 is required.

## Execution plan

| Stage | Input and action | Acceptance evidence |
| --- | --- | --- |
| LA-01 | Register a public client and API. Check pinned discovery and JWKS. Log in with S256 PKCE on the same workstation. | Signed, unexpired, single-audience access token matches the expected external subject, client and three scopes. |
| LA-02 | Review the immutable issuer/subject to user mapping. Preview and commit tenant membership using a dedicated operator login. | Inspect returns active records. Repeating a grant has no changes. Revoked or conflicting identities cannot be silently reactivated. |
| LA-03 | Enable auth and application in the local server. Keep remote off. Run the probe, optionally create a synthetic chart. | Anonymous request 401, expected user and tenant, nonmember 403, usage and capability checks, disabled generation 503, optional receipt and charge verification. |

## Prepare the branch

From repository root, using the existing Node 22.20.x and npm 10.9.2 installation
and existing dependencies. Install with npm.cmd ci and npm.cmd --prefix server ci
only if dependencies are missing. Stop Vite first on Windows if files are locked.
Set COREASTRO_TEST_DATABASE_URL for the existing disposable test cluster. Its
login needs permission to create disposable databases. Never set it to the app DB.

```powershell
git status --short
git rev-parse HEAD
if (!$env:COREASTRO_TEST_DATABASE_URL) { throw "Configure disposable DB before full verification" }
npm.cmd --prefix server test -- tests/activation.test.ts tests/migrations.integration.test.ts
npm.cmd --prefix server run verify
Set-Location server
if (!(Test-Path .env.activation)) { Copy-Item ops/activation.env.example .env.activation }
if (!(Test-Path .env.identity)) { Copy-Item ops/identity.env.example .env.identity }
git check-ignore .env.activation .env.identity .env
```

The three local files must be ignored. Use a fresh terminal if inherited environment
variables override file values. Never print the environment, callback URLs returned
by the IdP, tokens, connection strings or secrets into screenshots or build logs.

## LA-01 | Configure identity

Auth0 is the worked example. A compatible issuer can be used if it has the same
token and discovery contracts. No provider tenant or credential is provisioned by Git.

1. In a dedicated Auth0 development tenant register a custom API with a unique
   identifier such as https://api.coreastro.example. Use RS256, RFC 9068 JWT
   access-token profile and 900 seconds or less for the API access-token lifetime
   including the browser flow. Define permissions coreastro:read,
   coreastro:analysis:create and coreastro:explanation:generate. Enable appropriate
   user authorization policies and explicitly grant these permissions to a test
   user. The verifier reads the space-separated scope claim, not permissions.
2. Register a public SPA client using authorization code with PKCE and no token
   endpoint client secret. Allow the exact callback http://127.0.0.1:8765/callback
   for the operator CLI. Use the same public client ID as the server expects.
   If your provider prohibits loopback callbacks for SPA clients, use an
   isolated public client permitted for the loopback flow with the corresponding
   server client ID for this test. Do not relax the verifier. Browser Vite
   callback registration and OAuth integration in the UI belong to LA-04.
3. Create test users A and B. Retrieve each exact external subject from the
   approved provider directory. Never substitute email, display name, or an
   unverified token. Each user must have a distinct internal ID. Use the
   issuer exactly as advertised, including its trailing slash.
4. Edit .env.activation with the actual issuer, JWKS URL, audience/API identifier,
   public client ID, subject A, internal user and tenant IDs. Use audience for
   Auth0, resource for RFC 8707 providers, or none only if the issuer already
   supplies the correct API audience. Scope openid is intentionally excluded.
   The local webOrigin must exactly match an allowed origin. No trailing slash
   on either probe origin. The sample assumes localhost:3000 and API 127.0.0.1:8081.

```powershell
notepad .env.activation
node --env-file=.env.activation dist/activate.js discover
node --env-file=.env.activation dist/activate.js login
```

Discovery validates issuer, pinned JWKS, same-origin HTTPS endpoints, support for
code and compatible RSA key metadata. If the provider omits PKCE metadata the
CLI still insists on S256. Each login prints a one-time authorization link.
Open it in a private browser window on this workstation within three minutes.
The CLI binds only 127.0.0.1:8765, checks callback state/issuer/duplicates,
exchanges the code in memory and verifies the signed access token using AI-05C.
Do not share the sign-in link. No token is printed, saved or passed in argv.
The local callback listener closes after one valid response. A browser success
message only confirms receipt. Check terminal output for actual verification.

Expected login summary has verified, subjectMatches and requiredScopes true.
If login fails, check typ at+jwt, RS256, kid, iss, sub, exactly one aud,
client_id, iat, exp, jti and scope. Maximum token lifetime is 900 seconds.
A normal Auth0 token with azp in place of client_id fails. Do not bypass these checks.
Discovery alone cannot establish token compatibility. This tool uses a Node
token exchange and does not prove browser token-endpoint CORS compatibility.

References
- https://auth0.com/docs/secure/tokens/access-tokens/access-token-profiles
- https://auth0.com/docs/get-started/authentication-and-authorization-flow/authorization-code-flow-with-pkce
- https://www.rfc-editor.org/rfc/rfc9068

## LA-02 | Authorize database membership

Use an administrator on a dedicated DB to provision a fresh restricted identity
operator LOGIN. Keep its credentials separate from server/.env. The operator
role can manage identities and memberships across tenants. Restrict it to trusted
operators, use database auditing and record change approval in protected
operations records. It must never be used by the HTTP application.

In psql as DBA (backslash command is psql-only, use role Properties in pgAdmin):

```sql
CREATE ROLE coreastro_identity LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\\password coreastro_identity
GRANT CONNECT ON DATABASE coreastro TO coreastro_identity;
```

From server/ as the owner of the migrated tables, assuming the local schema
owner is coreastro_app. Substitute your actual owner. If using pgAdmin instead,
replace every quoted psql variable :"identity_role" with the actual quoted role
name and omit the psql backslash directive.

```powershell
psql -h 127.0.0.1 -U coreastro_app -d coreastro -v identity_role=coreastro_identity -f ops/identity-role.sql
notepad .env.identity
```

Set the operator URL and exact target DB name. Encode URL password characters.
Use verified TLS for any remote host or production DB. The CLI refuses to fall
back to DATABASE_URL. It checks the connected DB name and full migration ledger.
Verify host/port and DB in the local file before approving a write.
Run the following from server/ for user A after reviewing the provider subject
and the intended tenant assignment. LA-01 validates the subject. LA-02 is an
independent administrator action, so the tool does not require a user's password
or a saved bearer token. Ensure the target file hasn't changed since approval.

```powershell
node --env-file=.env.activation --env-file=.env.identity dist/membership.js inspect
node --env-file=.env.activation --env-file=.env.identity dist/membership.js grant --dry-run --create-tenant
```

For an existing tenant omit --create-tenant. An absent tenant otherwise fails.
The preview uses real parameterized writes inside a rolled-back transaction.
Inspect reports before states. The returned changes flags describe the proposed
mutations. Only after reviewing the preview run:

```powershell
node --env-file=.env.activation --env-file=.env.identity dist/membership.js grant --apply --create-tenant
node --env-file=.env.activation --env-file=.env.identity dist/membership.js inspect
```

Repeat for B using a separate ignored .env.activation-b copied from .env.activation,
changing subject, user ID, tenant ID and reversing the nonmember tenant.
Use a fresh private browser session for B. Do not grant A access to B's tenant.
Check both identities resolve independently. The CLI serializes transactions,
uses row locks and refuses remapping, disabled users/tenants and revoked memberships.
Existing grant is idempotent. No new schema, implicit sign-up, role escalation,
or implicit restoration is performed.

For an approved revocation only, use the exact target file. This immediately
blocks future authorized requests, including requests with still-valid tokens
after their next membership check. It does not delete historical data.

```powershell
node --env-file=.env.activation --env-file=.env.identity dist/membership.js revoke --dry-run
node --env-file=.env.activation --env-file=.env.identity dist/membership.js revoke --apply
```

No automatic restore command is included. Incorrect or revoked mappings require
a separate authorized identity review. Never repurpose internal IDs.

## LA-03 | Activate local backend

Keep server/.env for the existing application role. Copy only the five
COREASTRO_AUTH_* settings from .env.activation into it, replacing old entries.
Do not copy operator DB credentials. Set these local settings and keep DATABASE_URL:

```dotenv
NODE_ENV=development
HOST=127.0.0.1
PORT=8081
DB_TLS_REQUIRED=false
ALLOWED_ORIGINS=http://localhost:3000
COREASTRO_APPLICATION_AI_ENABLED=true
COREASTRO_REMOTE_AI_ENABLED=false
COREASTRO_BUILD_REVISION=<current-full-git-sha>
```

Use the actual output of git rev-parse HEAD. Avoid duplicate keys. Never add
provider API keys for this phase. Production deployments still require all
AI-05H release gates, a baked revision, TLS and restricted runtime grants.

```powershell
git rev-parse HEAD
notepad .env
node --env-file=.env dist/index.js
```

In a second terminal from server/:

```powershell
curl.exe -i http://127.0.0.1:8081/health/live
curl.exe -i http://127.0.0.1:8081/health/ready
curl.exe -i http://127.0.0.1:8081/v1/auth/me
node --env-file=.env.activation dist/activate.js probe
```

Expect 200, 200, 401 and a successful interactive sign-in followed by
activation_passed. Probe uses the same API response validators as the web app.
It checks anonymous denial, CORS, exact assigned identity, denial for a second
tenant, capabilities, consent version, own usage and a disabled explanation route.
The explanation request has an invalid empty payload and cannot invoke the provider.
GET usage can initialize governance policy/locks. A non-existent second tenant
also returns 403, so provision B first for meaningful isolation evidence.

Optional write acceptance with a synthetic chart only:

```powershell
node --env-file=.env.activation dist/activate.js probe-chart
```

One new chart is persisted and one analysis request charged to the daily quota.
No LLM generation is authorized. Run with no concurrent operations for that
principal, away from UTC midnight. The tool checks receipt and hash, expiry,
as-of and usage delta. Never blindly retry a failed write. Inspect own usage first.
Run B separately with .env.activation-b. The smoke test checks tenant admission,
while the existing AI-05H staging runner covers cross-owner revision retrieval.

## Failure handling and rollback

- configuration/discovery: verify exact URLs, real DNS, TLS, value overrides,
  same-origin endpoints, and that the client uses a compatible token profile.
- pkce_and_signed_identity: check the callback allowlist, local port availability,
  exact subject and API scope grants. No access token should be posted in chat.
- database_target or migration_ledger: check operator DB name, privileges and
  all ten checksums. Do not alter historical migration entries.
- authenticated_api: inspect sanitized request IDs and statuses. A 404 on
  /v1/auth/me means the auth route was not mounted. A 403 for the expected
  tenant means review the membership and signed identity. A 503 means check
  readiness and governance policy or the intentional REMOTE_DISABLED response.
- To return to health-only mode set application, auth and remote flags false
  in server/.env and restart. This leaves memberships and snapshots untouched.
  Revoke specific test access separately only when desired.

Release evidence must identify revision and environment and contain sanitized
outcomes only. LA-04 frontend login, live LLM calls and production deployment
are outside these three stages.
