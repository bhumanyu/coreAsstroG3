# AI-05H — Production certification implementation and operator runbook

**State: certification tooling and controls implemented; actual release approval pending.**
Do not interpret a green unit suite, a revision acknowledgement, or the presence of
this document as authority to expose production AI. No live external system is
provisioned automatically. AI-05G consent is an acknowledgement, not a legal basis.
Keep application and remote flags off until the corresponding deployment gates pass.

For the final LA-08 workflow use [live production certification](LA-08-LIVE-PRODUCTION-CERTIFICATION.md),
which binds a strict staging probe to LA-07 audit and records human release review.

## 1. Responsibility and architecture

| Workstream | Implementation | Evidence required before launch |
|---|---|---|
| Security | JWT scopes and final authorization from C–G; DB role gate, TLS, response headers, protected halt latch | Real IdP, tenant isolation, dependency and penetration review |
| Provider | Existing AI-05F grounded claim protocol, staging live probe | Exact model alias access, response schema, privacy settings, invoice reconciliation |
| Performance | Bounded staging read workload, ingress counters, DB pool gauges | Measured multi-replica write/load/RSS/latency SLOs |
| Lifecycle | Offline bounded retention, expiry audit CLI | Approved retention/legal holds, backups, deletion and restore drill |
| Observability | Sanitized request/aggregate/startup/shutdown logs, governance ledger | Central collection/alerts and incident owner |
| Deployment | Immutable image revision, separate migration job, runtime-role script, hardened example Compose and proxy, CI container smoke | Actual TLS, private networking, image digest/SBOM, infrastructure review |
| Resilience | Draining, pending work settlement, deadline watchdog, existing DB recovery and ledger checks | Actual kill, failover, backup restore, ambiguous provider settlement drills |
| E2E | Staging validator reuses browser response contract, two identities, one live generation | Actual browser OAuth/PKCE, UI, CSP, cross-tenant and audit reconciliation |
| Release | Explicit remote revision acknowledgement; checklist below | Human approval bound to artifact digest, environment and date |

Existing astrology engine calculations, grounding, quota accounting, identity
contracts, and browser workflow stay unchanged. No new public admin or metrics
route. No API key in frontend code. No provider calls in CI or unit tests.

## 2. Local verification — PowerShell

Work on the intended revision; don't update dependencies with force audit fixes.

```powershell
git status --short
git rev-parse HEAD
node --version
npm.cmd --version
npm.cmd ci
npm.cmd --prefix server ci
# Use the existing disposable COREASTRO_TEST_DATABASE_URL, not the app DB.
if (!$env:COREASTRO_TEST_DATABASE_URL) { throw "Configure disposable test DB" }
npm.cmd --prefix server test -- tests/production.test.ts tests/migrations.integration.test.ts
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
npm.cmd --prefix server audit --omit=dev
npm.cmd audit
```

For manual database validation, stop the local backend, build, and run the migration
runner from server/. Verify all eleven ledger rows through 011_activation_audit.sql; never manually alter migration history.
The current local setup should use NODE_ENV=development and DB_TLS_REQUIRED=false
for loopback PostgreSQL; do not use those settings on an exposed deployment.

```powershell
cd server
node --env-file=.env dist/migrate-cli.js
node --env-file=.env dist/index.js
```

In second terminal, at the configured port:
```powershell
curl.exe -i http://127.0.0.1:8081/health/live
curl.exe -i http://127.0.0.1:8081/health/ready
```

pgAdmin Query Tool (not PowerShell):
```sql
SELECT name, applied_at FROM schema_migrations ORDER BY name;
```

Migration 010 only adds indexes and the governance policy update guard. It does
not delete data, rewrite old migrations or reset existing policy/quota records.
The runtime role grant set covers the service's reservation and own-usage reads;
CI authenticates with that login against the migrated database and exercises one
`ANALYSIS_CREATE` reservation, policy/usage read and settlement. The guard permits
the first null-to-set halt transition without owner membership, while preventing
the runtime role from clearing a halt or changing the policy fingerprint. No
additional runtime grant is needed for this path.
Existing owner accounts are still capable of administrative changes; keep them
off the runtime application. Creating indexes can block writes: migrate offline,
plan duration/space on a restored staging database. Build, smoke and test
commands above never make an OpenAI request. Report all skipped suites or failures.

## 3. Production deployment

### 3.1 Immutable source and image

