# LA-05: Local Ollama development provider (no API credits)

## Scope and limitations

This is an **opt-in local development** adapter for AI-02/AI-03 evidence selection.
It is not an OpenAI API substitute, does not complete LA-05 OpenAI provider
certification, and must never be treated as production-ready. OpenAI remains
disabled and unchanged. The feature requires **NODE_ENV=development**,
**HOST=127.0.0.1**, loopback browser origins and the original Auth0 configuration.
It cannot coexist with COREASTRO_REMOTE_AI_ENABLED=true.

The existing authenticated /v1/ai/explanations endpoint, tenant authorization,
scopes, trusted revision receipts, governance reserve/lease/recheck/finish,
evidence catalog, AI-03 strict parser, AI-02 claim validation and provenance
continue to apply. There is no anonymous Ollama route or browser direct access.

The local model receives only bounded engine evidence aliases, not the complete
birth chart, OpenAI keys or Auth0 tokens. **Use only synthetic chart data during
initial verification.** Native Ollama API is fixed to 127.0.0.1:11434 and has
no configurable remote base URL.

**Accounting:** Ollama reports zero external API cost and no OpenAI token-usage
settlement. Existing governance still reserves and accounts the configured
explanation reservation (default 50,000 micro-USD) per request. Treat that
as an *internal conservative quota*, not OpenAI or Ollama billing.
The response identifies Ollama as the provider; it must never claim OpenAI execution.

## Installation on Windows PowerShell

1. Install Ollama from https://ollama.com/download/windows and keep it running locally.
2. Download the model manually (model downloads use internet/disk; inference is local):
   `ollama pull qwen2.5:3b`
3. Prewarm it once before tests: `ollama run qwen2.5:3b` then `/bye`.
4. Confirm `Invoke-RestMethod http://127.0.0.1:11434/api/tags` lists the model.
   No automatic download is performed by CoreAstro.
5. Keep your existing server Auth0 and PostgreSQL configuration. Update only
   `server/.env` with:
   ```dotenv
   NODE_ENV=development
   HOST=127.0.0.1
   COREASTRO_APPLICATION_AI_ENABLED=true
   COREASTRO_REMOTE_AI_ENABLED=false
   COREASTRO_DEV_OLLAMA_ENABLED=true
   COREASTRO_DEV_OLLAMA_MODEL=qwen2.5:3b
   COREASTRO_DEV_OLLAMA_TIMEOUT_MS=25000
   ```
   Keep `OPENAI_API_KEY` unset. Do not enable Ollama in `.env.activation` or
   `.env.activation.userb` (the historical LA-03 probes expect remote disabled).
6. **Build and test on the new branch before restarting:** `npm.cmd --prefix server run lint`,
   `npm.cmd --prefix server test`, `npm.cmd --prefix server run build`.
   Update `COREASTRO_BUILD_REVISION` in server/.env to the locally checked-out
   commit SHA only after tests pass; never use an unverified SHA.
7. Stop the old backend process, then from server directory run
   `node --env-file=.env dist/index.js`. Frontend remains on http://localhost:3000
   with `VITE_COREASTRO_APPLICATION_AI_ENABLED=true`.
8. Verify /health/ready returns 200, then sign in as approved User A into
   la_tenant_a. In Analysis Hub switch to **Remote · server AI**: this means
   server-governed Ollama in this mode; check the capabilities terms.model is
   `qwen2.5:3b`, pricingVersion is
   `OLLAMA-local-development-no-api-charge-v1` and NOT gpt-6-luna.
9. Before creating any analysis, switch to **synthetic** data (e.g. 2000-01-01
   12:00 UTC, lat/long 0, Lahiri) and obtain a fresh analysis receipt. Then
   generate a single CAREER_ANALYSIS explanation. Validate response provider
   `ollama-dev`, PASS claimValidation, authenticated tenant, accurate evidence IDs,
   provenance, no OpenAI calls and no external charges. Small local models may
   return REJECTED/FAILED; inspect sanitized logs and adjust only after review.
10. Verify User A -> Tenant B remains denied; sign out. Local offline explanations
    must still work without any server provider.
11. Roll back: set `COREASTRO_DEV_OLLAMA_ENABLED=false`, rebuild only if source
    changed, restart backend, confirm remoteEnabled=false and HTTP 503
    REMOTE_DISABLED for explanation POST. Keep OpenAI remote false.

## Non-goals

No API key, no third-party hosted model, no model substitution in the certified
OpenAI path, no migration rewrite, no production deployment, no unrestricted
AI-written predictions, no inference on personal birth charts in the first trial.
Slow local models can exceed the 25s deadline; prewarm and consider stronger
hardware before any timeout change (the backend HTTP deadline remains 30s).
