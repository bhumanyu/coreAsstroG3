# P3-04 combustion audit

In `src/engine/astroEngine.ts`, calculateCombustion computes one Sun separation and supplies both the condition and its structured assessment on the same PlanetState. C6 reads that assessment through careerPlanetaryConditionIntegration. In careerPlanetaryCondition.ts the COMBUST and DEEP_COMBUST branches are mutually exclusive. The resulting negative factor belongs to the planetary condition. The lone-combustion guard prevents treating that factor as corroborating affliction.

In `src/engine/yoga/yogaModifiers.ts`, combustionWeakeningRule chooses one category per participating planet, with condition as a compatibility input. It emits a Yoga modifier. It does not append a Career DomainEvidence record. In careerDashaPlanetarySynthesis.ts a state factor retains its COMBUSTION provenance ID. The existing Dasha regression checks repeated propagation. The canonical mapper consumes natal, expression, Dasha and D10 records and has no standalone combustion producer.

Tests use Mercury at 1° and 8° separation with both representations present, checking one C6 factor and one modifier within their respective consumers. The three condition, Dasha and Yoga files passed 92 tests. No extra canonical fact or additive score was found on these paths. This audit does not establish independence of every derived astrological signal.
