# LA-08 — Live production certification and controlled release

## 1. Responsibilities and status

LA-08 joins AI-05H production controls, LA-01–06 identity/provider activation
and LA-07 operational audit into one reproducible release-evidence workflow.
It introduces no database migration, provider replacement, public admin route,
production deployment or automatic flag change. Existing local Ollama is useful
for development; it cannot produce production certification evidence.

| Stage | Inputs | Output |
| --- | --- | --- |
| Local/CI | Reviewed commit, disposable PostgreSQL | Unit, integration, engine, bundle and container evidence |
| Artifact | Clean git revision, immutable registry image digest | Approved artifact and frontend build record |
| Staging read-only | HTTPS, two synthetic tenants, separate TLS audit login | Read-only JSON, no chart or LLM generation |
| Staging live | Matching fresh read-only JSON, explicit one-call approval | One synthetic chart, one governed explanation, correlated LA-07 audit |
| Review | Both evidence files, completed human gates | Review record bound to SHA, digest and file hashes |
| Production | Explicit separately authorized operator deployment | Remote-disabled initial boot, monitored controlled activation |

This is evidence collection and review, not a cryptographic attestation or
automatic authority to enable production AI. The CLI accepts operator-supplied
image digest; operators must verify the deployed digest against the registry
and actual workload. The disabled probe has no provider build terms. The live
probe verifies the build revision returned by the application and the persisted
request from the selected staging database. Actual deployment identity and
privacy, provider billing, capacity, browser and incident evidence remain
human/operator responsibilities.

## 2. Local verification (Windows PowerShell, repo root)

Do not run these against the normal application DB. Keep the existing
COREASTRO_TEST_DATABASE_URL pointing at the disposable PostgreSQL service with
test role that can create databases. Stop Vite/server before dependency reinstall.
Run separately and stop on any failure, including skipped integration tests.

```powershell
git status --short
git rev-parse HEAD
node --version
npm.cmd --version
npm.cmd ci
npm.cmd --prefix server ci
npm.cmd --prefix server test -- tests/liveRelease.test.ts tests/production.test.ts tests/migrations.integration.test.ts
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
npm.cmd --prefix server audit --omit=dev
npm.cmd audit
```

The new tests use fetch and audit doubles; no real provider calls. CI and actual
staging remain required. The existing ledger ends with 011_activation_audit.sql;
do not create migration 012 or edit old entries. Apply any missing migration
through migrate-cli only. Resolve or explicitly disposition the existing C11
unreferenced evidence diagnostic. Do not run forced dependency upgrades as part
of release evidence.

For continued local development, keep NODE_ENV=development, DB_TLS_REQUIRED=false
for a loopback database, and use the existing LA-05 Ollama settings. LA-08's TLS
staging probe intentionally does not accept that local environment. You can
complete local/CI verification without a paid API call or deployable cloud
environment; the live OpenAI certification remains pending in that case.

## 3. Stage the exact release artifact

Follow [AI-05H production operator runbook](AI-05H-PRODUCTION-CERTIFICATION.md)
for the hardened Docker image, database role script, migration job, TLS reverse
proxy template and OAuth settings. Build from a clean checkout.

```powershell
$revision = (git rev-parse HEAD).Trim()
docker build --build-arg "BUILD_REVISION=$revision" -f server/Dockerfile -t "coreastro-server:$revision" .
docker run --rm --entrypoint node "coreastro-server:$revision" dist/engine-smoke.js
docker image inspect "coreastro-server:$revision"
```

Push to your approved registry, scan/sign according to deployment policy,
record the immutable registry digest and select the image by digest in the
orchestrator. Retain frontend artifact SHA and configuration evidence as well.
Do not enter a local image tag in the release digest field. Ensure the actual
staging and eventual production artifacts are built from the reviewed revision.
Keep staging and production DBs, IdP identities, projects and credentials
separate. Real hostnames, registry, secret manager and TLS certificates must
be provisioned by the operator.

Create or restore a dedicated staging DB on verified TLS with all eleven
migrations. Use separate migration-owner, runtime and audit LOGIN roles.
Apply server/ops/runtime-role.sql after migration and confirm production
startup checks, runtime role, pg_stat_ssl, build revision, policy fingerprint
and health readiness. Use managed TLS, not NODE_TLS_REJECT_UNAUTHORIZED=0.
Use the LA-07 grants for the audit login. Review permissions and network
access; read-only role has operational metadata access across tenants.
Grant least privilege, never use the schema owner or runtime login in the probe.
 