Build from a clean checked-out commit, not a working tree with extra changes.
Use the exact source SHA; the image includes dist/build-revision.txt and an OCI
revision label. Push to your selected registry and obtain its immutable digest.
Sign/scan the image and pin the base image digest in deployment build policy;
the repository Dockerfile pins Node by version, not upstream digest.

```powershell
$revision = (git rev-parse HEAD).Trim()
docker build --build-arg "BUILD_REVISION=$revision" -f server/Dockerfile -t "coreastro-server:$revision" .
docker run --rm --entrypoint node "coreastro-server:$revision" dist/engine-smoke.js
docker image inspect "coreastro-server:$revision"
```

For production HTTP application startup the image's baked revision must match
COREASTRO_BUILD_REVISION. Native local build lacks this marker intentionally.
An image label alone is not attestation: retain source, registry digest, CI evidence.

### 3.2 Database, roles and migrations

Separate three roles:
- DBA/schema owner/migration runner: DDL privileges in the dedicated DB; no API key.
- Fresh runtime LOGIN: direct, limited grants; no memberships, superuser,
  CREATEDB, CREATEROLE, replication, BYPASSRLS, table/schema ownership.
- Authorized retention/incident operator: privileged task credentials kept offline.

Provision role with DBA using psql (set its password interactively):
```sql
CREATE ROLE coreastro_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
\password coreastro_runtime
GRANT CONNECT ON DATABASE coreastro TO coreastro_runtime;
```
\password is a psql command, not SQL for pgAdmin. In pgAdmin use role properties
to set a password. Create the role and grant access only to the selected DB.
After migrations, execute as schema owner, with psql in repo root:
```powershell
psql -h <db-host> -U <migration-owner> -d coreastro -v runtime_role=coreastro_runtime -f server/ops/runtime-role.sql
```

Use encrypted network connections verified against a trusted CA; DB_TLS_REQUIRED=true
sets SSL certificate verification. Do not add sslmode or other SSL parameters to
DATABASE_URL. For a private CA install its certificate into the trust chain or mount
it read-only and set NODE_EXTRA_CA_CERTS before process startup. Do not disable
Node TLS verification. Production startup checks actual pg_stat_ssl, the runtime
role, migration history, producing build and policy fingerprint. A healthy role
is not row-level security: tenant/owner isolation is enforced by AI-05C–G application
queries; do not allow clients to connect directly to the DB.
The SQL grant script is for a fresh dedicated runtime role, and revokes public
CREATE in the dedicated public schema. Review unrelated public/other-database
grants separately; never run this script in a shared schema.

From server directory, check runtime-role credentials (use a secret env file):
```powershell
node --env-file=.env.runtime dist/runtime-check.js
```

### 3.3 Runtime settings (secrets provisioned out of band)

Runtime production environment example; values in angle brackets are placeholders:
```dotenv
NODE_ENV=production
HOST=0.0.0.0
PORT=8080
DATABASE_URL=postgresql://coreastro_runtime:<encoded-password>@<db-host>:5432/coreastro
DB_TLS_REQUIRED=true
ALLOWED_ORIGINS=https://app.example.invalid
DB_POOL_MAX=10
GLOBAL_INGRESS_LIMIT=16
REQUEST_DEADLINE_MS=30000
SHUTDOWN_TIMEOUT_MS=45000
COREASTRO_APPLICATION_AI_ENABLED=true
COREASTRO_BUILD_REVISION=<exact-40-char-producing-sha>
COREASTRO_AUTH_ENABLED=true
COREASTRO_AUTH_ISSUER=https://issuer.example.invalid/
COREASTRO_AUTH_AUDIENCE=coreastro-api
COREASTRO_AUTH_CLIENT_ID=<public-client-id>
COREASTRO_AUTH_JWKS_URL=https://issuer.example.invalid/jwks
COREASTRO_GOVERNANCE_POLICY_JSON={"global":{"dailyRequests":1000,"dailyCostMicrousd":5000000,"concurrent":2},"tenant":{"dailyRequests":100,"dailyCostMicrousd":1000000,"concurrent":2},"principal":{"dailyRequests":20,"dailyCostMicrousd":250000,"concurrent":1},"leaseMs":60000,"explanationCostMicrousd":50000}
COREASTRO_REMOTE_AI_ENABLED=false
```

