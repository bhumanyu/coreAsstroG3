# AI-03 production readiness gate

**BLOCKED — do not expose POST /v1/ai/explanations or enable production remote execution until every mandatory item below is implemented, tested and signed off by the host owner.** The server exports are integration primitives, not a production-ready endpoint. Passing library tests alone is insufficient.

## Mandatory host integrations

- [ ] Concrete `Ai03Auth`: verify session or token authenticity, expiration, issuer/audience as applicable, revocation and tenant binding; derive the principal exclusively from trusted authentication. Document and test the CSRF policy for cookie/session authentication, including exact origin checks and CSRF tokens where required. Do not accept caller-provided principal IDs.
- [ ] Concrete `Ai03AnalysisLoader`: enforce object-level authorization on every analysis lookup, including tenant isolation and access revocation. Load the authorized stored analysis and its actual producing rule/policy versions atomically. Test cross-user and cross-tenant access, guessed IDs, deleted/revoked access and missing metadata. Missing and unauthorized analyses must not reveal existence.
- [ ] Distributed `Ai03Quota`: atomic reservation and charging across all server replicas, per-principal and global budget enforcement, durable accounting, idempotent concurrency release, lease expiry/recovery after crashes. Rejected/provider-failed attempts remain charged. Test parallel requests, exhaustion, store outages and release failures.
- [ ] Concurrency limits: enforce bounded per-principal, per-tenant and global in-flight requests, including authentication and body ingestion; bound queue length and waiting time, apply ingress rate limits and connection/read deadlines. Verify load and stalled-stream behavior across replicas.

## Deployment and verification

- [ ] Keep remote AI disabled until the host integrations above pass security review. Store provider credentials server-side only; confirm endpoint/model allowlists and secret rotation.
- Remote execution must flow only through `executeAi03Explanation`, after authentication, authorized analysis loading, and quota checks succeed. Generic product explanation routing remains local; a configured router does not bypass this boundary.
- [ ] Review outbound catalog statements and identifiers for embedded personal data; verify no raw chart inputs, credentials or caller instructions are transmitted.
- [ ] Verify error responses and logs contain no provider bodies, secrets or private analysis data. Configure safe monitoring, abuse alerts and a kill switch.
- [ ] Run TypeScript, AI-01/02/03 regression tests, browserBoundary tests, production bundle checks and `npm run verify`. Record results and host authorization/quota/concurrency test evidence.
- [ ] Obtain host security and operational sign-off before mounting the route or enabling the feature flag.

The 10-second inbound body deadline and outbound transport bounds are defense-in-depth, not substitutes for host-level connection, authentication, quota or concurrency controls.
