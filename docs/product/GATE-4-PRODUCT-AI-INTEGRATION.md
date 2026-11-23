# Gate 4 — Product and AI Integration

## Objective

Connect the canonical Career, Wealth, Dasha, product explanations and AI explanation surfaces through a coherent product experience while preserving deterministic ownership.

## Authority model

| Artifact | Sole authority | AI/presentation permission |
|---|---|---|
| Career lifetime conclusion | C11 | Explain and cite only; no reclassification |
| Wealth lifetime conclusion | CW-05 | Explain and cite only; no reclassification |
| Dasha periods and temporal state | Canonical Dasha engine / `resolveAnalysisTemporalState` | Explain supplied periods only; no date, period or activation recalculation |
| Selected-period synthesis | Canonical selected-period synthesis service | Explain supplied synthesis only; no re-synthesis |
| Product status/confidence | Canonical `ProductAnalysis` and domain-owned confidence metadata | Display/project; no upgrade or downgrade |
| Evidence and provenance | Domain-owned evidence plus canonical AI context resolver | Resolve known IDs only; unknown/ambiguous IDs remain unresolved |
| AI explanation | Downstream `AiExplanationResult` | Narrative, explanation, uncertainty and focus only; never authority |

## Required data flow

```text
Canonical analysis pipeline
  ├─ ProductAnalysis (C11 / CW-05 / Dasha / selected period / confidence)
  ├─ canonical DomainInterpretations + LifeAnalysis + temporalState
  └─ user-facing Product ViewModels
          │
          └── optional explanation request
                  ↓
           buildProductAiContext
                  ↓
              createAiRequest
                  ↓
                AiRouter
                  ↓
         schema/evidence validation
                  ↓
           AiExplanationResult
                  ↓
       explanation-only product section
```

The product presentation must not trigger a second deterministic calculation. AI receives the precomputed canonical domain interpretations, LifeAnalysis and canonical temporal state. Selected-period context is additive and must carry the same canonical period IDs, interval, as-of instant, temporal relation, and evidence collections used by the deterministic selected-period result.

## Integration rules

1. **No canonical write-back.** AI results are stored/rendered as separate explanation state. They must never be merged into `ProductAnalysis.career`, `ProductAnalysis.wealth`, Dasha facts, confidence metadata, selected-period synthesis or domain conclusion records.
2. **No status authority.** AI `SUCCESS`, `PARTIAL`, `ERROR`, provider availability, confidence language or narrative sentiment cannot change product/domain status, promise, direction, strength, timing or data completeness.
3. **Evidence allowlist.** Every supporting/challenging evidence ID is resolved against the relevant canonical `AiContext` or selected-period evidence namespace. Unknown, ambiguous, namespace-incompatible and wrong-polarity references are omitted and surfaced as unresolved/warnings. If any referenced evidence cannot be resolved, the view model remains `kind: 'SUCCESS'` but is downgraded to `status: 'PARTIAL'`; it is not rejected as malformed output and canonical inputs are not rewritten.
4. **Classification parity.** AI may explain a canonical item's classification but cannot relabel a challenging item as supporting or a neutral/unresolved item as either.
5. **Scope isolation.** Career and Wealth tasks must be grounded in the relevant canonical domain result. Dasha explanation uses the canonical active hierarchy and timing state. Selected-period tasks must cite the exact selected period and cannot silently fall back to lifetime-only evidence.
6. **Local-only default.** Product UI defaults to `LOCAL_ONLY` and `NO_FALLBACK`. Remote execution, when explicitly configured and allowed, is opt-in and retains the same schema, evidence, privacy and timeout boundaries.
7. **Failure isolation.** AI timeout, provider error, malformed output or unavailable provider produces an AI error/unavailable state only. Canonical product output remains visible and unchanged.
8. **Stale request isolation.** Chart/analysis/selected-period/task changes invalidate prior explanation state and prevent late responses from being rendered against a different canonical snapshot.
9. **No raw provider internals.** UI exposes safe provider/model/prompt/routing transparency only. Credentials, auth headers, transport payloads and secrets are never shown.
10. **No invented facts or advice.** AI cannot fabricate life events, actual financial facts, financial suitability, probabilities, guaranteed outcomes or recommendations. Astrological indication remains explicitly distinct from verified real-world fact.
11. **Cancellation is best-effort per provider.** A timeout aborts the routed request signal. Remote fetch transport and retry waits honor it; the synchronous local Vedic provider cannot interrupt computation already in progress. UI stale-response isolation remains a separate guard.