The sample policy matches the existing conservative defaults to avoid policy
fingerprint drift, not a recommended production capacity or real provider price.
Choose limits after budget/load review. Every replica must use identical policy;
initial production boot persists its fingerprint and later drift fails startup
or readiness. Existing persisted policy cannot be changed by restarting with
new JSON; a policy transition requires a separately approved offline procedure,
review of outstanding leases/current UTC buckets and consistent redeployment.
Do not reset counters to bypass a budget. A halt is not a readiness failure:
usage remains visible while admission denies new operations.

Migration environment uses owner DB credentials and DB_TLS_REQUIRED=true,
ALLOWED_ORIGINS=<exact origin>; application, auth and remote flags false. No provider key.
Place untracked .env.runtime and .env.migration in server/ops for the reference Compose.
Use managed secrets in a real orchestrator; never store credentials in checked-in
Compose, shell history, artifact summaries or browser bundle.

```powershell
$env:COREASTRO_IMAGE = "registry.example.invalid/coreastro-server@sha256:<approved-digest>"
docker compose -f server/ops/compose.production.yml --profile maintenance run --rm migrate
# Apply runtime grants after migration. Review CA mount and secret injection.
docker compose -f server/ops/compose.production.yml up -d api
docker compose -f server/ops/compose.production.yml ps
```

Image listens on loopback host port 8081 in reference Compose, runs non-root,
read-only with bounded /tmp, dropped capabilities, and a stop period longer than
the app watchdog. Configure actual TLS reverse proxy and firewall; never publish
the backend or DB directly to the internet. Use server/ops/nginx.example.conf
as a reviewed template, not a turnkey TLS configuration. It has a conservative
per-IP rate limit, bounded body/timeouts, no POST replay, no query logging,
and a CSP including existing WASM, fonts, geocoding, app API and IdP origins.
Proxy error logs are intentionally suppressed in the example to avoid leaking
OAuth callback/error URLs; enable only a reviewed sanitizing log pipeline and
collect aggregate health/connection errors separately. Ensure frontend build
uses actual IdP and API origins from .env.ai05g.example. Check real CSP in staging
(report-only initially); the template allows inline styles needed by existing UI,
not arbitrary inline scripts. Do not allow OpenAI in browser connect-src.

## 4. Live provider and identity certification — isolated staging only

Before opening provider activation, review the actual model alias, provider
access, exact token-count and Responses schema support, current input/output
billing, provider privacy/retention and geographic requirements in your own
provider account. A synthetic mock cannot validate them. AI-05F permits only
gpt-6-luna and its schema-bound pricing version; if unavailable or costs violate
the contract, STOP and submit a separate audited provider-version/pricing migration.
Do not substitute model aliases or pretend estimated cost equals invoiced cost.

Provision two synthetic users with distinct tenant memberships and read scopes,
with user A additionally granted create/explain scopes. Obtain real short-lived
OAuth API access tokens from the chosen provider through the authorized login
flow; ID tokens/opaque tokens are not supported. Do not copy tokens to logs or PRs.
Stage under HTTPS with tested TLS, grant script and governance policy. Set the
following ONLY when remote dispatch is explicitly approved for this isolated
staging build (separate provider project/key and constrained budget):
```dotenv
COREASTRO_REMOTE_AI_ENABLED=true
OPENAI_MODEL=gpt-6-luna
OPENAI_API_KEY=<secret>
COREASTRO_REMOTE_APPROVED_REVISION=<same-producing-sha>
```
This is an operator acknowledgement that allows activation, not a cryptographic
release certificate or proof of real provider success. Production uses a separate
review and environment approval even if source revision is the same.

Run built staging CLI from server directory against that isolated environment.
Configure the following in an untracked protected .env.staging-probe file,
containing ONLY the two staging tokens and probe configuration:
```dotenv
COREASTRO_STAGING_ACK=isolated-synthetic-tenant
COREASTRO_STAGING_API_ORIGIN=https://api.staging.example.invalid
COREASTRO_STAGING_WEB_ORIGIN=https://app.staging.example.invalid
COREASTRO_STAGING_BUILD_REVISION=<producing-sha>
COREASTRO_STAGING_TOKEN_A=<short-lived-access-token>
COREASTRO_STAGING_TENANT_A=<synthetic-tenant-a>
COREASTRO_STAGING_TOKEN_B=<different-short-lived-access-token>
COREASTRO_STAGING_TENANT_B=<synthetic-tenant-b>
COREASTRO_STAGING_READ_COUNT=10
COREASTRO_STAGING_CONCURRENCY=2
```
```powershell
node --env-file=.env.staging-probe dist/staging-certify.js --read-only
```