Initial staging runtime settings include NODE_ENV=production, verified
DB_TLS_REQUIRED=true, COREASTRO_AUTH_ENABLED=true,
COREASTRO_APPLICATION_AI_ENABLED=true, COREASTRO_REMOTE_AI_ENABLED=false,
COREASTRO_DEV_OLLAMA_ENABLED=false, reviewed COREASTRO_BUILD_REVISION and
explicit COREASTRO_GOVERNANCE_POLICY_JSON. Use exact HTTPS frontend origin,
the real IdP, and the production-mode container that contains the baked SHA.
The reference nginx proxy sets HSTS max-age=31536000 and disables automatic
POST replay. Verify browser CSP and the allowlist on your actual deployment.

Provision two distinct synthetic internal user/tenant pairs with no shared
membership. User A needs read/create/explain; B needs read. Use authorized
OAuth PKCE to obtain short-lived access tokens (RFC 9068 JWTs as required by
the backend). The CLI verifies that the tokens resolve to expected internal
IDs. Do not copy access tokens, raw chart data or keys to chat, git or logs.

## 4. Configure the staging evidence runner

From server:

```powershell
if (!(Test-Path .env.live-release)) {
    Copy-Item ops/live-release.env.example .env.live-release
}
git check-ignore .env.live-release
notepad .env.live-release
```

Fill all placeholders with actual staging values. Set the exact build revision,
registry image digest, internal users and tenants, audit database URL and name,
and identical policy JSON to the deployed server. Set a reviewed p95 latency
threshold. The number of reads is capped at 100, concurrency at 10. Use the
same values across both stages. Keep actual credentials private. An existing
PowerShell environment variable can override a Node env-file value; remove
stale overrides before running. Never use your local Ollama URL.

Prepare a private ignored evidence directory. PowerShell 5's default output
redirection can produce UTF-16; use UTF8 explicitly. Do not rewrite the read
evidence file after the live run, because its exact byte hash is bound to live
evidence. Use a fresh directory for every attempt.

```powershell
$evidence = Join-Path (Get-Location) ("artifacts/la08-" + [DateTime]::UtcNow.ToString("yyyyMMdd-HHmmss"))
New-Item -ItemType Directory -Path $evidence | Out-Null
$readFile = Join-Path $evidence "read-only.json"
$liveFile = Join-Path $evidence "live.json"
$reviewFile = Join-Path $evidence "review.json"
```

## 5. Read-only staging acceptance (remote disabled)

```powershell
node --env-file=.env.live-release dist/live-release.js --read-only |
    Set-Content -Encoding utf8 $readFile
if ($LASTEXITCODE -ne 0) { throw "Read-only certification failed" }
Get-Content $readFile
```

The CLI performs bounded HTTPS health, HSTS/security headers, cache and CORS
checks (including denied null origin), anonymous denial, two identity checks,
wrong-tenant denial, read latency, capabilities and API usage versus LA-07
database reconciliation. It requires remote disabled and checks the audit
connection's TLS, database name, migration checksums, policy fingerprint and
principal. No chart POST, provider request or database mutation is issued by
the CLI; existing read-own-usage implementation may initialize its policy row.
The report includes the explicitly declared revision/digest, policy and hashed
principal pair, timing and quota day. It does not contain user IDs or tokens.

If any check fails, correct staging and repeat read-only. A historical unknown
settlement, missing consent, halt or stale unfinished lease requires review.
Use a clean, isolated synthetic principal instead of changing history. Latency
here is a bounded read sample, not a peak capacity certificate.

## 6. One explicitly approved live staging explanation

Only continue with reviewed provider access and pricing/privacy/billing,
a capped separate provider project/key, explicit expense approval and a matching
read-only artifact less than 24h old. Keep all other clients off the synthetic
principal and avoid the UTC reset. Never switch to Ollama or another model to
pass a production evidence check.

On staging server ONLY, set COREASTRO_REMOTE_AI_ENABLED=true,
OPENAI_MODEL=gpt-6-luna, OPENAI_API_KEY via secret injection, and
COREASTRO_REMOTE_APPROVED_REVISION to the identical producing SHA.
Restart staging and verify readiness. Refresh the two OAuth tokens if necessary.
In .env.live-release add COREASTRO_STAGING_LIVE_ACK=one-billable-explanation
(keep the actual OpenAI key out of this file).

```powershell
node --env-file=.env.live-release dist/live-release.js --live $readFile |
    Set-Content -Encoding utf8 $liveFile
if ($LASTEXITCODE -ne 0) { throw "Live certification failed. Review audit before retrying." }
Get-Content $liveFile
```

The CLI checks the prior read-only artifact before connecting. Matching
environment, artifact identity, origins, principal pair, policy, limits and
latency threshold are required. It checks exact remote terms, budget, UTC
window and zero outstanding work before writes. It creates one fixed synthetic
chart, reloads its exact receipt, verifies B cannot access it, rechecks terms
and usage, then sends at most one explanation request. The browser-safe wire
validator enforces claim validation and request identity. Exactly two requests
and one full reservation must be charged, with no ongoing leases or halt.
LA-07 must return VERIFIED for the exact request, selected openai, certified
model/pricing, consent, matching audit and measured token estimate. Its day
report must match the final API quota; the database policy fingerprint must
still match. In the output, estimatedMicrousd is a cost estimate, not an invoice.
PARTIAL status and catalogOmitted are surfaced for manual claim-coverage review.

