# UI-06B review implementation

Base 9fd18c3f14b0062659e47777cd73068dc784316d.

## WB-08 release policy
C04's contract in wealthLifecycleTypes.ts explicitly says no taxonomy category is enabled before its own rule has validation and golden fixtures. The producer computes releaseRules by filtering individual enabled/validated rules and returns BLOCKED when none qualify and unvalidated rules exist. Therefore the existing some() global blocked check matches the current no-rule-enabled state; every() is not justified by the current category-specific contract. A future mixed-release catalogue would require event-specific candidate validation, not blanket authorization from one enabled rule. No domain or release policy changes are made. The projection now returns before reading persisted candidates when all release rules are blocked. Existing supplied diagnostics are retained and missing gate diagnostics added; the blocked statement is authoritative rather than stale candidate copy.

Regression tests are authored but execution is not yet verified.

## Confidence ownership
The conclusion badge and overall card use wealth.overall.confidence; the structured assessment uses wealth.synthesis?.confidence. Keep independent labels and never merge, average or infer promise strength from confidence. The regression deliberately supplies differing values. This is a projection contract, not a new producer invariant.

## Presentation follow-up
Journey states represent completeness rather than indication quality; timing is independent of C04. Dimension cards own the stable four anchors. D2 mapper and dedicated Wealth golden pipeline tests retain canonical unavailability. Transit suppresses the effect badge when unavailable (matching UI-05D) and qualifies supplied context. Locale safety uses the same Devanagari heuristic as Career; raw narrative is not auto-translated. Financial provenance is localized from the retained validated structured data, not parsed English strings. Legacy view-model provenanceDetails remain for compatibility. Browser evidence and execution are not available in this implementation session; the user reports local checks passed before these new commits. Gate 3 documents unchanged.
