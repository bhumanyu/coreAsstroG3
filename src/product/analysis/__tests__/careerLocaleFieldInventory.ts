import type { CareerViewModel } from '../careerViewModel';

/**
 * TEST-ONLY module — part of the `__tests__` harness. It must never be
 * imported by production code: it classifies fixture-emitted DTO fields and
 * projects view models for EN/HI parity assertions only. Any production use
 * would couple runtime behaviour to test fixtures.
 *
 * Fixture-emitted string-field inventory for the Career presentation DTOs.
 *
 * Shared by careerLocaleFieldGuard.test.ts (which pins every emitted string
 * leaf to an explicit classification) and
 * careerInsightsCanonicalAcceptance.test.ts (which derives its EN/HI parity
 * projection from the same inventory — there is no separate exclusion list).
 *
 * Classifications:
 *
 * - LOCALIZED: locale-dependent display copy translated by an approved copy
 *   provider. Excluded from EN/HI parity comparison.
 * - STRUCTURED: IDs, enums, codes, dates, diagnostics, and other non-prose
 *   contract values. Compared verbatim across locales.
 * - PRODUCER_TEXT: producer-owned prose. Its locale parity is explicitly
 *   annotated in CAREER_PRODUCER_TEXT_PARITY:
 *   - IDENTICAL_ACROSS_LOCALES: must match verbatim across locales.
 *   - LOCALE_PERMITTED: producer prose is *tolerated* to vary across locales
 *     (it is not copy-provider translated); it does not assert locale-correct
 *     content. Excluded from EN/HI parity comparison. Current P4 narrative
 *     (integratedInterpretation.*) is English-only producer prose — tolerated
 *     variance, not expected variance.
 *
 * Path templates normalize every array index to `[]`.
 */

// FIX-09 typed narrative metadata is locale-neutral; localized text is rendered separately.
const CAREER_NARRATIVE_STRING_FIELDS = {
  'narrativeProjection.claims[].assessmentRefs[]': 'STRUCTURED',
  'narrativeProjection.claims[].claimId': 'STRUCTURED',
  'narrativeProjection.claims[].claimType': 'STRUCTURED',
  'narrativeProjection.claims[].evidenceIdentityIds[]': 'STRUCTURED',
  'narrativeProjection.claims[].evidenceOccurrenceIds[]': 'STRUCTURED',
  'narrativeProjection.claims[].reasonCode': 'STRUCTURED',
  'narrativeProjection.claims[].ruleIds[]': 'STRUCTURED',
  'narrativeProjection.claims[].status': 'STRUCTURED',
  'narrativeProjection.claims[].templateKey': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.assessment': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.family': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.identityId': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.level': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.participants[].planet': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.participants[].role': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.relationshipType': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.ruleIds[]': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.confidence': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.direction': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.planet': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.scope': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.state': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.status': 'STRUCTURED',
  'narrativeProjection.claims[].templateParams.strength': 'STRUCTURED',
  'narrativeProjection.claims[].unavailableReason': 'STRUCTURED',
  'narrativeProjection.coverage[].confidenceAvailability': 'STRUCTURED',
  'narrativeProjection.coverage[].evidenceIdentityIds[]': 'STRUCTURED',
  'narrativeProjection.coverage[].excludedIdentityIds[]': 'STRUCTURED',
  'narrativeProjection.coverage[].reasonCode': 'STRUCTURED',
  'narrativeProjection.coverage[].scope': 'STRUCTURED',
  'narrativeProjection.coverage[].state': 'STRUCTURED',
  'narrativeProjection.groups[].conflictCodes[]': 'STRUCTURED',
  'narrativeProjection.groups[].direction': 'STRUCTURED',
  'narrativeProjection.groups[].evidenceIdentityIds[]': 'STRUCTURED',
  'narrativeProjection.groups[].evidenceOccurrenceIds[]': 'STRUCTURED',
  'narrativeProjection.groups[].projectedOccurrenceIds[]': 'STRUCTURED',
  'narrativeProjection.groups[].qualification': 'STRUCTURED',
  'narrativeProjection.groups[].reasonCode': 'STRUCTURED',
  'narrativeProjection.groups[].ruleIds[]': 'STRUCTURED',
  'narrativeProjection.groups[].semanticKey': 'STRUCTURED',
  'narrativeProjection.groups[].sourceEvidenceIds[]': 'STRUCTURED',
  'narrativeProjection.version': 'STRUCTURED',
} as const;

// FIX-07: both view models expose the same locale-neutral source trace.
const CAREER_NATAL_PATHWAY_STRING_FIELDS = {
  'natalPathways.confidence.reason': 'STRUCTURED',
  'natalPathways.confidence.status': 'STRUCTURED',
  'natalPathways.diagnostics[].code': 'STRUCTURED',
  'natalPathways.diagnostics[].normalizationCode': 'STRUCTURED',
  'natalPathways.diagnostics[].normalizationEvidenceId': 'STRUCTURED',
  'natalPathways.diagnostics[].sourceId': 'STRUCTURED',
  'natalPathways.methodVersion': 'STRUCTURED',
  'natalPathways.modes[].confidence': 'STRUCTURED',
  'natalPathways.modes[].evidence[].establishingEvidenceIds[]': 'STRUCTURED',
  'natalPathways.modes[].evidence[].establishingRelationshipIds[]': 'STRUCTURED',
  'natalPathways.modes[].evidence[].mechanismCandidateId': 'STRUCTURED',
  'natalPathways.modes[].evidence[].mechanismType': 'STRUCTURED',
  'natalPathways.modes[].evidence[].participantIds[]': 'STRUCTURED',
  'natalPathways.modes[].evidence[].patternClassificationEvidenceIds[]': 'STRUCTURED',
  'natalPathways.modes[].evidence[].patternClassificationRuleIds[]': 'STRUCTURED',
  'natalPathways.modes[].evidence[].patternId': 'STRUCTURED',
  'natalPathways.modes[].evidence[].patternIdentityKey': 'STRUCTURED',
  'natalPathways.modes[].evidence[].patternQualificationStatus': 'STRUCTURED',
  'natalPathways.modes[].evidence[].role': 'STRUCTURED',
  'natalPathways.modes[].evidence[].structuralEvidenceIds[]': 'STRUCTURED',
  'natalPathways.modes[].mode': 'STRUCTURED',
  'natalPathways.modes[].qualification': 'STRUCTURED',
  'natalPathways.modes[].reason': 'STRUCTURED',
  'natalPathways.modes[].sourceLinkageStatus': 'STRUCTURED',
  'natalPathways.modes[].status': 'STRUCTURED',
  'natalPathways.practicalAssessment.financialReadiness': 'STRUCTURED',
  'natalPathways.practicalAssessment.marketAndOpportunity': 'STRUCTURED',
  'natalPathways.practicalAssessment.personalPreference': 'STRUCTURED',
  'natalPathways.practicalAssessment.skillsAndExperience': 'STRUCTURED',
  'natalPathways.qualificationStatus': 'STRUCTURED',
  'natalPathways.scope': 'STRUCTURED',
  'natalPathways.sourceCoverage': 'STRUCTURED',
  'natalPathways.timingOutcomeCorroboration.reason': 'STRUCTURED',
  'natalPathways.timingOutcomeCorroboration.status': 'STRUCTURED',
} as const;