### Evidence-resolution contract

- A structurally valid `AiExplanationStructuredOutput` may cite evidence IDs. The service resolves each ID only inside the task-appropriate canonical namespace: unified `context.evidence` for ordinary tasks, or the selected-period primary/fallback namespaces for `SELECTED_PERIOD_ANALYSIS`.
- Unknown IDs, ambiguous selected-period IDs, IDs outside the Career/Wealth task scope, and IDs whose canonical polarity does not match the requested supporting/challenging role are omitted from `supportingEvidence`/`challengingEvidence`.
- `CAREER_ANALYSIS` may cite only uniquely Career-owned evidence; `WEALTH_ANALYSIS` may cite only uniquely Wealth-owned evidence. Multi-domain, life, Dasha, and selected-period tasks may cite either domain only when exactly one owner is known. `GENERAL_QUERY` is not an unrestricted evidence path: every citation still requires one explicit Career/Wealth owner. Unknown-provenance and multiply-owned evidence are unresolved, never assumed shared.
- Namespace precedence is intentionally limited. For non-selected-period tasks, a canonical C11 ID takes precedence over a colliding occurrence ID only when it resolves uniquely through the identity-key namespace. For selected-period tasks, a unique canonical selected-period reference is mandatory; identical selected/context records resolve from the selected-period index, while conflicting records, selected-period IDs, and other cross-namespace collisions are unresolved. All other occurrence/identity collisions are rejected.
- Each displayed evidence item and supporting reason retains the exact provider-emitted reference ID and the namespace that validated it. A reason's `evidenceIds` are derived only from its emitted validated references.
- Any omitted reference makes the successful view model `PARTIAL`, adds the omitted IDs to `unresolvedQuestions`, and adds an unresolved-reference warning. This is the approved Gate 4 contract: partial grounding is preferable to rejecting a structurally valid explanation or silently accepting an unverifiable citation.
- Text-only provider content without structured output is also `PARTIAL`, carries no machine-validated references, and must visibly show the ungrounded-text warning.
- A malformed structured payload is different: if `structuredOutput` is present but fails schema validation, or the provider declares `STRUCTURED` without a valid payload, the result is a typed `ERROR`. Textual content must not bypass structured validation.
- Canonical `ProductAnalysis`, `DomainInterpretation`, `LifeAnalysis`, Dasha/temporal-state and selected-period objects are inputs only; AI execution must leave them byte/deep-equal.

### Selected-period fixture coverage limitation

The approved canonical chart fixtures currently produce qualified production selected-period references for Wealth, but not for Career or Career-Dasha. Tests cover Wealth references from the real synthesis pipeline and keep Career/Career-Dasha resolver checks explicitly test-local; those synthetic references do not establish production classification coverage for the missing categories. This is a fixture-coverage limitation, not a change to the selected-period evidence contract.

### Dasha scope limitations

- **Selected-period Career activation is MD+AD only.** Period selection resolves Mahadasha and Antardasha intervals; Pratyantardasha is not part of the selectable period contract, so PD activation remains `INSUFFICIENT_DATA` in the selected-period path even though `SelectedPeriodActivationContext` can carry a validated `pratyantardashaNode`. This is an explicit scope limitation, not a calculation defect: PD refinement exists only in the canonical current-Dasha product view, not in selected-period Career activation.
- **Independent external MD/AD/PD parity is an open release-quality gate.** The expected values in `src/engine/dasha/reference/dashaReferenceCases.ts` are analytically derived under the documented repository conventions (sidereal, Lahiri, 365.25-day year); they are not independent astronomical validation. Externally sourced MD/AD/PD timelines with recorded source, ayanamsa, year length, birth instant and Moon longitude remain required before Dasha calculation can be called release-validated.

## UI contract

The product report continues to show deterministic Career, Wealth, Dasha, selected-period, evidence, status and confidence sections first. An optional AI explanation is clearly labelled as an explanation of the canonical snapshot, visibly subordinate to the deterministic report, and carries its task/provider/routing/transparency metadata and unresolved/warning states.

The AI section must state that deterministic results remain authoritative. It must not present AI text as a second Career/Wealth conclusion, a forecast probability, or an independent status badge.

## Acceptance matrix

