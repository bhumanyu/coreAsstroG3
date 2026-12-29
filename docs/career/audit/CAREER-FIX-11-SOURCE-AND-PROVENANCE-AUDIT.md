# Source and provenance audit

Baseline main: e33ce6e894555112b22a3f435ce85af39b3b2c1a.

- astroEngine.ts builds PlanetFact identity, dignity, state, sign and house; it also invokes planetary strength and house lordship producers.
- types.ts permits legacy optional nested identities. Outer identity is required; present nested identities must match; no borrowing from another planet.
- planetaryDignity.ts owns sign dignity; no recalculation in the new layer.
- planetaryStrength/shadbala.ts owns aggregation and missing components; no inferred zero or recomputation.
- planetaryInfluenceTrace.ts builds a nine-planet batch for C6. Qualifying one planet does not invoke that batch. Existing C6 trace will be consumed only via a validated integration boundary.
- C4 owns natal promise; C6 detection does not authorize a career modifier; C11 owns synthesis. No duplicate vote or new weighting authorized.
- 11B: Rahu provenance identifies the configured exaltation/debilitation tables and neutral-sign fallback. No Gemini moolatrikona or Aquarius own-sign. Missing record never repaired using a sign.
- 11C: actual astroEngine output uses houseLordship.planetLordships, not necessarily bhavaFacts. Read the identified canonical record first; legacy bhava rows are secondary. Related dispositor condition has explicit participant identity, never used as the subject's dignity/Shadbala. Full Shadbala source includes component evidence, not just C6's compact totals. No D10 information consumed.
- 11D: canonical CombustionAssessment lives in PlanetFact.state.combustion. Legacy condition flags alone are insufficient for the detailed detection finding. Boundaries tested through the unchanged engine producer; no recomputation inside qualification. The orb establishes detection only, never a career effect.
- 11E: careerNatalConvergence.ts builds natal evidence exclusively from C4. careerNatalFoundation.ts sets combustion sourceOccurrenceIds to [] and retains C6 sourceReference. Relevant condition rows omit the direct combustionAssessment but retain it on planetaryInfluenceTrace.intrinsicStrength; compare the exact canonical record, then cite its actual path. No new combustion occurrence is warranted. C9 combustion evidence remains in its own timing scope; not reused as a D1 vote.
- C11 eligibility: existing natal evidence identities must resolve through the existing strength predicate and C11 identity/source/rule inventory; the new PQ sources explicitly have c11Eligible=false. Contextual strength is not a score. Production projection runs after C11, so the evidence ledger and canonical findings are unaffected.