export const CAREER_VIEW_MODEL_STRING_FIELDS: Readonly<Record<string, 'LOCALIZED' | 'STRUCTURED' | 'PRODUCER_TEXT'>> = {
  ...CAREER_NATAL_PATHWAY_STRING_FIELDS,
  ...CAREER_NARRATIVE_STRING_FIELDS,
  'analyticalAxes.activation.axis': 'STRUCTURED',
  'analyticalAxes.activation.confidence.reason': 'PRODUCER_TEXT',
  'analyticalAxes.activation.confidence.status': 'STRUCTURED',
  'analyticalAxes.activation.coverage.availableSources[]': 'STRUCTURED',
  'analyticalAxes.activation.coverage.missingSources[]': 'STRUCTURED',
  'analyticalAxes.activation.coverage.status': 'STRUCTURED',
  'analyticalAxes.activation.diagnostic': 'PRODUCER_TEXT',
  'analyticalAxes.activation.diagnostics[]': 'STRUCTURED',
  'analyticalAxes.activation.methodVersion': 'STRUCTURED',
  'analyticalAxes.activation.result.conditionAssessment': 'STRUCTURED',
  'analyticalAxes.activation.result.diagnosticCodes[]': 'STRUCTURED',
  'analyticalAxes.activation.result.direction': 'STRUCTURED',
  'analyticalAxes.activation.result.dominantLevel': 'STRUCTURED',
  'analyticalAxes.activation.result.governingLevel': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.adPlanet': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.appliedRuleIds[]': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.completeness': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.diagnosticCodes[]': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.mdPlanet': 'STRUCTURED',
  'analyticalAxes.activation.result.relationshipAssessment.positionalClass': 'STRUCTURED',
  'analyticalAxes.activation.result.resolutionStatus': 'STRUCTURED',
  'analyticalAxes.activation.result.semanticStatus': 'STRUCTURED',
  'analyticalAxes.activation.result.strength': 'STRUCTURED',
  'analyticalAxes.activation.result.subordinateRefinements[].disposition': 'STRUCTURED',
  'analyticalAxes.activation.result.subordinateRefinements[].effect': 'STRUCTURED',
  'analyticalAxes.activation.result.subordinateRefinements[].evidenceIds[]': 'STRUCTURED',
  'analyticalAxes.activation.result.subordinateRefinements[].explanationCode': 'STRUCTURED',
  'analyticalAxes.activation.result.subordinateRefinements[].level': 'STRUCTURED',
  'analyticalAxes.activation.ruleIds[]': 'STRUCTURED',
  'analyticalAxes.activation.status': 'STRUCTURED',
  'analyticalAxes.activation.supportingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.promise.axis': 'STRUCTURED',
  'analyticalAxes.promise.confidence.reason': 'PRODUCER_TEXT',
  'analyticalAxes.promise.confidence.status': 'STRUCTURED',
  'analyticalAxes.promise.conflictingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.promise.coverage.availableSources[]': 'STRUCTURED',
  'analyticalAxes.promise.coverage.missingSources[]': 'STRUCTURED',
  'analyticalAxes.promise.coverage.status': 'STRUCTURED',
  'analyticalAxes.promise.methodVersion': 'STRUCTURED',
  'analyticalAxes.promise.result.direction': 'STRUCTURED',
  'analyticalAxes.promise.result.strength': 'STRUCTURED',
  'analyticalAxes.promise.ruleIds[]': 'STRUCTURED',
  'analyticalAxes.promise.status': 'STRUCTURED',
  'analyticalAxes.promise.supportingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.promise.unavailableReason': 'PRODUCER_TEXT',
  'analyticalAxes.risk.axis': 'STRUCTURED',
  'analyticalAxes.risk.confidence.reason': 'PRODUCER_TEXT',
  'analyticalAxes.risk.confidence.status': 'STRUCTURED',
  'analyticalAxes.risk.coverage.availableSources[]': 'STRUCTURED',
  'analyticalAxes.risk.coverage.missingSources[]': 'STRUCTURED',
  'analyticalAxes.risk.coverage.status': 'STRUCTURED',
  'analyticalAxes.risk.diagnostic': 'PRODUCER_TEXT',
  'analyticalAxes.risk.methodVersion': 'STRUCTURED',
  'analyticalAxes.risk.result.assessment': 'STRUCTURED',
  'analyticalAxes.risk.result.nonActivationOccurrences[].level': 'STRUCTURED',
  'analyticalAxes.risk.result.nonActivationOccurrences[].occurrenceId': 'STRUCTURED',
  'analyticalAxes.risk.result.nonActivationOccurrences[].planet': 'STRUCTURED',
  'analyticalAxes.risk.ruleIds[]': 'STRUCTURED',
  'analyticalAxes.risk.status': 'STRUCTURED',
  'analyticalAxes.risk.supportingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.sustainability.axis': 'STRUCTURED',
  'analyticalAxes.sustainability.confidence.reason': 'PRODUCER_TEXT',
  'analyticalAxes.sustainability.confidence.status': 'STRUCTURED',
  'analyticalAxes.sustainability.coverage.missingSources[]': 'STRUCTURED',
  'analyticalAxes.sustainability.coverage.status': 'STRUCTURED',
  'analyticalAxes.sustainability.methodVersion': 'STRUCTURED',
  'analyticalAxes.sustainability.result.assessment': 'STRUCTURED',
  'analyticalAxes.sustainability.result.requiredEvidenceFamily': 'STRUCTURED',
  'analyticalAxes.sustainability.status': 'STRUCTURED',
  'analyticalAxes.sustainability.unavailableReason': 'PRODUCER_TEXT',
  'analyticalAxes.timing.axis': 'STRUCTURED',
  'analyticalAxes.timing.confidence.reason': 'PRODUCER_TEXT',
  'analyticalAxes.timing.confidence.status': 'STRUCTURED',
  'analyticalAxes.timing.coverage.availableSources[]': 'STRUCTURED',
  'analyticalAxes.timing.coverage.missingSources[]': 'STRUCTURED',
  'analyticalAxes.timing.coverage.status': 'STRUCTURED',
  'analyticalAxes.timing.methodVersion': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].activatedPromiseEvidenceIds[]': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].direction': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].effect': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].end': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].level': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].planet': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].ruleIds[]': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].start': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].strength': 'STRUCTURED',
  'analyticalAxes.timing.result.candidateWindows[].supportingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.timing.result.guarantee': 'STRUCTURED',
  'analyticalAxes.timing.ruleIds[]': 'STRUCTURED',
  'analyticalAxes.timing.status': 'STRUCTURED',
  'analyticalAxes.timing.supportingEvidenceOccurrenceIds[]': 'STRUCTURED',
  'analyticalAxes.timing.unavailableReason': 'PRODUCER_TEXT',
  'analyticalAxes.version': 'STRUCTURED',
  'conclusion.confidence': 'STRUCTURED',
  'conclusion.confidenceSource': 'STRUCTURED',
  'conclusion.headline': 'LOCALIZED',
  'conclusion.headlineSource': 'STRUCTURED',
  'conclusion.statement': 'LOCALIZED',
  'confidenceCompleteness.domains.CAREER.confidence': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.coverage': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.evidenceIds[]': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.layers[].evidenceIds[]': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.layers[].id': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.layers[].reason': 'PRODUCER_TEXT',
  'confidenceCompleteness.domains.CAREER.layers[].state': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.metadataSource': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.owner': 'STRUCTURED',
  'confidenceCompleteness.domains.CAREER.reasons[]': 'PRODUCER_TEXT',
  'confidenceCompleteness.domains.CAREER.ruleIds[]': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.confidence': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.coverage': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.evidenceIds[]': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.layers[].evidenceIds[]': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.layers[].id': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.layers[].reason': 'PRODUCER_TEXT',
  'confidenceCompleteness.domains.WEALTH.layers[].state': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.metadataSource': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.owner': 'STRUCTURED',
  'confidenceCompleteness.domains.WEALTH.reasons[]': 'PRODUCER_TEXT',
  'confidenceCompleteness.domains.WEALTH.ruleIds[]': 'STRUCTURED',
  'confidenceCompleteness.unavailableLayers[].domain': 'STRUCTURED',
  'confidenceCompleteness.unavailableLayers[].layer': 'STRUCTURED',
  'confidenceCompleteness.unavailableLayers[].reason': 'PRODUCER_TEXT',
  'confidenceCompleteness.version': 'STRUCTURED',
  'd10.relationship': 'STRUCTURED',
  'dasha.ad.conditionAssessment': 'STRUCTURED',
  'dasha.ad.diagnostics[]': 'STRUCTURED',
  'dasha.ad.direction': 'STRUCTURED',
  'dasha.ad.effect': 'STRUCTURED',
  'dasha.ad.end': 'STRUCTURED',
  'dasha.ad.evidenceIds[]': 'STRUCTURED',
  'dasha.ad.evidence[].explanation': 'LOCALIZED',
  'dasha.ad.evidence[].id': 'STRUCTURED',
  'dasha.ad.evidence[].title': 'LOCALIZED',
  'dasha.ad.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.ad.level': 'STRUCTURED',
  'dasha.ad.planet': 'STRUCTURED',
  'dasha.ad.reason.activationEligibility': 'STRUCTURED',
  'dasha.ad.reason.code': 'STRUCTURED',
  'dasha.ad.reason.condition': 'STRUCTURED',
  'dasha.ad.reason.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.ad.reason.planet': 'STRUCTURED',
  'dasha.ad.reason.relevance': 'STRUCTURED',
  'dasha.ad.reasonText': 'LOCALIZED',
  'dasha.ad.role': 'STRUCTURED',
  'dasha.ad.start': 'STRUCTURED',
  'dasha.ad.statement': 'LOCALIZED',
  'dasha.currentActivation': 'STRUCTURED',
  'dasha.currentPressure': 'STRUCTURED',
  'dasha.md.conditionAssessment': 'STRUCTURED',
  'dasha.md.diagnostics[]': 'STRUCTURED',
  'dasha.md.direction': 'STRUCTURED',
  'dasha.md.effect': 'STRUCTURED',
  'dasha.md.end': 'STRUCTURED',
  'dasha.md.evidenceIds[]': 'STRUCTURED',
  'dasha.md.evidence[].explanation': 'LOCALIZED',
  'dasha.md.evidence[].id': 'STRUCTURED',
  'dasha.md.evidence[].title': 'LOCALIZED',
  'dasha.md.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.md.level': 'STRUCTURED',
  'dasha.md.planet': 'STRUCTURED',
  'dasha.md.reason.activationEligibility': 'STRUCTURED',
  'dasha.md.reason.code': 'STRUCTURED',
  'dasha.md.reason.condition': 'STRUCTURED',
  'dasha.md.reason.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.md.reason.planet': 'STRUCTURED',
  'dasha.md.reason.relevance': 'STRUCTURED',
  'dasha.md.reasonText': 'LOCALIZED',
  'dasha.md.role': 'STRUCTURED',
  'dasha.md.start': 'STRUCTURED',
  'dasha.md.statement': 'LOCALIZED',
  'dasha.pd.conditionAssessment': 'STRUCTURED',
  'dasha.pd.diagnostics[]': 'STRUCTURED',
  'dasha.pd.direction': 'STRUCTURED',
  'dasha.pd.effect': 'STRUCTURED',
  'dasha.pd.end': 'STRUCTURED',
  'dasha.pd.evidenceIds[]': 'STRUCTURED',
  'dasha.pd.evidence[].explanation': 'LOCALIZED',
  'dasha.pd.evidence[].id': 'STRUCTURED',
  'dasha.pd.evidence[].title': 'LOCALIZED',
  'dasha.pd.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.pd.level': 'STRUCTURED',
  'dasha.pd.planet': 'STRUCTURED',
  'dasha.pd.reason.activationEligibility': 'STRUCTURED',
  'dasha.pd.reason.code': 'STRUCTURED',
  'dasha.pd.reason.condition': 'STRUCTURED',
  'dasha.pd.reason.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.pd.reason.planet': 'STRUCTURED',
  'dasha.pd.reason.relevance': 'STRUCTURED',
  'dasha.pd.reasonText': 'LOCALIZED',
  'dasha.pd.role': 'STRUCTURED',
  'dasha.pd.start': 'STRUCTURED',
  'dasha.pd.statement': 'LOCALIZED',
  'dasha.periods[].conditionAssessment': 'STRUCTURED',
  'dasha.periods[].diagnostics[]': 'STRUCTURED',
  'dasha.periods[].direction': 'STRUCTURED',
  'dasha.periods[].effect': 'STRUCTURED',
  'dasha.periods[].end': 'STRUCTURED',
  'dasha.periods[].evidenceIds[]': 'STRUCTURED',
  'dasha.periods[].evidence[].explanation': 'LOCALIZED',
  'dasha.periods[].evidence[].id': 'STRUCTURED',
  'dasha.periods[].evidence[].title': 'LOCALIZED',
  'dasha.periods[].expressionAnalysisStatus': 'STRUCTURED',
  'dasha.periods[].level': 'STRUCTURED',
  'dasha.periods[].planet': 'STRUCTURED',
  'dasha.periods[].reason.activationEligibility': 'STRUCTURED',
  'dasha.periods[].reason.code': 'STRUCTURED',
  'dasha.periods[].reason.condition': 'STRUCTURED',
  'dasha.periods[].reason.expressionAnalysisStatus': 'STRUCTURED',
  'dasha.periods[].reason.planet': 'STRUCTURED',
  'dasha.periods[].reason.relevance': 'STRUCTURED',
  'dasha.periods[].reasonText': 'LOCALIZED',
  'dasha.periods[].role': 'STRUCTURED',
  'dasha.periods[].start': 'STRUCTURED',
  'dasha.periods[].statement': 'LOCALIZED',
  'dasha.hierarchyAssessment.diagnosticCodes[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.diagnostics[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.dominantLevel': 'STRUCTURED',
  'dasha.hierarchyAssessment.governingLevel': 'STRUCTURED',
  'dasha.hierarchyAssessment.overallDirection': 'STRUCTURED',
  'dasha.hierarchyAssessment.overallStrength': 'STRUCTURED',
  'dasha.hierarchyAssessment.rationale': 'PRODUCER_TEXT',
  'dasha.hierarchyAssessment.relationshipAssessment.adPlanet': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.appliedRuleIds[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.completeness': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.diagnosticCodes[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.mdPlanet': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.positionalClass': 'STRUCTURED',
  'dasha.hierarchyAssessment.resolutionStatus': 'STRUCTURED',
  'dasha.hierarchyAssessment.statement': 'PRODUCER_TEXT',
  'dasha.hierarchyAssessment.subordinateRefinements[].disposition': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].effect': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].evidenceIds[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].explanationCode': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].level': 'STRUCTURED',
  'dasha.status': 'STRUCTURED',
  'eventTimeline.diagnostics[]': 'STRUCTURED',
  'eventTimeline.methodVersion': 'STRUCTURED',
  'eventTimeline.reasoningVersion': 'STRUCTURED',
  'eventTimeline.statement': 'PRODUCER_TEXT',
  'eventTimeline.status': 'STRUCTURED',
  'eventTimeline.taxonomy[].eventType': 'STRUCTURED',
  'eventTimeline.taxonomy[].requiredEvidence[]': 'STRUCTURED',
  'eventTimeline.taxonomy[].validationGap': 'PRODUCER_TEXT',
  'eventTimeline.taxonomy[].validationStatus': 'STRUCTURED',
  'eventTimelineDiagnostics[]': 'STRUCTURED',
  'evidence[].derivedFromIds[]': 'STRUCTURED',
  'evidence[].direction': 'STRUCTURED',
  'evidence[].directionLabel': 'LOCALIZED',
  'evidence[].explanation': 'LOCALIZED',
  'evidence[].id': 'STRUCTURED',
  'evidence[].role': 'STRUCTURED',
  'evidence[].roleLabel': 'LOCALIZED',
  'evidence[].ruleId': 'STRUCTURED',
  'evidence[].sourceLabel': 'LOCALIZED',
  'evidence[].technical.derivedFromIds[]': 'STRUCTURED',
  'evidence[].technical.dimension': 'STRUCTURED',
  'evidence[].technical.direction': 'STRUCTURED',
  'evidence[].technical.id': 'STRUCTURED',
  'evidence[].technical.phase': 'STRUCTURED',
  'evidence[].technical.planet': 'STRUCTURED',
  'evidence[].technical.role': 'STRUCTURED',
  'evidence[].technical.ruleId': 'STRUCTURED',
  'evidence[].technical.source': 'STRUCTURED',
  'evidence[].technical.sourceType': 'STRUCTURED',
  'evidence[].technical.statement': 'PRODUCER_TEXT',
  'evidence[].title': 'LOCALIZED',
  'expression.candidates[].expressionId': 'STRUCTURED',
  'expression.candidates[].expressionType': 'STRUCTURED',
  'expression.candidates[].qualificationStatus': 'STRUCTURED',
  'expression.coverageSummary.networkResolutionStatus': 'STRUCTURED',
  'expression.status': 'STRUCTURED',
  'hero.ascendantSign': 'STRUCTURED',
  'hero.confidence': 'STRUCTURED',
  'hero.moonNakshatra': 'STRUCTURED',
  'hero.moonSign': 'STRUCTURED',
  'hero.status': 'STRUCTURED',
  'hero.sunSign': 'STRUCTURED',
  'integratedInterpretation.availability': 'STRUCTURED',
  'integratedInterpretation.claims[].canonicalSourceReferences[].field': 'STRUCTURED',
  'integratedInterpretation.claims[].canonicalSourceReferences[].source': 'STRUCTURED',
  'integratedInterpretation.claims[].id': 'STRUCTURED',
  'integratedInterpretation.claims[].kind': 'STRUCTURED',
  'integratedInterpretation.claims[].limitationCodes[]': 'STRUCTURED',
  'integratedInterpretation.claims[].relationshipIds[]': 'STRUCTURED',
  'integratedInterpretation.claims[].sourceAssessments[]': 'STRUCTURED',
  'integratedInterpretation.claims[].statementCode': 'STRUCTURED',
  'integratedInterpretation.claims[].status': 'STRUCTURED',
  'integratedInterpretation.diagnostics[]': 'STRUCTURED',
  'integratedInterpretation.headline': 'PRODUCER_TEXT',
  'integratedInterpretation.limitations[].affectedAssessment': 'STRUCTURED',
  'integratedInterpretation.limitations[].code': 'STRUCTURED',
  'integratedInterpretation.limitations[].explanationCode': 'STRUCTURED',
  'integratedInterpretation.overallExplanation': 'PRODUCER_TEXT',
  'integratedInterpretation.sections[].claimIds[]': 'STRUCTURED',
  'integratedInterpretation.sections[].headline': 'PRODUCER_TEXT',
  'integratedInterpretation.sections[].id': 'STRUCTURED',
  'integratedInterpretation.sections[].limitationCodes[]': 'STRUCTURED',
  'integratedInterpretation.sections[].paragraphs[]': 'PRODUCER_TEXT',
  'integratedInterpretation.sections[].status': 'STRUCTURED',
  'integratedInterpretation.sections[].title': 'PRODUCER_TEXT',
  'integratedInterpretation.sourceStatus.c10': 'STRUCTURED',
  'integratedInterpretation.sourceStatus.c11': 'STRUCTURED',
  'integratedInterpretation.sourceStatus.c8': 'STRUCTURED',
  'integratedInterpretation.sourceStatus.c9': 'STRUCTURED',
  'integratedInterpretation.summary': 'PRODUCER_TEXT',
  'outcomeQualification.diagnostics[]': 'STRUCTURED',
  'outcomeQualification.methodVersion': 'STRUCTURED',
  'outcomeQualification.reasoningVersion': 'STRUCTURED',
  'outcomeQualification.statement': 'PRODUCER_TEXT',
  'outcomeQualification.status': 'STRUCTURED',
  'pathwayPotential.confidence.reason': 'PRODUCER_TEXT',
  'pathwayPotential.confidence.status': 'STRUCTURED',
  'pathwayPotential.diagnostics[]': 'STRUCTURED',
  'pathwayPotential.employment.financialReadiness': 'STRUCTURED',
  'pathwayPotential.employment.mode': 'STRUCTURED',
  'pathwayPotential.employment.personalPreference': 'STRUCTURED',
  'pathwayPotential.employment.practicalExecution': 'STRUCTURED',
  'pathwayPotential.employment.status': 'STRUCTURED',
  'pathwayPotential.independent.financialReadiness': 'STRUCTURED',
  'pathwayPotential.independent.mode': 'STRUCTURED',
  'pathwayPotential.independent.personalPreference': 'STRUCTURED',
  'pathwayPotential.independent.practicalExecution': 'STRUCTURED',
  'pathwayPotential.independent.status': 'STRUCTURED',
  'pathwayPotential.limitations[]': 'PRODUCER_TEXT',
  'pathwayPotential.methodVersion': 'STRUCTURED',
  'pathwayPotential.reasoningVersion': 'STRUCTURED',
  'pathwayPotential.sourceMethodVersion': 'STRUCTURED',
  'pathwayPotential.sourceReasoningVersion': 'STRUCTURED',
  'pathwayPotential.statement': 'PRODUCER_TEXT',
  'pathwayPotential.status': 'STRUCTURED',
  'pathwayPotential.verdict': 'STRUCTURED',
  'profession.candidates[].basis': 'PRODUCER_TEXT',
  'profession.candidates[].candidateId': 'STRUCTURED',
  'profession.candidates[].d10Qualification.direction': 'STRUCTURED',
  'profession.candidates[].d10Qualification.status': 'STRUCTURED',
  'profession.candidates[].d10Status': 'STRUCTURED',
  'profession.candidates[].domain': 'STRUCTURED',
  'profession.candidates[].domainEvidenceIds[]': 'STRUCTURED',
  'profession.candidates[].evidenceOccurrenceIds[]': 'STRUCTURED',
  'profession.candidates[].evidence[].basis': 'PRODUCER_TEXT',
  'profession.candidates[].evidence[].evidenceId': 'STRUCTURED',
  'profession.candidates[].evidence[].linkage': 'STRUCTURED',
  'profession.candidates[].evidence[].resolvedMechanismIds[]': 'STRUCTURED',
  'profession.candidates[].evidence[].ruleId': 'STRUCTURED',
  'profession.candidates[].evidence[].sourceIds[]': 'STRUCTURED',
  'profession.candidates[].evidence[].statement': 'PRODUCER_TEXT',
  'profession.candidates[].expressionTypes[]': 'STRUCTURED',
  'profession.candidates[].family': 'STRUCTURED',
  'profession.candidates[].patternIds[]': 'STRUCTURED',
  'profession.candidates[].relatedEvidenceIds[]': 'STRUCTURED',
  'profession.candidates[].ruleId': 'STRUCTURED',
  'profession.candidates[].rankingAssessment.reasons[]': 'STRUCTURED',
  'profession.candidates[].semanticIdentityKeys[]': 'STRUCTURED',
  'profession.coverageSummary.networkResolutionStatus': 'STRUCTURED',
  'profession.d10Status': 'STRUCTURED',
  'profession.diagnostics[]': 'STRUCTURED',
  'profession.mappedTypes[]': 'STRUCTURED',
  'profession.unresolvedExpressionTypes[]': 'STRUCTURED',
  'profession.missingInputs[]': 'STRUCTURED',
  'profession.ranking.diagnostics[]': 'STRUCTURED',
  'profession.ranking.policyVersion': 'STRUCTURED',
  'profession.ranking.status': 'STRUCTURED',
  'profession.status': 'STRUCTURED',
  'profession.statusCopy.explanation': 'LOCALIZED',
  'profession.statusCopy.label': 'LOCALIZED',
  'promise.confidence': 'STRUCTURED',
  'promise.headline': 'LOCALIZED',
  'promise.statement': 'LOCALIZED',
  'natalFoundation.coverage.requiredDimensions[]': 'STRUCTURED',
  'natalFoundation.coverage.status': 'STRUCTURED',
  'natalFoundation.evidenceOccurrences[].correlationIdentityKeys[]': 'STRUCTURED',
  'natalFoundation.evidenceOccurrences[].direction': 'STRUCTURED',
  'natalFoundation.evidenceOccurrences[].occurrenceId': 'STRUCTURED',
  'natalFoundation.evidenceOccurrences[].role': 'STRUCTURED',
  'natalFoundation.evidenceOccurrences[].statement': 'PRODUCER_TEXT',
  'natalFoundation.evidenceCorrelationGroups[].identityKey': 'STRUCTURED',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].direction': 'STRUCTURED',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].layer': 'STRUCTURED',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].occurrenceId': 'STRUCTURED',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].sourceOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].statement': 'PRODUCER_TEXT',
  'natalFoundation.themes[].challengingOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.themes[].contextualOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.themes[].correlationIdentityKeys[]': 'STRUCTURED',
  'natalFoundation.themes[].kind': 'STRUCTURED',
  'natalFoundation.themes[].supportingOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].correlationIdentityKeys[]': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].detected': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].dimension': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].effect': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].scope': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceReference.occurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceReference.path': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceReference.planet': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceReference.producer': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].reportedValue': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].sourceCoverage': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].state': 'STRUCTURED',
  'natalFoundation.planets[].assessments[].value': 'STRUCTURED',
  'natalFoundation.planets[].evidenceOccurrences[].correlationIdentityKeys[]': 'STRUCTURED',
  'natalFoundation.planets[].evidenceOccurrences[].direction': 'STRUCTURED',
  'natalFoundation.planets[].evidenceOccurrences[].occurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].evidenceOccurrences[].role': 'STRUCTURED',
  'natalFoundation.planets[].evidenceOccurrences[].statement': 'PRODUCER_TEXT',
  'natalFoundation.planets[].modifiers[].applied': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].detected': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].diagnosticCodes[]': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].dimension': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].conditionRelevance': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].eligible': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].scope': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].sourceOccurrenceIds[]': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].sourceReference.occurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].sourceReference.path': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].sourceReference.planet': 'STRUCTURED',
  'natalFoundation.planets[].modifiers[].sourceReference.producer': 'STRUCTURED',
  'natalFoundation.planets[].planet': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].correlationIdentityKeys[]': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].lordshipRole': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].occurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].planet': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.effect': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.lordA': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.lordARole': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.lordB': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.lordBRole': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.occurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relationship.lordA': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relationship.lordB': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relationship.reason': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relationship.type': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relationshipType': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.relevance': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.sourceOccurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].relationship.statement': 'PRODUCER_TEXT',
  'natalFoundation.planets[].relationships[].relationship.strength': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].sourceStatus': 'STRUCTURED',
  'natalFoundation.planets[].relationships[].sourceOccurrenceId': 'STRUCTURED',
  'natalFoundation.planets[].relevance': 'STRUCTURED',
  'natalFoundation.planets[].scope': 'STRUCTURED',
  'natalFoundation.scope': 'STRUCTURED',
  'natalFoundation.status': 'STRUCTURED',
  'natalFoundationSummary.coverageStatus': 'STRUCTURED',
  'natalFoundationSummary.knownCombustionPlanets[]': 'STRUCTURED',
  'promise.strength': 'STRUCTURED',
  'transit.effect': 'STRUCTURED',
  'transit.status': 'STRUCTURED',
};