Each row has separate evidence columns; a passing cell is not a Gate-4 decision. The code changes in the current worktree have not been validated. Historical results are listed separately below and do not count as evidence for these changes.

| ID | Scenario | Required assertion | Focused unit/integration tests | Product/browser acceptance | Exact-SHA CI | Full repo suite | Complete release-gate validation |
|---|---|---|---|---|---|---|---|
| G4-01 | Full product report | All deterministic projections and the explanation request use one `ProductAnalysis` snapshot | Product snapshot-reference regressions; NOT RUN for current changes | E08-S18 updated; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-02 | AI success | Separate explanation; Career/Wealth/Dasha outputs remain byte/deep-equal | Canonical-input equality regressions; NOT RUN for current changes | E08-S18/E08-S19 assertions; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-03 | AI failure / timeout | Failure is isolated; deterministic report remains unchanged | Failure, timeout, cancellation regressions; NOT RUN for current changes | E08-S14/E08-S19 assertions; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-04 | Malformed structured output | Invalid schema never becomes structured success or textual fallback | Malformed-output regressions; NOT RUN for current changes | Report-path behavior; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-05 | Evidence IDs and namespaces | Unknown, ambiguous, or colliding IDs stay unresolved; emitted IDs are exact validated references | Unknown, duplicate-identity, namespace-collision, selected-period and independent-reference regressions; NOT RUN for current changes | Evidence/provenance rendering; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-06 | Polarity | Supporting/challenging references match canonical polarity | Wrong-polarity regressions; NOT RUN for current changes | Evidence rendering; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-07 | Domain scope | Domain tasks cannot borrow foreign-owned evidence; general tasks require explicit ownership | Career/Wealth isolation and owner-policy regressions; NOT RUN for current changes | Career/Wealth routes; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-08 | Dasha scope | Canonical `asOf` and MD/AD/PD pass through without re-resolution | Dasha identity passthrough regressions; NOT RUN for current changes | Dasha route; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-09 | Selected period | Identity, interval, temporal relation, evidence and provenance match canonical synthesis | Selected-period parity and resolution regressions; NOT RUN for current changes | E08-S14 updated; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-10 | Stale response | Late responses for old chart/period/task cannot overwrite current state | Out-of-order completion regressions; NOT RUN for current changes | Chart/selection journeys; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-11 | Provider mode | Default product route is local-only; remote requires explicit opt-in | Local-only and remote opt-in regressions; NOT RUN for current changes | Production invocation path; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-12 | Localization | English/Hindi explanation labels, warnings and authority copy remain understandable | Translation parity and report regressions; NOT RUN for current changes | English/Hindi browser paths; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-13 | Privacy | Birth payloads and provider secrets are not rendered or sent to browser telemetry | Browser-boundary and credential-gating regressions; NOT RUN for current changes | Production browser boundary; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-14 | Wealth financial boundary | AI does not infer real-world exposure, suitability, profitability or recommendations | Mapper/report boundary regressions; NOT RUN for current changes | Wealth/report route; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-15 | Missing evidence | Partial/unavailable stays unknown; warnings do not upgrade completeness | Sparse-context and partial-resolution regressions; NOT RUN for current changes | Partial-state rendering; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |
| G4-16 | Production browser | Career, Wealth, Dasha and explanation flows preserve boundaries through chart/selection changes and AI errors | Integration regressions; NOT RUN for current changes | E08 journeys; NOT RUN for current changes | NOT RUN | NOT RUN for current changes | NOT RUN |

## Baseline architecture preserved

- `P-026-AIProductIntegration.md` remains the UI/task/provider contract.
- `A06-AI-EXECUTION-INDEPENDENCE-AND-GROUNDING.md` remains the detailed execution and test contract.
- `buildProductAiContext → runAiExplanation` remains the product AI path.
- `ProductAnalysisReportView` selectors remain pure projections.
- C11, CW-05, Dasha calculation and `resolveAnalysisTemporalState` are not modified by this Gate 4 presentation/integration slice.

## Implementation record

### Completed in this branch

