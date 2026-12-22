---
name: coreastrog3-project-expert
description: Use for CoreAstroG3 functional questions, debugging, feature changes, astrology calculations, career, wealth, Dasha, AI explanations, UI, audits and regression tests.
---
# CoreAstroG3 project expert

CoreAstroG3 is a Vedic astrology application that calculates a horoscope from birth details, derives deterministic career and wealth interpretations and timing, and presents charts, evidence, reports and optional grounded explanations. Use only for this repository.

## Start with the user goal
Locate the feature in [functional index](references/functional-index.md), then read only the relevant domain reference. Read repository-root PLAYBOOK.md and applicable agent instructions before changes. Paths in references are repository-root relative unless explicitly linked.

## Authority
Current source > current tests and executable behavior > configuration > functional documentation > architecture documentation > historical notes. Investigate conflicts; tests are not independent astrological validation. Read current code before changing anything. The repository knowledge base is under docs/repository-knowledge-base; the separate functional knowledge base is not yet present.

## Production boundaries
BirthDetails -> AppController -> ProductAnalysisService.analyzeRun -> calculateHoroscope -> runLifeAnalysisProduct (temporal state, Career V2, Wealth V2, life synthesis) -> mapProductAnalysis -> product views. AI consumes precomputed evidence; it does not own conclusions. Career canonical C11 is authoritative, not legacy compatibility synthesis. Dasha selection uses retained baseline identity and a separate result.

## Work
Follow [workflows](references/workflows.md) and [invariants](references/invariants.md). Identify inputs, rules, calculations, evidence, outputs, UI consumers, dependencies and tests. Trace reachable production calls, not just exports. Make only the requested change. Preserve unrelated behavior and existing instructions. Run focused tests and lint; report actual results, pre-existing failures and unverified claims. For audits, distinguish implemented, partial, disconnected, unverified and recommended. See [maintenance](references/maintenance.md) for revision checks.