This mode makes only health, CORS, identity, capability and usage probes (usage
may initialize the policy row), never creates a chart or calls the LLM.
The probe reports aggregate p95 read latency, not a throughput or stress certificate.
Limit is 100 reads and 10 concurrent; increase only in isolated staging with
appropriate edge rate limits. Two distinct users/tenants must actually resolve.

For the intentionally billable test add
COREASTRO_STAGING_LIVE_ACK=one-billable-explanation to the probe environment, then:
```powershell
node --env-file=.env.staging-probe dist/staging-certify.js --live
```

One synthetic chart (fixed fictitious date/location), one exact-revision receipt,
one cross-tenant denial, at most one explanation. Browser response validation
checks schema, grounded claim outcome, request correlation and immutable provenance;
probe additionally checks producing SHA, model, charged request/cost delta and no
active lease. No raw result, birth input or token is printed. Run exclusively
(no other activity on A's tenant/user; not near UTC day boundary). A failure may
have charged quota/provider cost. Never auto-retry. Review the failure stage,
audit and provider invoice first. The probe cannot validate end-user sign-in itself;
manually exercise actual browser OAuth, redirect cleanup, local/remote separation,
consent, cancellation and chart switching. Test browser on supported devices.

## 5. Observability, capacity, incident response

- Collect sanitized request_complete/request_error and aggregate server_metrics
  records every 60s (active and peak ingress, cumulative response counts,
  4xx/5xx/deadline/429 counts, DB total/idle/waiting). Monitor process RSS/CPU
  and latency at infrastructure layer. Counters are per process, reset on restart;
  no per-user metric labels and no public metrics endpoint.
- Suggested starting SLOs to approve after staging measurements: health availability
  99.9%, p95 authenticated read under 1s, no unplanned 5xx increase, no quota
  overspend, no cross-tenant access, no API key/PII in logs. Set actual generation
  latency and concurrency targets from the engine/provider measurements, not guesses.
- Alert on repeated 503/408, DB waiting, shutdown_deadline, readiness failures,
  policy halted_at and COST_OVERRUN/PROVIDER_CONTRACT_VIOLATION. Provider outages
  must not silently route to local or retry.
- Review multi-replica quota test from AI-05E; additionally stage realistic
  parallel chart creation/LLM requests with explicit cost approval, resource
  limits and a controlled cap. Probe read latency alone doesn't certify writes.
- Set actual DB max connections above total replica pool capacity plus reserved
  administrative connections. Only proxy/IdP endpoints should be public; allow
  outbound only necessary IdP, provider, DB and approved web endpoints.

Read-only operator SQL (aggregate, no subject/tenant IDs):
```sql
SELECT halted_at FROM ai_governance_policy;
SELECT outcome, count(*) AS operations, sum(actual_cost_microusd) AS measured_cost
FROM ai_governance_operations
WHERE created_at >= now() - interval '24 hours'
GROUP BY outcome;
SELECT event, count(*) FROM ai_governance_audit
WHERE created_at >= now() - interval '24 hours' GROUP BY event;
```
Measured cost here is under the certified estimator, not actual invoice. Reconcile
provider dashboard with the count preflight and generation token usage; no refunds
on ambiguous requests. For emergency shutdown disable remote at all replicas,
stop new application work/drain, rotate compromised credentials, preserve audit
and investigate. Do not clear the halt or alter fingerprint without approved
incident review. Production role cannot clear the latch; only schema owner can.
On SIGTERM/SIGINT the server rejects new ingress and keeps pool open until tracked
work settles. Watchdog exits nonzero if forced after SHUTDOWN_TIMEOUT_MS; ambiguous
leases remain charged and expire. Test actual container termination and DB outage
recovery; set supervisor grace period above the watchdog.

## 6. Data lifecycle and privacy

Chart access expires after 24h; expiry does not erase data. Production retention
must be approved for the jurisdiction, billing/chargeback needs, legal holds and
backup schedule before running physical deletion. There is no automatic GDPR/DPDP
compliance claim. Operator account/user revocation uses existing disabled_at and
revoked_at fields; chart revocation/deletion markers are immutable and deny future
access. Review exact tenant/user/analysis IDs under privileged transaction (do
not log them), and do not enable new access after revocation. Normal runtime role
cannot write these flags; only authorized identity/data operators can.

### Expiry audit — online bounded job
Schedule using the same runtime DB role, verified TLS and exact policy JSON with
application and remote flags off; no provider key necessary.
```powershell
node --env-file=.env.expiry dist/expiry-cli.js
```
COREASTRO_EXPIRY_BATCH defaults 100, max 1000. Repeat on a measured cadence, not an
unbounded loop. It records missing expiry audit events; does NOT settle a lease,
refund budget, or clear holds. Late provider settlements still need reconciliation.

### Offline physical retention — no automatic deletion
Take a tested encrypted backup and verify operator approval/legal holds; stop ALL
API workers and expiry jobs, wait for active leases to expire, reconcile unsettled
provider activity. Use dedicated privileged maintenance credentials (not runtime).
Current implementation will keep *all* unresolved operations and any charts they
reference, even long past expiry. It preserves legacy audit/lease references,
policy latch, quota buckets and identities. It can delete settled operations and
their audit records, old unlinked denial events and old expired unreferenced charts
in bounded batches. Minimum cutoff is 30 days behind database clock; choose an
approved older UTC cutoff for the deployment. Not an account erasure workflow:
backups, legal holds, legacy refs, unresolved leases, quota keys and issuer
identities require separate authorized review/deletion. Never run with a legal
hold on candidate records; no per-record hold registry is implemented.

Set in protected .env.retention:
```dotenv
COREASTRO_RETENTION_OFFLINE_ACK=all-workers-stopped
COREASTRO_RETENTION_CUTOFF=<approved-UTC-date>T00:00:00.000Z
COREASTRO_RETENTION_BATCH=100
```
Include maintenance DB credentials, DB_TLS_REQUIRED=true in production, allowed
origins and other base configuration, remote/application disabled. Then:
```powershell
node --env-file=.env.retention dist/retention-cli.js --dry-run
```
Dry run performs the same deletes inside a transaction then rolls back, returning
counts only. Confirm approved cutoff, counts, backup and offline status before
adding COREASTRO_RETENTION_APPLY_ACK=approved-retention-and-backup and executing:
```powershell
node --env-file=.env.retention dist/retention-cli.js --apply
```
Each run deletes at most the configured batch of operations, denied audit rows
and charts (linked audit rows additionally). No cascade tricks or FK disabling.
Lock/statement timeouts fail the batch instead of waiting indefinitely.
Re-check counts before each batch, and do not run against production as a test.

## 7. Release, rollback and evidence

Complete checklist with UTC date, tested SHA, immutable image digest, environment,
operator, evidence location and approver(s). Store sanitized evidence in your
release artifact store. Do not store tokens, raw charts or identity records.

- [ ] Local unit, PostgreSQL, TypeScript, bundle and engine smoke fully passed.
- [ ] CI server/container and existing release-gate jobs green on exact release SHA.
- [ ] Dependency/image scan triaged; no unapproved high/critical vulnerabilities.
- [ ] Security review including XSS, TLS, CSP, secrets, role and tenant isolation.
- [ ] Fresh install + migration of backup through 011, checksum verification, restore drill.
- [ ] Real provider contract + privacy + billing approved; one synthetic live call passed.
- [ ] Real IdP/browser OAuth, scopes, consent, chart expiry and cross-tenant denial passed.
- [ ] Peak multi-replica writes/reads, RSS, timeouts, outages, shutdown and cost measured.
- [ ] Retention policy and legal hold/erasure/backup procedures approved.
- [ ] Monitoring, alarms, on-call escalation and provider-halt response rehearsed.
- [ ] Explicit production activation decision separately signed off.

If any gate fails, leave remote off. For rollback first disable remote and drain.
Migration ledger is exact: binaries before migration 011 will fail readiness
against a DB with 011. Prefer a forward fix and the current schema; reverting to
an older binary requires an approved compatible DB restore with associated data
loss/reconciliation risk and outage. Never manually delete ledger rows or edit
001–011 to make older software pass. Rehearse restoring DB and immutable image
in isolated staging before rollout.

Known open evidence: the existing C11 diagnostic reports four unreferenced
evidence IDs; investigate separately and explicitly disposition it before release.
No provider, IdP, penetration, load, browser, or production deployment evidence
is claimed by this implementation. Current CI role tests use disposable
PostgreSQL and the container surface smoke uses development mode without TLS
or real IdP. Actual production-mode TLS, proxy and DB role path must be certified
in staging. Container example capacity and CSP are initial configurations, not
measured or approved production limits.
