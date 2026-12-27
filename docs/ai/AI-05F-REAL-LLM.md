# AI-05F — Real LLM integration

## Scope and activation

AI-05F supplies an internal server-only composition, not a public endpoint.
AI-05G must mount it behind AI-05C authentication, enforce explicit informed
consent for sending derived chart evidence to a third party, use server-generated
request IDs, apply ingress limits and cancellation, and wire UI errors/results.
AI-05H is responsible for operational and live-provider certification. Remote
AI remains disabled by default. Never enable the old AI-03 HTTP handler as a
shortcut. There is no conversational memory, arbitrary free-text question,
provider fallback, recommendation, or free-form generated prediction here.

`createAi05fComposition(config,pool,buildRevision,policy)` returns null when
disabled. When enabled it accepts only `gpt-6-luna` and a server-held key;
the legacy config enum is retained for compatibility, not an F model allowlist.
The model is a provider alias, not a cryptographically pinned version. Confirm
its availability, API behavior and pricing in the deployment's OpenAI project
before activation; a different returned model is denied. No SDK/dependency
change. The separate compiled entry is `dist/real-explanation.js`.

```
verified AI-05C principal + exact analysis/revision/hash/task + server request UUID
    -> AI-05E distributed reserve / owner authorization
    -> AI-05D integrity-verified immutable snapshot
    -> AI-01 task graph -> bounded task-authorized alias catalog
    -> authorization + lease check -> OpenAI input token count
    -> authorization + lease check -> OpenAI Responses (strict claim schema)
    -> validate envelope / usage / model / alias / claim kind / unique targets
    -> AI-02 validation + deterministic engine statement renderer
    -> authorization + transactional lease settlement
    -> final owner authorization -> result + exact snapshot provenance
```

The model chooses what is relevant; it does not calculate a chart or supply
new factual sentences. Allowed tasks: career, wealth, chart synthesis and life
analysis. The canonical conclusion must be selected when present in the catalog.
A bounded catalog can omit evidence; omission or a partial snapshot produces a
partial result. AI-02 rejects unsupported references and the legacy resolver
preserves engine polarity. The selector can still make imperfect relevance
choices or omit a relevant opposing item; the result is not a comprehensive
analysis or a scientifically validated forecast. No raw birth input, owner/
tenant ID, snapshot hash or internal evidence ID field is intentionally sent.
Engine statement text itself is derived personal information and may contain
identifying details; consent, privacy review, retention configuration and
provider contractual controls are required. `store:false` is not a zero-data-
retention guarantee. Do not log prompts, responses, credentials or chart data.

## Transport and accounting

Fixed HTTPS endpoints: `/v1/responses/input_tokens` then `/v1/responses`.
Same model, instructions, input, reasoning and structured text format for both.
Generation explicitly uses default service tier, no tools, no streaming, no
background, no persistent response storage. Both operations share a maximum
15-second provider deadline and the existing lease deadline, no retry, no
Promise.race. Request limit 16 KiB, catalog 12 KiB/80 entries, max 24 claims,
response stream 256 KiB, preflight max 24,000 tokens and output 2,048 tokens.
The abort is local; a remote operation can outlive a cancelled connection.

Pricing policy `AI-05F-luna-ceiling-v1`: integer nano-USD rates 300 per input
token (including a conservative allowance for preflight) and 900 per output
token; round total up to micro-USD. The calculated maximum estimate is 16,244
micro-USD; the existing default reservation is 50,000 micro-USD. The existing
governance policy and fingerprint stay unchanged. Do not change the reservation
or limits without coordinated policy administration. The input count endpoint is
itself a remote call; the local byte limit is a conservative workload bound,
not a provider-enforced preflight tokenizer or billing guarantee. Count > cap
halts admission and prevents generation. Confirm live pricing and count endpoint
support before activation. Pricing is a conservative engineering assumption,
not actual invoice data, and can become stale. Use provider project billing
controls, operator monitoring and reconciliation in production.

Migration 008 records model, pricing version, count/input/output tokens and
whether capacity must remain held until expiration. `actual_cost_microusd` is
an estimate calculated from provider-reported token usage, not billed actual
currency. The full reserved charge is never refunded. Unexpected cost overrun
charges the difference and latches global admission; incompatible model/tier/
usage/limits also latch admission; unknown network outcome retains the full
reservation and concurrency slot until expiration. Audit and usage settlement
are atomic. A failed settlement produces no result; the original reservation
remains safe until expiry. No provider response ID or raw payload in database.

## Local verification (no live API calls)

```powershell
# Repo root. Reuse disposable test DB credentials, never production.
npm.cmd --prefix server ci
npm.cmd --prefix server run verify
npm.cmd run lint
npm.cmd test
npm.cmd run verify:bundle
```

Set COREASTRO_TEST_DATABASE_URL to your disposable test URL before verify so
Postgres integration tests do not skip. The test DB role needs permission to
create disposable databases and connect to postgres. AI-05F tests use injected
mock fetch; a live API key is not needed. Migrate the local application database
after tests, then run readiness checks. The ledger must include 008 alongside
the original seven migrations (unchanged checksums).

### Post-merge hardening

Every graph candidate not projected into the catalog is counted in
`catalogOmitted` (including AI-02 validation rejections and dependent
relationships/rules). If a graph-provided canonical conclusion cannot be
cataloged, execution settles as REJECTED before any provider dispatch; a
graph without a canonical conclusion retains the existing task policy.
An included canonical conclusion remains mandatory in the provider selection.

Model and pricing literals are centralized in `server/src/ai/providerContract.ts`
and imported by the adapter and configuration. Migration 008's CHECK explicitly
pins the historical model/pricing pair and per-field telemetry bounds. Never
edit 008 after application, including comments: its checksum is part of
readiness. A new pair or bounds change needs an additive migration preserving
historical settlements and a coordinated deployment. The aggregate billable
input bound is the per-field telemetry maximum plus the preflight cap; output
uses the same per-field telemetry maximum. The original generation and
preflight limits stay unchanged. A cost-only overrun is classified by
governance settlement, which gives COST_OVERRUN precedence even when a
provider contract violation also occurs.
