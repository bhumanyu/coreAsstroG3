# LA-04 through LA-06 · Browser sign-in and first live explanation

Use a dedicated development tenant and a test principal with no other traffic.
Start with [LA-01 through LA-03](LA-01-03-ACTIVATION.md) including the denied
tenant check. Keep the existing database and migration ledger. No migration,
membership changes or production rollout are part of this change.

## Manual verification from the repository root

Use Node 22.20.x and npm 10.9.2. Stop running Vite and Node servers before a
clean installation on Windows. Use a separate disposable test database with
the test role allowed to create databases. Never use the application URL here.
Run each command separately and stop on failure.

```powershell
git rev-parse HEAD
git status --short
git check-ignore .env.local server/.env server/.env.activation
if (!$env:COREASTRO_TEST_DATABASE_URL) { throw "Configure the disposable test database first" }
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
```

Check that the three environment files are ignored before storing settings.
Verify the migration suite actually ran. The new automated tests use doubles.
The following focused checks are available when investigating failures.

```powershell
npm.cmd --prefix server test -- tests/activation.test.ts tests/liveActivation.test.ts
npm.cmd test -- src/ai/application/oauthSession.test.ts src/ai/application/remoteClient.test.ts src/components/ai/AiExplanationPanel.test.tsx
```

## LA-04 · Browser login with generation disabled

1. Keep COREASTRO_REMOTE_AI_ENABLED=false in both server/.env and
   server/.env.activation. Enable authentication and application AI, use the
   same issuer, audience, JWKS and client ID as LA-01, set the server's
   COREASTRO_BUILD_REVISION to the reviewed 40-character HEAD and set
   ALLOWED_ORIGINS=http://localhost:3000. Use HOST=127.0.0.1 and PORT=8081.
   Shell variables override env files. Check for stale overrides.
2. Register the browser callback http://localhost:3000/ in addition to the CLI
   callback http://127.0.0.1:8765/callback. Allow the exact web origin
   http://localhost:3000 for token endpoint CORS. Use a public client with
   authorization code and S256 PKCE. Set the access-token lifetime to at most
   900 seconds. Grant coreastro:read,
   coreastro:analysis:create and coreastro:explanation:generate.
3. From the repository root start the server in its own PowerShell window.

```powershell
Set-Location server
node --env-file=.env dist/index.js
```

4. From a second window at the root run the disabled probe and print public
   browser settings. Match COREASTRO_OAUTH_TARGET_PARAMETER to the provider
   (audience for Auth0, resource for RFC 8707, none for a default API).

```powershell
Set-Location server
node --env-file=.env.activation dist/activate.js probe
node --env-file=.env.activation dist/activate.js browser-env
notepad ..\.env.local
```

Merge the printed VITE_COREASTRO_ entries into the root .env.local. Preserve
unrelated settings and remove any prior unused audience or resource field.
Never copy the server file, provider key, database URL, access token or
operator credentials into Vite. Restart Vite from the root in a third window.

```powershell
npm.cmd run dev -- --strictPort
```

Open http://localhost:3000, select a synthetic chart, open AI Explanation,
choose Remote, enter the provisioned tenant and sign in. After redirect reopen
the panel and choose Remote if necessary. Expect usage and expiry with remote
generation disabled. Confirm sign-out removes the session and a nonmember
tenant is denied. Check that local explanations still work. Sign out before
changing the server configuration.

## LA-05 · Provider readiness

Use a dedicated project with a reviewed spending limit. Set OPENAI_MODEL=gpt-6-luna
and OPENAI_API_KEY in server/.env only. Leave remote disabled. From server run

```powershell
node --env-file=.env dist/provider-check.js offline
```

Review the model, build, pricing version, maximum estimated cost and reservation
in micro-USD. This validates the intended enabled configuration in memory.
It cannot confirm key validity, database state, provider pricing or live access.
Compare the repository estimates against the project's applicable pricing.

Optional network check, only with permission to send a synthetic fixture

```powershell
node --env-file=.env dist/provider-check.js network
```

This uses GET /v1/models/{model} and POST /v1/responses/input_tokens with the
selection schema. It never calls the generation endpoint. A model-stage error
may mean the key lacks metadata permissions. A count-stage error may indicate
schema, access, timeout or token-count problems. Check project permissions
and model availability before proceeding. No key, provider body or chart
should be copied into the issue tracker. A pass does not prove generation.

## LA-06 · One explicitly approved generation

This step stores a synthetic chart and can incur a real provider charge. Use
a private development instance, since enabling the server also allows other
authorized callers. Stop other clients and avoid the UTC quota reset.
Set COREASTRO_REMOTE_AI_ENABLED=true in both files, replacing the old lines.
In server/.env.activation set COREASTRO_PROBE_BUILD_REVISION to the reviewed
server build SHA and COREASTRO_PROBE_RESERVATION_MICROUSD to the exact
reservation from LA-05 (50000 under the default development policy).
Keep the API key out of this file. Restart the server and check readiness.

```powershell
curl.exe -i http://127.0.0.1:8081/health/ready
```

After HTTP 200 and explicit approval of this expense, from server run once

```powershell
node --env-file=.env.activation dist/activate.js first-live --approve-one-billable-explanation
```

The CLI checks authentication and tenant isolation, scopes, build, model,
pricing version, reservation and quota before creating a synthetic chart.
It reloads the receipt and requests CAREER_ANALYSIS once. The provider selects
engine claims. CoreAstro validates them and renders the explanation. The CLI
prints metadata only. Expect activation_passed, liveExplanation=true, the
reviewed model/build, request ID, accepted claims and chargedMicrousd.
Review status and catalogOmitted for incomplete coverage. The principal's
quota should increase by two requests and one full reservation with zero
active leases. This delta measures quota accounting. Reconcile actual provider
usage separately. The preflight cannot lock a deployment or prevent concurrent
changes. Keep the server revision and policy stable throughout the check.

For a separate browser check, sign in again and select Remote. Review the model,
reservation, usage and consent. Generating from the UI is an additional
potentially billable operation. Only proceed with separate approval. Check
the returned evidence, warnings and provenance against the active chart.
Consent is cleared for the next generation with this server.

## Failure handling and rollback

- quota or authenticated_api failure means review limits, flags, identity,
  membership and expected settings before attempting an operation.
- create or receipt failure may already have used chart quota.
- generate, provenance or settlement failure may already have incurred a
  charge. Do not repeat the command blindly. Review usage, outstanding leases,
  server audit events and provider activity. A lost response is ambiguous.
- Disable remote in both files, restart the backend, sign out and repeat
  the disabled probe. Remove or revoke the test key when finished. Disable
  VITE_COREASTRO_APPLICATION_AI_ENABLED and restart Vite to hide remote controls.
  Rollback preserves audit records, quota and stored snapshots. Use the
  established retention procedure for test data.
