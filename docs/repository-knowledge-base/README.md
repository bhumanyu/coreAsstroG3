# CoreAstroG3 Repository Knowledge Base

**Revision reviewed:** `304198591c5a6f52b60730bcc0293bed1f96f5c1` (GitHub `main`, 2026-12-22)

This suite describes the implementation that is present in that revision. It does not prescribe a redesign.

| Label | Meaning |
| --- | --- |
| **VERIFIED** | Directly established from code, configuration, or a command result. |
| **INFERRED** | A cautious conclusion supported by implementation, but not independently proven. |
| **UNKNOWN** | Not established by the repository review. |
| **RECOMMENDED** | A future improvement; never a description of current behavior. |

## Reading order

1. [Repository and product overview](01-repository-and-product.md)
2. [Runtime architecture and data flow](02-architecture-and-data-flow.md)
3. [User interface and interaction map](03-ui-and-interactions.md)
4. [Astrology, product, and AI logic](04-domain-and-ai.md)
5. [Operations, quality, risks, and change guide](05-operations-and-risks.md)

## Evidence boundaries

- The application source is a browser React application; `workers/horoscopes` is a separately deployable Cloudflare Worker for a forecast API.
- `src/ai/server/serverAiComposition.ts` is deliberately server-only composition code, but this revision contains no server entry point that imports it. Remote OpenAI use is therefore **UNVERIFIED as deployed**.
- Runtime browser observations and command results are recorded in the operations document; static code tracing is labeled as such.
