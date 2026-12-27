# AI-05D — Trusted astrology intelligence

## Scope and trust boundary

AI-05C verifies identity and resolves an active internal user and tenant. AI-05D
adds an internal server-only service, `createTrustedAnalysisService(pool, buildRevision)`.
The caller must supply the verified AI-05C Principal, not a body-supplied identity.
The deployment composition must supply its exact 40-character Git commit SHA;
the test and smoke fixture SHA is intentionally synthetic. No HTTP generation,
LLM call, quota bypass, or frontend change is enabled. AI-05E/F/G must compose the
service behind bounded admission, governance and the authenticated application.

`create(principal, birthInput, signal)` accepts only latitude, longitude,
IANA-compatible timezone, sidereal ayanamsa, and ISO birth instant with explicit
offset. Names, place labels, precomputed charts, evidence, IDs, timestamps and
version overrides are rejected. The explicit offset determines the birth instant
(the timezone is retained as supplied, not used to reinterpret it). The supported
ephemeris birth range is 1800–2399 CE; future birth instants and tropical mode are
rejected. The actual calculation can fail for other unsupported engine conditions.
The server captures one UTC as-of and runs ProductAnalysisService.analyzeRun once
with both AI options disabled. Only READY/PARTIAL results with the required
canonical horoscope, domain interpretations, life analysis and temporal state
are eligible. A partial result remains labeled partial.

The service checks active membership before computation, locks the active user,
tenant and membership in a short transaction and checks token expiry again
before insertion. It returns only the analysis ID, revision ID, as-of, expiry and
snapshot digest. Each calculation creates a new analysis/revision pair; it never
overwrites older results. An abort or ambiguous commit can leave an inaccessible
(unreturned) revision until expiry; there is no automatic client retry/idempotency.

## Immutable storage

Migration 005 is additive and leaves prior migration checksums intact.
New trusted rows require revision/as-of/input/configuration fingerprints and
expiry. The trigger prohibits changes to immutable fields and undoing terminal
revocation or deletion. Existing rows with no revision remain legacy/untrusted:
there is no fabricated backfill or promotion in place. Recalculate from validated
inputs to obtain a new trusted revision. The AI-05C access probe remains a
metadata-only ownership check, not a trusted snapshot loader.

The versioned envelope includes tenant and owner, both IDs, as-of, creation and
expiry instants, birth input, producing build SHA, methodology, engine/rule/policy
versions, available pipeline version configuration, actual Swiss Ephemeris
adapter/data identifiers, status and the full AI-03 stored analysis data.
Missing optional pipeline version identifiers are not invented. This records
provenance; it is not a guarantee that historical builds or data remain available.

Canonical representation: UTF-8 JSON, object keys sorted by JavaScript
code-unit order, original array order, ECMAScript JSON number/string encoding,
undefined optional object fields omitted. Non-finite numbers, cycles, non-plain
objects and sparse arrays fail closed. SHA-256 lowercase hex over the canonical
input and configuration yields their fingerprints; SHA-256 over the entire
canonical envelope yields snapshot_hash. The JSONB snapshot column contains
`{encoding:"canonical-json-gzip-base64-v1",payload:"..."}`; gzip is lossless and
the hash covers the uncompressed bytes, not the gzip representation. Compression
is necessary because the existing full dasha tree and narrative reports have
substantial repeated data. Limits: 128 MiB expanded, 16 MiB compressed, six
million nodes, depth 100. Unsupported or oversized charts fail closed rather
than truncating the evidence.

The default access lifetime is 24 hours from creation (not physical deletion).
The digest detects corruption, not hostile administrators with permission to
rewrite both data and hash. Restrict direct database writer/DDL privileges,
encrypt storage/backups and implement retention/purge and bounded concurrent
calculation/decompression before production activation. Do not log snapshot,
birth input, or decode errors. Fingerprints are integrity metadata, not anonymization.
The runtime uses synchronous CPU/memory-intensive calculation and compression;
AI-05E/H must certify admission bounds, workload sizing and retention operations.

## Authorized consumption

`loadAuthorized(principal, analysisId, revisionId, signal)` requires the exact
revision plus owner/tenant, active identity membership, unexpired token and
snapshot, no revocation/deletion and the known schema. The loader decompresses
with a bound, parses and verifies the hash and linked provenance, cross-checks
row metadata against the envelope and rechecks authorization after decoding.
It returns the deeply frozen data and digest, or null on unavailable/corrupt/
unauthorized records. Database failures surface as failures, not authorization.

`recheckAuthorization(principal, analysisId, revisionId, hash, signal)` is the
final availability guard before returning any downstream result; do not treat an
earlier load as enduring authorization. It checks the exact revision and digest
under the same membership, token-expiry and lifecycle restrictions. The older
AI-03 loader interface lacks a revision and token deadline, so it must not be
wired directly or used to enable remote execution. AI-05F must propagate the
verified identity, exact revision/hash and post-execution recheck, and use the
stored data without allowing the LLM to replace it.

## Verification

Run from the repository root with Node 22.20.x/npm 10.9.2:
`npm ci`, `npm --prefix server ci`, and `npm --prefix server run verify`.
Set COREASTRO_TEST_DATABASE_URL to the disposable test PostgreSQL instance
documented in server/README.md to exercise the real migration and authorization
suite. CI already requires that database and runs the compiled Node/Docker
smoke. Tests cover strict input, canonical hash, golden planetary positions,
immutable nested values, provenance tampering, DB revision immutability, owner/
tenant isolation, legacy rejection, token/membership revocation and exact
revision/hash authorization. The compiled smoke additionally exercises the
lossless storage round trip with the real engine.