export type ProducerTextParity = 'IDENTICAL_ACROSS_LOCALES' | 'LOCALE_PERMITTED';

export const CAREER_PRODUCER_TEXT_PARITY: Readonly<Record<string, ProducerTextParity>> = {
  // P4 narrative is omitted from the parity projections; other producer prose
  // remains in structuredCareer and is required to match across locales.
  'analyticalAxes.activation.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.activation.diagnostic': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.promise.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.promise.unavailableReason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.risk.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.risk.diagnostic': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.sustainability.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.sustainability.unavailableReason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.timing.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'analyticalAxes.timing.unavailableReason': 'IDENTICAL_ACROSS_LOCALES',
  'confidenceCompleteness.domains.CAREER.layers[].reason': 'IDENTICAL_ACROSS_LOCALES',
  'confidenceCompleteness.domains.CAREER.reasons[]': 'IDENTICAL_ACROSS_LOCALES',
  'confidenceCompleteness.domains.WEALTH.layers[].reason': 'IDENTICAL_ACROSS_LOCALES',
  'confidenceCompleteness.domains.WEALTH.reasons[]': 'IDENTICAL_ACROSS_LOCALES',
  'confidenceCompleteness.unavailableLayers[].reason': 'IDENTICAL_ACROSS_LOCALES',
  'eventTimeline.statement': 'IDENTICAL_ACROSS_LOCALES',
  'eventTimeline.taxonomy[].validationGap': 'IDENTICAL_ACROSS_LOCALES',
  'evidence[].technical.statement': 'IDENTICAL_ACROSS_LOCALES',
  'dasha.hierarchyAssessment.rationale': 'IDENTICAL_ACROSS_LOCALES',
  'dasha.hierarchyAssessment.statement': 'IDENTICAL_ACROSS_LOCALES',
  'natalFoundation.evidenceOccurrences[].statement': 'IDENTICAL_ACROSS_LOCALES',
  'natalFoundation.evidenceCorrelationGroups[].occurrences[].statement': 'IDENTICAL_ACROSS_LOCALES',
  'natalFoundation.planets[].evidenceOccurrences[].statement': 'IDENTICAL_ACROSS_LOCALES',
  'natalFoundation.planets[].relationships[].relationship.statement': 'IDENTICAL_ACROSS_LOCALES',
  'integratedInterpretation.headline': 'LOCALE_PERMITTED',
  'integratedInterpretation.overallExplanation': 'LOCALE_PERMITTED',
  'integratedInterpretation.sections[].headline': 'LOCALE_PERMITTED',
  'integratedInterpretation.sections[].paragraphs[]': 'LOCALE_PERMITTED',
  'integratedInterpretation.sections[].title': 'LOCALE_PERMITTED',
  'integratedInterpretation.summary': 'LOCALE_PERMITTED',
  'outcomeQualification.statement': 'IDENTICAL_ACROSS_LOCALES',
  'pathwayPotential.confidence.reason': 'IDENTICAL_ACROSS_LOCALES',
  'pathwayPotential.limitations[]': 'IDENTICAL_ACROSS_LOCALES',
  'pathwayPotential.statement': 'IDENTICAL_ACROSS_LOCALES',
  'profession.candidates[].basis': 'IDENTICAL_ACROSS_LOCALES',
  'profession.candidates[].evidence[].basis': 'IDENTICAL_ACROSS_LOCALES',
  'profession.candidates[].evidence[].statement': 'IDENTICAL_ACROSS_LOCALES',
};

