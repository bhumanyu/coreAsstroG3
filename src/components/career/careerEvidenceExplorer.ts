/**
 * Presentation-only grouping for the Technical Evidence Explorer.
 *
 * Derives a pipeline-stage bucket from the existing `technical.source`
 * provenance string. This is NOT new classification logic: it only recognizes
 * stage codes already emitted by upstream producers (C4–C7 structural
 * reasoning, C8 expression, C9 Dasha, C10 D10, C11 synthesis, and the
 * B-series presentation layers B01/B02/B04/B05/B06). Sources without a stage
 * code fall into OTHER. P4 is deliberately absent: it is the narrative
 * interpretation layer, not a calculation stage.
 */

export type CareerEvidenceExplorerStage =
  | 'C4_C7'
  | 'C8'
  | 'C9'
  | 'C10'
  | 'C11'
  | 'B01'
  | 'B02'
  | 'B04'
  | 'B05'
  | 'B06'
  | 'OTHER';

export const CAREER_EVIDENCE_EXPLORER_STAGES: readonly CareerEvidenceExplorerStage[] = [
  'C4_C7',
  'C8',
  'C9',
  'C10',
  'C11',
  'B01',
  'B02',
  'B04',
  'B05',
  'B06',
  'OTHER'
];

const STAGE_TOKEN = /(?:^|[^A-Z0-9])(C10|C11|C[4-9]|B0[12456])(?=$|[^A-Z0-9])/;

export function deriveEvidenceStage(source: string | undefined): CareerEvidenceExplorerStage {
  if (!source) return 'OTHER';
  // DomainEvidence uses the canonical varga source token D10 rather than C10.
  if (source.trim().toUpperCase() === 'D10') return 'C10';
  const match = source.toUpperCase().match(STAGE_TOKEN);
  const token = match?.[1];
  if (!token) return 'OTHER';
  if (token === 'C4' || token === 'C5' || token === 'C6' || token === 'C7') return 'C4_C7';
  return token as CareerEvidenceExplorerStage;
}

/** Producer ownership from verified occurrence membership; raw source is preserved. */
export function deriveCareerOccurrenceStage(
  source: string | undefined, occurrenceId: string,
  groups?: readonly import('../../domain/career/careerFinalSynthesis/careerSemanticEvidenceGroups').CareerSemanticEvidenceGroup[]
): CareerEvidenceExplorerStage {
  const matches = groups?.filter(group => group.projectedOccurrenceIds.includes(occurrenceId)) ?? [];
  if (matches.length === 1 && matches[0].reasonCode !== 'CONTEXT') return matches[0].reasonCode;
  return deriveEvidenceStage(source);
}
