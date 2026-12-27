# AI-05E — AI governance

## Boundary and scope

AI-05D calculates and persists immutable authorized astrology snapshots. AI-05E
adds a PostgreSQL-backed admission and accounting service before expensive
work, not an HTTP route and not a provider implementation. No user-facing
generation/remote AI is enabled. AI-05F/G must wire the authenticated entry point,
use the governed creation wrapper, and never mount the legacy AI-03 executor
directly (its principal lacks a token deadline and its loader lacks a revision).

Public/controller inputs must never supply a Principal, lease capability, quota
policy, reserved/actual cost, model-price assumptions, or trusted snapshot data.
The immediate server composition supplies a verified AI-05C Principal and an
internally generated UUIDv4 request ID. An explanation references the exact
AI-05D analysis ID, revision ID, digest and allowlisted AI-03 task, not arbitrary
client evidence. Admission checks metadata/authorization only, not the integrity
of compressed chart data. After admission, the AI-05D loader must independently
verify the snapshot before any provider call.

## Policy and accounting

Construct `createGovernanceService(pool, configuredPolicy)` with one explicit,
validated policy identical on every replica. The policy fingerprint binds the
version and limits; an inconsistent worker fails closed. The first admission
(or usage/maintenance operation) pins the fingerprint in ai_governance_policy.
DEFAULT_GOVERNANCE_POLICY is a development example, NOT certified production
capacity or provider pricing.

| Scope | Daily requests | Concurrent leases | Daily cost in micro-USD |
| --- | ---: | ---: | ---: |
| Global | 1000 | 2 | 5,000,000 |
| Tenant | 100 | 2 | 1,000,000 |
| Principal within tenant | 20 | 1 | 250,000 |

Example lease lifetime 60 seconds; example explanation ceiling 50,000 micro-USD
($0.05). One USD = 1,000,000 micro-USD; all budget arithmetic is exact integer.
Count caps intentionally combine analysis creation and explanation; this is a
conservative resource admission policy, not per-feature billing. Creation
charges one count and zero provider cost. Explanation charges one count and the
full configured ceiling at admission. Neither is refunded even on rejection,
abort, provider error, unknown usage, or expiry. Observed actual cost is
recorded separately if trustworthy telemetry exists; lower actual cost does not
reduce the conservative ledger. This is not an actual provider invoice.

One global quota_locks row serializes decisions/settlements across database
connections/replicas. The transaction holds it only for short DB operations,
not the calculation or remote provider. UTC day buckets use the database clock;
all three scopes must fit concurrently. A denied reservation charges nothing.
Quota charge, operation row and reservation audit are committed atomically.
Duplicate accepted or denied request IDs cannot be admitted again. UUID request
IDs are server generated; a replay gets a denial, not an existing capability.
Post-insert token expiry rolls back all charges, lease and audit writes before
returning UNAVAILABLE. A failed rollback, other database errors, lock timeouts
and uncertain commits fail closed as exceptions. If the caller loses an
accepted lease during commit, its charge remains and capacity recovers at expiry.

Actual provider cost above the reserved ceiling is charged as an additional
amount against the original reservation's UTC-day buckets, recorded as
COST_OVERRUN and latches all future admission off. Repeated settlement cannot
charge twice. The ceiling is an admission bound, not a provider-enforced limit:
before enabling AI-05F, enforce an independently verified worst-case total cost
for the selected model, prompt/input, output caps, any retries/tools and all
calls under one lease. Do not start if that cannot fit the charged ceiling.
Use only trusted provider usage and a pinned pricing schedule for settlement;
unknown cost stays fully charged. Settle once after the provider actually
settles, not when a timeout race merely returns. If a worker crashes, charge is
retained but unknown excess cannot be detected automatically; provider-side
budgets and reconciliation remain necessary.

## API contract

- `reserve(principal, operation, requestId, signal)`: authorizes active
  membership and (for explanation) the exact live immutable revision, then
  atomically charges and obtains an opaque lease. Reasons: UNAVAILABLE, LIMIT,
  HALTED, DUPLICATE. Never return the lease capability to clients.
- `isActive(lease, signal)`: rechecks policy latch, deadline, membership,
  token expiry and the exact revision/digest. Call immediately before expensive
  work/provider dispatch and again where needed. It is not an enduring grant.