On failures at create, isolation, before_explain, explain, settlement or audit
stages, quota or provider cost may already have been incurred. Inspect
sanitized request ID, LA-07 audit, logs and provider dashboard before approving
another attempt. No automatic retry or refund. Disable staging remote after
the probe; preserve records. A lost response may leave no recoverable ID.

## 7. Collect human release evidence and record review

These commands run entirely offline. They neither connect to a database nor
call an API. Evidence JSON should be stored in a private release artifact
store. Copy original read/live files without reformatting.

```powershell
node dist/live-release.js --prepare-review $readFile $liveFile |
    Set-Content -Encoding utf8 $reviewFile
if ($LASTEXITCODE -ne 0) { throw "Evidence pair invalid" }
notepad $reviewFile
```

Complete the generated checklist using actual approved evidence. Set
productionTarget to the distinct deployment identifier, reviewer to the
authorized operator identifier, reviewedAt to current ISO UTC time
([DateTime]::UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ")), decision to APPROVE
and each passed flag to true only if its evidence is available. Add a private
ticket/artifact reference, not a credential or raw report, in each evidenceRef.

| Gate | Required evidence |
| --- | --- |
| automatedCi | Clean exact SHA, all local/CI suites including PostgreSQL and container |
| artifactSignatureAndScan | Registry digest/signature/scan, frontend build and approved vulnerability disposition |
| securityAndTls | Runtime role, actual verified TLS, CSP, dependency and security review |
| migrationAndRestore | 011 migration, encrypted backup and restore rehearsal |
| browserAndIsolation | Real OAuth flow, token expiry/sign-out, consent, data switching, cross-tenant denial |
| providerPrivacyAndBilling | OpenAI project privacy/retention review, real pricing and invoice reconciliation |
| claimCoverageAndC11 | Evidence coverage/partial status disposition and C11 unreferenced IDs |
| capacityAndResilience | Multi-replica read/write capacities, memory, latency, outage and graceful shutdown drills |
| retentionAndLegalHold | Approved retention/erasure policy, legal hold and backup process |
| monitoringAndIncidentDrill | Sanitized logs, alerts, on-call, quota halt and ambiguous settlement rehearsal |
| productionActivationAndRollback | Separately approved controlled rollout, target, rollback steps and owners |

After the reviewer verifies each reference:

```powershell
node dist/live-release.js --review $readFile $liveFile $reviewFile
if ($LASTEXITCODE -ne 0) { throw "Release evidence review incomplete" }
```

Expect REVIEW_RECORDED, matching revision and digest, hashes of both original
evidence files, gatesReviewed=11 and deploymentPerformed=false. The verifier
rejects stale evidence (7 days), an unrelated read artifact, changed bytes,
wrong SHA/digest or missing human gates. The approval record must be no older
than 24 hours. It validates the declarations and file integrity, not the
authenticity or content of external evidence references; store signed human
approval in your release system. Never manually create machine probe evidence.

## 8. Controlled production deployment (operator only)

With the recorded review, separately approve deployment to the production
target and immutable artifacts. Use the AI-05H reference Compose or approved
orchestrator. Apply the existing migration runner offline, verify runtime-role
and DB TLS, production config and build marker. Boot all replicas with remote
disabled. Verify actual registry digest, HTTPS health, frontend/IdP sign-in,
TLS/CSP and least-privilege access. Use synthetic tenant(s) for smoke checks.
No production live generation is automatic. Only after the production owner
reviews the environment and spending limits, enables the explicit revision
acknowledgement, and approves switching flags consistently across replicas
may remote generation be enabled. Ollama stays disabled.

Monitor existing aggregate server_metrics, sanitized request status/duration,
readiness, DB wait/pool saturation, quota/denials, and provider project usage.
Use LA-07 audit request/day operations through the protected read-only role.
Set alert thresholds/on-call owner from measured capacity, not sample values.
Run bounded expiry audit with the approved runtime role; retention remains
offline and separately authorized. Do not delete or edit lease/audit records
to clear an alert.

Rollback first disables remote on all replicas and drains traffic. Preserve
audit, quota, policy latch, snapshots, and migration ledger. Revoke exposed
credentials and reconcile ambiguous provider activity. Prefer a forward fix;
any incompatible restore requires explicit outage/data-risk approval and
tested encrypted backup. Never bypass the halt or manually modify migration
checksums. Re-run release evidence on the changed revision/artifact.

LA-08 code completion does not establish production approval. Until staging
and human gates pass, the existing development setup can continue with Ollama
and no paid provider requests.
