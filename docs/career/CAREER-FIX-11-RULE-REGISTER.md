# FIX-11 rule register

Source references below describe existing repository configuration, not independent verification of astrological efficacy or new rule approval.

| Rule ID | Planet/chart | Source / tradition | Threshold | Effect | Approved? | C11 eligible? | Tests |
|---|---|---|---|---|---|---|---|
| PQ:D1:DIGNITY:RECORDED | all / D1 | PlanetFact.dignity, planetaryDignity.ts | producer only | recorded status | projection only | no | planetStrengthQualification.test.ts |
| PQ:D1:COMBUSTION:RECORDED | all / D1 | PlanetFact.state.combustion | producer only | recorded condition | projection only | no new occurrence | same |
| PQ:D1:SHADBALA:RECORDED | all / D1 | planetaryStrength.planets | producer only | recorded aggregation | projection only | no new vote | same |
| PQ:D1:PLACEMENT:RECORDED | all / D1 | PlanetFact.position / house | valid D1 house 1–12 | context | projection only | no | same |
| PQ:D1:LORDSHIP:RECORDED | all / D1 | bhavaFacts / bhavas | complete 12 rows for full coverage | context | projection only | no | same |
| PQ:D1:CAREER_RELEVANCE:RECORDED | all / D1 | C5 relevance | matching planet | context | projection only | no | same |
| PQ:D1:RAHU:DIGNITY:TAURUS_SCORPIO | Rahu / D1 | configured astroData.ts and planetaryDignity.ts (repository convention, not new textual attribution) | Taurus/Scorpio/other | EXALTED/DEBILITATED/NEUTRAL_SIGN recorded only | existing configuration / owner specified | no new vote | rahuDignity.test.ts |
| PQ:D1:DISPOSITOR:RECORDED | any / D1 | PlanetFact.signMetadata.ruler → related PlanetFact | matching identities | condition context only | projection only | no | jupiterStrength.test.ts |
| PQ:D1:ASPECTS:RECORDED | any / D1 | existing C6 planetaryInfluenceTrace | same target and trace planet | context only | projection only | no | 11E trace tests |
| PQ:D1:CONJUNCTIONS:RECORDED | any / D1 | existing C6 co-location and relationship records, not equivalent | same trace and participant | context only | projection only | no | 11E trace tests |
| BPHS-SANTHANAM-v1 (PQ:D1:COMBUSTION:RECORDED) | Jupiter / D1 | astroEngine.COMBUSTION_ORBS and calculateCombustion (repository's BPHS-SANTHANAM attribution; no independent textual claim) | deep ≤3°, combust >3° and ≤11°; shortest Sun separation | detection only | existing engine rule / owner specified | existing canonical occurrence only, no new modifier | jupiterCombustion.test.ts |
| Jupiter career modifier | Jupiter / D1 | no approved rule | none | NOT_ASSESSED | no | no | jupiterCombustion.test.ts |