export const NO_PRODUCER_TEXT_PARITY: Readonly<Record<string, ProducerTextParity>> = {
  'dasha.hierarchyAssessment.rationale': 'LOCALE_PERMITTED',
  'dasha.hierarchyAssessment.statement': 'LOCALE_PERMITTED'
};

export const CAREER_INSIGHTS_STRING_FIELDS: Readonly<Record<string, 'LOCALIZED' | 'STRUCTURED' | 'PRODUCER_TEXT'>> = {
  ...CAREER_NATAL_PATHWAY_STRING_FIELDS,
  ...CAREER_NARRATIVE_STRING_FIELDS,
  'axes.timing.result.candidateWindows[].direction': 'STRUCTURED',
  'axes.timing.result.candidateWindows[].effect': 'STRUCTURED',
  'axes.timing.result.candidateWindows[].end': 'STRUCTURED',
  'axes.timing.result.candidateWindows[].level': 'STRUCTURED',
  'axes.timing.result.candidateWindows[].planet': 'STRUCTURED',
  'axes.timing.result.candidateWindows[].start': 'STRUCTURED',
  'axes.timing.status': 'STRUCTURED',
  'challenges.factors[].eligibility': 'STRUCTURED',
  'challenges.factors[].evidence.direction': 'STRUCTURED',
  'challenges.factors[].evidence.explanation.text': 'LOCALIZED',
  'challenges.factors[].evidence.id': 'STRUCTURED',
  'challenges.factors[].evidence.title.text': 'LOCALIZED',
  'd10.relationship': 'STRUCTURED',
  'dasha.currentActivation': 'STRUCTURED',
  'dasha.currentPressure': 'STRUCTURED',
  'dasha.hierarchyAssessment.diagnosticCodes[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.diagnostics[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.dominantLevel': 'STRUCTURED',
  'dasha.hierarchyAssessment.governingLevel': 'STRUCTURED',
  'dasha.hierarchyAssessment.overallDirection': 'STRUCTURED',
  'dasha.hierarchyAssessment.overallStrength': 'STRUCTURED',
  'dasha.hierarchyAssessment.rationale': 'PRODUCER_TEXT',
  'dasha.hierarchyAssessment.relationshipAssessment.adPlanet': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.appliedRuleIds[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.completeness': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.diagnosticCodes[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.mdPlanet': 'STRUCTURED',
  'dasha.hierarchyAssessment.relationshipAssessment.positionalClass': 'STRUCTURED',
  'dasha.hierarchyAssessment.resolutionStatus': 'STRUCTURED',
  'dasha.hierarchyAssessment.statement': 'PRODUCER_TEXT',
  'dasha.hierarchyAssessment.subordinateRefinements[].disposition': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].effect': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].evidenceIds[]': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].explanationCode': 'STRUCTURED',
  'dasha.hierarchyAssessment.subordinateRefinements[].level': 'STRUCTURED',
  'dasha.periods[].conditionAssessment': 'STRUCTURED',
  'dasha.periods[].direction': 'STRUCTURED',
  'dasha.periods[].effect': 'STRUCTURED',
  'dasha.periods[].end': 'STRUCTURED',
  'dasha.periods[].level': 'STRUCTURED',
  'dasha.periods[].planet': 'STRUCTURED',
  'dasha.periods[].start': 'STRUCTURED',
  'dasha.periods[].statement.text': 'LOCALIZED',
  'dasha.status': 'STRUCTURED',
  'eventTimeline.status': 'STRUCTURED',
  'eventTimeline.reasonCodes[]': 'STRUCTURED',
  'eventTimelineState': 'STRUCTURED',
  'natalFoundationSummary.coverageStatus': 'STRUCTURED',
  'natalFoundationSummary.knownCombustionPlanets[]': 'STRUCTURED',
  'expression.candidates[].expressionId': 'STRUCTURED',
  'expression.candidates[].expressionType': 'STRUCTURED',
  'expression.candidates[].qualificationStatus': 'STRUCTURED',
  'expression.status': 'STRUCTURED',
  'outlook.confidence': 'STRUCTURED',
  'outlook.confidenceSource': 'STRUCTURED',
  'outlook.finalDirection': 'STRUCTURED',
  'outlook.finalStatus': 'STRUCTURED',
  'outlook.finalStrength': 'STRUCTURED',
  'outlook.natalConfidence': 'STRUCTURED',
  'outlook.natalHeadline.text': 'LOCALIZED',
  'outlook.natalStrength': 'STRUCTURED',
  'outlook.p4Limitations[]': 'STRUCTURED',
  'pathways.employment.status': 'STRUCTURED',
  'pathways.independent.status': 'STRUCTURED',
  'pathways.statement.text': 'LOCALIZED',
  'pathways.status': 'STRUCTURED',
  'pathways.verdict': 'STRUCTURED',
  'profession.candidates[].candidateId': 'STRUCTURED',
  'profession.candidates[].d10QualificationStatus': 'STRUCTURED',
  'profession.candidates[].d10Status': 'STRUCTURED',
  'profession.candidates[].domain': 'STRUCTURED',
  'profession.candidates[].family': 'STRUCTURED',
  'profession.candidates[].rankingReasons[]': 'STRUCTURED',
  'profession.candidates[].rankingEligibility': 'STRUCTURED',
  'profession.classificationDiagnostics[]': 'STRUCTURED',
  'profession.rankingDiagnostics[]': 'STRUCTURED',
  'profession.d10Status': 'STRUCTURED',
  'profession.rankingStatus': 'STRUCTURED',
  'profession.status': 'STRUCTURED',
  'riskAssessment': 'STRUCTURED',
  'strengths.factors[].eligibility': 'STRUCTURED',
  'strengths.factors[].evidence.direction': 'STRUCTURED',
  'strengths.factors[].evidence.explanation.text': 'LOCALIZED',
  'strengths.factors[].evidence.id': 'STRUCTURED',
  'strengths.factors[].evidence.title.text': 'LOCALIZED',
  'suppressionDiagnostics[].evidenceId': 'STRUCTURED',
  'suppressionDiagnostics[].reason': 'STRUCTURED',
  'transit.effect': 'STRUCTURED',
  'transit.status': 'STRUCTURED',
};


