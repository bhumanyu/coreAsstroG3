# AI-00 — Evidence Resolution Audit

> **Audit-only report.** No fixes to `aiContextFactory`, the deterministic engine, or provider behavior are included here.

## Post-fix audit — same Vaishali chart and default local provider

**Execution:** [GitHub Actions post-fix replay](https://github.com/bhumanyu/coreAsstroG3/actions/runs/51918909695), commit `a44e0b35`.

| Failure reason | Before | After |
|---|---:|---:|
| OWNER_MISSING | 26 | 0 |
| NAMESPACE_COLLISION | 5 | 0 |
| NOT_FOUND | 0 | 0 |
| AMBIGUOUS_IDENTITY | 0 | 0 |
| POLARITY_MISMATCH | 0 | 0 |
| OWNER_AMBIGUOUS | 0 | 0 |
| TASK_SCOPE_MISMATCH | 0 | 0 |
| SELECTED_PERIOD_MISMATCH | 0 | 0 |
| **Total unresolved** | **31** | **0** |

- **Reproduced task:** `CHART_SYNTHESIS` with `VAISHALI_BIRTH_DETAILS` and as-of `2026-12-26T11:47:00+05:30`.
- **After:** `unresolvedEvidenceCount = 0`, `diagnosticRecordCount = 0`, and empty failure histogram.
- **Important:** Overall provider `status = PARTIAL` remains even though every cited evidence reference now resolves. Provider `PARTIAL` is not evidence-resolution failure and must not be rewritten to SUCCESS.
- **Life-theme root cause confirmed:** `buildLifeThemeEvidence` supplied projected `LIFE_THEME:` occurrences without ownership entries. The resolver now explicitly indexes those records under `LIFE_THEME` and restricts them to the appropriate task scopes.
- **Wealth collision root cause confirmed:** Pre-fix namespace inspection showed that *each of the five* Wealth records had exactly one occurrence match and exactly one identity-key match **with the same `item.id` and `identityKey`**. These were safe same-record aliases, not conflicts between different evidence. Alias resolution is now permitted only for a single convergent record; genuine cross-record collisions remain rejected. No context ID-generation changes were needed.
- **Scope boundary (review correction):** CAREER and WEALTH tasks still reject LIFE_THEME/DASHA evidence. `DASHA_ANALYSIS` and `LIFE_THEME_ANALYSIS` retain their original `MULTI_DOMAIN` scopes and can reference individually owned Career, Wealth, Life Theme, and Dasha evidence. `GENERAL_QUERY` explicitly accepts these four owner types for Ask Your Chart. Zero-owner and multi-owner evidence remain rejected.
- **Follow-up validation:** The extended test workflow includes typechecking and the complete `aiExplanationService.test.ts` regression suite; check its latest run before merging.

---

## Reproduction

- **Fixture:** `VAISHALI_BIRTH_DETAILS` (`src/test/fixtures/canonicalChart.ts`).
- **Birth:** Vaishali, Bihar; 1988-05-08 09:30 IST; latitude 25.98, longitude 85.21; Lahiri.
- **Analysis as-of:** `2026-12-26T11:47:00+05:30`, aligned with the PDF capture.
- **Task:** `CHART_SYNTHESIS`.
- **Provider:** Default `Local Vedic Rules Provider` (`LOCAL_RULES`, no remote routing).
- **Execution:** `npx vitest run --config vitest.standard.config.ts src/ai/product/ai00EvidenceResolutionAudit.test.ts`.
- **CI run:** https://github.com/bhumanyu/coreAsstroG3/actions/runs/51918443187
- **Result:** `PARTIAL`; `unresolvedEvidenceCount = 31`, 31 diagnostic records, 31 distinct requested IDs.
- **Match to screenshot:** Same 31 unresolved IDs as `CareerAIExplain.pdf`, including all five `WEALTH_*` IDs and 26 `LIFE_THEME:*` IDs.

## Failure-reason histogram

| Failure reason | Records | Percent |
|---|---:|---:|
| `NOT_FOUND` | 0 | 0.0% |
| `NAMESPACE_COLLISION` | 5 | 16.1% |
| `AMBIGUOUS_IDENTITY` | 0 | 0.0% |
| `POLARITY_MISMATCH` | 0 | 0.0% |
| `OWNER_MISSING` | 26 | 83.9% |
| `OWNER_AMBIGUOUS` | 0 | 0.0% |
| `TASK_SCOPE_MISMATCH` | 0 | 0.0% |
| `SELECTED_PERIOD_MISMATCH` | 0 | 0.0% |
| **Total** | **31** | **100.0%** |

### Audit interpretation

1. **26 `OWNER_MISSING` (83.9%):** All 26 IDs start with `LIFE_THEME:`. `buildLifeThemeEvidence(horoscope)` in `src/ai/context/aiContextFactory.ts` constructs these occurrence IDs and appends them to `context.evidence`. `buildDomainEvidenceOwners` in `src/ai/product/aiExplanationService.ts` indexes only `domainInterpretations` and selected-period references, not the independent horoscope life-theme evidence collection. The resolver therefore finds a concrete `OCCURRENCE_ID` candidate yet has zero owner domains for it. **High-confidence root-cause hypothesis:** scope/ownership projection does not represent LIFE_THEME ownership for multi-domain CHART_SYNTHESIS. This is a contract mismatch, not necessarily missing evidence. Do not simply allow all unowned evidence without designing an explicit life-theme ownership model.
2. **5 `NAMESPACE_COLLISION` (16.1%):** All five IDs start with `WEALTH_`. The resolver reports `attemptedNamespace = MULTIPLE` and a candidate with exactly the same ID. `resolveEvidence` counts `evidenceById` and `evidenceByIdentityKey` as separate namespaces even if the same underlying record is present in both. `projectDomainEvidenceToAi` derives `identityKey` through `classifyReasoningEvidence`; this may produce an identity matching the occurrence ID, or there may be a cross-record collision. **Medium-confidence root-cause hypothesis:** overlapping occurrence/identity namespaces for five Wealth evidence items. Instrument both per-namespace matches (not just deduplicated `candidateMatchIds`) before choosing a fix. The histogram does not distinguish same-record aliasing from two-record collision.
3. **No `NOT_FOUND`:** Every failed ID has at least one projected occurrence/identity candidate. Missing provider citations or dropped task-specific projection are not implicated by this run.
4. **No polarity, ambiguous-identity, task-scope, or selected-period failures:** None of these rejection types contributed to the observed 31. Do not modify selected-period handling for this issue on current evidence.

## Per-ID classified diagnostic records

Each record below is copied from the `evidenceDiagnostics` view model emitted by the reproduced run. All records have `task = CHART_SYNTHESIS`.

### NAMESPACE_COLLISION — 5 records

| # | requestedId | attemptedNamespace | resolutionStage | candidateMatchIds |
|---:|---|---|---|---|
| 1 | `WEALTH_YOGA_CONFIRMATION_001:CHANDRA_MANGALA_YOGA` | `MULTIPLE` | `NAMESPACE` | `WEALTH_YOGA_CONFIRMATION_001:CHANDRA_MANGALA_YOGA` |
| 2 | `WEALTH_YOGA_CONFIRMATION_001:DHANA_YOGA` | `MULTIPLE` | `NAMESPACE` | `WEALTH_YOGA_CONFIRMATION_001:DHANA_YOGA` |
| 3 | `WEALTH_ASPECT_9H_001:SATURN` | `MULTIPLE` | `NAMESPACE` | `WEALTH_ASPECT_9H_001:SATURN` |
| 4 | `WEALTH_JUPITER_KARAKA_001:JUPITER` | `MULTIPLE` | `NAMESPACE` | `WEALTH_JUPITER_KARAKA_001:JUPITER` |
| 5 | `WEALTH_YOGA_CONFIRMATION_001:GAJA_KESARI` | `MULTIPLE` | `NAMESPACE` | `WEALTH_YOGA_CONFIRMATION_001:GAJA_KESARI` |

### OWNER_MISSING — 26 records

| # | requestedId | attemptedNamespace | resolutionStage | candidateMatchIds |
|---:|---|---|---|---|
| 1 | `LIFE_THEME:CHILDREN_CREATIVITY:D9_DIGNITY_001:D9 VENUS is own sign in LIBRA.:VENUS:5` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:CHILDREN_CREATIVITY:D9_DIGNITY_001:D9 VENUS is own sign in LIBRA.:VENUS:5` |
| 2 | `LIFE_THEME:COMMUNICATION:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 3, Sun, is in EXALTED dignity in Aries.:SUN:3` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:COMMUNICATION:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 3, Sun, is in EXALTED dignity in Aries.:SUN:3` |
| 3 | `LIFE_THEME:HEALTH_SERVICE:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 6, Mars, is in EXALTED dignity in Capricorn.:MARS:6` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:HEALTH_SERVICE:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 6, Mars, is in EXALTED dignity in Capricorn.:MARS:6` |
| 4 | `LIFE_THEME:NETWORKS_GAINS:DASHA_LORD_DIGNITY:Dasha lord SUN is in EXALTED dignity.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:DASHA_LORD_DIGNITY:Dasha lord SUN is in EXALTED dignity.:SUN:11` |
| 5 | `LIFE_THEME:NETWORKS_GAINS:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 11, Mars, is in EXALTED dignity in Capricorn.:MARS:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 11, Mars, is in EXALTED dignity in Capricorn.:MARS:11` |
| 6 | `LIFE_THEME:NETWORKS_GAINS:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Sun is in EXALTED dignity in House 11.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Sun is in EXALTED dignity in House 11.:SUN:11` |
| 7 | `LIFE_THEME:NETWORKS_GAINS:PLANET_INTERPRETATION_DIGNITY_001:Sun is in EXALTED dignity.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:PLANET_INTERPRETATION_DIGNITY_001:Sun is in EXALTED dignity.:SUN:11` |
| 8 | `LIFE_THEME:SELF_IDENTITY:YOGA_RAJA_YOGA:RAJA_YOGA (PRESENT): participating planets MERCURY, VENUS in houses 12, 1.:MERCURY,VENUS:12,1` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:SELF_IDENTITY:YOGA_RAJA_YOGA:RAJA_YOGA (PRESENT): participating planets MERCURY, VENUS in houses 12, 1.:MERCURY,VENUS:12,1` |
| 9 | `LIFE_THEME:SPIRITUALITY_RELEASE:D10_DIGNITY_001:D10 SATURN is own sign in AQUARIUS.:SATURN:12` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:SPIRITUALITY_RELEASE:D10_DIGNITY_001:D10 SATURN is own sign in AQUARIUS.:SATURN:12` |
| 10 | `LIFE_THEME:SPIRITUALITY_RELEASE:PLANET_INTERPRETATION_FUNCTIONAL_NATURE_001:Mercury holds BENEFIC functional nature.:MERCURY:12` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:SPIRITUALITY_RELEASE:PLANET_INTERPRETATION_FUNCTIONAL_NATURE_001:Mercury holds BENEFIC functional nature.:MERCURY:12` |
| 11 | `LIFE_THEME:SPIRITUALITY_RELEASE:YOGA_RAJA_YOGA:RAJA_YOGA (PRESENT): participating planets MERCURY, VENUS in houses 12, 1.:MERCURY,VENUS:12,1` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:SPIRITUALITY_RELEASE:YOGA_RAJA_YOGA:RAJA_YOGA (PRESENT): participating planets MERCURY, VENUS in houses 12, 1.:MERCURY,VENUS:12,1` |
| 12 | `LIFE_THEME:TRANSFORMATION:DASHA_LORD_DIGNITY:Dasha lord MARS is in EXALTED dignity.:MARS:8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:DASHA_LORD_DIGNITY:Dasha lord MARS is in EXALTED dignity.:MARS:8` |
| 13 | `LIFE_THEME:TRANSFORMATION:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Mars is in EXALTED dignity in House 8.:MARS:8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Mars is in EXALTED dignity in House 8.:MARS:8` |
| 14 | `LIFE_THEME:TRANSFORMATION:PLANET_INTERPRETATION_DIGNITY_001:Mars is in EXALTED dignity.:MARS:8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:PLANET_INTERPRETATION_DIGNITY_001:Mars is in EXALTED dignity.:MARS:8` |
| 15 | `LIFE_THEME:TRANSFORMATION:YOGA_CHANDRA_MANGALA_YOGA:CHANDRA_MANGALA_YOGA (PRESENT): participating planets MOON, MARS in houses 8.:MOON,MARS:8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:YOGA_CHANDRA_MANGALA_YOGA:CHANDRA_MANGALA_YOGA (PRESENT): participating planets MOON, MARS in houses 8.:MOON,MARS:8` |
| 16 | `LIFE_THEME:TRANSFORMATION:YOGA_DHANA_YOGA:DHANA_YOGA (PRESENT): participating planets MOON, MARS in houses 8, 8.:MOON,MARS:8,8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:YOGA_DHANA_YOGA:DHANA_YOGA (PRESENT): participating planets MOON, MARS in houses 8, 8.:MOON,MARS:8,8` |
| 17 | `LIFE_THEME:WEALTH_FINANCE:DASHA_LORD_DIGNITY:Dasha lord SUN is in EXALTED dignity.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:DASHA_LORD_DIGNITY:Dasha lord SUN is in EXALTED dignity.:SUN:11` |
| 18 | `LIFE_THEME:WEALTH_FINANCE:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 11, Mars, is in EXALTED dignity in Capricorn.:MARS:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:HOUSE_INTERPRETATION_LORD_DIGNITY_001:Lord of House 11, Mars, is in EXALTED dignity in Capricorn.:MARS:11` |
| 19 | `LIFE_THEME:WEALTH_FINANCE:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Sun is in EXALTED dignity in House 11.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:HOUSE_INTERPRETATION_OCCUPANT_DIGNITY_001:Occupant Sun is in EXALTED dignity in House 11.:SUN:11` |
| 20 | `LIFE_THEME:WEALTH_FINANCE:PLANET_INTERPRETATION_DIGNITY_001:Sun is in EXALTED dignity.:SUN:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:PLANET_INTERPRETATION_DIGNITY_001:Sun is in EXALTED dignity.:SUN:11` |
| 21 | `LIFE_THEME:NETWORKS_GAINS:PLANET_INTERPRETATION_STATE_COMBUST_001:Jupiter is combust.:JUPITER:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:PLANET_INTERPRETATION_STATE_COMBUST_001:Jupiter is combust.:JUPITER:11` |
| 22 | `LIFE_THEME:NETWORKS_GAINS:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:NETWORKS_GAINS:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` |
| 23 | `LIFE_THEME:TRANSFORMATION:PLANET_INTERPRETATION_FUNCTIONAL_NATURE_001:Mars holds MALEFIC functional nature.:MARS:8` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:PLANET_INTERPRETATION_FUNCTIONAL_NATURE_001:Mars holds MALEFIC functional nature.:MARS:8` |
| 24 | `LIFE_THEME:TRANSFORMATION:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:TRANSFORMATION:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` |
| 25 | `LIFE_THEME:WEALTH_FINANCE:PLANET_INTERPRETATION_STATE_COMBUST_001:Jupiter is combust.:JUPITER:11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:PLANET_INTERPRETATION_STATE_COMBUST_001:Jupiter is combust.:JUPITER:11` |
| 26 | `LIFE_THEME:WEALTH_FINANCE:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` | `OCCURRENCE_ID` | `OWNERSHIP` | `LIFE_THEME:WEALTH_FINANCE:YOGA_GAJA_KESARI:GAJA_KESARI Yoga (WEAKENED): participating planets MOON, JUPITER in houses 8, 11.:MOON,JUPITER:8,11` |

## Diagnostic fidelity and limits

- The audit reproduces 31 **distinct requested IDs** and records a single diagnostic per rejected ID. No duplicate count inflation was observed.
- For all `OWNER_MISSING` items, a candidate occurrence was found; the failure occurs only after ID/role checks, at `OWNERSHIP`.
- `candidateMatchIds` is a deduplicated array of occurrence IDs. It does **not** reveal whether a namespace collision involves the same record in both namespaces or two separate records. The proposed identity hypothesis remains unproven.
- The screenshot is a historical UI capture. The reported match is for the fixture, date and branch code used in the CI replay; it does not prove identical state for future code revisions.

## Suggested next investigation — no fixes in this audit

1. Instrument the five Wealth collisions with separate occurrence matches and identity-key matches (including their IDs and identityKey values), and determine alias-versus-cross-record collision.
2. Trace `buildLifeThemeEvidence` into `buildAiContextEvidence` and compare its source domains with `buildDomainEvidenceOwners` indexing. Decide whether `LIFE_THEME` gets a first-class explicit owner/scope or a dedicated resolver path for multi-domain tasks.
3. Before modifying any authorization, preserve strict `GENERAL_QUERY` explicit-owner behavior and domain isolation for Career/Wealth tasks.
4. After proposed fixes are reviewed, replay the same Vaishali fixture and compare both evidence resolution counts and currently resolved evidence, ensuring no changes to canonical calculations or polarity.

## Artifact and execution provenance

- Test harness: [`src/ai/product/ai00EvidenceResolutionAudit.test.ts`](../../src/ai/product/ai00EvidenceResolutionAudit.test.ts)
- CI workflow: [`.github/workflows/ai00-evidence-audit.yml`](../../.github/workflows/ai00-evidence-audit.yml)
- GitHub Actions run: https://github.com/bhumanyu/coreAsstroG3/actions/runs/51918443187
- The test prints a complete JSON object between `AI00_AUDIT_JSON_BEGIN` and `AI00_AUDIT_JSON_END`, including every requested ID, attempted namespace, resolution stage, candidate match list, and failure reason.