- Added report-level English/Hindi authority text explicitly subordinating AI to C11, CW-05, canonical Dasha and selected-period results.
- Added a visible authority section in `ProductAnalysisReportView`, after the deterministic Career/Wealth/financial-facts/Dasha sections and before evidence/provenance.
- Added report regression assertions ensuring the authority section appears while canonical Career, Wealth and Dasha regions remain present.
- Hardened `runAiExplanation`: a supplied malformed structured payload now returns a typed ERROR instead of being accepted as free-form text. This applies whether or not the provider sets the `format` marker, so a malformed structured response cannot bypass evidence-ID resolution through the text fallback.
- Added AI service regressions for malformed marked/unmarked structured responses and preservation of canonical domain/temporal input objects after AI errors.
- Corrected the stale fallback assertions: malformed structured output now expects typed `ERROR` plus the malformed-output warning, and the unknown-evidence fixture now proves the approved `SUCCESS`/`PARTIAL` unresolved-reference contract.
- Tightened `runAiExplanation` evidence resolution so unknown, ambiguous, wrong-domain and wrong-polarity references are omitted and force `PARTIAL`; Career/Wealth tasks cannot resolve each other's domain-owned evidence, and selected-period references must match canonical classification/polarity.
- Added service regressions for wrong-polarity references, Career/Wealth namespace isolation, byte-identical canonical inputs across AI success/partial/failure/timeout, and unchanged Dasha `asOf`/MD/AD/PD plus selected-period identity passthrough.
- Added a product integration regression proving life-analysis and selected-period explanation requests reuse the same canonical horoscope, domain interpretations, LifeAnalysis and temporal-state snapshot.
- Extended the life-analysis AI section to surface provider name, localized status, routing mode, prompt version, unresolved references and warnings while keeping the section after all deterministic content.
- Localized the unresolved-reference warning and evidence-ID detail in the report AI section, with English/Hindi copy and a production-path regression.
- Added English/Hindi copy for the new AI metadata/warning labels; translation parity remains covered.
- Updated the browser acceptance report validator to bundle its TypeScript validator with esbuild instead of relying on direct Node TypeScript imports.
- Added resolver-emitted reference IDs/namespaces to every evidence item and supporting reason; reason IDs now come exclusively from validated resolver output.
- Enforced task-to-domain ownership, explicit namespace precedence/collision rejection, and strict selected-period reference polarity. Unowned or multiply-owned evidence is not treated as shared.
- Marked text-only explanations as ungrounded `PARTIAL`, rendered provider/evidence/deterministic status axes separately, and labelled supporting reasons as AI-authored interpretations with validated references shown independently.
- Added request-tagged profile-save warning lifecycle handling, cancellation propagation where providers support it, and stronger chart/task/status/provenance browser assertions.
- No changes to calculation, C11, CW-05, Dasha or temporal-state authority code.

### Explicitly retained existing behavior

- `P-026` still governs the supported tasks and existing AI panel contract.
- `A06` still governs canonical context projection, evidence namespaces and provider traceability.
- The product report authority section is a guardrail/contract statement; it does not itself invoke or persist an AI explanation. The existing AI explanation page/panel remains the execution surface.

## Validation status

The historical validation below predates the resolver, provider-cancellation, profile-warning, and presentation changes recorded above. It is not evidence that the current worktree is green:

- Earlier `npm run lint` and `npm run build` passed on the prior worktree.
- An earlier focused run passed 132 tests across five files; the separately isolated `ProductPageRouter` lazy-page test passed seven tests.
- An earlier full run passed 389 files (7,030 passed, four skipped). The follow-up full run did not produce a summary after Windows Vitest worker cleanup reported `kill EPERM`.
- Earlier browser acceptance passed 28/28 tests with two workers. An earlier eight-worker run had two transient place-search failures.
- An isolated esbuild inventory check loaded 2,015 calculation fixtures and all 14 required release-gate IDs; this was not a complete RG-02/RG-09 release-gate result.
- Exact-SHA release gate was not run; that prior worktree was dirty and used Node `21.7.1` / npm `10.5.0` rather than the pinned Node `22.20.0` / npm `10.9.2`.

No tests, typecheck, lint, build, browser acceptance, or release-gate command has been run for the current code-only changes, as requested. All five acceptance evidence columns remain unvalidated for this worktree.

**Gate-4 decision:** PROVISIONAL. No single passing scenario or evidence column implies readiness. Gate-4 can be called ready only when focused unit/integration tests, product/browser acceptance, exact-SHA CI, the full repository suite, and complete release-gate validation are all green on the same SHA.

## Explicit non-goals

No changes to astrology calculations, C11, CW-05, Dasha rules or temporal resolution; no new AI authority; no AI-generated domain statuses; no change to D2/C04 validation gates; no remote-provider enablement by this contract.