export function collectStringLeaves(value: unknown, path: string, out: Set<string>): void {
  if (value === null || value === undefined) return;
  if (typeof value === 'string') {
    out.add(path);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStringLeaves(item, `${path}[]`, out);
    return;
  }
  if (typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      collectStringLeaves(child, path ? `${path}.${key}` : key, out);
    }
  }
}


export type LocaleFieldClassification = 'LOCALIZED' | 'STRUCTURED' | 'PRODUCER_TEXT';

function isLocaleExcluded(
  path: string,
  inventory: Readonly<Record<string, LocaleFieldClassification>>,
  producerTextParity: Readonly<Record<string, ProducerTextParity>>
): boolean {
  const classification = inventory[path];
  if (classification === 'LOCALIZED') return true;
  if (classification === 'PRODUCER_TEXT') {
    return producerTextParity[path] === 'LOCALE_PERMITTED';
  }
  return false;
}

const DROP = Symbol('locale-parity-drop');

/**
 * Stable stand-in for an excluded array element. Dropped leaves keep their
 * position so array length, membership and ordering stay comparable across
 * locales; a real excluded value is always a string (or a nested structure of
 * them), and a string can never `toEqual` a frozen object, so collision is
 * structurally impossible.
 */
export const LOCALE_EXCLUDED_SENTINEL = Object.freeze({ __localeExcluded: true });

