# FIX-11 acceptance report

Baseline: main e33ce6e894555112b22a3f435ce85af39b3b2c1a.
Owner verification required for each stacked PR. No result is claimed for a command that has not been executed.

## Commands per phase (PowerShell: npm.cmd / npx.cmd)
- npx vitest run src/domain/career/planetaryQualification
- npx vitest run src/domain/career
- npx vitest run src/product/analysis/__tests__/careerFix01Baseline.test.ts
- npm run lint
- npm test
- npm run build

## 11A
Focused qualification suite: 4 passed; root lint: exit 0 (local main mirror + 11A). Career domain, FIX-01 baseline, full test and build: pending owner verification on remote PR head.

## 11B
Focused cumulative qualification suite: 10 passed (2 files). Other verification commands pending owner.

## 11C
Focused cumulative qualification suite: 13 passed (3 files); root lint: exit 0. Other commands pending owner.

## 11D
Focused cumulative qualification suite: 19 passed (4 files). Other verification commands pending owner.

## 11E — cumulative verification on local mirror of main + stacked changes
- Focused planetary and production integration: 22 passed (5 files).
- Focused + FIX-01 baseline: 33 passed, 1 skipped (6 files).
- Career domain + FIX-01 baseline + FIX-02 natal foundation + FIX-11 production acceptance: **150 files passed; 4090 tests passed, 1 skipped, 0 failed**.
- Product DTO no-internal-object focused checks: 2 passed; 40 unrelated tests intentionally filtered out.
- Root `npm run lint`: exit 0 after correcting the 11D synthetic PlanetMotion speed within its own PR and 11E acceptance types. An earlier concurrent lint process was killed; sequential retry passed.
- Root `npm run build`: exit 0; existing browser externalization and large-chunk warnings remain.
- Full `npm test`: NOT CERTIFIED. An initial attempt surfaced two DTO path naming failures (fixed and focused checks rerun), and eight AI test failures in buildExplanationContext.test.ts (5) and explanationSelectionAdapter.test.ts (3). The same eight were independently reproduced on the unchanged e33ce6e local main mirror (40 passing, 8 failing). Full-suite monitoring was blocked because the suite can access external geocoding; no further full run was attempted. Owner must verify locally with external requests mocked/disabled or separately authorized.
- No owner execution/merge is claimed. Per-phase complete career/full/lint/build gates not all executed independently; owner must complete them before merging each stacked PR. No private birth details added.

Baseline intentional changes: additive optional source projection only. Existing C4, C6, C9, C10, C11 and B-series values/occurrence IDs pinned by unchanged FIX-01 expectations. No scoring or approved methodology changed. Remaining blockers: full-suite acceptance and owner review; unapproved career modifiers remain NOT_ASSESSED by design.

## FIX11-R1–R5 review hardening
Base: main 58a2cccb. Added tests for per-axis isolation and applicability, malformed/partial traces, failed C6 linkage, Shadbala component/metadata consistency, and legacy DTO projection. The original synthetic COMPLETE fixture contained only a single component; it now supplies all five required aggregate rows and the separate complete Kala Bala value. This corrects a fixture contract, not a producer baseline.

Owner requested no execution: focused suites, CAREER-FIX-01 baseline, lint, full test and build **NOT RUN** for this review-hardening PR. Actual status remains pending owner verification. No production baseline changes are certified.
