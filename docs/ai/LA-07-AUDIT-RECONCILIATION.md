# LA-07 · Live explanation audit and reconciliation

This follows LA-06 and the optional local-development Ollama provider. It
does not activate OpenAI or Ollama, generate explanations, make provider
network calls, change quota, clear halts or repair records. Use a dedicated
read-only audit login. LA-08 deployment/sign-off remains separate.

## What is now recorded

Migration 011 adds immutable provider_target at reservation time. New
authenticated explanation operations select openai or ollama-dev in server
composition. This records the selected execution path, not proof of provider
dispatch. Rejected admissions still have no reservation. Existing rows stay
NULL; no provider attribution is guessed from zero cost or missing telemetry.
Existing certified OpenAI model/pricing telemetry remains authoritative
for the repository's estimated cost calculation. Ollama cannot settle with
OpenAI usage or nonzero external cost. Internal governance continues to
charge the full reservation without refunds.

## Step 1 · Local verification and migration

Stop the old backend. From root, with your disposable test DB configured,
run each command, stopping on failure.

```powershell
git status --short
git rev-parse HEAD
npm.cmd --prefix server ci
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
```

The real PostgreSQL integration test exercises audit reads, tenant/principal
scoping, immutable provider selection, Ollama versus OpenAI settlement and
quota reconciliation. Ensure the DB suite actually ran.

From server, update the build revision in .env to the checked-out SHA and run
the migration with your existing migration login. Keep the current provider
flags as configured for your development test.

```powershell
Set-Location server
node --env-file=.env dist/migrate-cli.js
```

In pgAdmin connect to coreastro and verify the ledger.

```sql
SELECT name, applied_at FROM schema_migrations ORDER BY name;
```

Expect 11 entries, ending with 011_activation_audit.sql. Do not edit the
previous migrations or manually insert ledger rows. Previous backend binaries
will fail readiness against the new ledger. Restart the new backend and check
/health/live and /health/ready before generating.

## Step 2 · Provision an audit login (one-time)

In pgAdmin create a fresh LOGIN role coreastro_audit using the role dialog
with a unique password. Do not grant owner, superuser, CREATEDB, CREATEROLE,
replication, BYPASSRLS or role memberships. Connect to coreastro as schema
owner and grant only these privileges. Use a dedicated application database.

```sql
GRANT CONNECT ON DATABASE coreastro TO coreastro_audit;
GRANT USAGE ON SCHEMA public TO coreastro_audit;
GRANT SELECT ON public.schema_migrations, public.tenant_memberships,
  public.ai_governance_operations, public.ai_governance_audit,
  public.quota_buckets, public.ai_governance_policy TO coreastro_audit;
ALTER ROLE coreastro_audit IN DATABASE coreastro SET default_transaction_read_only = on;
```

The CLI also starts an explicit repeatable-read READ ONLY transaction. The
role can see operational metadata across tenants. Keep its credentials solely
with the authorized operator. Do not expose it as an application route. Review
inherited PUBLIC privileges separately.

From server:

```powershell
if (!(Test-Path .env.audit)) { Copy-Item ops/audit.env.example .env.audit }
git check-ignore .env.audit
notepad .env.audit
```

Set the actual database URL (percent-encode password components), database
name, internal user ID and tenant ID from your LA-02 membership provisioning.
No Auth0 subject, API token, OpenAI key or Vite setting belongs here.
Non-loopback DBs require verified TLS; do not disable certificate checking.

## Step 3 · Request-level audit

Use the request ID displayed in AI Explanation after a server result or
a server error. For an old request, use the request ID from the LA-06 probe or
sanitized server log. Never create a new explanation just to recover an ID
unless you explicitly approve another operation.

```powershell
$requestId = Read-Host "Request UUID"
node --env-file=.env.audit dist/activation-audit.js request $requestId
$LASTEXITCODE
```

The report deliberately omits tenant/user identity, birth details, chart,
prompt, response, tokens/credentials, analysis IDs and snapshot content.
Token counts are included only where certified telemetry exists. The request
ID, task, consent version, selected provider, cost evidence, reservation,
charged amount, settlement state and audit consistency are included.

VERIFIED means a successful settled operation with known cost evidence,
consent and matching event records. It does not certify factual accuracy or
actual provider billing. DENIED means a recorded limit/halt denial with zero
charge. NOT_FOUND can mean another principal, a retained/deleted record,
an unauthorized request, or a request that never reached governance.
REVIEW means inspect the terminal or outstanding state before retrying.
An expiry observation can precede a later settlement and is not necessarily
a second terminal. A process crash may leave an expired lease unsettled;
this CLI neither settles it nor retries the request.

## Step 4 · Principal UTC-day reconciliation

```powershell
$utcDay = [DateTime]::UtcNow.ToString('yyyy-MM-dd')
node --env-file=.env.audit dist/activation-audit.js day $utcDay
$LASTEXITCODE
```

The report uses a consistent DB snapshot, compares one principal's ledger
count and sum of max(reserved, reported cost) against the actual quota bucket,
and lists pending, expired, held, missing-consent and audit-anomaly counts.
Includes denied operations separately. Current day and prior 29 UTC dates
only, because retention can delete older operations but preserves buckets.
A match is principal-level internal accounting, not tenant/global certification.
Run a quiescent workload for a final sign-off. No historical reconstruction.

- openAiEstimatedMicrousd sums stored OpenAI telemetry estimates only.
  Reconcile with actual project billing separately.
- localSelected counts operations selected for development Ollama.
  localReportedZero counts those with reported external cost zero.
- unverifiedProviderCosts includes missing telemetry or missing local cost.
  A legacy zero cost cannot establish Ollama attribution.
- RECONCILED means matching counters and no flagged outstanding/unknown or
  missing audit/consent evidence. A reconciled day may include failed or
  denied requests. Check otherSettled and denied for their counts.
- policyHalted is the current global latch. Exit 0 = verified/reconciled and
  latch clear; 2 = review or denial/not found/halted; 1 = configuration or
  query failure. A halted system must be reviewed before any new generation.

## Step 5 · Acceptance and rollback

Record tested commit, date, provider path, request ID, outcome, consent,
cost-evidence class and day-level match in your private release evidence.
For a fresh Ollama success expect selectedProvider=ollama-dev,
costEvidence=LOCAL_ZERO_EXTERNAL_COST, reportedCostMicrousd=0,
chargedMicrousd equal to the policy reservation, and auditConsistent=true.
For a new OpenAI success expect selectedProvider=openai, OPENAI_TELEMETRY,
token counts and the stored estimate; charged quota may be higher.
Historical uncertain records may require manual reconciliation.

No prompt or charts are added to audit records. Never share credentials or
raw output containing personal data. If activation must be stopped, disable
the provider flags and restart the current binary. Preserve migration 011,
quota and audit records. Do not reverse the migration to run an older binary.
LA-08 should review staging, monitoring, deployment controls and release
approval separately. Local Ollama success is not production OpenAI certification.