function projectValue(
  value: unknown,
  path: string,
  inventory: Readonly<Record<string, LocaleFieldClassification>>,
  producerTextParity: Readonly<Record<string, ProducerTextParity>>
): unknown {
  const childPath = (key: string) => (path ? path + '.' + key : key);
  if (typeof value === 'string') {
    return isLocaleExcluded(path, inventory, producerTextParity) ? DROP : value;
  }
  if (Array.isArray(value)) {
    return value.map(item => {
      const projected = projectValue(item, path + '[]', inventory, producerTextParity);
      return projected === DROP ? LOCALE_EXCLUDED_SENTINEL : projected;
    });
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    // A CareerInsightNarrative shell ({ text, localeAvailable }) carries no
    // structured content once its text leaf is excluded, and
    // `localeAvailable` is itself locale-dependent — the whole shell is
    // dropped rather than compared, matching the previous manual Insights
    // projection which removed these objects entirely.
    if (
      typeof record.text === 'string' &&
      typeof record.localeAvailable === 'boolean' &&
      isLocaleExcluded(childPath('text'), inventory, producerTextParity)
    ) {
      return DROP;
    }
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(record)) {
      const projected = projectValue(child, childPath(key), inventory, producerTextParity);
      if (projected !== DROP) out[key] = projected;
    }
    return out;
  }
  return value;
}