- `finish(lease, outcome, actualCostMicrousd?)`: settles exactly once; no
  authorization is required to release an internal capability after revocation.
  Valid caller outcomes SUCCEEDED/REJECTED/FAILED/CANCELLED; terminal overrides
  EXPIRED/ACCESS_REVOKED/COST_OVERRUN/HALTED. HALTED distinguishes a cluster-wide
  admission stop during successful work from revoked access; an expired lease
  remains EXPIRED. Success must be newly settled, still valid,
  and followed by the AI-05D exact authorization recheck before disclosure.
  Do not report success to the client if settlement fails.
- `readOwnUsage(principal, signal)`: authorized own-principal UTC-day counters,
  cost string in micro-USD, current active leases, limits and halt state; no
  other user/tenant/global counters. No HTTP route is mounted.
- `recordExpired(limit)`: bounded, idempotent maintenance call (1–1000).
  Expiry already frees capacity without a scheduler. It appends missing expiry
  events, deliberately leaving late settlement possible for actual cost/overruns.
  Schedule this in the future operational composition. An expired lease cannot
  authorize work or a result. Lease deadline is fixed, not renewed.

`createGovernedAnalysisService(governance, trusted)` wraps AI-05D creation:
reserve before CPU/IO, recheck lease, propagate a combined caller/lease abort
signal, settle on failure or success (a secondary settlement failure attaches an internal cause when available, emits a fixed diagnostic code and preserves the original error or abort reason), then recheck the returned exact snapshot
before disclosure. Invalid birth input after reservation consumes a request
count. Late/aborted creation may leave an unreturned valid snapshot until
retention cleanup; no public route is introduced. Future request handlers must
use this wrapper rather than calling the raw AI-05D creator.

A crashed/expired process does not block the cluster forever. Lease expiry
cannot forcibly terminate synchronous CPU work or a provider still executing.
For production, isolate/terminate workers and enforce end-to-end deadlines,
provider cancellation and bounded concurrency; do not dispatch further
provider calls after expiry. PostgreSQL lease counts are not a guarantee of
physical concurrency when a stale worker ignores cancellation.

## Migration, privacy and operations

Migration 007 additively adds the HALTED outcome and audit event, preserving
the existing 006 checksum for already migrated local databases. Migration 006
extends quota_buckets and uses the existing quota_locks table.
It introduces ai_governance_policy, ai_governance_operations and
ai_governance_audit. Legacy quota_leases and ai_audit placeholders are not
reinterpreted as governed activity; previous migrations remain unchanged.
The governance namespace separates old buckets; the compound FK binds the
owning analysis, tenant, user, revision and digest in the DB. Operation identity,
cost charge and deadline are immutable; terminal settlement cannot be reversed.
Audit events are append-only with bounded enumerations; no prompts, tokens,
birth inputs, chart payloads, IPs, stack traces or untrusted messages. Unauthorized
and malformed requests do not get actor-linked DB audit rows; ingress security
telemetry/rate limits belong to the authenticated application boundary.

Direct database DDL/writer/admin access is trusted. Production grants must
prevent unauthorized writes/deletes and enforce retention/purge of audit,
operations, counters and snapshots. Audit FKs constrain deletion order.
Policy updates/halt reset are deliberate administrative operations, not an API:
stop/drain all workers, inspect outstanding/expired operations and costs, take
the same global quota lock in the admin transaction, replace fingerprint with
the new validated policy fingerprint and explicitly clear halt if appropriate.
Never reset charged buckets to change policy. Do not rotate policy while workers
with an old policy still need to settle; record/resolve unknown usage first.
Application-side rate limiting is still required for repeated denied traffic.

## Verification

Use Node 22.20.x and npm 10.9.2, with root and server dependencies installed.
Run `npm --prefix server run verify`. Real PostgreSQL integration tests require
COREASTRO_TEST_DATABASE_URL (a separate disposable database with CREATEDB test
role), and CI requires that database. Tests cover policy validation, timezone
boundary, guarded creation, multi-connection contention, global/tenant/principal
caps, UTC-day charging, duplicate request denial, lease expiry, revocation,
cost overrun latch, no-refund accounting, exact revision metadata and immutability.
Compiled smoke validates the governance composition and policy without enabling AI.

AI-05F must integrate authoritative token and price ceilings, provider usage,
grounded explanation, exact revision integrity and post-execution recheck.
AI-05G must mount the authenticated routes with governed creation and usage
surface. AI-05H must certify resource bounds, failure recovery, audit retention,
pricing reconciliation and production access roles.