/**
 * Generic locale-parity projection: every string leaf classified LOCALIZED
 * or annotated LOCALE_PERMITTED is removed; STRUCTURED values and
 * IDENTICAL_ACROSS_LOCALES producer prose are retained verbatim. Unclassified
 * string leaves are retained so a new locale-varying field fails parity
 * loudly (the inventory guard separately requires its classification).
 *
 * Array elements that project to DROP are replaced by
 * LOCALE_EXCLUDED_SENTINEL so length and ordering survive; object properties
 * that project to DROP are removed. A { text, localeAvailable } narrative
 * shell whose text leaf is excluded is dropped as a unit.
 */
export function projectForLocaleParity(
  value: unknown,
  inventory: Readonly<Record<string, LocaleFieldClassification>>,
  producerTextParity: Readonly<Record<string, ProducerTextParity>>
): unknown {
  return projectValue(value, '', inventory, producerTextParity);
}

/**
 * CareerViewModel projection for EN/HI parity driven by
 * CAREER_VIEW_MODEL_STRING_FIELDS + CAREER_PRODUCER_TEXT_PARITY.
 */
export function projectCareerViewModelForLocaleParity(vm: CareerViewModel): unknown {
  return projectForLocaleParity(vm, CAREER_VIEW_MODEL_STRING_FIELDS, CAREER_PRODUCER_TEXT_PARITY);
}

/** FIX-10 display-only projection fields: never serialized into canonical DTOs.
 * IDs/codes remain structured; formatting is performed at the localized leaf. */
export const CAREER_THEME_PRESENTATION_STRING_FIELDS = {
  'theme': 'STRUCTURED',
  'supporting[].key': 'STRUCTURED',
  'counter[].key': 'STRUCTURED',
  'supporting[].evidenceIds[]': 'STRUCTURED',
  'counter[].evidenceIds[]': 'STRUCTURED',
  'supporting[].occurrenceIds[]': 'STRUCTURED',
  'counter[].occurrenceIds[]': 'STRUCTURED',
  'evidenceIds[]': 'STRUCTURED'
} as const;
